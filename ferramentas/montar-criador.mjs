// montar-criador.mjs — gera app/criador.html (abre direto do disco) colando o motor e os módulos do personagem.
// Uso: node ferramentas/montar-criador.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const libs = [
  MOTOR + 'cores.js', MOTOR + 'voxel.js',
  'src/comum.js', 'src/opcoes.js', 'src/rosto.js', 'src/busto.js', 'src/cabeca.js', 'src/roupas.js',
  'src/animacoes/base.js', 'src/animacoes/acoes.js', 'src/vida.js', 'src/partes.js', 'src/personagem.js',
];
const args = ['ferramentas/montar.mjs', '--modelo', 'app/criador.src.html', '--saida', 'app/criador.html',
  '--colado', 'guigo-voxel-engine', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
