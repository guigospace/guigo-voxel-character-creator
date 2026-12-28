// rosto.mjs — vida no rosto: estados de piscar/fala, detalhes, cache e o controlador createFaceLife.
//   node testes/rosto.mjs
import * as THREE from 'three';
import { DEFAULT_CONFIG, OPTIONS, normalize } from '../src/options.js';
import { headGeometry, buildFace, faceGeometries, MOUTH_SHAPES, SCARS, FACE_PAINTS } from '../src/face.js';
import { getPart } from '../src/parts/registry.js';
import { createFaceLife, mouthShapesFromText } from '../src/faceLife.js';

const falhas = [];
const ok = (c, m) => { if (!c) falhas.push(m); };
const ids = (l) => l.map((o) => o[0]);
const pele = 0xedb998;
const t0 = performance.now();

// (a) estado vazio e detalhes desligados = rosto de antes (mesmo mapa, mesma geometria)
const cfg0 = normalize({ ...DEFAULT_CONFIG });
const mapa = (r) => JSON.stringify([...r].sort());
ok(mapa(buildFace(cfg0)) === mapa(buildFace(cfg0, {})), 'estado vazio diferente');
ok(mapa(buildFace(cfg0)) === mapa(buildFace(cfg0, { blink: 0, mouth: 'closed' })), 'estado explícito parado diferente');

// todos os olhos × bocas × expressões × piscar × fala: sem erro, só células dentro do rosto
// expressões de olhos fixos (fechados, corações, tontos) não piscam
const semPiscar = (e) => { const o = getPart('expression', e).eyesOverride; return !!o && (o === 'happy' || getPart('eyes', o).blinks === false); };
let n = 0;for (const olhos of ids(OPTIONS.eyes)) for (const boca of ids(OPTIONS.mouths)) for (const expressao of ids(OPTIONS.expressions)) {
  const cfg = normalize({ ...DEFAULT_CONFIG, eyes: olhos, mouth: boca, expression: expressao, blush: true });
  const parado = buildFace(cfg);
  for (const piscar of [0, 1, 2]) for (const f of MOUTH_SHAPES) {
    const r = buildFace(cfg, { blink: piscar, mouth: f });
    for (const [k, c] of r) {
      const [x, y] = k.split(',').map(Number);
      ok(x >= -8 && x <= 7 && y >= 0 && y <= 15, `célula fora do rosto ${k} (${olhos}/${boca}/${expressao})`);
      ok(c.length === 3 && c.every(Number.isFinite), `cor inválida em ${k}`);
    }
    if (piscar === 2 && olhos !== 'happy' && !semPiscar(expressao)) ok(mapa(r) !== mapa(buildFace(cfg, { blink: 0, mouth: f })), `piscar 2 não mudou ${olhos}/${expressao}`);
    if (f !== 'closed' && !(boca === 'oh')) { /* a forma muda o mapa */ }
    n++;
  }
  ok(headGeometry(buildFace(cfg, { blink: 2, mouth: 'open' }), pele, 0).getAttribute('position').count > 0, 'geometria vazia');
}
// fala muda a boca (em ao menos uma forma) para cada boca padrão × expressão
for (const boca of ids(OPTIONS.mouths)) for (const expressao of ids(OPTIONS.expressions)) {
  const cfg = normalize({ ...DEFAULT_CONFIG, mouth: boca, expression: expressao });
  const base = mapa(buildFace(cfg));
  ok(['ajar', 'open', 'o'].filter((f) => mapa(buildFace(cfg, { mouth: f })) !== base).length >= 2, `fala não muda a boca ${boca}/${expressao}`);
}
// detalhes
for (const sardas of [false, true]) for (const cicatriz of SCARS) for (const pinturaFacial of FACE_PAINTS) for (const olhos of ids(OPTIONS.eyes)) {
  const cfg = normalize({ ...DEFAULT_CONFIG, eyes: olhos, freckles: sardas, scar: cicatriz, facePaint: pinturaFacial, paintColor: 'C0392B' });
  const r = buildFace(cfg, { blink: 1, mouth: 'open' });
  ok(r.size > 0, 'rosto vazio'); n++;
  if (sardas && pinturaFacial !== 'skull') ok(mapa(r) !== mapa(buildFace({ ...cfg, freckles: false }, { blink: 1, mouth: 'open' })), 'sardas sem efeito');
}
console.log(`estados verificados: ${n}`);

// cache: reaproveita e libera
const cfg1 = normalize({ ...DEFAULT_CONFIG, expression: 'happy' });
const cache = faceGeometries(cfg1, pele, 0);
const g1 = cache.get({ blink: 1, mouth: 'o' });
ok(cache.get({ blink: 1, mouth: 'o' }) === g1, 'cache não reaproveitou');
ok(cache.prepare().size === 12, `preparar deveria ter 12 geometrias, tem ${cache.size}`);
cache.dispose(); ok(cache.size === 0, 'dispose não esvaziou');

// (b) createFaceLife: 30 s a 60 quadros/s
function simular(semente, texto) {
  const malha = new THREE.Mesh(headGeometry(buildFace(cfg1), pele, 0), new THREE.MeshBasicMaterial());
  const vida = createFaceLife(malha, cfg1, { skin: pele, seed: semente });
  const geos = new Set([malha.geometry]);
  let trocas = 0, piscadas = 0, falou = new Set(), duplas = 0, ult = 0, tUlt = -9, tPisc = [];
  let criadas = 0; const orig = THREE.BufferGeometry.prototype.setAttribute;
  THREE.BufferGeometry.prototype.setAttribute = function (...a) { criadas++; return orig.apply(this, a); };
  const dt = 1 / 60;
  for (let q = 0; q < 1800; q++) {
    const t = q * dt;
    if (q === 600) { if (texto) vida.say(texto); else vida.say(3); }
    if (vida.update(dt)) trocas++;
    geos.add(malha.geometry);
    const e = vida.state;
    if (e.blink === 2 && ult !== 2) { piscadas++; if (t - tUlt < 0.5) duplas++; tUlt = t; tPisc.push(t); }
    ult = e.blink;
    if (q >= 600 && q < 780) falou.add(e.mouth);
  }
  THREE.BufferGeometry.prototype.setAttribute = orig;
  const falando = vida.talking;
  vida.dispose();
  return { piscadas, duplas, falou: [...falou], criadas, geos: geos.size, tPisc, talking: falando, trocas };
}
const a = simular(7), b = simular(7), c = simular(8, 'Bem-vinda, viajante! Posso ajudar?');
console.log('piscadas (semente 7):', a.piscadas, 'duplas:', a.duplas, '| bocas na fala:', a.falou.join(','), '| geometrias usadas:', a.geos, '| geometrias criadas durante a simulação:', a.criadas);
ok(a.piscadas >= 5 && a.piscadas <= 16, `piscadas fora do esperado: ${a.piscadas}`);
ok(a.falou.length >= 3, 'a fala não variou a boca');
ok(a.criadas === 0, `criou ${a.criadas} geometrias durante os quadros`);
ok(JSON.stringify(a.tPisc) === JSON.stringify(b.tPisc), 'piscar não é determinístico por semente');
ok(JSON.stringify(a.tPisc) !== JSON.stringify(c.tPisc), 'sementes diferentes deveriam piscar diferente');
for (let i = 1; i < a.tPisc.length; i++) if (a.tPisc[i] - a.tPisc[i - 1] > 0.5) ok(a.tPisc[i] - a.tPisc[i - 1] >= 2, 'intervalo menor que 2 s');
ok(c.falou.includes('open') && c.falou.includes('o'), 'fala por texto sem vogais variadas');
ok(mouthShapesFromText('mama').join() === 'closed,open,closed,open', 'mouthShapesFromText');

// mudarExpressao refaz o cache e libera o antigo
{
  const malha = new THREE.Mesh(headGeometry(buildFace(cfg1), pele, 0), new THREE.MeshBasicMaterial());
  const vida = createFaceLife(malha, cfg1, { skin: pele, seed: 3 });
  const antes = malha.geometry;
  vida.setExpression('angry');
  ok(malha.geometry !== antes, 'mudarExpressao não trocou a geometria');
  vida.say(1); for (let i = 0; i < 90; i++) vida.update(1 / 60);
  ok(!vida.talking, 'a fala deveria ter acabado');
  vida.dispose();
}

if (falhas.length) { console.error(`FALHOU (${falhas.length}):\n- ` + [...new Set(falhas)].slice(0, 20).join('\n- ')); process.exit(1); }
console.log(`OK: rosto/vida (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
