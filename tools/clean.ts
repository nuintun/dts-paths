/**
 * @module clean
 */

import { rimraf } from 'rimraf';

await rimraf(['.build', '.types', 'cjs', 'esm']);
