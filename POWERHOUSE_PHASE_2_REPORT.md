# PowerHaus — Phase 2 Report: Backend Real y Persistencia JSON

**Fecha:** 21 de diciembre de 2026  
**Repositorio:** `d:\AI\Projects\PowerHaus\powerhaus`  
**Rama:** `main`  
**Enfoque comercial:** E-commerce premium de **electrodomésticos** en Perú (`es-PE`, moneda `PEN`).  
**Alcance:** Arquitectura por capas, persistencia real en archivos JSON en servidor, servicios de negocio con invariantes reales, API REST en Next.js App Router, contratos de integraciones futuras (sin implementar Culqi/SUNAT/PostgreSQL/Auth) y suite de pruebas automatizadas.

---

## 1. Qué se implementó

1. **Arquitectura por capas desacoplada (`src/server/`):**
   - **Domain:** Entidades estrictas de electrodomésticos (`Product`, `Category` jerárquica, `Brand`, `InventoryRecord` + movimientos, `Customer`, `Order`), errores tipados (`DomainError` y subclases), reglas de negocio (`inventoryRules`, `orderRules`), 6 contratos de repositorio independientes del almacenamiento y 4 contratos de integraciones futuras (`PaymentProvider`, `PaymentRepository`, `PaymentWebhookHandler`, `ElectronicInvoicingProvider`).
   - **Application:** Validación estricta de entrada (`schemas.ts`) y 4 servicios de casos de uso (`CatalogService`, `InventoryService`, `CustomerService`, `OrderService`).
   - **Infrastructure:** Motor de persistencia atómica `JsonFileStore` exclusivo de servidor, separación `data/seed/` (versionado) vs `data/runtime/` (excluido de Git) y 6 implementaciones `Json*Repository`.
   - **Composition Root:** `src/server/container.ts` centraliza el ensamblado de repositorios y servicios.
2. **Catálogo de electrodomésticos (`data/seed/`):**
   - 7 categorías principales (incluyendo subcategoría jerárquica): `Refrigeración` (+ `Refrigeradoras No Frost`), `Lavado y secado`, `Cocina`, `Pequeños electrodomésticos`, `Limpieza`, `Televisores y entretenimiento`, `Climatización`.
   - 3 marcas de muestra y 7 productos (6 `ACTIVE` + 1 `DRAFT` para pruebas de reglas sobre productos inactivos), con atributos técnicos de electrodomésticos (`model`, `sku`, `dimensions`, `weight`, `warranty`, `energyEfficiency`, `specifications`, `currency: "PEN"`), e imágenes SVG minimalistas en `public/products/appliances/`.
3. **API REST en Next.js App Router (`src/app/api/`):**
   - Manejo centralizado de errores (`src/server/api/http.ts`) sin filtrar stack traces ni rutas de disco.
   - Guardia temporal de privacidad (`?email=` o `x-customer-email`) en `GET /api/customers/[id]` y `GET /api/orders/[id]` para impedir enumeración libre por ID antes de introducir autenticación real.
4. **Integración del storefront con el backend real sin tocar el diseño visual de Fase 1:**
   - `ProductService` delega en `CatalogService` (eliminando el mock de muebles `src/data/products.json`).
   - `CheckoutPage` consume `POST /api/customers` y `POST /api/orders`, mostrando el `orderNumber` y el total calculado por el servidor (sin datos de tarjetas).
   - Navbar, Footer, CSS Modules, responsive y accesibilidad de Fase 1 se conservaron intactos.

---

## 2. Archivos y módulos creados o modificados

### Creados
- **Domain:** `src/server/domain/errors.ts`, `entities/{product,category,brand,inventory,customer,order}.ts`, `rules/{inventoryRules,orderRules}.ts`, `repositories/{Product,Category,Brand,Inventory,Customer,Order}Repository.ts`, `contracts/{PaymentProvider,PaymentRepository,PaymentWebhookHandler,ElectronicInvoicingProvider}.ts`
- **Application:** `src/server/application/validation/schemas.ts`, `services/{Catalog,Inventory,Customer,Order}Service.ts`
- **Infrastructure & DI:** `src/server/infrastructure/storage/{JsonFileStore,dataPaths}.ts`, `repositories/Json{Product,Category,Brand,Inventory,Customer,Order}Repository.ts`, `src/server/container.ts`, `src/server/api/http.ts`
- **API Routes:** `src/app/api/products/route.ts`, `src/app/api/products/[id]/route.ts`, `src/app/api/categories/route.ts`, `src/app/api/brands/route.ts`, `src/app/api/inventory/[productId]/route.ts`, `src/app/api/customers/route.ts`, `src/app/api/customers/[id]/route.ts`, `src/app/api/orders/route.ts`, `src/app/api/orders/[id]/route.ts`
- **Seed & Visuales:** `data/seed/{categories,brands,products,inventory}.json`, `public/products/appliances/{refrigerator,washer,cooktop,espresso,television,ac}.svg`
- **Tests:** `tsconfig.test.json`, `tests/register-alias.cjs`, `tests/test-helpers.ts`, `tests/{repositories,catalog-inventory,customers-orders,api}.test.ts`
- **Documentación:** `POWERHOUSE_PHASE_2_REPORT.md`, `POWERHOUSE_ARCHITECTURE.md`, `POWERHOUSE_JSON_STORAGE.md`

### Modificados / Eliminados
- **Modificados:** `.gitignore` (exclusión de `/data/runtime/` y `/.test-dist/`), `package.json` (script `test`), `eslint.config.mjs`, `src/types/index.ts`, `src/services/productService.ts`, `src/context/CartContext.tsx`, `src/lib/format.ts`, `src/components/product/ProductCard.tsx`, `src/components/cart/CartDrawer.tsx`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/products/page.tsx`, `src/app/products/ProductsClient.tsx`, `src/app/products/[slug]/page.tsx`, `src/app/products/[slug]/ProductDetailClient.tsx`, `src/app/checkout/page.tsx`.
- **Eliminado:** `src/data/products.json` (antiguo catálogo de prueba de muebles).

---

## 3. Endpoints REST disponibles

| Método | Ruta | Función | Códigos HTTP |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/products` | Lista productos activos (`?category=`, `?brand=`, `?featured=`) con stock operativo | `200`, `500` |
| `GET` | `/api/products/[id]` | Obtiene producto activo por ID o slug | `200`, `404`, `500` |
| `GET` | `/api/categories` | Lista categorías activas ordenadas (con `parentId` jerárquico) | `200`, `500` |
| `GET` | `/api/brands` | Lista marcas activas | `200`, `500` |
| `GET` | `/api/inventory/[productId]` | Consulta disponibilidad (`stock`, `reserved`, `available`, `inStock`) | `200`, `404`, `500` |
| `POST` | `/api/customers` | Crea cliente validado (rechaza duplicados y campos prohibidos) | `201`, `400`, `409`, `500` |
| `GET` | `/api/customers/[id]` | Consulta cliente (requiere `?email=` o `x-customer-email` coincidente) | `200`, `401`, `403`, `404` |
| `POST` | `/api/orders` | Crea pedido calculando importes en servidor y reservando inventario | `201`, `400`, `404`, `409`, `500` |
| `GET` | `/api/orders/[id]` | Consulta pedido (requiere `?email=` o `x-customer-email` del propietario) | `200`, `401`, `403`, `404` |

*(No se exponen endpoints administrativos ni de mutación de estados sin autenticación.)*

---

## 4. Reglas de negocio verificadas

- Todos los importes (`lineTotal`, `subtotal`, `shipping`, `taxes`, `total`) se calculan exclusivamente en el servidor.
- Rechazo de productos inexistentes (`404`), productos inactivos/`DRAFT` (`400`), cantidades `<= 0` o decimales (`400`), totales enviados por el cliente (`400`), y precios unitarios manipulados (`400`).
- Consolidación de líneas duplicadas del mismo `productId` dentro de un pedido antes de verificar stock.
- Prevención estricta de stock negativo (`stock >= 0`, `stock >= reserved`, `requested <= stock - reserved`).
- **Compensación ante fallo:** Si falla `orderRepo.save()` tras reservar inventario, `OrderService` revierte automáticamente el inventario al snapshot previo para impedir descuentos parciales.
- Máquina de estados en `OrderService.updateOrderStatus()` con liberación automática de stock en cancelaciones y descuento definitivo al confirmar (`PENDING_PAYMENT -> CONFIRMED`).
- Cálculos tributarios (`taxes`) separados del subtotal y marcados como pendientes hasta implementar reglas fiscales SUNAT.

---

## 5. Pruebas ejecutadas y resultados

| Verificación | Comando | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| Pruebas automatizadas | `npm test` | **PASS** | 4 suites, **13 / 13 tests aprobados**, 0 fallos (1.38 s) |
| TypeScript | `npx tsc --noEmit` | **PASS** | Exit code 0, 0 errores |
| ESLint | `npm run lint` | **PASS** | Exit code 0, 0 errores, 0 advertencias |
| Production Build | `npm run build` | **PASS** | Exit code 0, 23/23 rutas compiladas y generadas |

---

## 6. Limitaciones pendientes (Fuera de Fase 2)

1. **Persistencia temporal JSON:** No apta para despliegue serverless (Vercel) ni producción multi-instancia (ver [POWERHOUSE_JSON_STORAGE.md](file:///d:/AI/Projects/PowerHaus/powerhaus/POWERHOUSE_JSON_STORAGE.md)). Debe migrarse a PostgreSQL antes de habilitar webhooks y pagos reales.
2. **Sin autenticación real:** La verificación `?email=` / `x-customer-email` en `GET /api/customers/[id]` y `GET /api/orders/[id]` es únicamente un resguardo temporal de Fase 2 y **no es segura ni suficiente para producción**.
3. **Integraciones diferidas:** Sin PostgreSQL/ORM, sin Culqi (Fase 4), sin SUNAT/IGV definitivo (Fase 5), sin panel administrativo y sin pasarela de envío real por Ubigeo.
4. **Datos de catálogo de muestra:** Los 6 electrodomésticos activos y 3 marcas son registros referenciales de prueba; los datos técnicos comerciales verificados se cargarán posteriormente.
