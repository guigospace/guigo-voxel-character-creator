// montar-colisao.mjs — gera avaliar/colisao.html (abre direto do disco): os casos de arma fora da margem, em 3D.
// Cola o motor, o rig, os módulos do personagem, a regra (testes/regra_armas.mjs) e os casos conhecidos
// (testes/colisao_armas_excecoes.json, gravados por colisao_armas.mjs --gravar-excecoes).
// Uso: node ferramentas/montar-colisao.mjs [--conferir]
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const MOTOR = 'node_modules/guigo-voxel-engine/src/';
const RIG = 'node_modules/guigo-voxel-rig/src/';
const pasta = mkdtempSync(join(tmpdir(), 'montar-colisao-'));
const dados = join(pasta, 'casos.js');
writeFileSync(dados, 'const KNOWN_CASES = ' + readFileSync('testes/colisao_armas_excecoes.json', 'utf8').replace(/\r\n/g, '\n').trim() + ';\n');
const libs = [
  MOTOR + 'colors.js', MOTOR + 'voxel.js', MOTOR + 'cache.js',
  RIG + 'common.js', RIG + 'lazyClips.js', RIG + 'animations.js', RIG + 'weaponMesh.js', RIG + 'archetypes.js', RIG + 'sockets.js', RIG + 'weapons.js', RIG + 'cache.js', RIG + 'swap.js',
  // mesma ordem do criador (options.js usa WEAPON_DEFAULTS ao ser avaliado)
  'src/common.js', 'src/animations/held.js', 'src/animations/base.js', 'src/weapons/archetypes.js', 'src/weapons/registry.js',
  'src/legacyConfig.js', 'src/parts/store.js', 'src/options.js', 'src/face.js', 'src/bust.js', 'src/head.js', 'src/facewear.js', 'src/clothing.js', 'src/skirt.js',
  'src/parts/registry.js', 'src/parts/detail.js', 'src/parts/extraHead.js', 'src/parts/tails.js', 'src/parts/extraFace.js', 'src/parts/extraClothes.js', 'src/parts/animalHeads.js', 'src/parts/modern.js', 'src/parts/underwear.js', 'src/parts/builtin.js',
  RIG + 'basicWeapons.js', 'src/weapons/firearms.js', 'src/animations/gestures.js', 'src/animations/actions.js', 'src/animations/work.js', 'src/animations/firearms.js', 'src/animations/weapons.js', 'src/faceLife.js', 'src/parts.js', 'src/characterCache.js', 'src/swap.js', 'src/character.js',
  'exemplos/espada_flamejante.js', 'testes/regra_armas.mjs', dados,
];
const args = ['ferramentas/montar.mjs', '--modelo', 'avaliar/colisao.src.html', '--saida', 'avaliar/colisao.html',
  '--colado', 'guigo-voxel-engine', '--colado', 'guigo-voxel-rig', ...libs.flatMap((l) => ['--lib', l]), ...process.argv.slice(2)];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
rmSync(pasta, { recursive: true, force: true });
process.exit(r.status ?? 1);
