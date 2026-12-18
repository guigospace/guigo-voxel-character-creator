// skirt.js — saias e vestidos em painéis rígidos presos ao Quadril.
//
// A saia não fica mais dividida entre as pernas (com as metades soltas, no andar ela se abria e parecia
// calça larga). Ela é cortada em 4 painéis de voxel, cada um com osso próprio, filho do Quadril, com o
// pivô na cintura (na face de fora da primeira fileira):
//
//   SaiaF (frente)   gira em X para a frente, acompanhando a perna que está mais à frente;
//   SaiaT (trás)     gira em X para trás, acompanhando a perna que está mais atrás;
//   SaiaD / SaiaE    giram em Z para fora quando a perna do lado abre (pular, rolar, sentar).
//
// Na pose parada os 4 painéis formam exatamente a casca do sino de antes (mesmas fileiras, mesma barra,
// avental e babados): a frente e as costas levam as quinas e uma "aba" lateral que cresce para baixo
// (metade da largura do lado, no máximo); o painel do lado fica por dentro das abas, 1 voxel recuado,
// e só aparece (como uma prega) quando a frente e as costas se afastam. Não há faces de mesma orientação
// no mesmo plano entre painéis diferentes.
//
// Os ângulos são derivados das trilhas das pernas de cada clipe pronto (addSkirtTracks), quadro a quadro,
// com um fator e um limite por painel; depois cada painel abre o mínimo para não atravessar o chão.
// createClips, character.addClip e loadClipsFromGLB chamam addSkirtTracks; o jogo pode chamar também.

import * as THREE from 'three';
import { Voxels, darken } from 'guigo-voxel-engine';
import { S } from './common.js';
import { resolve } from './clothing.js';

/** Ossos dos painéis, na ordem em que são criados. */
export const SKIRT_BONES = ['SaiaF', 'SaiaT', 'SaiaD', 'SaiaE'];
const PANEL_OF = { F: 'SaiaF', T: 'SaiaT', D: 'SaiaD', E: 'SaiaE' };
const SKIRT_RAD = Math.PI / 180;

/**
 * Ajustes dos painéis e do passo dos vestidos longos (graus). Mudar aqui muda todos os clipes novos.
 * front.factor: fração do ângulo da perna mais à frente até `front.fullFrom`; dali até `front.fullAt`
 * o fator sobe até 1 e ganha `front.extra` graus (sentado, rolando: a frente desce sobre as coxas, por cima
 * das botas).
 */
export const SKIRT_SETTINGS = {
  front: { factor: 0.8, fullFrom: 30, fullAt: 60, extra: 12, max: 100 },
  /** close: fração do ângulo da perna de trás até onde as costas podem fechar para desviar do chão, com o Quadril
   *  virado (rolar); de pé ou sentado elas só abrem */
  back: { factor: 0.8, max: 70, close: 0.6 },
  /** forward: fração da frente que os lados acompanham quando as duas pernas vão para a frente */
  side: { factor: 1, max: 85, forward: 1, spread: 1 },
  /** pivô de cada painel acima da fileira de cima (voxels): a frente deita sobre as coxas e as costas, sentada,
   *  deitam no chão sem as abas laterais atravessarem o chão */
  pivotRise: { F: 1, T: 3, D: 1, E: 1 },
  /** aba lateral da frente e das costas: voxels por fileira (limitada à metade do lado) */
  flapSlope: 1,
  /** quanto cada painel pode abrir além do pedido para não atravessar o chão (as costas, rolando, podem virar
   *  por cima, ao longo das costas do personagem) */
  groundMax: { F: 120, T: 180, D: 120, E: 120 },
  /** quanto esse desvio pode mudar de um quadro para o outro */
  groundStepMax: 24,
  /** passo do encosto no chão (graus) */
  groundStep: 2,
  /** quanto (voxels) o painel pode encostar abaixo do chão sem abrir (a barra da saia longa fica rente ao chão) */
  groundTolerance: 0.1,
  /** comprimento (fração da perna) a partir do qual o vestido conta como longo: passo mais curto */
  longLength: 0.8,
  /** fator das pernas (e do balanço que acompanha) em Walk e Run, nos vestidos longos */
  longStep: 0.75,
};

/**
 * Forma da saia em voxels, no espaço do Quadril: uma fileira por altura, da barra (y = 1 - len) à cintura
 * (y = 0), com o retângulo de fora [x0, x1) × [z0, z1) de cada fileira. Mesmas contas da saia antiga.
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 */
export function skirtShape(ctx) {
  const { R, m, tx0, tx1, tz0, tz1 } = ctx;
  if (!R.skirt) return null;
  const H = m.leg, len = Math.round((H + 3) * R.skirt[1]);
  if (len < 1) return null;
  // 1 voxel de folga entre a perna e a casca (a saia antiga encostava nela): cabe o forro dos lados
  const XR = Math.min(-m.pw - 3, tx0 - 1), XL = Math.max(m.pw + 3, tx1 + 1);
  const rows = [];
  for (let y = 1 - len; y < 1; y++) {
    // abre conforme desce (a rodada abre mais e mais cedo, e a barra vira babado)
    const ab = R.fullSkirt ? Math.min(3, Math.round(Math.sqrt((1 - y) / len) * 3.5)) + (y <= 2 - len ? 1 : 0)
      : Math.min(2, Math.floor((1 - y) / Math.max(4, len / 2)));
    rows.push({ y, ab, x0: XR - ab, x1: XL + ab, z0: tz0 - 1 - ab, z1: tz1 + 1 + ab });
  }
  return { len, length: R.skirt[1], full: !!R.fullSkirt, rows, top: rows[rows.length - 1] };
}

/** Cor de uma célula da saia (coordenadas do Quadril). */
function skirtColorFn(ctx, shape) {
  const { R, cfg } = ctx, { len } = shape;
  const sc = resolve(R.skirt[0], cfg), hem = R.skirt[2] ? resolve(R.skirt[2], cfg) : null;
  const av = R.apron ? resolve(R.apron, cfg) : null;
  return (x, yy, z, row) => {
    if (av && z === row.z1 - 1 && Math.abs(x + 0.5) < 4.5 && yy > 3 - len) return yy === 4 - len ? darken(av, 0.75) : av;
    if (hem && (yy === 1 - len || (R.fullSkirt && yy === 2 - len && (x + z) % 2 === 0))) return hem;
    return (x + z) % 3 === 0 ? darken(sc, 0.82) : sc;
  };
}

/**
 * Dono de cada célula da casca: 'F', 'T', 'D', 'E' (ou null = fora da saia). Coordenadas do Quadril.
 * Devolve também a lista de células por painel.
 */
export function skirtCells(ctx, shape) {
  const { m, tx0, tx1, tz0, tz1 } = ctx;
  const { rows } = shape;
  const [lz0, lz1] = [-Math.floor(m.pd / 2), -Math.floor(m.pd / 2) + m.pd];
  const inLeg = (x, z) => z >= lz0 && z < lz1 && ((x >= -(m.pw + 1) && x < -1) || (x >= 1 && x < m.pw + 1));
  const inTorso = (x, y, z) => y >= 0 && x >= tx0 && x < tx1 && z >= tz0 && z < tz1;
  const cells = { F: [], T: [], D: [], E: [] };
  const owner = new Map();
  const put = (k, x, y, z, row) => { owner.set(x + ',' + y + ',' + z, k); cells[k].push([x, y, z, row]); };
  rows.forEach((row, i) => {
    const { y, x0, x1, z0, z1 } = row, above = rows[i + 1];
    const th = 1 + Math.max(0, above ? row.ab - above.ab : 0);       // degrau do sino: casca de 2
    const fd = Math.max(0, Math.min(Math.round(SKIRT_SETTINGS.flapSlope * (1 - y)), Math.floor((z1 - z0 - 2 * th) / 2)));
    row.th = th; row.fd = fd;
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const df = z1 - 1 - z, db = z - z0, dr = x - x0, dl = x1 - 1 - x;
      const side = dr < th ? 'D' : dl < th ? 'E' : null;
      if (df < th) put('F', x, y, z, row);
      else if (db < th) put('T', x, y, z, row);
      else if (side) put(df < th + fd ? 'F' : db < th + fd ? 'T' : side, x, y, z, row);
      else if ((dr === th || dl === th) && (df < th + fd || db < th + fd) && !inLeg(x, z) && !inTorso(x, y, z)) {
        put(dr === th ? 'D' : 'E', x, y, z, row);                   // forro do lado, por baixo das abas
      }
    }
  });
  return { cells, owner };
}

/**
 * Monta os painéis da saia: descrições de parte (como as de parts.js) para os ossos SaiaF/T/D/E, presos ao
 * Quadril, e as informações que vão em `root.userData.skirt` (comprimento e forma, para os clipes e a validação).
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 * @param {(ctx: any, voxels: Voxels, region: string, side?: number, extra?: object) => void} [draws] desenho extra das roupas
 * @returns {{ parts: { name: string, pos: number[], meshes: THREE.Mesh[] }[], info: SkirtInfo } | null}
 */
export function skirtParts(ctx, draws) {
  const shape = skirtShape(ctx);
  if (!shape) return null;
  const { meshOf } = ctx, { top } = shape;
  const colorOf = skirtColorFn(ctx, shape);
  const { cells, owner } = skirtCells(ctx, shape);
  const rise = SKIRT_SETTINGS.pivotRise, py = (k) => 1 + rise[k];
  // os lados giram em torno da quina da frente: indo para a frente (sentar, rolar), descem do lado das coxas
  const pivots = { F: [0, py('F'), top.z1], T: [0, py('T'), top.z0], D: [top.x0, py('D'), top.z1], E: [top.x1, py('E'), top.z1] };
  const parts = [];
  const skirtOwner = (x, y, z) => owner.get(x + ',' + y + ',' + z) || null;
  ['F', 'T', 'D', 'E'].forEach((k, index) => {
    const [ox, oy, oz] = pivots[k];
    const V = new Voxels();
    for (const [x, y, z, row] of cells[k]) V.set(x - ox, y - oy, z - oz, colorOf(x, y, z, row));
    if (draws) draws(ctx, V, 'skirt', k === 'D' ? -1 : k === 'E' ? 1 : undefined, { panel: k, panelIndex: index, origin: pivots[k], skirtOwner });
    if (!V.cells.size) return;
    parts.push({ name: PANEL_OF[k], pos: pivots[k], meshes: [meshOf(V)] });
  });
  /** @type {SkirtInfo} */
  const info = {
    length: shape.length, len: shape.len, full: shape.full, panels: true,
    pivots, rows: shape.rows.map((r) => [r.y, r.x0, r.x1, r.z0, r.z1]),
    hull: hullPoints(cells, pivots),
  };
  return { parts, info };
}

/**
 * @typedef {object} SkirtInfo
 * @property {number} length comprimento pedido (fração da perna + 3)
 * @property {number} len fileiras
 * @property {boolean} full sino com anágua (babados)
 * @property {boolean} panels painéis com ossos próprios
 * @property {Record<'F'|'T'|'D'|'E', number[]>} pivots pivô de cada painel (voxels, espaço do Quadril)
 * @property {number[][]} rows [y, x0, x1, z0, z1] de cada fileira, da barra à cintura (voxels, espaço do Quadril)
 * @property {Record<'F'|'T'|'D'|'E', number[]>} hull cantos de cada painel (voxels, espaço local do painel; x,y,z…)
 */

/** Cantos de cada fileira de cada painel (no espaço do painel): bastam para achar o ponto mais baixo. */
function hullPoints(cells, pivots) {
  const out = {};
  for (const k of ['F', 'T', 'D', 'E']) {
    const byRow = new Map();
    for (const [x, y, z] of cells[k]) {
      const b = byRow.get(y) || [Infinity, -Infinity, Infinity, -Infinity];
      b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x + 1); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z + 1);
      byRow.set(y, b);
    }
    const [ox, oy, oz] = pivots[k], pts = [];
    for (const [y, [xa, xb, za, zb]] of byRow) for (const yy of [y, y + 1]) for (const x of [xa, xb]) for (const z of [za, zb]) pts.push(x - ox, yy - oy, z - oz);
    out[k] = pts;
  }
  return out;
}

// ======================================================================================
// Ângulos dos painéis a partir das pernas
// ======================================================================================
const DOWN = new THREE.Vector3();
/** Balanço (para a frente +) e abertura (para fora +) de uma perna, em graus, a partir do quaternion. */
function legAngles(q, side) {
  DOWN.set(0, -1, 0).applyQuaternion(q);
  return { swing: Math.atan2(DOWN.z, -DOWN.y) / SKIRT_RAD, open: Math.asin(Math.max(-1, Math.min(1, side * DOWN.x))) / SKIRT_RAD };
}
const UP = new THREE.Vector3();
/** 0 com o Quadril de pé, 1 com ele virado mais de 40° (rolando). */
const tilt = (q) => (q ? skirtSmooth(10, 40, Math.acos(Math.max(-1, Math.min(1, UP.set(0, 1, 0).applyQuaternion(q).y))) / SKIRT_RAD) : 0);
const skirtSmooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Rotação pedida (graus, Euler XYZ local) de cada painel para as pernas nesta pose, antes do encosto no chão.
 * F vai para a frente com a perna mais à frente; T para trás com a perna mais atrás; os lados abrem (Z) com
 * a perna do lado e vão para a frente (X) quando as DUAS pernas vão (sentar, rolar, agachar): o vestido
 * desce sobre as coxas e os lados fecham a caixa até o chão.
 * @param {THREE.Quaternion} qD rotação da PernaD
 * @param {THREE.Quaternion} qE rotação da PernaE
 * @param {THREE.Quaternion} [qHips] rotação do Quadril (rolando, as costas podem fechar para desviar do chão)
 * @returns {{ F: number[], T: number[], D: number[], E: number[], close: Record<string, number> }}
 */
export function skirtRotations(qD, qE, qHips) {
  const d = legAngles(qD, -1), e = legAngles(qE, 1), st = SKIRT_SETTINGS;
  const fwd = Math.max(0, d.swing, e.swing), bwd = Math.max(0, -d.swing, -e.swing), both = Math.max(0, Math.min(d.swing, e.swing));
  const front = (a) => { const u = skirtSmooth(st.front.fullFrom, st.front.fullAt, a); return Math.min(st.front.max, (st.front.factor + (1 - st.front.factor) * u) * a + st.front.extra * u); };
  const sideFwd = front(both) * st.side.forward;
  return {
    // até onde cada painel pode fechar (na direção contrária à que abre) sem entrar nas pernas: as costas, quando
    // as duas pernas vão para a frente (rolar), podem ir até a perna de trás
    close: { F: 0, T: st.back.close * both * tilt(qHips), D: 0, E: 0 },
    F: [-front(fwd), 0, 0],
    T: [Math.min(st.back.max, st.back.factor * bwd), 0, 0],
    D: [-sideFwd, 0, -Math.min(st.side.max, st.side.factor * Math.max(0, d.open))],
    E: [-sideFwd, 0, Math.min(st.side.max, st.side.factor * Math.max(0, e.open))],
  };
}
/** Compatível com o medidor das ações: abertura da frente (graus ≥ 0). */
export function skirtOpenings(qD, qE) {
  const r = skirtRotations(qD, qE);
  return { F: -r.F[0], T: r.T[0], D: -r.D[2], E: r.E[2] };
}

const EULER = new THREE.Euler();
/** Direção em que cada painel abre (para o encosto no chão): eixo e sinal. */
const OPENS = { F: [0, -1], T: [0, 1], D: [2, -1], E: [2, 1] };
/**
 * Quaternion do painel: a rotação `rot` (graus) mais `extra` graus na direção em que o painel abre
 * (F para a frente, T para trás, D/E para fora).
 */
export function panelQuaternion(k, rot, extra = 0, target = new THREE.Quaternion()) {
  if (typeof rot === 'number') { extra += rot; rot = [0, 0, 0]; }
  const r = rot.slice(), [axis, sign] = OPENS[k];
  if (axis === 2) {
    // laterais: de pé, abrem para fora (giro em Z); deitadas para a frente (sentada), abrir em Z as ergueria
    // como um leque e não levantaria a traseira, que desce pela profundidade do corpo: aí giram em Y (a
    // traseira vai para fora, como a saia que se espalha no chão)
    const lying = Math.max(0, Math.min(1, -r[0] / 90));
    r[2] += sign * extra * (1 - lying);
    r[1] -= sign * extra * SKIRT_SETTINGS.side.spread * lying;
  } else r[axis] += sign * extra;
  EULER.set(r[0] * SKIRT_RAD, r[1] * SKIRT_RAD, r[2] * SKIRT_RAD);
  return target.setFromEuler(EULER);
}

/** Informações da saia de um personagem (ou null). */
export function skirtInfo(target) {
  const root = target && (target.isObject3D ? target : target.group);
  return (root && root.userData && root.userData.skirt) || null;
}

const qTmp = new THREE.Quaternion(), mHip = new THREE.Matrix4(), mPanel = new THREE.Matrix4(), mAll = new THREE.Matrix4();
const vPos = new THREE.Vector3(), vOne = new THREE.Vector3(1, 1, 1);

/**
 * Acrescenta a um clipe as trilhas dos painéis da saia (SaiaF.quaternion, SaiaT…, SaiaD…, SaiaE…),
 * derivadas das trilhas PernaD/PernaE (e do Quadril, para o chão) quadro a quadro. Não faz nada se o
 * personagem não tem painéis. Um painel que o clipe já anima (as ações animam as costas, como a capa) guarda o
 * movimento do clipe, que só ganha o encosto no chão, amostrado como os outros. Muda o clipe e o devolve.
 *
 * O chão é y = 0 no espaço do personagem (o grupo raiz): cada painel abre o mínimo para não atravessá-lo.
 *
 * @param {THREE.AnimationClip} clip
 * @param {{ group: THREE.Object3D } | THREE.Object3D} character personagem (ou o grupo raiz dele)
 * @param {{ fps?: number }} [options] fps: amostragem mínima entre as chaves das pernas (padrão 60)
 * @returns {THREE.AnimationClip}
 */
export function addSkirtTracks(clip, character, { fps = 60 } = {}) {
  const root = character && (character.isObject3D ? character : character.group);
  const info = skirtInfo(root);
  if (!info || !info.panels || !clip) return clip;
  // painéis que o clipe já anima: o movimento do clipe é a base (só ganha o encosto no chão); se todos já são
  // animados, o clipe já passou por aqui (ou é de quem anima a saia à mão) e fica como está
  const bones = {}, given = {};
  for (const k of ['F', 'T', 'D', 'E']) {
    const own = clip.tracks.filter((t) => t.name.startsWith(PANEL_OF[k] + '.'));
    const q = own.find((t) => t.name === PANEL_OF[k] + '.quaternion');
    if (own.length && !(q && own.length === 1)) continue;   // anima posição ou escala: fica como está
    bones[k] = root.getObjectByName(PANEL_OF[k]);
    if (q) given[k] = q;
  }
  if (!Object.values(bones).some(Boolean) || Object.keys(given).length === Object.keys(bones).length) return clip;
  const hipsBone = root.getObjectByName('Quadril');
  const find = (n) => clip.tracks.find((t) => t.name === n);
  const src = { D: find('PernaD.quaternion'), E: find('PernaE.quaternion'), hp: find('Quadril.position'), hq: find('Quadril.quaternion') };
  const used = Object.values(src).filter(Boolean);
  if (!used.length) return clip;
  // instantes: as chaves das trilhas usadas, com no máximo 1/fps entre duas
  const keys = new Set([0, clip.duration]);
  for (const t of [...used, ...Object.values(given)]) for (const v of t.times) if (v >= 0 && v <= clip.duration) keys.add(v);
  const sorted = [...keys].sort((a, b) => a - b), times = [];
  sorted.forEach((t, i) => {
    if (i) { const a = sorted[i - 1], n = Math.ceil((t - a) * fps - 1e-9); for (let j = 1; j < n; j++) times.push(a + (t - a) * j / n); }
    times.push(t);
  });
  const ev = {};
  for (const [k, t] of Object.entries(src)) if (t) ev[k] = t.createInterpolant();
  const evGiven = {};
  for (const [k, t] of Object.entries(given)) evGiven[k] = t.createInterpolant();
  const restD = root.getObjectByName('PernaD')?.quaternion.clone() || new THREE.Quaternion();
  const restE = root.getObjectByName('PernaE')?.quaternion.clone() || new THREE.Quaternion();
  const qD = new THREE.Quaternion(), qE = new THREE.Quaternion(), qH = new THREE.Quaternion(), pH = new THREE.Vector3();
  const values = { F: [], T: [], D: [], E: [] }, previous = { F: 0, T: 0, D: 0, E: 0 };
  const st = SKIRT_SETTINGS;
  for (const t of times) {
    if (ev.D) qD.fromArray(ev.D.evaluate(t)).normalize(); else qD.copy(restD);
    if (ev.E) qE.fromArray(ev.E.evaluate(t)).normalize(); else qE.copy(restE);
    if (ev.hq) qH.fromArray(ev.hq.evaluate(t)).normalize(); else qH.copy(hipsBone.quaternion);
    if (ev.hp) pH.fromArray(ev.hp.evaluate(t)); else pH.copy(hipsBone.position);
    mHip.compose(pH, qH, vOne);
    const rot = skirtRotations(qD, qE, qH);
    for (const k in evGiven) {
      EULER.setFromQuaternion(qTmp.fromArray(evGiven[k].evaluate(t)).normalize());
      rot[k] = [EULER.x / SKIRT_RAD, EULER.y / SKIRT_RAD, EULER.z / SKIRT_RAD];
    }
    for (const k of ['F', 'T', 'D', 'E']) {
      let a = 0;
      if (bones[k]) {
        // encosto no chão: abre (até groundMax) o mínimo para o ponto mais baixo do painel ficar em y ≥ 0
        const pts = info.hull[k], [px, py, pz] = info.pivots[k];
        vPos.set(px * S, py * S, pz * S);
        const lowest = (ang) => {
          mPanel.compose(vPos, panelQuaternion(k, rot[k], ang, qTmp), vOne);
          mAll.multiplyMatrices(mHip, mPanel);
          const e = mAll.elements;
          let y = Infinity;
          for (let i = 0; i < pts.length; i += 3) { const v = e[1] * pts[i] * S + e[5] * pts[i + 1] * S + e[9] * pts[i + 2] * S + e[13]; if (v < y) y = v; }
          return y;
        };
        // encosto no chão: entre os desvios que cabem (abrir até groundMax, fechar até rot.close, sem entrar nas
        // pernas), o mais perto do pedido, com meio peso para a distância ao quadro anterior (não troca de lado à
        // toa); se nada cabe, o menos ruim.
        // O painel anda no máximo groundStepMax graus por quadro.
        const floor = -st.groundTolerance * S, prev = previous[k];
        let target = 0;
        if (lowest(0) < floor || prev !== 0) {
          // o caminho do quadro anterior até b não pode atravessar o chão (senão o painel varre o chão entre duas
          // chaves): se nenhum alvo tem caminho livre, fica no menos ruim ao alcance deste quadro
          const pathOk = (b) => { for (let i = 1; i < 4; i++) if (lowest(prev + (b - prev) * i / 4) < floor - S) return false; return true; };
          let bestCost = Infinity;
          for (let b = -Math.floor(rot.close[k] / st.groundStep) * st.groundStep; b <= st.groundMax[k] + 1e-9; b += st.groundStep) {
            if (lowest(b) < floor) continue;
            const cost = Math.abs(b) + 0.5 * Math.abs(b - prev);
            if (cost < bestCost && pathOk(b)) { bestCost = cost; target = b; }
          }
          if (bestCost === Infinity) {
            let bestY = -Infinity;
            for (let b = Math.max(-rot.close[k], prev - st.groundStepMax); b <= Math.min(st.groundMax[k], prev + st.groundStepMax) + 1e-9; b += st.groundStep) {
              const y = lowest(b);
              if (y > bestY) { bestY = y; target = b; }
            }
          }
        }
        const best = Math.max(prev - st.groundStepMax, Math.min(prev + st.groundStepMax, target));
        previous[k] = best;
        a = best;
      }
      panelQuaternion(k, rot[k], a, qTmp);
      values[k].push(qTmp.x, qTmp.y, qTmp.z, qTmp.w);
    }
  }
  clip.tracks = clip.tracks.filter((t) => !Object.values(given).includes(t));
  for (const k of ['F', 'T', 'D', 'E']) if (bones[k]) clip.tracks.push(new THREE.QuaternionKeyframeTrack(PANEL_OF[k] + '.quaternion', times, values[k]));
  return clip;
}
