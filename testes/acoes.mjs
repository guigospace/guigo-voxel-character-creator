// acoes.mjs — confere as animações de ação (Jump, Roll, Hit, Death, Interact, Sit) de src/animations/actions.js.
//
//   node testes/acoes.mjs [--raca humano,elfo] [--altura baixa,media,alta] [--clipe Jump,Sit] [--verboso]
//
// Para as 7 raças × 3 alturas, toca cada clipe a 60 quadros/s e verifica:
//  - o clipe existe, não tem loop e não tem NaN;
//  - o ponto mais baixo do corpo (todas as malhas, com capa, asas e rabo) nunca fica abaixo do chão
//    (y < -1 voxel falha);
//  - Death e Sit terminam com o corpo apoiado no chão (ponto mais baixo entre -0,5 e +1 voxel);
//  - Jump, Roll, Hit e Interact terminam de pé (ponto mais baixo no chão e Quadril na altura do repouso).
// O módulo é carregado por este teste; quem integra o liga em src/index.js.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lerArgs, carregar, malhasDe, RAIZ, formatarTempo, ant, novo } from './comum.mjs';

const VOXEL = 0.025, FPS = 60;
export const NOVOS = ['Jump', 'Roll', 'Hit', 'Death', 'Interact', 'Sit'];
const FINAL_NO_CHAO = ['Death', 'Sit'];

const args = lerArgs();
const M = await carregar(args);
const { P, THREE } = M;
await import(pathToFileURL(path.resolve(RAIZ, 'src/animations/actions.js')).href);

const racas = !args.raca || args.raca === 'todas' ? Object.keys(P.RACES) : String(args.raca).split(',').map((r) => novo('race', r));
const alturas = args.altura ? String(args.altura).split(',').map((a) => novo('height', a)) : ['short', 'medium', 'tall'];
const clipes = args.clipe ? String(args.clipe).split(',') : NOVOS;

const t0 = performance.now();
const falhas = [];
const linhas = [];

function minimoY(p) {
  p.group.updateMatrixWorld(true);
  let ymin = Infinity;
  for (const m of malhasDe(p.group)) {
    const pos = m.geometry.getAttribute('position').array, e = m.matrixWorld.elements;
    for (let i = 0; i < pos.length; i += 3) {
      const y = e[1] * pos[i] + e[5] * pos[i + 1] + e[9] * pos[i + 2] + e[13];
      if (y < ymin) ymin = y;
    }
  }
  return ymin;
}
function temNaN(grupo) {
  let ruim = false;
  grupo.traverse((o) => { for (const v of [...o.position.toArray(), ...o.quaternion.toArray()]) if (!Number.isFinite(v)) ruim = true; });
  return ruim;
}

for (const raca of racas) for (const altura of alturas) {
  const id = `${ant('race', raca)}/${ant('height', altura)}`;
  const p = P.createCharacter({ ...P.DEFAULT_CONFIG, ...P.RACES[raca].config, height: altura });
  const baseY = p.measurements.leg * VOXEL;
  const quadril = p.group.getObjectByName('Quadril');
  const mixer = new THREE.AnimationMixer(p.group);
  const linha = [id.padEnd(15)];
  for (const nome of clipes) {
    const c = p.clips[nome];
    if (!c) { falhas.push(`${id} ${nome}: clipe ausente`); continue; }
    if (c.userData?.loop !== false) falhas.push(`${id} ${nome}: loop deve ser false`);
    if (!(c.duration > 0)) falhas.push(`${id} ${nome}: duração inválida`);
    const acao = mixer.clipAction(c); acao.setLoop(THREE.LoopOnce, 1); acao.clampWhenFinished = true; acao.play();
    const n = Math.round(c.duration * FPS);
    let pior = Infinity, quadroPior = 0, nan = false, ultimo = 0;
    for (let f = 0; f <= n; f++) {
      mixer.setTime(Math.min(f / FPS, c.duration));
      if (temNaN(p.group)) nan = true;
      const y = minimoY(p);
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
      if (Math.abs(yQuadril - baseY) > 0.5 * VOXEL) falhas.push(`${id} ${nome}: Quadril termina em y=${yQuadril.toFixed(3)} (repouso ${baseY.toFixed(3)})`);
      if (Math.abs(Math.abs(qq.w) - 1) > 1e-3) falhas.push(`${id} ${nome}: Quadril termina girado`);
    }
    linha.push(`${nome} ${(pior / VOXEL).toFixed(1)}/${(ultimo / VOXEL).toFixed(1)}`);
    mixer.stopAllAction(); mixer.uncacheRoot(p.group);
    // volta ao repouso para o próximo clipe
    p.group.traverse((o) => { if (o.name && o.name !== p.group.name) o.quaternion.identity(); });
    quadril.position.set(0, baseY, 0);
  }
  linhas.push(linha.join('  '));
}
console.log('Ponto mais baixo (voxels) durante / no último quadro, por clipe:');
if (args.verboso || falhas.length) console.log(linhas.join('\n'));
console.log(`\n${racas.length * alturas.length} personagens × ${clipes.length} clipes; ${falhas.length} falha(s); ${formatarTempo(performance.now() - t0)}`);
if (falhas.length) { falhas.slice(0, 40).forEach((f) => console.error(' -', f)); process.exit(1); }
