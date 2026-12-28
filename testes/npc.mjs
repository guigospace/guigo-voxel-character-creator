// npc.mjs — testes dos NPCs aleatórios (src/npc.js). Roda em Node, sem WebGL.
//
//   node testes/npc.mjs        (npm run testar:npc)
//
// Confere: 1000 NPCs por raça sem erro e válidos para createCharacter; mesma semente → mesma configuração;
// distribuição razoável; coerência com a raça; papéis; multidão.

import { randomNpc, crowd, NPC_RACES, NPC_ROLES } from '../src/npc.js';
import { createCharacter } from '../src/character.js';
import { partTier } from '../src/parts/store.js';
import { OPTIONS, PALETTES, RACES } from '../src/options.js';

const falhas = [];
const falha = (m) => { if (falhas.length < 40) falhas.push(m); };
const ok = (cond, m) => { if (!cond) falha(m); };
const N = 1000;
const nomes = (l) => new Set(l.map((o) => o[0]));
const V = {
  hair: nomes(OPTIONS.hair), eyes: nomes(OPTIONS.eyes), brows: nomes(OPTIONS.brows), mouths: nomes(OPTIONS.mouths),
  tops: nomes(OPTIONS.tops), bottoms: nomes(OPTIONS.bottoms), shoes: nomes(OPTIONS.shoes), gloves: nomes(OPTIONS.gloves),
  headwear: nomes(OPTIONS.headwear), outfits: nomes(OPTIONS.outfits), heights: nomes(OPTIONS.heights), widths: nomes(OPTIONS.widths),
  busts: nomes(OPTIONS.busts), accessories: nomes(OPTIONS.accessories), expressions: nomes(OPTIONS.expressions),
};
const HEX = /^[0-9A-Fa-f]{6}$/;
const contar = (l, f) => { const m = new Map(); for (const x of l) { const k = f(x); m.set(k, (m.get(k) || 0) + 1); } return m; };
const frac = (l, f) => l.filter(f).length / l.length;

function validar(id, c) {
  ok(typeof c.name === 'string' && c.name.length > 1, `${id}: nome inválido`);
  for (const [campo, conj] of [['hair', 'hair'], ['eyes', 'eyes'], ['brows', 'brows'], ['mouth', 'mouths'], ['top', 'tops'],
    ['bottom', 'bottoms'], ['shoes', 'shoes'], ['gloves', 'gloves'], ['headwear', 'headwear'], ['outfit', 'outfits'], ['height', 'heights'],
    ['width', 'widths'], ['bust', 'busts'], ['expression', 'expressions']])
    ok(V[conj].has(c[campo]), `${id}: ${campo}="${c[campo]}" fora das opções`);
  for (const campo of ['skin', 'hairColor', 'eyeColor', 'accessoryColor', 'topColor1', 'topColor2', 'bottomColor1', 'bottomColor2', 'shoeColor', 'gloveColor', 'headwearColor1', 'headwearColor2'])
    ok(HEX.test(c[campo] || ''), `${id}: cor inválida em ${campo} (${c[campo]})`);
  ok(Array.isArray(c.accessories) && c.accessories.every((a) => V.accessories.has(a)), `${id}: acessórios inválidos ${c.accessories}`);
  ok(new Set(c.accessories).size === c.accessories.length, `${id}: acessório repetido`);
  ok(typeof c.breasts === 'boolean' && typeof c.blush === 'boolean', `${id}: seios/rubor não booleanos`);
  ok(NPC_ROLES.includes(c.role) && NPC_RACES.includes(c.race), `${id}: raca/papel inválidos`);
  ok(JSON.stringify(c) === JSON.stringify(JSON.parse(JSON.stringify(c))), `${id}: não serializa em JSON`);
}

const t0 = performance.now();
const porRaca = {};
for (const raca of NPC_RACES) {
  const lista = [];
  for (let i = 0; i < N; i++) {
    let c;
    try { c = randomNpc(raca, i); } catch (e) { falha(`${raca}#${i}: lançou ${e.message}`); continue; }
    validar(`${raca}#${i}`, c); lista.push(c);
  }
  porRaca[raca] = lista;

  // determinismo
  for (const i of [0, 1, 17, 999]) {
    ok(JSON.stringify(randomNpc(raca, i)) === JSON.stringify(lista[i]), `${raca}#${i}: mesma semente deu configs diferentes`);
    ok(JSON.stringify(randomNpc(raca, `${i}`)) === JSON.stringify(lista[i]), `${raca}#${i}: semente texto != número`);
  }
  ok(JSON.stringify(randomNpc(raca, 1)) !== JSON.stringify(randomNpc(raca, 2)), `${raca}: sementes 1 e 2 iguais`);

  // distribuição: variedade sem repetir o mesmo valor sempre
  const dist = (f) => contar(lista, f);
  ok(new Set(lista.map((c) => JSON.stringify(c))).size > N * 0.99, `${raca}: configs repetidas demais`);
  ok(dist((c) => c.hairColor).size >= 6, `${raca}: poucas cores de cabelo (${dist((c) => c.hairColor).size})`);
  ok(dist((c) => c.hair).size >= 5, `${raca}: poucos estilos de cabelo (${dist((c) => c.hair).size})`);
  ok(dist((c) => c.eyeColor).size >= 3, `${raca}: poucas cores de olhos`);
  ok(dist((c) => c.skin).size >= 4, `${raca}: poucos tons de pele`);
  ok(dist((c) => c.topColor1).size >= 5, `${raca}: poucas cores de roupa`);
  ok(dist((c) => c.role).size >= 4, `${raca}: poucos papéis`);
  ok(new Set(lista.map((c) => c.name)).size > 150, `${raca}: poucos nomes distintos`);
  for (const [nomeCampo, f] of [['hair', (c) => c.hair], ['hairColor', (c) => c.hairColor], ['skin', (c) => c.skin], ['eyes', (c) => c.eyes]]) {
    const maior = Math.max(...dist(f).values()) / N;
    ok(maior < 0.6, `${raca}: ${nomeCampo} domina (${(maior * 100).toFixed(0)}%)`);
  }
}

// coerência com a raça
const tem = (a) => (c) => c.accessories.includes(a);
ok(porRaca.elf.every(tem('elfEars')) && porRaca.elf.every((c) => c.height !== 'short'), 'elfo: orelhas e altura');
ok(frac(porRaca.elf, (c) => c.height === 'tall') > 0.55 && frac(porRaca.elf, (c) => c.width === 'narrow') > 0.55, 'elfo: deveria ser alto e esguio');
ok(porRaca.fairy.every(tem('fairyWings')) && frac(porRaca.fairy, (c) => c.height === 'short') > 0.8, 'fada: asas e baixa');
ok(porRaca.feline.every(tem('catEars')) && porRaca.feline.every(tem('catTail')), 'felino: orelhas e rabo');
ok(porRaca.demon.every((c) => tem('horns')(c) || tem('ramHorns')(c)), 'demônio: chifres');
ok(frac(porRaca.demon, tem('dragonTail')) > 0.5 && frac(porRaca.demon, tem('batWings')) > 0.3, 'demônio: rabo e asas');
ok(porRaca.demon.every((c) => !['wizardHat', 'helmet', 'vikingHelmet', 'hood', 'hunterHat'].includes(c.headwear)), 'demônio: chapéu sobre os chifres');
ok(porRaca.feline.every((c) => !['wizardHat', 'helmet', 'vikingHelmet', 'hood', 'hunterHat'].includes(c.headwear)), 'felino: chapéu sobre as orelhas');
ok(frac(porRaca.orc, (c) => c.skin !== 'A5A9AE') > 0.9 && frac(porRaca.orc, (c) => ['tusks', 'fangs'].includes(c.mouth)) > 0.7, 'orc: pele verde e presas');
ok(frac(porRaca.orc, (c) => c.width === 'wide') > 0.6 && frac(porRaca.orc, (c) => c.height === 'tall') > 0.5, 'orc: grande e largo');
ok(porRaca.dwarf.every((c) => c.height === 'short') && frac(porRaca.dwarf, (c) => c.width === 'wide') > 0.6, 'anão: baixo e largo');
ok(frac(porRaca.dwarf.filter((c) => !c.breasts), tem('beard')) > 0.8, 'anão: barba');
ok(porRaca.dwarf.filter((c) => c.breasts).every((c) => !tem('beard')(c)), 'anã com barba');
for (const r of NPC_RACES) ok(porRaca[r].every((c) => !(c.breasts && tem('beard')(c))), `${r}: barba em corpo feminino`);
ok(porRaca.human.every((c) => c.accessories.every((a) => ['beard', 'cape', 'quiver'].includes(a))), 'humano com acessório de outra raça');
ok(porRaca.human.filter((c) => c.age === 'elder').every((c) => ['E8E8EE', 'D2D2DA', 'B8B8C4', '9A9AA6'].includes(c.hairColor)), 'idosos sem cabelo grisalho');
ok(frac(porRaca.human, (c) => c.age === 'elder') > 0.1, 'humanos idosos raros demais');
ok(frac(porRaca.human, (c) => c.breasts) > 0.35 && frac(porRaca.human, (c) => c.breasts) < 0.65, 'humano: proporção de seios');

// papéis
const roupaDoPapel = { guard: ['knight'], mage: ['mage'], rogue: ['rogue'], cleric: ['cleric'], hunter: ['hunter'], barbarian: ['barbarian'], noble: ['noble', 'dress'], peasant: ['peasant', 'dress'], merchant: ['adventurer', 'peasant', 'noble', 'dress'] };
for (const papel of NPC_ROLES) for (const raca of NPC_RACES) {
  for (let i = 0; i < 40; i++) {
    const c = randomNpc(raca, `p${i}`, { role: papel });
    ok(c.role === papel && c.race === raca, `${raca}/${papel}: papel/raça não respeitados`);
    ok(roupaDoPapel[papel].includes(c.outfit), `${raca}/${papel}: conjunto ${c.outfit}`);
    if (c.outfit === 'dress') ok(c.breasts, `${raca}/${papel}: vestido em corpo sem seios`);
    validar(`${raca}/${papel}#${i}`, c);
  }
}
for (const [alias, esperado] of [['camponês', 'peasant'], ['clérigo', 'cleric'], ['caçador', 'hunter'], ['bárbaro', 'barbarian'], ['Mago', 'mage']])
  ok(randomNpc('human', 1, { role: alias }).role === esperado, `papel com acento "${alias}"`);
ok(randomNpc('anão', 3).race === 'dwarf' && randomNpc('Demônio', 3).race === 'demon', 'raça com acento');
ok(randomNpc('human', 5, { age: 'elder' }).age === 'elder' && randomNpc('human', 5, { gender: 'female' }).breasts === true, 'opções idade/genero');
ok(randomNpc('human', 5, { expression: 'happy' }).expression === 'happy', 'opção expressao');
for (const [args, nome] of [[['gnomo', 1], 'raça inválida'], [['human', 1, { role: 'rei' }], 'papel inválido']]) {
  let lancou = false; try { randomNpc(...args); } catch { lancou = true; }
  ok(lancou, `${nome} deveria lançar erro`);
}
ok(typeof randomNpc(undefined, 9).race === 'string' && JSON.stringify(randomNpc(undefined, 9)) === JSON.stringify(randomNpc(undefined, 9)), 'raça sorteada determinística');

// multidão
{
  const a = crowd(300, 'vila', {}), b = crowd(300, 'vila', {});
  ok(a.length === 300 && JSON.stringify(a) === JSON.stringify(b), 'multidão não determinística');
  ok(JSON.stringify(crowd(300, 'outra')) !== JSON.stringify(a), 'multidões de sementes diferentes iguais');
  ok(new Set(a.map((c) => c.race)).size === NPC_RACES.length, 'multidão sem todas as raças');
  ok(frac(a, (c) => c.race === 'human') > 0.2, 'multidão: poucos humanos');
  const m = crowd(100, 1, { races: ['orc', 'dwarf'], roles: ['guard', 'merchant'] });
  ok(m.every((c) => ['orc', 'dwarf'].includes(c.race) && ['guard', 'merchant'].includes(c.role)), 'multidão ignorou racas/papeis');
  ok(crowd(0, 1).length === 0, 'multidão vazia');
  // nível de detalhe: o mesmo NPC da semente, só com as versões intermediárias; nada exclusivo do jogador
  const simples = crowd(1500, 'detalhe'), det = crowd(1500, 'detalhe', { detail: 'detailed' });
  ok(JSON.stringify(crowd(1500, 'detalhe', { detail: 'basic' })) === JSON.stringify(simples), "detail 'basic' mudou os NPCs");
  ok(JSON.stringify(crowd(1500, 'detalhe', { detail: 'detailed' })) === JSON.stringify(det), 'detail não é determinístico');
  let trocados = 0;
  det.forEach((c, i) => {
    validar(`detalhe#${i}`, c);
    for (const slot of ['hair', 'top', 'bottom', 'shoes', 'gloves', 'headwear']) ok(partTier(slot, c[slot]) !== 'player', `detalhe#${i}: ${slot}="${c[slot]}" é exclusivo do jogador`);
    for (const a of c.accessories) ok(partTier('accessories', a) !== 'player', `detalhe#${i}: acessório "${a}" é exclusivo do jogador`);
    const livres = ['hair', 'hairColor2', 'streakColor', 'outfit', 'top', 'bottom', 'shoes', 'gloves', 'headwear', 'accessories'];
    for (const k of Object.keys(simples[i])) if (!livres.includes(k)) ok(JSON.stringify(c[k]) === JSON.stringify(simples[i][k]), `detalhe#${i}: mudou ${k}`);
    if (c.hair !== simples[i].hair || c.outfit !== simples[i].outfit) trocados++;
  });
  ok(trocados > 300, `poucos NPCs com peças intermediárias (${trocados})`);
  let lancou = false; try { randomNpc('human', 1, { detail: 'player' }); } catch { lancou = true; }
  ok(lancou, "detail 'player' deveria ser recusado num NPC");
  for (const [i, c] of a.entries()) validar(`multidao#${i}`, c);
}

// todas as configs são aceitas por createCharacter (amostra de cada raça e papel; o resto é conferido campo a campo acima)
let criados = 0, malhas = 0;
for (const raca of NPC_RACES) {
  for (let i = 0; i < 60; i++) {
    try {
      const p = createCharacter(porRaca[raca][i]);
      criados++;
      p.group.traverse((o) => { if (o.isMesh) { malhas++; if (!o.geometry.getAttribute('position')?.count) falha(`${raca}#${i}: malha vazia em ${o.name}`); } });
      ok(p.group.getObjectByName('Cabeca'), `${raca}#${i}: sem osso Cabeca`);
    } catch (e) { falha(`${raca}#${i}: criarPersonagem lançou ${e.message}`); }
  }
  for (const papel of NPC_ROLES) {
    try { createCharacter(randomNpc(raca, 77, { role: papel })); criados++; } catch (e) { falha(`${raca}/${papel}: criarPersonagem lançou ${e.message}`); }
  }
}
// sanidade: as raças prontas continuam as mesmas
ok(Object.keys(RACES).every((r) => NPC_RACES.includes(r)), 'alguma raça de RACAS não tem tabela de NPC');

const dt = ((performance.now() - t0) / 1000).toFixed(1);
if (falhas.length) { console.error(`FALHOU (${falhas.length}${falhas.length >= 40 ? '+' : ''}):\n  ` + falhas.join('\n  ')); process.exit(1); }
console.log(`npc: ok — ${NPC_RACES.length * N} NPCs (${N} por raça), ${NPC_ROLES.length * NPC_RACES.length * 40} por papel, ${criados} personagens criados, ${malhas} malhas, ${dt}s`);
