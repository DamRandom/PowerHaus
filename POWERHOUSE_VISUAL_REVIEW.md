# PowerHaus — Revisión y Rediseño Visual del Storefront Móvil

**Fecha:** 22 de diciembre de 2026  
**Alcance:** Revisión visual y de UX del storefront orientado a electrodomésticos premium en Perú, conservando la identidad visual "Quiet Luxury" (marfil/alabastro, negro carbón, tipografía editorial) sin modificar arquitectura backend, repositorios JSON, endpoints, pagos ni SUNAT.

---

## 1. Problemas Detectados en Revisión Móvil

1. **Navbar:** Textos `BOLSA` y `MENÚ` poco intuitivos frente a iconos universales; opacidad/separación insuficiente al hacer scroll sobre contenido.
2. **Hero:** `COLECCIÓN 2026` y `DISEÑO ATEMPORAL` con distribución desequilibrada y salto de línea artificial (`<br />`), además de tono editorial aún cercano a mobiliario.
3. **Grid de productos:** 1 columna en móvil con tarjetas casi de pantalla completa y sin jerarquía compacta de catálogo de electrodomésticos.
4. **Sección «Nuestra Filosofía»:** Numeración artificial (`01`, `02`, `03`) y apilamiento vertical innecesariamente alto en móvil.
5. **Footer:** Excesivamente alto con agrupaciones numeradas (`01 // Colecciones`, `02 // Atención al Cliente`), listado extenso de categorías y copy residual de mobiliario.
6. **Consistencia comercial:** Referencias residuales a muebles/mobiliario en `/contact`, `/shipping`, `/returns`, `/warranty` y `Footer`.

---

## 2. Cambios Realizados y Decisiones de Diseño

### Navbar ([Navbar.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/layout/Navbar.tsx), [Navbar.module.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/layout/Navbar.module.css))
- Sustituidos `BOLSA` y `MENÚ` por iconos SVG reconocibles (carrito de compra con contador numérico compacto y menú hamburguesa/cierre) con áreas táctiles de `44×44 px` y `aria-label` descriptivos.
- Aplicado fondo marfil con fallback sólido (`rgba(250, 249, 246, 0.98)`) y `@supports` con `backdrop-filter: blur(20px) saturate(160%)` + borde inferior sutil y sombra ligera al hacer scroll.
- Altura compacta: `64 px` en móvil y `80 px` en escritorio.

### Hero ([page.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/page.tsx), [page.module.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/page.module.css))
- Reorganizado `COLECCIÓN 2026 · DISEÑO ATEMPORAL` en una sola línea editorial equilibrada sin saltos artificiales.
- Actualizado titular y subtítulo a electrodomésticos premium (`PRECISIÓN EN EL HOGAR.` + copy de ingeniería silenciosa y eficiencia energética).
- Eliminada la numeración `01 // Destacados` en la cabecera de la sección destacada.

### Grid Responsive y ProductCard ([globals.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/styles/globals.css), [ProductCard.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/product/ProductCard.tsx), [ProductCard.module.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/product/ProductCard.module.css))
- **Grid responsive real:**
  - Móvil (`360–767 px`): **2 columnas** (`repeat(2, minmax(0, 1fr))`).
  - Tablet (`768–1024 px`) y laptop (`1025–1279 px`): **3 columnas**.
  - Escritorio amplio (`>= 1280 px`): **4 columnas**.
- **Nueva tarjeta compacta:**
  - Contenedor de imagen cuadrado (`aspect-ratio: 1 / 1`) sobre fondo neutro `#F2EFE9` con `object-fit: contain` centrado.
  - Badge comercial contextual (`-X%` cuando existe descuento real, o `EXCLUSIVO` en destacados).
  - Categoría en micro-texto, nombre con `line-clamp: 2` (conservando el nombre completo en el catálogo y en `/products/[slug]`), precio actual destacado, precio anterior tachado e indicador `DISPONIBLE` / `AGOTADO`.
  - Botón `Añadir al carrito` como hermano del `<Link>` (cero elementos interactivos anidados; pulsar el botón abre el carrito sin navegar al detalle).

### Sección «Nuestra Filosofía» ([page.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/page.tsx), [page.module.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/app/page.module.css))
- Eliminada completamente la numeración `01`, `02`, `03`.
- Frase editorial adaptada a electrodomésticos de precisión y tres atributos equivalentes (`Materiales nobles`, `Diseño minimalista`, `Garantía extendida`) en disposición compacta horizontal con wrap limpio en móvil.

### Footer Simplificado y Consistencia Comercial ([Footer.tsx](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/layout/Footer.tsx), [Footer.module.css](file:///d:/AI/Projects/PowerHaus/powerhaus/src/components/layout/Footer.module.css))
- Eliminadas las agrupaciones numeradas (`01 //`, `02 //`), el listado extenso de categorías y todo copy residual de mobiliario.
- Nuevo footer compacto (`219 px` móvil, `169 px` escritorio) con logotipo PowerHaus, enlaces esenciales existentes (`Catálogo`, `Envíos`, `Devoluciones`, `Garantía`, `Contacto`), línea divisoria discreta y aviso de copyright.
- Limpiado todo copy residual de mobiliario en `/contact`, `/shipping`, `/returns`, `/warranty` y `src/lib/format.ts` sin inventar políticas comerciales.

---

## 3. Verificación Técnica y QA Visual (6 Viewports × 4 Rutas)

### Compilación y Calidad Estática
| Comando | Resultado |
| :--- | :---: |
| `npx tsc --noEmit` | **PASS** (exit code 0) |
| `npm run lint` | **PASS** (0 errores, 0 advertencias) |
| `npm run build` | **PASS** (23 / 23 rutas generadas) |

### Matriz Live Chrome (CDP + Inspección Visual de Capturas)

Verificado en producción local (`next start`) con Google Chrome headless y capturas inspeccionadas visualmente en `360 px`, `390 px`, `430 px`, `768 px`, `1024 px` y `1440 px` para `/`, `/products`, `/products/refrigeradora-french-door-520l` y `/checkout`:

| Viewport | Rutas probadas | Overflow horizontal | Columnas `.product-grid` | Altura tarjeta (`ProductCard`) | Altura Footer | Elementos anidados (`a button, button a, nav nav`) | Estado |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `360 px` | 4 / 4 | `false` (`360/360`) | **2** | `303 px` | `219 px` | `0` | **PASS** |
| `390 px` | 4 / 4 | `false` (`390/390`) | **2** | `318 px` | `219 px` | `0` | **PASS** |
| `430 px` | 4 / 4 | `false` (`430/430`) | **2** | `338 px` | `219 px` | `0` | **PASS** |
| `768 px` | 4 / 4 | `false` (`768/768`) | **3** | `390 px` | `191 px` | `0` | **PASS** |
| `1024 px` | 4 / 4 | `false` (`1020/1024`) | **3** | `474 px` | `169 px` | `0` | **PASS** |
| `1440 px` | 4 / 4 | `false` (`1436/1440`) | **4** | `474 px` | `169 px` | `0` | **PASS** |

### Interacciones Verificadas en Navegador Real
- Pulsar `Añadir al carrito` en una tarjeta de `/` abre `CartDrawer` y **permanece en `/`** (`stayedOnHome: true`, `drawerOpen: true`).
- Pulsar la tarjeta navega correctamente al detalle del producto (`cardNavigatedToPdp: true`).
- `Escape` cierra el `CartDrawer`; la cabecera mide `64 px` en móvil con separación visual clara.

---

## 4. Problemas Pendientes / Fuera de Alcance

1. **Fotografía real de producto:** Las tarjetas usan actualmente ilustraciones SVG de muestra para electrodomésticos; reemplazar por fotografía real con fondo uniforme al cargar el catálogo comercial.
2. **Enlaces de redes sociales en Footer:** No existen URLs oficiales configuradas todavía; no se añadieron enlaces ficticios (`#`) para evitar rutas muertas. Se añadirán en cuanto se proporcionen las cuentas oficiales.
3. **Hallazgos de concurrencia de Phase 2:** Documentados por separado en [POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md](file:///d:/AI/Projects/PowerHaus/powerhaus/POWERHOUSE_PHASE_2_TECHNICAL_REVIEW.md) (fuera del alcance visual de esta tarea).
