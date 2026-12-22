# PowerHaus — Persistencia JSON Local (Fase 2)

> **ADVERTENCIA DE DESPLIEGUE:** La persistencia en archivos JSON es una solución **estrictamente temporal para desarrollo local y pruebas**. **No es apta para producción ni para entornos serverless** (como Vercel, AWS Lambda o Cloud Run sin disco persistente compartido).

---

## 1. Estructura y Ubicación de Datos

El almacenamiento está separado en dos directorios bajo `data/` (configurable mediante `POWERHAUS_DATA_DIR` para aislamiento en pruebas):

```text
data/
├── seed/                       # VERSIONADO EN GIT (catálogo base de referencia)
│   ├── categories.json         # Categorías jerárquicas de electrodomésticos
│   ├── brands.json             # Marcas de muestra
│   ├── products.json           # Productos de muestra (PEN)
│   └── inventory.json          # Existencias iniciales de referencia
└── runtime/                    # EXCLUIDO DE GIT (.gitignore) — datos operativos
    ├── inventory.json          # Stock vivo, reservas y movimientos (bootstrap desde seed/)
    ├── customers.json          # Clientes registrados operativamente
    └── orders.json             # Pedidos registrados operativamente
```

- **Regla de seguridad:** Los archivos solo se leen y escriben desde módulos de servidor (`src/server/infrastructure/`). Ningún componente cliente accede al sistema de archivos.
- **Datos prohibidos:** Nunca se almacenan contraseñas, tokens de sesión, números de tarjeta, fechas de expiración, CVV/CVC ni secretos de pasarelas en estos archivos.

---

## 2. Lectura, Validación y Escrituras Atómicas (`JsonFileStore`)

Implementado en [JsonFileStore.ts](file:///d:/AI/Projects/PowerHaus/powerhaus/src/server/infrastructure/storage/JsonFileStore.ts):

1. **Lectura segura:**
   - Si el archivo no existe (`ENOENT`): si tiene `bootstrapFromPath` (caso de `runtime/inventory.json`), copia atómicamente desde `seed/inventory.json`; de lo contrario retorna `defaultValue()`.
   - Si el JSON está corrupto o no pasa el validador de esquema (`validate`), lanza `StorageError` sin filtrar rutas del sistema de archivos al cliente HTTP.
2. **Validación previa a escritura:** Antes de abrir el archivo temporal, `writeAtomicUnlocked()` ejecuta el validador de esquema. Si falla, lanza `StorageError` y el archivo original permanece intacto.
3. **Escritura atómica:**
   - Crea el directorio destino si no existe (`fs.mkdir(..., { recursive: true })`).
   - Escribe el JSON formateado en un archivo temporal hermano (`.<archivo>.<pid>.<random>.tmp`).
   - Ejecuta `handle.sync()` (`fsync`) para vaciar buffers a disco y cierra el descriptor.
   - Reemplaza el archivo final mediante `fs.rename(tmpPath, filePath)`.
   - Si ocurre cualquier fallo, elimina el archivo `.tmp` en el bloque `catch` para evitar escrituras parciales o basura residual.

---

## 3. Manejo de Concurrencia Local

`JsonFileStore` mantiene un mapa de colas de promesas (`fileLocks: Map<string, Promise<void>>`) indexado por la ruta absoluta de cada archivo:

- Todas las operaciones `read()`, `write()` y `update()` pasan por `withFileLock()`.
- `update()` ejecuta **lectura + transformación + escritura atómica** dentro del mismo turno del lock, evitando condiciones de carrera (*lost updates*) entre solicitudes paralelas en el mismo proceso Node.js (verificado mediante prueba automatizada de 15 escrituras concurrentes).
- **Límite explícito:** Este mecanismo solo coordina concurrencia **dentro de un único proceso Node.js**. No protege contra múltiples procesos, workers independientes ni contenedores escalados horizontalmente.

---

## 4. Backup y Recuperación (Desarrollo Local)

- **Respaldo manual:** Copiar la carpeta `data/runtime/` antes de pruebas destructivas o migraciones locales.
- **Reinicio limpio de datos operativos:** Eliminar `data/runtime/*.json`. En la siguiente solicitud, `inventory.json` se regenerará automáticamente desde `data/seed/inventory.json`, y `customers.json`/`orders.json` comenzarán vacíos.
- **Recuperación ante archivo corrupto:** Si un archivo en `data/runtime/` se corrompe manualmente, `JsonFileStore` detiene la lectura con `StorageError` para evitar sobrescribir datos dañados silenciosamente. Restaurar desde copia de respaldo o regenerar desde `data/seed/`.

---

## 5. Limitaciones en Despliegue Serverless y Requisitos Pre-Producción

| Dimensión | Limitación con JSON | Requisito antes de Producción |
| :--- | :--- | :--- |
| **Persistencia en Serverless (Vercel)** | El sistema de archivos es efímero o de solo lectura en producción; las escrituras locales se pierden entre invocaciones o despliegues. | Migrar a **PostgreSQL** gestionado (Neon, Supabase, RDS). |
| **Concurrencia multi-instancia** | El lock en memoria no existe entre instancias distintas; dos instancias sobrescriben datos mutuamente. | Transacciones ACID y bloqueos por fila (`SELECT ... FOR UPDATE`). |
| **Webhooks de pago (Culqi)** | Los webhooks requieren persistencia compartida, fiable e idempotente (`culqi_events`). | Tabla transaccional con restricción `UNIQUE(provider, event_id)`. |
| **Escalabilidad y consultas** | Cada operación lee y serializa el archivo JSON completo en memoria (`O(n)`). | Índices SQL, paginación y consultas filtradas en BD. |
| **Seguridad y auditoría** | Sin cifrado en reposo gestionado, sin RBAC ni backups automáticos point-in-time. | PostgreSQL con backups PITR, cifrado, autenticación real y logs de auditoría. |
