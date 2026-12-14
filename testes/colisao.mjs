// colisao.mjs — mede a menor distância (em espaço de mundo) entre grupos de malhas do personagem
// durante cada animação, amostrando a 60 quadros/s com THREE.AnimationMixer (sem DOM).
//
//   node testes_base/colisao.mjs [--informativo] [--limite <voxels>] [--json <arquivo>] [--base <arquivo>]
//        [--raca humano,elfo|todas] [--altura baixa|media|alta --largura estreita|media|larga] [--config arq.json]
//        [--clipe Walk,Run] [--lib <pasta>] [--cenario <pasta>]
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
import { pathToFileURL } from 'node:url';
import { lerArgs, carregar, caminhoDe, malhasDe, formatarTempo, RAIZ } from './comum.mjs';

const VOXEL = 0.025;
const PASSO_AMOSTRA = VOXEL / 2;
const FPS = 60;

// ---------- grupos e pares (extensíveis) ----------
export const GRUPOS = new Map();   // nome → predicado(malha, caminho, segmentos) => boolean
export const PARES = [];           // { a, b, rotulo }

export function registrarGrupo(nome, predicado) { GRUPOS.set(nome, predicado); }
export function registrarPar(a, b, rotulo = `${a}×${b}`) {
  if (!PARES.some((p) => p.a === a && p.b === b)) PARES.push({ a, b, rotulo });
}

const tem = (segs, ...nomes) => nomes.some((n) => segs.includes(n));
const eTronco = (segs) => segs[0] === 'Quadril' && segs[1] === 'Tronco' && !tem(segs, 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'Capa', 'AsaD', 'AsaE');
registrarGrupo('cabeca', (m, c, s) => tem(s, 'Cabeca'));             // rosto + cabelo/chapéu/chifres/orelhas
registrarGrupo('tronco', (m, c, s) => eTronco(s));                   // inclui busto e ombros
registrarGrupo('bracoD', (m, c, s) => tem(s, 'BracoD', 'AntebracoD'));
registrarGrupo('bracoE', (m, c, s) => tem(s, 'BracoE', 'AntebracoE'));
registrarGrupo('pernaD', (m, c, s) => tem(s, 'PernaD'));
registrarGrupo('pernaE', (m, c, s) => tem(s, 'PernaE'));
registrarGrupo('capa', (m, c, s) => tem(s, 'Capa'));
for (const l of ['D', 'E']) {
  registrarPar('braco' + l, 'cabeca');
  registrarPar('braco' + l, 'tronco');
  registrarPar('perna' + l, 'tronco');
}
registrarPar('pernaD', 'pernaE');

// ---------- amostragem de superfície ----------
function amostrarMalha(geo) {
  const pos = geo.getAttribute('position').array, idx = geo.index.array, saida = [];
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (let t = 0; t < idx.length; t += 3) {
    for (let k = 0; k < 3; k++) { a[k] = pos[idx[t] * 3 + k]; b[k] = pos[idx[t + 1] * 3 + k]; c[k] = pos[idx[t + 2] * 3 + k]; }
    const e = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
    const n = Math.max(1, Math.ceil(e / PASSO_AMOSTRA));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const u = i / n, v = j / n, w = 1 - u - v;
      saida.push(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v);
    }
  }
  return Float32Array.from(saida);
}

function prepararGrupos(raiz, nomesUsados) {
  raiz.updateMatrixWorld(true);
  const grupos = new Map();
  for (const nome of nomesUsados) grupos.set(nome, []);
  for (const m of malhasDe(raiz)) {
    const caminho = caminhoDe(m, raiz), segs = caminho.split('/');
    for (const nome of nomesUsados) if (GRUPOS.get(nome)(m, caminho, segs)) {
      if (!m._amostras) m._amostras = amostrarMalha(m.geometry);
      grupos.get(nome).push(m);
    }
  }
  return grupos;
}

function pontosMundo(malhas) {
  let n = 0; for (const m of malhas) n += m._amostras.length;
  const out = new Float32Array(n); let o = 0;
  for (const m of malhas) {
    const e = m.matrixWorld.elements, s = m._amostras;
    for (let i = 0; i < s.length; i += 3, o += 3) {
      const x = s[i], y = s[i + 1], z = s[i + 2];
      out[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
  return out;
}

const CELULA = 0.05;
function montarGrade(p) {
  const g = new Map(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    const cx = Math.floor(p[i] / CELULA), cy = Math.floor(p[i + 1] / CELULA), cz = Math.floor(p[i + 2] / CELULA);
    const k = (cx * 4096 + cy) * 4096 + cz;
    let l = g.get(k); if (!l) g.set(k, l = []); l.push(i);
    for (let d = 0; d < 3; d++) { if (p[i + d] < min[d]) min[d] = p[i + d]; if (p[i + d] > max[d]) max[d] = p[i + d]; }
  }
  return { g, p, min, max };
}

// menor distância entre os pontos A e a grade de B, limitada a `alcance`
function menorDistancia(A, GB, alcance) {
  let melhor = alcance, par = null;
  const { g, p: B, min, max } = GB;
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    // pré-filtro: distância até a caixa de B
    const dx = Math.max(min[0] - x, 0, x - max[0]), dy = Math.max(min[1] - y, 0, y - max[1]), dz = Math.max(min[2] - z, 0, z - max[2]);
    if (Math.hypot(dx, dy, dz) >= melhor) continue;
    const cx = Math.floor(x / CELULA), cy = Math.floor(y / CELULA), cz = Math.floor(z / CELULA);
    for (let r = 0; r * CELULA <= melhor; r++) {
      for (let ax = -r; ax <= r; ax++) for (let ay = -r; ay <= r; ay++) for (let az = -r; az <= r; az++) {
        if (Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az)) !== r) continue;
        const l = g.get(((cx + ax) * 4096 + cy + ay) * 4096 + cz + az);
        if (!l) continue;
        for (const j of l) {
          const d = Math.hypot(B[j] - x, B[j + 1] - y, B[j + 2] - z);
          if (d < melhor) { melhor = d; par = [i, j]; }
        }
      }
    }
  }
  return { distancia: melhor, ponto: par ? { a: [A[par[0]], A[par[0] + 1], A[par[0] + 2]].map(arr), b: [B[par[1]], B[par[1] + 1], B[par[1] + 2]].map(arr) } : null };
}
const arr = (v) => Math.round(v * 10000) / 10000;

// ---------- medição de um personagem ----------
// Devolve { clipe: { par: { min, quadro, tempo } }, repouso: { par: min } } (distâncias em metros)
export function medirPersonagem(p, THREE, { clipes, alcance = 0.4 } = {}) {
  const pares = PARES.filter((x) => GRUPOS.has(x.a) && GRUPOS.has(x.b));
  const usados = [...new Set(pares.flatMap((x) => [x.a, x.b]))];
  const grupos = prepararGrupos(p.grupo, usados);
  const ativos = pares.filter((x) => grupos.get(x.a).length && grupos.get(x.b).length);

  const medirPose = (cotas = {}) => {
    p.grupo.updateMatrixWorld(true);
    const pts = new Map(), grades = new Map(), r = {};
    const P = (n) => pts.get(n) || (pts.set(n, pontosMundo(grupos.get(n))), pts.get(n));
    const G = (n) => grades.get(n) || (grades.set(n, montarGrade(P(n))), grades.get(n));
    for (const x of ativos) r[x.rotulo] = menorDistancia(P(x.a), G(x.b), cotas[x.rotulo] ?? alcance);
    return r;
  };

  const saida = { repouso: {}, clipes: {} };
  const rep = medirPose();
  for (const k of Object.keys(rep)) saida.repouso[k] = arr(rep[k].distancia);

  for (const nome of clipes || Object.keys(p.clipes)) {
    const clipe = p.clipes[nome];
    if (!clipe) continue;
    const mixer = new THREE.AnimationMixer(p.grupo);
    const acao = mixer.clipAction(clipe); acao.play();
    const n = Math.floor(clipe.duration * FPS), res = {};
    for (let f = 0; f <= n; f++) {
      const t = Math.min(f / FPS, clipe.duration - 1e-6);
      mixer.setTime(t);
      // a cota é o menor valor já visto: só interessa uma pose que o melhore (poda bem mais rápida)
      const cotas = {}; for (const [rot, v] of Object.entries(res)) cotas[rot] = v.min;
      const m = medirPose(cotas);
      for (const [rot, v] of Object.entries(m)) if (!res[rot] ? true : (v.ponto && v.distancia < res[rot].min)) res[rot] = { min: arr(v.distancia), quadro: f, tempo: arr(t), ponto: v.ponto };
    }
    mixer.stopAllAction(); mixer.uncacheRoot(p.grupo);
    saida.clipes[nome] = res;
  }
  return saida;
}

// ---------- programa principal ----------
async function principal() {
  const args = lerArgs();
  const M = await carregar(args);
  const { P, THREE } = M;
  const limite = (args.limite !== undefined ? Number(args.limite) : 1) * VOXEL;
  const alcance = Number(args.alcance || 0.4);
  const t0 = performance.now();

  // personagens a medir
  const lista = [];
  if (args.config) lista.push({ id: 'config:' + path.basename(args.config), cfg: JSON.parse(fs.readFileSync(path.resolve(args.config), 'utf8')) });
  else if (args.altura || args.largura) lista.push({ id: `corpo:${args.altura || 'media'}:${args.largura || 'media'}`, cfg: { ...P.PADRAO, altura: args.altura || 'media', largura: args.largura || 'media' } });
  else {
    const racas = !args.raca || args.raca === 'todas' ? Object.keys(P.RACAS) : String(args.raca).split(',');
    for (const r of racas) lista.push({ id: 'raca:' + r, cfg: { ...P.PADRAO, ...P.RACAS[r].config } });
  }
  const clipes = args.clipe ? String(args.clipe).split(',') : undefined;
  const base = args.base ? JSON.parse(fs.readFileSync(path.resolve(args.base), 'utf8')) : null;

  const resultado = { fps: FPS, limiteMetros: limite, limiteVoxels: limite / VOXEL, alcanceMetros: alcance, personagens: {} };
  const linhas = [], falhas = [];
  for (const it of lista) {
    const p = P.criarPersonagem(it.cfg);
    const r = medirPersonagem(p, THREE, { clipes, alcance });
    resultado.personagens[it.id] = r;
    linhas.push(`\n== ${it.id}  (${p.grupo.name}, ${(p.alturaMetros).toFixed(2)} m)`);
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

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) await principal();
