# PowerHaus — Storefront de Mobiliario (Perú)

Aplicación web de comercio electrónico para mobiliario y objetos contemporáneos del hogar orientada al mercado peruano (`es-PE`, moneda `PEN`).

## Stack Tecnológico

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, TypeScript (strict), CSS Modules y CSS global ("Quiet Luxury")
- **Animaciones:** Framer Motion (con soporte de `prefers-reduced-motion`)
- **Estado temporal (Fase 1):** React Context + `localStorage` (`useSyncExternalStore`) y catálogo local en JSON

## Scripts Disponibles

```bash
npm run dev        # Servidor de desarrollo en http://localhost:3000
npm run build      # Build de producción
npm run start      # Servidor de producción
npm run lint       # Verificación ESLint (Flat Config)
npm run typecheck  # Verificación de tipos TypeScript (tsc --noEmit)
```

## Variables de Entorno

| Variable | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | URL base del sitio para `metadataBase`, `robots.txt` y `sitemap.xml` | `http://localhost:3000` |

## Estado del Proyecto

- **Fase 0:** Auditoría diagnóstica completada.
- **Fase 1 (Actual):** Estabilización de toolchain, diseño responsivo, accesibilidad WCAG 2.1 AA, localización peruana (`es-PE` / `PEN`) y base técnica de SEO.
- **Fases siguientes:** Base de datos, catálogo con variantes e inventario, pasarela de pagos Culqi, facturación electrónica SUNAT, logística Perú y panel administrativo.
