// gerar_todos.mjs — gera todas as combinações e falha se algo lançar erro, tiver NaN/Infinity
// nos atributos, ou se alguma malha ficar vazia. Não compara com instantâneo (isso é instantaneo.mjs).
//
//   node testes_base/gerar_todos.mjs [--lib <pasta>] [--cenario <pasta>]

import { lerArgs, carregar, malhasDe, caminhoDe, formatarTempo } from './comum.mjs';
import { casosMotor, casosInstancias, casosCenario, casosPersonagem, casosAnimacao, CLIPES } from './casos.mjs';

const args = lerArgs();
const M = await carregar(args);
const { P, O, THREE } = M;
const t0 = performance.now();
const falhas = [], avisos = [];
const falha = (id, msg) => falhas.push(`${id}: ${msg}`);

function finito(arr) { for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) return false; return true; }

function verificarMalha(id, raiz, m) {
  const nome = caminhoDe(m, raiz) || m.name;
  const g = m.geometry, pos = g.getAttribute('position');
  if (!pos || pos.count === 0) return falha(id, `malha vazia (sem vértices): ${nome}`);
  if (!g.index || g.index.count === 0) return falha(id, `malha sem índices: ${nome}`);
  for (const a of ['position', 'normal', 'color']) {
    const at = g.getAttribute(a);
    if (!at) { falha(id, `${nome}: falta o atributo ${a}`); continue; }
    if (!finito(at.array)) falha(id, `${nome}: NaN/Infinity em ${a}`);
    if (at.count !== pos.count) falha(id, `${nome}: ${a}.count != position.count`);
  }
  let max = 0; const ia = g.index.array; for (let i = 0; i < ia.length; i++) if (ia[i] > max) max = ia[i];
  if (max >= pos.count) falha(id, `${nome}: índice ${max} fora dos ${pos.count} vértices`);
  if (g.index.count % 3) falha(id, `${nome}: número de índices não é múltiplo de 3`);
  const bb = g.boundingBox || (g.computeBoundingBox(), g.boundingBox);
  if (!bb || !finito(bb.min.toArray()) || !finito(bb.max.toArray())) falha(id, `${nome}: caixa limite inválida`);
}
function verificarObjeto(id, raiz) {
  let n = 0;
  raiz.updateMatrixWorld(true);
  for (const m of malhasDe(raiz)) { n++; verificarMalha(id, raiz, m); }
  if (!n) falha(id, 'nenhuma malha no objeto');
  raiz.traverse((o) => { if (!finito(o.position.toArray()) || !finito(o.quaternion.toArray())) falha(id, `transformação inválida em ${o.name}`); });
}
function verificarClipes(id, p) {
  for (const c of CLIPES) {
    const clipe = p.clipes[c];
    if (!clipe) { falha(id, `clipe ${c} ausente`); continue; }
    if (!(clipe.duration > 0)) falha(id, `clipe ${c} com duração inválida`);
    for (const t of clipe.tracks) {
      if (!finito(t.times) || !finito(t.values)) falha(id, `clipe ${c}, track ${t.name}: NaN/Infinity`);
      const alvo = t.name.split('.')[0];
      if (!p.grupo.getObjectByName(alvo)) falha(id, `clipe ${c}: track aponta para osso inexistente "${alvo}"`);
    }
  }
}

const resumo = [];
function rodar(rotulo, casos, fn) {
  const t = performance.now(); let ok = 0;
  for (const c of casos) {
    const antes = falhas.length;
    try { fn(c); } catch (e) { falha(c.id, 'lançou erro: ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)); }
    if (falhas.length === antes) ok++;
  }
  resumo.push(`${rotulo.padEnd(18)} ${String(ok).padStart(5)}/${casos.length} ok  (${formatarTempo(performance.now() - t)})`);
}

// motor: só precisa executar sem erro (a geometria vazia lança de propósito no caso 'geometria-vazia')
if (args.motor) rodar('motor', [...casosMotor(M), ...casosInstancias(M)], (c) => { const r = c.executar(); if (r && r.erro && !c.id.includes('geometria-vazia')) throw new Error(r.erro); });
// cenário: objetos e níveis
if (args.objetos) rodar('cenario', casosCenario(M), (c) => {
  if (c.construir) { const m = c.construir(); verificarMalha(c.id, m, m); }
  else {
    const r = c.executar();
    for (const [k, v] of Object.entries(r)) if (v && v.erro) avisos.push(`${c.id} (${k}): ${v.erro} — nível reduzido sem voxels; comportamento do código original`);
  }
});
// personagens
rodar('personagem', casosPersonagem(M), (c) => {
  const p = c.construir();
  verificarObjeto(c.id, p.grupo); verificarClipes(c.id, p);
  if (!Number.isFinite(p.alturaMetros)) falha(c.id, 'alturaMetros inválida');
  if (!p.grupo.getObjectByName('Quadril/Tronco'.split('/')[0])) falha(c.id, 'sem Quadril');
});
// animações em todos os conjuntos de ossos
rodar('animacao', casosAnimacao(M), (c) => {
  const p = c.construir(); verificarClipes(c.id, p);
  const mixer = new THREE.AnimationMixer(p.grupo);
  for (const nome of CLIPES) { const a = mixer.clipAction(p.clipes[nome]); a.play(); mixer.update(0.05); a.stop(); }
  p.grupo.updateMatrixWorld(true);
  p.grupo.traverse((o) => { if (!Number.isFinite(o.matrixWorld.elements[13])) falha(c.id, `matriz inválida em ${o.name} após o mixer`); });
});

// normalizar() com configuração antiga
{
  const t = performance.now(); const antes = falhas.length;
  try {
    const n = P.normalizar({ roupa: 'cavaleiro', corRoupa1: 'AA0000', corRoupa2: '0000AA' });
    if (n.superior !== 'armadura' || n.corSuperior1 !== 'AA0000' || n.corSuperior2 !== '0000AA') falha('normalizar:antiga', `não converteu: ${JSON.stringify({ s: n.superior, c1: n.corSuperior1, c2: n.corSuperior2 })}`);
    if (n.inferior !== 'armadura' || n.sapatos !== 'botasMetal' || n.cabeca !== 'elmo') falha('normalizar:antiga', 'partes do conjunto não aplicadas');
    const c = P.normalizar({ roupa: 'cacador' });
    if (!c.acessorios.includes('aljava')) falha('normalizar:antiga', 'aljava do caçador não adicionada');
    const novo = P.normalizar({ roupa: 'mago', superior: 'camisa' });   // com 'superior' presente a roupa antiga é ignorada
    if (novo.superior !== 'camisa') falha('normalizar:antiga', 'config nova foi sobrescrita pela antiga');
    P.criarPersonagem({ roupa: 'mago', corRoupa1: 'AA0000', corRoupa2: '0000AA' });
    if (P.normalizar().superior !== P.PADRAO.superior) falha('normalizar:antiga', 'normalizar() sem argumento deveria dar PADRAO');
  } catch (e) { falha('normalizar:antiga', 'lançou erro: ' + e.message); }
  resumo.push(`${'normalizar antigo'.padEnd(18)} ${falhas.length === antes ? '    1/1' : '    0/1'} ok  (${formatarTempo(performance.now() - t)})`);
}
// criarPersonagem com { assar: 0.04 }
{
  const antes = falhas.length;
  try {
    const p = P.criarPersonagem({ ...P.PADRAO }, { assar: 0.04 }), q = P.criarPersonagem({ ...P.PADRAO });
    verificarObjeto('assar', p.grupo);
    const a = [...malhasDe(p.grupo)].reduce((s, m) => s + m.geometry.getAttribute('position').count, 0);
    const b = [...malhasDe(q.grupo)].reduce((s, m) => s + m.geometry.getAttribute('position').count, 0);
    if (a <= b) falha('assar', `esperava mais vértices com assar (sem juntar faces): ${a} <= ${b}`);
  } catch (e) { falha('assar', 'lançou erro: ' + e.message); }
  resumo.push(`${'criarPersonagem assar'.padEnd(18)} ${falhas.length === antes ? '    1/1' : '    0/1'} ok`);
}

console.log(resumo.join('\n'));
for (const a of avisos) console.log('AVISO:', a);
if (falhas.length) {
  console.error(`\nFALHOU: ${falhas.length} problema(s) em ${formatarTempo(performance.now() - t0)}`);
  falhas.slice(0, 40).forEach((f) => console.error(' -', f));
  process.exit(1);
}
console.log(`\nOK: tudo gerado sem erros, NaN/Infinity ou malhas vazias em ${formatarTempo(performance.now() - t0)}`);
