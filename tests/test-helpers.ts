import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Crea un directorio temporal aislado con copia de `data/seed/`
 * para que cada suite de pruebas opere sobre archivos JSON reales
 * sin contaminar el repositorio.
 */
export async function createTempDataDir(prefix = 'powerhaus-test-'): Promise<string> {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  const seedSrc = path.join(process.cwd(), 'data', 'seed');
  const seedDest = path.join(tempRoot, 'seed');
  await fs.mkdir(seedDest, { recursive: true });

  const files = await fs.readdir(seedSrc);
  for (const file of files) {
    if (file.endsWith('.json')) {
      await fs.copyFile(path.join(seedSrc, file), path.join(seedDest, file));
    }
  }

  return tempRoot;
}

export async function removeTempDataDir(dir: string): Promise<void> {
  await fs.rm(dir, { recursive: true, force: true });
}
