import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

function recopilar(directorio, salida) {
  for (const entrada of readdirSync(directorio, { withFileTypes: true })) {
    const ruta = join(directorio, entrada.name);
    if (entrada.isDirectory()) {
      recopilar(ruta, salida);
      continue;
    }
    if (entrada.name.endsWith('.prueba.ts')) salida.push(ruta);
  }
}

const archivos = [];
recopilar(join(process.cwd(), 'src'), archivos);
archivos.sort();

if (archivos.length === 0) {
  console.error('No se encontraron pruebas.');
  process.exit(1);
}

let fallos = 0;

for (const archivo of archivos) {
  const resultado = spawnSync('npx', ['--yes', 'tsx', archivo], {
    stdio: 'inherit',
    shell: true,
  });
  if (resultado.status !== 0) fallos += 1;
}

if (fallos > 0) {
  process.exit(1);
}

console.log(`pruebas-ok ${archivos.length}`);
