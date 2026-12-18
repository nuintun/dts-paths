/**
 * @module compiler
 */

import { dirname } from 'node:path';
import { ModuleKind, ModuleResolver, ResolvedModule } from 'typescript/sync';

/**
 * @typedef ResolveModule
 * @description a function that resolves a module name to a resolved module
 * @param moduleName the module name to resolve
 * @param containingFile the file that contains the module reference
 */
export interface ResolveModule {
  (moduleName: string, containingFile: string, mode?: ModuleKind.CommonJS | ModuleKind.ESNext): ResolvedModule | undefined;
}

/**
 * @function createModuleResolver
 * @description creates a module resolver function
 * @param resolver the TypeScript module resolver
 */
export function createModuleResolver(resolver: ModuleResolver): ResolveModule {
  return function resolveModule(
    moduleName: string,
    containingFile: string,
    mode?: ModuleKind.CommonJS | ModuleKind.ESNext
  ) {
    const { resolvedModule } = resolver.resolveModuleName(moduleName, dirname(containingFile), mode);

    return resolvedModule;
  };
}
