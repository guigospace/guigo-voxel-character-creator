// montar-armas-de-fogo.mjs — gera avaliar/armas-de-fogo.html (abre direto do disco): as armas de fogo e a esquiva em todas as animações.
// Uso: node ferramentas/montar-armas-de-fogo.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const RIG = 'node_modules/guigo-voxel-rig/src/';
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js', MOTOR + 'cache.js',
  RIG + 'common.js', RIG + 'lazyClips.js', RIG + 'animations.js', RIG + 'weaponMesh.js', RIG + 'archetypes.js', RIG + 'sockets.js', RIG + 'weapons.js', RIG + 'cache.js', RIG + 'swap.js',
  'src/common.js', 'src/animations/held.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  'src/legacyConfig.js', 'src/parts/store.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/facewear.js', 'src/clothing.js', 'src/skirt.js',
  'src/parts/registry.js', 'src/parts/detail.js', 'src/parts/extraHead.js', 'src/parts/tails.js', 'src/parts/extraFace.js', 'src/parts/extraClothes.js', 'src/parts/animalHeads.js', 'src/parts/modern.js', 'src/parts/underwear.js', 'src/parts/builtin.js',
  RIG + 'basicWeapons.js', 'src/weapons/firearms.js', 'src/animations/gestures.js', 'src/animations/actions.js', 'src/animations/work.js', 'src/animations/firearms.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js', 'src/characterCache.js', 'src/swap.js', 'src/character.js',
];
const args = ['ferramentas/montar.mjs', '--modelo', 'avaliar/armas-de-fogo.src.html', '--saida', 'avaliar/armas-de-fogo.html',
  '--colado', 'guigo-voxel-engine', '--colado', 'guigo-voxel-rig', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
process.exit(spawnSync(process.execPath, args, { stdio: 'inherit' }).status ?? 1);
