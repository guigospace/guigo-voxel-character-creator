// gerar_todos.mjs — gera todas as combinações e falha se algo lançar erro, tiver NaN/Infinity
// nos atributos, ou se alguma malha ficar vazia. Não compara com instantâneo (isso é instantaneo.mjs).
//
//   node testes/gerar_todos.mjs [--lib <pasta>]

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
    const clipe = p.clips[c];
    if (!clipe) { falha(id, `clipe ${c} ausente`); continue; }
    if (!(clipe.duration > 0)) falha(id, `clipe ${c} com duração inválida`);
    for (const t of clipe.tracks) {
      if (!finito(t.times) || !finito(t.values)) falha(id, `clipe ${c}, track ${t.name}: NaN/Infinity`);
      const alvo = t.name.split('.')[0];
      if (!p.group.getObjectByName(alvo)) falha(id, `clipe ${c}: track aponta para osso inexistente "${alvo}"`);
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
  if (c.build) { const m = c.build(); verificarMalha(c.id, m, m); }
  else {
    const r = c.executar();
    for (const [k, v] of Object.entries(r)) if (v && v.erro) avisos.push(`${c.id} (${k}): ${v.erro} — nível reduzido sem voxels; comportamento do código original`);
  }
});
// personagens
rodar('personagem', casosPersonagem(M), (c) => {
  const p = c.build();
  verificarObjeto(c.id, p.group); verificarClipes(c.id, p);
  if (!Number.isFinite(p.heightMeters)) falha(c.id, 'alturaMetros inválida');
  if (!p.group.getObjectByName('Quadril/Tronco'.split('/')[0])) falha(c.id, 'sem Quadril');
});
// animações em todos os conjuntos de ossos
rodar('animacao', casosAnimacao(M), (c) => {
  const p = c.build(); verificarClipes(c.id, p);
  const mixer = new THREE.AnimationMixer(p.group);
  for (const nome of CLIPES) { const a = mixer.clipAction(p.clips[nome]); a.play(); mixer.update(0.05); a.stop(); }
  p.group.updateMatrixWorld(true);
  p.group.traverse((o) => { if (!Number.isFinite(o.matrixWorld.elements[13])) falha(c.id, `matriz inválida em ${o.name} após o mixer`); });
});

// normalize() com configuração antiga
{
  const t = performance.now(); const antes = falhas.length;
  try {
    const n = P.normalize({ roupa: 'cavaleiro', corRoupa1: 'AA0000', corRoupa2: '0000AA' });
    if (n.top !== 'armor' || n.topColor1 !== 'AA0000' || n.topColor2 !== '0000AA') falha('normalizar:antiga', `não converteu: ${JSON.stringify({ s: n.top, c1: n.topColor1, c2: n.topColor2 })}`);
    if (n.bottom !== 'armor' || n.shoes !== 'metalBoots' || n.headwear !== 'helmet') falha('normalizar:antiga', 'partes do conjunto não aplicadas');
    if ('roupa' in n || 'corRoupa1' in n || 'superior' in n) falha('normalizar:antiga', 'sobraram chaves antigas');
    const c = P.normalize({ roupa: 'cacador' });
    if (!c.accessories.includes('quiver')) falha('normalizar:antiga', 'aljava do caçador não adicionada');
    const novo = P.normalize({ roupa: 'mago', superior: 'camisa' });   // com 'superior' presente a roupa antiga é ignorada
    if (novo.top !== 'shirt') falha('normalizar:antiga', 'config nova foi sobrescrita pela antiga');
    P.createCharacter({ roupa: 'mago', corRoupa1: 'AA0000', corRoupa2: '0000AA' });
    if (P.normalize().top !== P.DEFAULT_CONFIG.top) falha('normalizar:antiga', 'normalize() sem argumento deveria dar DEFAULT_CONFIG');
    // formato português (0.1): chaves e valores antigos viram os novos; chave nova presente vence a antiga
    const pt = P.normalize({ cabelo: 'rabo', corCabelo: '112233', altura: 'baixa', expressao: 'raiva', acessorios: ['orelhasElficas', 'capa'], cicatriz: true, armaD: 'espada1M', armaE: 'escudo' });
    if (pt.hair !== 'ponytail' || pt.hairColor !== '112233' || pt.height !== 'short' || pt.expression !== 'angry' || pt.scar !== 'eye') falha('normalizar:antiga', 'formato português não convertido: ' + JSON.stringify(pt));
    if (pt.accessories.join() !== 'elfEars,cape' || pt.rightWeapon !== 'sword1H' || pt.leftWeapon !== 'shield' || pt.rightArchetype !== 'sword1H') falha('normalizar:antiga', 'acessórios/armas antigos não convertidos');
    if ('cabelo' in pt || 'armaD' in pt) falha('normalizar:antiga', 'sobraram chaves antigas');
    if (P.normalize({ cabelo: 'rabo', hair: 'bun' }).hair !== 'bun') falha('normalizar:antiga', 'chave antiga venceu a nova');
    if (JSON.stringify(P.normalize(pt)) !== JSON.stringify(pt)) falha('normalizar:antiga', 'normalize() não é idempotente');
  } catch (e) { falha('normalizar:antiga', 'lançou erro: ' + e.message); }
  resumo.push(`${'normalizar antigo'.padEnd(18)} ${falhas.length === antes ? '    1/1' : '    0/1'} ok  (${formatarTempo(performance.now() - t)})`);
}
// createCharacter com { assar: 0.04 }
{
  const antes = falhas.length;
  try {
    const p = P.createCharacter({ ...P.DEFAULT_CONFIG }, { bake: 0.04 }), q = P.createCharacter({ ...P.DEFAULT_CONFIG });
    verificarObjeto('assar', p.group);
    const a = [...malhasDe(p.group)].reduce((s, m) => s + m.geometry.getAttribute('position').count, 0);
    const b = [...malhasDe(q.group)].reduce((s, m) => s + m.geometry.getAttribute('position').count, 0);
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
