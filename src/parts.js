// parts.js — construtores de cada parte do corpo.
//
// Cada construtor recebe o contexto (configuração já resolvida) e devolve uma descrição
// { nome, pos: [x, y, z] em voxels, meshes: [THREE.Mesh...], children: [...] }. A montagem
// (character.js) cria os ossos (THREE.Group) a partir dessas descrições, na mesma ordem de sempre.
// Separar "meshes" de "ossos" permite trocar só uma parte depois (as malhas mudam, os ossos ficam).
//
// Coordenadas em voxels inteiros locais, com a origem de cada parte no pivô.

import * as THREE from 'three';
import { Voxels, materials, color, mix, darken, hash, noise, insidePolygon } from 'guigo-voxel-engine';
import { S, span } from './common.js';
import { measurements } from './options.js';
import { headGeometry, buildFace, cellInHead } from './face.js';
import { bustGeometry } from './bust.js';
import { HAIRSTYLES, HEADWEAR, headAccessories, hairColorFn, hairStreak } from './head.js';
import { BASE, TOPS, BOTTOMS, SHOES, GLOVES, resolve } from './clothing.js';

/** Fábricas de geometria padrão (sem cache). Veja `geometries` em context(). */
export const DIRECT_GEOMETRIES = {
  voxels: (v, bake) => v.geometry({ size: S, origin: 'none', bakeNoise: bake }),
  head: headGeometry,
  bust: bustGeometry,
};

/**
 * Resolve uma configuração (já normalizada) em tudo o que os construtores precisam.
 * @param {object} cfg configuração normalizada
 * @param {{ bake?: number, geometries?: typeof DIRECT_GEOMETRIES }} [options] bake: variação de cor gravada nos
 *   vértices (para exportar GLB); geometries: troca as fábricas de geometria (cache por parte, LOD — characterCache.js)
 */
export function context(cfg, { bake = 0, geometries = DIRECT_GEOMETRIES } = {}) {
  const m = measurements(cfg);
  const R = { ...(TOPS[cfg.top] || TOPS.tunic), ...(BOTTOMS[cfg.bottom] || BOTTOMS.pants),
              ...(SHOES[cfg.shoes] || SHOES.boots), ...(GLOVES[cfg.gloves] || GLOVES.none) };
  const skin = color(cfg.skin), hc = hairColorFn(cfg.hairColor, cfg.hairColor2), acc = new Set(cfg.accessories || []);
  const rr = (n) => resolve(R[n], cfg);
  const mats = materials(S, bake ? 0 : 0.04);
  const meshOf = (v) => {
    const g = geometries.voxels(v, bake);
    const me = new THREE.Mesh(g, mats); me.castShadow = true; me.receiveShadow = true; return me;
  };
  const [tx0, tx1] = span(m.tw), [tz0, tz1] = span(m.td), tL = m.torso;
  return { cfg, bake, m, R, skin, hc, acc, rr, mats, meshOf, geometries, tx0, tx1, tz0, tz1, tL, GAP: 1 };
}

// ---------------- tronco (com ombros, roupa, aljava e busto) ----------------
export function torsoMeshes(ctx) {
  const { cfg, m, R, skin, acc, rr, mats, meshOf, tx0, tx1, tz0, tz1, tL, GAP } = ctx;
  const T = new Voxels();
  T.box(tx0, 0, tz0, tx1, tL, tz1, skin);
  T.box(-2, tL, -1, 2, tL + 2, 1, darken(skin, 0.94));
  const chestY0 = Math.max(3, tL - 10) + 1, chestY1 = tL - 3;
  // ombros: presos ao tronco, cobrem o topo dos braços
  const [oz0, oz1] = span(m.bd);
  const shoulderL = tx1 + GAP + m.bw, shoulderR = tx0 - GAP - m.bw;
  const isShoulder = (x) => x < tx0 || x >= tx1;
  T.box(tx1, tL - 3, oz0, tx1 + GAP, tL - 2, oz1, skin); T.box(tx0 - GAP, tL - 3, oz0, tx0, tL - 2, oz1, skin);
  T.box(tx1, tL - 2, oz0, shoulderL, tL - 1, oz1, skin); T.box(shoulderR, tL - 2, oz0, tx0, tL - 1, oz1, skin);
  T.box(tx1, tL - 1, oz0, shoulderL - 1, tL, oz1, skin); T.box(shoulderR + 1, tL - 1, oz0, tx0, tL, oz1, skin);
  const front = (z) => z >= tz1 - 1, back = (z) => z === tz0;
  const shirt = rr('shirt');
  T.paint((x, y, z, c) => {
    if (y >= tL) return R.scarf && y === tL ? rr('scarf') : (R.highCollar ? rr('highCollar') : null);
    let k = shirt;
    if (k !== skin || R.shirt !== 'skin') k = mix(darken(shirt, 0.85), shirt, y / tL + 0.2);
    if (R.breastplate) { k = Math.abs(x + 0.5) < 1.5 && front(z) ? mix(shirt, 'FFFFFF', 0.25) : (y % 4 === 0 ? darken(shirt, 0.85) : shirt); }
    if (R.vest && (front(z) || back(z)) && y >= 3 && (x < tx0 + 3 || x >= tx1 - 3)) k = rr('vest');
    if (R.vest && front(z) && y >= 3 && Math.abs(x + 0.5) < 2.5 && y % 2 === 0) k = BASE.white;
    if (R.corset && front(z) && y >= 3 && y < tL - 3 && Math.abs(x + 0.5) < 3.5) k = (Math.abs(x + 0.5) < 0.6 && y % 2) ? BASE.white : rr('corset');
    if (R.tabard && (front(z) || back(z)) && Math.abs(x + 0.5) < 2.6 && y < tL - 1) {
      k = rr('tabard');
      const cy = Math.round(tL * 0.55);
      if (R.emblem && front(z) && ((Math.abs(x + 0.5) < 0.6 && Math.abs(y - cy) <= 2) || (y === cy + 1 && Math.abs(x + 0.5) < 1.6))) k = rr('emblem');
    }
    if (R.straps && (front(z) || back(z)) && y >= 3 && (Math.abs((x - tx0) - (y - 3) * (m.tw / tL)) < 1 || Math.abs((tx1 - 1 - x) - (y - 3) * (m.tw / tL)) < 1)) k = rr('straps');
    if (R.buttons && front(z) && Math.abs(x + 0.5) < 0.6 && y >= 3 && y % 2 === 1) k = rr('buttons');
    if (R.stripes && (x === tx0 + 2 || x === tx1 - 3) && front(z)) k = rr('stripes');
    if (R.mantle && y >= tL - 4) k = mix(rr('mantle'), darken(rr('mantle'), 0.8), (tL - y) / 5);
    if (R.chestWrap && cfg.breasts && y >= chestY0 - 1 && y < chestY1) k = rr('chestWrap');
    if (R.blouse && front(z) && y >= 6 && Math.abs(x + 0.5) < 2.5 + (y - 6) * 0.25) k = Math.abs(x + 0.5) > 1.5 + (y - 6) * 0.25 ? darken(rr('blouse'), 0.8) : rr('blouse');
    if (R.blouse && front(z) && y >= 6 && Math.abs(x + 0.5) < 0.6 && y % 2 === 0) k = darken(rr('blouse'), 0.7);
    if (R.sash && y >= 1 && y < 6) {
      k = y === 1 || y === 5 ? darken(rr('sash'), 0.8) : rr('sash');
      if (R.cross && front(z) && ((Math.abs(x + 0.5) < 0.6 && y >= 2 && y <= 5) || (y === 4 && Math.abs(x + 0.5) < 1.6))) k = rr('cross');
    }
    if (R.seams && (front(z) || back(z)) && y === tL - 2 && (x === tx0 + 1 || x === tx1 - 2)) k = rr('seams');
    if (R.collar && y === tL - 1 && Math.abs(x + 0.5) < 3 && front(z)) k = rr('collar');
    if (R.neckline && front(z) && y >= tL - 3 && Math.abs(x + 0.5) < 3 - (tL - 1 - y)) k = skin;
    if (y < 3 && y >= 1) { k = rr('belt') || k; if (R.buckle && front(z) && Math.abs(x + 0.5) < (R.bigBuckle ? 2 : 1)) k = rr('buckle'); }
    return k;
  });
  T.paint((x, y, z) => {
    if (!isShoulder(x) || y >= tL) return null;
    if (R.mantle) return mix(rr('mantle'), darken(rr('mantle'), 0.8), (tL - y) / 5);
    if (R.breastplate) return y === tL - 1 ? mix(shirt, 'FFFFFF', 0.25) : shirt;
    return R.sleeves !== 'none' ? rr('sleeve') : skin;
  });
  if (R.scarf) { T.box(-3, tL - 1, -2, 3, tL + 1, 2, rr('scarf')); T.box(tx0 + 1, tL - 6, tz1, tx0 + 3, tL - 1, tz1 + 1, darken(rr('scarf'), 0.85)); }
  if (R.highCollar) T.box(-3, tL, -2, 3, tL + 2, 2, (x, y, z) => (Math.abs(x + 0.5) < 2 && Math.abs(z + 0.5) < 1.5 ? null
    : R.seams && y === tL + 1 && (x + z) % 2 === 0 ? rr('seams') : rr('highCollar')));
  if (R.neckBow) {   // laço na gola, com sino; fica à frente do busto
    const lc = rr('neckBow'), zl = tz1 + 1;
    for (const [x0, x1, y0, y1] of [[-4, -1, tL - 3, tL], [1, 4, tL - 3, tL], [-1, 1, tL - 3, tL - 1], [-2, -1, tL - 6, tL - 3], [1, 2, tL - 6, tL - 3]])
      T.box(x0, y0, zl, x1, y1, zl + 2, (x, y) => (x0 === -1 ? darken(lc, 0.7) : y === y0 ? darken(lc, 0.8) : lc));
    T.box(-1, tL - 5, zl + 1, 1, tL - 3, zl + 3, (x, y) => (y === tL - 5 ? darken(rr('bell'), 0.75) : rr('bell')));
  }
  if (R.mantle) T.box(shoulderR - 1, tL - 4, tz0 - 1, shoulderL + 1, tL, tz1 + 1, (x, y, z) => (T.has(x, y, z) ? null : darken(rr('mantle'), y === tL - 4 ? 0.8 : 1)));
  if (acc.has('quiver')) {
    const q = rr('C');
    for (let i = 0; i < tL + 4; i++) { const x = Math.round(-3 + i * 0.35), y = 1 + i; T.box(x - 1, y, tz0 - 3, x + 2, y + 1, tz0 - 1, i > tL ? null : (i % 5 === 0 ? darken(q, 0.7) : q)); }
    for (const [dx, cc] of [[-1, 'E8E2D0'], [1, 'C0392B'], [0, 'E8E2D0']]) T.box(Math.round(-3 + (tL) * 0.35) + dx, tL + 1, tz0 - 3, Math.round(-3 + tL * 0.35) + dx + 1, tL + 5, tz0 - 2, cc);
  }
  const meshes = [meshOf(T)];
  if (cfg.breasts) {
    const frontColor = (x, y) => { const e = T.get(x, y, tz1 - 1); return e ? e.color : shirt; };
    const mb = new THREE.Mesh(ctx.geometries.bust(tx0, tx1, tz1, tL, cfg.bust, frontColor), mats);
    mb.castShadow = true; mb.receiveShadow = true; meshes.push(mb);
  }
  return meshes;
}

// ---------------- capa (osso próprio, presa ao topo das costas) ----------------
export function capePart(ctx) {
  const { cfg, m, meshOf, tx0, tx1, tz0, tL } = ctx;
  if (!ctx.acc.has('cape')) return null;
  const V = new Voxels(), len = Math.round((tL + m.leg) * 0.75), cc = color(cfg.topColor2);
  V.box(tx0 + 1, -len, -1, tx1 - 1, 1, 0, (x, y) => (y === -len ? color(BASE.O) : darken(cc, (x % 3 === 0 ? 0.85 : 1) * (0.8 + 0.2 * (y + len) / len))));
  V.box(tx0 + 2, -1, -2, tx1 - 2, 2, 0, darken(cc, 0.8));
  return { name: 'Capa', pos: [0, tL - 1, tz0], meshes: [meshOf(V)] };
}

// ---------------- perna (s = -1 direita, +1 esquerda), com sapato e metade da saia ----------------
export function legPart(ctx, s) {
  const { cfg, m, R, skin, rr, meshOf, tx0, tx1, tz0, tz1 } = ctx;
  const name = s < 0 ? 'PernaD' : 'PernaE';
  const px = s < 0 ? -1 - Math.floor(m.pw / 2) : 1 + Math.floor(m.pw / 2);
  const [lx0, lx1] = [(s < 0 ? -(m.pw + 1) : 1) - px, (s < 0 ? -1 : m.pw + 1) - px];
  const [lz0, lz1] = span(m.pd), H = m.leg;
  const V = new Voxels();
  V.box(lx0, -H, lz0, lx1, 0, lz1, skin);
  const pants = rr('pants'), bt = R.boots, cb = bt ? resolve(bt[0], cfg) : null, hb = bt ? bt[1] : 0, style = bt ? bt[2] : null;
  V.paint((x, y, z) => {
    const yy = y + H;
    if (yy < hb) {
      if (style === 'fur') return darken(cb, 0.78 + 0.32 * hash(x, y, z, 8));
      if (style === 'metal' && yy % 3 === 2) return mix(cb, 'FFFFFF', 0.3);
      return yy === 0 ? darken(cb, 0.55) : mix(darken(cb, 0.8), cb, yy / Math.max(1, hb));
    }
    if (R.barefoot && yy < 2) return yy === 0 ? darken(skin, 0.88) : skin;
    if (R.pantsLength && yy < H * (1 - R.pantsLength)) return skin;
    if (R.stockingLength) {
      const top = Math.round(H * R.stockingLength), shin = Math.round(H * (R.shinLength || 0));
      if (yy >= top) return skin;
      if (R.legSeam && (yy === top - 1 || yy === shin) && (x + z) % 2 === 0) return rr('legSeam');
      if (R.shin && yy < shin) return mix(darken(rr('shin'), 0.9), rr('shin'), yy / Math.max(1, shin));
    }
    return pants ? mix(darken(pants, 0.85), pants, yy / H) : null;
  });
  if (hb) {
    V.box(lx0, -H, lz1, lx1, -H + 2, lz1 + 1, (x, y) => (y === -H ? darken(cb, 0.55) : cb));
    if (hb > 5) V.box(lx0 - (s < 0 ? 1 : 0), -H + hb - 2, lz0 - 1, lx1 + (s > 0 ? 1 : 0), -H + hb, lz1 + 1,
      (x, y, z) => (style === 'fur' ? mix(cb, 'FFFFFF', 0.25 * hash(x, y, z, 2) + 0.1) : mix(cb, 'FFFFFF', style === 'metal' ? 0.3 : 0.12)));
  } else if (R.barefoot) V.box(lx0, -H, lz1, lx1, -H + 1, lz1 + 1, skin);
  if (R.heels) { const xc = Math.floor((lx0 + lx1) / 2); V.box(xc, -H, lz0 - 1, xc + 1, -H + 2, lz0, darken(cb, 0.7)); }
  if (R.skirt) {
    const len = Math.round((H + 3) * R.skirt[1]), sc = resolve(R.skirt[0], cfg), hem = R.skirt[2] ? resolve(R.skirt[2], cfg) : null;
    const center = -px;
    const xa = s < 0 ? Math.min(lx0 - 1, tx0 - px - 1) : center, xb = s < 0 ? center : Math.max(lx1 + 1, tx1 - px + 1);
    const av = R.apron ? resolve(R.apron, cfg) : null;
    for (let y = 1 - len; y < 1; y++) {
      // abre conforme desce (a rodada abre mais e mais cedo, e a barra vira babado)
      const ab = R.fullSkirt ? Math.min(3, Math.round(Math.sqrt((1 - y) / len) * 3.5)) + (y <= 2 - len ? 1 : 0)   // sino de anágua
        : Math.min(2, Math.floor((1 - y) / Math.max(4, len / 2)));
      const zf = tz1 + ab;   // última fileira da frente
      V.box(xa - (s < 0 ? ab : 0), y, tz0 - 1 - ab, xb + (s > 0 ? ab : 0), y + 1, tz1 + 1 + ab, (x, yy, z) => {
        if (av && z === zf && Math.abs(x + px + 0.5) < 4.5 && yy > 3 - len) return yy === 4 - len ? darken(av, 0.75) : av;
        if (hem && (yy === 1 - len || (R.fullSkirt && yy === 2 - len && (x + z) % 2 === 0))) return hem;
        return (x + z) % 3 === 0 ? darken(sc, 0.82) : sc;
      });
    }
  }
  return { name, pos: [px, 0, 0], meshes: [meshOf(V)] };
}

// ---------------- braço (s = -1 direito, +1 esquerdo) com antebraço, luvas e punhos ----------------
export function armPart(ctx, s) {
  const { m, R, skin, rr, meshOf, tx0, tx1, tL, GAP } = ctx;
  const us = Math.round(m.arm * 0.42), fl = m.arm - 2 - us;
  const side = s < 0 ? 'D' : 'E';
  const ax0c = s < 0 ? tx0 - GAP - m.bw : tx1 + GAP, ax1c = ax0c + m.bw;
  const px = s < 0 ? ax1c - Math.ceil(m.bw / 2) : ax0c + Math.floor(m.bw / 2);
  const [ax0, ax1] = [ax0c - px, ax1c - px], [az0, az1] = span(m.bd);
  const sleeve = rr('sleeve');
  const U = new Voxels();
  U.box(ax0, -us, az0, ax1, 0, az1, R.sleeves !== 'none' ? sleeve : skin);
  if (R.puffed) U.box(ax0 - 1, -3, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => (U.has(x, y, z) ? sleeve : mix(sleeve, 'FFFFFF', 0.1)));
  if (R.stripes) U.paint((x, y) => (y % 3 === 0 ? rr('stripes') : null));
  if (R.mantle) U.box(ax0 - 1, -2, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => darken(rr('mantle'), y === -2 ? 0.8 : 1));
  if (R.pauldrons) {
    const [oc, size, fur] = R.pauldrons, c = resolve(oc, ctx.cfg);
    U.box(ax0 - 1, -1 - size, az0 - 1, ax1 + 1, 3, az1 + 1, (x, y, z) => (fur ? darken(c, 0.85 + 0.25 * hash(x, y, z, 4)) : (y === 2 ? mix(c, 'FFFFFF', 0.35) : y === -1 - size ? darken(c, 0.7) : c)));
    if (size > 1 && !fur) U.box(s < 0 ? ax0 - 2 : ax1 + 1, -size, az0, s < 0 ? ax0 - 1 : ax1 + 2, 3, az1, c);
  }
  const F = new Voxels();
  F.box(ax0, -fl, az0, ax1, 0, az1, (x, y) => {
    if (y < -fl + 3) return R.gloves ? rr('gloves') : (y === -fl ? darken(skin, 0.92) : skin);
    if (R.longGlove) return y < -fl + 7 ? rr('gloves') : (R.sleeves === 'long' ? sleeve : darken(rr('gloves'), 0.9));
    return R.sleeves === 'long' ? sleeve : skin;
  });
  if (R.cuff) F.box(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + (R.bigCuff ? 7 : 5), az1 + 1,
    (x, y, z) => (R.seams && y === -fl + 5 && (x + z) % 2 === 0 ? rr('seams') : R.bigCuff && y === -fl + 3 ? darken(rr('cuff'), 0.8) : rr('cuff')));
  if (R.seams && R.puffed) U.paint((x, y, z) => (y === 1 && (x + z) % 2 === 0 ? rr('seams') : null));
  if (R.gloveCuff) F.box(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + (R.bigGlove ? 6 : 4), az1 + 1,
    (x, y) => (R.bigGlove ? (y === -fl + 5 ? mix(rr('gloves'), 'FFFFFF', 0.3) : rr('gloves')) : darken(rr('gloves'), 0.85)));
  if (R.wideSleeve) F.box(ax0 - 1, -fl + 5, az0 - 1, ax1 + 1, -fl + 8, az1 + 1, sleeve);
  if (R.bracer) F.box(ax0 - (s < 0 ? 1 : 0), -fl + 3, az0 - 1, ax1 + (s > 0 ? 1 : 0), -fl + 8, az1 + 1,
    (x, y) => (y === -fl + 4 || y === -fl + 6 ? darken(rr('bracer'), 0.75) : rr('bracer')));
  return {
    name: 'Braco' + side, pos: [px, tL - 2, 0], meshes: [meshOf(U)],
    // hand: ponto da mão no antebraço (voxels locais), para prender armas
    children: [{ name: 'Antebraco' + side, pos: [0, -us, 0], meshes: [meshOf(F)], hand: [0, -fl + 1, 0] }],
  };
}

// ---------------- cabeça: rosto (malha 'Rosto') + cabelo, acessórios e chapéu ----------------
export function faceMesh(ctx) {
  const mc = new THREE.Mesh(ctx.geometries.head(buildFace(ctx.cfg), ctx.skin, ctx.bake), ctx.mats);
  mc.name = 'Rosto';
  mc.castShadow = true; mc.receiveShadow = true;
  return mc;
}
export function hairMesh(ctx) {
  const { cfg, hc } = ctx;
  const H = new Voxels();
  (HAIRSTYLES[cfg.hair] || HAIRSTYLES.short)(H, hc, cfg);
  hairStreak(H, cfg);
  headAccessories(H, cfg, hc);
  (HEADWEAR[cfg.headwear] || HEADWEAR.none)(H, color(cfg.headwearColor1), color(cfg.headwearColor2));
  for (const k of [...H.cells.keys()]) { const e = H.cells.get(k); if (cellInHead(e.x, e.y, e.z)) H.cells.delete(k); }
  return H.cells.size ? ctx.meshOf(H) : null;
}
export function headPart(ctx) {
  const hairCol = hairMesh(ctx);
  return { name: 'Cabeca', pos: [0, ctx.tL + 2, 0], meshes: hairCol ? [faceMesh(ctx), hairCol] : [faceMesh(ctx)] };
}

// ---------------- asas (fada ou morcego) ----------------
export function wingParts(ctx) {
  const { cfg, acc, meshOf, tz0, tL } = ctx;
  const out = [];
  const ca = color(cfg.accessoryColor);
  for (const kind of ['fairyWings', 'batWings']) if (acc.has(kind)) for (const s of [-1, 1]) {
    const V = new Voxels();
    if (kind === 'fairyWings') {
      const cl = mix(ca, 'FFFFFF', 0.45);
      const upper = [[0, 0], [5, 5], [12, 11], [16, 10], [15, 4], [9, 0]], lower = [[0, -1], [7, -2], [11, -6], [9, -11], [4, -9]];
      for (let x = 0; x < 17; x++) for (let y = -12; y < 12; y++) {
        const cx = x + 0.5, cy = y + 0.5, a = insidePolygon(cx, cy, upper), b = insidePolygon(cx, cy, lower);
        if (!a && !b) continue;
        const edge = !insidePolygon(cx + 1, cy, a ? upper : lower) || !insidePolygon(cx - 1, cy, a ? upper : lower) || !insidePolygon(cx, cy + 1, a ? upper : lower) || !insidePolygon(cx, cy - 1, a ? upper : lower);
        const vein = Math.abs(cy - cx * (a ? 0.7 : -0.6)) < 0.6;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, edge || vein ? ca : cl, true);
      }
    } else {
      const membrane = [[0, 0], [10, 8], [18, 5], [17, -1], [14, -3], [12, -8], [8, -5], [5, -9], [2, -4]];
      for (let x = 0; x < 19; x++) for (let y = -10; y < 10; y++) {
        const cx = x + 0.5, cy = y + 0.5;
        if (!insidePolygon(cx, cy, membrane)) continue;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, mix(ca, 'FFFFFF', 0.08 * hash(x, y)));
      }
      const bone = mix(ca, 'FFFFFF', 0.3);
      for (const [a, b] of [[[0, 0], [10, 8]], [[10, 8], [18, 5]], [[10, 8], [14, -3]], [[10, 8], [8, -5]], [[10, 8], [2, -4]]])
        V.line(s * a[0] - (s < 0 ? 1 : 0), a[1], -1, s * b[0] - (s < 0 ? 1 : 0), b[1], -1, 0.6, 0.4, bone);
      V.box(s * 10 - (s < 0 ? 1 : 0), 8, -1, s * 10 - (s < 0 ? 1 : 0) + 1, 10, 0, bone);
    }
    out.push({ name: s < 0 ? 'AsaD' : 'AsaE', pos: [s * 1, tL - 4, tz0], meshes: [meshOf(V)] });
  }
  return out;
}

// ---------------- rabo ----------------
export function tailPart(ctx) {
  const { cfg, m, skin, hc, acc, meshOf, tz0 } = ctx;
  const tailKind = ['catTail', 'foxTail', 'dragonTail', 'demonTail'].find(t => acc.has(t));
  if (!tailKind) return null;
  const ca = color(cfg.accessoryColor);
  const V = new Voxels();
  if (tailKind === 'catTail')
    V.curve([[0, 0, -1], [0, -2, -4], [0, 0, -8], [0, 5, -10], [1, 9, -10], [2, 12, -8]], 1.3, 1.1, (x, y, z, t) => hc(x, y, z, 2, t > 0.85));
  else if (tailKind === 'foxTail') {
    const pts = [[0, -1, -3, 2.2], [0, 0, -6, 3.2], [0, 3, -9, 4], [0, 7, -11, 4], [0, 11, -11, 3.2], [0, 14, -10, 2]];
    for (const [x, y, z, r] of pts) V.ellipsoid(x, y, z, r, r, r, (xx, yy, zz) => (yy > 11 ? color('F4F0E8') : hc(xx, yy, zz, 5)), false, (a, b, c) => (noise(a, b, c, 2, 3) - 0.5) * 0.3);
  } else if (tailKind === 'demonTail') {
    // longo e grosso, desce até o chão e se enrola atrás dos pés; manchas claras irregulares
    const g = -m.leg - 3 + 2.2, spot = mix(ca, 'FFFFFF', 0.24);
    V.curve([[0, 0, -1], [0, -3, -3.5], [0, -8, -6], [0, -14, -8], [0, g + 3, -10], [4, g + 0.5, -14], [9, g, -19], [8, g, -25], [2, g, -28], [-4, g + 0.5, -26], [-6, g + 1.5, -21]],
      2.9, 0.7, (x, y, z) => (noise(x, y, z, 3.2, 6) > 0.6 ? spot : darken(ca, 0.92 + 0.12 * hash(x, y, z, 6))));
  } else {
    const base = acc.has('batWings') || acc.has('horns') ? ca : skin;
    V.curve([[0, 0, -1], [0, -4, -5], [0, -10, -10], [0, -m.leg + 3, -15], [0, -m.leg + 1, -22]], 3, 0.8, (x, y, z, t) => (y > -m.leg && (z + y) % 4 === 0 ? darken(base, 0.75) : base));
    for (let i = 0; i < 6; i++) { const t = i / 6, z = -3 - t * 17, y = -2 - t * (m.leg - 2); V.box(0, Math.round(y + 2.5 - t * 1.5), Math.round(z), 1, Math.round(y + 4 - t * 2), Math.round(z) + 1, darken(base, 0.6)); }
  }
  return { name: 'Rabo', pos: [0, 3, tz0], meshes: [meshOf(V)] };
}
