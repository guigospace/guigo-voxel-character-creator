#!/usr/bin/env node
// montar.mjs — gera HTML que abre direto do disco (file://) colando módulos JS num único
// <script type="module">. Sem dependências (Node 22+).
//
// Uso:
//   node ferramentas/montar.mjs --modelo <modelo.src.html> --saida <arquivo.html> \
//        --lib <modulo1.js> --lib <modulo2.js> ... [--conferir]
//
// O modelo contém uma linha com o marcador __LIB__; ela é trocada pelos módulos, na ordem
// dos --lib. Em cada módulo são removidas as linhas `import`/`export`:
//   - `import ... from './relativo.js'` (inclusive multilinha) some: os nomes já estão no mesmo escopo;
//   - imports de pacotes (ex.: 'three') ficam, mas só a primeira ocorrência igual (duplicar quebraria);
//   - `export const|let|var|function|class|async function` perde só a palavra `export`;
//   - `export { a, b };` e `export * from '...'` somem; `export default` é erro.
// Comentários de cabeçalho ficam como estão.
//
// --conferir: não escreve; compara a saída com o --saida existente (ignora CRLF/LF) e sai com 1 se diferir.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const MARCADOR = '__LIB__';

function falhar(msg) { console.error('montar: ' + msg); process.exit(2); }

const { values: arg } = parseArgs({
  options: {
    modelo: { type: 'string' }, saida: { type: 'string' },
    lib: { type: 'string', multiple: true }, conferir: { type: 'boolean', default: false },
    colado: { type: 'string', multiple: true },   // pacotes cujos módulos também foram colados (seus imports somem)
  },
});
if (!arg.modelo || !arg.saida || !arg.lib?.length) {
  falhar('uso: node montar.mjs --modelo <modelo.src.html> --saida <arquivo.html> --lib <m1.js> [--lib <m2.js> ...] [--conferir]');
}

const lf = (s) => s.replace(/\r\n/g, '\n');
const ler = (c) => { try { return readFileSync(resolve(c), 'utf8'); } catch (e) { falhar(`não consegui ler ${c}: ${e.message}`); } };

const modelo = ler(arg.modelo);
const eol = modelo.includes('\r\n') ? '\r\n' : '\n';   // a saída segue o fim de linha do modelo
const importsMantidos = new Set();
const colados = new Set(arg.colado || []);
const declaracoes = new Map();                          // nome de topo -> origem

const RE_DECL = /^(?:async\s+function\*?|function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/;

function limpar(texto, origem) {
  let t = lf(texto);
  // import ... from '...';  (pode ocupar várias linhas)  e  import '...';
  t = t.replace(/^import\s+(?:[^'"`;]*?\sfrom\s*)?(['"])([^'"\n]+)\1[ \t]*;?[^\n]*\n?/gm, (linha, _q, spec) => {
    if (/^\.{1,2}\//.test(spec) || colados.has(spec) || [...colados].some((p) => spec.startsWith(p + '/'))) return '';   // já colado
    const chave = linha.trim();
    if (importsMantidos.has(chave)) return '';
    importsMantidos.add(chave);
    return linha;
  });
  t = t.replace(/^export\s+\*\s+from\s[^\n]*\n?/gm, '');
  t = t.replace(/^export\s*\{[^}]*\}[^\n]*\n?/gm, '');
  if (/^export\s+default\b/m.test(t)) falhar(`${origem}: 'export default' não é suportado`);
  t = t.replace(/^export\s+(?=(?:async\s+function|function|class|const|let|var)\b)/gm, '');
  if (/^export\b/m.test(t)) falhar(`${origem}: linha 'export' não reconhecida`);
  return t;
}

function registrar(texto, origem) {
  for (const l of texto.split('\n')) {
    const m = RE_DECL.exec(l);
    if (!m) continue;
    const antes = declaracoes.get(m[1]);
    if (antes && antes !== origem) {
      console.error(`montar: AVISO colisão de nome '${m[1]}': declarado em ${antes} e em ${origem} (mesmo escopo)`);
      colisoes++;
    } else if (!antes) declaracoes.set(m[1], origem);
  }
}
let colisoes = 0;

const blocos = arg.lib.map((c) => {
  const t = limpar(ler(c), c);
  registrar(t, c);
  return t.replace(/\n+$/, '\n');                       // termina com uma única quebra
});
const codigo = blocos.join('\n').replace(/\n$/, '');    // um módulo é separado do outro por uma linha em branco

const linhasModelo = lf(modelo).split('\n');
const idx = linhasModelo.reduce((a, l, i) => (l.trim() === MARCADOR ? [...a, i] : a), []);
if (idx.length !== 1) falhar(`o modelo deve ter exatamente uma linha com ${MARCADOR} (achei ${idx.length})`);
registrar(linhasModelo.filter((_, i) => i !== idx[0]).join('\n').replace(/^import[^\n]*\n/gm, ''), arg.modelo);
linhasModelo[idx[0]] = codigo;
const saida = linhasModelo.join('\n').split('\n').join(eol);

if (arg.conferir) {
  let atual;
  try { atual = lf(readFileSync(resolve(arg.saida), 'utf8')); } catch { falhar(`saída ${arg.saida} não existe`); }
  const novo = lf(saida);
  if (atual === novo) { console.log(`OK: ${arg.saida} é idêntico ao que seria gerado.`); process.exit(colisoes ? 1 : 0); }
  const a = atual.split('\n'), b = novo.split('\n');
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  console.error(`DIFERE: ${arg.saida} (atual ${a.length} linhas, gerado ${b.length}); primeira diferença na linha ${i + 1}:`);
  for (let k = i; k < Math.min(i + 5, Math.max(a.length, b.length)); k++) {
    console.error(`  - ${(a[k] ?? '<fim>').slice(0, 120)}\n  + ${(b[k] ?? '<fim>').slice(0, 120)}`);
  }
  process.exit(1);
}
writeFileSync(resolve(arg.saida), saida);
console.log(`gerado ${arg.saida} (${arg.lib.length} módulos${colisoes ? `, ${colisoes} colisões!` : ''})`);
