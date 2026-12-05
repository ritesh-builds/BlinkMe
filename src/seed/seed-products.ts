import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Dynamically run the root scripts/seed-products.ts catalog without breaking TypeScript rootDir boundaries
const scriptPath = resolve(process.cwd(), 'scripts/seed-products.ts');
await import(pathToFileURL(scriptPath).href);
