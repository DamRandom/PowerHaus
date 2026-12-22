import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { JsonFileStore } from '../src/server/infrastructure/storage/JsonFileStore';
import { StorageError } from '../src/server/domain/errors';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

interface SampleItem {
  id: string;
  count: number;
}

const isSampleArray = (data: unknown): data is SampleItem[] =>
  Array.isArray(data) &&
  data.every(
    (x) =>
      typeof x === 'object' &&
      x !== null &&
      typeof (x as SampleItem).id === 'string' &&
      typeof (x as SampleItem).count === 'number'
  );

describe('JsonFileStore & Persistencia JSON Real', () => {
  it('devuelve valor por defecto cuando el archivo no existe y persiste al escribir', async () => {
    const dir = await createTempDataDir();
    try {
      const filePath = path.join(dir, 'runtime', 'items.json');
      const store = new JsonFileStore<SampleItem[]>({
        filePath,
        defaultValue: () => [],
        validate: isSampleArray,
      });

      const initial = await store.read();
      assert.deepEqual(initial, []);

      await store.write([{ id: 'a1', count: 5 }]);

      // Releer desde una instancia nueva para verificar persistencia real en disco
      const freshStore = new JsonFileStore<SampleItem[]>({
        filePath,
        defaultValue: () => [],
        validate: isSampleArray,
      });
      const reloaded = await freshStore.read();
      assert.deepEqual(reloaded, [{ id: 'a1', count: 5 }]);

      // Verificar que no quedaron archivos temporales (.tmp)
      const runtimeFiles = await fs.readdir(path.join(dir, 'runtime'));
      assert.deepEqual(runtimeFiles, ['items.json']);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('inicializa archivo operativo desde archivo semilla (bootstrapFromPath)', async () => {
    const dir = await createTempDataDir();
    try {
      const seedPath = path.join(dir, 'seed', 'sample.json');
      const runtimePath = path.join(dir, 'runtime', 'sample.json');
      await fs.writeFile(seedPath, JSON.stringify([{ id: 'seed-1', count: 10 }]), 'utf-8');

      const store = new JsonFileStore<SampleItem[]>({
        filePath: runtimePath,
        bootstrapFromPath: seedPath,
        defaultValue: () => [],
        validate: isSampleArray,
      });

      const data = await store.read();
      assert.deepEqual(data, [{ id: 'seed-1', count: 10 }]);

      // El archivo operativo debe haberse creado en runtime/
      const stat = await fs.stat(runtimePath);
      assert.ok(stat.isFile());
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('lanza StorageError ante JSON corrupto y no filtra rutas internas', async () => {
    const dir = await createTempDataDir();
    try {
      const filePath = path.join(dir, 'runtime', 'corrupt.json');
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, '{ invalid json !!!', 'utf-8');

      const store = new JsonFileStore<SampleItem[]>({
        filePath,
        defaultValue: () => [],
        validate: isSampleArray,
      });

      await assert.rejects(
        () => store.read(),
        (err: unknown) => {
          assert.ok(err instanceof StorageError);
          assert.ok(!err.message.includes(dir));
          return true;
        }
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('preserva el archivo previo intacto si falla la validación antes de escribir', async () => {
    const dir = await createTempDataDir();
    try {
      const filePath = path.join(dir, 'runtime', 'atomic.json');
      const store = new JsonFileStore<SampleItem[]>({
        filePath,
        defaultValue: () => [],
        validate: isSampleArray,
      });

      await store.write([{ id: 'valid', count: 1 }]);

      await assert.rejects(
        () => store.write([{ id: 123 as unknown as string, count: 2 }]),
        StorageError
      );

      const afterFailedWrite = await store.read();
      assert.deepEqual(afterFailedWrite, [{ id: 'valid', count: 1 }]);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('serializa escrituras concurrentes sin pérdida de actualizaciones (lost updates)', async () => {
    const dir = await createTempDataDir();
    try {
      const filePath = path.join(dir, 'runtime', 'concurrent.json');
      const store = new JsonFileStore<SampleItem[]>({
        filePath,
        defaultValue: () => [],
        validate: isSampleArray,
      });

      await Promise.all(
        Array.from({ length: 15 }, (_, idx) =>
          store.update((items) => {
            const next = [...items, { id: `item-${idx}`, count: idx }];
            return { nextData: next, result: next.length };
          })
        )
      );

      const finalItems = await store.read();
      assert.equal(finalItems.length, 15);
    } finally {
      await removeTempDataDir(dir);
    }
  });
});
