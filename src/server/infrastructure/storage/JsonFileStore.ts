import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { StorageError } from '../../domain/errors';

/**
 * Cola de bloqueo en memoria por ruta de archivo para serializar operaciones
 * concurrentes de lectura-modificación-escritura dentro del proceso Node.js local.
 *
 * LIMITACIÓN: Este lock solo protege concurrencia intra-proceso. No sincroniza
 * múltiples instancias serverless ni contenedores distribuidos.
 */
const fileLocks = new Map<string, Promise<void>>();

async function withFileLock<T>(filePath: string, task: () => Promise<T>): Promise<T> {
  const key = path.resolve(filePath);
  const previous = fileLocks.get(key) ?? Promise.resolve();

  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => current);
  fileLocks.set(key, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (fileLocks.get(key) === chained) {
      fileLocks.delete(key);
    }
  }
}

export interface JsonFileStoreOptions<T> {
  filePath: string;
  defaultValue: () => T;
  validate: (data: unknown) => data is T;
  /** Archivo semilla opcional para inicializar datos operativos si aún no existen. */
  bootstrapFromPath?: string;
}

/**
 * Motor de persistencia JSON exclusivo del servidor con:
 * - Escritura atómica (archivo temporal + sync + rename)
 * - Serialización de escrituras concurrentes intra-proceso
 * - Validación estructural antes de leer/escribir
 * - Manejo controlado de archivos inexistentes o JSON corrupto
 */
export class JsonFileStore<T> {
  private readonly filePath: string;
  private readonly defaultValue: () => T;
  private readonly validate: (data: unknown) => data is T;
  private readonly bootstrapFromPath?: string;

  constructor(options: JsonFileStoreOptions<T>) {
    this.filePath = path.resolve(options.filePath);
    this.defaultValue = options.defaultValue;
    this.validate = options.validate;
    this.bootstrapFromPath = options.bootstrapFromPath
      ? path.resolve(options.bootstrapFromPath)
      : undefined;
  }

  async read(): Promise<T> {
    return withFileLock(this.filePath, () => this.readUnlocked());
  }

  async write(data: T): Promise<void> {
    return withFileLock(this.filePath, () => this.writeAtomicUnlocked(data));
  }

  /**
   * Ejecuta lectura, transformación y escritura atómica dentro del mismo lock
   * para evitar condiciones de carrera (lost updates).
   */
  async update<R = T>(
    updater: (current: T) => { nextData: T; result: R } | Promise<{ nextData: T; result: R }>
  ): Promise<R> {
    return withFileLock(this.filePath, async () => {
      const current = await this.readUnlocked();
      const { nextData, result } = await updater(current);
      await this.writeAtomicUnlocked(nextData);
      return result;
    });
  }

  private async readUnlocked(): Promise<T> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      return this.parseAndValidate(raw);
    } catch (error: unknown) {
      const err = error as NodeJS.ErrnoException;
      if (err?.code === 'ENOENT') {
        if (this.bootstrapFromPath) {
          const seeded = await this.readBootstrapFile();
          await this.writeAtomicUnlocked(seeded);
          return seeded;
        }
        return this.defaultValue();
      }
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError('No se pudo leer el almacenamiento local de datos.');
    }
  }

  private async readBootstrapFile(): Promise<T> {
    if (!this.bootstrapFromPath) {
      return this.defaultValue();
    }
    try {
      const raw = await fs.readFile(this.bootstrapFromPath, 'utf-8');
      return this.parseAndValidate(raw);
    } catch (error: unknown) {
      const err = error as NodeJS.ErrnoException;
      if (err?.code === 'ENOENT') {
        return this.defaultValue();
      }
      throw new StorageError('El archivo semilla de inicialización está corrupto o es ilegible.');
    }
  }

  private parseAndValidate(raw: string): T {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new StorageError('Formato JSON inválido en el almacenamiento de datos.');
    }

    if (!this.validate(parsed)) {
      throw new StorageError('Los datos almacenados no cumplen con el esquema esperado.');
    }

    return parsed;
  }

  private async writeAtomicUnlocked(data: T): Promise<void> {
    if (!this.validate(data)) {
      throw new StorageError('Se intentó persistir datos que no cumplen el esquema válido.');
    }

    const dir = path.dirname(this.filePath);
    const tmpName = `.${path.basename(this.filePath)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    const tmpPath = path.join(dir, tmpName);
    const serialized = `${JSON.stringify(data, null, 2)}\n`;

    let handle: fs.FileHandle | null = null;
    try {
      await fs.mkdir(dir, { recursive: true });
      handle = await fs.open(tmpPath, 'w');
      await handle.writeFile(serialized, 'utf-8');
      await handle.sync();
      await handle.close();
      handle = null;

      await fs.rename(tmpPath, this.filePath);
    } catch {
      if (handle) {
        await handle.close().catch(() => undefined);
      }
      await fs.unlink(tmpPath).catch(() => undefined);
      throw new StorageError('No se pudo persistir los datos de forma atómica.');
    }
  }
}
