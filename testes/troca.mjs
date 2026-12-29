// troca.mjs — troca de peças num personagem já criado (character.setPart / updateConfig, swap.js).
//
// Para uma amostra ampla de configurações × grupos: createCharacter(a) + setPart(grupo, campos de b) tem de dar a
// mesma geometria, os mesmos ossos e os mesmos clipes (hash bit a bit) que createCharacter(a + campos de b). Também:
// sem cache, com cache (e o cache não perde geometria de outro personagem), com LOD (os níveis acompanham), com
// vida no rosto, com o personagem posto na cena e no meio de uma animação; geometria que sai é liberada; o
// AnimationMixer continua (mesmas ações para clipes iguais; troca mantendo o tempo); addClip sobrevive.
// Mede o tempo de cada troca contra recriar o personagem, por grupo.
//
//   node testes/troca.mjs            (--rapido: amostra menor; --verboso: lista as diferenças; --processos 8)
//
// As trocas são divididas entre trabalhadores (paralelo.mjs). Todos montam a mesma lista de casos; nas partes com cache,
// cada um tem o seu cache e os seus vizinhos, que têm de seguir intactos, e o cache tem de esvaziar no fim. Os tempos são
// medidos com os outros trabalhadores rodando: compare troca com recriar, não com outra máquina (--processos 1 mede sozinho).
import { isMainThread } from 'node:worker_threads';
import * as THREE from 'three';
import * as P from '../src/index.js';
import { resumoObjeto, resumoClipe, lerArgs } from './comum.mjs';
import { voxelKey, headContentKey } from '../src/characterCache.js';
import { atender, dividir, processosPadrao } from './paralelo.mjs';

const args = lerArgs();
let falhas = [];   // as da tarefa em curso
const ok = (c, m) => { if (!c) falhas.push(m); return c; };
console.warn = () => {};   // avisos de normalize (arma que não cabe na mão…) não interessam aqui

// ---------------------------------------------------------------------------------------
// assinatura de um personagem: malhas (hash da geometria), ossos (transformações), clipes, saia, medidas
// ---------------------------------------------------------------------------------------
function assinatura(p) {
  const o = resumoObjeto(p.group);
  const clipes = Object.fromEntries(Object.entries(p.clips).map(([n, c]) => [n, resumoClipe(c).hash]));
  return { malhas: o.malhas, nos: o.nos, clipes, saia: JSON.stringify(p.group.userData.skirt || null), medidas: JSON.stringify(p.measurements), altura: p.heightMeters,
    config: JSON.stringify(p.config) };
}
function diferencas(x, y) {
  const d = [];
  for (const k of new Set([...Object.keys(x.malhas), ...Object.keys(y.malhas)])) if (x.malhas[k] !== y.malhas[k]) d.push('malha ' + k);
  if (x.nos !== y.nos) d.push('ossos');
  for (const k of new Set([...Object.keys(x.clipes), ...Object.keys(y.clipes)])) if (x.clipes[k] !== y.clipes[k]) d.push('clipe ' + k);
  for (const k of ['saia', 'medidas', 'altura', 'config']) if (x[k] !== y[k]) d.push(k);
  return d;
}
const geometrias = (root) => { const s = new Set(); root.traverse((o) => { if (o.isMesh && o.geometry) s.add(o.geometry); }); return s; };
// marca as geometrias descartadas
const descartadas = new WeakSet();
const disposeOriginal = THREE.BufferGeometry.prototype.dispose;
THREE.BufferGeometry.prototype.dispose = function () { descartadas.add(this); return disposeOriginal.call(this); };

// ---------------------------------------------------------------------------------------
// amostra: raças, prontos, aleatórios e NPCs; para cada grupo, os campos vêm de outra config da amostra
// ---------------------------------------------------------------------------------------
const N = args.rapido ? 14 : 40;
const configs = [
  ...Object.values(P.RACES).map((r) => ({ ...P.DEFAULT_CONFIG, ...r.config })),
  ...Object.values(P.CHARACTERS).map((r) => r.config),
  ...Array.from({ length: N }, (_, i) => (i % 2 ? P.randomConfig(1000 + i) : P.randomNpc(undefined, 77 + i))),
].map((c) => P.normalize(c));
// armas: metade da amostra com armas (o doador muda as armas)
const ARMAS = [['sword1H', ''], ['', 'shield'], ['sword1H', 'shield'], ['bow', ''], ['sword2H', ''], ['spear', 'dagger'], ['staff', 'wand'], ['rifle', ''], ['rocketLauncher', ''], ['', '']];
configs.forEach((c, i) => { if (i % 2 === 0) { const [d, e] = ARMAS[i % ARMAS.length]; Object.assign(c, P.normalize({ ...c, rightWeapon: P.weaponDefinition(d) ? d : '', leftWeapon: P.weaponDefinition(e) ? e : '' })); } });
const GRUPOS = Object.keys(P.PART_GROUPS);
const campos = (cfg, g) => Object.fromEntries(P.PART_GROUPS[g].filter((k) => k in cfg).map((k) => [k, cfg[k]]));
const casos = [];
configs.forEach((a, i) => {
  for (const [j, g] of GRUPOS.entries()) {
    const b = configs[(i * 7 + j * 3 + 5) % configs.length];
    const v = campos(b, g);
    if (Object.keys(v).some((k) => JSON.stringify(v[k]) !== JSON.stringify(a[k]))) casos.push({ a, g, v });
  }
});
// casos escolhidos: saia entra/sai, asas/rabo/capa entram/saem, chapéu, busto, aljava, presas
const base = P.normalize(P.DEFAULT_CONFIG);
const completa = P.normalize({ ...P.DEFAULT_CONFIG, hair: 'longBraided', top: 'tunicWide', bottom: 'layeredSkirt', shoes: 'cuffedBoots', accessories: ['wideCape'] });
const ESCOLHIDOS = [
  ['bottom', { bottom: 'longSkirt' }], ['bottom', { bottom: 'ruffledSkirt' }], ['bottom', { bottom: 'pants' }], ['bottom', { bottomColor1: '2F4F8F' }],
  ['accessories', { accessories: ['fairyWings'] }], ['accessories', { accessories: ['batWings', 'dragonTail', 'quiver'] }], ['accessories', { accessories: [] }],
  ['accessories', { accessoryColor: 'A8E6FF' }], ['head', { headwear: 'wizardHat' }], ['head', { headwear: 'hood', hair: 'long' }], ['head', { hair: 'bald' }], ['head', { glasses: 'round', earrings: 'hoop' }], ['head', { glasses: 'sun', glassesColor: 'C9A227', earringsColor: '8E44AD', earrings: 'many' }], ['head', { headwear: 'hood', glasses: 'square' }],
  ['head', { hairColor: '4A7BD8' }], ['face', { mouth: 'tusks' }], ['face', { eyes: 'cross', expression: 'angry' }], ['top', { topColor2: 'C9A227' }],
  ['top', { top: 'gothic' }], ['shoes', { shoes: 'barefoot' }], ['gloves', { gloves: 'metal' }], ['body', { breasts: false }], ['body', { height: 'short', width: 'wide' }],
  ['body', { skin: '7C9CC9' }], ['weapons', { rightWeapon: 'sword1H', leftWeapon: 'shield' }], ['weapons', { rightWeaponColor1: 'C9A227' }],
  // níveis de detalhe (parts/detail.js): roupas com desenho próprio, capas e fitas que usam topColor2
  ['top', { top: 'tunicScarf' }], ['bottom', { bottom: 'pleatedSkirt' }], ['top', { top: 'robeOpen' }], ['bottom', { bottom: 'layeredSkirt' }], ['shoes', { shoes: 'cuffedBoots' }],
  ['head', { hair: 'longBraided', hairColor2: 'F0A050' }], ['head', { hair: 'ponytailLayered', headwear: 'featherHat' }], ['accessories', { accessories: ['wideCape'] }],
];
for (const [g, v] of ESCOLHIDOS) for (const a of [base, configs[1], configs[3]]) casos.push({ a, g, v });
for (const v of [{ topColor2: 'C9A227' }, { topColor1: '2F4F8F' }, { top: 'robeBrooch' }]) casos.push({ a: completa, g: 'top', v });
casos.push({ a: completa, g: 'bottom', v: { bottomColor1: '7A1A1F' } });
// só cores (sem mudar a forma: os clipes não são refeitos)
const CORES = /Color|^skin$/;
configs.slice(0, args.rapido ? 6 : 16).forEach((a, i) => {
  for (const g of ['head', 'top', 'bottom', 'shoes', 'gloves', 'accessories', 'weapons']) {
    const b = configs[(i * 5 + g.length) % configs.length];
    const v = Object.fromEntries(Object.entries(campos(b, g)).filter(([k, x]) => CORES.test(k) && x && JSON.stringify(x) !== JSON.stringify(a[k])));
    if (Object.keys(v).length) casos.push({ a, g, v, rotulo: g + ' (cores)' });
  }
});

// ---------------------------------------------------------------------------------------
// 0. tabela de dependências: campo a campo, as partes cujos voxels mudam de fato estão entre as que a troca refaz
// ---------------------------------------------------------------------------------------
const chaveGeo = (k) => { const g = new THREE.BufferGeometry(); g.userData.k = k; return g; };
const FABRICAS = {
  voxels: (v) => chaveGeo(voxelKey(v)),
  head: (face, skin) => chaveGeo(headContentKey(face, skin)),
  bust: (tx0, tx1, z0, tL, size, cor) => { const l = [tx0, tx1, z0, tL, size]; for (let x = tx0; x < tx1; x++) for (let y = 0; y < tL; y++) l.push(cor(x, y).join()); return chaveGeo(l.join(';')); },
};
/** Chave de cada parte (voxels, sem gerar malha), montadas na ordem de createCharacter. */
function chavesDasPartes(cfg) {
  const ctx = P.context(cfg, { geometries: FABRICAS });
  const ch = (descs) => { const out = []; const vis = (d) => { if (!d) return; out.push(d.name, d.pos.join(), ...d.meshes.map((m) => m.geometry.userData.k)); (d.children || []).forEach(vis); }; descs.forEach(vis); return out.join('|'); };
  const k = {};
  k.torso = P.torsoMeshes(ctx).map((m) => m.geometry.userData.k).join('|');
  k.cape = ch([P.capePart(ctx)]);
  k.legs = ch([P.legPart(ctx, -1), P.legPart(ctx, 1)]);
  const sk = P.skirtPart(ctx); k.skirt = sk ? ch([sk.part]) + JSON.stringify(sk.info) : '-';
  k.arms = ch([P.armPart(ctx, -1), P.armPart(ctx, 1)]);
  const h = P.hairMesh(ctx); k.hair = h ? h.geometry.userData.k : '-';
  k.face = P.faceMesh(ctx).geometry.userData.k;
  k.wings = ch(P.wingParts(ctx));
  k.tail = ch([P.tailPart(ctx)]);
  return k;
}
/** As configurações nº k, k + K, k + 2K… Devolve grupo → partes que mudaram de fato em alguma troca. */
function testarTabela(k, K) {
  const descobertas = {};
  const doadores = args.rapido ? 2 : 4;
  const todosCampos = GRUPOS.filter((g) => g !== 'weapons').flatMap((g) => P.PART_GROUPS[g].map((f) => [g, f]));
  const cacheChaves = new Map();
  const chaves = (c) => { const j = JSON.stringify(c); if (!cacheChaves.has(j)) cacheChaves.set(j, chavesDasPartes(c)); return cacheChaves.get(j); };
  configs.forEach((a, i) => {
    if (i % K !== k) return;
    const ka = chaves(a);
    for (const [g, f] of todosCampos) for (let d = 0; d < doadores; d++) {
      const b = configs[(i * 11 + d * 7 + f.length) % configs.length];
      if (JSON.stringify(a[f]) === JSON.stringify(b[f])) continue;
      const a2 = P.normalize({ ...a, [f]: b[f] }), kb = chaves(a2);
      const plano = P.partsToRebuild(a, a2).parts;
      for (const parte of P.SWAP_PARTS) if (ka[parte] !== kb[parte]) {
        (descobertas[g] ??= new Set()).add(parte);
        ok(plano.has(parte), `[tabela] ${f}: ${JSON.stringify(a[f])} → ${JSON.stringify(b[f])} muda "${parte}", que a troca não refaz`);
      }
    }
  });
  return { descobertas };
}

// ---------------------------------------------------------------------------------------
// 1. sem cache: setPart(a → b) = createCharacter(b), geometria que sai é liberada, nada vaza
// ---------------------------------------------------------------------------------------
let comparados = 0;
function compara(rotulo, p, b) {
  const x = assinatura(p), y = assinatura(b);
  const d = diferencas(x, y);
  comparados++;
  return ok(!d.length, `${rotulo}: ${d.slice(0, 6).join(', ')}${d.length > 6 ? '…' : ''}`);
}
/** Os casos nº k, k + K, k + 2K… Devolve grupo → { troca: [], recriar: [], clipes: n, total: n, partes }. */
function testarSemCache(parte, K) {
 const tempos = {};
 for (const [k, { a, g, v, rotulo }] of casos.entries()) {
  if (k % K !== parte) continue;
  const p = P.createCharacter(a);
  const antes = geometrias(p.group);
  const ta = performance.now();
  const r = p.setPart(g, v);
  const dt = performance.now() - ta;
  const tb = performance.now();
  const b = P.createCharacter({ ...a, ...v });
  const dr = performance.now() - tb;
  const rot = `[sem cache] ${g} ${JSON.stringify(v).slice(0, 80)} (caso ${k})`;
  compara(rot, p, b);
  const depois = geometrias(p.group);
  for (const geo of antes) if (!depois.has(geo)) ok(descartadas.has(geo), `${rot}: geometria que saiu não foi liberada`);
  for (const geo of depois) ok(!descartadas.has(geo), `${rot}: malha com geometria liberada`);
  const tm = (tempos[rotulo || g] ??= { troca: [], recriar: [], clipes: 0, total: 0, partes: new Map() });
  tm.troca.push(dt); tm.recriar.push(dr); tm.total++; if (r.clipsChanged) tm.clipes++;
  for (const pt of r.parts) tm.partes.set(pt, (tm.partes.get(pt) || 0) + 1);
  p.dispose(); b.dispose();
  for (const geo of depois) ok(descartadas.has(geo), `${rot}: dispose() não liberou uma geometria`);
 }
 return { tempos };
}

/** Trocas em sequência no mesmo personagem (a → b → c → a) e a volta ao começo. */
function testarSequencia() {
  const p = P.createCharacter(configs[0]);
  let cfg = configs[0];
  for (let i = 1; i < 25; i++) {
    const g = GRUPOS[i % GRUPOS.length], v = campos(configs[(i * 5) % configs.length], g);
    p.setPart(g, v); cfg = { ...cfg, ...v };
    const b = P.createCharacter(cfg);
    compara(`[sequência] passo ${i} (${g})`, p, b); b.dispose();
  }
  p.updateConfig(configs[0]);
  const b = P.createCharacter({ ...cfg, ...configs[0] });
  compara('[sequência] volta à config inicial', p, b); b.dispose(); p.dispose();
}

// ---------------------------------------------------------------------------------------
// 2. com cache: igual a createCharacter(b, { cache }); o cache não perde geometria de outro personagem
// ---------------------------------------------------------------------------------------
function testarComCache(parte, K) {
  const cache = P.characterCache();
  const vizinhos = configs.slice(0, 8).map((c) => P.createCharacter(c, { cache }));
  const assinaturasVizinhos = vizinhos.map((p) => assinatura(p));
  const amostra = casos.filter((_, i) => i % 3 === 0);
  for (const [k, { a, g, v }] of amostra.entries()) {
    if (k % K !== parte) continue;
    const p = P.createCharacter(a, { cache });
    p.setPart(g, v);
    const b = P.createCharacter({ ...a, ...v }, { cache });
    compara(`[cache] ${g} ${JSON.stringify(v).slice(0, 60)} (caso ${k})`, p, b);
    ok([...geometrias(p.group)].every((geo) => !descartadas.has(geo)), `[cache] ${g}: malha com geometria liberada`);
    p.dispose(); b.dispose();
  }
  vizinhos.forEach((p, i) => {
    if (!parte) compara(`[cache] vizinho ${i} intacto`, p, { ...p, group: p.group });
    ok(!diferencas(assinatura(p), assinaturasVizinhos[i]).length, `[cache] vizinho ${i} mudou`);
    ok([...geometrias(p.group)].every((geo) => !descartadas.has(geo)), `[cache] vizinho ${i} perdeu uma geometria compartilhada`);
  });
  vizinhos.forEach((p) => p.dispose());
  const st = cache.stats();
  ok(st.geometries.entries === 0 && st.geometries.references === 0, `[cache] sobrou geometria no cache depois de tudo descartado: ${JSON.stringify(st.geometries)}`);
  ok(st.clips.sets === 0 && st.clips.references === 0, `[cache] sobrou conjunto de clipes no cache: ${JSON.stringify(st.clips)}`);
}

// ---------------------------------------------------------------------------------------
// 2b. giro: trocar de arma ou de roupa não mexe em rotation.y (nem na ordem) de quem olha além de 90°
// ---------------------------------------------------------------------------------------
function testarGiro() {
 for (const ordem of ['XYZ', 'YXZ']) for (const lod of [false, true]) {
  const p = (lod ? P.createCharacterLOD : P.createCharacter)({ ...P.DEFAULT_CONFIG }), m = new THREE.AnimationMixer(p.group), g = p.group.rotation;
  m.clipAction(p.clips.Idle).play(); m.update(0.1); g.order = ordem; g.y = 2.5;
  for (const v of [{ rightWeapon: 'sword1H' }, { bottom: 'longSkirt' }, { height: 'tall' }]) p.updateConfig(v, { mixer: m });
  ok(g.x === 0 && g.y === 2.5 && g.z === 0 && g.order === ordem, `[giro] ${ordem}: ${g.toArray()}`);
  g.y = 2; const f = new THREE.Vector3(0, 0, 1).applyQuaternion(p.group.quaternion);
  ok(Math.abs(Math.atan2(f.x, f.z) - 2) < 1e-9, `[giro] ${ordem}: olha para o lado errado`);
  p.dispose();
 }
}

// ---------------------------------------------------------------------------------------
// 3. LOD: os níveis acompanham (igual a createCharacterLOD(b)), no nível em que estavam
// ---------------------------------------------------------------------------------------
function testarLOD(parte, K) {
  const cache = P.characterCache();
  for (const [k, { a, g, v }] of casos.filter((_, i) => i % 9 === 0).entries()) {
    if (k % K !== parte) continue;
    const p = P.createCharacterLOD(a, { cache, level: 1 });
    p.setPart(g, v);
    const b = P.createCharacterLOD({ ...a, ...v }, { cache, level: 1 });
    compara(`[LOD] ${g} ${JSON.stringify(v).slice(0, 60)} (caso ${k})`, p, b);
    ok(JSON.stringify(p.lod.triangles) === JSON.stringify(b.lod.triangles), `[LOD] ${g}: triângulos dos níveis diferentes`);
    ok(p.lod.level === 1 && p.group.getObjectByName('LOD1').visible && !p.group.getObjectByName('Tronco').children[0].visible, `[LOD] ${g}: não ficou no nível 1`);
    p.lod.setLevel(0);
    ok(!p.group.getObjectByName('LOD1').visible && p.group.getObjectByName('Tronco').children[0].visible, `[LOD] ${g}: setLevel(0) depois da troca`);
    p.dispose(); b.dispose();
  }
  const st = cache.stats();
  ok(st.geometries.entries === 0, `[LOD] sobrou geometria no cache: ${JSON.stringify(st.geometries)}`);
}

// ---------------------------------------------------------------------------------------
// 4. vida no rosto, personagem na cena e no meio de uma animação, mixer contínuo, addClip
// ---------------------------------------------------------------------------------------
function testarCena() {
 {
  // vida no rosto: as 12 geometrias são refeitas para o rosto novo
  const p = P.createCharacter(base), vp = p.createFaceLife({ seed: 3 });
  p.setPart('face', { eyes: 'cross', eyeColor: 'C0392B', mouth: 'fangs' });
  p.setPart('body', { skin: '8D5A3E' });
  const b = P.createCharacter({ ...base, eyes: 'cross', eyeColor: 'C0392B', mouth: 'fangs', skin: '8D5A3E' }), vb = b.createFaceLife({ seed: 3 });
  for (let i = 0; i < 40; i++) { vp.update(0.1); vb.update(0.1); }
  compara('[vida no rosto] olhos, boca e pele', p, b);
  vp.say('olá'); vb.say('olá'); vp.update(0.2); vb.update(0.2);
  compara('[vida no rosto] falando', p, b);
  p.dispose(); b.dispose();
 }
 {
  // na cena, deslocado e girado, no meio de Walk, com um objeto do jogo preso à mão: a troca vê o personagem em repouso
  const cena = new THREE.Scene(), suporte = new THREE.Group(); suporte.position.set(5, 1, -3); suporte.rotation.y = 1.2; cena.add(suporte);
  const p = P.createCharacter(base);
  suporte.add(p.group); p.group.position.set(2, 0, 1); p.group.rotation.y = 0.7;
  const tocha = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.05)); tocha.name = 'Tocha';
  p.group.getObjectByName('AntebracoE').add(tocha);
  const mixer = new THREE.AnimationMixer(p.group);
  const andar = mixer.clipAction(p.clips.Walk).play(), parado = mixer.clipAction(p.clips.Idle).play(); parado.weight = 0.3;
  const clipeJogo = new THREE.AnimationClip('Acenar', 1, [new THREE.QuaternionKeyframeTrack('PernaD.quaternion', [0, 1], [-0.7, 0, 0, 0.714, 0, 0, 0, 1])]);
  ok(p.addClip(clipeJogo) !== clipeJogo, '[addClip] com a saia curta do padrão, o clipe deveria ser limitado');
  mixer.update(0.37);
  const tempoAndar = andar.time;
  const pose = (n) => p.group.getObjectByName(n).quaternion.toArray().join(',');
  const poseAntes = ['PernaD', 'BracoE', 'Tronco'].map(pose);
  const r = p.setPart('bottom', { bottom: 'longSkirt' }, { mixer });
  ok(['PernaD', 'BracoE', 'Tronco'].map(pose).join() === poseAntes.join(), '[cena] a pose do mixer não voltou depois da troca');
  ok(tocha.parent && tocha.parent.name === 'AntebracoE', '[cena] o objeto do jogo saiu da mão');
  ok(p.group.parent === suporte && Math.abs(p.group.position.x - 2) < 1e-9, '[cena] o personagem saiu do lugar');
  const b = P.createCharacter({ ...base, bottom: 'longSkirt' });
  const x = assinatura(p), y = assinatura(b);
  delete x.malhas['Quadril/Tronco/BracoE/AntebracoE/Tocha']; delete x.clipes.Acenar;
  ok(!diferencas({ ...x, nos: '' }, { ...y, nos: '' }).length, `[cena] diferente de createCharacter: ${diferencas({ ...x, nos: '' }, { ...y, nos: '' }).join(', ')}`);
  // mixer: Walk e Idle mudaram (passo limitado pela saia): as ações novas seguem do mesmo ponto
  ok(r.clipsChanged && r.changedClips.includes('Walk'), '[mixer] Walk deveria ter mudado com a saia longa');
  const novaAndar = r.actions.get(andar), novaParado = r.changedClips.includes('Idle') ? r.actions.get(parado) : parado;
  ok(novaAndar && novaAndar.getClip() === p.clips.Walk && novaAndar.isRunning() && Math.abs(novaAndar.time - tempoAndar) < 1e-9, '[mixer] Walk não continuou no mesmo tempo');
  ok(novaParado && novaParado.getClip() === p.clips.Idle && Math.abs(novaParado.weight - 0.3) < 1e-9 && novaParado.isRunning(), '[mixer] Idle não seguiu com o mesmo peso');
  ok(!andar.isRunning() && !mixer.existingAction(r.previousClips.Walk), '[mixer] a ação velha de Walk ficou no mixer');
  // addClip sobrevive e, com a saia nova, é limitado de novo a partir do clipe do jogo
  ok(p.hasClip('Acenar') && p.clips.Acenar !== clipeJogo && r.changedClips.includes('Acenar'), '[addClip] o clipe do jogo não foi limitado à saia nova');
  p.setPart('bottom', { bottom: 'pants' }, { mixer });
  ok(p.clips.Acenar === clipeJogo, '[addClip] sem saia, deveria voltar o clipe do jogo');
  // troca que não muda a forma: os clipes continuam os mesmos objetos (as ações seguem sem troca)
  const antes = { ...p.clips };
  const r2 = p.setPart('top', { topColor1: '7A3E8E' }, { mixer });
  ok(!r2.clipsChanged && Object.keys(antes).every((n) => antes[n] === p.clips[n]), '[mixer] só cor: os clipes deveriam continuar os mesmos');
  const r3 = p.setPart('head', { headwear: 'wizardHat' }, { mixer });
  ok(r3.parts.join() === 'hair', `[tabela] chapéu deveria refazer só o cabelo: ${r3.parts}`);
  ok(Object.keys(antes).filter((n) => !r3.changedClips.includes(n)).every((n) => antes[n] === p.clips[n]), '[mixer] clipe igual virou outro objeto');
  for (let i = 0; i < 30; i++) mixer.update(1 / 30);
  ok(p.group.getObjectByName('PernaD').quaternion.toArray().every(Number.isFinite), '[mixer] pose inválida depois das trocas');
  // removeClip sobrevive
  p.removeClip('Jump');
  p.setPart('accessories', { accessories: ['batWings'] });
  ok(!p.hasClip('Jump') && p.hasClip('Idle'), '[removeClip] o clipe removido voltou');
  // equipWeapons usa a troca (mesmos clipes que createCharacter com as armas)
  P.equipWeapons(p, { rightWeapon: 'sword1H' });
  ok(p.weapons && p.weapons.D && p.config.rightWeapon === 'sword1H', '[equipWeapons] arma não presa');
  const pw = P.equipWeapons(P.createCharacter(base), { rightWeapon: 'spear', leftWeapon: '' }), bw = P.createCharacter({ ...base, rightWeapon: 'spear', leftWeapon: '' });
  compara('[equipWeapons] igual a createCharacter com a arma', pw, bw); pw.dispose(); bw.dispose();
  p.dispose(); b.dispose();
 }
 // validação de setPart
 {
  const p = P.createCharacter(base);
  let msg = '';
  try { p.setPart('head', { top: 'robe' }); } catch (e) { msg = e.message; }
  ok(msg.includes('não é campo do grupo "head"'), 'setPart com campo de outro grupo deveria lançar');
  try { msg = ''; p.setPart('chapeu', {}); } catch (e) { msg = e.message; }
  ok(msg.includes('grupo desconhecido'), 'setPart com grupo desconhecido deveria lançar');
  const r = p.setPart('top', { top: p.config.top });
  ok(!r.parts.length && !r.clipsChanged, 'setPart sem mudança não deveria refazer nada');
  p.dispose();
 }
}

// ---------------------------------------------------------------------------------------
// relatório
// ---------------------------------------------------------------------------------------
const TESTES = { tabela: testarTabela, semCache: testarSemCache, sequencia: testarSequencia, comCache: testarComCache, giro: testarGiro, lod: testarLOD, cena: testarCena };
if (!isMainThread) atender(({ teste, args }) => { falhas = []; comparados = 0; const r = TESTES[teste](...args); return { teste, falhas, comparados, ...r }; });
else {
const t0 = performance.now(), K = processosPadrao(args.processos), dividido = (teste, n) => Array.from({ length: n }, (_, k) => ({ teste, args: [k, n] }));
const res = await dividir(import.meta.url, [...dividido('semCache', K * 3), { teste: 'sequencia', args: [] }, ...dividido('comCache', K), ...dividido('lod', K), ...dividido('tabela', K),
  { teste: 'cena', args: [] }, { teste: 'giro', args: [] }], { processos: K });
falhas = res.flatMap((r) => r.falhas); comparados = res.reduce((n, r) => n + r.comparados, 0);
const descobertas = {}, tempos = {};
for (const r of res) {
  for (const [g, partes] of Object.entries(r.descobertas || {})) descobertas[g] = new Set([...(descobertas[g] || []), ...partes]);
  for (const [g, t] of Object.entries(r.tempos || {})) {
    const s = (tempos[g] ??= { troca: [], recriar: [], clipes: 0, total: 0, partes: new Map() });
    s.troca.push(...t.troca); s.recriar.push(...t.recriar); s.clipes += t.clipes; s.total += t.total;
    for (const [pt, n] of t.partes) s.partes.set(pt, (s.partes.get(pt) || 0) + n);
  }
}
console.log('tabela de dependências descoberta na amostra (partes cujos voxels mudaram ao trocar um campo do grupo):');
for (const g of GRUPOS) if (descobertas[g]) console.log(`  ${g.padEnd(12)} ${P.SWAP_PARTS.filter((p) => descobertas[g].has(p)).join(', ')}`);
const med = (l) => { const s = [...l].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
console.log('grupo                trocas  troca (mediana)  recriar (mediana)  clipes mudaram  partes refeitas (vezes)');
for (const g of Object.keys(tempos).sort((x, y) => GRUPOS.indexOf(x.split(' ')[0]) - GRUPOS.indexOf(y.split(' ')[0]) || x.length - y.length)) {
  const t = tempos[g];
  const partes = [...t.partes].sort((x, y) => y[1] - x[1]).map(([p, n]) => `${p} ${n}`).join(', ');
  console.log(`${g.padEnd(20)} ${String(t.total).padStart(6)}  ${med(t.troca).toFixed(1).padStart(12)} ms  ${med(t.recriar).toFixed(1).padStart(14)} ms  ${String(t.clipes).padStart(9)}/${t.total}  ${partes}`);
}
const tt = ((performance.now() - t0) / 1000).toFixed(1) + ' s';
if (falhas.length) {
  console.error(`FALHOU: ${falhas.length} problema(s) em ${comparados} comparações (${tt}):`);
  for (const f of falhas.slice(0, args.verboso ? Infinity : 40)) console.error(' -', f);
  process.exit(1);
}
console.log(`OK: troca de peças — ${comparados} comparações com createCharacter (sem cache, cache, LOD, vida no rosto, cena/mixer) (${tt}, ${K} processos)`);
}
