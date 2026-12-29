// colisao_acoes.mjs — mede a colisão (braço×cabeça, braço×tronco, perna×tronco, perna×perna) nas
// animações de ação e confere que nenhuma é pior do que o pior caso já aceito na base.
//
//   node testes/colisao_acoes.mjs [--raca humano,elfo] [--todas-alturas] [--clipe Jump,Roll] [--tolerancia 0.1]
//
// Critério: para cada par, a distância mínima do clipe novo não pode ser menor do que a menor
// distância de Idle/Walk/Run/Attack, em qualquer das 7 raças, em testes/colisao_base.json
// (que já tem pares encostando em 0,00 voxel), menos a tolerância (padrão 0,1 voxel: a medição tem
// precisão de meio voxel). Padrão: as 7 raças (cobrem as 3 alturas); --todas-alturas mede cada
// raça nas 3 alturas (demora alguns minutos).

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lerArgs, carregar, RAIZ, formatarTempo, ant, novo } from './comum.mjs';
import { medirPersonagem } from './colisao.mjs';

const VOXEL = 0.025;
const args = lerArgs();
const M = await carregar({ personagem: 'testes/com_acoes.mjs' });
const { P, THREE } = M;
const base = JSON.parse(fs.readFileSync(path.join(RAIZ, 'testes/colisao_base.json'), 'utf8'));
const NOVOS = args.clipe ? String(args.clipe).split(',') : ['Jump', 'Roll', 'DodgeLeft', 'DodgeRight', 'Hit', 'Death', 'PickUp', 'Sit', 'SitChair', 'Prone', 'ProneWalk'];
const tol = Number(args.tolerancia ?? 0.1);

// pior caso aceito de cada par na base: só os clipes de base (as ações também estão na referência, e contá-las aqui
// seria compará-las com elas mesmas)
const DE_BASE = ['Idle', 'Walk', 'Run', 'Attack'];
const pior = {};
for (const pr of Object.values(base.personagens)) for (const n of DE_BASE) for (const [par, v] of Object.entries(pr.clipes[n])) pior[par] = Math.min(pior[par] ?? Infinity, v.min / VOXEL);

const racas = !args.raca || args.raca === 'todas' ? Object.keys(P.RACES) : String(args.raca).split(',').map((r) => novo('race', r));
const t0 = performance.now();
const falhas = [], resumo = {};
for (const r of racas) for (const height of args['todas-alturas'] ? ['short', 'medium', 'tall'] : [null]) {
  const cfg = { ...P.DEFAULT_CONFIG, ...P.RACES[r].config, ...(height ? { height } : {}) };
  const id = `${ant('race', r)}${height ? '/' + ant('height', height) : ''}`;
  const res = medirPersonagem(P.createCharacter(cfg), THREE, { clipes: NOVOS });
  for (const [clipe, pares] of Object.entries(res.clipes)) for (const [par, v] of Object.entries(pares)) {
    const vox = v.min / VOXEL;
    const k = `${clipe} ${par}`;
    if (!resumo[k] || vox < resumo[k].min) resumo[k] = { min: vox, onde: `${id}@${v.quadro}` };
    // sentado no chão as pernas ficam cruzadas: uma encosta na outra
    if (vox < pior[par] - tol && !(clipe === 'Sit' && par === 'pernaD×pernaE')) falhas.push(`${id} ${clipe} ${par}: ${vox.toFixed(2)} voxel < pior da base ${pior[par].toFixed(2)} (quadro ${v.quadro})`);
  }
}
console.log('Pior da base por par (voxels):', Object.entries(pior).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('; '));
console.log('Menor distância dos clipes novos (voxels), entre os personagens medidos:');
for (const [k, v] of Object.entries(resumo)) console.log(' ', k.padEnd(26), v.min.toFixed(2).padStart(6), ' ', v.onde);
console.log(`\n${falhas.length} medição(ões) pior(es) que a base; ${formatarTempo(performance.now() - t0)}`);
if (falhas.length) { falhas.slice(0, 30).forEach((f) => console.error(' -', f)); process.exit(1); }
