// montar-criador.mjs — gera app/criador.html (abre direto do disco) colando o motor e os módulos do personagem.
// Uso: node ferramentas/montar-criador.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js',
  // ordem importa: opcoes.js usa PADRAO_ARMAS (armas/registro.js) ao ser avaliado
  'src/comum.js', 'src/animacoes/base.js', 'src/armas/arquetipos.js', 'src/armas/registro.js',
  'src/opcoes.js', 'src/rosto.js', 'src/busto.js', 'src/cabeca.js', 'src/roupas.js',
  'src/armas/basicas.js', 'src/animacoes/acoes.js', 'src/animacoes/armas.js', 'src/vida.js', 'src/partes.js', 'src/personagem.js', 'src/npc.js', 'src/retrato.js',
  'exemplos/espada_flamejante.js',   // exemplo de arma personalizada, para testar no criador
];
const args = ['ferramentas/montar.mjs', '--modelo', 'app/criador.src.html', '--saida', 'app/criador.html',
  '--colado', 'guigo-voxel-engine', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
