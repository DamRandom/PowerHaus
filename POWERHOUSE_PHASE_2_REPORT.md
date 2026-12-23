# PowerHaus — Phase 2 Report: Backend Real y Persistencia JSON

**Fecha de actualización:** 22 de diciembre de 2026
**Repositorio:** `d:\AI\Projects\PowerHaus\powerhaus`
**Enfoque comercial:** E-commerce premium de **electrodomésticos** en Perú (`es-PE`, moneda `PEN`).
**Veredicto técnico:** **PHASE 2 APPROVED WITH LIMITATIONS** (ver [POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md](file:///d:/AI/Projects/PowerHaus/powerhaus/POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md)).

---

## 1. Qué se implementó y corrigió en Phase 2

1. **Arquitectura por capas desacoplada (`src/server/`):**
   - **Domain:** Entidades de electrodomésticos (`Product` con `salesCount`, `Category` jerárquica, `Brand`, `InventoryRecord` + movimientos, `Customer`, `Order`), errores tipados (`DomainError`), reglas (`inventoryRules`, `orderRules`), 6 contratos de repositorio (incluyendo operaciones atómicas en `InventoryRepository` y `OrderRepository`) y 4 contratos de integraciones futuras (`PaymentProvider`, `PaymentRepository`, `PaymentWebhookHandler`, `ElectronicInvoicingProvider`).
   - **Application:** Validación estricta (`schemas.ts`) y 4 servicios (`CatalogService`, `InventoryService`, `CustomerService`, `OrderService`).
   - **Infrastructure:** Motor atómico `JsonFileStore`, separación `data/seed/` (versionado) vs `data/runtime/` (excluido en `.gitignore`) y 6 repositorios `Json*Repository`.
   - **API:** 9 endpoints REST en `src/app/api/` con manejo centralizado de errores (`src/server/api/http.ts`).
2. **Endurecimiento de concurrencia y consistencia (Auditoría Técnica Final):**
   - Operaciones atómicas en `JsonInventoryRepository` (`reserveBatch`, `releaseBatch`, `commitSaleBatch`, `restockBatch`, `adjustStock`) ejecutando validación + delta + movimiento dentro de un solo lock de `JsonFileStore.update()`.
   - Compensación de `OrderService.createOrder()` migrada de snapshot completo a **delta rollback** (`releaseBatch`), evitando sobrescribir reservas concurrentes de otros pedidos.
   - Transición atómica `OrderRepository.transitionStatus()` para impedir confirmaciones concurrentes duplicadas y dobles descuentos/liberaciones.
   - Orden de validación de privacidad en `GET /api/customers/[id]` y `GET /api/orders/[id]` ajustado para devolver `401` antes de revelar si un ID existe (`404`).

---

## 2. Endpoints REST Disponibles

| Método | Ruta | Función | Códigos HTTP |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/products` | Catálogo activo con filtros (`category`, `brand`, `inStock`, `minPrice`, `maxPrice`, `search`, `sort`, `limit`) | `200`, `500` |
| `GET` | `/api/products/[id]` | Producto activo por ID o slug | `200`, `404`, `500` |
| `GET` | `/api/categories` | Categorías activas ordenadas (jerárquicas) | `200`, `500` |
| `GET` | `/api/brands` | Marcas activas | `200`, `500` |
| `GET` | `/api/inventory/[productId]` | Disponibilidad (`stock`, `reserved`, `available`, `inStock`) | `200`, `404`, `500` |
| `POST` | `/api/customers` | Crea cliente validado (rechaza duplicados y campos prohibidos) | `201`, `400`, `409`, `500` |
| `GET` | `/api/customers/[id]` | Consulta cliente (resguardo temporal `x-customer-email` / `?email=`; **no es autenticación**) | `200`, `401`, `403`, `404` |
| `POST` | `/api/orders` | Crea pedido con cálculo en servidor y reserva atómica de inventario | `201`, `400`, `404`, `409`, `500` |
| `GET` | `/api/orders/[id]` | Consulta pedido (resguardo temporal `x-customer-email` / `?email=`; **no es autenticación**) | `200`, `401`, `403`, `404` |

---

## 3. Resultados de Validación Final

| Verificación | Comando | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| Pruebas automatizadas | `npm test` | **PASS** | 6 suites, **24 / 24 tests aprobados**, 0 fallos |
| TypeScript | `npx tsc --noEmit` | **PASS** | Exit code `0`, 0 errores |
| ESLint | `npm run lint` | **PASS** | Exit code `0`, 0 errores, 0 advertencias |
| Production Build | `npm run build` | **PASS** | Exit code `0`, 23 / 23 rutas compiladas |

---

## 4. Limitaciones Pendientes (Fuera de Phase 2)

1. **Almacenamiento JSON local:** Garantiza consistencia intra-proceso local, pero **no** persiste en serverless (Vercel) ni coordina múltiples procesos/instancias. Requiere PostgreSQL con transacciones ACID antes de producción.
2. **Sin autenticación real:** `x-customer-email` / `?email=` no es autenticación; `POST /api/orders` no verifica propiedad de `customerId` y no existe TTL de reservas ni rate limiting.
3. **Integraciones diferidas:** PostgreSQL/ORM, autenticación (Phase 3), Culqi (Phase 4), SUNAT/IGV definitivo (Phase 5) y backoffice administrativo.
