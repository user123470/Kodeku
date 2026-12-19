// Copies the in-app language runtimes (Python, SQL, Lua) from node_modules into www/
// so they load locally and work offline. Runs as part of `npm run build`.
import { cpSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (...p) => join(root, 'node_modules', ...p);
const www = (...p) => join(root, 'www', ...p);

const jobs = [
  ['pyodide', 'pyodide', ['pyodide.js', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']],
  ['sql.js', 'sqljs', ['dist/sql-wasm.js', 'dist/sql-wasm.wasm']],
  ['wasmoon', 'lua', ['dist/index.js:wasmoon.js', 'dist/glue.wasm']]
];

for (const [pkg, dest, files] of jobs) {
  if (!existsSync(nm(pkg))) { console.error(`Missing ${pkg}. Run "npm ci" first.`); process.exit(1); }
  rmSync(www(dest), { recursive: true, force: true });
  mkdirSync(www(dest), { recursive: true });
  for (const f of files) {
    const [src, rename] = f.split(':');
    const name = rename || src.split('/').pop();
    cpSync(nm(pkg, src), www(dest, name));
  }
  console.log(`runtime ${dest}/ ready`);
}
