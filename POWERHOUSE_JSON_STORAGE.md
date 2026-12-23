# PowerHaus — Persistencia JSON Local (Fase 2)

> **ADVERTENCIA DE DESPLIEGUE:** La persistencia en archivos JSON es una solución **estrictamente temporal para desarrollo local y pruebas**. **No es apta para producción ni para entornos serverless** (Vercel, AWS Lambda, Cloud Run sin volumen compartido).

---

## 1. Estructura y Ubicación de Datos

```text
data/
├── seed/                       # VERSIONADO EN GIT (catálogo base de muestra)
│   ├── categories.json         # Categorías jerárquicas de electrodomésticos
│   ├── brands.json             # Marcas de muestra
│   ├── products.json           # Productos de muestra (PEN, con salesCount)
│   └── inventory.json          # Existencias iniciales de referencia
└── runtime/                    # EXCLUIDO DE GIT (.gitignore) — datos operativos
    ├── inventory.json          # Stock vivo, reservas y movimientos (bootstrap desde seed/)
    ├── customers.json          # Clientes registrados operativamente
    └── orders.json             # Pedidos registrados operativamente
```

---

## 2. Garantías Verificadas vs. Limitaciones del Almacenamiento JSON

### Qué SÍ garantiza actualmente (Verificado con pruebas automatizadas)
- **Escritura atómica:** Archivo temporal hermano + `handle.sync()` + `fs.rename()` + limpieza de `.tmp` ante errores.
- **Validación previa a persistencia:** Si los datos no cumplen el esquema, `JsonFileStore` lanza `StorageError` y preserva intacto el archivo previo.
- **Concurrencia intra-proceso sin TOCTOU:** Las operaciones de inventario (`reserveBatch`, `releaseBatch`, `commitSaleBatch`, `restockBatch`, `adjustStock`) y las transiciones de estado (`transitionStatus`) ejecutan lectura, validación y escritura dentro de una **misma llamada a `JsonFileStore.update()`** protegida por `withFileLock(filePath)`.
- **Rollback no destructivo:** La compensación al fallar un pedido usa `releaseBatch()` por delta y no sobrescribe reservas concurrentes de otros pedidos.

### Qué NO garantiza (Limitaciones inherentes a JSON local)
- **Concurrencia entre procesos / multi-instancia:** `fileLocks` reside en memoria de un solo proceso Node.js. Dos procesos o dos instancias serverless simultáneas pueden corromper o perder actualizaciones.
- **Transacción atómica multi-archivo:** `inventory.json` y `orders.json` son dos archivos independientes; aunque el rollback por delta mitiga fallos al guardar el pedido, una caída abrupta del proceso entre ambas escrituras requeriría reconciliación manual (en PostgreSQL esto se resuelve con una única transacción ACID).
- **Persistencia en Vercel / Serverless:** El filesystem en producción serverless es efímero o de solo lectura.
- **Webhooks de pago (Culqi):** Requieren persistencia compartida e idempotente (`UNIQUE(provider, event_id)`) en PostgreSQL antes de producción.

---

## 3. Backup y Recuperación Local

- **Respaldo:** Copiar `data/runtime/` antes de pruebas locales destructivas.
- **Reinicio limpio:** Eliminar `data/runtime/*.json`; `inventory.json` se regenera automáticamente desde `data/seed/inventory.json` en la primera lectura.
- **Archivo corrupto:** `JsonFileStore` detiene la lectura lanzando `StorageError` (sin exponer rutas de disco al cliente HTTP) para evitar sobrescribir silenciosamente datos dañados.
