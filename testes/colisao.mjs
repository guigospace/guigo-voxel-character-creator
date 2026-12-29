// colisao.mjs — mede a menor distância (em espaço de mundo) entre grupos de malhas do personagem
// durante cada animação, amostrando a 60 quadros/s com THREE.AnimationMixer (sem DOM).
//
//   node testes/colisao.mjs [--informativo] [--limite <voxels>] [--json <arquivo>] [--base <arquivo>]
//        [--raca humano,elfo|todas] [--altura baixa|media|alta --largura estreita|media|larga] [--config arq.json]
//        [--clipe Walk,Run] [--lib <pasta>] [--processos 8]
//
// Extensível (para armas, escudos etc.):
//   import { registrarGrupo, registrarPar } from './colisao.mjs';
//   registrarGrupo('lamina', (malha, caminho, segs) => malha.userData.parte === 'lamina');
//   registrarPar('lamina', 'cabeca');
//
// Como a distância é medida: cada malha é amostrada em pontos sobre a superfície (a cada meio voxel),
// transformada para o mundo a cada quadro, e a menor distância ponto-a-ponto entre os dois grupos é
// obtida com uma grade espacial. A precisão é de ~meio voxel (1,25 cm). Distâncias acima de
// --alcance (padrão 0,4 m) são registradas como o próprio alcance.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { lerArgs, carregar, formatarTempo, RAIZ, ant, novo } from './comum.mjs';
import { processosPadrao } from './paralelo.mjs';
import { GROUPS, PAIRS, registerGroup, registerPair, measureClips } from '../src/validation.js';

const VOXEL = 0.025;
const FPS = 60;

// ---------- grupos, pares e medição: o núcleo mora em src/validation.js ----------
// (os nomes em português abaixo são os usados por colisao_armas.mjs e colisao_acoes.mjs)
export const GRUPOS = GROUPS;      // nome → predicado(malha, caminho, segmentos) => boolean
export const PARES = PAIRS;        // { a, b, label }
export const registrarGrupo = registerGroup;
export const registrarPar = registerPair;

// Devolve { clipe: { par: { min, quadro, tempo } }, repouso: { par: min } } (distâncias em metros)
export function medirPersonagem(p, THREE, { clipes, alcance = 0.4 } = {}) {
  return measureClips(p, { clips: clipes, reach: alcance, fps: FPS });
}

// Mede cada personagem num processo próprio (worker_threads): mesmo resultado, várias vezes mais rápido.
async function medirTodos(lista, comum) {
  const fila = [...lista.entries()], out = [];
  const n = Math.min(fila.length, processosPadrao(comum.args.processos));
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, erro) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { medirColisao: comum } });
    let atual = -1;
    const proxima = () => { const t = fila.shift(); if (!t) { w.terminate(); ok(); return; } atual = t[0]; w.postMessage(t[1].cfg); };
    w.on('message', (r) => { out[atual] = r; proxima(); });
    w.on('error', erro);
    proxima();
  })));
  return out;
}
async function trabalhador({ args, clipes, alcance }) {
  const { P, THREE } = await carregar(args);
  parentPort.on('message', (cfg) => {
    const p = P.createCharacter(cfg);
    parentPort.postMessage({ r: medirPersonagem(p, THREE, { clipes, alcance }), nome: p.group.name, altura: p.heightMeters });
  });
}

// ---------- programa principal ----------
async function principal() {
  const args = lerArgs();
  const M = await carregar(args);
  const { P } = M;
  const limite = (args.limite !== undefined ? Number(args.limite) : 1) * VOXEL;
  const alcance = Number(args.alcance || 0.4);
  const t0 = performance.now();

  // personagens a medir
  const lista = [];
  if (args.config) lista.push({ id: 'config:' + path.basename(args.config), cfg: JSON.parse(fs.readFileSync(path.resolve(args.config), 'utf8')) });
  else if (args.altura || args.largura) {
    const h = novo('height', args.altura || 'medium'), w = novo('width', args.largura || 'medium');
    lista.push({ id: `corpo:${ant('height', h)}:${ant('width', w)}`, cfg: { ...P.DEFAULT_CONFIG, height: h, width: w } });
  } else {
    const racas = !args.raca || args.raca === 'todas' ? Object.keys(P.RACES) : String(args.raca).split(',').map((r) => novo('race', r));
    for (const r of racas) lista.push({ id: 'raca:' + ant('race', r), cfg: { ...P.DEFAULT_CONFIG, ...P.RACES[r].config } });
  }
  const clipes = args.clipe ? String(args.clipe).split(',') : undefined;
  const base = args.base ? JSON.parse(fs.readFileSync(path.resolve(args.base), 'utf8')) : null;

  const resultado = { fps: FPS, limiteMetros: limite, limiteVoxels: limite / VOXEL, alcanceMetros: alcance, personagens: {} };
  const linhas = [], falhas = [];
  const medidos = await medirTodos(lista, { args, clipes, alcance });
  for (const [i, it] of lista.entries()) {
    const { r, nome, altura } = medidos[i];
    resultado.personagens[it.id] = r;
    linhas.push(`\n== ${it.id}  (${nome}, ${altura.toFixed(2)} m)`);
    const rotulos = Object.keys(r.repouso);
    linhas.push(`${'par'.padEnd(18)}${'repouso'.padStart(9)}` + Object.keys(r.clipes).map((c) => c.padStart(18)).join(''));
    for (const rot of rotulos) {
      let l = rot.padEnd(18) + fmt(r.repouso[rot]).padStart(9);
      for (const [cn, cr] of Object.entries(r.clipes)) {
        const v = cr[rot]; if (!v) { l += ''.padStart(18); continue; }
        const refBase = base && base.personagens?.[it.id]?.clipes?.[cn]?.[rot]?.min;
        const abaixo = refBase !== undefined ? v.min < refBase - 0.0005 : v.min < limite;
        if (abaixo) falhas.push(`${it.id} ${cn} ${rot}: ${fmt(v.min)} (quadro ${v.quadro})${refBase !== undefined ? ` < base ${fmt(refBase)}` : ` < limite ${fmt(limite)}`}`);
        l += (fmt(v.min) + (abaixo ? '!' : ' ')).padStart(16) + `@${String(v.quadro).padStart(2)}`;
      }
      linhas.push(l);
    }
  }
  console.log(`Distâncias mínimas em voxels de 2,5 cm (1 = 0,025 m); '!' = abaixo de ${base ? 'colisao_base' : 'limite ' + (limite / VOXEL) + ' voxel'}; @quadro a ${FPS} fps`);
  console.log(linhas.join('\n'));
  resultado.falhas = falhas;
  if (args.json) { fs.writeFileSync(path.resolve(args.json), JSON.stringify(resultado, null, 1) + '\n'); console.log(`\nJSON gravado em ${args.json}`); }
  if (args['so-json']) console.log(JSON.stringify(resultado));
  console.log(`\n${falhas.length} medição(ões) abaixo do critério; ${formatarTempo(performance.now() - t0)}`);
  if (falhas.length && !args.informativo) { falhas.slice(0, 30).forEach((f) => console.error(' -', f)); process.exit(1); }
}
const fmt = (m) => (m / VOXEL).toFixed(2);

if (!isMainThread && workerData?.medirColisao) await trabalhador(workerData.medirColisao);
else if (isMainThread && process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) await principal();
