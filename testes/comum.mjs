// comum.mjs — utilidades compartilhadas pela suíte de testes de linha de base.
//
// Módulos de pastas sem package.json usam `import` mas não há package.json com
// "type":"module". Em vez de alterá-los, este arquivo reexecuta o script atual com
// `node --experimental-default-type=module`, que trata .js sem package.json como módulo ES.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const FLAG = '--experimental-default-type=module';
if (!process.execArgv.includes(FLAG) && !process.env.AVENTUREIRA_TESTE_FILHO) {
  const r = spawnSync(process.execPath, ['--no-warnings', FLAG, ...process.execArgv, ...process.argv.slice(1)],
    { stdio: 'inherit', env: { ...process.env, AVENTUREIRA_TESTE_FILHO: '1' } });
  process.exit(r.status ?? 1);
}

export const PASTA_TESTES = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(PASTA_TESTES, '..');

// ---------- argumentos ----------
export function lerArgs(argv = process.argv.slice(2)) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const s = argv[i];
    if (!s.startsWith('--')) { a._.push(s); continue; }
    const k = s.slice(2);
    const prox = argv[i + 1];
    if (prox === undefined || prox.startsWith('--')) a[k] = true; else { a[k] = prox; i++; }
  }
  return a;
}

// ---------- carregar os módulos do projeto ----------
// Padrão: o motor instalado (node_modules/guigo-voxel-engine/src/index.js) e o personagem em src/index.js.
// --lib <pasta> → <pasta>/voxel.js e <pasta>/personagem.js (ex.: uma cópia antiga de um arquivo só)
// Para estruturas fora do padrão: --voxel e --personagem apontam direto para os arquivos.
// Os objetos de cenário (--objetos <arquivo>) são opcionais: no repositório do motor eles têm testes próprios.
export async function carregar(args) {
  const lib = args.lib ? path.resolve(RAIZ, args.lib) : null;
  const arq = {
    voxel: path.resolve(RAIZ, args.voxel || (lib ? path.join(lib, 'voxel.js') : 'node_modules/guigo-voxel-engine/src/index.js')),
    personagem: path.resolve(RAIZ, args.personagem || (lib ? path.join(lib, 'personagem.js') : 'src/index.js')),
    objetos: args.objetos ? path.resolve(RAIZ, args.objetos) : null,
  };
  const imp = (f) => import(pathToFileURL(f).href);
  const [V, P, O, THREE] = await Promise.all([imp(arq.voxel), imp(arq.personagem), arq.objetos ? imp(arq.objetos) : null, import('three')]);
  return { V, P, O, THREE, arq };
}

// ---------- hashes ----------
const sha1 = (buf) => createHash('sha1').update(buf).digest('hex');
export const hashTexto = (s) => sha1(Buffer.from(String(s)));
const curto = (h) => h.slice(0, 12);

function hashAtributo(attr) {
  if (!attr) return 'nulo';
  const arr = attr.array;
  // normaliza para Float32 (atributos) para não depender do tipo exato do contêiner
  const f = arr instanceof Float32Array ? arr : Float32Array.from(arr);
  return curto(sha1(Buffer.from(f.buffer, f.byteOffset, f.byteLength)));
}
function hashIndice(idx) {
  if (!idx) return 'nulo';
  const u = Uint32Array.from(idx.array);   // Uint16 e Uint32 dão o mesmo hash
  return curto(sha1(Buffer.from(u.buffer, u.byteOffset, u.byteLength)));
}

// Resumo compacto de uma BufferGeometry: "vértices:índices:pos:nor:cor:idx:grupos"
export function resumoGeometria(geo) {
  const pos = geo.getAttribute('position'), idx = geo.index;
  const grupos = curto(hashTexto(JSON.stringify(geo.groups || [])));
  return [pos ? pos.count : 0, idx ? idx.count : 0, hashAtributo(pos), hashAtributo(geo.getAttribute('normal')),
    hashAtributo(geo.getAttribute('color')), hashIndice(idx), grupos].join(':');
}
export const CAMPOS_RESUMO = ['vertices', 'indices', 'position', 'normal', 'color', 'index', 'grupos'];

// Percorre o grafo e devolve { malhas: {caminho: resumo}, nos: hash das transformações }.
// Malhas sem nome são identificadas por 'malha0', 'malha1'… na ordem entre irmãs.
export function resumoObjeto(raiz) {
  const malhas = {}, linhas = [];
  raiz.updateMatrixWorld(true);
  const visita = (no, caminho) => {
    let n = 0;
    for (const f of no.children) {
      let nome = f.name || (f.isMesh ? 'malha' + (n++) : 'no');
      const c = caminho ? caminho + '/' + nome : nome;
      if (f.isMesh) malhas[c] = resumoGeometria(f.geometry);
      linhas.push(c + ' p=' + f.position.toArray().join(',') + ' q=' + f.quaternion.toArray().join(',') + ' s=' + f.scale.toArray().join(','));
      visita(f, c);
    }
  };
  visita(raiz, '');
  return { malhas, nos: curto(hashTexto(linhas.join('\n'))) };
}

// Resumo de um clipe: hash total + um hash por track
export function resumoClipe(clipe) {
  const tracks = {};
  const todos = [clipe.name, clipe.duration];
  for (const t of clipe.tracks) {
    const h = curto(hashTexto(JSON.stringify([t.name, t.constructor.name, Array.from(t.times), Array.from(t.values)])));
    tracks[t.name] = h; todos.push(t.name, h);
  }
  return { hash: curto(hashTexto(JSON.stringify(todos))), duracao: clipe.duration, tracks };
}

export function resumoNumeros(obj) { return curto(hashTexto(JSON.stringify(obj))); }

// ---------- varredura de malhas (para gerar_todos e colisão) ----------
export function* malhasDe(raiz) {
  const pilha = [raiz];
  while (pilha.length) { const o = pilha.pop(); if (o.isMesh) yield o; for (const f of o.children) pilha.push(f); }
}
export function caminhoDe(no, raiz) {
  const p = [];
  for (let o = no; o && o !== raiz; o = o.parent) p.unshift(o.name || (o.isMesh ? 'malha' : 'no'));
  return p.join('/');
}

export function formatarTempo(ms) { return ms < 1000 ? ms.toFixed(0) + ' ms' : (ms / 1000).toFixed(1) + ' s'; }

// ---------- valores da configuração: novos (inglês) ↔ antigos (português) ----------
// Os ids dos casos, as chaves de colisao_base.json e os rótulos dos relatórios usam os valores antigos, para
// não mudarem com a tradução da configuração; os argumentos de linha de comando aceitam os dois.
import { LEGACY_VALUES, legacyValue } from '../src/legacyConfig.js';
const ANTIGO = Object.fromEntries(Object.entries(LEGACY_VALUES).map(([campo, t]) => [campo, Object.fromEntries(Object.entries(t).map(([a, n]) => [n, a]))]));
/** Valor antigo de um valor novo: ant('hair', 'ponytail') → 'rabo'. */
export const ant = (campo, v) => ANTIGO[campo]?.[v] ?? v;
/** Valor novo de um valor (antigo ou novo): novo('race', 'anao') → 'dwarf'. */
export const novo = (campo, v) => legacyValue(campo, v);
