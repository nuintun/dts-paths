/**
 * @module index
 */

import {
  DEFAULT_CONCURRENCY,
  DEFAULT_EXCLUDE,
  DEFAULT_MAP_EXTENSION,
  DEFAULT_MAP_SPECIFIER,
  DEFAULT_ON_RESOLVE_FAILED,
  IMPORTER_EXT_RE,
  resolveCompilerOptions,
  SCAN_DTS_RE
} from './shared';
import { scan } from './scanner';
import scheduleTasks from 'p-limit';
import { API } from 'typescript/sync';
import { rename } from 'node:fs/promises';
import { createModuleResolver } from './resolver';
import { OnResolveFailed, Options } from './types';
import { rewriteSpecifiersInFile } from './rewriter';

export type {
  MapExtension,
  MapExtensionContext,
  MapSpecifier,
  MapSpecifierContext,
  OnResolveFailed,
  OnResolveFailedContext,
  Options,
  TsConfig
} from './types';
export type { Filter } from './scanner';

function throwIfRejected(results: PromiseSettledResult<void>[]): void {
  for (const result of results) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
  }
}

/**
 * @function resolvePaths
 * @param root the root directory to scan for typescript files
 * @param options the options for resolving paths
 * @description scan-stage entry read errors are skipped and do not interrupt processing
 */
export async function resolvePaths(
  root: string,
  {
    exclude = DEFAULT_EXCLUDE,
    tsconfig = './tsconfig.json',
    concurrency = DEFAULT_CONCURRENCY,
    mapSpecifier = DEFAULT_MAP_SPECIFIER,
    mapExtension = DEFAULT_MAP_EXTENSION,
    onResolveFailed = DEFAULT_ON_RESOLVE_FAILED
  }: Options = {}
): Promise<Set<string>> {
  const api = new API();

  try {
    let onResolveFailedError: unknown;
    let hasOnResolveFailedError = false;

    const importers: string[] = [];
    const changed = new Set<string>();
    const schedule = scheduleTasks(concurrency);

    const handleResolveFailed: OnResolveFailed = context => {
      try {
        onResolveFailed(context);
      } catch (error) {
        if (!hasOnResolveFailedError) {
          onResolveFailedError = error;
          hasOnResolveFailedError = true;
        }
      }
    };
    const compilerOptions = resolveCompilerOptions(api, tsconfig);
    const moduleResolver = api.createModuleResolver(compilerOptions);

    try {
      const files = scan(root, path => SCAN_DTS_RE.test(path) && !exclude(path), schedule);

      for await (const file of files) {
        importers.push(file);
      }

      const program = api.createProgram(importers, compilerOptions);

      try {
        const resolveModule = createModuleResolver(moduleResolver);
        const rewriteTasks = importers.map(importer => {
          return schedule(async () => {
            if (await rewriteSpecifiersInFile(program, importer, mapSpecifier, resolveModule, mapExtension, handleResolveFailed)) {
              changed.add(importer);
            }
          });
        });

        throwIfRejected(await Promise.allSettled(rewriteTasks));

        if (hasOnResolveFailedError) {
          throw onResolveFailedError;
        }

        const renameTasks = importers.map(importer => {
          return schedule(async () => {
            const path = importer.replace(IMPORTER_EXT_RE, extname => {
              return mapExtension({ path: importer, extname });
            });

            if (path !== importer) {
              await rename(importer, path);

              if (changed.delete(importer)) {
                changed.add(path);
              }
            }
          });
        });

        throwIfRejected(await Promise.allSettled(renameTasks));

        return changed;
      } finally {
        program.dispose();
      }
    } finally {
      moduleResolver.dispose();
    }

  } finally {
    api.close();
  }
}
