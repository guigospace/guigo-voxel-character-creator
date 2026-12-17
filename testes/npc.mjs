// npc.mjs — testes dos NPCs aleatórios (src/npc.js). Roda em Node, sem WebGL.
//
//   node testes/npc.mjs        (npm run testar:npc)
//
// Confere: 1000 NPCs por raça sem erro e válidos para criarPersonagem; mesma semente → mesma configuração;
// distribuição razoável; coerência com a raça; papéis; multidão.

import { npcAleatorio, multidao, RACAS_NPC, PAPEIS_NPC } from '../src/npc.js';
import { criarPersonagem } from '../src/personagem.js';
import { OPCOES, PALETAS, RACAS } from '../src/opcoes.js';

const falhas = [];
const falha = (m) => { if (falhas.length < 40) falhas.push(m); };
const ok = (cond, m) => { if (!cond) falha(m); };
const N = 1000;
const nomes = (l) => new Set(l.map((o) => o[0]));
const V = {
  cabelos: nomes(OPCOES.cabelos), olhos: nomes(OPCOES.olhos), sobrancelhas: nomes(OPCOES.sobrancelhas), bocas: nomes(OPCOES.bocas),
  superiores: nomes(OPCOES.superiores), inferiores: nomes(OPCOES.inferiores), sapatos: nomes(OPCOES.sapatos), luvas: nomes(OPCOES.luvas),
  cabecas: nomes(OPCOES.cabecas), conjuntos: nomes(OPCOES.conjuntos), alturas: nomes(OPCOES.alturas), larguras: nomes(OPCOES.larguras),
  bustos: nomes(OPCOES.bustos), acessorios: nomes(OPCOES.acessorios), expressoes: nomes(OPCOES.expressoes),
};
const HEX = /^[0-9A-Fa-f]{6}$/;
const contar = (l, f) => { const m = new Map(); for (const x of l) { const k = f(x); m.set(k, (m.get(k) || 0) + 1); } return m; };
const frac = (l, f) => l.filter(f).length / l.length;

function validar(id, c) {
  ok(typeof c.nome === 'string' && c.nome.length > 1, `${id}: nome inválido`);
  for (const [campo, conj] of [['cabelo', 'cabelos'], ['olhos', 'olhos'], ['sobrancelha', 'sobrancelhas'], ['boca', 'bocas'], ['superior', 'superiores'],
    ['inferior', 'inferiores'], ['sapatos', 'sapatos'], ['luvas', 'luvas'], ['cabeca', 'cabecas'], ['conjunto', 'conjuntos'], ['altura', 'alturas'],
    ['largura', 'larguras'], ['busto', 'bustos'], ['expressao', 'expressoes']])
    ok(V[conj].has(c[campo]), `${id}: ${campo}="${c[campo]}" fora das opções`);
  for (const campo of ['pele', 'corCabelo', 'corOlhos', 'corAcessorio', 'corSuperior1', 'corSuperior2', 'corInferior1', 'corInferior2', 'corSapatos', 'corLuvas', 'corCabeca1', 'corCabeca2'])
    ok(HEX.test(c[campo] || ''), `${id}: cor inválida em ${campo} (${c[campo]})`);
  ok(Array.isArray(c.acessorios) && c.acessorios.every((a) => V.acessorios.has(a)), `${id}: acessórios inválidos ${c.acessorios}`);
  ok(new Set(c.acessorios).size === c.acessorios.length, `${id}: acessório repetido`);
  ok(typeof c.seios === 'boolean' && typeof c.rubor === 'boolean', `${id}: seios/rubor não booleanos`);
  ok(PAPEIS_NPC.includes(c.papel) && RACAS_NPC.includes(c.raca), `${id}: raca/papel inválidos`);
  ok(JSON.stringify(c) === JSON.stringify(JSON.parse(JSON.stringify(c))), `${id}: não serializa em JSON`);
}

const t0 = performance.now();
const porRaca = {};
for (const raca of RACAS_NPC) {
  const lista = [];
  for (let i = 0; i < N; i++) {
    let c;
    try { c = npcAleatorio(raca, i); } catch (e) { falha(`${raca}#${i}: lançou ${e.message}`); continue; }
    validar(`${raca}#${i}`, c); lista.push(c);
  }
  porRaca[raca] = lista;

  // determinismo
  for (const i of [0, 1, 17, 999]) {
    ok(JSON.stringify(npcAleatorio(raca, i)) === JSON.stringify(lista[i]), `${raca}#${i}: mesma semente deu configs diferentes`);
    ok(JSON.stringify(npcAleatorio(raca, `${i}`)) === JSON.stringify(lista[i]), `${raca}#${i}: semente texto != número`);
  }
  ok(JSON.stringify(npcAleatorio(raca, 1)) !== JSON.stringify(npcAleatorio(raca, 2)), `${raca}: sementes 1 e 2 iguais`);

  // distribuição: variedade sem repetir o mesmo valor sempre
  const dist = (f) => contar(lista, f);
  ok(new Set(lista.map((c) => JSON.stringify(c))).size > N * 0.99, `${raca}: configs repetidas demais`);
  ok(dist((c) => c.corCabelo).size >= 6, `${raca}: poucas cores de cabelo (${dist((c) => c.corCabelo).size})`);
  ok(dist((c) => c.cabelo).size >= 5, `${raca}: poucos estilos de cabelo (${dist((c) => c.cabelo).size})`);
  ok(dist((c) => c.corOlhos).size >= 3, `${raca}: poucas cores de olhos`);
  ok(dist((c) => c.pele).size >= 4, `${raca}: poucos tons de pele`);
  ok(dist((c) => c.corSuperior1).size >= 5, `${raca}: poucas cores de roupa`);
  ok(dist((c) => c.papel).size >= 4, `${raca}: poucos papéis`);
  ok(new Set(lista.map((c) => c.nome)).size > 150, `${raca}: poucos nomes distintos`);
  for (const [nomeCampo, f] of [['cabelo', (c) => c.cabelo], ['corCabelo', (c) => c.corCabelo], ['pele', (c) => c.pele], ['olhos', (c) => c.olhos]]) {
    const maior = Math.max(...dist(f).values()) / N;
    ok(maior < 0.6, `${raca}: ${nomeCampo} domina (${(maior * 100).toFixed(0)}%)`);
  }
}

// coerência com a raça
const tem = (a) => (c) => c.acessorios.includes(a);
ok(porRaca.elfo.every(tem('orelhasElficas')) && porRaca.elfo.every((c) => c.altura !== 'baixa'), 'elfo: orelhas e altura');
ok(frac(porRaca.elfo, (c) => c.altura === 'alta') > 0.55 && frac(porRaca.elfo, (c) => c.largura === 'estreita') > 0.55, 'elfo: deveria ser alto e esguio');
ok(porRaca.fada.every(tem('asasFada')) && frac(porRaca.fada, (c) => c.altura === 'baixa') > 0.8, 'fada: asas e baixa');
ok(porRaca.felino.every(tem('orelhasFelinas')) && porRaca.felino.every(tem('raboFelino')), 'felino: orelhas e rabo');
ok(porRaca.demonio.every((c) => tem('chifres')(c) || tem('chifresCarneiro')(c)), 'demônio: chifres');
ok(frac(porRaca.demonio, tem('raboDragao')) > 0.5 && frac(porRaca.demonio, tem('asasMorcego')) > 0.3, 'demônio: rabo e asas');
ok(porRaca.demonio.every((c) => !['chapeuMago', 'elmo', 'elmoViking', 'capuz', 'chapeuCacador'].includes(c.cabeca)), 'demônio: chapéu sobre os chifres');
ok(porRaca.felino.every((c) => !['chapeuMago', 'elmo', 'elmoViking', 'capuz', 'chapeuCacador'].includes(c.cabeca)), 'felino: chapéu sobre as orelhas');
ok(frac(porRaca.orc, (c) => c.pele !== 'A5A9AE') > 0.9 && frac(porRaca.orc, (c) => ['presas', 'caninos'].includes(c.boca)) > 0.7, 'orc: pele verde e presas');
ok(frac(porRaca.orc, (c) => c.largura === 'larga') > 0.6 && frac(porRaca.orc, (c) => c.altura === 'alta') > 0.5, 'orc: grande e largo');
ok(porRaca.anao.every((c) => c.altura === 'baixa') && frac(porRaca.anao, (c) => c.largura === 'larga') > 0.6, 'anão: baixo e largo');
ok(frac(porRaca.anao.filter((c) => !c.seios), tem('barba')) > 0.8, 'anão: barba');
ok(porRaca.anao.filter((c) => c.seios).every((c) => !tem('barba')(c)), 'anã com barba');
for (const r of RACAS_NPC) ok(porRaca[r].every((c) => !(c.seios && tem('barba')(c))), `${r}: barba em corpo feminino`);
ok(porRaca.humano.every((c) => c.acessorios.every((a) => ['barba', 'capa', 'aljava'].includes(a))), 'humano com acessório de outra raça');
ok(porRaca.humano.filter((c) => c.idade === 'idoso').every((c) => ['E8E8EE', 'D2D2DA', 'B8B8C4', '9A9AA6'].includes(c.corCabelo)), 'idosos sem cabelo grisalho');
ok(frac(porRaca.humano, (c) => c.idade === 'idoso') > 0.1, 'humanos idosos raros demais');
ok(frac(porRaca.humano, (c) => c.seios) > 0.35 && frac(porRaca.humano, (c) => c.seios) < 0.65, 'humano: proporção de seios');

// papéis
const roupaDoPapel = { guarda: ['cavaleiro'], mago: ['mago'], ladino: ['ladino'], clerigo: ['clerigo'], cacador: ['cacador'], barbaro: ['barbaro'], nobre: ['nobre', 'vestido'], campones: ['campones', 'vestido'], mercador: ['aventureira', 'campones', 'nobre', 'vestido'] };
for (const papel of PAPEIS_NPC) for (const raca of RACAS_NPC) {
  for (let i = 0; i < 40; i++) {
    const c = npcAleatorio(raca, `p${i}`, { papel });
    ok(c.papel === papel && c.raca === raca, `${raca}/${papel}: papel/raça não respeitados`);
    ok(roupaDoPapel[papel].includes(c.conjunto), `${raca}/${papel}: conjunto ${c.conjunto}`);
    if (c.conjunto === 'vestido') ok(c.seios, `${raca}/${papel}: vestido em corpo sem seios`);
    validar(`${raca}/${papel}#${i}`, c);
  }
}
for (const [alias, esperado] of [['camponês', 'campones'], ['clérigo', 'clerigo'], ['caçador', 'cacador'], ['bárbaro', 'barbaro'], ['Mago', 'mago']])
  ok(npcAleatorio('humano', 1, { papel: alias }).papel === esperado, `papel com acento "${alias}"`);
ok(npcAleatorio('anão', 3).raca === 'anao' && npcAleatorio('Demônio', 3).raca === 'demonio', 'raça com acento');
ok(npcAleatorio('humano', 5, { idade: 'idoso' }).idade === 'idoso' && npcAleatorio('humano', 5, { genero: 'feminino' }).seios === true, 'opções idade/genero');
ok(npcAleatorio('humano', 5, { expressao: 'feliz' }).expressao === 'feliz', 'opção expressao');
for (const [args, nome] of [[['gnomo', 1], 'raça inválida'], [['humano', 1, { papel: 'rei' }], 'papel inválido']]) {
  let lancou = false; try { npcAleatorio(...args); } catch { lancou = true; }
  ok(lancou, `${nome} deveria lançar erro`);
}
ok(typeof npcAleatorio(undefined, 9).raca === 'string' && JSON.stringify(npcAleatorio(undefined, 9)) === JSON.stringify(npcAleatorio(undefined, 9)), 'raça sorteada determinística');

// multidão
{
  const a = multidao(300, 'vila', {}), b = multidao(300, 'vila', {});
  ok(a.length === 300 && JSON.stringify(a) === JSON.stringify(b), 'multidão não determinística');
  ok(JSON.stringify(multidao(300, 'outra')) !== JSON.stringify(a), 'multidões de sementes diferentes iguais');
  ok(new Set(a.map((c) => c.raca)).size === RACAS_NPC.length, 'multidão sem todas as raças');
  ok(frac(a, (c) => c.raca === 'humano') > 0.2, 'multidão: poucos humanos');
  const m = multidao(100, 1, { racas: ['orc', 'anao'], papeis: ['guarda', 'mercador'] });
  ok(m.every((c) => ['orc', 'anao'].includes(c.raca) && ['guarda', 'mercador'].includes(c.papel)), 'multidão ignorou racas/papeis');
  ok(multidao(0, 1).length === 0, 'multidão vazia');
  for (const [i, c] of a.entries()) validar(`multidao#${i}`, c);
}

// todas as configs são aceitas por criarPersonagem (amostra de cada raça e papel; o resto é conferido campo a campo acima)
let criados = 0, malhas = 0;
for (const raca of RACAS_NPC) {
  for (let i = 0; i < 60; i++) {
    try {
      const p = criarPersonagem(porRaca[raca][i]);
      criados++;
      p.grupo.traverse((o) => { if (o.isMesh) { malhas++; if (!o.geometry.getAttribute('position')?.count) falha(`${raca}#${i}: malha vazia em ${o.name}`); } });
      ok(p.grupo.getObjectByName('Cabeca'), `${raca}#${i}: sem osso Cabeca`);
    } catch (e) { falha(`${raca}#${i}: criarPersonagem lançou ${e.message}`); }
  }
  for (const papel of PAPEIS_NPC) {
    try { criarPersonagem(npcAleatorio(raca, 77, { papel })); criados++; } catch (e) { falha(`${raca}/${papel}: criarPersonagem lançou ${e.message}`); }
  }
}
// sanidade: as raças prontas continuam as mesmas
ok(Object.keys(RACAS).every((r) => RACAS_NPC.includes(r)), 'alguma raça de RACAS não tem tabela de NPC');

const dt = ((performance.now() - t0) / 1000).toFixed(1);
if (falhas.length) { console.error(`FALHOU (${falhas.length}${falhas.length >= 40 ? '+' : ''}):\n  ` + falhas.join('\n  ')); process.exit(1); }
console.log(`npc: ok — ${RACAS_NPC.length * N} NPCs (${N} por raça), ${PAPEIS_NPC.length * RACAS_NPC.length * 40} por papel, ${criados} personagens criados, ${malhas} malhas, ${dt}s`);
