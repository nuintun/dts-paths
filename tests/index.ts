/**
 * @module index
 */

import test from 'node:test';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { resolvePaths } from 'dts-paths';
import { join, relative, resolve } from 'node:path';
import type { OnResolveFailedContext } from 'dts-paths';
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const cjs = require('dts-paths') as typeof import('dts-paths');

interface Workspace {
  dts: string;
  root: string;
}

interface TsConfig {
  compilerOptions: {
    rootDir: string;
    paths: Record<string, string[]>;
    module: 'esnext' | 'nodenext';
    moduleResolution: 'bundler' | 'nodenext';
  };
}

const DTS_RE = /\.d\.ts$/i;
const FIXTURE_DTS = resolve('tests/dts');
const SNAPSHOTS = resolve('tests/snapshots');

function createTsConfig(root: string, nodeNext = false): TsConfig {
  return {
    compilerOptions: {
      rootDir: root,
      module: nodeNext ? 'nodenext' : 'esnext',
      moduleResolution: nodeNext ? 'nodenext' : 'bundler',
      paths: {
        '/*': [`${root}/*`]
      }
    }
  };
}

async function scanDtsFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  const waiting: string[] = [root];

  let current: string | undefined;

  while ((current = waiting.pop())) {
    for (const entry of await readdir(current, {
      withFileTypes: true
    })) {
      const path = join(current, entry.name);

      if (entry.isDirectory()) {
        waiting.push(path);
      } else if (entry.isFile() && DTS_RE.test(entry.name)) {
        files.push(path);
      }
    }
  }

  return files;
}

async function createWorkspace(prefix = 'dts-paths-test-'): Promise<Workspace> {
  const root = await mkdtemp(join(tmpdir(), prefix));
  const dts = join(root, 'dts');

  await cp(FIXTURE_DTS, dts, {
    recursive: true
  });

  return { dts, root };
}

test('rewrite result should match static snapshots', async test => {
  const { dts, root } = await createWorkspace();

  test.after(async () => {
    await rm(root, {
      force: true,
      recursive: true
    });
  });

  await resolvePaths(dts, {
    tsconfig: createTsConfig(dts)
  });

  const dtsFiles = await scanDtsFiles(dts);
  const snapshotFiles = await scanDtsFiles(SNAPSHOTS);

  assert.equal(dtsFiles.length, snapshotFiles.length);

  const snapshotMap = new Map<string, string>(snapshotFiles.map(file => [relative(SNAPSHOTS, file), file]));

  for (const file of dtsFiles) {
    const path = relative(dts, file);
    const snapshotFile = snapshotMap.get(path);

    assert.ok(snapshotFile, `missing snapshot for ${path}`);

    const [actual, expected] = await Promise.all([readFile(file, 'utf8'), readFile(snapshotFile, 'utf8')]);

    assert.equal(actual, expected, `rewritten content mismatch for ${path}`);
  }
});

test('rewrite should be idempotent on copied dts directory', async test => {
  const { dts, root } = await createWorkspace('dts-paths-idempotent-');

  test.after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const first = await resolvePaths(dts, {
    tsconfig: createTsConfig(dts)
  });
  const second = await resolvePaths(dts, {
    tsconfig: createTsConfig(dts)
  });

  assert.ok(first.size > 0);
  assert.equal(second.size, 0);
});

test('onResolveFailed should be called for unresolved module specifiers', async test => {
  const { dts, root } = await createWorkspace('dts-paths-on-resolve-failed-');

  test.after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const unresolvedSpecifier = './missing';
  const failed: OnResolveFailedContext[] = [];
  const unresolvedImporter = join(dts, 'unresolved.d.ts');

  await writeFile(unresolvedImporter, `export * from '${unresolvedSpecifier}';\n`);

  await resolvePaths(dts, {
    tsconfig: createTsConfig(dts),
    onResolveFailed: context => {
      failed.push(context);
    }
  });

  assert.deepEqual(failed, [
    {
      specifier: unresolvedSpecifier,
      importer: unresolvedImporter
    }
  ]);
});

test('NodeNext resolution should respect import and require conditions', async test => {
  const { dts, root } = await createWorkspace('dts-paths-nodenext-');

  test.after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const packageRoot = join(dts, 'node_modules', 'conditional-package');
  const importImporter = join(dts, 'importer.d.mts');
  const requireImporter = join(dts, 'require-importer.d.cts');
  const failed: OnResolveFailedContext[] = [];

  await import('node:fs/promises').then(({ mkdir }) => mkdir(packageRoot, { recursive: true }));
  await writeFile(
    join(packageRoot, 'package.json'),
    JSON.stringify({
      name: 'conditional-package',
      exports: {
        '.': {
          import: {
            types: './import.d.mts',
            default: './import.js'
          }
        }
      }
    })
  );
  await writeFile(join(packageRoot, 'import.d.mts'), 'export type Value = string;\n');
  await writeFile(importImporter, "export type { Value } from 'conditional-package';\n");
  await writeFile(requireImporter, "import Package = require('conditional-package');\nexport type Value = Package.Value;\n");

  await resolvePaths(dts, {
    tsconfig: createTsConfig(dts, true),
    onResolveFailed: context => {
      failed.push(context);
    }
  });

  assert.deepEqual(failed, [
    {
      specifier: 'conditional-package',
      importer: requireImporter
    }
  ]);
});

test('CommonJS and ESM exports should expose the same API', async () => {
  const esm = await import('dts-paths');

  assert.equal(typeof esm.resolvePaths, 'function');
  assert.equal(typeof cjs.resolvePaths, 'function');
});

test('onResolveFailed errors should reject resolvePaths', async test => {
  const { dts, root } = await createWorkspace('dts-paths-on-resolve-error-');

  test.after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const unresolvedImporter = join(dts, 'unresolved.d.ts');
  const expected = new Error('resolution failed');

  await writeFile(unresolvedImporter, "export * from './missing';\n");

  await assert.rejects(
    resolvePaths(dts, {
      tsconfig: createTsConfig(dts),
      onResolveFailed() {
        throw expected;
      }
    }),
    { message: expected.message }
  );
});
