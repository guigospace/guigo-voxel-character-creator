// bateria.mjs — a bateria completa: todos os `testar*` e `colisao*` do package.json, com partes ao mesmo tempo.
//
//   npm run testar:tudo            [-- --processos 8] [--sem testar:glb,colisao:armas]
//
// Um teste novo no package.json entra sozinho. Usa até 8 processos no total e deixa 4 núcleos livres. Falha se qualquer
// parte falhar, e mostra quais e a saída delas. `colisao:armas` roda com --so-novas: as exceções já conhecidas
// (colisao_armas_excecoes.json) não contam, só as novas ou piores. `testar:glb` precisa do Blender.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lerArgs, RAIZ } from './comum.mjs';
import { rodar } from './paralelo.mjs';

const args = lerArgs(), sem = new Set(args.sem ? String(args.sem).split(',') : []);
const processos = Number(args.processos) || Math.max(1, Math.min(8, os.availableParallelism() - 4)), metade = Math.max(1, processos >> 1);
const { scripts } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'));
process.chdir(RAIZ);

// os que se dividem sozinhos (aceitam --processos); os outros usam um núcleo. A ordem é a de começar: os longos antes
const DIVIDEM = ['colisao_armas', 'detalhe', 'montarias', 'troca', 'luta', 'gestos', 'colisao', 'colisao_acoes', 'multidao', 'acoes'];
const partes = [];
for (const [nome, comando] of Object.entries(scripts)) {
  if (!/^(testar|colisao)(:|$)/.test(nome) || ['testar:tudo', 'testar:rapido'].includes(nome) || sem.has(nome)) continue;
  const passos = comando.split('&&').map((c) => c.trim().split(/\s+/));
  for (const [prog, ...resto] of passos) {
    const a = prog === 'node' ? resto : prog === 'tsc' ? ['node_modules/typescript/bin/tsc', ...resto] : null;
    if (!a) { console.error(`bateria: não sei rodar "${prog}" (${nome})`); process.exit(2); }
    const arq = path.basename(a[0], '.mjs'), ordem = DIVIDEM.indexOf(arq), divide = ordem >= 0;
    if (arq === 'colisao_armas') a.push('--so-novas');
    partes.push({ nome: passos.length > 1 ? arq : nome, args: divide ? [...a, '--processos', String(metade)] : a, peso: divide ? metade : 1, ordem: divide ? ordem : 0.5 });
  }
}
partes.sort((a, b) => a.ordem - b.ordem);
console.log(`${partes.length} partes, até ${processos} processos${sem.size ? `; FORA desta vez: ${[...sem].join(', ')}` : ''}`);
if ((await rodar(partes, processos)).length) process.exit(1);
