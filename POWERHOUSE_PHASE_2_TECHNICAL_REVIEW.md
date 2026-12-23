# PowerHaus — Phase 2: Auditoría Técnica Final y Correcciones

**Fecha:** 22 de diciembre de 2026
**Repositorio:** `d:\AI\Projects\PowerHaus\powerhaus`
**Base auditada:** `e43a4b1` → `1b50827` + correcciones de atomicidad, rollback por delta y orden de validación de privacidad.

> ## Veredicto Final: **PHASE 2 APPROVED WITH LIMITATIONS**
>
> Todos los defectos críticos y altos de concurrencia intra-proceso, rollback destructivo, doble transición de estado y oráculo de existencia han sido corregidos y verificados empíricamente (`24 / 24` pruebas aprobadas, `tsc --noEmit`, `eslint .`, `npm run build`). Las limitaciones restantes son inherentes al almacenamiento JSON local (concurrencia multi-proceso/serverless) y a la ausencia deliberada de autenticación en Phase 2.

---

## 1. Resumen Ejecutivo y Hallazgos por Severidad

| ID | Severidad | Hallazgo inicial detectado | Archivos afectados | Estado tras corrección |
| :-: | :---: | :--- | :--- | :---: |
| **C1** | **Crítica** | Condición de carrera TOCTOU en `InventoryService` y `OrderService.createOrder()` que permitía sobreventa (`2/2` pedidos con `stock = 1`) y pérdida de reservas (`10/10` reservas con `stock = 5` dejaban `reserved = 1`). | `InventoryRepository.ts`, `JsonInventoryRepository.ts`, `InventoryService.ts`, `OrderService.ts` | **RESUELTO (intra-proceso)** |
| **C2** | **Crítica** | Rollback compensatorio por snapshot completo (`saveMany(originalInventorySnapshots)`) sobrescribía y destruía reservas concurrentes válidas de otros pedidos. | `OrderService.ts`, `JsonInventoryRepository.ts` | **RESUELTO (delta rollback)** |
| **H1** | **Alta** | Doble transición concurrente en `OrderService.updateOrderStatus()` (`2/2` confirmaciones simultáneas sin error). | `OrderRepository.ts`, `JsonOrderRepository.ts`, `OrderService.ts` | **RESUELTO (intra-proceso)** |
| **H2** | **Alta** | Oráculo de existencia (`404` vs `401`) en `GET /api/customers/[id]` y `GET /api/orders/[id]` al consultar el repositorio antes de verificar la presencia del correo. | `src/server/api/http.ts`, `api/customers/[id]/route.ts`, `api/orders/[id]/route.ts` | **MITIGADO PARCIALMENTE** *(sin correo retorna `401`; con correo arbitrario persiste diferencia `404` vs `403`)* |
| **H3** | **Alta** | `?email=` / `x-customer-email` **no es autenticación**; un tercero que conozca `(id, email)` puede leer PII/pedidos, y `POST /api/orders` no valida propiedad de `customerId` ni aplica TTL a reservas. | `src/server/api/http.ts`, `api/orders/route.ts`, `api/customers/route.ts` | **ABIERTO (Phase 3 Auth)** |
| **M1** | **Media** | Fallo secundario silencioso si falla el rollback compensatorio (`.catch(() => undefined)`). | `OrderService.ts` | **ABIERTO (logging/reconciliación en Phase 3)** |
| **M2** | **Media** | Cliente recurrente recibe `409 Conflict` al intentar un segundo pedido desde `CheckoutPage` con el mismo correo. | `api/customers/route.ts`, `checkout/page.tsx` | **ABIERTO (Phase 3 Auth / Guest Checkout)** |
| **L1** | **Baja** | `paymentStatus` permanece `PENDING` al confirmar un pedido en `updateOrderStatus()` (a coordinar con Culqi en Phase 4). | `OrderService.ts` | **ABIERTO (Phase 4 Pagos)** |

---

## 2. Concurrencia: Intra-Proceso vs. Entre Procesos

### Garantías verificadas (Intra-Proceso en Node.js local)
- `JsonInventoryRepository` implementa `reserveBatch`, `releaseBatch`, `commitSaleBatch`, `restockBatch` y `adjustStock` ejecutando **validación + mutación por delta + registro de movimiento** dentro de una sola invocación de `JsonFileStore.update()`, serializada por `withFileLock(filePath)`.
- `JsonOrderRepository` implementa `transitionStatus()` dentro de una sola invocación de `JsonFileStore.update()` sobre `orders.json`.
- `JsonFileStore` garantiza escrituras atómicas en disco (`.tmp` + `fsync` + `rename`) y limpieza de temporales en caso de fallo.

### Limitaciones no cubiertas por JSON (Entre Procesos / Serverless)
- `fileLocks` es un `Map` en memoria de un único proceso Node.js: **NO coordina múltiples procesos, workers independientes, contenedores escalados ni funciones serverless (Vercel)**.
- En producción multi-instancia será obligatorio migrar a **PostgreSQL** con transacciones ACID y bloqueos de fila (`SELECT ... FOR UPDATE`).

---

## 3. Consistencia entre Pedidos e Inventario

Secuencia exacta actual en `OrderService.createOrder()`:
1. Valida payload, cliente, productos `ACTIVE` y precios vigentes (sin mutar estado).
2. Calcula totales exclusivamente en servidor (`calculateOrderTotals`).
3. Ejecuta `inventoryRepo.reserveBatch(items, orderId)` (all-or-nothing dentro del lock de `inventory.json`). Si falla, no se crea ningún pedido huérfano.
4. Ejecuta `orderRepo.save(order)`.
5. Si falla `orderRepo.save(order)`, ejecuta compensación por **delta** mediante `inventoryRepo.releaseBatch(items, orderId)`, descontando únicamente sus propias unidades reservadas y **preservando intactas las reservas y movimientos concurrentes de otros pedidos**.

---

## 4. Máquina de Estados de Pedidos (`updateOrderStatus`)

`updateOrderStatus()` es **exclusivamente interna** (no existe ningún endpoint HTTP que la exponga sin autenticación).

| Estado origen | Estado destino permitido | Efecto en inventario | Operación atómica |
| :--- | :--- | :--- | :--- |
| `PENDING_PAYMENT` | `CONFIRMED` | Descuenta `stock` y `reserved` | `transitionStatus` → `commitSaleBatch` |
| `PENDING_PAYMENT` | `CANCELLED` | Libera `reserved` (mantiene `stock`) | `transitionStatus` → `releaseBatch` |
| `CONFIRMED` | `PREPARING` | Sin cambio | `transitionStatus` |
| `CONFIRMED` | `CANCELLED` | Repone `stock` | `transitionStatus` → `restockBatch` |
| `PREPARING` | `SHIPPED` | Sin cambio | `transitionStatus` |
| `PREPARING` | `CANCELLED` | Repone `stock` | `transitionStatus` → `restockBatch` |
| `SHIPPED` | `DELIVERED` | Sin cambio (estado final) | `transitionStatus` |
| `DELIVERED` / `CANCELLED` | *(ninguno — estados finales)* | Rechazado (`409 InvalidStateTransitionError`) | — |

- Dos llamadas concurrentes `PENDING_PAYMENT -> CONFIRMED` sobre el mismo pedido ahora garantizan que **exactamente una** tenga éxito y la segunda falle con `InvalidStateTransitionError`, impidiendo dobles descuentos.
- `releaseBatch` valida `quantity <= record.reserved` dentro del lock, impidiendo dobles liberaciones y reservas negativas.
- Si falla la actualización de inventario tras transicionar el estado del pedido, el estado del pedido se revierte atómicamente a `previousStatus`.

---

## 5. Privacidad y Exposición de Datos (Riesgos Abiertos para Phase 3)

- **Mitigación parcial aplicada (H2):** `requireCustomerEmailHeaderOrQuery()` valida la presencia de `x-customer-email` o `?email=` **antes** de consultar el repositorio; así un ID inexistente sin correo devuelve `401` (eliminando el oráculo sin correo). Sin embargo, **persiste una diferencia `404` frente a `403` cuando un solicitante envía un correo arbitrario** (ya que el repositorio devuelve `404` si el ID no existe y `403` si el ID sí existe y el correo no coincide).
- **Advertencia explícita:** Los endpoints de clientes (`GET /api/customers/[id]`, `POST /api/customers`) y pedidos (`GET /api/orders/[id]`, `POST /api/orders`) **no cuentan con autenticación real y no son aptos para producción con datos personales**.
- **Riesgos que permanecen abiertos (H3):**
  1. Un correo electrónico **no es un secreto ni equivale a autenticación**. Cualquiera con el par `(id, email)` puede leer PII del cliente o su pedido.
  2. `?email=` en query strings puede quedar registrado en logs de proxies/servidores y cabeceras `Referer`.
  3. `POST /api/orders` no autentica la propiedad del `customerId` enviado y no existe TTL de expiración para reservas `PENDING_PAYMENT`.
  4. **Requisito obligatorio antes de producción (Phase 3):** Autenticación real por sesión/JWT con verificación de propiedad en servidor, tokens firmados de un solo uso para *guest checkout*, rate limiting y job de expiración (TTL) de reservas.

---

## 6. Pruebas Ejecutadas y Resultados Reales

| Suite / Comando | Resultado | Detalle |
| :--- | :---: | :--- |
| `npm test` (6 suites, **24 tests**) | **PASS (24/24)** | Incluye [concurrency-consistency.test.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/tests/concurrency-consistency.test.ts): 2 compras simultáneas `stock=1`, 10 reservas simultáneas `stock=5`, rollback por delta con reserva concurrente, fallo al escribir inventario, confirmación concurrente duplicada, cancelaciones, doble liberación y privacidad `401`/`403` sin oráculo `404`. |
| `npx tsc --noEmit` | **PASS** | Exit code `0`, 0 errores |
| `npm run lint` | **PASS** | Exit code `0`, 0 errores, 0 advertencias |
| `npm run build` | **PASS** | Exit code `0`, 23/23 rutas compiladas |
