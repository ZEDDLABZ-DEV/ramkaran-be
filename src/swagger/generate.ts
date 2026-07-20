/**
 * Writes the generated OpenAPI 3.0 specification to `swagger.json` at the
 * project root. Run with: `npm run swagger:generate`.
 */
import 'module-alias/register';
import fs from 'fs';
import path from 'path';
import { swaggerSpec } from './index';

const outFile = path.resolve(process.cwd(), 'swagger.json');

fs.writeFileSync(outFile, JSON.stringify(swaggerSpec, null, 2), 'utf-8');

const pathCount = Object.keys((swaggerSpec as any).paths || {}).length;
// eslint-disable-next-line no-console
console.log(`✅ Wrote OpenAPI spec with ${pathCount} paths to ${outFile}`);
