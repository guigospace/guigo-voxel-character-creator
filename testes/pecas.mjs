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
for (const [k, lista] of Object.entries(ANTES)) ok(JSON.stringify(P.OPTIONS[k]) === JSON.stringify(lista), `OPTIONS.${k} mudou`);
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

const t = ((performance.now() - t0) / 1000).toFixed(1) + ' s';
if (falhas.length) { console.error(`FALHOU: ${falhas.length} problema(s) (${t}):`); for (const f of falhas) console.error(' -', f); process.exit(1); }
console.log(`OK: registro de peças (validar, registrar, sobrescrever, remover, JSON com peça ausente, rosto vivo, sorteios) (${t})`);
