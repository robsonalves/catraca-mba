import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Gate estatico sem dependencias externas: valida a sintaxe de cada arquivo .js
// com `node --check`. Pega erros de parse antes de subir o ambiente ou os testes.
const roots = ['src', 'scripts', 'test'];
const files = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith('.js')) files.push(full);
  }
}

for (const root of roots) {
  try {
    walk(root);
  } catch {
    // raiz ausente e ignorada
  }
}

let failed = 0;
for (const file of files) {
  try {
    execFileSync('node', ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed += 1;
    console.error(`[lint] erro de sintaxe em ${file}`);
    console.error(String(err.stderr || err.message));
  }
}

if (failed > 0) {
  console.error(`[lint] ${failed} arquivo(s) com erro`);
  process.exit(1);
}
console.log(`[lint] ok (${files.length} arquivos)`);
