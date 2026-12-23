// colisao_armas.mjs — a arma desenhada contra o rosto/cabeça, o tronco e o chão, em todos os quadros (60 por segundo) de
// todos os clipes, em 31 corpos × 13 configurações de mão.
//
//   npm run colisao:armas
//   node testes/colisao_armas.mjs [--arma espada1M,arco] [--corpos medio/medio,raca:anao] [--clipe Attack,Roll]
//        [--json <arq>] [--gravar-excecoes] [--informativo] [--so-novas] [--rapido] [--processos 8]
//
// A regra (até 1 voxel dentro, em quadros isolados; o que é "isolado" e como a profundidade é medida) está em
// regra_armas.mjs. Sai com 0 só quando tudo está na margem. O que está fora é listado por caso (arma, corpo, clipe,
// parte, quadro, profundidade, duração) e comparado com colisao_armas_excecoes.json, as exceções já conhecidas (as
// mesmas que avaliar/colisao.html mostra): CONHECIDA não muda o resultado do comando, só separa o que já foi visto do
// que é novo ou piorou (com --so-novas, só os novos fazem o comando falhar). --gravar-excecoes regrava esse arquivo com o que a medição completa achou.
//
// Informativo, sem critério: nas armas de duas mãos, a maior distância entre o punho esquerdo e a pegada.
//
// Corpos: 3 alturas × 3 larguras (cabelo padrão), nas 3 alturas os cabelos/chapéus mais volumosos (cacheado, chapéu de
// mago, chifres de carneiro, elmo viking, capuz) e as 7 raças prontas (RACES). Mãos: cada arquétipo sozinho na sua mão,
// espada1M + escudo, adaga nas duas mãos e a espada flamejante do exemplo.
// O trabalho é dividido entre processos (worker_threads), um personagem por vez.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { lerArgs, carregar, formatarTempo, RAIZ, ant } from './comum.mjs';
import { weaponMeter, measureWeaponClip, RULE_PARTS, RULE_FPS, MAX_DEPTH, CONTACT, ISOLATED_FRAMES } from './regra_armas.mjs';

const VOXEL = 0.025;
const EXCECOES = path.join(RAIZ, 'testes/colisao_armas_excecoes.json');
const { P, THREE } = await carregar({});
const A = await import('../src/weapons/index.js');
await import('../exemplos/espada_flamejante.js');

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
for (const height of ALTURAS) for (const width of LARGURAS) CORPOS.push({ id: `${ant('height', height)}/${ant('width', width)}`, cfg: { height, width } });
for (const height of ALTURAS) for (const c of HEADWEAR) CORPOS.push({ id: `${ant('height', height)}/${c.id}`, cfg: { height, width: height === 'short' ? 'wide' : 'medium', ...c.cfg } });
for (const [race, r] of Object.entries(P.RACES)) CORPOS.push({ id: `raca:${ant('race', race)}`, cfg: { ...r.config } });

// ---------- medição de um personagem ----------
function medir({ corpo, mao, clipes }) {
  const c = CORPOS.find((x) => x.id === corpo), m = MAOS.find((x) => x.id === mao);
  const cfg = { ...P.DEFAULT_CONFIG, ...c.cfg, ...m.cfg };
  const p = P.createCharacter(cfg), medidor = weaponMeter(p);
  const casos = [], maos = {};
  let quadros = 0;
  for (const nome of clipes || Object.keys(p.clips)) {
    const clipe = p.clips[nome]; if (!clipe) continue;
    const r = measureWeaponClip(p, clipe, medidor);
    quadros += r.chao.depths.length;
    for (const parte of RULE_PARTS) {
      const v = r[parte];
      if (!v.contact && !(v.depth > 0)) continue;
      casos.push({ arma: mao, corpo, clipe: nome, parte, quadro: v.frame, quadros: v.depths.length, profundidade: Math.round(v.depth * 100) / 100,
        contato: v.contact, seguidos: v.longest, de: v.from, parado: v.held, fundo: v.deep, demorado: v.lasting, ok: v.ok });
    }
    const g = pegada(p, clipe); if (g) maos[nome] = g;
  }
  p.dispose();
  return { corpo, mao, casos, maos, quadros };
}
// armas de duas mãos: maior distância entre o centro do punho esquerdo e a pegada secundária do arquétipo (voxels)
function pegada(p, clipe) {
  const malha = p.group.getObjectByName('ArmaD')?.children.find((o) => o.isMesh && o.userData.archetype);
  const arq = malha && A.ARCHETYPES[malha.userData.archetype];
  if (!arq || arq.hands !== 'both' || !arq.secondaryGrip) return null;
  const ante = p.group.getObjectByName('AntebracoE'), punho = A.fistCenter(ante);
  const g = new THREE.Vector3(...arq.secondaryGrip).multiplyScalar(VOXEL), a = new THREE.Vector3(), b = new THREE.Vector3();
  const mixer = new THREE.AnimationMixer(p.group); mixer.clipAction(clipe).play();
  let max = 0, quadro = 0;
  for (let f = 0; f <= clipe.duration * RULE_FPS; f++) {
    mixer.setTime(Math.min(f / RULE_FPS, clipe.duration - 1e-6)); p.group.updateMatrixWorld(true);
    const d = a.copy(g).applyMatrix4(malha.matrixWorld).distanceTo(b.copy(punho).applyMatrix4(ante.matrixWorld)) / VOXEL;
    if (d > max) { max = d; quadro = f; }
  }
  mixer.stopAllAction(); mixer.uncacheRoot(p.group);
  return { max, quadro };
}

if (isMainThread) await principal();
else parentPort.on('message', (t) => parentPort.postMessage(medir(t)));

// ---------- programa principal ----------
async function principal() {
  const args = lerArgs(), t0 = performance.now();
  const escolher = (lista, arg, nome) => {
    if (!arg) return lista;
    const ids = String(arg).split(','), falta = ids.filter((i) => !lista.some((x) => x.id === i));
    if (falta.length) { console.error(`${nome} desconhecido: ${falta.join(', ')} (há: ${lista.map((x) => x.id).join(', ')})`); process.exit(2); }
    return lista.filter((x) => ids.includes(x.id));
  };
  const corpos = escolher(args.rapido ? CORPOS.filter((c, i) => i % 3 === 0 || c.id.startsWith('raca:')) : CORPOS, args.corpos, 'corpo');
  const maos = escolher(MAOS, args.arma, 'arma');
  const clipes = args.clipe ? String(args.clipe).split(',') : null;
  const completa = corpos.length === CORPOS.length && maos.length === MAOS.length && !clipes;
  if (args['gravar-excecoes'] && !completa) { console.error('--gravar-excecoes exige a medição completa (sem --arma, --corpos, --clipe, --rapido)'); process.exit(2); }

  const tarefas = maos.flatMap((m) => corpos.map((c) => ({ mao: m.id, corpo: c.id, clipes })));
  const total = tarefas.length, resultados = [];
  const n = Math.min(total, Number(args.processos) || Math.max(1, Math.min(8, os.availableParallelism() >> 1)));
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, erro) => {
    const w = new Worker(fileURLToPath(import.meta.url));
    const proxima = () => { const t = tarefas.shift(); if (t) w.postMessage(t); else { w.terminate(); ok(); } };
    w.on('message', (r) => { resultados.push(r); proxima(); });
    w.on('error', erro);
    proxima();
  })));
  if (resultados.length !== total) throw new Error('medição incompleta');

  const ordem = (r) => MAOS.findIndex((m) => m.id === r.mao) * 1000 + CORPOS.findIndex((c) => c.id === r.corpo);
  resultados.sort((a, b) => ordem(a) - ordem(b));
  const casos = resultados.flatMap((r) => r.casos), fora = casos.filter((c) => !c.ok);
  const quadros = resultados.reduce((s, r) => s + r.quadros, 0);

  // resumo por arma: o pior de cada parte
  const NOME = { cabeca: 'cabeça', tronco: 'tronco', chao: 'chão' };
  console.log(`Profundidade da arma desenhada dentro de cada parte (voxels): pior caso por arma; '!' = fora da margem\n`);
  console.log('arma'.padEnd(18) + RULE_PARTS.map((p) => NOME[p].padEnd(44)).join('') + 'punho esq. × pegada (informativo)');
  for (const m of maos) {
    let l = m.id.padEnd(18);
    for (const parte of RULE_PARTS) {
      const s = casos.filter((c) => c.arma === m.id && c.parte === parte), pior = s.sort((a, b) => a.ok - b.ok || b.profundidade - a.profundidade)[0];
      l += (pior ? `${pior.profundidade.toFixed(2)}${pior.ok ? ' ' : '!'} ${pior.corpo} ${pior.clipe}@${pior.quadro}` : '—').padEnd(44);
    }
    let g = null;
    for (const r of resultados) if (r.mao === m.id) for (const [c, v] of Object.entries(r.maos)) if (!g || v.max > g.max) g = { ...v, onde: `${r.corpo} ${c}@${v.quadro}` };
    console.log(l + (g ? `${g.max.toFixed(2)} ${g.onde}` : ''));
  }
  const isolados = casos.filter((c) => c.ok && c.contato);
  console.log(`\nRegra: até ${MAX_DEPTH} voxel dentro da cabeça, do tronco ou do chão, em trechos de no máximo ${ISOLATED_FRAMES} quadros seguidos (${ISOLATED_FRAMES / RULE_FPS} s); contato = mais de ${CONTACT} voxel.`);
  console.log(`${corpos.length} corpos × ${maos.length} configurações de mão, ${quadros} quadros, ${n} processos; ${formatarTempo(performance.now() - t0)}`);
  console.log(`${isolados.length} caso(s) com contato isolado, dentro da margem`);

  // fora da margem: conhecido (em colisao_armas_excecoes.json, e não pior do que lá) ou novo
  const chave = (c) => [c.arma, c.corpo, c.clipe, c.parte].join('|');
  const conhecidas = new Map((fs.existsSync(EXCECOES) ? JSON.parse(fs.readFileSync(EXCECOES, 'utf8')).casos : []).map((c) => [chave(c), c]));
  const jaVista = (c) => { const k = conhecidas.get(chave(c)); return k && c.profundidade <= k.profundidade + 0.05 && c.seguidos <= k.seguidos; };
  const novas = fora.filter((c) => !jaVista(c));
  if (args.json) fs.writeFileSync(path.resolve(RAIZ, args.json), JSON.stringify({ casos, quadros }, null, 1) + '\n');
  if (args['gravar-excecoes']) {
    const lista = fora.map(({ ok, ...c }) => c);
    const configs = (l) => JSON.stringify(Object.fromEntries(l.map((x) => [x.id, x.cfg])));   // para a página montar o personagem
    fs.writeFileSync(EXCECOES, '{\n "regra": ' + JSON.stringify({ profundidadeMaxima: MAX_DEPTH, contato: CONTACT, quadrosIsolados: ISOLATED_FRAMES, fps: RULE_FPS })
      + ',\n "corpos": ' + configs(CORPOS) + ',\n "armas": ' + configs(MAOS) + ',\n "casos": [\n' + lista.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n ]\n}\n');
    console.log(`${lista.length} exceção(ões) gravada(s) em testes/colisao_armas_excecoes.json`);
  }
  if (!fora.length) { console.log('\nOK: tudo na margem.'); return; }
  console.error(`\n${fora.length} caso(s) FORA DA MARGEM (${fora.length - novas.length} conhecido(s), ${novas.length} novo(s) ou pior(es)):`);
  for (const c of fora.sort((a, b) => b.profundidade - a.profundidade)) {
    const motivo = [c.fundo && `mais de ${MAX_DEPTH} voxel`, c.demorado && (c.parado ? 'fica na pose final' : `${c.seguidos} quadros seguidos`)].filter(Boolean).join(', ');
    console.error(` ${jaVista(c) ? 'conhecido' : 'NOVO     '} ${c.arma.padEnd(17)} ${c.corpo.padEnd(22)} ${c.clipe.padEnd(9)} ${NOME[c.parte].padEnd(7)} ${c.profundidade.toFixed(2).padStart(5)} voxel @${String(c.quadro).padEnd(3)} contato em ${c.contato}/${c.quadros} quadros (${motivo})`);
  }
  if (!args.informativo && !(args['so-novas'] && !novas.length)) process.exit(1);
}
