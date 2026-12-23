# PowerHaus — Arquitectura del Backend (Fase 2)

## 1. Visión General por Capas

El backend de PowerHaus utiliza una arquitectura por capas con inversión de dependencias (`src/server/`), permitiendo sustituir los repositorios JSON locales por PostgreSQL sin modificar los servicios de negocio ni los Route Handlers.

```mermaid
flowchart TD
    API["API Layer\nsrc/app/api/* + src/server/api/http.ts"]
    UI["Storefront Server Components\nsrc/services/productService.ts"]
    DI["Composition Root\nsrc/server/container.ts"]
    APP["Application Layer\nCatalogService · InventoryService\nCustomerService · OrderService\nschemas.ts"]
    DOM["Domain Layer\nEntities · Rules · Errors\nAtomic Repository Contracts · Future Contracts"]
    INFRA["Infrastructure Layer\nJson*Repository · JsonFileStore\n(Sustituible por Postgres*Repository)"]
    FS["Almacenamiento JSON Local\ndata/seed/ (catálogo) + data/runtime/ (operativo)"]

    API --> DI
    UI --> DI
    DI --> APP
    DI --> INFRA
    APP --> DOM
    INFRA --> DOM
    INFRA --> FS
```

---

## 2. Contratos de Repositorio (Incluyendo Operaciones Atómicas)

Definidos en `src/server/domain/repositories/`:

1. **`ProductRepository`:** `findAll(filter?)`, `findById(id)`, `findBySlug(slug)`, `findBySku(sku)`
2. **`CategoryRepository`:** `findAll(onlyActive?)`, `findById(id)`, `findBySlug(slug)`
3. **`BrandRepository`:** `findAll(onlyActive?)`, `findById(id)`, `findBySlug(slug)`
4. **`InventoryRepository`:**
   - Lectura/escritura base: `findAll()`, `findByProductId(productId)`, `save(record)`, `saveMany(records)`
   - **Operaciones atómicas por delta (ejecutadas dentro de la sección crítica):** `reserveBatch(items, referenceId?, reason?)`, `releaseBatch(items, referenceId?, reason?)`, `commitSaleBatch(items, referenceId?, reason?)`, `restockBatch(items, referenceId?, reason?)`, `adjustStock(productId, quantityDelta, reason)`
5. **`CustomerRepository`:** `findAll()`, `findById(id)`, `findByEmail(email)`, `save(customer)`
6. **`OrderRepository`:**
   - Lectura/escritura base: `findAll()`, `findById(id)`, `findByOrderNumber(orderNumber)`, `findByCustomerId(customerId)`, `save(order)`
   - **Transición atómica:** `transitionStatus(orderId, nextStatus, validateTransition)`

---

## 3. Contratos de Integraciones Futuras (Sin Implementación en Phase 2)

Definidos en `src/server/domain/contracts/`:
- `PaymentProvider`, `PaymentRepository`, `PaymentWebhookHandler` (Phase 4 — Culqi)
- `ElectronicInvoicingProvider` (Phase 5 — SUNAT)

---

## 4. Flujo de Datos: Creación y Transición de Pedidos

### `POST /api/orders` → `OrderService.createOrder()`
1. `validateCreateOrderInput()` valida el payload y rechaza totales o campos sensibles enviados por el cliente.
2. Verifica existencia de cliente, productos `ACTIVE`, precios vigentes y consolida líneas duplicadas.
3. `calculateOrderTotals()` calcula `subtotal`, `shipping`, `taxes` y `total` exclusivamente en servidor.
4. `inventoryRepo.reserveBatch()` valida stock y reserva todas las unidades atómicamente dentro del lock de `inventory.json`.
5. `orderRepo.save()` persiste el pedido. Si falla, `inventoryRepo.releaseBatch()` libera únicamente el delta reservado por ese pedido sin alterar reservas concurrentes de otros pedidos.

### `OrderService.updateOrderStatus()` (Interno)
1. `orderRepo.transitionStatus()` valida y aplica el cambio de estado atómicamente dentro del lock de `orders.json` (impidiendo dobles confirmaciones concurrentes).
2. Aplica el delta de inventario correspondiente (`commitSaleBatch`, `releaseBatch` o `restockBatch`).
3. Si falla el inventario, revierte atómicamente solo el estado del pedido a `previousStatus`.

---

## 5. Migración Futura de JSON a PostgreSQL

1. Implementar `Postgres*Repository` cumpliendo exactamente los mismos contratos de `src/server/domain/repositories/`.
2. En `PostgresInventoryRepository` y `PostgresOrderRepository`, ejecutar `reserveBatch` / `releaseBatch` / `commitSaleBatch` / `transitionStatus` dentro de transacciones SQL ACID con `SELECT ... FOR UPDATE` (y opcionalmente un `UnitOfWork` compartido entre pedido e inventario).
3. Cambiar las instancias en `src/server/container.ts`. Ningún servicio ni Route Handler requiere reescritura.
