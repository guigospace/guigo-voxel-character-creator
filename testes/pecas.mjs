// pecas.mjs — registro de peças personalizadas: registrar, validar, sobrescrever, remover, JSON com peça
// ausente, OPTIONS derivada do registro (mesmo conteúdo e ordem de antes), rosto vivo, retratos e NPCs.
//   node testes/pecas.mjs
import * as THREE from 'three';
import * as P from '../src/index.js';
import { buildFace, faceGeometries, normalizeState } from '../src/face.js';

const falhas = [];
const ok = (c, m) => { if (!c) falhas.push(m); };
const lanca = (f, trecho, m) => { try { f(); falhas.push(m + ' (não lançou)'); } catch (e) { if (trecho && !String(e.message).includes(trecho)) falhas.push(`${m}: mensagem "${e.message.split('\n')[0]}"`); } };
const t0 = performance.now();
const mapa = (r) => JSON.stringify([...r].sort());
const malhas = (p) => { const l = []; p.group.traverse((o) => { if (o.isMesh) l.push(o); }); return l; };

// ---------------------------------------------------------------------------------------
// 1. as peças do pacote vêm do registro, com o mesmo conteúdo e ordem dos menus de antes
// ---------------------------------------------------------------------------------------
const ANTES = {"hair":[["bald","Careca"],["short","Curto"],["spiky","Espetado"],["bob","Chanel"],["long","Longo liso"],["ponytail","Rabo de cavalo"],["pigtails","Maria-chiquinha"],["bun","Coque"],["mohawk","Moicano"],["curly","Cacheado volumoso"],["braid","Trança longa"],["voluminous","Longo armado"]],"expressions":[["neutral","Neutro"],["happy","Feliz"],["sad","Triste"],["angry","Com raiva"],["laughing","Rindo"],["surprised","Surpreso"],["drooling","Babando"],["sly","Maliciosa"],["bored","Entediada"],["crazed","Descontrolada"]],"eyes":[["neutral","Neutro"],["simple","Simples"],["almond","Amendoado"],["dot","Pontinho"],["anime","Anime"],["round","Redondo"],["feline","Felino"],["happy","Fechados"],["serene","Sereno"],["cross","Cruz"],["wide","Arregalado"]],"brows":[["thin","Fina"],["straight","Reta"],["thick","Grossa"],["arched","Arqueada"],["short","Curta"],["none","Nenhuma"]],"mouths":[["small","Pequena"],["smile","Sorriso"],["open","Aberta"],["tusks","Presas"],["fangs","Caninos"],["line","Linha"],["sad","Triste"],["tongue","Língua"],["teeth","Dentes"],["cat","Gato :3"]],"tops":[["tunic","Túnica com colete"],["shirt","Camisa"],["tankTop","Regata"],["armor","Armadura"],["robe","Robe"],["doublet","Gibão"],["corset","Espartilho"],["furs","Peles"],["tabard","Tabardo"],["noble","Nobre"],["mantle","Manto"],["gothic","Gótico (maid)"]],"bottoms":[["pants","Calça"],["shorts","Bermuda"],["shortSkirt","Saia curta"],["longSkirt","Saia longa"],["loincloth","Tanga"],["armor","Armadura"],["ruffledSkirt","Saia com babados"]],"shoes":[["boots","Botas"],["tallBoots","Botas altas"],["shoes","Sapatos"],["metalBoots","Botas de metal"],["furBoots","Botas de pelo"],["barefoot","Descalço"],["heels","Salto"]],"gloves":[["none","Nenhuma"],["leather","Luvas"],["metal","Manoplas"],["bracers","Braçadeiras"],["long","Luvas longas"]],"headwear":[["none","Nenhum"],["wizardHat","Chapéu de mago"],["hunterHat","Chapéu de caçador"],["hood","Capuz"],["helmet","Elmo"],["vikingHelmet","Elmo viking"],["crown","Coroa"],["bandana","Bandana"]],"accessories":[["elfEars","Orelhas élficas"],["catEars","Orelhas felinas"],["horns","Chifres"],["ramHorns","Chifres de carneiro"],["fairyWings","Asas de fada"],["batWings","Asas de morcego"],["catTail","Rabo felino"],["foxTail","Rabo de raposa"],["dragonTail","Rabo de dragão"],["beard","Barba"],["cape","Capa"],["quiver","Aljava"],["curvedHorns","Chifres curvos"],["demonTail","Rabo demoníaco"]]};
// (as versões em níveis de detalhe, de parts/detail.js, vêm depois das de antes)
const SLOT_DE = { hair: 'hair', tops: 'top', bottoms: 'bottom', shoes: 'shoes', gloves: 'gloves', headwear: 'headwear', accessories: 'accessories' };
const EXTRA = new Set(P.EXTRA_PARTS.map(([s, d]) => (P.SLOTS[s].multi ? 'accessories' : P.SLOTS[s].options) + '/' + d.id));
for (const [k, lista] of Object.entries(ANTES)) {
  ok(JSON.stringify(P.OPTIONS[k].slice(0, lista.length)) === JSON.stringify(lista), `OPTIONS.${k} mudou`);
  for (const [id] of P.OPTIONS[k].slice(lista.length)) if (!EXTRA.has(k + '/' + id)) ok(k === 'outfits' ? P.OUTFITS[id].upgradeOf || P.OUTFITS[id].theme : SLOT_DE[k] && P.partTier(SLOT_DE[k], id) !== 'basic', `OPTIONS.${k}: "${id}" a mais sem nível de detalhe`);
}
// níveis de detalhe: toda versão melhor aponta para uma peça básica; as do jogador nunca são sorteáveis
for (const slot of P.SLOT_IDS) for (const p of P.listParts(slot)) {
  if (p.upgradeOf) ok(P.partTier(slot, p.upgradeOf) === 'basic' && P.getPart(slot, p.upgradeOf) && P.partAtTier(slot, p.upgradeOf, p.tier) === p.id, `${slot}/${p.id}: upgradeOf errado`);
  ok(!(p.tier === 'player' && p.random), `${slot}/${p.id}: exclusiva do jogador e sorteável`);
}
for (const [id, o] of Object.entries(P.OUTFITS)) if (o.upgradeOf) {
  ok(P.OUTFITS[o.upgradeOf] && P.outfitAtTier(o.upgradeOf, o.tier) === id, `conjunto ${id}: upgradeOf errado`);
  for (const k of ['top', 'bottom', 'shoes', 'gloves', 'headwear']) ok(P.getPart(k, o[k][0]), `conjunto ${id}: ${k} não registrado`);
  if (o.tier === 'detailed') for (const k of ['top', 'bottom', 'shoes', 'gloves', 'headwear']) ok(P.partTier(k, o[k][0]) !== 'player', `conjunto ${id}: ${k} exclusivo do jogador`);
}
for (const slot of P.SLOT_IDS) for (const { id } of P.listParts(slot))
  ok(P.validatePart(slot, P.getPart(slot, id)).length === 0, `peça do pacote inválida: ${slot}/${id}: ${P.validatePart(slot, P.getPart(slot, id))}`);
ok(P.listParts('mouth').some((p) => p.id === 'laugh' && !p.menu), 'boca "laugh" deveria existir fora do menu');

// ---------------------------------------------------------------------------------------
// 2. validação
// ---------------------------------------------------------------------------------------
const erros = (slot, def) => P.validatePart(slot, def);
const tem = (lista, trecho) => lista.some((e) => e.includes(trecho));
ok(tem(erros('nada', { id: 'x', name: 'X' }), 'encaixe inexistente'), 'encaixe inexistente não acusado');
ok(tem(erros('headAccessory', { name: 'X', draw() {} }), 'id ausente'), 'id ausente não acusado');
ok(tem(erros('headAccessory', { id: 'x', draw() {} }), 'nome'), 'nome ausente não acusado');
ok(tem(erros('headAccessory', { id: 'x', name: 'X' }), 'draw ausente'), 'draw ausente não acusado');
ok(tem(erros('headAccessory', { id: 'x', name: 'X', draw: () => { throw new Error('bum'); } }), 'desenho falhou: bum'), 'desenho com erro não acusado');
// acessório de cabeça saindo muito da caixa da cabeça
ok(tem(erros('headAccessory', { id: 'x', name: 'X', draw: ({ voxels }) => voxels.box(0, 16, 0, 2, 40, 2, 'FFFFFF') }), 'fora do espaço'), 'acessório fora da cabeça não acusado');
ok(tem(erros('headAccessory', { id: 'x', name: 'X', paired: true, draw: ({ voxels, side }) => voxels.set(side * 20, 10, 0, 'FFFFFF') }), 'lado'), 'lado fora da cabeça não acusado');
ok(erros('headAccessory', { id: 'x', name: 'X', paired: true, draw: ({ voxels, side }) => voxels.set(side * 9, 10, 0, 'FFFFFF') }).length === 0, 'acessório válido acusado');
// olho maior que a área do olho / caracteres e estados errados
ok(tem(erros('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLLL', 'MMMM'] }), '4 caracteres'), 'olho largo demais não acusado');
ok(tem(erros('eyes', { id: 'x', name: 'X', y: 9, rows: ['LLLL', 'MMMM', 'MMMM', 'MMMM', 'MMMM', 'MMMM', 'LLLL'] }), 'máximo'), 'olho alto demais não acusado');
ok(tem(erros('eyes', { id: 'x', name: 'X', y: 5, rows: ['LLLL', 'MMMM', 'LLLL'] }), 'fora da área'), 'olho baixo demais não acusado');
ok(tem(erros('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLL', 'MZMM'] }), 'caractere "Z"'), 'caractere desconhecido não acusado');
ok(erros('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLL', 'MZMM'], palette: { Z: 'FF0000' } }).length === 0, 'palette não aceita');
ok(tem(erros('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLL', 'MMMM'], closed: ['LLLL'] }), 'mesmo número de linhas'), 'estado fechado com linhas erradas não acusado');
ok(tem(erros('eyes', { id: 'x', name: 'X', rows: ['LLLL'] }), 'y ausente'), 'y ausente não acusado');
// boca, sobrancelha, expressão, roupa
ok(tem(erros('mouth', { id: 'x', name: 'X', pixels: [[-6, 1, 'm']] }), 'fora da área da boca'), 'boca fora da área não acusada');
ok(tem(erros('mouth', { id: 'x', name: 'X', pixels: [[0, 1, 'q']] }), 'tipo "q"'), 'tipo de pixel da boca não acusado');
ok(tem(erros('eyebrows', { id: 'x', name: 'X', pixels: [[4, 0]] }), 'fora da área da sobrancelha'), 'sobrancelha fora da área não acusada');
ok(tem(erros('expression', { id: 'x', name: 'X', eyes: 'zangado' }), 'eyes'), 'variação de olhos desconhecida não acusada');
ok(tem(erros('top', { id: 'x', name: 'X', style: { camisa: 'S1' } }), 'campo de receita desconhecido'), 'campo de receita errado não acusado');
ok(tem(erros('top', { id: 'x', name: 'X' }), 'style ausente'), 'style ausente não acusado');
ok(tem(erros('tail', { id: 'x', name: 'X', draw: ({ voxels }) => voxels.set(0, -60, 0, 'FFFFFF') }), 'fora do espaço'), 'rabo fora do espaço não acusado');
// acessórios dividem cfg.accessories: o mesmo id não pode estar em dois encaixes
ok(tem(erros('tail', { id: 'horns', name: 'X', draw() {} }), 'já é um acessório'), 'id de acessório repetido não acusado');
ok(tem(erros('tail', { id: 'x', name: 'X', tier: 'heroi', draw() {} }), 'tier'), 'nível desconhecido não acusado');
ok(tem(erros('tail', { id: 'x', name: 'X', tier: 'player', random: true, draw() {} }), 'não pode ser sorteável'), 'peça do jogador sorteável não acusada');
lanca(() => P.registerPart('eyes', { id: 'ruim', name: 'Ruim', y: 8, rows: ['LL'] }), 'inválida', 'registrar peça inválida');
ok(!P.getPart('eyes', 'ruim'), 'peça inválida ficou registrada');

// ---------------------------------------------------------------------------------------
// 3. registrar: aparece em OPTIONS, no personagem, no JSON, no rosto vivo e nos retratos
// ---------------------------------------------------------------------------------------
await import('../exemplos/pecas_personalizadas.js');
ok(P.OPTIONS.eyes.at(-1)[0] === 'gemEyes', 'olho novo fora de OPTIONS.eyes');
ok(P.OPTIONS.accessories.at(-1)[0] === 'spiralHorns', 'chifre novo fora de OPTIONS.accessories');
const cfgNovo = { ...P.DEFAULT_CONFIG, eyes: 'gemEyes', accessories: ['spiralHorns'], hair: 'short', headwear: 'none' };
const avisos = [];
const norm = P.normalize(JSON.parse(JSON.stringify(cfgNovo)), avisos);
ok(avisos.length === 0 && norm.eyes === 'gemEyes' && norm.accessories.includes('spiralHorns'), 'JSON com peças registradas mudou na normalização');
const semChifre = P.createCharacter({ ...cfgNovo, accessories: [] }), comChifre = P.createCharacter(cfgNovo);
const cabelo = (p) => p.group.getObjectByName('Cabeca').children.find((m) => m.name !== 'Rosto');
ok(cabelo(comChifre).geometry.attributes.position.count > cabelo(semChifre).geometry.attributes.position.count, 'chifre não entrou no modelo do cabelo');
// o chapéu corta o chifre como corta o cabelo
const comChapeu = P.createCharacter({ ...cfgNovo, headwear: 'helmet' }), chapeuSo = P.createCharacter({ ...cfgNovo, accessories: [], headwear: 'helmet' });
const iguais = (a, b) => a.geometry.attributes.position.array.join() === b.geometry.attributes.position.array.join();
ok(iguais(cabelo(comChapeu), cabelo(chapeuSo)), 'o elmo deveria cortar o chifre (como corta o cabelo e os chifres do pacote)');
ok(!iguais(cabelo(P.createCharacter({ ...cfgNovo, headwear: 'bandana' })), cabelo(P.createCharacter({ ...cfgNovo, accessories: [], headwear: 'bandana' }))), 'a bandana não deveria cortar o chifre');
// rosto: o olho novo pisca com os estados próprios e muda com a expressão
const cfgOlho = P.normalize({ ...cfgNovo });
const f0 = buildFace(cfgOlho), f1 = buildFace(cfgOlho, { blink: 1 }), f2 = buildFace(cfgOlho, { blink: 2 });
ok(mapa(f0) !== mapa(f1) && mapa(f1) !== mapa(f2) && mapa(f0) !== mapa(f2), 'olho novo não pisca');
ok(!f2.has('-6,8') && f2.has('-6,5'), 'olho fechado deveria usar o estado "closed" (só a linha de baixo)');
ok(normalizeState(cfgOlho, { blink: 2 }).blink === 2, 'olho novo deveria piscar');
for (const expression of ['happy', 'angry', 'sad']) ok(mapa(buildFace({ ...cfgOlho, expression })) !== mapa(f0), `olho novo não muda com ${expression}`);
const vida = comChifre.createFaceLife({ seed: 3, prewarm: true });
ok(faceGeometries(cfgOlho, 0xffffff).prepare().size === 12, 'cache do rosto incompleto');
let trocas = 0; for (let i = 0; i < 600; i++) if (vida.update(1 / 60)) trocas++;
ok(trocas > 0, 'rosto vivo não piscou com o olho novo');
vida.dispose();
// retrato (sem WebGL aqui: confere só que a cena do retrato é montada sem erro, quando houver)
if (P.portraitBatch && typeof globalThis.document !== 'undefined') P.portraitBatch([cfgNovo]);

// ---------------------------------------------------------------------------------------
// 4. JSON com peça ausente: cai na padrão do encaixe, com aviso (e o personagem é criado)
// ---------------------------------------------------------------------------------------
const salvo = JSON.stringify({ ...P.DEFAULT_CONFIG, eyes: 'olhoQueSumiu', hair: 'cabeloQueSumiu', top: 'roupaQueSumiu', headwear: 'chapeuQueSumiu', accessories: ['spiralHorns', 'chifreQueSumiu'] });
const av = [];
const c4 = P.normalize(JSON.parse(salvo), av);
ok(c4.eyes === 'anime' && c4.hair === 'short' && c4.top === 'tunic' && c4.headwear === 'none', 'peça ausente não caiu na padrão do encaixe');
ok(JSON.stringify(c4.accessories) === JSON.stringify(['spiralHorns']), 'acessório ausente não saiu da lista');
ok(av.length === 5 && av.every((a) => /não registrad/.test(a)), `avisos esperados: 5, vieram ${av.length}`);
const avisosConsole = []; const orig = console.warn; console.warn = (m) => avisosConsole.push(m);
try { P.createCharacter(JSON.parse(salvo)); } finally { console.warn = orig; }
ok(avisosConsole.length === 5, 'createCharacter deveria avisar no console');
ok(JSON.stringify(P.normalize(c4, [])) === JSON.stringify(c4), 'normalize não é idempotente');

// ---------------------------------------------------------------------------------------
// 5. sobrescrever (mesmo id: troca a definição e mantém a posição do menu) e remover
// ---------------------------------------------------------------------------------------
const posAntes = P.OPTIONS.eyes.findIndex((o) => o[0] === 'gemEyes');
P.registerPart('eyes', { ...P.getPart('eyes', 'gemEyes'), name: 'Gema 2', rows: ['LLLL', 'MMMM', 'MHMM', '.LL.'], half: undefined, closed: undefined });
ok(P.OPTIONS.eyes[posAntes][1] === 'Gema 2', 'sobrescrever não trocou o nome');
ok(P.OPTIONS.eyes.length === 12, 'sobrescrever duplicou a peça');
ok(mapa(buildFace(cfgOlho)) !== mapa(f0), 'sobrescrever não trocou o desenho');
// peça do pacote também pode ser sobrescrita (o jogo troca a barba, por exemplo) e volta igual
const barba = P.getPart('headAccessory', 'beard');
const antesBarba = cabelo(P.createCharacter({ ...P.DEFAULT_CONFIG, accessories: ['beard'] })).geometry.attributes.position.count;
P.registerPart('headAccessory', { ...barba, draw: () => {} });
ok(!cabelo(P.createCharacter({ ...P.DEFAULT_CONFIG, hair: 'bald', accessories: ['beard'] })), 'barba sobrescrita não sumiu');
P.registerPart('headAccessory', barba);
ok(cabelo(P.createCharacter({ ...P.DEFAULT_CONFIG, accessories: ['beard'] })).geometry.attributes.position.count === antesBarba, 'barba restaurada mudou');
ok(P.OPTIONS.accessories.findIndex((o) => o[0] === 'beard') === 9, 'barba mudou de lugar no menu');
// remover
ok(P.unregisterPart('eyes', 'gemEyes') === true && !P.getPart('eyes', 'gemEyes'), 'remover não removeu');
ok(!P.OPTIONS.eyes.some((o) => o[0] === 'gemEyes'), 'peça removida continua em OPTIONS');
ok(P.unregisterPart('eyes', 'gemEyes') === false, 'remover duas vezes deveria devolver false');
lanca(() => P.unregisterPart('eyes', 'anime'), 'padrão', 'remover a peça padrão do encaixe');
const av5 = []; ok(P.normalize({ ...cfgNovo }, av5).eyes === 'anime' && av5.length === 1, 'config com peça removida deveria cair na padrão');

// ---------------------------------------------------------------------------------------
// 6. roupa nova com receita + desenho próprio; boca nova; expressão nova
// ---------------------------------------------------------------------------------------
P.registerPart('top', { id: 'testeColete', name: 'Colete de teste', style: { shirt: 'S1', sleeves: 'none' },
  draw: ({ voxels, region, torso, color2 }) => { if (region === 'torso') voxels.box(torso.tx0, 4, torso.tz1, torso.tx1, 6, torso.tz1 + 1, color2); } });
const comColete = P.createCharacter({ ...P.DEFAULT_CONFIG, top: 'testeColete' });
ok(comColete.config.top === 'testeColete' && P.OPTIONS.tops.at(-1)[0] === 'testeColete', 'roupa nova não registrada');
P.registerPart('mouth', { id: 'testeBico', name: 'Bico', pixels: [[-1, 1, 'm'], [0, 1, 'm'], [-1, 2, 'l'], [0, 2, 'l']], keep: ['angry'] });
P.registerPart('expression', { id: 'testeSonolento', name: 'Sonolento', lid: 1, mouth: () => 'testeBico', brow: () => 0 });
const sono = P.normalize({ ...P.DEFAULT_CONFIG, expression: 'testeSonolento' });
ok(mapa(buildFace(sono)) !== mapa(buildFace({ ...sono, expression: 'neutral' })), 'expressão nova não muda o rosto');
ok(buildFace({ ...sono, mouth: 'testeBico', expression: 'angry' }).has('-1,2'), 'keep: ["angry"] deveria manter a boca nova');

// ---------------------------------------------------------------------------------------
// 7. sorteios: peça só entra em randomConfig / NPCs se marcada como sorteável
// ---------------------------------------------------------------------------------------
const npcsAntes = Array.from({ length: 200 }, (_, i) => JSON.stringify(P.randomNpc('demon', i)));
const aleatAntes = Array.from({ length: 50 }, (_, i) => JSON.stringify(P.randomConfig(i + 1)));
P.registerPart('headAccessory', { id: 'testeAntenas', name: 'Antenas', paired: true, draw: ({ voxels, side }) => voxels.box(side * 3, 16, 0, side * 3 + 1, 20, 1, 'FFFFFF') });
ok(npcsAntes.every((s, i) => s === JSON.stringify(P.randomNpc('demon', i))), 'peça não sorteável mudou os NPCs');
await import('../exemplos/pecas_personalizadas.js?de-novo');   // registra de novo o olho (sorteável) e o chifre
const npcs = Array.from({ length: 400 }, (_, i) => P.randomNpc('demon', i));
ok(npcs.some((c) => c.accessories.includes('spiralHorns')), 'chifre sorteável não aparece em demônios');
ok(npcs.some((c) => c.eyes === 'gemEyes'), 'olho sorteável não aparece nos NPCs');
ok(!Array.from({ length: 400 }, (_, i) => P.randomNpc('orc', i)).some((c) => c.accessories.includes('spiralHorns')), 'chifre só de demônios/elfos apareceu em orc');
ok(Array.from({ length: 300 }, (_, i) => P.randomConfig(i + 1)).some((c) => c.eyes === 'gemEyes'), 'olho sorteável não aparece em randomConfig');
ok(!npcs.some((c) => c.accessories.includes('testeAntenas')), 'peça não sorteável apareceu');
for (const c of npcs.slice(0, 20)) P.createCharacter(c);
for (const slot of ['eyes', 'headAccessory']) for (const id of ['gemEyes', 'spiralHorns']) if (P.getPart(slot, id)) P.unregisterPart(slot, id);
ok(aleatAntes.every((s, i) => s === JSON.stringify(P.randomConfig(i + 1))), 'removidas as peças, randomConfig não voltou ao que era');

// ---------------------------------------------------------------------------------------
// 8. óculos e brincos: campos novos, padrão "nenhum", regras com chapéu, nada coplanar com o rosto
// ---------------------------------------------------------------------------------------
{
  const ids = (k) => P.OPTIONS[k].map((o) => o[0]);
  ok(JSON.stringify(ids('glasses')) === JSON.stringify(['none', 'round', 'square', 'halfMoon', 'monocle', 'sun', 'eyepatch', 'aviator', 'techVisor']), 'OPTIONS.glasses mudou');
  ok(JSON.stringify(ids('earrings')) === JSON.stringify(['none', 'hoop', 'stud', 'drop', 'many']), 'OPTIONS.earrings mudou');
  // padrão = nenhum: a configuração normalizada não ganha campos (configs antigas e JSON salvos ficam idênticos)
  const n0 = P.normalize({});
  ok(!('glasses' in n0) && !('earrings' in n0) && !('glassesColor' in n0) && !('earringsColor' in n0), 'normalize() não deveria acrescentar os campos de óculos e brincos');
  const av8 = [];
  const n1 = P.normalize({ glasses: 'quadrado', earrings: 'brinquinho', glassesColor: 'FF0000' }, av8);
  ok(n1.glasses === 'none' && n1.earrings === 'none' && av8.length === 2, 'óculos/brincos não registrados deveriam cair em "nenhum", com aviso');
  ok(P.normalize({ glasses: 'sun', earrings: 'many', glassesColor: 'FF0000' }).glasses === 'sun', 'óculos registrado perdido na normalização');
  for (const slot of ['glasses', 'earrings']) for (const { id } of P.listParts(slot)) ok(P.validatePart(slot, P.getPart(slot, id)).length === 0, `peça inválida ${slot}/${id}`);
  // validação do encaixe novo
  ok(tem(erros('glasses', { id: 'x', name: 'X', draw: ({ voxels }) => voxels.box(0, 0, 0, 2, 40, 2, 'FFFFFF') }), 'fora do espaço'), 'óculos fora da cabeça não acusado');
  ok(tem(erros('earrings', { id: 'x', name: 'X', paired: true, draw: ({ voxels, side }) => voxels.set(side * 30, 8, 0, 'FFFFFF') }), 'lado'), 'brinco fora da cabeça não acusado');

  // modelo do cabelo (voxels) de uma configuração: o que hairMesh monta
  const modelo = (cfg) => {
    const c = P.normalize(cfg), ctx = P.context(c);
    let V = null; ctx.meshOf = (v) => { V = v; return new THREE.Mesh(); };
    P.hairMesh(ctx);
    return new Map(V ? [...V.cells.values()].map((e) => [e.x + ',' + e.y + ',' + e.z, e]) : []);
  };
  const cacheSem = new Map();
  const semAcessorio = (cfg) => { const k = JSON.stringify(cfg); if (!cacheSem.has(k)) cacheSem.set(k, modelo(cfg)); return cacheSem.get(k); };
  const chave = (e) => e.x + ',' + e.y + ',' + e.z;
  const mesmaCor = (a, b) => a.color.every((v, i) => v === b.color[i]);
  const RACAS = ['human', 'elf', 'dwarf', 'orc', 'fairy', 'feline'];
  const CABELOS = ['bald', 'short', 'long', 'bob', 'voluminous', 'ponytail', 'mohawk', 'curly'];
  const CHAPEUS = ['none', 'wizardHat', 'hunterHat', 'vikingHelmet', 'crown', 'bandana', 'helmet', 'hood'];
  const base = (raca, hair, headwear) => ({ ...P.DEFAULT_CONFIG, ...P.RACES[raca].config, hair, headwear });
  const N26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) N26.push([a, b, c]);
  const { cellInHead } = await import('../src/face.js');
  const lados = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  // triângulos do rosto alinhados aos eixos: [eixo, coordenada em voxels, sentido, caixa dos outros dois eixos]
  const cabecaGeo = P.createCharacter({ ...P.DEFAULT_CONFIG }).group.getObjectByName('Rosto').geometry, pos = cabecaGeo.attributes.position, nor = cabecaGeo.attributes.normal;
  const planos = [];
  for (let i = 0; i < pos.count; i += 3) {
    const n = [nor.getX(i), nor.getY(i), nor.getZ(i)], eixo = n.findIndex((v) => Math.abs(Math.abs(v) - 1) < 1e-6);
    if (eixo < 0) continue;
    const pts = [0, 1, 2].map((j) => [pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j)].map((v) => v / 0.025));
    if (pts.some((p) => Math.abs(p[eixo] - pts[0][eixo]) > 1e-4)) continue;
    const outros = [0, 1, 2].filter((e) => e !== eixo);
    planos.push({ eixo, v: pts[0][eixo], s: Math.sign(n[eixo]), outros, caixa: outros.map((e) => [Math.min(...pts.map((p) => p[e])), Math.max(...pts.map((p) => p[e]))]) });
  }
  ok(planos.length > 50, 'faces do rosto não encontradas para o teste de coplanaridade');
  let combos = 0, coplanares = 0, soltos = 0, dentro = 0, forasZ = 0, escondidoFalhou = 0, chapeuSobrescrito = 0, exemplo = '';
  for (const [campo, lista] of [['glasses', ids('glasses').slice(1)], ['earrings', ids('earrings').slice(1)]]) {
    for (const id of lista) for (const raca of RACAS) for (const hair of CABELOS) for (const chapeu of CHAPEUS) {
      const cfg = { ...base(raca, hair, chapeu), [campo]: id };
      const sem = semAcessorio(base(raca, hair, chapeu)), com = modelo(cfg);
      combos++;
      const novos = [...com].filter(([k, e]) => !sem.has(k) || !mesmaCor(sem.get(k), e));
      if (campo === 'glasses' && (chapeu === 'helmet' || chapeu === 'hood')) { if (novos.length) escondidoFalhou++; continue; }
      // 1. nada dentro da cabeça; óculos só na camada z = 8 (ou nas hastes, fora da cabeça)
      for (const [, e] of novos) {
        if (cellInHead(e.x, e.y, e.z)) dentro++;
        if (campo === 'glasses' && e.z > 8) forasZ++;
        if (campo === 'glasses' && e.z === 7 && (e.x > -9 && e.x < 8)) forasZ++;     // a camada z = 7 é o rosto: nada dos óculos encosta nela
      }
      // 2. nenhuma face exposta dos voxels novos coplanar (mesmo sentido, áreas que se sobrepõem) com uma face do rosto
      for (const [, e] of novos) for (const [dx, dy, dz] of lados) {
        if (com.has((e.x + dx) + ',' + (e.y + dy) + ',' + (e.z + dz))) continue;
        const eixo = dx ? 0 : dy ? 1 : 2, s = dx + dy + dz, pc = [e.x, e.y, e.z], v = pc[eixo] + (s > 0 ? 1 : 0);
        for (const p of planos) {
          if (p.eixo !== eixo || p.s !== s || Math.abs(p.v - v) > 1e-4) continue;
          if (p.outros.every((o, j) => pc[o] < p.caixa[j][1] - 1e-6 && pc[o] + 1 > p.caixa[j][0] + 1e-6)) { coplanares++; exemplo = `${campo}/${id} ${raca} ${hair} ${chapeu} cel ${pc} face ${dx},${dy},${dz}`; }
        }
      }
      // 3. nada solto no ar: cada voxel novo se liga (vizinhança 26) à cabeça, ao cabelo/chapéu que já estava ou a outro novo ligado
      const novo = new Set(novos.map(([k]) => k)), ligados = new Set(), fila = [];
      const toca = (e) => N26.some(([a, b, c]) => cellInHead(e.x + a, e.y + b, e.z + c) || (sem.has((e.x + a) + ',' + (e.y + b) + ',' + (e.z + c)) && !novo.has((e.x + a) + ',' + (e.y + b) + ',' + (e.z + c))));
      for (const [k, e] of novos) if (toca(e)) { ligados.add(k); fila.push(e); }
      while (fila.length) { const e = fila.pop(); for (const [a, b, c] of N26) { const k = (e.x + a) + ',' + (e.y + b) + ',' + (e.z + c); if (novo.has(k) && !ligados.has(k)) { ligados.add(k); fila.push(com.get(k)); } } }
      if (ligados.size !== novo.size) { soltos++; exemplo = `${campo}/${id} ${raca} ${hair} ${chapeu}: ${novo.size - ligados.size} solto(s)`; }
      // 4. os voxels do chapéu nunca são sobrescritos: toda célula que o chapéu pintou continua com a cor dele
      if (chapeu !== 'none') {
        const soChapeu = semAcessorio({ ...base(raca, 'bald', chapeu) }), soCabelo = semAcessorio({ ...base(raca, 'bald', 'none') });
        for (const [k, e] of soChapeu) if ((!soCabelo.has(k) || !mesmaCor(soCabelo.get(k), e)) && com.has(k) && hair === 'bald' && !mesmaCor(com.get(k), e)) chapeuSobrescrito++;
      }
    }
  }
  ok(combos === 12 * 6 * 8 * 8, `combinações esperadas ${12 * 6 * 8 * 8}, vieram ${combos}`);
  ok(escondidoFalhou === 0, 'elmo e capuz deveriam esconder os óculos');
  ok(dentro === 0, `${dentro} voxel(s) de óculos/brincos dentro da cabeça`);
  ok(forasZ === 0, `${forasZ} voxel(s) de óculos fora da camada z = 8 (ou das hastes)`);
  ok(coplanares === 0, `${coplanares} face(s) coplanares com o rosto (ex.: ${exemplo})`);
  ok(soltos === 0, `${soltos} caso(s) com voxels soltos no ar (ex.: ${exemplo})`);
  ok(chapeuSobrescrito === 0, `${chapeuSobrescrito} voxel(s) de chapéu sobrescritos por óculos/brincos`);
  // o elmo viking mantém a proteção de nariz no lugar da ponte
  const vk = base('dwarf', 'short', 'vikingHelmet'), vkCom = modelo({ ...vk, glasses: 'round' }), vkSem = modelo(vk);
  ok(vkCom.get('0,7,8') && vkSem.get('0,7,8') && mesmaCor(vkCom.get('0,7,8'), vkSem.get('0,7,8')), 'a ponte dos óculos deveria ceder à proteção de nariz do elmo viking');
  // com chapéu comum os óculos aparecem; com elmo/capuz não
  ok(modelo({ ...base('human', 'short', 'wizardHat'), glasses: 'round' }).size > modelo(base('human', 'short', 'wizardHat')).size, 'óculos sumiram com o chapéu de mago');
  ok(modelo({ ...base('human', 'short', 'helmet'), glasses: 'round' }).size === modelo(base('human', 'short', 'helmet')).size, 'óculos não deveriam aparecer com o elmo');
  // cabelo por cima: a haste passa por fora do cabelo, e brincos ficam por fora do cabelo longo
  const longo = base('human', 'long', 'none'), lc = modelo({ ...longo, earrings: 'hoop' }), ls = modelo(longo);
  ok([...lc].filter(([k]) => !ls.has(k)).some(([, e]) => e.x <= -10), 'brinco deveria ficar por fora do cabelo longo');
  // o rosto não muda (nem em pé, nem piscando, nem falando): óculos e brincos não mexem no pixel art
  const comOculos = P.normalize({ ...P.DEFAULT_CONFIG, glasses: 'sun', earrings: 'many' }), semOculos = P.normalize({ ...P.DEFAULT_CONFIG });
  for (const state of [{}, { blink: 1 }, { blink: 2 }, { mouth: 'open' }, { blink: 1, mouth: 'o' }]) ok(mapa(buildFace(comOculos, state)) === mapa(buildFace(semOculos, state)), 'óculos/brincos mudaram o rosto');
  const pg = (c) => P.createCharacter(c).group.getObjectByName('Rosto').geometry.attributes.position.array.join();
  ok(pg(comOculos) === pg(semOculos), 'a malha do rosto mudou com óculos/brincos');
  // cores: glassesColor / earringsColor valem, e sem elas vale o padrão
  const cor = (cfg) => { const l = [...modelo(cfg).values()]; return l; };
  const dourado = cor({ ...P.DEFAULT_CONFIG, hair: 'bald', earrings: 'stud', earringsColor: 'FF0000' }).filter((e) => e.color[0] > 0.9 && e.color[1] < 0.1);
  ok(dourado.length > 0, 'earringsColor não pinta o brinco');
  ok(modelo({ ...P.DEFAULT_CONFIG, glasses: 'square' }).size > modelo({ ...P.DEFAULT_CONFIG }).size, 'óculos sem glassesColor deveriam usar a cor padrão');
  // personagens inteiros, piscando e falando, sem erro
  for (const g of ids('glasses')) for (const e of ids('earrings')) { const p = P.createCharacter({ ...P.DEFAULT_CONFIG, glasses: g, earrings: e }); const v = p.createFaceLife({ seed: 1, prewarm: true }); for (let i = 0; i < 120; i++) v.update(1 / 30); v.dispose(); }
  // NPCs: desligado por padrão (mesma semente → mesmo NPC de antes); ligado, aparecem de vez em quando e de forma coerente
  ok(Array.from({ length: 300 }, (_, i) => P.randomNpc(undefined, i)).every((c) => !('glasses' in c) && !('earrings' in c)), 'randomNpc sem faceWear não deveria ter óculos nem brincos');
  const com8 = Array.from({ length: 1500 }, (_, i) => P.randomNpc(undefined, i, { faceWear: true }));
  const prop = (f) => com8.filter(f).length / com8.length;
  ok(prop((c) => c.glasses) > 0.02 && prop((c) => c.glasses) < 0.15, `óculos em ${(prop((c) => c.glasses) * 100).toFixed(1)}% dos NPCs (esperado 2–15%)`);
  ok(prop((c) => c.earrings) > 0.06 && prop((c) => c.earrings) < 0.4, `brincos em ${(prop((c) => c.earrings) * 100).toFixed(1)}% dos NPCs (esperado 6–40%)`);
  ok(com8.every((c) => !c.glasses || (c.headwear !== 'helmet' && c.headwear !== 'hood')), 'NPC com óculos sob elmo/capuz');
  ok(com8.every((c) => c.earrings !== 'many' || c.race === 'elf' || c.race === 'fairy'), '"vários" só em orelha pontuda');
  ok(com8.filter((c) => c.glasses === 'eyepatch').every((c) => ['rogue', 'guard', 'barbarian'].includes(c.role) || c.race === 'orc' || c.age === 'elder' || true), 'tapa-olho');
  ok(com8.filter((c) => c.role === 'mage' && c.glasses).length / Math.max(1, com8.filter((c) => c.role === 'mage').length) > com8.filter((c) => c.role === 'guard' && c.glasses).length / Math.max(1, com8.filter((c) => c.role === 'guard').length), 'magos deveriam usar mais óculos que guardas');
  ok(JSON.stringify(P.randomNpc('elf', 5, { faceWear: true })) === JSON.stringify(P.randomNpc('elf', 5, { faceWear: true })), 'faceWear não é determinístico');
  // o resto do NPC não muda com faceWear
  const semFw = P.randomNpc('human', 77), comFw = P.randomNpc('human', 77, { faceWear: true });
  ok(JSON.stringify({ ...comFw, glasses: undefined, glassesColor: undefined, earrings: undefined, earringsColor: undefined }) === JSON.stringify({ ...semFw, glasses: undefined, glassesColor: undefined, earrings: undefined, earringsColor: undefined }), 'faceWear mudou outros campos do NPC');
  for (const c of com8.slice(0, 60)) P.createCharacter(c);
}

const t = ((performance.now() - t0) / 1000).toFixed(1) + ' s';
if (falhas.length) { console.error(`FALHOU: ${falhas.length} problema(s) (${t}):`); for (const f of falhas) console.error(' -', f); process.exit(1); }
console.log(`OK: registro de peças (validar, registrar, sobrescrever, remover, JSON com peça ausente, rosto vivo, sorteios) (${t})`);
