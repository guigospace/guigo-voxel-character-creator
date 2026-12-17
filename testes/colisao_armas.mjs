// colisao_armas.mjs — colisão das armas: o ENVELOPE INTEIRO de cada arquétipo (uma caixa sólida no
// lugar da arma) contra cabeça (rosto + cabelo/chapéu/chifres), tronco e pernas, em todos os quadros
// (60 por segundo) de todos os clipes do personagem armado.
//
//   npm run colisao:armas
//   node testes/colisao_armas.mjs [--arma espada1M,arco] [--limite <voxels>] [--informativo] [--json <arq>]
//        [--rapido] [--exato] [--clipe Attack]
//
// Medição padrão (analítica): a superfície de cada parte do corpo é amostrada a cada meio voxel (as
// malhas escolhidas pelos grupos de colisao.mjs) e cada ponto é levado ao sistema da caixa do
// envelope, onde a distância até a caixa é exata e tem sinal (negativa = ponto dentro do envelope).
// --exato usa medirPersonagem() de colisao.mjs (superfície contra superfície, bem mais lento).
//
// Corpos: 3 alturas × 3 larguras (cabelo padrão) e, nas 3 alturas, os cabelos/chapéus mais volumosos
// (cacheado, chapéu de mago, chifres de carneiro, elmo viking, capuz). Configurações de mão: cada
// arquétipo sozinho na sua mão, espada1M + escudo, adaga nas duas mãos, e a espada flamejante do
// exemplo (essa com a malha real, além do envelope). Falha se alguma distância ficar abaixo do limite
// (padrão: 1 voxel). Os contatos braço × tronco da base não entram (não são medidos aqui).
//
// Como o envelope é testado inteiro, qualquer arma que caiba nele (validateWeapon) também passa.

import fs from 'node:fs';
import path from 'node:path';
import { lerArgs, carregar, formatarTempo, RAIZ, ant } from './comum.mjs';
import { registrarGrupo, registrarPar, medirPersonagem, PARES, GRUPOS } from './colisao.mjs';
import { malhasDe, caminhoDe } from './comum.mjs';

const VOXEL = 0.025;
const args = lerArgs();
const { P, THREE } = await carregar(args);
const A = await import(new URL('../src/weapons/index.js', import.meta.url).href);
await import(new URL('../exemplos/espada_flamejante.js', import.meta.url).href);
const limite = (args.limite !== undefined ? Number(args.limite) : 1) * VOXEL;

// ---------- grupos e pares só das armas ----------
PARES.length = 0;
registrarGrupo('envelope', (m) => !!m.userData.envelopeTeste);
registrarGrupo('armaReal', (m, c, s) => m.userData.weapon === 'flamingSword');
const ALVOS = ['cabeca', 'tronco', 'pernaD', 'pernaE'];
for (const b of ALVOS) { registrarPar('envelope', b); registrarPar('armaReal', b); }

// ---------- configurações ----------
// os ids (rótulos do relatório e argumentos --arma / --corpos) usam os valores antigos
const MAOS = [
  ...A.ARCHETYPE_IDS.map((id) => {
    const a = A.ARCHETYPES[id];
    return { id: ant('weapon', id), cfg: a.hands === 'left' ? { leftWeapon: id } : { rightWeapon: id } };
  }),
  { id: 'espada1M+escudo', cfg: { rightWeapon: 'sword1H', leftWeapon: 'shield' } },
  { id: 'adaga+adaga', cfg: { rightWeapon: 'dagger', leftWeapon: 'dagger' } },
  { id: 'espadaFlamejante', cfg: { rightWeapon: 'flamingSword' }, real: true },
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
for (const height of ALTURAS) for (const width of LARGURAS) CORPOS.push({ id: `${ant('height', height)}/${ant('width', width)}`, cfg: { height, width } });
for (const height of ALTURAS) for (const c of HEADWEAR) CORPOS.push({ id: `${ant('height', height)}/${c.id}`, cfg: { height, width: height === 'short' ? 'wide' : 'medium', ...c.cfg } });
const corpos = args.corpos ? CORPOS.filter((c) => String(args.corpos).split(',').includes(c.id)) : args.rapido ? CORPOS.filter((c, i) => i % 3 === 0) : CORPOS;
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

// ---------- medição analítica (pontos do corpo × caixa do envelope) ----------
const PASSO = VOXEL / 2, FPS = 60;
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
const cacheAmostras = new WeakMap();
function medirRapido(p, clipesSo) {
  const raiz = p.group;
  raiz.updateMatrixWorld(true);
  const partes = Object.fromEntries(ALVOS.map((n) => [n, []]));
  const caixas = [];
  for (const m of malhasDe(raiz)) {
    if (m.userData.envelopeTeste) { caixas.push(m); continue; }
    const caminho = caminhoDe(m, raiz), segs = caminho.split('/');
    for (const n of ALVOS) if (GRUPOS.get(n)(m, caminho, segs)) {
      if (!cacheAmostras.has(m.geometry)) cacheAmostras.set(m.geometry, amostrar(m.geometry));
      partes[n].push(m);
    }
  }
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4();
  const res = {};
  const medirQuadro = (clipe, f) => {
    raiz.updateMatrixWorld(true);
    for (const cx of caixas) {
      const bb = cx.geometry.boundingBox || (cx.geometry.computeBoundingBox(), cx.geometry.boundingBox);
      const c = bb.getCenter(new THREE.Vector3()), h = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      inv.copy(cx.matrixWorld).invert();
      for (const n of ALVOS) {
        let melhor = Infinity, onde = null;
        for (const m of partes[n]) {
          M.multiplyMatrices(inv, m.matrixWorld);
          const e = M.elements, s = cacheAmostras.get(m.geometry);
          for (let i = 0; i < s.length; i += 3) {
            const x = s[i], y = s[i + 1], z = s[i + 2];
            const qx = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12] - c.x) - h.x;
            const qy = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13] - c.y) - h.y;
            const qz = Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14] - c.z) - h.z;
            const d = qx > 0 || qy > 0 || qz > 0 ? Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) : Math.max(qx, qy, qz);
            if (d < melhor) { melhor = d; onde = [m, x, y, z]; }
          }
        }
        const rot = `envelope×${n}`, k = clipe + '|' + rot;
        if (!res[k] || melhor < res[k].min) {
          const w = onde ? new THREE.Vector3(onde[1], onde[2], onde[3]).applyMatrix4(onde[0].matrixWorld) : null;
          const loc = w ? w.clone().applyMatrix4(inv).divideScalar(VOXEL) : null;
          const pt = w ? w.divideScalar(VOXEL).toArray().map((v) => Math.round(v)) : null;
          res[k] = { clip: clipe, rot, min: melhor, quadro: f, ponto: pt && pt.concat(['arma:' + loc.toArray().map((v) => Math.round(v)).join(',')]) };
        }
      }
    }
  };
  for (const nome of clipesSo || Object.keys(p.clips)) {
    const clipe = p.clips[nome]; if (!clipe) continue;
    const mixer = new THREE.AnimationMixer(raiz); mixer.clipAction(clipe).play();
    const n = Math.floor(clipe.duration * FPS);
    for (let f = 0; f <= n; f++) { mixer.setTime(Math.min(f / FPS, clipe.duration - 1e-6)); medirQuadro(nome, f); }
    mixer.stopAllAction(); mixer.uncacheRoot(raiz);
  }
  const clipes = {};
  for (const v of Object.values(res)) (clipes[v.clip] ||= {})[v.rot] = { min: v.min, quadro: v.quadro, ponto: v.ponto };
  return { clipes };
}

// ---------- medição ----------
const t0 = performance.now();
const resumo = {}, falhas = [];
const clipesSo = args.clipe ? String(args.clipe).split(',') : undefined;
for (const m of maos) {
  resumo[m.id] = {};
  for (const c of corpos) {
    const cfg = { ...P.DEFAULT_CONFIG, ...c.cfg, ...m.cfg };
    const p = A.equipWeapons(P.createCharacter(cfg), cfg, { warnings: [] });
    porEnvelopes(p);
    const r = args.exato || m.real ? medirPersonagem(p, THREE, { alcance: 0.15, clipes: clipesSo }) : medirRapido(p, clipesSo);
    if (m.real && !args.exato) { const r2 = medirRapido(p, clipesSo); for (const [cl, ps] of Object.entries(r2.clipes)) Object.assign(r.clipes[cl] ||= {}, ps); }
    for (const [clipe, pares] of Object.entries(r.clipes)) for (const [rot, v] of Object.entries(pares)) {
      if (rot.startsWith('envelope') && m.real && args.exato) continue;
      if (rot.startsWith('envelope×') === false && !rot.startsWith('armaReal')) continue;
      const chave = rot + (args.porClipe ? ' ' + clipe : '');
      const atual = resumo[m.id][chave];
      if (!atual || v.min < atual.min) resumo[m.id][chave] = { min: v.min, body: c.id, clip: clipe, quadro: v.quadro, ponto: v.ponto };
      if (v.min < limite) falhas.push(`${m.id} ${c.id} ${clipe} ${rot}: ${(v.min / VOXEL).toFixed(2)} voxel (quadro ${v.quadro})`);
    }
  }
  const linha = Object.entries(resumo[m.id]).map(([rot, v]) => `${rot.replace('envelope×', '')} ${(v.min / VOXEL).toFixed(2)}${v.min < limite ? '!' : ''} (${v.body} ${v.clip}@${v.quadro}${args.porClipe && v.ponto ? ' em ' + (Array.isArray(v.ponto) ? v.ponto.join(',') : JSON.stringify(v.ponto)) : ''})`);
  console.log(`${m.id.padEnd(17)} ${linha.join(args.porClipe ? '\n                  ' : ' | ')}`);
}
console.log(`\nMenor distância (voxels) entre o envelope e cada parte, em todos os quadros de todos os clipes; '!' = abaixo de ${limite / VOXEL} voxel.`);
console.log(`${corpos.length} corpos × ${maos.length} configurações de mão; ${formatarTempo(performance.now() - t0)}`);
if (args.json) fs.writeFileSync(path.resolve(RAIZ, args.json), JSON.stringify({ limiteVoxels: limite / VOXEL, resumo, falhas }, null, 1) + '\n');
console.log(`${falhas.length} medição(ões) abaixo do limite`);
if (falhas.length && !args.informativo) { falhas.slice(0, 40).forEach((f) => console.error(' -', f)); process.exit(1); }
