import path from 'node:path';

export interface DataPathsConfig {
  seedDir: string;
  runtimeDir: string;
}

/**
 * Resuelve las rutas de almacenamiento separando:
 * 1. Datos iniciales del catálogo (versionados en Git): data/seed/
 * 2. Datos operativos mutables (excluidos de Git): data/runtime/
 *
 * Permite sobrescribir la raíz mediante POWERHAUS_DATA_DIR (útil para tests aislados).
 */
export function resolveDataPaths(overrideBaseDir?: string): DataPathsConfig {
  const baseDir =
    overrideBaseDir ||
    process.env.POWERHAUS_DATA_DIR ||
    path.join(process.cwd(), 'data');

  return {
    seedDir: path.join(baseDir, 'seed'),
    runtimeDir: path.join(baseDir, 'runtime'),
  };
}
