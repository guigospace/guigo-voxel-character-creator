// parts/builtin.js — registra as peças do pacote pelo mesmo caminho das peças personalizadas.
// A ordem de registro é a ordem dos menus (OPTIONS) e, nos acessórios, a ordem dos sorteios antigos:
// não mude a ordem (nem a geometria) sem regravar os instantâneos.
import { color, mix, darken, hash, noise, insidePolygon } from 'guigo-voxel-engine';
import { registerPart } from './registry.js';
import { markPackageParts } from './store.js';
import { EYES, BROWS, MOUTHS, EXPRESSIONS } from '../face.js';
import { HAIRSTYLES, HEADWEAR, HEAD_ACCESSORIES, tusksVoxels } from '../head.js';
import { GLASSES, EARRINGS, GLASSES_HIDDEN_BY } from '../facewear.js';
import { BASE, TOPS, BOTTOMS, SHOES, GLOVES } from '../clothing.js';
import { DETAIL_PARTS } from './detail.js';

// opções do pacote que ficam fora dos sorteios: sementes já usadas continuam dando o mesmo personagem
const NOT_RANDOM = new Set(['voluminous', 'cross', 'wide']);
// peças elaboradas que já existiam: exclusivas do jogador (nunca sorteadas)
const PLAYER_TIER = new Set(['hair:voluminous', 'top:gothic', 'bottom:ruffledSkirt']);
const builtin = (slot, list, make) => {
  for (const [id, name] of list) registerPart(slot, { id, name, ...(PLAYER_TIER.has(slot + ':' + id) ? { tier: 'player' } : { random: !NOT_RANDOM.has(id) }), ...make(id) });
};

// ---------------- cabelos ----------------
builtin('hair', [['bald', 'Careca'], ['short', 'Curto'], ['spiky', 'Espetado'], ['bob', 'Chanel'], ['long', 'Longo liso'],
  ['ponytail', 'Rabo de cavalo'], ['pigtails', 'Maria-chiquinha'], ['bun', 'Coque'], ['mohawk', 'Moicano'],
  ['curly', 'Cacheado volumoso'], ['braid', 'Trança longa'], ['voluminous', 'Longo armado']],
(id) => ({ draw: (c) => HAIRSTYLES[id](c.voxels, c.hairColor, c.cfg) }));

// ---------------- rosto ----------------
builtin('expression', [['neutral', 'Neutro'], ['happy', 'Feliz'], ['sad', 'Triste'], ['angry', 'Com raiva'], ['laughing', 'Rindo'],
  ['surprised', 'Surpreso'], ['drooling', 'Babando'], ['sly', 'Maliciosa'], ['bored', 'Entediada'], ['crazed', 'Descontrolada']],
(id) => ({ ...EXPRESSIONS[id] }));
builtin('eyes', [['neutral', 'Neutro'], ['simple', 'Simples'], ['almond', 'Amendoado'], ['dot', 'Pontinho'],
  ['anime', 'Anime'], ['round', 'Redondo'], ['feline', 'Felino'], ['happy', 'Fechados'], ['serene', 'Sereno'],
  ['cross', 'Cruz'], ['wide', 'Arregalado']],
(id) => ({ y: EYES[id].y, rows: EYES[id].l, ...(EYES[id].lash ? { lash: true } : {}), ...(id === 'happy' ? { blinks: false } : {}) }));
builtin('eyebrows', [['thin', 'Fina'], ['straight', 'Reta'], ['thick', 'Grossa'], ['arched', 'Arqueada'], ['short', 'Curta'], ['none', 'Nenhuma']],
  (id) => ({ pixels: BROWS[id] }));
// bocas: keep = expressões que não trocam a boca; upperLip 'd' = dentes à mostra na fala
const MOUTH_EXTRA = {
  tusks: { keep: ['happy', 'angry'], drawHead: (c) => tusksVoxels(c.voxels) }, fangs: { keep: ['happy'] }, tongue: { keep: ['happy'] },
  teeth: { keep: ['happy'], upperLip: 'd' }, cat: { keep: ['happy'] }, laugh: { upperLip: 'd' },
};
builtin('mouth', [['small', 'Pequena'], ['smile', 'Sorriso'], ['open', 'Aberta'], ['tusks', 'Presas'], ['fangs', 'Caninos'],
  ['line', 'Linha'], ['sad', 'Triste'], ['tongue', 'Língua'], ['teeth', 'Dentes'], ['cat', 'Gato :3']],
(id) => ({ pixels: MOUTHS[id], ...MOUTH_EXTRA[id] }));
// usadas só pelas expressões: fora dos menus e dos sorteios
for (const [id, name] of [['laugh', 'Risada'], ['snarl', 'Rosnado'], ['oh', 'Espanto'], ['drool', 'Baba'], ['droolSmile', 'Sorriso babando'], ['droolScream', 'Grito babando']])
  registerPart('mouth', { id, name, menu: false, pixels: MOUTHS[id], ...MOUTH_EXTRA[id] });

// ---------------- roupas (receitas para os pintores de parts.js) ----------------
builtin('top', [['tunic', 'Túnica com colete'], ['shirt', 'Camisa'], ['tankTop', 'Regata'], ['armor', 'Armadura'], ['robe', 'Robe'],
  ['doublet', 'Gibão'], ['corset', 'Espartilho'], ['furs', 'Peles'], ['tabard', 'Tabardo'], ['noble', 'Nobre'], ['mantle', 'Manto'], ['gothic', 'Gótico (maid)']],
(id) => ({ style: TOPS[id] }));
builtin('bottom', [['pants', 'Calça'], ['shorts', 'Bermuda'], ['shortSkirt', 'Saia curta'], ['longSkirt', 'Saia longa'], ['loincloth', 'Tanga'],
  ['armor', 'Armadura'], ['ruffledSkirt', 'Saia com babados']],
(id) => ({ style: BOTTOMS[id] }));
builtin('shoes', [['boots', 'Botas'], ['tallBoots', 'Botas altas'], ['shoes', 'Sapatos'], ['metalBoots', 'Botas de metal'], ['furBoots', 'Botas de pelo'],
  ['barefoot', 'Descalço'], ['heels', 'Salto']],
(id) => ({ style: SHOES[id] }));
builtin('gloves', [['none', 'Nenhuma'], ['leather', 'Luvas'], ['metal', 'Manoplas'], ['bracers', 'Braçadeiras'], ['long', 'Luvas longas']],
  (id) => ({ style: GLOVES[id] }));
builtin('headwear', [['none', 'Nenhum'], ['wizardHat', 'Chapéu de mago'], ['hunterHat', 'Chapéu de caçador'], ['hood', 'Capuz'],
  ['helmet', 'Elmo'], ['vikingHelmet', 'Elmo viking'], ['crown', 'Coroa'], ['bandana', 'Bandana']],
(id) => ({ draw: (c) => HEADWEAR[id](c.voxels, c.color1, c.color2) }));

// ---------------- óculos e brincos (facewear.js) ----------------
// padrão 'none': configs antigas e JSONs salvos continuam idênticos. Elmo e capuz escondem os óculos.
registerPart('glasses', { id: 'none', name: 'Nenhum', draw() {} });
for (const [id, name] of [['round', 'Redondo'], ['square', 'Quadrado'], ['halfMoon', 'Meia-lua'], ['monocle', 'Monóculo'], ['sun', 'De sol'], ['eyepatch', 'Tapa-olho']])
  registerPart('glasses', { id, name, random: true, draw: (c) => { if (!GLASSES_HIDDEN_BY.has(c.cfg.headwear)) GLASSES[id](c); } });
registerPart('earrings', { id: 'none', name: 'Nenhum', paired: true, draw() {} });
for (const [id, name] of [['hoop', 'Argola'], ['stud', 'Ponto'], ['drop', 'Pingente'], ['many', 'Vários (argolas em fileira)']])
  registerPart('earrings', { id, name, random: true, paired: true, draw: EARRINGS[id] });

// ---------------- acessórios ----------------
// asas: um modelo por lado (side), osso AsaD / AsaE
function fairyWing({ voxels: V, side: s, color1: ca }) {
  const cl = mix(ca, 'FFFFFF', 0.45);
  const upper = [[0, 0], [5, 5], [12, 11], [16, 10], [15, 4], [9, 0]], lower = [[0, -1], [7, -2], [11, -6], [9, -11], [4, -9]];
  for (let x = 0; x < 17; x++) for (let y = -12; y < 12; y++) {
    const cx = x + 0.5, cy = y + 0.5, a = insidePolygon(cx, cy, upper), b = insidePolygon(cx, cy, lower);
    if (!a && !b) continue;
    const edge = !insidePolygon(cx + 1, cy, a ? upper : lower) || !insidePolygon(cx - 1, cy, a ? upper : lower) || !insidePolygon(cx, cy + 1, a ? upper : lower) || !insidePolygon(cx, cy - 1, a ? upper : lower);
    const vein = Math.abs(cy - cx * (a ? 0.7 : -0.6)) < 0.6;
    V.set(s * x - (s < 0 ? 1 : 0), y, -1, edge || vein ? ca : cl, true);
  }
}
function batWing({ voxels: V, side: s, color1: ca }) {
  const membrane = [[0, 0], [10, 8], [18, 5], [17, -1], [14, -3], [12, -8], [8, -5], [5, -9], [2, -4]];
  for (let x = 0; x < 19; x++) for (let y = -10; y < 10; y++) {
    const cx = x + 0.5, cy = y + 0.5;
    if (!insidePolygon(cx, cy, membrane)) continue;
    V.set(s * x - (s < 0 ? 1 : 0), y, -1, mix(ca, 'FFFFFF', 0.08 * hash(x, y)));
  }
  const wingBone = mix(ca, 'FFFFFF', 0.3);
  for (const [a, b] of [[[0, 0], [10, 8]], [[10, 8], [18, 5]], [[10, 8], [14, -3]], [[10, 8], [8, -5]], [[10, 8], [2, -4]]])
    V.line(s * a[0] - (s < 0 ? 1 : 0), a[1], -1, s * b[0] - (s < 0 ? 1 : 0), b[1], -1, 0.6, 0.4, wingBone);
  V.box(s * 10 - (s < 0 ? 1 : 0), 8, -1, s * 10 - (s < 0 ? 1 : 0) + 1, 10, 0, wingBone);
}
// rabos: osso Rabo
const TAILS = {
  catTail({ voxels: V, hairColor: hc }) {
    V.curve([[0, 0, -1], [0, -2, -4], [0, 0, -8], [0, 5, -10], [1, 9, -10], [2, 12, -8]], 1.3, 1.1, (x, y, z, t) => hc(x, y, z, 2, t > 0.85));
  },
  foxTail({ voxels: V, hairColor: hc }) {
    const pts = [[0, -1, -3, 2.2], [0, 0, -6, 3.2], [0, 3, -9, 4], [0, 7, -11, 4], [0, 11, -11, 3.2], [0, 14, -10, 2]];
    for (const [x, y, z, r] of pts) V.ellipsoid(x, y, z, r, r, r, (xx, yy, zz) => (yy > 11 ? color('F4F0E8') : hc(xx, yy, zz, 5)), false, (a, b, c) => (noise(a, b, c, 2, 3) - 0.5) * 0.3);
  },
  dragonTail({ voxels: V, m, skin, color1: ca, accessories: acc }) {
    const base = acc.has('batWings') || acc.has('horns') ? ca : skin;
    V.curve([[0, 0, -1], [0, -4, -5], [0, -10, -10], [0, -m.leg + 3, -15], [0, -m.leg + 1, -22]], 3, 0.8, (x, y, z, t) => (y > -m.leg && (z + y) % 4 === 0 ? darken(base, 0.75) : base));
    for (let i = 0; i < 6; i++) { const t = i / 6, z = -3 - t * 17, y = -2 - t * (m.leg - 2); V.box(0, Math.round(y + 2.5 - t * 1.5), Math.round(z), 1, Math.round(y + 4 - t * 2), Math.round(z) + 1, darken(base, 0.6)); }
  },
  // longo e grosso, desce até o chão e se enrola atrás dos pés; manchas claras irregulares
  demonTail({ voxels: V, m, color1: ca }) {
    const g = -m.leg - 3 + 2.2, spot = mix(ca, 'FFFFFF', 0.24);
    V.curve([[0, 0, -1], [0, -3, -3.5], [0, -8, -6], [0, -14, -8], [0, g + 3, -10], [4, g + 0.5, -14], [9, g, -19], [8, g, -25], [2, g, -28], [-4, g + 0.5, -26], [-6, g + 1.5, -21]],
      2.9, 0.7, (x, y, z) => (noise(x, y, z, 3.2, 6) > 0.6 ? spot : darken(ca, 0.92 + 0.12 * hash(x, y, z, 6))));
  },
};
// capa: osso Capa, pendurada do topo das costas
function capeVoxels({ voxels: V, cfg, m, torso: { tx0, tx1, tL } }) {
  const len = Math.round((tL + m.leg) * 0.75), cc = color(cfg.topColor2);
  V.box(tx0 + 1, -len, -1, tx1 - 1, 1, 0, (x, y) => (y === -len ? color(BASE.O) : darken(cc, (x % 3 === 0 ? 0.85 : 1) * (0.8 + 0.2 * (y + len) / len))));
  V.box(tx0 + 2, -1, -2, tx1 - 2, 2, 0, darken(cc, 0.8));
}
// aljava: no modelo do tronco, atravessada nas costas
function quiverVoxels({ voxels: T, recipeColor, torso: { tz0, tL } }) {
  const q = recipeColor('C');
  for (let i = 0; i < tL + 4; i++) { const x = Math.round(-3 + i * 0.35), y = 1 + i; T.box(x - 1, y, tz0 - 3, x + 2, y + 1, tz0 - 1, i > tL ? null : (i % 5 === 0 ? darken(q, 0.7) : q)); }
  for (const [dx, cc] of [[-1, 'E8E2D0'], [1, 'C0392B'], [0, 'E8E2D0']]) T.box(Math.round(-3 + (tL) * 0.35) + dx, tL + 1, tz0 - 3, Math.round(-3 + tL * 0.35) + dx + 1, tL + 5, tz0 - 2, cc);
}

// a ordem abaixo é a de OPTIONS.accessories; a pintura dos acessórios de cabeça segue `layer`
// (orelhas e chifres, depois chifres de carneiro, depois barba), como antes
const headAcc = (id, name, extra = {}) => registerPart('headAccessory', { id, name, random: true, paired: id !== 'beard',
  draw: (c) => HEAD_ACCESSORIES[id](c.voxels, c.cfg, c.hairColor, c.side), ...extra });
headAcc('elfEars', 'Orelhas élficas');
headAcc('catEars', 'Orelhas felinas');
headAcc('horns', 'Chifres');
headAcc('ramHorns', 'Chifres de carneiro', { layer: 1 });
registerPart('wings', { id: 'fairyWings', name: 'Asas de fada', random: true, draw: fairyWing });
registerPart('wings', { id: 'batWings', name: 'Asas de morcego', random: true, draw: batWing });
registerPart('tail', { id: 'catTail', name: 'Rabo felino', random: true, draw: TAILS.catTail });
registerPart('tail', { id: 'foxTail', name: 'Rabo de raposa', random: true, draw: TAILS.foxTail });
registerPart('tail', { id: 'dragonTail', name: 'Rabo de dragão', random: true, draw: TAILS.dragonTail });
headAcc('beard', 'Barba', { layer: 2 });
registerPart('cape', { id: 'cape', name: 'Capa', random: true, draw: capeVoxels });
registerPart('bodyAccessory', { id: 'quiver', name: 'Aljava', random: true, draw: quiverVoxels });
headAcc('curvedHorns', 'Chifres curvos', { random: false, tier: 'player' });
registerPart('tail', { id: 'demonTail', name: 'Rabo demoníaco', tier: 'player', draw: TAILS.demonTail });
// versões melhores das peças básicas (detail.js)
for (const [slot, def] of DETAIL_PARTS) registerPart(/** @type {any} */ (slot), def);
markPackageParts();
