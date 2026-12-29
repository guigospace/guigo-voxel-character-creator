// parts.js — construtores de cada parte do corpo.
//
// Cada construtor recebe o contexto (configuração já resolvida) e devolve uma descrição
// { nome, pos: [x, y, z] em voxels, meshes: [THREE.Mesh...], children: [...] }. A montagem
// (character.js) cria os ossos (THREE.Group) a partir dessas descrições, na mesma ordem de sempre.
// Separar "meshes" de "ossos" permite trocar só uma parte depois (as malhas mudam, os ossos ficam).
//
// Coordenadas em voxels inteiros locais, com a origem de cada parte no pivô.
//
// As peças (cabelo, olhos, chapéus, roupas, chifres, asas…) vêm do registro (parts/registry.js): cada
// construtor pede ao registro a definição escolhida na configuração e chama o desenho dela com um
// contexto tipado. SLOT_BUILDERS diz qual construtor refaz cada encaixe (para a troca de equipamento).

import * as THREE from 'three';
import { Voxels, materials, color, mix, darken, hash } from 'guigo-voxel-engine';
import { S, span } from './common.js';
import { measurements } from './options.js';
import { headGeometry, buildFace, cellInHead, inHead, HZ, animalHeadDef, animalColors, animalDepth, furConfig } from './face.js';
import { bustGeometry } from './bust.js';
import { hairColorFn, hairStreak, HEAD_SPACE, trim, touchesHead } from './head.js';
import { GLASSES_DEFAULT_COLOR, EARRINGS_DEFAULT_COLOR } from './facewear.js';
import { BASE, resolve } from './clothing.js';
import { partOrFallback } from './parts/store.js';
import { chosenAccessories } from './parts/registry.js';
import { skirtParts } from './skirt.js';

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
  cfg = furConfig(cfg);   // cabeça de animal: o corpo todo na cor da pelagem
  const m = measurements(cfg);
  // roupas: definições registradas (a padrão do encaixe se a escolhida não existir); R = receitas somadas
  const clothing = { top: partOrFallback('top', cfg.top), bottom: partOrFallback('bottom', cfg.bottom),
                     shoes: partOrFallback('shoes', cfg.shoes), gloves: partOrFallback('gloves', cfg.gloves) };
  const R = { ...clothing.top.style, ...clothing.bottom.style, ...clothing.shoes.style, ...clothing.gloves.style };
  const skin = color(cfg.skin), hc = hairColorFn(cfg.hairColor, cfg.hairColor2), acc = new Set(cfg.accessories || []);
  const rr = (n) => resolve(R[n], cfg);
  const mats = materials(S, bake ? 0 : 0.04);
  const meshOf = (v) => {
    const g = geometries.voxels(v, bake);
    const me = new THREE.Mesh(g, mats); me.castShadow = true; me.receiveShadow = true; return me;
  };
  const [tx0, tx1] = span(m.tw), [tz0, tz1] = span(m.td), tL = m.torso;
  return { cfg, bake, m, R, clothing, skin, hc, acc, rr, mats, meshOf, geometries, tx0, tx1, tz0, tz1, tL, GAP: 1 };
}

// color1 / color2 são lidas na hora (getters): o motor guarda a última cor convertida, e uma cor ausente
// (null) herda essa última; converter cores a mais antes do desenho mudaria peças que dependem disso.
function lazyColors(o, cfg, key1, key2) {
  Object.defineProperty(o, 'color1', { enumerable: true, get: () => color(cfg[key1]) });
  Object.defineProperty(o, 'color2', { enumerable: true, get: () => color(cfg[key2] || cfg[key1]) });
  return o;
}
/**
 * Contexto de desenho das peças do corpo (BodyDrawContext, ver parts/registry.js).
 * @param {ReturnType<typeof context>} ctx
 * @param {Voxels} voxels
 * @param {{ side?: -1 | 1, region?: 'torso' | 'arm' | 'forearm' | 'leg' | 'skirt', colorKeys?: [string, string] }} [extra]
 *   colorKeys: campos da configuração de color1 / color2 (padrão accessoryColor / accessoryColor2)
 * @returns {import('./parts/registry.js').BodyDrawContext}
 */
export function bodyDrawContext(ctx, voxels, { side, region, colorKeys = ['accessoryColor', 'accessoryColor2'] } = {}) {
  const { cfg, m, skin, hc, acc, rr, tx0, tx1, tz0, tz1, tL } = ctx;
  const o = { voxels, cfg, m, skin, hairColor: hc, accessories: acc, torso: { tx0, tx1, tz0, tz1, tL }, recipeColor: rr };
  if (side) o.side = side;
  if (region) o.region = region;
  return /** @type {any} */ (lazyColors(o, cfg, colorKeys[0], colorKeys[1]));
}
const CLOTHING_COLORS = { top: ['topColor1', 'topColor2'], bottom: ['bottomColor1', 'bottomColor2'], shoes: ['shoeColor', 'shoeColor'], gloves: ['gloveColor', 'gloveColor'] };
/** Desenha os `draw` das roupas (top, bottom, shoes, gloves) numa região, depois das receitas. */
function clothingDraws(ctx, voxels, region, side) {
  for (const slot of ['top', 'bottom', 'shoes', 'gloves']) {
    const d = ctx.clothing[slot];
    if (d.draw) d.draw(bodyDrawContext(ctx, voxels, { region, side, colorKeys: CLOTHING_COLORS[slot] }));
  }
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
  // acessórios do corpo (aljava…) e o desenho extra das roupas, no modelo do tronco
  for (const d of chosenAccessories(cfg, 'bodyAccessory')) d.draw(bodyDrawContext(ctx, T));
  clothingDraws(ctx, T, 'torso');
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
  const { meshOf, tz0, tL } = ctx;
  const def = chosenAccessories(ctx.cfg, 'cape')[0];
  if (!def) return null;
  const V = new Voxels();
  def.draw(bodyDrawContext(ctx, V));
  return { name: 'Capa', pos: [0, tL - 1, tz0], meshes: [meshOf(V)] };
}

// ---------------- perna (s = -1 direita, +1 esquerda): coxa (PernaD/E) e canela com o sapato (CanelaD/E) ----------------
export function legPart(ctx, s) {
  const { cfg, m, R, skin, rr, meshOf } = ctx;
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
  // (a saia não fica nas pernas: é uma peça só presa ao Quadril, veja skirtPart / skirt.js)
  clothingDraws(ctx, V, 'leg', s);
  // joelho: a canela é um osso filho da coxa, com a dobradiça na frente (dobrada para trás, o joelho fecha sem vão)
  // (no meio da perna, ou logo acima do cano da bota)
  const knee = Math.max(Math.ceil(H / 2), Math.min(hb + 1, Math.floor(H * 0.6))) - H, C = new Voxels();
  for (const [k, e] of [...V.cells]) if (e.y < knee) { V.cells.delete(k); C.set(e.x, e.y - knee, e.z - lz1, e.color, e.glow); }
  return { name, pos: [px, 0, 0], meshes: [meshOf(V)], children: [{ name: s < 0 ? 'CanelaD' : 'CanelaE', pos: [0, knee, lz1], meshes: [meshOf(C)] }] };
}

// ---------------- saia: uma peça em sino, osso Saia preso ao Quadril (skirt.js) ----------------
/**
 * Parte da saia (osso Saia, origem no Quadril) e as informações dela; null sem saia.
 * @param {ReturnType<typeof context>} ctx
 * @returns {{ part: { name: string, pos: number[], meshes: THREE.Mesh[] }, info: import('./skirt.js').SkirtInfo } | null}
 */
export function skirtPart(ctx) {
  return skirtParts(ctx, (c, V, region, side) => clothingDraws(c, V, region, side));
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
  clothingDraws(ctx, U, 'arm', s);
  clothingDraws(ctx, F, 'forearm', s);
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
/**
 * Contexto de desenho no modelo do cabelo (HeadDrawContext, ver parts/registry.js).
 * @param {ReturnType<typeof context>} ctx
 * @param {Voxels} H
 * @param {{ side?: -1 | 1, colorKeys?: [string, string] }} [extra]
 *   colorKeys: campos da configuração de color1 / color2 (padrão accessoryColor / accessoryColor2)
 * @returns {import('./parts/registry.js').HeadDrawContext}
 */
export function headDrawContext(ctx, H, { side, colorKeys = ['accessoryColor', 'accessoryColor2'] } = {}) {
  const o = { voxels: H, cfg: ctx.cfg, skin: ctx.skin, hairColor: ctx.hc, head: HEAD_SPACE, trim: (yMin, keep) => trim(H, yMin, keep) };
  if (side) o.side = side;
  return /** @type {any} */ (lazyColors(o, ctx.cfg, colorKeys[0], colorKeys[1]));
}
/**
 * Focinho: leva para a frente dele as células novas de uma peça que ficariam enterradas (z >= HZ), fechando os degraus.
 * @param {Voxels} H
 * @param {Map<string, any>} before células de antes da peça
 * @param {(x: number, y: number) => number} depth relevo do focinho
 * @param {number} [yMin] abaixo disso a peça fica atrás do focinho (aro de baixo dos óculos)
 */
function overMuzzle(H, before, depth, yMin = 0) {
  const cols = new Map();
  for (const [k, e] of H.cells) if (e.z >= HZ && e.y >= yMin && e.y < 16 && e.x >= -8 && e.x < 8 && before.get(k) !== e) { const c = e.x + ',' + e.y; if (!cols.has(c)) cols.set(c, []); cols.get(c).push([k, e]); }
  const moves = [];
  for (const cells of cols.values()) {
    const { x, y } = cells[0][1], d = depth(x, y);
    const near = Math.max(d, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (cols.has((x + a) + ',' + (y + b)) ? depth(x + a, y + b) : 0)));
    if (near) moves.push({ cells, d, near });
  }
  for (const { cells } of moves) for (const [k] of cells) H.cells.delete(k);
  for (const { cells, d, near } of moves) {
    cells.sort((a, b) => a[1].z - b[1].z);
    const { x, y, z, color: c } = cells[0][1];
    for (let q = z + d; q < z + near; q++) H.set(x, y, q, c);
    for (const [, e] of cells) H.set(e.x, e.y, e.z + d, e.color);
  }
}
/**
 * Assenta na cabeça a base de uma peça do topo (orelhas, chifres, galhada): sem cabelo, o canto chanfrado da cabeça
 * deixaria um vão embaixo dela. Desce cada coluna da base até a cabeça; sobre o cabelo, nada muda.
 */
function seatOnHead(H, before) {
  for (const [k, e] of [...H.cells]) {
    if (before.get(k) === e || e.y < 13 || e.y > 17) continue;
    let n = 0;
    while (n < 5 && !cellInHead(e.x, e.y - 1 - n, e.z) && !H.has(e.x, e.y - 1 - n, e.z)) n++;
    if (n < 5 && cellInHead(e.x, e.y - 1 - n, e.z)) for (let i = 1; i <= n; i++) H.set(e.x, e.y - i, e.z, e.color);
  }
}
// Grade em volta da cabeça para settleLoose (voxels): x -24..23, y -44..43, z -28..19
const LG = { x: 24, y: 44, z: 28, nx: 48, ny: 88, nz: 48 };
const looseIndex = (x, y, z) => (x < 1 - LG.x || x > 22 || y < 1 - LG.y || y > 42 || z < 1 - LG.z || z > 18 ? -1 : ((x + LG.x) * LG.ny + y + LG.y) * LG.nz + z + LG.z);
const NEAR26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) NEAR26.push((a * LG.ny + b) * LG.nz + c);
/** @type {Uint8Array | null} */ let headGrid = null;
/**
 * Encosta na cabeça o que ficou solto no ar: o chapéu corta o cabelo, e a mecha que se prendia no alto (rabo de cavalo,
 * tranças) perde o apoio. Cada pedaço solto anda, inteiro, o mínimo até tocar o cabelo, a cabeça ou o chapéu junto dela;
 * lasca que sobra do corte some. A aba larga não segura cabelo. Acessórios soltos de propósito (auréola) não entram.
 * @param {Voxels} H
 * @param {Set<any>} hair células do cabelo
 * @param {Set<any>} hat células do chapéu
 */
function settleLoose(H, hair, hat) {
  if (!headGrid) { headGrid = new Uint8Array(LG.nx * LG.ny * LG.nz); for (let x = -9; x < 9; x++) for (let y = -1; y < 18; y++) for (let z = -9; z < 9; z++) if (cellInHead(x, y, z)) headGrid[looseIndex(x, y, z)] = 9; }
  const grid = headGrid.slice();   // 1 célula, 2 aba do chapéu, 3 presa à cabeça, 9 a cabeça
  const at = new Map();
  for (const [k, e] of H.cells) {
    const i = looseIndex(e.x, e.y, e.z); if (i < 0) continue;
    grid[i] = hat.has(e) && Math.max(Math.abs(e.x + 0.5) - 8, Math.abs(e.z + 0.5) - HZ) > 4 ? 2 : 1; at.set(i, [k, e]);
  }
  const flood = (start, from, to) => {
    const stack = [], out = [];
    for (const i of start) if (from(i)) { grid[i] = to; stack.push(i); }
    while (stack.length) { const i = stack.pop(); out.push(i); for (const d of NEAR26) if (from(i + d)) { grid[i + d] = to; stack.push(i + d); } }
    return out;
  };
  const rooted = [];
  for (const i of at.keys()) if (NEAR26.some((d) => headGrid[i + d] === 9)) rooted.push(i);
  flood(rooted, (i) => grid[i] === 1, 3);
  let loose = false;
  for (const i of at.keys()) if (grid[i] === 1 || grid[i] === 2) { loose = true; break; }
  if (!loose) return;
  flood([...at.keys()].filter((i) => grid[i] === 2 && NEAR26.some((d) => grid[i + d] === 3)), (i) => grid[i] === 2, 4);   // a aba presa não é solta
  for (const kind of [hair, hat]) for (const [i0, [, e0]] of at) {
    if (!(grid[i0] === 1 || (kind === hat && grid[i0] === 2)) || !kind.has(e0)) continue;
    const mine = (i) => (grid[i] === 1 || (kind === hat && grid[i] === 2)) && at.has(i) && kind.has(at.get(i)[1]);
    const piece = flood([i0], mine, 5).map((i) => at.get(i));
    // direção: a que encosta em menos passos, para a frente (o que está atrás) ou para dentro (o que está de lado)
    const side = piece.reduce((n, [, e]) => n + e.x + 0.5, 0) > 0 ? -1 : 1;
    let best = null;
    for (const [dx, dz] of [[0, 1], [side, 0]]) for (let n = 1; n < (best ? best.n : 13); n++) {
      const cells = piece.map(([, e]) => [e.x + dx * n, e.y, e.z + dz * n]);
      if (cells.some(([x, y, z]) => cellInHead(x, y, z) || (y < 0 && z > -HZ && Math.abs(x + 0.5) < 8))) break;   // nem na cabeça nem no pescoço
      if (cells.some(([x, y, z]) => { const i = looseIndex(x, y, z); return i >= 0 && NEAR26.some((d) => grid[i + d] === 3); })) { best = { n, dx, dz }; break; }
    }
    if (kind === hair && hat.size && piece.length < 12) { for (const [k] of piece) H.cells.delete(k); continue; }
    if (!best) continue;
    for (let i = 0; i < (hat.size ? 2 : 0) && !piece.some(([, e]) => cellInHead(e.x + best.dx * (best.n + 1), e.y, e.z + best.dz * (best.n + 1))); i++) best.n++;   // com chapéu, entra um pouco no cabelo: sem fresta
    for (const [k] of piece) H.cells.delete(k);
    for (const [, e] of piece) { const x = e.x + best.dx * best.n, z = e.z + best.dz * best.n; if (!H.has(x, e.y, z)) { H.set(x, e.y, z, e.color); const i = looseIndex(x, e.y, z); if (i >= 0) grid[i] = 3; } }
  }
}
export function hairMesh(ctx) {
  const { cfg } = ctx;
  const H = new Voxels();
  // cabeça de animal: camada de pelo por baixo do cabelo; orelhas, chifres e juba por cima dele
  const animal = animalHeadDef(cfg), A = animal && animalColors(cfg, animal);
  if (animal) for (let x = -9; x < 9; x++) for (let y = 0; y < 17; y++) for (let z = -HZ - 1; z < HZ; z++)
    if (!cellInHead(x, y, z) && touchesHead(x, y, z)) H.set(x, y, z, A[(animal.coat && animal.coat(x, y, z)) || 'f']);
  // cabelo → mecha → acessórios de cabeça (por layer) → voxels da boca (presas) → chapéu (corta o cabelo)
  partOrFallback('hair', cfg.hair).draw(headDrawContext(ctx, H, { colorKeys: ['hairColor', 'hairColor2'] }));
  hairStreak(H, cfg);
  const strands = new Set(H.cells.values());
  if (animal && animal.draw) animal.draw(/** @type {any} */ ({ ...headDrawContext(ctx, H), animal: A }));
  // `muzzle`: relevo do focinho, para as peças que se moldam a ele (as outras são levadas para a frente dele)
  const depth = animal && animalDepth(animal);
  const over = (draw, yMin) => { const old = depth && new Map(H.cells); draw(); if (depth) overMuzzle(H, old, depth, yMin); };
  for (const d of chosenAccessories(cfg, 'headAccessory')) {
    for (const side of d.paired ? [-1, 1] : [undefined]) {
      const draw = () => d.draw(/** @type {any} */ ({ ...headDrawContext(ctx, H, { side }), muzzle: depth }));
      const old = new Map(H.cells);
      if (d.fitsMuzzle) draw(); else over(draw);
      if (d.id !== 'halo') seatOnHead(H, old);
    }
  }
  const mouth = partOrFallback('mouth', cfg.mouth);
  if (mouth.drawHead && mouth.id === cfg.mouth) over(() => mouth.drawHead(headDrawContext(ctx, H)));
  const glasses = partOrFallback('glasses', cfg.glasses), earrings = partOrFallback('earrings', cfg.earrings);
  const wear = (glasses && glasses.id !== 'none') || (earrings && earrings.id !== 'none');
  const beforeHat = wear ? new Map(H.cells) : null;
  const uncovered = new Set(H.cells.values());
  over(() => partOrFallback('headwear', cfg.headwear).draw(headDrawContext(ctx, H, { colorKeys: ['headwearColor1', 'headwearColor2'] })));
  settleLoose(H, strands, new Set([...H.cells.values()].filter((e) => !uncovered.has(e))));
  if (wear) {
    // óculos e brincos (depois do chapéu): os voxels do chapéu têm prioridade e voltam ao lugar no fim
    const hat = [...H.cells].filter(([k, e]) => beforeHat.get(k) !== e);
    const w = { ...ctx, cfg: { ...cfg, glassesColor: cfg.glassesColor || GLASSES_DEFAULT_COLOR, earringsColor: cfg.earringsColor || EARRINGS_DEFAULT_COLOR } };
    over(() => glasses.draw(headDrawContext(w, H, { colorKeys: ['glassesColor', 'glassesColor'] })), 7);
    for (const side of earrings.paired ? [-1, 1] : [undefined]) earrings.draw(headDrawContext(w, H, { side, colorKeys: ['earringsColor', 'earringsColor'] }));
    for (const [k, e] of hat) H.cells.set(k, e);
  }
  for (const k of [...H.cells.keys()]) { const e = H.cells.get(k); if (cellInHead(e.x, e.y, e.z) || (animal && e.z >= HZ && e.z < HZ + animalDepth(animal)(e.x, e.y))) H.cells.delete(k); }
  // cantos chanfrados do rosto, na cor da pelagem (o pelo tampa o chanfro da cabeça)
  if (animal) for (let y = 0; y < 16; y++) for (let x = -8; x < 8; x++)
    if (cellInHead(x, y, 0) && !(inHead(x, y) && inHead(x + 1, y) && inHead(x, y + 1) && inHead(x + 1, y + 1)) && !H.has(x, y, HZ - 1)) H.set(x, y, HZ - 1, A[animal.face(x < 0 ? -1 - x : x, y, x) || 'f']);
  return H.cells.size ? ctx.meshOf(H) : null;
}
export function headPart(ctx) {
  const hairCol = hairMesh(ctx);
  return { name: 'Cabeca', pos: [0, ctx.tL + 2, 0], meshes: hairCol ? [faceMesh(ctx), hairCol] : [faceMesh(ctx)] };
}

// ---------------- asas (par de ossos AsaD / AsaE) ----------------
export function wingParts(ctx) {
  const { meshOf, tz0, tL } = ctx;
  const out = [];
  for (const def of chosenAccessories(ctx.cfg, 'wings')) for (const s of [-1, 1]) {
    const V = new Voxels();
    def.draw(bodyDrawContext(ctx, V, { side: s }));
    out.push({ name: s < 0 ? 'AsaD' : 'AsaE', pos: [s * 1, tL - 4, tz0], meshes: [meshOf(V)] });
  }
  return out;
}

// ---------------- rabo (só o primeiro escolhido, na ordem de registro) ----------------
export function tailPart(ctx) {
  const { meshOf, tz0 } = ctx;
  const def = chosenAccessories(ctx.cfg, 'tail')[0];
  if (!def) return null;
  const V = new Voxels(), animal = animalHeadDef(ctx.cfg), A = animal && animalColors(ctx.cfg, animal);
  // com cabeça de animal, a cauda tem as cores da pelagem (parts/tails.js)
  def.draw(/** @type {any} */ ({ ...bodyDrawContext(ctx, V), animal: A }));
  return { name: 'Rabo', pos: [0, 3, tz0], meshes: [meshOf(V)] };
}

/**
 * Montagem por encaixe: o que refazer quando a peça de um encaixe muda (base para a troca de
 * equipamento). Cada função recebe o contexto e devolve as descrições das partes afetadas
 * ({ name, pos, meshes, children }) ou, para a cabeça, as malhas do osso 'Cabeca'.
 * @type {Record<import('./parts/store.js').PartSlot, (ctx: ReturnType<typeof context>) => any>}
 */
export const SLOT_BUILDERS = {
  hair: (ctx) => headPart(ctx), headAccessory: (ctx) => headPart(ctx), headwear: (ctx) => headPart(ctx),
  glasses: (ctx) => headPart(ctx), earrings: (ctx) => headPart(ctx),
  eyes: (ctx) => headPart(ctx), eyebrows: (ctx) => headPart(ctx), mouth: (ctx) => headPart(ctx), expression: (ctx) => headPart(ctx),
  top: (ctx) => ({ torso: torsoMeshes(ctx), arms: [armPart(ctx, -1), armPart(ctx, 1)], legs: [legPart(ctx, -1), legPart(ctx, 1)] }),
  bottom: (ctx) => ({ torso: torsoMeshes(ctx), legs: [legPart(ctx, -1), legPart(ctx, 1)], skirt: skirtPart(ctx) }),
  shoes: (ctx) => ({ legs: [legPart(ctx, -1), legPart(ctx, 1)] }),
  gloves: (ctx) => ({ arms: [armPart(ctx, -1), armPart(ctx, 1)] }),
  bodyAccessory: (ctx) => ({ torso: torsoMeshes(ctx) }),
  // muda a cor do corpo todo: a troca (swap.js) refaz todas as partes
  animalHead: (ctx) => headPart(ctx),
  wings: (ctx) => wingParts(ctx), tail: (ctx) => tailPart(ctx), cape: (ctx) => capePart(ctx),
};
