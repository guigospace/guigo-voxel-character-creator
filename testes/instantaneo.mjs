// instantaneo.mjs — grava (--gravar) ou confere (--conferir) os "instantâneos" de geometria e animação.
//
//   node testes_base/instantaneo.mjs --gravar
//   node testes_base/instantaneo.mjs --conferir [--lib <pasta>] [--cenario <pasta>] [--so <categoria>] [--verboso]
//
// Para cada caso é gravado um resumo com hashes sha1 (position, normal, color, index e grupos) de cada
// malha, identificada pelo caminho do nó (ex.: Quadril/Tronco/Cabeca/Rosto). Arquivos em instantaneos/*.json.

import fs from 'node:fs';
import path from 'node:path';
import { lerArgs, carregar, PASTA_TESTES, formatarTempo } from './comum.mjs';
import { casosMotor, casosInstancias, casosCenario, casosPersonagem, casosAnimacao } from './casos.mjs';

const args = lerArgs();
const gravar = !!args.gravar, conferir = !!args.conferir;
if (gravar === conferir) { console.error('Use --gravar OU --conferir.'); process.exit(2); }

const M = await carregar(args);
const pasta = path.join(PASTA_TESTES, args.instantaneos || 'instantaneos');
const categorias = {
  motor: () => [...casosMotor(M), ...casosInstancias(M)],
  cenario: () => casosCenario(M),
  personagem: () => casosPersonagem(M),
  animacao: () => casosAnimacao(M),
};
// Por padrão só personagem e animação; motor e cenário têm testes próprios no repositório do motor.
// Para incluí-los aqui: --so motor,cenario,personagem,animacao (cenario exige --objetos <arquivo>).
const so = args.so ? String(args.so).split(',') : ['personagem', 'animacao'];

const t0 = performance.now();
let falhas = 0, total = 0;
const relatorio = [];

for (const cat of so) {
  const casos = categorias[cat]();
  const t1 = performance.now();
  const obtido = {};
  for (const c of casos) {
    try { obtido[c.id] = c.executar(); }
    catch (e) { obtido[c.id] = { ERRO: String(e && e.stack || e).split('\n').slice(0, 3).join(' | ') }; }
  }
  total += casos.length;
  const arquivo = path.join(pasta, cat + '.json');
  if (gravar) {
    fs.mkdirSync(pasta, { recursive: true });
    const erros = Object.entries(obtido).filter(([, v]) => v && v.ERRO);
    if (erros.length) { console.error(`[${cat}] ${erros.length} caso(s) com erro — nada gravado:`); erros.slice(0, 5).forEach(([k, v]) => console.error('  ', k, v.ERRO)); process.exit(1); }
    fs.writeFileSync(arquivo, JSON.stringify({ categoria: cat, casos: obtido }, null, 0).replace(/},"/g, '},\n"') + '\n');
    const kb = (fs.statSync(arquivo).size / 1024).toFixed(0);
    relatorio.push(`${cat.padEnd(11)} ${String(casos.length).padStart(5)} casos gravados (${kb} KB) em ${formatarTempo(performance.now() - t1)}`);
  } else {
    if (!fs.existsSync(arquivo)) { console.error(`[${cat}] instantâneo ausente: ${arquivo}`); falhas++; continue; }
    const ref = JSON.parse(fs.readFileSync(arquivo, 'utf8')).casos;
    const dif = [];
    for (const [id, v] of Object.entries(obtido)) {
      if (!(id in ref)) { dif.push(`${id}: caso novo (não está no instantâneo)`); continue; }
      const d = comparar(ref[id], v, '');
      if (d.length) dif.push(`${id}:\n      ` + d.slice(0, args.verboso ? 50 : 4).join('\n      ') + (d.length > 4 && !args.verboso ? `\n      … (+${d.length - 4})` : ''));
    }
    for (const id of Object.keys(ref)) if (!(id in obtido)) dif.push(`${id}: caso do instantâneo não gerado agora`);
    falhas += dif.length;
    relatorio.push(`${cat.padEnd(11)} ${String(casos.length).padStart(5)} casos, ${dif.length ? dif.length + ' DIFERENÇA(S)' : 'ok'} em ${formatarTempo(performance.now() - t1)}`);
    if (dif.length) { console.error(`[${cat}] diferenças:`); dif.slice(0, args.verboso ? 200 : 20).forEach((s) => console.error('  -', s)); if (dif.length > 20 && !args.verboso) console.error(`  … e mais ${dif.length - 20}`); }
  }
}
console.log(relatorio.join('\n'));
console.log(`${gravar ? 'GRAVADO' : falhas ? 'FALHOU' : 'OK'}: ${total} casos em ${formatarTempo(performance.now() - t0)}`);
process.exit(falhas ? 1 : 0);

// Comparação recursiva; devolve linhas legíveis com o caminho da diferença.
function comparar(a, b, caminho) {
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const out = [];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const c = caminho ? caminho + '.' + k : k;
      if (!(k in a)) out.push(`${c}: não existia no instantâneo`);
      else if (!(k in b)) out.push(`${c}: sumiu`);
      else out.push(...comparar(a[k], b[k], c));
    }
    return out;
  }
  if (a === b) return [];
  if (typeof a === 'string' && typeof b === 'string' && a.split(':').length === 7) {
    const nomes = ['vertices', 'indices', 'position', 'normal', 'color', 'index', 'grupos'], x = a.split(':'), y = b.split(':');
    return [`${caminho}: mudou ${nomes.filter((_, i) => x[i] !== y[i]).join(', ')} (${x[0]}v→${y[0]}v)`];
  }
  return [`${caminho}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`];
}
