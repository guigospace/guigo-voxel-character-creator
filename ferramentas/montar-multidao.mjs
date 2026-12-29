// montar-multidao.mjs — gera exemplos/multidao.html (abre direto do disco) colando o motor, o rig e os módulos do personagem.
// Uso: node ferramentas/montar-multidao.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const RIG = 'node_modules/guigo-voxel-rig/src/';
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js', MOTOR + 'cache.js',
  // o rig (guigo-voxel-rig): base das animações, arquétipos, encaixes, armas, cache e LOD
  RIG + 'common.js', RIG + 'lazyClips.js', RIG + 'animations.js', RIG + 'weaponMesh.js', RIG + 'archetypes.js', RIG + 'sockets.js', RIG + 'weapons.js', RIG + 'cache.js', RIG + 'lod.js',
  // mesma ordem do criador (options.js usa WEAPON_DEFAULTS ao ser avaliado), mais o cache e o LOD
  'src/common.js', 'src/animations/held.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  'src/legacyConfig.js', 'src/parts/store.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/facewear.js', 'src/clothing.js', 'src/skirt.js',
  'src/parts/registry.js', 'src/parts/detail.js', 'src/parts/extraHead.js', 'src/parts/tails.js', 'src/parts/extraFace.js', 'src/parts/extraClothes.js', 'src/parts/animalHeads.js', 'src/parts/modern.js', 'src/parts/underwear.js', 'src/parts/builtin.js',
  RIG + 'basicWeapons.js', 'src/weapons/firearms.js', 'src/animations/gestures.js', 'src/animations/actions.js', 'src/animations/work.js', 'src/animations/firearms.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js',
  'src/characterCache.js', 'src/character.js', 'src/npc.js', 'src/lod.js',
];
const args = ['ferramentas/montar.mjs', '--modelo', 'exemplos/multidao.src.html', '--saida', 'exemplos/multidao.html',
  '--colado', 'guigo-voxel-engine', '--colado', 'guigo-voxel-rig', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
