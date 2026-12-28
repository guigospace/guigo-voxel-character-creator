// luta.mjs — movimento e luta: Crouch, CrouchWalk, Climb, Swim, JumpAir, Attack2, Attack3, Guard e o Run com escudo.
//
//   node testes/luta.mjs [--corpos short/wide,tall/narrow] [--arma nada,sword2H] [--clipe Swim,Guard] [--processos 3] [--completo] [--verboso]
//
// Para 3 alturas × 3 larguras e cada configuração de mão (nada, os 10 arquétipos, espada + escudo, adaga na esquerda e
// saia longa sem arma e com espada), a 60 quadros/s:
//  - o clipe existe, tem a duração e o laço pedidos, e não tem NaN; Attack2/3 trazem `userData.impact` dentro do clipe;
//  - nada atravessa o chão mais que 1 voxel;
//  - validateAnimation, que é caro (distância entre todas as partes, ~0,1 s por quadro), a 20 quadros/s e só nas mãos de
//    VALIDAR nos corpos de VALIDAR_CORPOS (`--completo`: em todos): chão, saia e partes que se tocam e não se tocavam no
//    repouso. Braço × cabeça (a manga roça o cabelo ao erguer o braço, como nos clipes de sempre) e a arma (a regra dela, com
//    profundidade, é a de colisao_armas.mjs) só são listados; qualquer outro par é falha;
//  - os de laço emendam (última pose = primeira); os golpes começam e terminam na pose de Idle; Crouch emenda com CrouchWalk;
//  - Attack3 dá uma volta inteira, sempre para o mesmo lado, e termina de frente;
//  - Crouch desce o quadril perto de 30% da perna (com saia, o que cabe nela);
//  - nenhum osso pula: giro entre dois quadros abaixo de um teto (Attack → Attack2 → Attack3 em transição de 0,08 s também).

import os from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { lerArgs, carregar, formatarTempo } from './comum.mjs';

const { P, THREE } = await carregar({});
const V = await import('../src/validation.js');
const VOXEL = 0.025, FPS = 60, GRAU = 180 / Math.PI;
const NOVOS = ['Crouch', 'CrouchWalk', 'Climb', 'Swim', 'JumpAir', 'Attack2', 'Attack3', 'Guard'];
const LACO = new Set(['Crouch', 'CrouchWalk', 'Climb', 'Swim', 'Run']);
const ARMAS = ['sword1H', 'sword2H', 'shield', 'spear', 'axe2H', 'bow', 'crossbow', 'staff', 'dagger', 'wand'];
const naEsquerda = (a) => a === 'shield' || a === 'bow';
export const MAOS = {
  nada: {},
  ...Object.fromEntries(ARMAS.map((a) => [a, naEsquerda(a) ? { leftWeapon: a } : { rightWeapon: a }])),
  'sword1H+shield': { rightWeapon: 'sword1H', leftWeapon: 'shield' },
  daggerE: { leftWeapon: 'dagger' },
  saia: { bottom: 'longSkirt' },
  'saia+sword1H': { bottom: 'longSkirt', rightWeapon: 'sword1H' },
};
const VALIDAR = ['nada', 'sword1H', 'shield', 'sword2H', 'saia'], VALIDAR_CORPOS = ['short/wide', 'medium/medium', 'tall/narrow'];
const CORPOS = ['short', 'medium', 'tall'].flatMap((h) => ['narrow', 'medium', 'wide'].map((w) => `${h}/${w}`));

function medir({ corpo, mao, clipes, completo, verboso }) {
  const [height, width] = corpo.split('/');
  const p = P.createCharacter({ ...P.DEFAULT_CONFIG, bottom: 'pants', height, width, rightWeapon: null, leftWeapon: null, ...MAOS[mao] });
  const falhas = [], toques = [], id = `${corpo} ${mao}`;
  const ossos = []; p.group.traverse((o) => { if (o !== p.group && !o.isMesh && o.name && !/^(Capa|Asa|Rabo|Corda|Flecha)/.test(o.name)) ossos.push(o); });
  const quadril = p.group.getObjectByName('Quadril'), perna = p.measurements.leg * VOXEL;
  const pose = () => ({ q: ossos.map((o) => o.quaternion.clone()), y: quadril.position.clone() });
  const dif = (a, b) => { let m = 0, n = ''; a.q.forEach((q, i) => { const d = q.angleTo(b.q[i]) * GRAU; if (d > m) { m = d; n = ossos[i].name; } }); return { graus: m, osso: n, m: a.y.distanceTo(b.y) }; };
  const poseDe = (c, t) => { const mx = new THREE.AnimationMixer(p.group), a = mx.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); mx.setTime(Math.min(t, c.duration)); const r = pose(); mx.stopAllAction(); mx.uncacheRoot(p.group); return r; };
  const D = (n) => p.clips[n].duration;
  const pedida = { Crouch: D('Idle'), CrouchWalk: D('Walk'), Climb: 1.05, Swim: 1.3, JumpAir: 0.8, Attack2: D('Attack'), Attack3: 1.12 * D('Attack'), Guard: 0.5 };
  const idle = poseDe(p.clips.Idle, 0);
  // pares que já se tocam nos clipes de sempre (braço × cabelo ao erguer o braço, cabo da arma de duas mãos junto à barriga)
  const validar = completo || (VALIDAR.includes(mao) && VALIDAR_CORPOS.includes(corpo)), base = {};
  if (validar) for (const n of ['Idle', 'Attack']) { const r = V.validateAnimation(p, p.clips[n], { step: 0.1, reach: VOXEL }), q = {}; for (const x of r.problems) if (x.pair) q[x.pair] = (q[x.pair] || 0) + 1 / r.frames; for (const k in q) base[k] = Math.max(base[k] || 0, q[k]); }
  const lista = [...NOVOS, ...(MAOS[mao].leftWeapon === 'shield' ? ['Run'] : [])].filter((n) => !clipes || clipes.includes(n));
  for (const nome of lista) {
    const c = p.clips[nome], f = (m) => falhas.push(`${id} ${nome}: ${m}`);
    if (!c) { f('clipe ausente'); continue; }
    if (pedida[nome] && Math.abs(c.duration - pedida[nome]) > 1e-6) f(`duração ${c.duration} (pedido ${pedida[nome]})`);
    if ((c.userData.loop !== false) !== LACO.has(nome)) f('laço errado');
    if (/^Attack/.test(nome) && !(c.userData.impact > 0.1 && c.userData.impact < c.duration)) f(`impact ${c.userData.impact}`);
    const r = validar ? V.validateAnimation(p, c, { step: 1 / 20, reach: VOXEL }) : { problems: [], frames: 0 };
    const porTipo = new Map();
    for (const x of r.problems) { const k = x.kind === 'parts' ? x.pair : x.kind; const o = porTipo.get(k) || { n: 0, v: x.value, q: x.frame }; o.n++; if (x.value < o.v) { o.v = x.value; o.q = x.frame; } porTipo.set(k, o); }
    for (const [k, o] of porTipo) {
      if (k === 'ground' || k === 'skirt' || k === 'nan') f(`${k} ${(o.v / VOXEL).toFixed(2)} voxel em ${o.n} quadro(s) (@${o.q})`);
      else if (!/^(braco[DE]×cabeca|arma×)/.test(k)) f(`${k} em ${o.n} quadro(s) (@${o.q})`);
      else if (!(k in base) || o.n / r.frames > base[k] + 0.5) toques.push({ id, corpo, mao, clipe: nome, par: k, n: o.n, de: r.frames });
    }
    const ini = poseDe(c, 0), fim = poseDe(c, c.duration);
    if (LACO.has(nome)) { const d = dif(ini, fim); if (d.graus > 0.5 || d.m > 1e-3) f(`emenda: ${d.graus.toFixed(1)}° em ${d.osso}, ${d.m.toFixed(3)} m`); }
    if (/^(Attack|Guard)/.test(nome)) { const d = dif(ini, idle); if (d.graus > 12 || d.m > 0.01) f(`começa a ${d.graus.toFixed(1)}° do Idle (${d.osso})`); }
    if (/^Attack/.test(nome)) { const d = dif(fim, idle); if (d.graus > 12 || d.m > 0.01) f(`termina a ${d.graus.toFixed(1)}° do Idle (${d.osso})`); }
    // continuidade a 60 quadros/s; no Attack3, a volta do Quadril
    let chao = Infinity, qChao = 0;
    let ant = ini, pulo = { graus: 0 }, volta = 0, tras = 0; const v = new THREE.Vector3(); let a0 = null;
    const mx = new THREE.AnimationMixer(p.group), acao = mx.clipAction(c); acao.setLoop(THREE.LoopOnce, 1); acao.clampWhenFinished = true; acao.play();
    for (let i = 1; i <= Math.round(c.duration * FPS); i++) {
      mx.setTime(Math.min(i / FPS, c.duration));
      const y = V.lowestPoint(p); if (y < chao) { chao = y; qChao = i; }
      const at = pose(), d = dif(ant, at); if (d.graus > pulo.graus) pulo = { ...d, i };
      if (nome === 'Attack3') { v.set(0, 0, 1).applyQuaternion(at.q[ossos.indexOf(quadril)]); const a = Math.atan2(v.x, v.z) * GRAU; if (a0 !== null) { const e = ((a - a0 + 540) % 360) - 180; volta += e; tras += Math.abs(e); } a0 = a; }
      ant = at;
    }
    mx.stopAllAction(); mx.uncacheRoot(p.group);
    if (!(chao >= -VOXEL)) f(`atravessa o chão ${(chao / VOXEL).toFixed(2)} voxel (@${qChao})`);
    if (pulo.graus > 60) f(`${pulo.osso} gira ${pulo.graus.toFixed(0)}° num quadro (@${pulo.i})`);
    if (verboso) console.log(id, nome, 'maior giro por quadro', pulo.graus.toFixed(0), pulo.osso);
    if (nome === 'Attack3' && (Math.abs(Math.abs(volta) - 360) > 5 || tras - Math.abs(volta) > 45)) f(`volta de ${volta.toFixed(0)}° (soma ${tras.toFixed(0)}°)`);
    if (nome === 'Crouch') { const q = (perna - ini.y.y) / perna; if (!MAOS[mao].bottom && (q < 0.26 || q > 0.34)) f(`quadril desce ${(q * 100).toFixed(0)}% da perna`); if (MAOS[mao].bottom && q < -0.03) f('com saia, sobe'); }
    if (nome === 'CrouchWalk') { const d = dif(poseDe(p.clips.Crouch, 0), ini); if (d.graus > 30 || d.m > 0.09) f(`longe do Crouch: ${d.graus.toFixed(0)}° ${d.osso}, ${d.m.toFixed(3)} m`); }
  }
  // sequência: Attack → Attack2 → Attack3 a partir do contato (+0,1 s), com transição de 0,08 s
  if (!clipes) {
    const mx = new THREE.AnimationMixer(p.group), ac = ['Attack', 'Attack2', 'Attack3'].map((n) => { const a = mx.clipAction(p.clips[n]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; return a; });
    ac[0].play(); mx.update(0); let k = 0, ant = pose(), pior = { graus: 0 };
    for (let i = 0; i < 400 && !(k === 2 && ac[2].time >= ac[2].getClip().duration - 1e-3); i++) {
      if (k < 2 && ac[k].time >= p.clips[ac[k].getClip().name].userData.impact + 0.1) { ac[k + 1].reset().play(); ac[k].crossFadeTo(ac[k + 1], 0.08, false); k++; }
      mx.update(1 / FPS); const at = pose(), d = dif(ant, at); if (d.graus > pior.graus) pior = { ...d, k, t: ac[k].time }; ant = at;
    }
    if (pior.graus > 75) falhas.push(`${id} sequência: ${pior.osso} gira ${pior.graus.toFixed(0)}° num quadro (golpe ${pior.k + 1}, ${pior.t.toFixed(2)} s)`);
    mx.stopAllAction(); mx.uncacheRoot(p.group);
  }
  p.dispose();
  return { falhas, toques };
}

if (!isMainThread) parentPort.on('message', (t) => parentPort.postMessage(medir(t)));
else {
  const args = lerArgs(), t0 = performance.now(), l = (a, d) => (a ? String(a).split(',') : d);
  const tarefas = l(args.corpos, CORPOS).flatMap((corpo) => l(args.arma, Object.keys(MAOS)).map((mao) => ({ corpo, mao, clipes: args.clipe ? l(args.clipe) : null, completo: !!args.completo, verboso: !!args.verboso })));
  const total = tarefas.length, res = [];
  await Promise.all(Array.from({ length: Math.min(total, Number(args.processos) || Math.min(6, os.availableParallelism() >> 1)) }, () => new Promise((ok, erro) => {
    const w = new Worker(fileURLToPath(import.meta.url)), prox = () => { const t = tarefas.shift(); if (t) w.postMessage(t); else { w.terminate(); ok(); } };
    w.on('message', (r) => { res.push(r); prox(); }); w.on('error', erro); prox();
  })));
  const falhas = res.flatMap((r) => r.falhas), toques = res.flatMap((r) => r.toques);
  const resumo = new Map();
  for (const t of toques) { const k = `${t.clipe} ${t.par}`; const o = resumo.get(k) || { casos: 0, pior: 0, maos: new Set(), corpos: new Set() }; o.casos++; o.pior = Math.max(o.pior, t.n / t.de); o.maos.add(t.mao); o.corpos.add(t.corpo); resumo.set(k, o); }
  console.log('partes que se tocam (e não se tocavam no repouso):');
  for (const [k, o] of [...resumo].sort()) console.log(`  ${k.padEnd(26)} ${String(o.casos).padStart(3)} casos, até ${(o.pior * 100).toFixed(0)}% dos quadros  [${[...o.maos].join(' ')}] [${[...o.corpos].join(' ')}]`);
  console.log(`${total} personagens, ${formatarTempo(performance.now() - t0)}`);
  if (falhas.length) { console.error(`\n${falhas.length} FALHA(S):\n` + falhas.sort().join('\n')); process.exit(1); }
  console.log('OK');
}
