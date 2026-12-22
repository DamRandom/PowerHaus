# PowerHaus — Arquitectura del Backend (Fase 2)

## 1. Visión General por Capas

El backend de PowerHaus está estructurado bajo una arquitectura en capas con inversión de dependencias (`src/server/`), diseñada para que la lógica de negocio sea completamente independiente del mecanismo de almacenamiento (actualmente JSON local; en el futuro PostgreSQL).

```mermaid
flowchart TD
    API["API Layer\nsrc/app/api/* + src/server/api/http.ts"]
    UI["Storefront Server Components\nsrc/services/productService.ts"]
    DI["Composition Root\nsrc/server/container.ts"]
    APP["Application Layer\nCatalogService · InventoryService\nCustomerService · OrderService\nschemas.ts"]
    DOM["Domain Layer\nEntities · Rules · Errors\nRepository Interfaces · Future Contracts"]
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

## 2. Responsabilidades y Reglas de Dependencia

| Capa | Ubicación | Qué contiene | De qué puede depender |
| :--- | :--- | :--- | :--- |
| **Domain** | `src/server/domain/` | Entidades (`Product`, `Category`, `Brand`, `InventoryRecord`, `Customer`, `Order`), reglas (`inventoryRules`, `orderRules`), errores (`DomainError`), interfaces de repositorios y contratos de integraciones futuras. | Nada externo (TypeScript puro). |
| **Application** | `src/server/application/` | Casos de uso (`CatalogService`, `InventoryService`, `CustomerService`, `OrderService`) y validación estricta de payloads (`schemas.ts`). | Solo `Domain`. Nunca importa `fs` ni repositorios JSON. |
| **Infrastructure** | `src/server/infrastructure/` | `JsonFileStore`, `dataPaths`, y las 6 implementaciones `Json*Repository`. | `Domain` y módulos de servidor de Node.js (`node:fs`, `node:path`). |
| **Composition Root** | `src/server/container.ts` | Instancia repositorios concretos y los inyecta en los servicios de aplicación. | `Application` e `Infrastructure`. |
| **API** | `src/app/api/*`, `src/server/api/http.ts` | Route Handlers de Next.js, parseo JSON, guardia temporal de privacidad y traducción de `DomainError` a códigos HTTP. | `Container`, `Domain` (errores) y `next/server`. |

---

## 3. Contratos de Repositorio

Definidos en `src/server/domain/repositories/`:

1. `ProductRepository`: `findAll(filter?)`, `findById(id)`, `findBySlug(slug)`, `findBySku(sku)`
2. `CategoryRepository`: `findAll(onlyActive?)`, `findById(id)`, `findBySlug(slug)`
3. `BrandRepository`: `findAll(onlyActive?)`, `findById(id)`, `findBySlug(slug)`
4. `InventoryRepository`: `findAll()`, `findByProductId(productId)`, `save(record)`, `saveMany(records)`
5. `CustomerRepository`: `findAll()`, `findById(id)`, `findByEmail(email)`, `save(customer)`
6. `OrderRepository`: `findAll()`, `findById(id)`, `findByOrderNumber(orderNumber)`, `findByCustomerId(customerId)`, `save(order)`

---

## 4. Contratos de Integraciones Futuras (Sin Implementación en Fase 2)

Definidos en `src/server/domain/contracts/`:

- `PaymentProvider`: contrato para crear intentos de cobro (`CARD`, `YAPE`, `PAGOEFECTIVO` en céntimos PEN) y reembolsos con `idempotencyKey`.
- `PaymentRepository`: persistencia de referencias de transacciones sin almacenar PAN ni CVV.
- `PaymentWebhookHandler`: verificación criptográfica de firma y procesamiento idempotente de eventos.
- `ElectronicInvoicingProvider`: emisión y consulta de estado de comprobantes electrónicos SUNAT (`BOLETA`, `FACTURA`, `CREDIT_NOTE`).

---

## 5. Flujo de Datos: Creación de un Pedido (`POST /api/orders`)

1. `src/app/api/orders/route.ts` parsea el JSON con `parseJsonBody()` y llama a `orderService.createOrder(body)`.
2. `validateCreateOrderInput()` rechaza campos prohibidos (`cardNumber`, `cvv`, `total`, `subtotal`, `status`) y valida tipos/formatos.
3. `OrderService` verifica que `customerId` exista, consolida líneas por `productId`, valida que cada producto exista y esté `ACTIVE`, compara `expectedUnitPrice` (si fue enviado) contra el precio del catálogo, y comprueba stock disponible (`stock - reserved >= quantity`).
4. `calculateOrderTotals()` calcula `subtotal`, `shipping`, `taxes` (desacoplado) y `total` exclusivamente en el servidor.
5. Se persiste la reserva de inventario en lote (`inventoryRepo.saveMany()`) y luego el pedido (`orderRepo.save()`). Ante cualquier error al guardar el pedido, se ejecuta compensación restaurando el snapshot previo de inventario.
6. La API retorna `201 Created` con el pedido persistido o un código HTTP mapeado desde `DomainError` sin exponer rutas ni stack traces.

---

## 6. Cómo sustituir JSON por PostgreSQL sin cambiar los Casos de Uso

1. Incorporar cliente/ORM de PostgreSQL (Prisma o Drizzle) y definir el esquema relacional equivalente a las entidades de `src/server/domain/entities/` (incluyendo `inventory_movements` como tabla append-only).
2. Implementar `PostgresProductRepository`, `PostgresCategoryRepository`, `PostgresBrandRepository`, `PostgresInventoryRepository`, `PostgresCustomerRepository` y `PostgresOrderRepository` en `src/server/infrastructure/postgres/` cumpliendo exactamente las interfaces de `src/server/domain/repositories/`.
3. Añadir una abstracción `UnitOfWork` / transacción SQL (`BEGIN ... SELECT FOR UPDATE ... COMMIT`) en `OrderService` para sustituir el rollback compensatorio en memoria por transacciones ACID nativas de PostgreSQL.
4. En `src/server/container.ts`, reemplazar las instancias `Json*Repository` por `Postgres*Repository` (por ejemplo, controlado por `STORAGE_DRIVER=postgres`).
5. **Ningún Route Handler ni regla de dominio requiere reescritura.**
