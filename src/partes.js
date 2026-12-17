// partes.js — construtores de cada parte do corpo.
//
// Cada construtor recebe o contexto (configuração já resolvida) e devolve uma descrição
// { nome, pos: [x, y, z] em voxels, malhas: [THREE.Mesh...], filhos: [...] }. A montagem
// (personagem.js) cria os ossos (THREE.Group) a partir dessas descrições, na mesma ordem de sempre.
// Separar "malhas" de "ossos" permite trocar só uma parte depois (as malhas mudam, os ossos ficam).
//
// Coordenadas em voxels inteiros locais, com a origem de cada parte no pivô.

import * as THREE from 'three';
import { Voxels, materiais, cor, misturar, escurecer, hash, ruido, dentroPoligono } from 'guigo-voxel-engine';
import { S, faixa } from './comum.js';
import { medidas } from './opcoes.js';
import { geometriaCabeca, montarRosto, celulaNaCabeca } from './rosto.js';
import { geometriaBusto } from './busto.js';
import { CABELOS, CABECAS, acessoriosCabeca, corDeCabelo, mechaCabelo } from './cabeca.js';
import { BASE, SUPERIORES, INFERIORES, SAPATOS, LUVAS, resolver } from './roupas.js';

/**
 * Resolve uma configuração (já normalizada) em tudo o que os construtores precisam.
 * @param {object} cfg configuração normalizada
 * @param {{ assar?: number }} [opcoes] assar: variação de cor gravada nos vértices (para exportar GLB)
 */
export function contexto(cfg, { assar = 0 } = {}) {
  const m = medidas(cfg);
  const R = { ...(SUPERIORES[cfg.superior] || SUPERIORES.tunica), ...(INFERIORES[cfg.inferior] || INFERIORES.calca),
              ...(SAPATOS[cfg.sapatos] || SAPATOS.botas), ...(LUVAS[cfg.luvas] || LUVAS.nenhuma) };
  const pele = cor(cfg.pele), hc = corDeCabelo(cfg.corCabelo, cfg.corCabelo2), acc = new Set(cfg.acessorios || []);
  const rr = (n) => resolver(R[n], cfg);
  const mats = materiais(S, assar ? 0 : 0.04);
  const malhaDe = (v) => {
    const g = v.geometria({ tamanho: S, origem: 'nenhuma', assarRuido: assar });
    const me = new THREE.Mesh(g, mats); me.castShadow = true; me.receiveShadow = true; return me;
  };
  const [tx0, tx1] = faixa(m.tw), [tz0, tz1] = faixa(m.td), tL = m.tronco;
  return { cfg, assar, m, R, pele, hc, acc, rr, mats, malhaDe, tx0, tx1, tz0, tz1, tL, GAP: 1 };
}

// ---------------- tronco (com ombros, roupa, aljava e busto) ----------------
export function malhasTronco(ctx) {
  const { cfg, m, R, pele, acc, rr, mats, malhaDe, tx0, tx1, tz0, tz1, tL, GAP } = ctx;
  const T = new Voxels();
  T.caixa(tx0, 0, tz0, tx1, tL, tz1, pele);
  T.caixa(-2, tL, -1, 2, tL + 2, 1, escurecer(pele, 0.94));
  const peitoY0 = Math.max(3, tL - 10) + 1, peitoY1 = tL - 3;
  // ombros: presos ao tronco, cobrem o topo dos braços
  const [oz0, oz1] = faixa(m.bd);
  const ombroE = tx1 + GAP + m.bw, ombroD = tx0 - GAP - m.bw;
  const ehOmbro = (x) => x < tx0 || x >= tx1;
  T.caixa(tx1, tL - 3, oz0, tx1 + GAP, tL - 2, oz1, pele); T.caixa(tx0 - GAP, tL - 3, oz0, tx0, tL - 2, oz1, pele);
  T.caixa(tx1, tL - 2, oz0, ombroE, tL - 1, oz1, pele); T.caixa(ombroD, tL - 2, oz0, tx0, tL - 1, oz1, pele);
  T.caixa(tx1, tL - 1, oz0, ombroE - 1, tL, oz1, pele); T.caixa(ombroD + 1, tL - 1, oz0, tx0, tL, oz1, pele);
  const frente = (z) => z >= tz1 - 1, costas = (z) => z === tz0;
  const camisa = rr('camisa');
  T.pintar((x, y, z, c) => {
    if (y >= tL) return R.cachecol && y === tL ? rr('cachecol') : (R.golaAlta ? rr('golaAlta') : null);
    let k = camisa;
    if (k !== pele || R.camisa !== 'pele') k = misturar(escurecer(camisa, 0.85), camisa, y / tL + 0.2);
    if (R.peitoral) { k = Math.abs(x + 0.5) < 1.5 && frente(z) ? misturar(camisa, 'FFFFFF', 0.25) : (y % 4 === 0 ? escurecer(camisa, 0.85) : camisa); }
    if (R.colete && (frente(z) || costas(z)) && y >= 3 && (x < tx0 + 3 || x >= tx1 - 3)) k = rr('colete');
    if (R.colete && frente(z) && y >= 3 && Math.abs(x + 0.5) < 2.5 && y % 2 === 0) k = BASE.branco;
    if (R.corset && frente(z) && y >= 3 && y < tL - 3 && Math.abs(x + 0.5) < 3.5) k = (Math.abs(x + 0.5) < 0.6 && y % 2) ? BASE.branco : rr('corset');
    if (R.tabardo && (frente(z) || costas(z)) && Math.abs(x + 0.5) < 2.6 && y < tL - 1) {
      k = rr('tabardo');
      const cy = Math.round(tL * 0.55);
      if (R.emblema && frente(z) && ((Math.abs(x + 0.5) < 0.6 && Math.abs(y - cy) <= 2) || (y === cy + 1 && Math.abs(x + 0.5) < 1.6))) k = rr('emblema');
    }
    if (R.alcas && (frente(z) || costas(z)) && y >= 3 && (Math.abs((x - tx0) - (y - 3) * (m.tw / tL)) < 1 || Math.abs((tx1 - 1 - x) - (y - 3) * (m.tw / tL)) < 1)) k = rr('alcas');
    if (R.botoes && frente(z) && Math.abs(x + 0.5) < 0.6 && y >= 3 && y % 2 === 1) k = rr('botoes');
    if (R.listras && (x === tx0 + 2 || x === tx1 - 3) && frente(z)) k = rr('listras');
    if (R.manto && y >= tL - 4) k = misturar(rr('manto'), escurecer(rr('manto'), 0.8), (tL - y) / 5);
    if (R.faixaSeios && cfg.seios && y >= peitoY0 - 1 && y < peitoY1) k = rr('faixaSeios');
    if (R.blusa && frente(z) && y >= 6 && Math.abs(x + 0.5) < 2.5 + (y - 6) * 0.25) k = Math.abs(x + 0.5) > 1.5 + (y - 6) * 0.25 ? escurecer(rr('blusa'), 0.8) : rr('blusa');
    if (R.blusa && frente(z) && y >= 6 && Math.abs(x + 0.5) < 0.6 && y % 2 === 0) k = escurecer(rr('blusa'), 0.7);
    if (R.cinta && y >= 1 && y < 6) {
      k = y === 1 || y === 5 ? escurecer(rr('cinta'), 0.8) : rr('cinta');
      if (R.cruz && frente(z) && ((Math.abs(x + 0.5) < 0.6 && y >= 2 && y <= 5) || (y === 4 && Math.abs(x + 0.5) < 1.6))) k = rr('cruz');
    }
    if (R.costuras && (frente(z) || costas(z)) && y === tL - 2 && (x === tx0 + 1 || x === tx1 - 2)) k = rr('costuras');
    if (R.gola && y === tL - 1 && Math.abs(x + 0.5) < 3 && frente(z)) k = rr('gola');
    if (R.decote && frente(z) && y >= tL - 3 && Math.abs(x + 0.5) < 3 - (tL - 1 - y)) k = pele;
    if (y < 3 && y >= 1) { k = rr('cinto') || k; if (R.fivela && frente(z) && Math.abs(x + 0.5) < (R.fivelaGrande ? 2 : 1)) k = rr('fivela'); }
    return k;
  });
  T.pintar((x, y, z) => {
    if (!ehOmbro(x) || y >= tL) return null;
    if (R.manto) return misturar(rr('manto'), escurecer(rr('manto'), 0.8), (tL - y) / 5);
    if (R.peitoral) return y === tL - 1 ? misturar(camisa, 'FFFFFF', 0.25) : camisa;
    return R.mangas !== 'nenhuma' ? rr('manga') : pele;
  });
  if (R.cachecol) { T.caixa(-3, tL - 1, -2, 3, tL + 1, 2, rr('cachecol')); T.caixa(tx0 + 1, tL - 6, tz1, tx0 + 3, tL - 1, tz1 + 1, escurecer(rr('cachecol'), 0.85)); }
  if (R.golaAlta) T.caixa(-3, tL, -2, 3, tL + 2, 2, (x, y, z) => (Math.abs(x + 0.5) < 2 && Math.abs(z + 0.5) < 1.5 ? null
    : R.costuras && y === tL + 1 && (x + z) % 2 === 0 ? rr('costuras') : rr('golaAlta')));
  if (R.laco) {   // laço na gola, com sino; fica à frente do busto
    const lc = rr('laco'), zl = tz1 + 1;
    for (const [x0, x1, y0, y1] of [[-4, -1, tL - 3, tL], [1, 4, tL - 3, tL], [-1, 1, tL - 3, tL - 1], [-2, -1, tL - 6, tL - 3], [1, 2, tL - 6, tL - 3]])
      T.caixa(x0, y0, zl, x1, y1, zl + 2, (x, y) => (x0 === -1 ? escurecer(lc, 0.7) : y === y0 ? escurecer(lc, 0.8) : lc));
    T.caixa(-1, tL - 5, zl + 1, 1, tL - 3, zl + 3, (x, y) => (y === tL - 5 ? escurecer(rr('sino'), 0.75) : rr('sino')));
  }
  if (R.manto) T.caixa(ombroD - 1, tL - 4, tz0 - 1, ombroE + 1, tL, tz1 + 1, (x, y, z) => (T.tem(x, y, z) ? null : escurecer(rr('manto'), y === tL - 4 ? 0.8 : 1)));
  if (acc.has('aljava')) {
    const q = rr('C');
    for (let i = 0; i < tL + 4; i++) { const x = Math.round(-3 + i * 0.35), y = 1 + i; T.caixa(x - 1, y, tz0 - 3, x + 2, y + 1, tz0 - 1, i > tL ? null : (i % 5 === 0 ? escurecer(q, 0.7) : q)); }
    for (const [dx, cc] of [[-1, 'E8E2D0'], [1, 'C0392B'], [0, 'E8E2D0']]) T.caixa(Math.round(-3 + (tL) * 0.35) + dx, tL + 1, tz0 - 3, Math.round(-3 + tL * 0.35) + dx + 1, tL + 5, tz0 - 2, cc);
  }
  const malhas = [malhaDe(T)];
  if (cfg.seios) {
    const corFrente = (x, y) => { const e = T.obter(x, y, tz1 - 1); return e ? e.c : camisa; };
    const mb = new THREE.Mesh(geometriaBusto(tx0, tx1, tz1, tL, cfg.busto, corFrente), mats);
    mb.castShadow = true; mb.receiveShadow = true; malhas.push(mb);
  }
  return malhas;
}

// ---------------- capa (osso próprio, presa ao topo das costas) ----------------
export function parteCapa(ctx) {
  const { cfg, m, malhaDe, tx0, tx1, tz0, tL } = ctx;
  if (!ctx.acc.has('capa')) return null;
  const V = new Voxels(), len = Math.round((tL + m.perna) * 0.75), cc = cor(cfg.corSuperior2);
  V.caixa(tx0 + 1, -len, -1, tx1 - 1, 1, 0, (x, y) => (y === -len ? cor(BASE.O) : escurecer(cc, (x % 3 === 0 ? 0.85 : 1) * (0.8 + 0.2 * (y + len) / len))));
  V.caixa(tx0 + 2, -1, -2, tx1 - 2, 2, 0, escurecer(cc, 0.8));
  return { nome: 'Capa', pos: [0, tL - 1, tz0], malhas: [malhaDe(V)] };
}

// ---------------- perna (s = -1 direita, +1 esquerda), com sapato e metade da saia ----------------
export function partePerna(ctx, s) {
  const { cfg, m, R, pele, rr, malhaDe, tx0, tx1, tz0, tz1 } = ctx;
  const nome = s < 0 ? 'PernaD' : 'PernaE';
  const px = s < 0 ? -1 - Math.floor(m.pw / 2) : 1 + Math.floor(m.pw / 2);
  const [lx0, lx1] = [(s < 0 ? -(m.pw + 1) : 1) - px, (s < 0 ? -1 : m.pw + 1) - px];
  const [lz0, lz1] = faixa(m.pd), H = m.perna;
  const V = new Voxels();
  V.caixa(lx0, -H, lz0, lx1, 0, lz1, pele);
  const calca = rr('calca'), bt = R.botas, cb = bt ? resolver(bt[0], cfg) : null, hb = bt ? bt[1] : 0, estilo = bt ? bt[2] : null;
  V.pintar((x, y, z) => {
    const yy = y + H;
    if (yy < hb) {
      if (estilo === 'pelo') return escurecer(cb, 0.78 + 0.32 * hash(x, y, z, 8));
      if (estilo === 'metal' && yy % 3 === 2) return misturar(cb, 'FFFFFF', 0.3);
      return yy === 0 ? escurecer(cb, 0.55) : misturar(escurecer(cb, 0.8), cb, yy / Math.max(1, hb));
    }
    if (R.descalco && yy < 2) return yy === 0 ? escurecer(pele, 0.88) : pele;
    if (R.calcaAte && yy < H * (1 - R.calcaAte)) return pele;
    if (R.meiaAte) {
      const topo = Math.round(H * R.meiaAte), canela = Math.round(H * (R.canelaAte || 0));
      if (yy >= topo) return pele;
      if (R.costuraPerna && (yy === topo - 1 || yy === canela) && (x + z) % 2 === 0) return rr('costuraPerna');
      if (R.canela && yy < canela) return misturar(escurecer(rr('canela'), 0.9), rr('canela'), yy / Math.max(1, canela));
    }
    return calca ? misturar(escurecer(calca, 0.85), calca, yy / H) : null;
  });
  if (hb) {
    V.caixa(lx0, -H, lz1, lx1, -H + 2, lz1 + 1, (x, y) => (y === -H ? escurecer(cb, 0.55) : cb));
    if (hb > 5) V.caixa(lx0 - (s < 0 ? 1 : 0), -H + hb - 2, lz0 - 1, lx1 + (s > 0 ? 1 : 0), -H + hb, lz1 + 1,
      (x, y, z) => (estilo === 'pelo' ? misturar(cb, 'FFFFFF', 0.25 * hash(x, y, z, 2) + 0.1) : misturar(cb, 'FFFFFF', estilo === 'metal' ? 0.3 : 0.12)));
  } else if (R.descalco) V.caixa(lx0, -H, lz1, lx1, -H + 1, lz1 + 1, pele);
  if (R.salto) { const xc = Math.floor((lx0 + lx1) / 2); V.caixa(xc, -H, lz0 - 1, xc + 1, -H + 2, lz0, escurecer(cb, 0.7)); }
  if (R.saia) {
    const len = Math.round((H + 3) * R.saia[1]), sc = resolver(R.saia[0], cfg), barra = R.saia[2] ? resolver(R.saia[2], cfg) : null;
    const centro = -px;
    const xa = s < 0 ? Math.min(lx0 - 1, tx0 - px - 1) : centro, xb = s < 0 ? centro : Math.max(lx1 + 1, tx1 - px + 1);
    const av = R.avental ? resolver(R.avental, cfg) : null;
    for (let y = 1 - len; y < 1; y++) {
      // abre conforme desce (a rodada abre mais e mais cedo, e a barra vira babado)
      const ab = R.saiaRodada ? Math.min(3, Math.round(Math.sqrt((1 - y) / len) * 3.5)) + (y <= 2 - len ? 1 : 0)   // sino de anágua
        : Math.min(2, Math.floor((1 - y) / Math.max(4, len / 2)));
      const zf = tz1 + ab;   // última fileira da frente
      V.caixa(xa - (s < 0 ? ab : 0), y, tz0 - 1 - ab, xb + (s > 0 ? ab : 0), y + 1, tz1 + 1 + ab, (x, yy, z) => {
        if (av && z === zf && Math.abs(x + px + 0.5) < 4.5 && yy > 3 - len) return yy === 4 - len ? escurecer(av, 0.75) : av;
        if (barra && (yy === 1 - len || (R.saiaRodada && yy === 2 - len && (x + z) % 2 === 0))) return barra;
        return (x + z) % 3 === 0 ? escurecer(sc, 0.82) : sc;
      });
    }
  }
  return { nome, pos: [px, 0, 0], malhas: [malhaDe(V)] };
}

// ---------------- braço (s = -1 direito, +1 esquerdo) com antebraço, luvas e punhos ----------------
export function parteBraco(ctx, s) {
  const { m, R, pele, rr, malhaDe, tx0, tx1, tL, GAP } = ctx;
  const us = Math.round(m.braco * 0.42), fl = m.braco - 2 - us;
  const lado = s < 0 ? 'D' : 'E';
  const ax0c = s < 0 ? tx0 - GAP - m.bw : tx1 + GAP, ax1c = ax0c + m.bw;
  const px = s < 0 ? ax1c - Math.ceil(m.bw / 2) : ax0c + Math.floor(m.bw / 2);
  const [ax0, ax1] = [ax0c - px, ax1c - px], [az0, az1] = faixa(m.bd);
  const manga = rr('manga');
  const U = new Voxels();
  U.caixa(ax0, -us, az0, ax1, 0, az1, R.mangas !== 'nenhuma' ? manga : pele);
  if (R.bufante) U.caixa(ax0 - 1, -3, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => (U.tem(x, y, z) ? manga : misturar(manga, 'FFFFFF', 0.1)));
  if (R.listras) U.pintar((x, y) => (y % 3 === 0 ? rr('listras') : null));
  if (R.manto) U.caixa(ax0 - 1, -2, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => escurecer(rr('manto'), y === -2 ? 0.8 : 1));
  if (R.ombreiras) {
    const [oc, tam, pelo] = R.ombreiras, c = resolver(oc, ctx.cfg);
    U.caixa(ax0 - 1, -1 - tam, az0 - 1, ax1 + 1, 3, az1 + 1, (x, y, z) => (pelo ? escurecer(c, 0.85 + 0.25 * hash(x, y, z, 4)) : (y === 2 ? misturar(c, 'FFFFFF', 0.35) : y === -1 - tam ? escurecer(c, 0.7) : c)));
    if (tam > 1 && !pelo) U.caixa(s < 0 ? ax0 - 2 : ax1 + 1, -tam, az0, s < 0 ? ax0 - 1 : ax1 + 2, 3, az1, c);
  }
  const F = new Voxels();
  F.caixa(ax0, -fl, az0, ax1, 0, az1, (x, y) => {
    if (y < -fl + 3) return R.luvas ? rr('luvas') : (y === -fl ? escurecer(pele, 0.92) : pele);
    if (R.luvaLonga) return y < -fl + 7 ? rr('luvas') : (R.mangas === 'longa' ? manga : escurecer(rr('luvas'), 0.9));
    return R.mangas === 'longa' ? manga : pele;
  });
  if (R.punho) F.caixa(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + (R.punhoGrande ? 7 : 5), az1 + 1,
    (x, y, z) => (R.costuras && y === -fl + 5 && (x + z) % 2 === 0 ? rr('costuras') : R.punhoGrande && y === -fl + 3 ? escurecer(rr('punho'), 0.8) : rr('punho')));
  if (R.costuras && R.bufante) U.pintar((x, y, z) => (y === 1 && (x + z) % 2 === 0 ? rr('costuras') : null));
  if (R.punhoLuva) F.caixa(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + (R.luvaGrande ? 6 : 4), az1 + 1,
    (x, y) => (R.luvaGrande ? (y === -fl + 5 ? misturar(rr('luvas'), 'FFFFFF', 0.3) : rr('luvas')) : escurecer(rr('luvas'), 0.85)));
  if (R.mangaLarga) F.caixa(ax0 - 1, -fl + 5, az0 - 1, ax1 + 1, -fl + 8, az1 + 1, manga);
  if (R.bracadeira) F.caixa(ax0 - (s < 0 ? 1 : 0), -fl + 3, az0 - 1, ax1 + (s > 0 ? 1 : 0), -fl + 8, az1 + 1,
    (x, y) => (y === -fl + 4 || y === -fl + 6 ? escurecer(rr('bracadeira'), 0.75) : rr('bracadeira')));
  return {
    nome: 'Braco' + lado, pos: [px, tL - 2, 0], malhas: [malhaDe(U)],
    // mao: ponto da mão no antebraço (voxels locais), para prender armas
    filhos: [{ nome: 'Antebraco' + lado, pos: [0, -us, 0], malhas: [malhaDe(F)], mao: [0, -fl + 1, 0] }],
  };
}

// ---------------- cabeça: rosto (malha 'Rosto') + cabelo, acessórios e chapéu ----------------
export function malhaRosto(ctx) {
  const mc = new THREE.Mesh(geometriaCabeca(montarRosto(ctx.cfg), ctx.pele, ctx.assar), ctx.mats);
  mc.name = 'Rosto';
  mc.castShadow = true; mc.receiveShadow = true;
  return mc;
}
export function malhaCabelo(ctx) {
  const { cfg, hc } = ctx;
  const H = new Voxels();
  (CABELOS[cfg.cabelo] || CABELOS.curto)(H, hc, cfg);
  mechaCabelo(H, cfg);
  acessoriosCabeca(H, cfg, hc);
  (CABECAS[cfg.cabeca] || CABECAS.nenhum)(H, cor(cfg.corCabeca1), cor(cfg.corCabeca2));
  for (const k of [...H.v.keys()]) { const e = H.v.get(k); if (celulaNaCabeca(e.x, e.y, e.z)) H.v.delete(k); }
  return H.v.size ? ctx.malhaDe(H) : null;
}
export function parteCabeca(ctx) {
  const cab = malhaCabelo(ctx);
  return { nome: 'Cabeca', pos: [0, ctx.tL + 2, 0], malhas: cab ? [malhaRosto(ctx), cab] : [malhaRosto(ctx)] };
}

// ---------------- asas (fada ou morcego) ----------------
export function partesAsas(ctx) {
  const { cfg, acc, malhaDe, tz0, tL } = ctx;
  const out = [];
  const ca = cor(cfg.corAcessorio);
  for (const tipo of ['asasFada', 'asasMorcego']) if (acc.has(tipo)) for (const s of [-1, 1]) {
    const V = new Voxels();
    if (tipo === 'asasFada') {
      const cl = misturar(ca, 'FFFFFF', 0.45);
      const sup = [[0, 0], [5, 5], [12, 11], [16, 10], [15, 4], [9, 0]], inf = [[0, -1], [7, -2], [11, -6], [9, -11], [4, -9]];
      for (let x = 0; x < 17; x++) for (let y = -12; y < 12; y++) {
        const cx = x + 0.5, cy = y + 0.5, a = dentroPoligono(cx, cy, sup), b = dentroPoligono(cx, cy, inf);
        if (!a && !b) continue;
        const borda = !dentroPoligono(cx + 1, cy, a ? sup : inf) || !dentroPoligono(cx - 1, cy, a ? sup : inf) || !dentroPoligono(cx, cy + 1, a ? sup : inf) || !dentroPoligono(cx, cy - 1, a ? sup : inf);
        const veia = Math.abs(cy - cx * (a ? 0.7 : -0.6)) < 0.6;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, borda || veia ? ca : cl, true);
      }
    } else {
      const mem = [[0, 0], [10, 8], [18, 5], [17, -1], [14, -3], [12, -8], [8, -5], [5, -9], [2, -4]];
      for (let x = 0; x < 19; x++) for (let y = -10; y < 10; y++) {
        const cx = x + 0.5, cy = y + 0.5;
        if (!dentroPoligono(cx, cy, mem)) continue;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, misturar(ca, 'FFFFFF', 0.08 * hash(x, y)));
      }
      const osso = misturar(ca, 'FFFFFF', 0.3);
      for (const [a, b] of [[[0, 0], [10, 8]], [[10, 8], [18, 5]], [[10, 8], [14, -3]], [[10, 8], [8, -5]], [[10, 8], [2, -4]]])
        V.linha(s * a[0] - (s < 0 ? 1 : 0), a[1], -1, s * b[0] - (s < 0 ? 1 : 0), b[1], -1, 0.6, 0.4, osso);
      V.caixa(s * 10 - (s < 0 ? 1 : 0), 8, -1, s * 10 - (s < 0 ? 1 : 0) + 1, 10, 0, osso);
    }
    out.push({ nome: s < 0 ? 'AsaD' : 'AsaE', pos: [s * 1, tL - 4, tz0], malhas: [malhaDe(V)] });
  }
  return out;
}

// ---------------- rabo ----------------
export function parteRabo(ctx) {
  const { cfg, m, pele, hc, acc, malhaDe, tz0 } = ctx;
  const tipoRabo = ['raboFelino', 'raboRaposa', 'raboDragao', 'raboDemonio'].find(t => acc.has(t));
  if (!tipoRabo) return null;
  const ca = cor(cfg.corAcessorio);
  const V = new Voxels();
  if (tipoRabo === 'raboFelino')
    V.curva([[0, 0, -1], [0, -2, -4], [0, 0, -8], [0, 5, -10], [1, 9, -10], [2, 12, -8]], 1.3, 1.1, (x, y, z, t) => hc(x, y, z, 2, t > 0.85));
  else if (tipoRabo === 'raboRaposa') {
    const pts = [[0, -1, -3, 2.2], [0, 0, -6, 3.2], [0, 3, -9, 4], [0, 7, -11, 4], [0, 11, -11, 3.2], [0, 14, -10, 2]];
    for (const [x, y, z, r] of pts) V.elipsoide(x, y, z, r, r, r, (xx, yy, zz) => (yy > 11 ? cor('F4F0E8') : hc(xx, yy, zz, 5)), false, (a, b, c) => (ruido(a, b, c, 2, 3) - 0.5) * 0.3);
  } else if (tipoRabo === 'raboDemonio') {
    // longo e grosso, desce até o chão e se enrola atrás dos pés; manchas claras irregulares
    const g = -m.perna - 3 + 2.2, mancha = misturar(ca, 'FFFFFF', 0.24);
    V.curva([[0, 0, -1], [0, -3, -3.5], [0, -8, -6], [0, -14, -8], [0, g + 3, -10], [4, g + 0.5, -14], [9, g, -19], [8, g, -25], [2, g, -28], [-4, g + 0.5, -26], [-6, g + 1.5, -21]],
      2.9, 0.7, (x, y, z) => (ruido(x, y, z, 3.2, 6) > 0.6 ? mancha : escurecer(ca, 0.92 + 0.12 * hash(x, y, z, 6))));
  } else {
    const base = acc.has('asasMorcego') || acc.has('chifres') ? ca : pele;
    V.curva([[0, 0, -1], [0, -4, -5], [0, -10, -10], [0, -m.perna + 3, -15], [0, -m.perna + 1, -22]], 3, 0.8, (x, y, z, t) => (y > -m.perna && (z + y) % 4 === 0 ? escurecer(base, 0.75) : base));
    for (let i = 0; i < 6; i++) { const t = i / 6, z = -3 - t * 17, y = -2 - t * (m.perna - 2); V.caixa(0, Math.round(y + 2.5 - t * 1.5), Math.round(z), 1, Math.round(y + 4 - t * 2), Math.round(z) + 1, escurecer(base, 0.6)); }
  }
  return { nome: 'Rabo', pos: [0, 3, tz0], malhas: [malhaDe(V)] };
}
