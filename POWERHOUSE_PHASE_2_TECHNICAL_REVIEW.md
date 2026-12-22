# PowerHaus — Phase 2: Auditoría Técnica de Concurrencia, Consistencia y Seguridad

**Fecha:** 21 de diciembre de 2026  
**Commit auditado:** `e43a4b1` (`PowerHaus Phase 2`, rama `main`)  
**Alcance:** Auditoría técnica de solo lectura sobre la implementación existente. No se modificó ningún archivo de código fuente, test ni configuración del proyecto, y no se ejecutaron commits ni push.

---

## 1. Resumen Ejecutivo

La arquitectura por capas de Phase 2 (Domain / Application / Infrastructure / API) está correctamente estructurada y las operaciones **secuenciales** (lectura, cálculo en servidor, validaciones de entrada, rollback secuencial y máquina de estados secuencial) funcionan según lo diseñado.

Sin embargo, las **pruebas empíricas de concurrencia ejecutadas en esta auditoría revelan defectos críticos de consistencia incluso dentro de un único proceso local Node.js**:

- **Sobreventa real (overselling):** Dos pedidos simultáneos sobre un producto con `stock = 1` **ambos tienen éxito**, generando 2 pedidos persistidos en `orders.json` mientras `reserved` termina en `1`.
- **Pérdida masiva de reservas (lost updates):** Diez reservas concurrentes de `1` unidad sobre `stock = 5` **todas (10/10) tienen éxito**, dejando `reserved = 1` y `available = 4` (9 reservas perdidas).
- **Sobrescritura por rollback compensatorio:** Si `OrderService.createOrder()` falla al guardar el pedido y ejecuta su rollback (`saveMany(originalInventorySnapshots)`), **borra reservas válidas concurrentes** hechas por otros pedidos en el intervalo.
- **Doble transición concurrente en máquina de estados:** Dos llamadas simultáneas a `updateOrderStatus(orderId, 'CONFIRMED')` **ambas se completan sin error** en lugar de rechazar la segunda con `InvalidStateTransitionError`.

**Veredicto final:** **REQUIERE CORRECCIONES** antes de considerar cerrada la consistencia de Phase 2.

---

## 2. Análisis de Concurrencia del Inventario

### 2.1 Causa raíz arquitectónica (TOCTOU)

Aunque [JsonFileStore.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/infrastructure/storage/JsonFileStore.ts#L13-L32) implementa un lock intra-proceso (`withFileLock`), ese lock **solo protege una operación individual del repositorio** (`read()` o `save()`).

Tanto [InventoryService.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/services/InventoryService.ts#L42-L70) como [OrderService.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/services/OrderService.ts#L98-L185) implementan un patrón **check-then-act fuera del lock**:

1. `findByProductId()` adquiere el lock → lee el registro → **libera el lock**.
2. `assertSufficientStock()` valida en memoria con un snapshot que puede quedar obsoleto inmediatamente.
3. `save()` / `saveMany()` vuelve a adquirir el lock y **sobrescribe el registro completo** con valores calculados desde el snapshot viejo (`record.reserved + quantity`), perdiendo cualquier modificación ocurrida entre el paso 1 y el paso 3.

### 2.2 Resultados empíricos de pruebas concurrentes aisladas

Se ejecutaron pruebas reales contra la compilación de Phase 2 usando directorios temporales aislados (`Promise.allSettled`):

| Escenario | Stock inicial | Solicitudes simultáneas | Éxitos esperados | Éxitos reales | Rechazos | Stock final / Reservado | Resultado |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Test 1:** `InventoryService.reserveStock(1)` | `1` | `2` | `1` | **`2`** | `0` | `stock: 1`, `reserved: 1` (1 movimiento perdido) | **FALLO** |
| **Test 2:** `InventoryService.reserveStock(1)` | `5` | `10` | `5` | **`10`** | `0` | `stock: 5`, `reserved: 1`, `available: 4` (9 reservas perdidas) | **FALLO** |
| **Test 3:** `OrderService.createOrder(qty: 1)` | `1` | `2` | `1` | **`2`** | `0` | `orders.json: 2 pedidos`, `reserved: 1` (**SOBREVENTA**) | **FALLO** |

> **Nota sobre alcance:** Incluso tras corregir el lock intra-proceso en JSON local, **ninguna prueba local garantiza concurrencia multi-instancia o serverless**. En producción multi-instancia será obligatorio PostgreSQL con transacciones ACID y bloqueos de fila (`SELECT ... FOR UPDATE`).

---

## 3. Análisis de Consistencia entre Pedido e Inventario

Inspección y pruebas de `OrderService.createOrder()` ([OrderService.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/services/OrderService.ts#L45-L194)):

| Caso de fallo / concurrencia | Comportamiento observado | Evaluación |
| :--- | :--- | :---: |
| **Falla el guardado del inventario (`inventoryRepo.saveMany`)** | Se lanza `StorageError` antes de llamar a `orderRepo.save()`. No se crea ningún pedido huérfano y `JsonFileStore` preserva el archivo previo mediante escritura atómica. | **Consistente** |
| **Falla el guardado del pedido (`orderRepo.save`) en escenario secuencial** | El bloque `catch` restaura `originalInventorySnapshots` y relanza el error. El inventario vuelve a su estado previo sin descuento parcial. | **Consistente (solo secuencial)** |
| **Falla el guardado del pedido con otra reserva concurrente (Test 4)** | **DEFECTO CRÍTICO:** Orden A lee `reserved: 0`, reserva `+1`, luego falla al guardar pedido. Durante esa ventana, Orden B reserva `+2`. El rollback de Orden A ejecuta `saveMany(originalInventorySnapshots)` y **sobrescribe `reserved` a `0`, eliminando la reserva y el movimiento `mov-concurrent-B` de Orden B**. | **INCONSISTENTE (Pérdida de datos)** |
| **Dos pedidos simultáneos por el mismo producto (Test 3)** | **DEFECTO CRÍTICO:** Ambos leen el mismo `available`, ambos crean pedido en `orders.json`, y la segunda escritura de inventario sobrescribe a la primera. | **INCONSISTENTE (Sobreventa + reserva perdida)** |
| **Falla el rollback compensatorio** | El `.catch(() => undefined)` silencia un fallo secundario de rollback; si el disco falla en ambos pasos, el stock queda reservado sin pedido asociado (requiere reconciliación/alerta). | **Riesgo medio** |
| **Excepción intermedia durante validación** | Todas las validaciones (cliente, productos activos, precios, stock) ocurren antes de cualquier escritura. No deja mutaciones parciales. | **Consistente** |

---

## 4. Análisis de Máquina de Estados (`updateOrderStatus`)

Inspección de `OrderService.updateOrderStatus()` ([OrderService.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/services/OrderService.ts#L211-L320)):

- **Exposición externa:** Confirmado que `updateOrderStatus()` está disponible **únicamente a nivel interno** en `OrderService`. **No existe ningún Route Handler HTTP** que lo exponga (`src/app/api/orders/[id]/route.ts` solo exporta `GET`).
- **Comportamiento secuencial (Test 6 — PASS):**
  - Transiciones permitidas (`PENDING_PAYMENT -> CONFIRMED -> PREPARING -> SHIPPED -> DELIVERED`, y cancelaciones permitidas) funcionan correctamente.
  - Transiciones prohibidas (ej. `CONFIRMED -> DELIVERED`, `CANCELLED -> CANCELLED`) lanzan `InvalidStateTransitionError` (`409`).
  - Cancelar desde `PENDING_PAYMENT` libera `reserved` (`5 -> 3 -> 5` disponible).
  - Confirmar desde `PENDING_PAYMENT` descuenta definitivamente `stock` y baja `reserved` (`stock: 5 -> 3`, `reserved: 2 -> 0`).
  - Cancelar desde `CONFIRMED` repone `stock` (`3 -> 5`).
- **Comportamiento concurrente (Test 5 — FALLO):**
  - Dos llamadas simultáneas `updateOrderStatus(orderId, 'CONFIRMED')` **ambas leen `status: 'PENDING_PAYMENT'` antes de que la primera escriba**, por lo que **ambas se resuelven con éxito (`fulfilledCount: 2, rejectedCount: 0`)** en lugar de rechazar la segunda como transición repetida.
  - Además, el bloque `catch` de `updateOrderStatus()` usa el mismo patrón de rollback por snapshot completo (`saveMany(originalSnapshots)`), susceptible al mismo problema de sobrescritura de cambios concurrentes que `createOrder()`.
  - Nota adicional: Al pasar `PENDING_PAYMENT -> CONFIRMED`, `order.paymentStatus` no se actualiza automáticamente (permanece `PENDING`), lo cual debe coordinarse explícitamente con los eventos de pago en Phase 4.

---

## 5. Análisis de Privacidad y Seguridad de Datos

Revisión de `POST /api/customers`, `GET /api/customers/[id]`, `POST /api/orders` y `GET /api/orders/[id]`:

### 5.1 Evaluación de `?email=` y `x-customer-email` (`assertCustomerEmailAccess`)

En [http.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/api/http.ts#L26-L42), el acceso a `GET /api/customers/[id]` y `GET /api/orders/[id]` exige coincidencia exacta entre `?email=` (o `x-customer-email`) y `owner.email`.

**¿Permite suplantación o acceso a información de terceros?**
- **Sí, si un tercero conoce o descubre el par `(id, email)`:** El correo electrónico **no es un secreto** (es un identificador público/semipúblico). Cualquier persona con acceso a ambos valores puede consultar el teléfono, documento de identidad (`DNI`/`RUC`), dirección completa de entrega y detalle de pedidos del cliente sin demostrar posesión de la cuenta.
- **Exposición por query string (`?email=`):** Enviar PII en la URL expone el correo electrónico en logs de servidor/reverse proxy, historial del navegador y cabeceras `Referer`.
- **Diferenciación `404` vs `401`/`403` (Oráculo de existencia):** En ambos endpoints `GET`, primero se busca el registro (`getCustomerById` / `getOrderById`, que retorna `404` si no existe) y **después** se valida `email` (`401`/`403`). Esto permite a un atacante sin credenciales distinguir si un `id` existe o no antes de autenticarse.

### 5.2 Otros riesgos identificados en los endpoints

- **Suplantación de `customerId` en `POST /api/orders`:** `POST /api/orders` acepta cualquier `customerId` en el body sin comprobar que quien invoca el endpoint sea el dueño de ese cliente. Un atacante que conozca un `customerId` puede crear pedidos a nombre de otro cliente y **bloquear/acaparar inventario (DoS de stock)** mediante reservas en `PENDING_PAYMENT` que nunca expiran (no hay TTL de reserva).
- **Enumeración de correos en `POST /api/customers`:** Retorna `409 Conflict` cuando el correo ya existe, permitiendo verificar si un correo está registrado. Además, en `CheckoutPage` un cliente recurrente con el mismo correo recibe `409` al intentar comprar de nuevo.
- **Ausencia de rate limiting y expiración (TTL) de reservas:** Sin limitación de tasa ni expiración automática de pedidos `PENDING_PAYMENT`, un script puede agotar todo el inventario en segundos.

### 5.3 Requisitos para resolverlo en Phase 3 (Autenticación)

1. Autenticación real basada en sesión HTTP-only segura (Auth.js / Clerk / Supabase Auth) con verificación de propiedad (`session.user.id === resource.customerId`) en servidor.
2. Para compras como invitado (*guest checkout*), emitir un **token firmado de un solo propósito / alto entropía** (`orderAccessToken` con HMAC/JWT y expiración) en lugar de usar `?email=`.
3. Eliminar `?email=` de query strings y unificar respuestas `401`/`404` para evitar oráculos de existencia.
4. Implementar rate limiting y TTL de expiración de reservas de inventario.

---

## 6. Matriz de Cobertura de Pruebas (13 Tests Existentes)

| # | Archivo | Comportamiento probado | Resultado | Escenarios importantes NO cubiertos |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `tests/repositories.test.ts` | Archivo inexistente → default + persistencia + sin `.tmp` | PASS | Error real de E/S en `fs.rename` o permisos de disco |
| 2 | `tests/repositories.test.ts` | Inicialización desde semilla (`bootstrapFromPath`) | PASS | Archivo semilla corrupto durante bootstrap |
| 3 | `tests/repositories.test.ts` | JSON corrupto → `StorageError` sin rutas internas | PASS | Esquema JSON válido pero con campos faltantes |
| 4 | `tests/repositories.test.ts` | Archivo previo intacto ante fallo de validación | PASS | — |
| 5 | `tests/repositories.test.ts` | 15 escrituras concurrentes vía `store.update()` | PASS | **No probaba concurrencia en servicios (`reserveStock` / `createOrder`)** |
| 6 | `tests/catalog-inventory.test.ts` | Listado activo, filtros categoría/marca, ID/slug, 404 | PASS | Filtro por subcategoría jerárquica (`parentId`) |
| 7 | `tests/catalog-inventory.test.ts` | Disponibilidad, reserva, liberación, venta, stock negativo | PASS | **Concurrencia en `reserveStock` / `commitSale` (falló en auditoría)** |
| 8 | `tests/customers-orders.test.ts` | Creación cliente, duplicado `409`, rechazo `cardNumber` | PASS | Validación de `documentType`/`documentNumber` y `findOrCreateByEmail` |
| 9 | `tests/customers-orders.test.ts` | Pedido válido, cálculo servidor, reserva, confirmación, transición inválida | PASS | **Cancelación desde `PENDING_PAYMENT`/`CONFIRMED`, `updateOrderStatus` concurrente** |
| 10 | `tests/customers-orders.test.ts` | Producto inexistente, `DRAFT`, precio manipulado, `total` cliente, stock insuficiente | PASS | Pedido por debajo del umbral de envío (`shipping = 80`) |
| 11 | `tests/customers-orders.test.ts` | Rollback secuencial cuando falla `orderRepo.save()` | PASS | **Rollback cuando otro pedido modifica inventario concurrentemente (falló en auditoría)** |
| 12 | `tests/api.test.ts` | `GET /api/products`, `/products/[id]`, `/categories`, `/brands`, `/inventory/[id]` | PASS | `GET /api/products?brand=` y `?featured=true`; `404` en `/inventory/[id]` |
| 13 | `tests/api.test.ts` | JSON malformado `400`, `POST/GET customers`, `POST/GET orders`, `401/403` | PASS | `x-customer-email` header, oráculo `404` vs `401`, `POST /api/orders` con `customerId` ajeno |

---

## 7. Hallazgos Clasificados por Severidad

### Críticos
1. **C1 — Condición de carrera TOCTOU en `InventoryService` y `OrderService.createOrder()`:** Permite sobreventa real (`2` pedidos persistidos para `1` unidad de stock) y pérdida masiva de reservas (`10` reservas concurrentes dejan `reserved = 1`).
2. **C2 — Rollback por snapshot completo sobrescribe cambios concurrentes:** `saveMany(originalInventorySnapshots)` en `OrderService.createOrder()` y `updateOrderStatus()` borra reservas válidas de otros pedidos ocurridas en paralelo.

### Altos
3. **H1 — Doble transición concurrente en `OrderService.updateOrderStatus()`:** Dos confirmaciones simultáneas del mismo pedido ambas tienen éxito sin lanzar `InvalidStateTransitionError`.
4. **H2 — `POST /api/orders` no valida propiedad de `customerId` ni limita reservas:** Permite crear pedidos usando el `customerId` de terceros y acaparar inventario indefinidamente (no existe TTL de reserva).
5. **H3 — Privacidad basada en `?email=` / `x-customer-email` no es autenticación segura:** El correo no es un secreto, `?email=` se filtra en logs/URLs y el orden de consulta expone oráculo `404` vs `401`.

### Medios
6. **M1 — Cliente recurrente bloqueado en Checkout (`409 Conflict`):** `CheckoutPage` llama siempre a `POST /api/customers`; si el cliente ya compró antes con ese correo, recibe `409` y no puede completar un segundo pedido.
7. **M2 — Fallo silencioso de rollback secundario:** `.catch(() => undefined)` en la compensación de inventario oculta fallos de recuperación sin dejar registro de auditoría/alerta.
8. **M3 — Ausencia de TTL/expiración en reservas `PENDING_PAYMENT`:** Las unidades reservadas por pedidos abandonados nunca se liberan automáticamente.

### Bajos
9. **L1 — Brechas en la suite de 13 tests:** No cubren concurrencia a nivel de servicios, rollback bajo concurrencia, cancelación de pedidos ni envíos con costo (`subtotal < 1500`).
10. **L2 — `paymentStatus` desacoplado de `CONFIRMED`:** Al confirmar un pedido en `updateOrderStatus()`, `paymentStatus` permanece en `PENDING` (aceptable mientras no exista Phase 4, pero debe documentarse/coordinarse).

---

## 8. Recomendaciones Concretas

### Correcciones inmediatas recomendadas para cerrar Phase 2 (sin cambiar arquitectura ni añadir PostgreSQL)
1. **Mover las operaciones atómicas de inventario al contrato `InventoryRepository`:**
   - Añadir métodos atómicos al contrato (por ejemplo: `reserveBatch(items, referenceId)`, `releaseBatch(items, referenceId)`, `commitSaleBatch(items, referenceId)`, `adjust(productId, delta, reason)`) cuya implementación en `JsonInventoryRepository` ejecute **validación + mutación + movimiento dentro de una sola llamada a `store.update(...)`**.
   - Esto elimina por completo las condiciones de carrera TOCTOU intra-proceso (C1) y prepara el contrato exacto que luego implementará PostgreSQL con `SELECT ... FOR UPDATE`.
2. **Reemplazar el rollback por snapshot completo por una compensación por delta (`releaseBatch`):**
   - Si falla `orderRepo.save()` en `createOrder()`, invocar `inventoryRepo.releaseBatch(items, orderId)` en lugar de `saveMany(originalInventorySnapshots)`. Así el rollback solo descuenta sus propias unidades reservadas y **nunca borra reservas concurrentes de otros pedidos** (C2).
3. **Serializar `updateOrderStatus()` con operación atómica en `OrderRepository`:**
   - Añadir `transitionStatus(orderId, expectedFromStatus, nextStatus)` (optimistic concurrency check / atomic update dentro de `store.update()`) para que solo una de dos llamadas concurrentes pueda pasar de `PENDING_PAYMENT` a `CONFIRMED` (H1).
4. **Añadir las pruebas de concurrencia y rollback concurrente a `tests/`** para que queden protegidas contra regresiones en `npm test` (L1).
5. **Permitir flujo de cliente recurrente en Checkout** (usando resolución controlada o manejando `409` sin exponer PII) una vez se defina el flujo de invitados (M1).

### Requisitos obligatorios para Phase 3 y Phase 4 (Pre-Producción)
- Sustituir `Json*Repository` por `Postgres*Repository` con transacciones SQL ACID (`SELECT ... FOR UPDATE`) para concurrencia multi-instancia real.
- Implementar autenticación real (sesiones/JWT) y tokens firmados para guest checkout, eliminando `?email=` de la URL.
- Implementar rate limiting y job de expiración (TTL) para liberar reservas de pedidos `PENDING_PAYMENT` abandonados.

---

## 9. Veredicto Final

**VEREDICTO: REQUIERE CORRECCIONES**

Aunque la arquitectura por capas, el catálogo de electrodomésticos, los 9 endpoints REST y las operaciones secuenciales están bien construidos, los hallazgos **C1 (sobreventa y pérdida de reservas concurrentes)**, **C2 (rollback sobrescribiendo cambios concurrentes)** y **H1 (doble confirmación concurrente)** han sido reproducidos empíricamente en un único proceso local y deben corregirse en los repositorios/servicios antes de aprobar la consistencia de Phase 2 o avanzar a Phase 3.
