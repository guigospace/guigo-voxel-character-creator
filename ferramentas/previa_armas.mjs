// previa_armas.mjs — prévias das armas na mão: assa a geometria (no espaço do mundo) de cada
// personagem em alguns quadros e manda o Blender (sem janela) renderizar.
//
//   node ferramentas/previa_armas.mjs [--arma espada1M,arco] [--saida previas/armas] [--so-json]
//        [--racas human,dwarf,elf] [--blender "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"]
//
// Uma imagem por arma: uma linha por raça (humano; anão, baixo e largo, de elmo viking; elfo, alto, de
// cabelo longo) e, nas colunas, a pose parada (Idle) e os dois quadros mais extremos do ataque (o
// preparo e o golpe; no arco e na besta, a mira e o disparo), cada um de frente e de lado (o lado da
// arma: o direito, ou o esquerdo no arco e no escudo).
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
const RACAS = args.racas ? String(args.racas).split(',') : ['human', 'dwarf', 'elf'];
const NOME_RACA = { human: 'humano', dwarf: 'anão', elf: 'elfo', orc: 'orc', feline: 'felino', fairy: 'fada', demon: 'demônio' };

// arquivo (nome antigo) → configuração e quadros do ataque (frações da duração: preparo e golpe)
const CENAS = {
  espada1M:         { cfg: { rightWeapon: 'sword1H' }, quadros: [['Attack', 0.29], ['Attack', 0.6]] },
  espada2M:         { cfg: { rightWeapon: 'sword2H' }, quadros: [['Attack', 0.3], ['Attack', 0.62]] },
  escudo:           { cfg: { rightWeapon: 'sword1H', leftWeapon: 'shield' }, lado: 'E', quadros: [['Attack', 0.5], ['Block', 1]] },
  lanca:            { cfg: { rightWeapon: 'spear' }, quadros: [['Attack', 0.35], ['Attack', 0.6]] },
  machado2M:        { cfg: { rightWeapon: 'axe2H' }, quadros: [['Attack', 0.4], ['Attack', 0.65]] },
  arco:             { cfg: { leftWeapon: 'bow' }, lado: 'E', quadros: [['Aim', 1], ['Attack', 0.66]] },
  besta:            { cfg: { rightWeapon: 'crossbow' }, quadros: [['Aim', 1], ['Attack', 0.56]] },
  cajado:           { cfg: { rightWeapon: 'staff' }, quadros: [['Attack', 0.35], ['Attack', 0.65]] },
  adaga:            { cfg: { rightWeapon: 'dagger', leftWeapon: 'dagger' }, quadros: [['Attack', 0.2], ['Attack', 0.6]] },
  varinha:          { cfg: { rightWeapon: 'wand' }, quadros: [['Attack', 0.3], ['Attack', 0.65]] },
  espadaFlamejante: { cfg: { rightWeapon: 'flamingSword' }, quadros: [['Attack', 0.35], ['Attack', 0.6]] },
};

function visivel(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
// assa as malhas visíveis no mundo, girando o personagem (giro em Y) e deslocando (dx, dy) no plano da imagem
function assar(grupo, k, giro, dx, dy) {
  grupo.updateMatrixWorld(true);
  const R = new THREE.Matrix4().makeRotationY(giro), T = new THREE.Matrix4().makeTranslation(dx, dy, 0).multiply(R);
  const out = [];
  grupo.traverse((m) => {
    if (!m.isMesh || !visivel(m)) return;
    const g = m.geometry, pos = g.getAttribute('position'), col = g.getAttribute('color'), idx = g.index.array;
    const M = new THREE.Matrix4().multiplyMatrices(T, m.matrixWorld);
    const v = new THREE.Vector3(), p = [], c = [];
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); p.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); c.push(+col.getX(i).toFixed(3), +col.getY(i).toFixed(3), +col.getZ(i).toFixed(3)); }
    out.push({ p, c, i: Array.from(idx), k });
  });
  return out;
}

const lista = args.arma ? String(args.arma).split(',') : Object.keys(CENAS);
const tarefas = [];
const COL = 1.9, LIN = 2.3;   // tamanho de cada painel (metros)
for (const nome of lista) {
  const cena = CENAS[nome];
  if (!cena) { console.error('sem cena para', nome); continue; }
  const malhas = [], rotulos = [];
  let k = 0;
  RACAS.forEach((race, lin) => {
    const cfg = { ...P.DEFAULT_CONFIG, ...P.RACES[race].config, ...cena.cfg };
    const p = A.equipWeapons(P.createCharacter(cfg), cfg, { warnings: [] });
    const quadros = [['Idle', 0.25], ...cena.quadros];
    const giroLado = cena.lado === 'E' ? -Math.PI / 2 : Math.PI / 2;
    let col = 0;
    for (const [clipe, f] of quadros) {
      const c = p.clips[clipe], t = Math.min(f * c.duration, c.duration - 1e-4);
      const mixer = new THREE.AnimationMixer(p.group);
      mixer.clipAction(c).play(); mixer.setTime(t);
      for (const [giro, vista] of [[0, 'frente'], [giroLado, 'lado']]) {
        malhas.push(...assar(p.group, k++, giro, col * COL, -lin * LIN));
        rotulos.push({ texto: `${NOME_RACA[race] || race} · ${clipe} ${t.toFixed(2)}s · ${vista}`, x: col * COL, y: -lin * LIN });
        col++;
      }
      mixer.stopAllAction(); mixer.uncacheRoot(p.group);
    }
  });
  const arq = path.join(os.tmpdir(), `previa_${nome}.json`);
  fs.writeFileSync(arq, JSON.stringify({ grade: true, margem: COL / 2, malhas, rotulos, saida: path.join(saida, `${nome}${args.sufixo || ''}.png`) }));
  tarefas.push(arq);
  console.log(nome, '→', arq);
}
if (!args['so-json']) {
  const py = path.join(RAIZ, 'ferramentas/render_previa.py');
  const r = spawnSync(BLENDER, ['-b', '--factory-startup', '-P', py, '--', ...tarefas], { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
  console.log((r.stdout || '').split('\n').filter((l) => l.startsWith('[previa]')).join('\n'));
}
