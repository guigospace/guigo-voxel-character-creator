// montar-criador.mjs — gera app/criador.html (abre direto do disco) colando o motor, o rig e os módulos do personagem.
// Uso: node ferramentas/montar-criador.mjs [--conferir]
import { spawnSync } from 'node:child_process';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const RIG = 'node_modules/guigo-voxel-rig/src/';
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js', MOTOR + 'cache.js',
  // o rig (guigo-voxel-rig): base das animações, arquétipos, encaixes, armas, cache e troca de peças
  RIG + 'common.js', RIG + 'lazyClips.js', RIG + 'animations.js', RIG + 'weaponMesh.js', RIG + 'archetypes.js', RIG + 'sockets.js', RIG + 'weapons.js', RIG + 'cache.js', RIG + 'swap.js',
  // ordem importa: options.js usa WEAPON_DEFAULTS (weapons/registry.js) ao ser avaliado
  'src/common.js', 'src/animations/held.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  // parts/builtin.js registra as peças do pacote ao ser avaliado: precisa de face, head e clothing antes
  'src/legacyConfig.js', 'src/parts/store.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/facewear.js', 'src/clothing.js', 'src/skirt.js',
  'src/parts/registry.js', 'src/parts/detail.js', 'src/parts/extraHead.js', 'src/parts/tails.js', 'src/parts/extraFace.js', 'src/parts/extraClothes.js', 'src/parts/animalHeads.js', 'src/parts/modern.js', 'src/parts/underwear.js', 'src/parts/builtin.js',
  RIG + 'basicWeapons.js', 'src/weapons/firearms.js', 'src/animations/gestures.js', 'src/animations/actions.js', 'src/animations/work.js', 'src/animations/firearms.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js', 'src/characterCache.js', 'src/swap.js', 'src/character.js', 'src/npc.js', 'src/portrait.js',
  'exemplos/espada_flamejante.js',   // exemplo de arma personalizada, para testar no criador
  'exemplos/pecas_personalizadas.js',   // exemplo de peças personalizadas (chifre em espiral e olho de gema)
];
const args = ['ferramentas/montar.mjs', '--modelo', 'app/criador.src.html', '--saida', 'app/criador.html',
  '--colado', 'guigo-voxel-engine', '--colado', 'guigo-voxel-rig', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
