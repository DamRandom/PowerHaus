# PowerHaus — Phase 1 QA Verification Report

**Date:** December 21, 2026  
**Build Under Test:** Next.js `16.3.1` (Turbopack) production build (`npm run build` + `npm run start` on `http://localhost:3000`)  
**Browser Engine Used:** Local Google Chrome (`--headless=new`) driven via Chrome DevTools Protocol (`Emulation.setDeviceMetricsOverride`) with visual screenshot inspection.

---

## 1. Build, Typecheck & Lint Results

| Command | Exit Code | Result | Observed Output |
| :--- | :---: | :---: | :--- |
| `npx tsc --noEmit` | `0` | **PASS** | Zero TypeScript errors across `src/` |
| `npm run lint` (`eslint .`) | `0` | **PASS** | 0 errors, 0 warnings (ESLint 9 native Flat Config) |
| `npm run build` (`next build`) | `0` | **PASS** | Compiled in 2.3s, TypeScript finished in 4.4s, 15/15 pages generated |

---

## 2. Live Browser Viewport Matrix (25 / 25 Checks Passed)

Executed in headless Chrome via CDP `Emulation.setDeviceMetricsOverride` across all 5 required viewports (`360px`, `390px`, `768px`, `1024px`, `1440px`) and all 5 required routes (`/`, `/products`, `/products/vento-modular-sofa`, `/contact`, `/checkout` with an active cart item).

| Viewport | Route | `scrollWidth` | `innerWidth` | Horizontal Overflow | Nested Interactive (`a button, button a, nav nav`) | Header Height | Status |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `360px` | `/` | `360` | `360` | `false` | `0` | `68px` | **PASS** |
| `360px` | `/products` | `360` | `360` | `false` | `0` | `68px` | **PASS** |
| `360px` | `/products/vento-modular-sofa` | `360` | `360` | `false` | `0` | `68px` | **PASS** |
| `360px` | `/contact` | `360` | `360` | `false` | `0` | `68px` | **PASS** |
| `360px` | `/checkout` | `360` | `360` | `false` | `0` | `68px` | **PASS** |
| `390px` | `/` | `390` | `390` | `false` | `0` | `68px` | **PASS** |
| `390px` | `/products` | `390` | `390` | `false` | `0` | `68px` | **PASS** |
| `390px` | `/products/vento-modular-sofa` | `390` | `390` | `false` | `0` | `68px` | **PASS** |
| `390px` | `/contact` | `390` | `390` | `false` | `0` | `68px` | **PASS** |
| `390px` | `/checkout` | `390` | `390` | `false` | `0` | `68px` | **PASS** |
| `768px` | `/` | `768` | `768` | `false` | `0` | `68px` | **PASS** |
| `768px` | `/products` | `768` | `768` | `false` | `0` | `68px` | **PASS** |
| `768px` | `/products/vento-modular-sofa` | `768` | `768` | `false` | `0` | `68px` | **PASS** |
| `768px` | `/contact` | `768` | `768` | `false` | `0` | `68px` | **PASS** |
| `768px` | `/checkout` | `768` | `768` | `false` | `0` | `68px` | **PASS** |
| `1024px` | `/` | `1020` | `1024` | `false` | `0` | `90px` | **PASS** |
| `1024px` | `/products` | `1020` | `1024` | `false` | `0` | `90px` | **PASS** |
| `1024px` | `/products/vento-modular-sofa` | `1020` | `1024` | `false` | `0` | `90px` | **PASS** |
| `1024px` | `/contact` | `1020` | `1024` | `false` | `0` | `90px` | **PASS** |
| `1024px` | `/checkout` | `1020` | `1024` | `false` | `0` | `90px` | **PASS** |
| `1440px` | `/` | `1436` | `1440` | `false` | `0` | `90px` | **PASS** |
| `1440px` | `/products` | `1436` | `1440` | `false` | `0` | `90px` | **PASS** |
| `1440px` | `/products/vento-modular-sofa` | `1436` | `1440` | `false` | `0` | `90px` | **PASS** |
| `1440px` | `/contact` | `1436` | `1440` | `false` | `0` | `90px` | **PASS** |
| `1440px` | `/checkout` | `1436` | `1440` | `false` | `0` | `90px` | **PASS** |

*Defect caught and fixed during live QA:* Initial `360px` run detected a 13px width expansion (`373px`) on `/products/vento-modular-sofa` and `/checkout` caused by desktop `.btn { padding: 1rem 2.5rem; white-space: nowrap }` on long CTA labels. Adding a mobile `.btn` override in `globals.css` resolved this completely (`360px / 360px` on re-run).

---

## 3. Visual Inspection Findings (Rendered Screenshots)

Visually inspected captured PNGs for `360px` (Homepage, Mobile Menu Open, Footer, PDP, Checkout), `390px`, `768px`, `1024px`, and `1440px`:
- **Header (`360px`, `768px`, `1024px`):** Clean `68px` mobile / `90px` desktop height; translucent alabaster surface prevents hero text from showing behind the header; balanced `PowerHaus` wordmark + `BOLSA` + `MENÚ` controls.
- **Featured Collection (`360px`, `768px`):** Reduced gap after `EXPLORAR CATÁLOGO`; balanced `01 // DESTACADOS` → `Colección Principal` → `VER TODO EL CATÁLOGO` stack; large product photography preserved; badge displays `EXCLUSIVO`.
- **Philosophy Section (`360px`):** Numbered principles (`01`, `02`, `03`) render as aligned single-column rows with subtle horizontal dividers and compact vertical height.
- **Footer (`360px`):** `01 // COLECCIONES`, `02 // ATENCIÓN AL CLIENTE`, and grouped copyright/legal notice fit cleanly with cohesive editorial spacing and no clipping or awkward wrapping.
- **Product Detail (`360px`):** Full-bleed product image stacks cleanly above `← VOLVER AL CATÁLOGO`, `S/ 5,490.00` (with `S/ 6,290.00` struck through), description, and structured specs.
- **Checkout (`360px`):** Single-column form with visible labels, readable placeholders, and zero card inputs.

---

## 4. Interactive Functional Verification (Live Chrome)

| Interactive Test | Result | Observed Behavior |
| :--- | :---: | :--- |
| Add product to bag from PDP | **PASS** | `CartDrawer` (`role="dialog"`) opened immediately (`drawerOpen: true`) |
| Press `Escape` key with `CartDrawer` open | **PASS** | Drawer closed (`drawerClosedByEsc: true`) |
| Open mobile navigation menu at `360px` | **PASS** | `mobile-navigation-drawer` rendered cleanly with primary and support links (`mobileNavVisible: true`) |
| Checkout card input absence check | **PASS** | `0` card/CVC inputs in DOM (`cardInputs: 0`) |
| Submit empty Checkout form | **PASS** | Blocked submission (`checkoutFalselyConfirmed: false`), rendered `7` `role="alert"` field errors |
| Submit empty Contact form | **PASS** | Blocked submission without page reload, rendered `3` `role="alert"` field errors |

---

## 5. Live HTTP / SSR & SEO Verification

| Route | HTTP | `<html lang>` | `<title>` | Canonical | Status |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/` | `200` | `es-PE` | `PowerHaus \| Mobiliario Contemporáneo` | `http://localhost:3000` | **PASS** |
| `/products` | `200` | `es-PE` | `Catálogo \| PowerHaus` | `http://localhost:3000/products` | **PASS** |
| `/products?category=Mesas` | `200` | `es-PE` | `Catálogo \| PowerHaus` | `http://localhost:3000/products` | **PASS** |
| `/products/vento-modular-sofa` | `200` | `es-PE` | `Sofá Modular Vento \| Diseño y Confort \| PowerHaus` | `http://localhost:3000/products/vento-modular-sofa` | **PASS** |
| `/products/mesa-roble-macizo` | `200` | `es-PE` | `Mesa de Centro de Roble Macizo \| PowerHaus` | `http://localhost:3000/products/mesa-roble-macizo` | **PASS** |
| `/products/lampara-arco-lumina` | `200` | `es-PE` | `Lámpara de Pie Arco Lumina \| PowerHaus` | `http://localhost:3000/products/lampara-arco-lumina` | **PASS** |
| `/checkout` | `200` | `es-PE` | `Checkout \| PowerHaus` | *(noindex/nofollow)* | **PASS** |
| `/contact` | `200` | `es-PE` | `Contacto \| PowerHaus` | `http://localhost:3000/contact` | **PASS** |
| `/shipping` | `200` | `es-PE` | `Envíos y Entregas \| PowerHaus` | `http://localhost:3000/shipping` | **PASS** |
| `/returns` | `200` | `es-PE` | `Cambios y Devoluciones \| PowerHaus` | `http://localhost:3000/returns` | **PASS** |
| `/warranty` | `200` | `es-PE` | `Garantía \| PowerHaus` | `http://localhost:3000/warranty` | **PASS** |
| `/robots.txt` | `200` | N/A | `Allow: /`, `Disallow: /checkout`, `Sitemap` present | N/A | **PASS** |
| `/sitemap.xml` | `200` | N/A | 9 `<loc>` URLs (6 static + 3 products) | N/A | **PASS** |

---

## 6. Accessibility Verification Status (Implemented & Code-Reviewed)

| Check Area | Verification Method | Status |
| :--- | :--- | :---: |
| Zero nested interactive elements (`a button`, `button a`, `nav nav`) | Live Chrome DOM query across 25 viewport×route pairs | **PASS (`0` found)** |
| Document language (`lang="es-PE"`) & skip link (`#main-content`) | Live SSR HTML inspection | **PASS** |
| `CartDrawer` `Escape` dismissal | Live Chrome keyboard dispatch | **PASS** |
| Visible form labels, `aria-invalid`, `role="alert"` error messages | Live Chrome form submission + Code review | **PASS** |
| Contrast tokens, `:focus-visible`, `prefers-reduced-motion`, Tab focus trap | Code review | **Implemented & Code-Reviewed** |

*(Note: Manual screen-reader testing with NVDA/VoiceOver and formal third-party WCAG certification have not been performed.)*

---

## 7. Outstanding Limitations (Non-Blocking for Phase 1)

1. **Product Image Originals:** The 3 local product JPEGs (`748 KB`–`989 KB`) are optimized at runtime by `next/image`, but cloud/CDN WebP/AVIF media storage is recommended in Phase 2.
2. **Offline Build Dependency on Google Fonts:** `next/font/google` fetches `Outfit` and `Geist Mono` at build time (requires internet access during `npm run build`).
3. **Commercial Placeholders:** Real Peruvian business details, production domain (`NEXT_PUBLIC_SITE_URL`), shipping rates, legal pages, and INDECOPI Libro de Reclamaciones remain placeholders for later phases.
4. **Online Dependency Vulnerability Audit:** An online `npm audit` against the npm registry was not run in this phase and should be added to CI.
