// colisao_armas.mjs — colisão das armas contra cabeça (rosto + cabelo/chapéu/chifres), tronco e pernas,
// em todos os quadros (60 por segundo) dos clipes de arma (Idle, Walk, Run, Attack, Block, Aim).
//
//   npm run colisao:armas
//   node testes/colisao_armas.mjs [--arma espada1M,arco] [--corpos medio/medio,raca:anao] [--limite <voxels>]
//        [--informativo] [--json <arq>] [--rapido] [--clipe Attack] [--porClipe] [--fps 60] [--verAvisos]
//
// Critério (falha abaixo de --limite, padrão 1 voxel): a ARMA DESENHADA — as malhas presas em ArmaD /
// ArmaE, com a corda e a flecha do arco quando visíveis. A distância é exata: a superfície de cada parte do
// corpo é amostrada a cada meio voxel e cada ponto é levado ao sistema de cada malha da arma, onde a
// distância até os voxels da superfície da arma é calculada (com a escala da malha, por causa da corda
// esticada; negativa = ponto dentro da arma). Acima de 5 voxels, o valor é a distância até a caixa da arma
// (um limite inferior: nesse caso basta saber que está longe).
// Aviso (não falha): o ENVELOPE MÁXIMO do arquétipo (uma caixa sólida no lugar da arma) — uma arma
// personalizada que ocupe o envelope inteiro pode encostar no corpo nesses quadros.
// Armas de duas mãos: mede também, em cada quadro, a distância entre o centro do punho esquerdo e a
// pegada secundária do arquétipo (posta na arma); o máximo vai no relatório (Idle, Walk, Run, Attack, Aim).
// Chão: em cada quadro, a altura do ponto mais baixo da arma desenhada acima do chão (y = 0, a sola dos pés
// parados); abaixo de 0 (a arma atravessa o chão) é falha.
//
// Corpos: 3 alturas × 3 larguras (cabelo padrão), nas 3 alturas os cabelos/chapéus mais volumosos
// (cacheado, chapéu de mago, chifres de carneiro, elmo viking, capuz) e as 7 raças prontas (RACES:
// anão baixo e largo com elmo viking e barba, elfo alto de cabelo longo…). No relatório, os corpos sem
// raça contam como humano. Configurações de mão: cada arquétipo sozinho na sua mão, espada1M + escudo,
// adaga nas duas mãos e a espada flamejante do exemplo. Os contatos braço × tronco da base não entram.

import fs from 'node:fs';
import path from 'node:path';
import { lerArgs, carregar, formatarTempo, RAIZ, ant, malhasDe, caminhoDe } from './comum.mjs';
import { GRUPOS } from './colisao.mjs';

const VOXEL = 0.025;
const args = lerArgs();
const { P, THREE } = await carregar(args);
const A = await import(new URL('../src/weapons/index.js', import.meta.url).href);
await import(new URL('../exemplos/espada_flamejante.js', import.meta.url).href);
const limite = (args.limite !== undefined ? Number(args.limite) : 1) * VOXEL;
const ALVOS = ['cabeca', 'tronco', 'pernaD', 'pernaE'];

// ---------- configurações ----------
// os ids (rótulos do relatório e argumentos --arma / --corpos) usam os valores antigos
const MAOS = [
  ...A.ARCHETYPE_IDS.map((id) => {
    const a = A.ARCHETYPES[id];
    return { id: ant('weapon', id), cfg: a.hands === 'left' ? { leftWeapon: id } : { rightWeapon: id } };
  }),
  { id: 'espada1M+escudo', cfg: { rightWeapon: 'sword1H', leftWeapon: 'shield' } },
  { id: 'adaga+adaga', cfg: { rightWeapon: 'dagger', leftWeapon: 'dagger' } },
  { id: 'espadaFlamejante', cfg: { rightWeapon: 'flamingSword' } },
];
const HEADWEAR = [
  { id: 'cacheado', cfg: { hair: 'curly', headwear: 'none' } },
  { id: 'chapeuMago', cfg: { hair: 'long', headwear: 'wizardHat' } },
  { id: 'chifresCarneiro', cfg: { hair: 'curly', headwear: 'none', accessories: ['ramHorns'] } },
  { id: 'elmoViking', cfg: { hair: 'long', headwear: 'vikingHelmet', accessories: ['beard'] } },
  { id: 'capuz', cfg: { hair: 'long', headwear: 'hood' } },
];
const ALTURAS = ['short', 'medium', 'tall'], LARGURAS = ['narrow', 'medium', 'wide'];
const CORPOS = [];
for (const height of ALTURAS) for (const width of LARGURAS) CORPOS.push({ id: `${ant('height', height)}/${ant('width', width)}`, race: 'human', cfg: { height, width } });
for (const height of ALTURAS) for (const c of HEADWEAR) CORPOS.push({ id: `${ant('height', height)}/${c.id}`, race: 'human', cfg: { height, width: height === 'short' ? 'wide' : 'medium', ...c.cfg } });
for (const [race, r] of Object.entries(P.RACES)) CORPOS.push({ id: `raca:${ant('race', race)}`, race, cfg: { ...r.config } });
const corpos = args.corpos ? CORPOS.filter((c) => String(args.corpos).split(',').includes(c.id)) : args.rapido ? CORPOS.filter((c, i) => i % 3 === 0 || c.id.startsWith('raca:')) : CORPOS;
const maos = args.arma ? MAOS.filter((m) => String(args.arma).split(',').includes(m.id)) : MAOS;

// caixa sólida do envelope no lugar de cada arma (mesma transformação da malha da arma)
function porEnvelopes(p) {
  for (const L of ['D', 'E']) {
    const pulso = p.group.getObjectByName('Arma' + L);
    if (!pulso) continue;
    const malha = pulso.children.find((o) => o.isMesh && o.userData.archetype);
    const { min, max } = malha.userData.envelope;
    const g = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    g.translate((max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2);
    const caixa = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    caixa.quaternion.copy(malha.quaternion); caixa.position.copy(malha.position);
    caixa.userData.envelopeTeste = malha.userData.archetype;
    pulso.add(caixa);
  }
}

// ---------- amostras do corpo e voxels da arma ----------
const PASSO = VOXEL / 2, FPS = Number(args.fps || 60);
function amostrar(geo) {
  const pos = geo.getAttribute('position').array, idx = geo.index.array, out = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const e = Math.max(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2]));
    const n = Math.max(1, Math.ceil(e / PASSO));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const u = i / n, v = j / n, w = 1 - u - v;
      out.push(pos[a] * w + pos[b] * u + pos[c] * v, pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v, pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v);
    }
  }
  return Float32Array.from(out);
}
// voxels da superfície de uma malha de voxels (sistema local, em voxels: célula [x, x+1)…): cada
// triângulo é parte de um retângulo de faces expostas; as células ficam do lado de dentro da face
function celulasDe(geo) {
  const pos = geo.getAttribute('position').array, idx = geo.index.array, cel = new Map();
  const r = (v) => Math.round(v / VOXEL);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [0, 1, 2].map((k) => [pos[idx[t + k] * 3], pos[idx[t + k] * 3 + 1], pos[idx[t + k] * 3 + 2]]);
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...v[1]).sub(new THREE.Vector3(...v[0])), new THREE.Vector3(...v[2]).sub(new THREE.Vector3(...v[0])));
    const eixo = Math.abs(n.x) > Math.abs(n.y) ? (Math.abs(n.x) > Math.abs(n.z) ? 0 : 2) : (Math.abs(n.y) > Math.abs(n.z) ? 1 : 2);
    const lo = [0, 1, 2].map((k) => Math.min(...v.map((p) => r(p[k])))), hi = [0, 1, 2].map((k) => Math.max(...v.map((p) => r(p[k]))));
    const plano = lo[eixo], dentro = n.getComponent(eixo) > 0 ? plano - 1 : plano;
    lo[eixo] = dentro; hi[eixo] = dentro + 1;
    for (let x = lo[0]; x < hi[0]; x++) for (let y = lo[1]; y < hi[1]; y++) for (let z = lo[2]; z < hi[2]; z++) cel.set(`${x},${y},${z}`, [x, y, z]);
  }
  const lista = [...cel.values()], c = Int16Array.from(lista.flat());
  const min = [0, 1, 2].map((k) => Math.min(...lista.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...lista.map((p) => p[k])) + 1);
  // grade de aceleração (células de 1 voxel, até MARGEM voxels fora da caixa): em cada célula G, a menor
  // distância caixa-a-caixa até a arma (limite inferior para qualquer ponto em G) e as células da arma que
  // podem ser as mais próximas de algum ponto de G (distância caixa-a-caixa ≤ menor + √3)
  const g0 = min.map((v) => v - MARGEM), dim = [0, 1, 2].map((k) => max[k] - min[k] + 2 * MARGEM);
  const lb = new Float32Array(dim[0] * dim[1] * dim[2]), cand = new Array(lb.length);
  const bd = (a, b) => Math.max(a - b - 1, 0, b - a - 1);
  for (let i = 0; i < dim[0]; i++) for (let j = 0; j < dim[1]; j++) for (let k = 0; k < dim[2]; k++) {
    const gx = g0[0] + i, gy = g0[1] + j, gz = g0[2] + k, ds = new Float32Array(lista.length);
    let m = Infinity;
    for (let q = 0; q < lista.length; q++) { const d = Math.hypot(bd(gx, lista[q][0]), bd(gy, lista[q][1]), bd(gz, lista[q][2])); ds[q] = d; if (d < m) m = d; }
    const id = (i * dim[1] + j) * dim[2] + k, li = [];
    for (let q = 0; q < lista.length; q++) if (ds[q] <= m + 1.7321) li.push(q * 3);
    lb[id] = m; cand[id] = Int32Array.from(li);
  }
  return { c, min, max, g0, dim, lb, cand };
}
const MARGEM = 5;
const cacheAmostras = new WeakMap(), cacheCelulas = new WeakMap(), cacheVertices = new WeakMap();
// vértices distintos de uma malha (para a altura mínima ao chão)
function verticesDe(geo) {
  const pos = geo.getAttribute('position').array, vistos = new Set(), out = [];
  for (let i = 0; i < pos.length; i += 3) { const k = `${pos[i]},${pos[i + 1]},${pos[i + 2]}`; if (!vistos.has(k)) { vistos.add(k); out.push(pos[i], pos[i + 1], pos[i + 2]); } }
  return Float32Array.from(out);
}
const visivel = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
const dentroDeArma = (m) => { for (let x = m; x; x = x.parent) if (x.name === 'ArmaD' || x.name === 'ArmaE') return x.name.slice(-1); return null; };

// ---------- medição de um personagem ----------
function medir(p, a2m, clipesSo) {
  const raiz = p.group;
  raiz.updateMatrixWorld(true);
  const partes = Object.fromEntries(ALVOS.map((n) => [n, []]));
  const caixas = [], armas = [];
  for (const m of malhasDe(raiz)) {
    if (m.userData.envelopeTeste) { caixas.push(m); continue; }
    if (dentroDeArma(m)) { if (!cacheCelulas.has(m.geometry)) cacheCelulas.set(m.geometry, celulasDe(m.geometry)); armas.push(m); continue; }
    const caminho = caminhoDe(m, raiz), segs = caminho.split('/');
    for (const n of ALVOS) if (GRUPOS.get(n)(m, caminho, segs)) {
      if (!cacheAmostras.has(m.geometry)) cacheAmostras.set(m.geometry, amostrar(m.geometry));
      partes[n].push(m);
    }
  }
  // mão esquerda × pegada secundária (armas de duas mãos)
  const malhaD = raiz.getObjectByName('ArmaD')?.children.find((o) => o.isMesh && o.userData.archetype);
  const arqD = malhaD && A.ARCHETYPES[malhaD.userData.archetype];
  const ante = raiz.getObjectByName('AntebracoE');
  const pegada = arqD && arqD.hands === 'both' && arqD.secondaryGrip ? new THREE.Vector3(...arqD.secondaryGrip).multiplyScalar(VOXEL) : null;
  const punho = ante ? A.fistCenter(ante) : null;

  const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), e3 = new THREE.Vector3(), w1 = new THREE.Vector3(), w2 = new THREE.Vector3();
  const res = {}, maos = {}, chao = {};
  // altura mínima da arma desenhada acima do chão (m), por clipe
  const medirChao = (clipe, f) => {
    let m = Infinity;
    for (const am of armas) {
      if (!visivel(am)) continue;
      if (!cacheVertices.has(am.geometry)) cacheVertices.set(am.geometry, verticesDe(am.geometry));
      const v = cacheVertices.get(am.geometry), e = am.matrixWorld.elements;
      for (let i = 0; i < v.length; i += 3) { const y = e[1] * v[i] + e[5] * v[i + 1] + e[9] * v[i + 2] + e[13]; if (y < m) m = y; }
    }
    if (m < Infinity && (!chao[clipe] || m < chao[clipe].min)) chao[clipe] = { min: m, quadro: f };
  };
  const guardar = (clipe, rot, f, d, ponto) => {
    const k = clipe + '|' + rot;
    if (!res[k] || d < res[k].min) res[k] = { clip: clipe, rot, min: d, quadro: f, ponto };
  };
  // envelope: caixa (exato, com sinal)
  const medirCaixa = (clipe, f, cx) => {
    const bb = cx.geometry.boundingBox || (cx.geometry.computeBoundingBox(), cx.geometry.boundingBox);
    const c = bb.getCenter(new THREE.Vector3()), h = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    inv.copy(cx.matrixWorld).invert();
    for (const n of ALVOS) {
      let melhor = Infinity;
      for (const m of partes[n]) {
        M.multiplyMatrices(inv, m.matrixWorld);
        const e = M.elements, s = cacheAmostras.get(m.geometry);
        for (let i = 0; i < s.length; i += 3) {
          const x = s[i], y = s[i + 1], z = s[i + 2];
          const qx = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12] - c.x) - h.x;
          const qy = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13] - c.y) - h.y;
          const qz = Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14] - c.z) - h.z;
          const d = qx > 0 || qy > 0 || qz > 0 ? Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) : Math.max(qx, qy, qz);
          if (d < melhor) melhor = d;
        }
      }
      guardar(clipe, `envelope×${n}`, f, melhor);
    }
  };
  // arma desenhada: distância exata até os voxels da superfície de cada malha visível
  const medirArmas = (clipe, f) => {
    for (const n of ALVOS) {
      const k = clipe + '|arma×' + n;
      let melhor = res[k] ? res[k].min : Infinity, onde = null;
      for (const am of armas) {
        if (!visivel(am)) continue;
        const { c: cel, min: bmin, max: bmax, g0, dim, lb, cand } = cacheCelulas.get(am.geometry);
        inv.copy(am.matrixWorld).invert();
        const me = am.matrixWorld.elements;
        const sx = Math.hypot(me[0], me[1], me[2]) * VOXEL, sy = Math.hypot(me[4], me[5], me[6]) * VOXEL, sz = Math.hypot(me[8], me[9], me[10]) * VOXEL;
        const uniforme = Math.abs(sx - sy) < 1e-6 * VOXEL && Math.abs(sx - sz) < 1e-6 * VOXEL;
        for (const m of partes[n]) {
          M.multiplyMatrices(inv, m.matrixWorld);
          const e = M.elements, s = cacheAmostras.get(m.geometry);
          for (let i = 0; i < s.length; i += 3) {
            const x0 = s[i], y0 = s[i + 1], z0 = s[i + 2];
            const x = (e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12]) / VOXEL, y = (e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13]) / VOXEL, z = (e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14]) / VOXEL;
            const bx = Math.max(bmin[0] - x, 0, x - bmax[0]) * sx, by = Math.max(bmin[1] - y, 0, y - bmax[1]) * sy, bz = Math.max(bmin[2] - z, 0, z - bmax[2]) * sz;
            if (bx * bx + by * by + bz * bz >= melhor * melhor && melhor > 0) continue;
            let lista = null;
            if (uniforme) {
              const gi = Math.floor(x) - g0[0], gj = Math.floor(y) - g0[1], gk = Math.floor(z) - g0[2];
              if (gi >= 0 && gj >= 0 && gk >= 0 && gi < dim[0] && gj < dim[1] && gk < dim[2]) {
                const id = (gi * dim[1] + gj) * dim[2] + gk;
                if (lb[id] * sx >= melhor && melhor > 0) continue;
                lista = cand[id];
              } else {
                // fora da grade (a mais de MARGEM voxels da arma): a distância até a caixa basta (limite inferior)
                const d = Math.sqrt(bx * bx + by * by + bz * bz);
                if (d < melhor) { melhor = d; onde = [m, x0, y0, z0, am]; }
                continue;
              }
            }
            const nl = lista ? lista.length : cel.length / 3;
            for (let jj = 0; jj < nl; jj++) {
              const j = lista ? lista[jj] : jj * 3;
              const dx = Math.max(cel[j] - x, 0, x - cel[j] - 1), dy = Math.max(cel[j + 1] - y, 0, y - cel[j + 1] - 1), dz = Math.max(cel[j + 2] - z, 0, z - cel[j + 2] - 1);
              let d;
              if (dx === 0 && dy === 0 && dz === 0) d = -Math.min(x - cel[j], cel[j] + 1 - x, y - cel[j + 1], cel[j + 1] + 1 - y, z - cel[j + 2], cel[j + 2] + 1 - z) * Math.min(sx, sy, sz);
              else d = Math.hypot(dx * sx, dy * sy, dz * sz);
              if (d < melhor) { melhor = d; onde = [m, x0, y0, z0, am]; }
            }
          }
        }
      }
      if (onde) {
        const w = new THREE.Vector3(onde[1], onde[2], onde[3]).applyMatrix4(onde[0].matrixWorld);
        const l = w.clone().applyMatrix4(new THREE.Matrix4().copy(onde[4].matrixWorld).invert()).divideScalar(VOXEL);
        guardar(clipe, 'arma×' + n, f, melhor, { corpo: w.clone().divideScalar(VOXEL).toArray().map((v) => Math.round(v)), malha: onde[4].name || onde[4].parent.name, naArma: l.toArray().map((v) => Math.round(v)) });
      } else if (!res[k]) guardar(clipe, 'arma×' + n, f, Infinity);
    }
  };
  for (const nome of clipesSo || Object.keys(p.clips)) {
    const clipe = p.clips[nome]; if (!clipe) continue;
    const mixer = new THREE.AnimationMixer(raiz); mixer.clipAction(clipe).play();
    const n = Math.floor(clipe.duration * FPS);
    for (let f = 0; f <= n; f++) {
      mixer.setTime(Math.min(f / FPS, clipe.duration - 1e-6));
      raiz.updateMatrixWorld(true);
      if (a2m.envelope) for (const cx of caixas) medirCaixa(nome, f, cx);
      medirArmas(nome, f);
      medirChao(nome, f);
      if (pegada && punho) {
        w1.copy(pegada).applyMatrix4(malhaD.matrixWorld); w2.copy(punho).applyMatrix4(ante.matrixWorld);
        const d = w1.distanceTo(w2);
        if (!maos[nome] || d > maos[nome].max) maos[nome] = { max: d, quadro: f };
      }
    }
    mixer.stopAllAction(); mixer.uncacheRoot(raiz);
  }
  const clipes = {};
  for (const v of Object.values(res)) (clipes[v.clip] ||= {})[v.rot] = { min: v.min, quadro: v.quadro, ponto: v.ponto };
  return { clipes, maos, chao };
}

// ---------- medição ----------
const t0 = performance.now();
const resumo = {}, porRaca = {}, maoPegada = {}, chaoArma = {}, chaoRaca = {}, falhas = [], avisos = [];
// só os clipes de arma (os de animations/weapons.js); as ações (Jump, Death, Sit…) não seguram a arma em pose própria
const CLIPES_ARMA = ['Idle', 'Walk', 'Run', 'Attack', 'Block', 'Aim'];
const clipesSo = args.clipe ? String(args.clipe).split(',') : CLIPES_ARMA;
const RACAS = Object.keys(P.RACES);
const fmt = (d) => (d === Infinity ? '—' : (d / VOXEL).toFixed(2));
for (const m of maos) {
  resumo[m.id] = {}; porRaca[m.id] = {};
  for (const c of corpos) {
    const cfg = { ...P.DEFAULT_CONFIG, ...c.cfg, ...m.cfg };
    const p = A.equipWeapons(P.createCharacter(cfg), cfg, { warnings: [] });
    const real = m.id === 'espadaFlamejante';
    if (!real) porEnvelopes(p);
    const r = medir(p, { envelope: !real }, clipesSo);
    for (const [clipe, pares] of Object.entries(r.clipes)) for (const [rot, v] of Object.entries(pares)) {
      const chave = rot + (args.porClipe ? ' ' + clipe : '');
      const atual = resumo[m.id][chave];
      if (!atual || v.min < atual.min) resumo[m.id][chave] = { min: v.min, body: c.id, clip: clipe, quadro: v.quadro, ponto: v.ponto };
      if (rot.startsWith('arma×')) {
        const pr = porRaca[m.id][c.race];
        if (!pr || v.min < pr.min) porRaca[m.id][c.race] = { min: v.min, body: c.id, clip: clipe, rot, quadro: v.quadro };
        if (v.min < limite) falhas.push(`${m.id} ${c.id} ${clipe} ${rot}: ${fmt(v.min)} voxel (quadro ${v.quadro})`);
      } else if (v.min < limite) avisos.push(`${m.id} ${c.id} ${clipe} ${rot}: ${fmt(v.min)} voxel (quadro ${v.quadro})`);
    }
    for (const [clipe, v] of Object.entries(r.chao)) {
      const ca = (chaoArma[m.id] ||= {});
      if (!ca[clipe] || v.min < ca[clipe].min) ca[clipe] = { min: v.min, body: c.id, quadro: v.quadro };
      const cr = (chaoRaca[m.id] ||= {});
      if (!cr[c.race] || v.min < cr[c.race].min) cr[c.race] = { min: v.min, body: c.id, clip: clipe, quadro: v.quadro };
      if (v.min < 0) falhas.push(`${m.id} ${c.id} ${clipe} chão: ${fmt(v.min)} voxel (quadro ${v.quadro})`);
    }
    for (const [clipe, v] of Object.entries(r.maos)) {
      const mp = (maoPegada[m.id] ||= {});
      if (!mp[clipe] || v.max > mp[clipe].max) mp[clipe] = { max: v.max, body: c.id, quadro: v.quadro };
    }
  }
  const linha = (pref) => Object.entries(resumo[m.id]).filter(([rot]) => rot.startsWith(pref)).map(([rot, v]) => `${rot.replace(pref, '')} ${fmt(v.min)}${v.min < limite ? '!' : ''} (${v.body} ${v.clip}@${v.quadro}${args.porClipe && v.ponto ? ' ' + JSON.stringify(v.ponto) : ''})`);
  console.log(`${m.id.padEnd(17)} arma:     ${linha('arma×').join(args.porClipe ? '\n                            ' : ' | ')}`);
  const le = linha('envelope×');
  if (le.length) console.log(`${''.padEnd(17)} envelope: ${le.join(args.porClipe ? '\n                            ' : ' | ')}`);
  if (chaoArma[m.id]) console.log(`${''.padEnd(17)} chão (altura mín. da arma): ${Object.entries(chaoArma[m.id]).map(([cl, v]) => `${cl} ${fmt(v.min)}${v.min < 0 ? '!' : ''} (${v.body}@${v.quadro})`).join(' | ')}`);
  if (maoPegada[m.id]) console.log(`${''.padEnd(17)} mão esquerda × pegada (máx.): ${Object.entries(maoPegada[m.id]).map(([cl, v]) => `${cl} ${fmt(v.max)} (${v.body}@${v.quadro})`).join(' | ')}`);
}
// tabela por raça (arma desenhada: menor distância a qualquer parte)
const racasUsadas = RACAS.filter((r) => maos.some((m) => porRaca[m.id][r]));
console.log('\nArma desenhada, menor distância por raça (voxels):');
console.log(''.padEnd(17) + racasUsadas.map((r) => ant('race', r).padStart(9)).join(''));
for (const m of maos) console.log(m.id.padEnd(17) + racasUsadas.map((r) => (porRaca[m.id][r] ? fmt(porRaca[m.id][r].min) + (porRaca[m.id][r].min < limite ? '!' : ' ') : '').padStart(9)).join(''));
console.log('\nAltura mínima da arma desenhada acima do chão, por raça (voxels; todos os clipes de arma):');
console.log(''.padEnd(17) + racasUsadas.map((r) => ant('race', r).padStart(9)).join(''));
for (const m of maos) console.log(m.id.padEnd(17) + racasUsadas.map((r) => (chaoRaca[m.id]?.[r] ? fmt(chaoRaca[m.id][r].min) + (chaoRaca[m.id][r].min < 0 ? '!' : ' ') : '').padStart(9)).join(''));
console.log(`\nCritério: arma desenhada a ≥ ${limite / VOXEL} voxel de cabeça, tronco e pernas e acima do chão ('!' = abaixo). Envelope máximo: só aviso.`);
console.log(`${corpos.length} corpos × ${maos.length} configurações de mão; ${formatarTempo(performance.now() - t0)}`);
if (args.json) fs.writeFileSync(path.resolve(RAIZ, args.json), JSON.stringify({ limiteVoxels: limite / VOXEL, resumo, porRaca, maoPegada, chaoArma, chaoRaca, falhas, avisos }, null, 1) + '\n');
console.log(`${avisos.length} aviso(s) do envelope abaixo de ${limite / VOXEL} voxel${avisos.length && !args.verAvisos ? ' (--verAvisos lista)' : ''}`);
if (args.verAvisos) avisos.forEach((f) => console.log(' ~', f));
console.log(`${falhas.length} medição(ões) da arma desenhada abaixo do limite`);
if (falhas.length && !args.informativo) { falhas.slice(0, 40).forEach((f) => console.error(' -', f)); process.exit(1); }
