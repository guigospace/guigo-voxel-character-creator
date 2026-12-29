// acoes.mjs — confere as animações de ação (Jump, Roll, DodgeLeft, DodgeRight, Hit, Death, PickUp, Sit, SitChair, Prone) de src/animations/actions.js.
//
//   node testes/acoes.mjs [--raca humano,elfo] [--altura baixa,media,alta] [--clipe Jump,Sit] [--verboso] [--processos 8]
//
// Para as 7 raças × 3 alturas, toca cada clipe a 60 quadros/s e verifica:
//  - o clipe existe, não tem loop (só o ProneWalk tem) e não tem NaN;
//  - o ponto mais baixo do corpo (todas as malhas, com capa, asas e rabo) nunca fica abaixo do chão
//    (y < -1 voxel falha);
//  - Death, Sit e Prone terminam com o corpo apoiado no chão (ponto mais baixo entre -0,5 e +1 voxel);
//  - Jump, Roll, Dodge*, Hit e PickUp terminam de pé, e SitChair com o Quadril no assento (ponto mais baixo no chão e Quadril na altura do repouso).
// Saias (uma peça em sino no Quadril, src/skirt.js; as pernas são limitadas ao que cabe nela): para as 9 saias ×
// humano, anão, fada e orc × 3 alturas, em todos os clipes (os de base e os de ação), a 60 quadros/s:
//  - perna × saia: a perna não sai da saia entre a barra e a cintura (createSkirtMeter; tolerância de 1/4 de voxel,
//    entre duas chaves limitadas a perna pode passar um pouco do limite);
//  - a saia não atravessa o chão mais que 1 voxel.
//   node testes/acoes.mjs [--saia shortSkirt,longSkirt] [--sem-saias]
// O módulo é carregado por este teste; quem integra o liga em src/index.js.

import { isMainThread } from 'node:worker_threads';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lowestPoint, hasNaN, createSkirtMeter } from '../src/validation.js';
import { lerArgs, carregar, RAIZ, formatarTempo, ant, novo } from './comum.mjs';
import { atender, dividir } from './paralelo.mjs';

const VOXEL = 0.025, FPS = 60;
export const NOVOS = ['Jump', 'Roll', 'DodgeLeft', 'DodgeRight', 'Hit', 'Death', 'PickUp', 'Sit', 'SitChair', 'Prone', 'ProneWalk'];
const FINAL_NO_CHAO = ['Death', 'Sit', 'Prone', 'ProneWalk'];

const args = lerArgs();
const M = await carregar(args);
const { P, THREE } = M;
await import(pathToFileURL(path.resolve(RAIZ, 'src/animations/actions.js')).href);

const racas = !args.raca || args.raca === 'todas' ? Object.keys(P.RACES) : String(args.raca).split(',').map((r) => novo('race', r));
const alturas = args.altura ? String(args.altura).split(',').map((a) => novo('height', a)) : ['short', 'medium', 'tall'];
const clipes = args.clipe ? String(args.clipe).split(',') : NOVOS;

/** Um corpo em todas as ações: { falhas, linha }. */
function medirAcoes({ raca, altura }) {
  const falhas = [];
  const id = `${ant('race', raca)}/${ant('height', altura)}`;
  const p = P.createCharacter({ ...P.DEFAULT_CONFIG, ...P.RACES[raca].config, height: altura });
  const baseY = p.measurements.leg * VOXEL;
  const quadril = p.group.getObjectByName('Quadril');
  const mixer = new THREE.AnimationMixer(p.group);
  const linha = [id.padEnd(15)];
  for (const nome of clipes) {
    const c = p.clips[nome];
    if (!c) { falhas.push(`${id} ${nome}: clipe ausente`); continue; }
    if ((c.userData?.loop !== false) !== (nome === 'ProneWalk')) falhas.push(`${id} ${nome}: loop deve ser ${nome === 'ProneWalk'}`);
    if (!(c.duration > 0)) falhas.push(`${id} ${nome}: duração inválida`);
    const acao = mixer.clipAction(c); acao.setLoop(THREE.LoopOnce, 1); acao.clampWhenFinished = true; acao.play();
    const n = Math.round(c.duration * FPS);
    let pior = Infinity, quadroPior = 0, nan = false, ultimo = 0;
    for (let f = 0; f <= n; f++) {
      mixer.setTime(Math.min(f / FPS, c.duration));
      if (hasNaN(p.group)) nan = true;
      const y = lowestPoint(p);
      if (y < pior) { pior = y; quadroPior = f; }
      ultimo = y;
    }
    const yQuadril = quadril.position.y, qq = quadril.quaternion;
    if (nan) falhas.push(`${id} ${nome}: NaN em transformação`);
    if (!Number.isFinite(pior)) falhas.push(`${id} ${nome}: ponto mais baixo inválido`);
    if (pior < -VOXEL) falhas.push(`${id} ${nome}: atravessa o chão ${(pior / VOXEL).toFixed(2)} voxel (quadro ${quadroPior})`);
    if (FINAL_NO_CHAO.includes(nome)) {
      if (ultimo < -0.5 * VOXEL || ultimo > VOXEL) falhas.push(`${id} ${nome}: pose final fora do chão (${(ultimo / VOXEL).toFixed(2)} voxel)`);
    } else {
      if (Math.abs(ultimo) > 0.5 * VOXEL) falhas.push(`${id} ${nome}: não termina no chão (${(ultimo / VOXEL).toFixed(2)} voxel)`);
      if (nome === 'SitChair') { const s = c.userData.seat, alto = yQuadril - s?.height; if (!(alto > 0.5 * VOXEL && alto < 5 * VOXEL && Math.abs(quadril.position.z + s.back) < 1e-3 && s.back > s.edge)) falhas.push(`${id} ${nome}: assento ${JSON.stringify(s)} longe do Quadril`); }
      else if (Math.abs(yQuadril - baseY) > 0.5 * VOXEL) falhas.push(`${id} ${nome}: Quadril termina em y=${yQuadril.toFixed(3)} (repouso ${baseY.toFixed(3)})`);
      if (Math.abs(Math.abs(qq.w) - 1) > 1e-3) falhas.push(`${id} ${nome}: Quadril termina girado`);
    }
    linha.push(`${nome} ${(pior / VOXEL).toFixed(1)}/${(ultimo / VOXEL).toFixed(1)}`);
    mixer.stopAllAction(); mixer.uncacheRoot(p.group);
    // volta ao repouso para o próximo clipe
    p.group.traverse((o) => { if (o.name && o.name !== p.group.name) o.quaternion.identity(); });
    quadril.position.set(0, baseY, 0);
  }
  return { falhas, linha: linha.join('  ') };
}
// ---------------- saias: perna × saia e chão dos painéis ----------------
export const SAIAS = ['shortSkirt', 'loincloth', 'armor', 'ruffledSkirt', 'longSkirt', 'pleatedSkirt', 'layeredSkirt', 'panelSkirt', 'openRobeSkirt'];
/** Uma saia num corpo, em todos os clipes: { falhas, linha }. */
function medirSaia({ saia, raca, altura }) {
    const falhas = [], v = new THREE.Vector3();
    const id = `${saia} ${ant('race', raca)}/${ant('height', altura)}`;
    const p = P.createCharacter({ ...P.DEFAULT_CONFIG, ...P.RACES[raca].config, height: altura, bottom: saia });
    const medidor = createSkirtMeter(p);
    if (!medidor) { falhas.push(`${id}: sem saia`); return { falhas }; }
    const paineis = [];
    p.group.traverse((o) => { if (o.isMesh && o.parent?.name === 'Saia') paineis.push(o); });
    if (paineis.length !== 1) falhas.push(`${id}: ${paineis.length} malhas na saia (esperado 1)`);
    const pior = { saia: -Infinity, chao: Infinity };
    for (const [nome, c] of Object.entries(p.clips)) {
      if (args.clipe && !clipes.includes(nome)) continue;
      const mixer = new THREE.AnimationMixer(p.group);
      mixer.clipAction(c).play();
      let saiaMax = -Infinity, fSaia = 0, chao = Infinity, fChao = 0;
      const n = Math.round(c.duration * FPS);
      for (let f = 0; f <= n; f++) {
        mixer.setTime(Math.min(f / FPS, c.duration));
        p.group.updateMatrixWorld(true);
        const s = medidor.pose();
        if (s.protrusion > saiaMax) { saiaMax = s.protrusion; fSaia = f; }
        for (const m of paineis) {
          const pos = m.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) { const y = v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).y; if (y < chao) { chao = y; fChao = f; } }
        }
      }
      mixer.stopAllAction(); mixer.uncacheRoot(p.group);
      p.group.traverse((o) => { if (o.name && o.name !== p.group.name) o.quaternion.identity(); });
      p.group.getObjectByName('Quadril').position.set(0, p.measurements.leg * VOXEL, 0);
      if (saiaMax > 0.25 * VOXEL + 1e-6) falhas.push(`${id} ${nome}: a perna sai da saia ${(saiaMax / VOXEL).toFixed(2)} voxel (quadro ${fSaia})`);
      if (chao < -VOXEL) falhas.push(`${id} ${nome}: a saia atravessa o chão ${(chao / VOXEL).toFixed(2)} voxel (quadro ${fChao})`);
      pior.saia = Math.max(pior.saia, saiaMax); pior.chao = Math.min(pior.chao, chao);
    }
    return { falhas, linha: `${id.padEnd(28)} perna×saia ${(pior.saia / VOXEL).toFixed(2)}  chão ${(pior.chao / VOXEL).toFixed(2)}` };
}

if (!isMainThread) atender((t) => (t.saia ? medirSaia(t) : medirAcoes(t)));
else {
const t0 = performance.now();
const corpos = racas.flatMap((raca) => alturas.map((altura) => ({ raca, altura })));
const vestidos = args['sem-saias'] ? [] : (args.saia ? String(args.saia).split(',') : SAIAS).flatMap((saia) =>
  (args.raca ? racas : ['human', 'dwarf', 'fairy', 'orc']).flatMap((raca) => alturas.map((altura) => ({ saia, raca, altura }))));
const res = await dividir(import.meta.url, [...corpos, ...vestidos], { processos: args.processos });
const falhas = res.flatMap((r) => r.falhas), linhas = res.slice(0, corpos.length).map((r) => r.linha), linhasSaia = res.slice(corpos.length).map((r) => r.linha).filter(Boolean);
console.log('Ponto mais baixo (voxels) durante / no último quadro, por clipe:');
if (args.verboso || falhas.length) console.log(linhas.join('\n'));
if (linhasSaia.length) console.log('\nSaias — maior saída da perna (voxels, > 0 = fora) e painel mais baixo (voxels), em todos os clipes:\n' + linhasSaia.join('\n'));
console.log(`\n${racas.length * alturas.length} personagens × ${clipes.length} clipes; ${falhas.length} falha(s); ${formatarTempo(performance.now() - t0)}`);
if (falhas.length) { falhas.slice(0, 40).forEach((f) => console.error(' -', f)); process.exit(1); }
}
