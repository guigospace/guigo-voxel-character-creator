// previa_armas.mjs — prévias das armas na mão: assa a geometria (no espaço do mundo) de cada
// personagem em alguns quadros e manda o Blender (sem janela) renderizar.
//
//   node ferramentas/previa_armas.mjs [--arma espada1M,arco] [--saida previas/armas] [--so-json]
//        [--blender "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"]
//
// Uma imagem por arma: pose parada (Idle) + quadros do Attack (+ Block / Aim, quando houver).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, s, i, l) => (s.startsWith('--') ? [...a, [s.slice(2), l[i + 1] && !l[i + 1].startsWith('--') ? l[i + 1] : true]] : a), []));
const P = await import(pathToFileURL(path.join(RAIZ, 'src/index.js')).href);
const A = await import(pathToFileURL(path.join(RAIZ, 'src/weapons/index.js')).href);
await import(pathToFileURL(path.join(RAIZ, 'exemplos/espada_flamejante.js')).href).catch(() => null);

const saida = path.resolve(RAIZ, args.saida || 'previas/armas');
fs.mkdirSync(saida, { recursive: true });
const BLENDER = args.blender || 'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe';

// personagem de cada prévia (variando raça/conjunto para mostrar mais combinações)
const CENAS = {
  sword1H:      { race: 'human', cfg: { rightWeapon: 'sword1H' } },
  sword2H:      { race: 'orc', cfg: { rightWeapon: 'sword2H' } },
  shield:       { race: 'dwarf', cfg: { rightWeapon: 'sword1H', leftWeapon: 'shield' }, extra: ['Block'] },
  spear:        { race: 'elf', cfg: { rightWeapon: 'spear' } },
  axe2H:        { race: 'dwarf', cfg: { rightWeapon: 'axe2H' } },
  bow:          { race: 'elf', cfg: { leftWeapon: 'bow' }, extra: ['Aim'] },
  crossbow:     { race: 'human', cfg: { rightWeapon: 'crossbow', outfit: 'hunter' }, extra: ['Aim'] },
  staff:        { race: 'human', cfg: { rightWeapon: 'staff', ...P.outfit('mage') } },
  dagger:       { race: 'feline', cfg: { rightWeapon: 'dagger', leftWeapon: 'dagger' } },
  wand:         { race: 'fairy', cfg: { rightWeapon: 'wand' } },
  flamingSword: { race: 'demon', cfg: { rightWeapon: 'flamingSword' } },
};

function visivel(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
function assar(grupo, k) {
  grupo.updateMatrixWorld(true);
  const out = [];
  grupo.traverse((m) => {
    if (!m.isMesh || !visivel(m)) return;
    const g = m.geometry, pos = g.getAttribute('position'), col = g.getAttribute('color'), idx = g.index.array;
    const v = new THREE.Vector3(), p = [], c = [];
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); p.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); c.push(+col.getX(i).toFixed(3), +col.getY(i).toFixed(3), +col.getZ(i).toFixed(3)); }
    const brilho = g.groups[1] ? g.groups[1].start : idx.length;
    out.push({ p, c, i: Array.from(idx), brilho, k });
  });
  return out;
}

const lista = args.arma ? String(args.arma).split(',') : Object.keys(CENAS);
const tarefas = [];
for (const nome of lista) {
  const cena = CENAS[nome];
  if (!cena) { console.error('sem cena para', nome); continue; }
  const cfg = { ...P.DEFAULT_CONFIG, ...P.RACES[cena.race].config, ...cena.cfg };
  const p = A.equipWeapons(P.createCharacter(cfg), cfg);
  const atk = p.clips.Attack;
  const quadros = [['Idle', 0.5], ['Attack', 0.12 * atk.duration], ['Attack', 0.35 * atk.duration], ['Attack', 0.55 * atk.duration], ['Attack', 0.8 * atk.duration]];
  for (const e of cena.extra || []) quadros.push([e, p.clips[e].duration]);
  if (args.quadros) quadros.splice(0, quadros.length, ...String(args.quadros).split(',').map((s) => { const [c, t] = s.split('@'); return [c, Number(t)]; }));
  const malhas = [], rotulos = [];
  quadros.forEach(([clipe, t], k) => {
    const mixer = new THREE.AnimationMixer(p.group);
    mixer.clipAction(p.clips[clipe]).play(); mixer.setTime(Math.min(t, p.clips[clipe].duration - 1e-4));
    malhas.push(...assar(p.group, k));
    rotulos.push(`${clipe} ${t.toFixed(2)}s`);
    mixer.stopAllAction(); mixer.uncacheRoot(p.group);
  });
  const arq = path.join(os.tmpdir(), `previa_${nome}.json`);
  fs.writeFileSync(arq, JSON.stringify({ malhas, n: quadros.length, rotulos, saida: path.join(saida, `${nome}${args.sufixo || ""}.png`), vista: args.vista || 'frente' }));
  tarefas.push(arq);
  console.log(nome, '→', arq);
}
if (!args['so-json']) {
  const py = path.join(RAIZ, 'ferramentas/render_previa.py');
  const r = spawnSync(BLENDER, ['-b', '--factory-startup', '-P', py, '--', ...tarefas], { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
  console.log((r.stdout || '').split('\n').filter((l) => l.startsWith('[previa]')).join('\n'));
}
