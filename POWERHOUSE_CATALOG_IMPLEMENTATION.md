# PowerHaus — Implementación del Catálogo y Productos Más Vendidos

**Fecha:** 22 de diciembre de 2026  
**Repositorio:** `d:\AI\Projects\PowerHaus\powerhaus`  
**Alcance:** Campo `salesCount`, selección determinista en servidor de los 6 más vendidos en homepage, y experiencia completa de catálogo en `/products` (filtros combinables, búsqueda, ordenamiento, drawer móvil, sincronización de URL y estados de interfaz) preservando la identidad visual "Quiet Luxury" y la arquitectura por capas de Phase 2.

---

## 1. Campo `salesCount` y Valores Iniciales de Muestra

Se incorporó `salesCount: number` (entero no negativo) en:
- Modelo de dominio: [product.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/domain/entities/product.ts)
- Validación de esquema: [schemas.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/validation/schemas.ts) (`validateSalesCount`) y [JsonProductRepository.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/infrastructure/repositories/JsonProductRepository.ts)
- Datos semilla: [data/seed/products.json](file:///d:/AI/Projects/PowerHaus/powerhaus/data/seed/products.json)

> **Nota:** `salesCount` representa una cantidad histórica **simulada** para desarrollo y clasificación. No se deriva del stock, no se modifica al añadir productos al carrito y **no se muestra al público** en las tarjetas ni en las fichas de producto.

### Valores iniciales en `data/seed/products.json`

| Posición (Más vendidos) | `id` | Producto | `status` | `salesCount` (muestra) |
| :-: | :--- | :--- | :---: | :---: |
| 1 | `prod-lav-110` | Lavaseca Carga Frontal Inverter 11 kg | `ACTIVE` | `64` |
| 2 | `prod-ref-520` | Refrigeradora French Door Inverter 520 L | `ACTIVE` | `52` |
| 3 | `prod-caf-150` | Cafetera Espresso Automática con Molinillo | `ACTIVE` | `41` *(empate resuelto por `id` asc)* |
| 4 | `prod-tv-650` | Televisor OLED 4K Ultra HD 65" | `ACTIVE` | `41` |
| 5 | `prod-coc-900` | Encimera de Inducción Vitrocerámica 4 Zonas | `ACTIVE` | `28` |
| 6 | `prod-ac-120` | Aire Acondicionado Split Inverter 12,000 BTU | `ACTIVE` | `19` |
| *(excluido)* | `prod-draft-999` | Aspiradora Robot Borrador | `DRAFT` | `500` *(excluido por inactivo)* |

---

## 2. Selección de los 6 Más Vendidos en Servidor

Implementado en [CatalogService.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/application/services/CatalogService.ts) (`getBestSellers(limit = 6)`) y expuesto a Server Components mediante `ProductService.getBestSellers(6)`:

1. Filtra únicamente productos con `status === 'ACTIVE'` (excluye `DRAFT` y `ARCHIVED`).
2. Ordena por `salesCount` descendente.
3. Aplica desempate determinista por `id` ascendente (`a.id.localeCompare(b.id)`).
4. Devuelve como máximo 6 productos (o menos si existen menos de 6 productos activos).

La homepage ([src/app/page.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/page.tsx)) consume `await ProductService.getBestSellers(6)` en servidor bajo el bloque «Los más elegidos / Más vendidos» reutilizando `.product-grid` y `ProductCard`.

---

## 3. Catálogo `/products`: Filtros, Búsqueda, Ordenamiento y URL

Toda la lógica de filtrado, búsqueda y ordenamiento vive en un único lugar en servidor (`CatalogService.listProducts`), evitando duplicar reglas entre cliente y servidor. También se extendió `GET /api/products` ([route.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/api/products/route.ts)) para aceptar los mismos parámetros sin crear endpoints redundantes.

### Parámetros de URL soportados (reconstruibles directamente al abrir la URL)

| Parámetro | Ejemplo | Comportamiento |
| :--- | :--- | :--- |
| `category` | `?category=refrigeracion` | Filtra por categoría (ID, slug o nombre, incluyendo subcategorías por `parentId`) |
| `brand` | `?brand=nordic-pro` | Filtra por marca (ID, slug o nombre) |
| `inStock` | `?inStock=true` | Muestra únicamente productos con `availableStock > 0` |
| `minPrice` / `maxPrice` | `?minPrice=1800&maxPrice=3500` | Rango inclusivo de precio en `PEN` |
| `search` | `?search=refrigeradora` | Búsqueda insensible a mayúsculas y tildes sobre **nombre, marca, modelo y SKU** |
| `sort` | `?sort=price-asc` | `relevance` (defecto), `best-sellers`, `price-asc`, `price-desc`, `name-asc` |

### Definición determinista de «Relevancia» (`relevance`)
1. Productos `featured` primero.
2. Productos disponibles (`inStock: true`) primero.
3. Mayor `salesCount` primero.
4. Desempate determinista por `id` ascendente.

### Componentes y Estados de Interfaz
- **Reutilización estricta:** Reutiliza `ProductCard`, `.product-grid` (2 col móvil, 3 col tablet, 4 col escritorio), `Navbar` y `Footer` sin crear una segunda tarjeta.
- **Móvil (`<= 1023 px`):** Botón compacto `Filtros` (con contador de filtros activos) que abre un **drawer lateral accesible** (`role="dialog"`, cierre con `Escape`, bloqueo de scroll, botones `Limpiar` y `Aplicar`).
- **Escritorio (`>= 1024 px`):** Barra de filtros inline (Categoría, Marca, Rango de precios S/, Solo disponibles, Limpiar filtros) + chips removibles de filtros activos.
- **Estados implementados:** Carga ([loading.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/products/loading.tsx) + `useTransition`), error ([error.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/products/error.tsx) con botón `Reintentar`), catálogo vacío y estado sin resultados con botón `Restablecer filtros`.

---

## 4. Pruebas y QA Visual

### Pruebas automatizadas y compilación
| Comando | Resultado | Detalle |
| :--- | :---: | :--- |
| `npm test` | **PASS** | **18 / 18 tests** en 5 suites (incluyendo 5 nuevos tests en [catalog-bestsellers.test.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/tests/catalog-bestsellers.test.ts)) |
| `npx tsc --noEmit` | **PASS** | Exit code 0 |
| `npm run lint` | **PASS** | 0 errores, 0 advertencias |
| `npm run build` | **PASS** | 23 / 23 rutas compiladas |

### QA Visual en Navegador Real (6 Viewports × `/` y `/products`)
Verificado en producción local (`next start`) con Chrome headless (CDP) e inspección visual de capturas en `360 px`, `390 px`, `430 px`, `768 px`, `1024 px` y `1440 px`:
- **Homepage (`/`):** Muestra exactamente los 6 productos activos ordenados por `salesCount` (`Lavaseca` primero, `Refrigeradora` segundo), sin exponer `salesCount` al usuario.
- **Catálogo (`/products`):** Reconstrucción directa desde URL (`/products?brand=nordic-pro&sort=price-asc` → 2 productos en orden correcto), drawer de filtros móvil operativo, 0 overflow horizontal en los 12 pares viewport×ruta, y grid real 2 / 3 / 4 columnas.

---

## 5. Limitaciones Pendientes

1. **Paginación:** Con el catálogo semilla actual (6 productos activos) todos los ítems se muestran en una sola vista; al superar ~24–36 productos en producción se deberá añadir paginación (`page` / `pageSize`) en `CatalogService` y `/products`.
2. **Conteo dinámico por faceta:** Los selectores muestran todas las categorías y marcas activas; el conteo dinámico por combinación de filtros se incorporará junto con la migración a PostgreSQL.
3. **Concurrencia de pedidos (Phase 2):** Los hallazgos de concurrencia de inventario/pedidos documentados en [POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md](file:///d:/AI/Projects/PowerHaus/powerhaus/POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md) permanecen intactos y fuera del alcance de esta tarea de catálogo.
