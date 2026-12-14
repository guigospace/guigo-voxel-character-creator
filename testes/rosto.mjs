// rosto.mjs — vida no rosto: estados de piscar/fala, detalhes, cache e o controlador criarVida.
//   node testes/rosto.mjs
import * as THREE from 'three';
import { PADRAO, OPCOES, normalizar } from '../src/opcoes.js';
import { geometriaCabeca, montarRosto, geometriasRosto, FORMAS_BOCA, CICATRIZES, PINTURAS } from '../src/rosto.js';
import { criarVida, formasDoTexto } from '../src/vida.js';

const falhas = [];
const ok = (c, m) => { if (!c) falhas.push(m); };
const ids = (l) => l.map((o) => o[0]);
const pele = 0xedb998;
const t0 = performance.now();

// (a) estado vazio e detalhes desligados = rosto de antes (mesmo mapa, mesma geometria)
const cfg0 = normalizar({ ...PADRAO });
const mapa = (r) => JSON.stringify([...r].sort());
ok(mapa(montarRosto(cfg0)) === mapa(montarRosto(cfg0, {})), 'estado vazio diferente');
ok(mapa(montarRosto(cfg0)) === mapa(montarRosto(cfg0, { piscar: 0, boca: 'fechada' })), 'estado explícito parado diferente');

// todos os olhos × bocas × expressões × piscar × fala: sem erro, só células dentro do rosto
let n = 0;
for (const olhos of ids(OPCOES.olhos)) for (const boca of ids(OPCOES.bocas)) for (const expressao of ids(OPCOES.expressoes)) {
  const cfg = normalizar({ ...PADRAO, olhos, boca, expressao, rubor: true });
  const parado = montarRosto(cfg);
  for (const piscar of [0, 1, 2]) for (const f of FORMAS_BOCA) {
    const r = montarRosto(cfg, { piscar, boca: f });
    for (const [k, c] of r) {
      const [x, y] = k.split(',').map(Number);
      ok(x >= -8 && x <= 7 && y >= 0 && y <= 15, `célula fora do rosto ${k} (${olhos}/${boca}/${expressao})`);
      ok(c.length === 3 && c.every(Number.isFinite), `cor inválida em ${k}`);
    }
    if (piscar === 2 && olhos !== 'feliz' && expressao !== 'rindo') ok(mapa(r) !== mapa(montarRosto(cfg, { piscar: 0, boca: f })), `piscar 2 não mudou ${olhos}/${expressao}`);
    if (f !== 'fechada' && !(boca === 'oh')) { /* a forma muda o mapa */ }
    n++;
  }
  ok(geometriaCabeca(montarRosto(cfg, { piscar: 2, boca: 'aberta' }), pele, 0).getAttribute('position').count > 0, 'geometria vazia');
}
// fala muda a boca (em ao menos uma forma) para cada boca padrão × expressão
for (const boca of ids(OPCOES.bocas)) for (const expressao of ids(OPCOES.expressoes)) {
  const cfg = normalizar({ ...PADRAO, boca, expressao });
  const base = mapa(montarRosto(cfg));
  ok(['entreaberta', 'aberta', 'o'].filter((f) => mapa(montarRosto(cfg, { boca: f })) !== base).length >= 2, `fala não muda a boca ${boca}/${expressao}`);
}
// detalhes
for (const sardas of [false, true]) for (const cicatriz of CICATRIZES) for (const pinturaFacial of PINTURAS) for (const olhos of ids(OPCOES.olhos)) {
  const cfg = normalizar({ ...PADRAO, olhos, sardas, cicatriz, pinturaFacial, corPintura: 'C0392B' });
  const r = montarRosto(cfg, { piscar: 1, boca: 'aberta' });
  ok(r.size > 0, 'rosto vazio'); n++;
  if (sardas) ok(mapa(r) !== mapa(montarRosto({ ...cfg, sardas: false }, { piscar: 1, boca: 'aberta' })), 'sardas sem efeito');
}
console.log(`estados verificados: ${n}`);

// cache: reaproveita e libera
const cfg1 = normalizar({ ...PADRAO, expressao: 'feliz' });
const cache = geometriasRosto(cfg1, pele, 0);
const g1 = cache.obter({ piscar: 1, boca: 'o' });
ok(cache.obter({ piscar: 1, boca: 'o' }) === g1, 'cache não reaproveitou');
ok(cache.preparar().tamanho === 12, `preparar deveria ter 12 geometrias, tem ${cache.tamanho}`);
cache.dispose(); ok(cache.tamanho === 0, 'dispose não esvaziou');

// (b) criarVida: 30 s a 60 quadros/s
function simular(semente, texto) {
  const malha = new THREE.Mesh(geometriaCabeca(montarRosto(cfg1), pele, 0), new THREE.MeshBasicMaterial());
  const vida = criarVida(malha, cfg1, { pele, semente });
  const geos = new Set([malha.geometry]);
  let trocas = 0, piscadas = 0, falou = new Set(), duplas = 0, ult = 0, tUlt = -9, tPisc = [];
  let criadas = 0; const orig = THREE.BufferGeometry.prototype.setAttribute;
  THREE.BufferGeometry.prototype.setAttribute = function (...a) { criadas++; return orig.apply(this, a); };
  const dt = 1 / 60;
  for (let q = 0; q < 1800; q++) {
    const t = q * dt;
    if (q === 600) { if (texto) vida.falar(texto); else vida.falar(3); }
    if (vida.atualizar(dt)) trocas++;
    geos.add(malha.geometry);
    const e = vida.estado;
    if (e.piscar === 2 && ult !== 2) { piscadas++; if (t - tUlt < 0.5) duplas++; tUlt = t; tPisc.push(t); }
    ult = e.piscar;
    if (q >= 600 && q < 780) falou.add(e.boca);
  }
  THREE.BufferGeometry.prototype.setAttribute = orig;
  const falando = vida.falando;
  vida.liberar();
  return { piscadas, duplas, falou: [...falou], criadas, geos: geos.size, tPisc, falando, trocas };
}
const a = simular(7), b = simular(7), c = simular(8, 'Bem-vinda, viajante! Posso ajudar?');
console.log('piscadas (semente 7):', a.piscadas, 'duplas:', a.duplas, '| bocas na fala:', a.falou.join(','), '| geometrias usadas:', a.geos, '| geometrias criadas durante a simulação:', a.criadas);
ok(a.piscadas >= 5 && a.piscadas <= 16, `piscadas fora do esperado: ${a.piscadas}`);
ok(a.falou.length >= 3, 'a fala não variou a boca');
ok(a.criadas === 0, `criou ${a.criadas} geometrias durante os quadros`);
ok(JSON.stringify(a.tPisc) === JSON.stringify(b.tPisc), 'piscar não é determinístico por semente');
ok(JSON.stringify(a.tPisc) !== JSON.stringify(c.tPisc), 'sementes diferentes deveriam piscar diferente');
for (let i = 1; i < a.tPisc.length; i++) if (a.tPisc[i] - a.tPisc[i - 1] > 0.5) ok(a.tPisc[i] - a.tPisc[i - 1] >= 2, 'intervalo menor que 2 s');
ok(c.falou.includes('aberta') && c.falou.includes('o'), 'fala por texto sem vogais variadas');
ok(formasDoTexto('mama').join() === 'fechada,aberta,fechada,aberta', 'formasDoTexto');

// mudarExpressao refaz o cache e libera o antigo
{
  const malha = new THREE.Mesh(geometriaCabeca(montarRosto(cfg1), pele, 0), new THREE.MeshBasicMaterial());
  const vida = criarVida(malha, cfg1, { pele, semente: 3 });
  const antes = malha.geometry;
  vida.mudarExpressao('raiva');
  ok(malha.geometry !== antes, 'mudarExpressao não trocou a geometria');
  vida.falar(1); for (let i = 0; i < 90; i++) vida.atualizar(1 / 60);
  ok(!vida.falando, 'a fala deveria ter acabado');
  vida.liberar();
}

if (falhas.length) { console.error(`FALHOU (${falhas.length}):\n- ` + [...new Set(falhas)].slice(0, 20).join('\n- ')); process.exit(1); }
console.log(`OK: rosto/vida (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
