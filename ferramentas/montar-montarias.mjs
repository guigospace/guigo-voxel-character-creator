// montar-montarias.mjs — gera avaliar/montarias.html (abre direto do disco): montarias de terra, ar e água com todas as armas.
// As criaturas vêm do guigo-voxel-creature-creator (dependência só de desenvolvimento). Uso: node ferramentas/montar-montarias.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/', RIG = 'node_modules/guigo-voxel-rig/src/', CRIATURAS = 'node_modules/guigo-voxel-creature-creator/src/';
const criaturas = ['weapons.js', 'types/quadruped.js', 'types/dragon.js', 'types/bird.js', 'types/serpent.js', 'types/octopus.js'].map((f) => CRIATURAS + f);
const montarias = ['definitions', 'seat', 'styles', 'rideClips', 'gear', 'ride'].map((f) => `src/mounts/${f}.js`);
const libs = [
  ...['colors', 'voxel', 'lod', 'cache', 'objects'].map((f) => `${MOTOR}${f}.js`),
  ...['common', 'lazyClips', 'animations', 'weaponMesh', 'archetypes', 'sockets', 'weapons', 'weaponDepth', 'validation', 'cache', 'swap', 'defineRig', 'buildRig'].map((f) => `${RIG}${f}.js`),
  'src/common.js', 'src/animations/held.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  'src/legacyConfig.js', 'src/parts/store.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/facewear.js', 'src/clothing.js', 'src/skirt.js',
  'src/parts/registry.js', 'src/parts/detail.js', 'src/parts/extraHead.js', 'src/parts/tails.js', 'src/parts/extraFace.js', 'src/parts/extraClothes.js', 'src/parts/animalHeads.js', 'src/parts/modern.js', 'src/parts/underwear.js', 'src/parts/builtin.js',
  RIG + 'basicWeapons.js', 'src/weapons/firearms.js', 'src/animations/gestures.js', 'src/animations/actions.js', 'src/animations/work.js', 'src/animations/firearms.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js', 'src/characterCache.js', 'src/swap.js', 'src/character.js',
  criaturas[0], CRIATURAS + 'creature.js', ...criaturas.slice(1), CRIATURAS + 'types/builtin.js',
  ...montarias, 'exemplos/montaria-propria.js',
];
const args = ['ferramentas/montar.mjs', '--modelo', 'avaliar/montarias.src.html', '--saida', 'avaliar/montarias.html',
  ...['guigo-voxel-engine', 'guigo-voxel-rig', 'guigo-voxel-creature-creator'].flatMap((p) => ['--colado', p]),
  ...[...criaturas, ...montarias, RIG + 'basicWeapons.js', 'exemplos/montaria-propria.js'].flatMap((l) => ['--isolado', l]),
  '--ocultar', criaturas[0] + '#equipWeapons',   // o do personagem é o que a página usa
  ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
process.exit(spawnSync(process.execPath, args, { stdio: 'inherit' }).status ?? 1);
