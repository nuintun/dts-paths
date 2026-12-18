/**
 * @module rewriter
 */

import {
  isExportDeclaration,
  isExternalModuleReference,
  isImportDeclaration,
  isImportEqualsDeclaration,
  isImportTypeNode,
  isLiteralTypeNode,
  isStringLiteral
} from 'typescript/ast/is';
import { API, ModuleKind } from 'typescript/sync';
import { Node } from 'typescript/ast';
import { toRelative } from './shared';
import MagicString from 'magic-string';
import { ResolveModule } from './resolver';
import { readFile, writeFile } from 'node:fs/promises';
import { MapExtension, MapSpecifier, OnResolveFailed } from './types';

/**
 * @function transformFile
 * @description transforms a typescript file by rewriting its module specifiers
 * @param api the TypeScript API instance
 * @param path the file path of the typescript file to transform
 * @param content the content of the typescript file
 * @param mapSpecifier a function that maps module specifiers
 * @param resolveModule a function that resolves module names to resolved modules
 * @param mapExtension a function that maps file extensions based on the importer
 * @param onResolveFailed a callback function that is called when module resolution fails
 */
function transformFile(
  api: API,
  path: string,
  content: string,
  mapSpecifier: MapSpecifier,
  resolveModule: ResolveModule,
  mapExtension: MapExtension,
  onResolveFailed: OnResolveFailed
) {
  const source = new MagicString(content);
  const lease = api.createSourceFile(path, content);

  try {
    const sourceFile = lease.sourceFile;

    /**
     * @function rewriteSpecifier
     * @description rewrites a module specifier if it can be resolved
     * @param literal the string literal representing the module specifier
     */
    function rewriteSpecifier(literal: Node, resolutionMode?: ModuleKind.CommonJS | ModuleKind.ESNext) {
      if (!isStringLiteral(literal)) {
        return;
      }

      const specifier = literal.text;
      const mappedSpecifier = mapSpecifier({ specifier, importer: path });
      const resolved = resolveModule(mappedSpecifier, path, resolutionMode);

      if (resolved) {
        let resolvedSpecifier: string;

        if (resolved.isExternalLibraryImport) {
          resolvedSpecifier = mappedSpecifier;
        } else {
          resolvedSpecifier = toRelative(path, resolved.resolvedFileName, mapExtension);
        }

        if (resolvedSpecifier !== specifier) {
          source.overwrite(literal.getStart(sourceFile) + 1, literal.getEnd() - 1, resolvedSpecifier);
        }
      } else {
        onResolveFailed({ specifier, importer: path });
      }
    }

    /**
     * @function visit
     * @description visits each node in the AST and rewrites module specifiers
     * @param node the current ast node being visited
     */
    function visit(node: Node) {
      let literal: Node | undefined;
      let resolutionMode: ModuleKind.CommonJS | ModuleKind.ESNext | undefined;

      if (isImportDeclaration(node) || isExportDeclaration(node)) {
        // import/export ... from 'module'
        literal = node.moduleSpecifier;
        resolutionMode = ModuleKind.ESNext;
      } else if (isImportTypeNode(node) && isLiteralTypeNode(node.argument)) {
        // import('...')
        literal = node.argument.literal;
        resolutionMode = ModuleKind.ESNext;
      } else if (isImportEqualsDeclaration(node) && isExternalModuleReference(node.moduleReference)) {
        // import ... = require('...')
        literal = node.moduleReference.expression;
        resolutionMode = ModuleKind.CommonJS;
      }

      if (literal) {
        rewriteSpecifier(literal, resolutionMode);
      }

      node.forEachChild(visit);
    }

    visit(sourceFile);

    return source;
  } finally {
    lease.dispose();
  }
}

/**
 * @function rewriteSpecifiersInFile
 * @description Rewrites module specifiers in a typescript file
 * @param api the TypeScript API instance
 * @param path the file path of the typescript file to rewrite
 * @param mapSpecifier a function that maps module specifiers
 * @param resolveModule a function that resolves module names to resolved modules
 * @param mapExtension a function that maps file extensions based on the importer
 * @param onResolveFailed a callback function that is called when module resolution fails
 */
export async function rewriteSpecifiersInFile(
  api: API,
  path: string,
  mapSpecifier: MapSpecifier,
  resolveModule: ResolveModule,
  mapExtension: MapExtension,
  onResolveFailed: OnResolveFailed
): Promise<boolean> {
  const content = await readFile(path, 'utf8');
  const source = transformFile(api, path, content, mapSpecifier, resolveModule, mapExtension, onResolveFailed);

  if (source.hasChanged()) {
    await writeFile(path, source.toString());

    return true;
  }

  return false;
}
