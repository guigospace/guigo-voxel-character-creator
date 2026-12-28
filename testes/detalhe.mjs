// detalhe.mjs — colisão das peças em níveis de detalhe (src/parts/detail.js): em todos os clipes, nenhum par de partes
// pode ficar mais perto do que na versão básica da mesma roupa e cabelo (mais a tolerância), se estiver a menos de
// 1 voxel. Mede também a capa contra a cabeça (cabelo comprido), que as regras gerais não medem.
//   node testes/detalhe.mjs [--clipe Walk,Run] [--tolerancia 0.5] [--verboso]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import * as P from '../src/index.js';
import { measureClips, registerPair } from '../src/validation.js';

const VOXEL = 0.025, FPS = 20, REACH = 2 * VOXEL;   // só interessam distâncias perto de 1 voxel
registerPair('capa', 'cabeca');
const roupa = (nome) => { const r = P.outfit(nome), a = r._cape ? [r._cape === true ? 'cape' : r._cape] : []; delete r._cape; delete r._quiver; return { ...r, accessories: a }; };
const CORPOS = [['short', 'wide'], ['medium', 'medium'], ['tall', 'narrow']];

if (!isMainThread) {
  let p, id;   // o corpo é montado uma vez por lote de clipes
  parentPort.on('message', ({ i, cfg, clipes }) => {
    if (id !== i) { p = P.createCharacter(cfg); id = i; }
    const r = measureClips(p, { clips: clipes, reach: REACH, fps: FPS }), out = {};
    for (const [c, pares] of Object.entries(r.clipes)) for (const [par, v] of Object.entries(pares)) out[c + ' ' + par] = [v.min / VOXEL, v.quadro];
    parentPort.postMessage(out);
  });
} else {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const t0 = performance.now(), tol = Number(arg('tolerancia', 0.5));
  const clipes = arg('clipe') ? arg('clipe').split(',') : Object.keys(P.createCharacter(P.DEFAULT_CONFIG).clips);
  const casos = [];
  for (const [conj, cabelo] of [['adventurer', 'ponytail'], ['adventurer', 'long'], ['mage', 'long']]) for (const [height, width] of CORPOS)
    for (const tier of P.PART_TIERS) casos.push({ grupo: `${conj}+${cabelo} ${height}/${width}`, tier,
      cfg: { ...P.DEFAULT_CONFIG, ...roupa(P.outfitAtTier(conj, tier)), hair: P.partAtTier('hair', cabelo, tier), height, width } });
  const LOTE = 7, lotes = Array.from({ length: Math.ceil(clipes.length / LOTE) }, (_, i) => clipes.slice(i * LOTE, i * LOTE + LOTE));
  const fila = casos.flatMap((c, i) => lotes.map((k) => ({ c, i, k }))).reverse();
  const n = Math.max(1, Math.min(8, os.availableParallelism() >> 1));
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, erro) => {
    const w = new Worker(fileURLToPath(import.meta.url)); let atual;
    const prox = () => { atual = fila.pop(); if (!atual) { w.terminate(); ok(); return; } w.postMessage({ i: atual.i, cfg: atual.c.cfg, clipes: atual.k }); };
    w.on('message', (r) => { Object.assign(atual.c.r ??= {}, r); prox(); }); w.on('error', erro); prox();
  })));
  const falhas = [];
  for (const c of casos) {
    if (c.tier === 'basic') continue;
    const base = casos.find((b) => b.grupo === c.grupo && b.tier === 'basic').r;
    for (const [k, [v, q]] of Object.entries(c.r)) if (v < 1 && base[k] && v < base[k][0] - tol) falhas.push(`${c.grupo} ${c.tier} ${k}: ${v.toFixed(2)} (básica ${base[k][0].toFixed(2)}) @${q}`);
  }
  console.log(`${casos.length} corpos × ${clipes.length} clipes em ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  if (falhas.length) { console.error(`FALHOU: ${falhas.length}\n - ` + falhas.join('\n - ')); process.exit(1); }
  console.log('OK: nenhuma peça detalhada se aproxima mais que a básica');
}
