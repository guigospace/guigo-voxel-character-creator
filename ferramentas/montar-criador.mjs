// montar-criador.mjs — gera app/criador.html (abre direto do disco) colando o motor e os módulos do personagem.
// Uso: node ferramentas/montar-criador.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js', MOTOR + 'cache.js',
  // ordem importa: options.js usa WEAPON_DEFAULTS (weapons/registry.js) ao ser avaliado
  'src/common.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  'src/legacyConfig.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/clothing.js',
  'src/weapons/basic.js', 'src/animations/actions.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js', 'src/characterCache.js', 'src/character.js', 'src/npc.js', 'src/portrait.js',
  'exemplos/espada_flamejante.js',   // exemplo de arma personalizada, para testar no criador
];
const args = ['ferramentas/montar.mjs', '--modelo', 'app/criador.src.html', '--saida', 'app/criador.html',
  '--colado', 'guigo-voxel-engine', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
