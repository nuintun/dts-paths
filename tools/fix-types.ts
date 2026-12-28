/**
 * @module fix-types
 */

import { cp } from 'node:fs/promises';
import { resolvePaths } from 'dts-paths';

await Promise.all([
  cp('.types', 'cjs', {
    recursive: true
  }),
  cp('.types', 'esm', {
    recursive: true
  })
]);

const [cjs, esm] = await Promise.all([
  resolvePaths('cjs', {
    tsconfig: {
      extends: './tsconfig.json',
      compilerOptions: {
        rootDir: 'cjs',
        paths: {
          '/*': ['./cjs/*']
        }
      }
    },
    mapExtension({ importer }) {
      return importer ? '.cjs' : '.cts';
    }
  }),
  resolvePaths('esm', {
    tsconfig: {
      extends: './tsconfig.json',
      compilerOptions: {
        rootDir: 'esm',
        paths: {
          '/*': ['./esm/*']
        }
      }
    }
  })
]);

console.log(`fix cjs types: ${cjs.size} files`);
console.log(`fix esm types: ${esm.size} files`);
