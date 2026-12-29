// multidao.mjs — testes do desempenho para muitos NPCs (cache por parte, LOD, clipes compartilhados). Node, sem WebGL.
//
//   node testes/multidao.mjs [--processos 8]        (npm run testar:multidao)
//
// Em trabalhadores (paralelo.mjs): o cache de geometrias inteiro num só; os clipes divididos pelo NOME do clipe (cada
// trabalhador monta a multidão toda, então um clipe dividido errado entre dois personagens aparece); o LOD por personagem.
//
// Confere: com cache, a geometria de cada personagem é idêntica à sem cache (bit a bit); partes iguais usam a
// mesma BufferGeometry; dispose() libera certo (nada descartado enquanto outro personagem usa); setExpression e
// a vida no rosto não descartam a geometria compartilhada; os clipes compartilhados são iguais aos individuais;
// os níveis de LOD não ficam vazios para nenhuma raça/altura/largura e acompanham os ossos.

import { isMainThread } from 'node:worker_threads';
import * as THREE from 'three';
import { createCharacter, crowd, randomNpc, NPC_RACES, NPC_ROLES, OPTIONS, DEFAULT_CONFIG, RACES, FIREARM_IDS } from '../src/index.js';
import { createClips } from '../src/animations/base.js';
import { characterCache } from '../src/characterCache.js';
import { cellInHead } from '../src/face.js';
import { createCharacterLOD, reduceHair } from '../src/lod.js';
import { lerArgs } from './comum.mjs';
import { atender, dividir, processosPadrao } from './paralelo.mjs';

let falhas = [];   // as da tarefa em curso
const falha = (m) => falhas.push(m);
const ok = (cond, m) => { if (!cond) falha(m); };
const avisar = console.warn;   // os avisos de mão trocada das armas da amostra são esperados
console.warn = (...a) => { if (!String(a[0]).startsWith('[armas]')) avisar(...a); };

const malhas = (p) => { const l = []; p.group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) l.push(o); }); return l; };
const assinaturaGeo = (g) => [...Object.entries(g.attributes).map(([n, a]) => n + ':' + Array.from(a.array).join(',')),
  g.index ? Array.from(g.index.array).join(',') : '', JSON.stringify(g.groups)].join('|');
const assinaturaClipe = (c) => [c.name, c.duration, JSON.stringify(c.userData),
  ...c.tracks.map((t) => t.name + ':' + t.ValueTypeName + ':' + t.getInterpolation() + ':' + Array.from(t.times) + ':' + Array.from(t.values))].join('#');
/** Conta descartes ('dispose') de um conjunto de geometrias. */
function vigiar(geos) {
  const n = { v: 0 };
  for (const g of new Set(geos)) g.addEventListener('dispose', () => { n.v++; });
  return n;
}

// amostra: multidão + raças prontas + todas as alturas/larguras + armas de todos os arquétipos
const armas = ['sword1H', 'sword2H', 'shield', 'spear', 'axe2H', 'bow', 'crossbow', 'staff', 'dagger', 'wand', ...FIREARM_IDS];
const amostra = [
  ...crowd(120, 3),
  ...Object.values(RACES).map((r) => ({ ...DEFAULT_CONFIG, ...r.config })),
  ...armas.map((w, i) => ({ ...randomNpc(NPC_RACES[i % NPC_RACES.length], i, { role: 'guard' }), rightWeapon: w })),
  ...armas.map((w, i) => ({ ...randomNpc('human', 100 + i), leftWeapon: w })),
];

// ---------------------------------------------------------------------------------------
// 1. cache de geometrias por parte
// ---------------------------------------------------------------------------------------
function testarGeometrias() {
  const cache = characterCache();
  const comCache = amostra.map((c) => createCharacter(c, { cache }));
  let comparadas = 0;
  amostra.forEach((c, i) => {
    const a = malhas(comCache[i]), b = malhas(createCharacter(c));
    ok(a.length === b.length, `#${i}: ${a.length} malhas com cache, ${b.length} sem`);
    for (let k = 0; k < Math.min(a.length, b.length); k++) {
      comparadas++;
      if (assinaturaGeo(a[k].geometry) !== assinaturaGeo(b[k].geometry)) { falha(`#${i}: geometria de ${a[k].parent.name}/${a[k].name || k} mudou com o cache`); break; }
    }
  });
  const s = cache.stats().geometries;
  ok(s.references === comCache.reduce((n, p) => n + malhas(p).filter((m) => m.geometry.userData.cacheKey).length, 0), 'referências ≠ malhas do cache');
  ok(s.hits > 0 && s.entries < s.references, `o cache não reaproveitou nada (${JSON.stringify(s)})`);

  // mesma configuração → mesmas geometrias (objetos), braço direito = esquerdo quando os voxels coincidem
  const c2 = characterCache();
  const cfg = { ...DEFAULT_CONFIG, ...RACES.elf.config };
  const A = createCharacter(cfg, { cache: c2 }), B = createCharacter(cfg, { cache: c2 });
  const ma = malhas(A), mb = malhas(B);
  ok(ma.every((m, k) => m.geometry === mb[k].geometry), 'mesma configuração não deu as mesmas geometrias');
  const dA = vigiar(ma.map((m) => m.geometry));
  // trocar a expressão e ligar a vida no rosto de A não pode descartar o rosto de B
  A.setExpression('angry'); A.createFaceLife({ seed: 1 }).update(0.1);
  ok(dA.v === 0, `setExpression/createFaceLife descartaram geometria compartilhada (${dA.v})`);
  ok(B.group.getObjectByName('Rosto').geometry === mb.find((m) => m.name === 'Rosto').geometry, 'o rosto de B mudou');
  A.dispose();
  ok(dA.v === 0, 'dispose de A descartou geometria que B ainda usa');
  ok(!A.group.parent, 'dispose não tirou o grupo da cena');
  const antes = c2.stats().geometries.entries;
  B.dispose();
  ok(dA.v === new Set(mb.map((m) => m.geometry)).size, `dispose de B não descartou todas as geometrias (${dA.v})`);
  ok(c2.stats().geometries.entries === 0 && antes > 0, 'o cache não ficou vazio depois de liberar tudo');
  B.dispose();   // duas vezes não quebra

  // liberar a multidão toda esvazia o cache e descarta cada geometria uma vez
  const todas = comCache.flatMap((p) => malhas(p).map((m) => m.geometry));
  const proprias = new Set(todas.filter((g) => !g.userData.cacheKey)).size;   // armas: fora do cache
  const descartes = vigiar(todas);
  for (const p of comCache) p.dispose();
  const f = cache.stats();
  ok(f.geometries.entries === 0 && f.geometries.references === 0, `cache não esvaziou: ${JSON.stringify(f.geometries)}`);
  ok(descartes.v === f.geometries.misses + proprias, `descartes (${descartes.v}) ≠ geometrias criadas (${f.geometries.misses} + ${proprias} próprias)`);
  ok(f.clips.sets === 0 && f.clips.unique === 0, 'clipes não foram liberados');

  // sem cache: dispose descarta as próprias geometrias
  const P = createCharacter(cfg), dp = vigiar(malhas(P).map((m) => m.geometry));
  P.dispose();
  ok(dp.v === new Set(malhas(P).map((m) => m.geometry)).size, 'dispose sem cache não descartou as geometrias');
  return { texto: `  cache: ${comparadas} geometrias idênticas às sem cache; ${s.misses} criadas para ${s.references} malhas (${s.hits} reaproveitadas)` };
}

// ---------------------------------------------------------------------------------------
// 2. clipes compartilhados = individuais
// ---------------------------------------------------------------------------------------
/** Os clipes de nome nº k, k + K, k + 2K… de todos os personagens. */
function testarClipes(k, K) {
  const cache = characterCache();
  const L = amostra.map((c) => createCharacter(c, { cache }));
  // repetidos (mesmo corpo) usam o mesmo conjunto
  const R = amostra.slice(0, 20).map((c) => createCharacter(c, { cache }));
  const meus = new Set([...new Set(L.flatMap((p) => Object.keys(p.clips)))].filter((_, i) => i % K === k));
  let comparados = 0;
  L.forEach((p, i) => {
    const ind = createClips(createCharacter(amostra[i]).group, p.measurements, p.config);
    ok(Object.keys(ind).join() === Object.keys(p.clips).join(), `#${i}: nomes dos clipes diferem`);
    for (const n of Object.keys(ind)) if (meus.has(n)) {
      comparados++;
      if (!p.clips[n] || assinaturaClipe(p.clips[n]) !== assinaturaClipe(ind[n])) falha(`#${i}: clipe ${n} compartilhado difere do individual`);
    }
  });
  R.forEach((p, i) => { for (const n of Object.keys(p.clips)) if (meus.has(n)) ok(p.clips[n] === L[i].clips[n], `repetido #${i}: ${n} não é o mesmo objeto`); });
  ok(L[0].clips !== R[0].clips, 'o registro de clipes deve ser uma cópia por personagem');
  const s = cache.stats().clips;
  ok(s.hits === R.length, `conjuntos repetidos não acertaram o cache (${s.hits})`);
  // com arma: equipar depois continua funcionando (clipes próprios)
  for (const p of [...L, ...R]) p.dispose();
  return { comparados, created: s.created, unique: s.unique };
}

// ---------------------------------------------------------------------------------------
// 3. LOD
// ---------------------------------------------------------------------------------------
/** Os personagens nº k, k + K, k + 2K…; `geral`: também o que não é por personagem. */
function testarLOD(k, K, geral) {
  const cache = characterCache();
  const casos = [];
  for (const raca of NPC_RACES) for (const [h] of OPTIONS.heights) for (const [w] of OPTIONS.widths)
    casos.push({ id: `${raca}/${h}/${w}`, cfg: { ...randomNpc(raca, `${h}${w}`), height: h, width: w } });
  for (const raca of NPC_RACES) for (const papel of NPC_ROLES) casos.push({ id: `${raca}/${papel}`, cfg: randomNpc(raca, 5, { role: papel }) });
  for (const [i, w] of armas.entries()) casos.push({ id: `arma ${w}`, cfg: { ...randomNpc('dwarf', i), rightWeapon: w } });
  const v = new THREE.Vector3(), r = new THREE.Vector3();
  let niveis = 0;
  for (const { id, cfg } of casos.filter((_, i) => i % K === k)) {
    const p = createCharacterLOD(cfg, { cache, distances: [12, 35], fade: 0 });
    const { lod } = p;
    ok(lod.count === 3, `${id}: ${lod.count} níveis`);
    ok(lod.triangles.every((t) => t > 0), `${id}: nível vazio ${lod.triangles}`);
    // o rosto inteiro (~200 triângulos) está em todos os níveis: num corpo liso (orc careca) o ½ pode passar um pouco do completo (mais ainda com as canelas à parte); o ganho ali é de chamadas de desenho
    ok(lod.triangles[1] < lod.triangles[0] * 1.2 && lod.triangles[2] < lod.triangles[0] && lod.triangles[2] < lod.triangles[1] && lod.drawCalls[1] < lod.drawCalls[0] / 2, `${id}: níveis não reduzem ${lod.triangles}`);
    for (const nome of ['LOD1', 'LOD2']) {
      const sm = p.group.getObjectByName(nome);
      if (!sm) { falha(`${id}: sem ${nome}`); continue; }
      niveis++;
      // cada osso com parte tem vértices no nível reduzido
      const si = sm.geometry.getAttribute('skinIndex'), usados = new Set();
      for (let k = 0; k < si.count; k++) usados.add(si.getX(k));
      ok(usados.size === sm.skeleton.bones.length, `${id}/${nome}: ${sm.skeleton.bones.length - usados.size} osso(s) sem vértices`);
      for (const n of ['Tronco', ...(sm.parent.getObjectByName('Cabeca').children.filter((o) => o.isMesh).length > 1 ? ['Cabeca'] : []), 'PernaD', 'PernaE', 'BracoD', 'AntebracoE'])
        ok(sm.skeleton.bones.some((b) => b.name === n), `${id}/${nome}: sem o osso ${n}`);
      // em repouso, a malha esfolada fica onde a geometria diz (bind certo)
      p.group.updateMatrixWorld(true); sm.skeleton.update();
      const pos = sm.geometry.getAttribute('position');
      for (const k of [0, pos.count >> 1, pos.count - 1]) {
        sm.getVertexPosition(k, v); r.fromBufferAttribute(pos, k);
        ok(v.distanceTo(r) < 1e-5, `${id}/${nome}: vértice ${k} fora do lugar em repouso`);
      }
    }
    // a animação mexe o nível reduzido junto com os ossos
    const mixer = new THREE.AnimationMixer(p.group);
    mixer.clipAction(p.clips.Walk).play(); mixer.update(0.37); p.group.updateMatrixWorld(true);
    const sm = p.group.getObjectByName('LOD1'); sm.skeleton.update();
    const perna = sm.skeleton.bones.findIndex((b) => b.name === 'PernaD'), si = sm.geometry.getAttribute('skinIndex');
    let k = 0; while (k < si.count && si.getX(k) !== perna) k++;
    sm.getVertexPosition(k, v); r.fromBufferAttribute(sm.geometry.getAttribute('position'), k);
    ok(v.distanceTo(r) > 1e-3, `${id}: a perna do nível reduzido não acompanhou o Walk`);
    // troca por distância com histerese
    const cam = new THREE.Vector3();
    const em = (d) => p.lod.update(cam.set(0, 0, d));
    ok(em(5) === 0 && em(12.5) === 0 && em(14) === 1 && em(11) === 1 && em(10) === 0, `${id}: histerese do nível 0/1 errada`);
    ok(em(40) === 2 && em(33) === 2 && em(30) === 1, `${id}: histerese do nível 1/2 errada`);
    const vis = () => p.group.children.filter((o) => o.isSkinnedMesh && o.visible).map((o) => o.name).join();
    ok(em(40) === 2 && vis() === 'LOD2' && p.group.getObjectByName('Rosto').visible && !p.group.getObjectByName('Tronco').children[0].visible, `${id}: visibilidade do nível 2 errada`);
    ok(em(1) === 0 && vis() === '' && p.group.getObjectByName('Rosto').visible, `${id}: visibilidade do nível 0 errada`);
    p.dispose();
  }
  // o rosto fica em todos os níveis: a expressão, a vida no rosto e a troca de peças valem de longe
  if (geral) {
    const p = createCharacterLOD({ ...DEFAULT_CONFIG, hair: 'long' }, { cache, level: 2 }), rosto = p.group.getObjectByName('Rosto');
    const antes = rosto.geometry; p.setExpression('angry');
    ok(rosto.visible && rosto.geometry !== antes, 'rosto de longe: a expressão não mudou no nível 2');
    p.createFaceLife({ seed: 1 }).update(0.1);
    p.setPart('face', { eyes: p.config.eyes === 'round' ? 'wide' : 'round' });
    p.setPart('head', { hair: 'short', headwear: 'wizardHat' });
    ok(p.lod.level === 2 && rosto.visible && p.group.getObjectByName('Rosto') === rosto, 'rosto de longe: sumiu depois de setPart');
    ok(!p.group.getObjectByName('Tronco').children[0].visible && p.lod.drawCalls[2] === 2, 'rosto de longe: nível 2 errado depois de setPart');
    p.dispose();
  }
  // o cabelo reduzido não cobre o rosto além do que já cobria, nem entra na cabeça
  if (geral) for (const [cabelo] of OPTIONS.hair) for (const f of [2, 4]) {
    const fontes = new Map(), p = createCharacter({ ...DEFAULT_CONFIG, hair: cabelo }, { sources: fontes });
    const malha = p.group.getObjectByName('Cabeca').children.find((o) => o.isMesh && o.name !== 'Rosto');
    if (malha) {
      const B = fontes.get(malha.geometry).voxels, R = reduceHair(B, f), frente = new Set();
      for (const { x, y, z } of B.cells.values()) if (z >= 7) frente.add(x + ',' + y);
      let cobre = 0, dentro = 0;
      for (const { x, y, z } of R.cells.values()) { if (cellInHead(x, y, z)) dentro++; if (z >= 7 && cellInHead(x, y, 0) && !frente.has(x + ',' + y)) cobre++; }
      ok(R.cells.size > 0 && !cobre && !dentro, `cabelo ${cabelo} ÷${f}: ${cobre} voxels sobre o rosto, ${dentro} dentro da cabeça`);
      const [a, b] = [B.bounds(), R.bounds()];
      ok(JSON.stringify(a) === JSON.stringify(b), `cabelo ${cabelo} ÷${f}: tamanho mudou`);
    }
    p.dispose();
  }
  // esconder além de uma distância e níveis personalizados
  if (geral) {
  const q = createCharacterLOD(DEFAULT_CONFIG, { distances: [20], factors: [3], hideBeyond: 60, cache: false, fade: 0 });
  const cam = new THREE.Vector3();
  ok(q.lod.count === 2 && q.lod.update(cam.set(0, 0, 25)) === 1 && q.lod.update(cam.set(0, 0, 70)) === -1, 'níveis personalizados / hideBeyond');
  let visiveis = 0; q.group.traverse((o) => { if (o.isMesh && o.visible) visiveis++; });
  ok(visiveis === 0, 'hideBeyond deixou malhas visíveis');
  q.dispose();
  }
  const s = cache.stats().geometries;
  ok(s.entries === 0 && s.references === 0, `LOD: cache não esvaziou (${JSON.stringify(s)})`);
  return { personagens: casos.length, niveis };
}

const TESTES = { geometrias: testarGeometrias, clipes: testarClipes, lod: testarLOD };
if (!isMainThread) atender(({ teste, args }) => { falhas = []; const r = TESTES[teste](...args); return { teste, falhas, ...r }; });
else {
  const args = lerArgs(), t0 = performance.now(), K = processosPadrao(args.processos), partes = Array.from({ length: K }, (_, k) => k);
  const res = await dividir(import.meta.url, [{ teste: 'geometrias', args: [] }, ...partes.map((k) => ({ teste: 'clipes', args: [k, K] })),
    { teste: 'lod', args: [0, K, true] }, ...partes.slice(1).map((k) => ({ teste: 'lod', args: [k, K, false] }))], { processos: K });
  const todas = res.flatMap((r) => r.falhas), de = (t) => res.filter((r) => r.teste === t), soma = (t, c) => de(t).reduce((n, r) => n + r[c], 0);
  const criados = soma('clipes', 'created'), distintos = soma('clipes', 'unique');
  if (!(distintos < criados)) todas.push('nenhum clipe idêntico foi compartilhado');
  console.log(de('geometrias')[0].texto);
  console.log(`  clipes: ${soma('clipes', 'comparados')} compartilhados iguais aos individuais; ${criados} criados → ${distintos} distintos`);
  console.log(`  LOD: ${de('lod')[0].personagens} personagens, ${soma('lod', 'niveis')} níveis reduzidos conferidos`);
  const dt = ((performance.now() - t0) / 1000).toFixed(1);
  if (todas.length) { console.error(`FALHOU (${todas.length}):\n  ` + todas.slice(0, 40).join('\n  ')); process.exit(1); }
  console.log(`multidao: ok (${dt}s, ${K} processos)`);
}
