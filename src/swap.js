// swap.js — troca de peças num personagem já criado, sem recriá-lo (como setExpression e equipWeapons).
//
//   const p = createCharacter(cfg);
//   const mixer = new THREE.AnimationMixer(p.group);
//   mixer.clipAction(p.clips.Walk).play();
//   p.setPart('head', { headwear: 'wizardHat', headwearColor1: '5B3A8E' }, { mixer });   // a animação continua
//   p.setPart('bottom', { bottom: 'longSkirt' }, { mixer });   // saia: as pernas passam a caber nela (clipes refeitos)
//   p.updateConfig({ top: 'robe', shoes: 'heels' });            // vários grupos de uma vez
//
// Os ossos (Quadril, Tronco, Cabeca, BracoD…) e a hierarquia ficam: só a geometria das malhas afetadas é trocada
// nos mesmos objetos Mesh. Um osso que deixa de existir (Capa, Saia, AsaD/AsaE, Rabo) sai do personagem e é
// guardado: se voltar, é o MESMO objeto (o AnimationMixer guarda as ligações das trilhas pelo nome; um osso novo
// com o mesmo nome deixaria a ligação antiga apontando para o objeto que saiu).
//
// O que cada grupo obriga a remontar (as "partes" abaixo; a tabela completa está em PART_GROUPS e em partsToRebuild):
//
//   grupo        campos                                     partes
//   head         hair, hairColor(2), streakColor,           hair (modelo do cabelo + acessórios de cabeça + chapéu, que
//                headwear, headwearColor1/2, glasses(Color), earrings(Color)
//                                                          corta o cabelo); hairColor também: face (sobrancelhas) e
//                                                           tail (rabos felino/raposa têm a cor do cabelo)
//   face         expression, eyes, eyeColor(2), brows,      face (malha Rosto; com createFaceLife, as 12 geometrias da
//                mouth, blush, freckles, scar, facePaint,   vida no rosto); mouth também: hair (presas desenhadas no
//                paintColor                                 modelo do cabelo)
//   top          top, topColor1/2                           pelas receitas das peças velha e nova: torso (tronco, ombros,
//   bottom       bottom, bottomColor1/2                     busto), arms (braço e antebraço), legs, skirt (osso Saia);
//   shoes        shoes, shoeColor                           cores: as partes cujas receitas usam a cor (S1/S2, I1/I2, Z, L).
//   gloves       gloves, gloveColor                         Ex.: camisa → torso + arms; saia → skirt + torso (cinto);
//                                                           sapatos → legs; luvas → arms; topColor2 → também cape e
//                                                           hair (fitas do rabo de cavalo, maria-chiquinha, coque, trança)
//   accessories  accessories, accessoryColor(2)             pelo encaixe: headAccessory → hair, bodyAccessory → torso,
//                                                           cape, wings, tail; as cores: todas essas
//   weapons      rightWeapon, leftWeapon, …Archetype,       ossos ArmaD/ArmaE (malhas das armas); só as cores das armas
//                …WeaponColor1/2                            não refazem os clipes
//   body         height, width, breasts, bust, skin         tudo (medidas novas: posições dos ossos, armas, rosto)
//
// Uma peça de roupa com `draw` (registrada pelo jogo) pode desenhar em qualquer região: refaz torso, arms, legs e
// skirt. Uma peça registrada fora do pacote (cabelo, acessório, chapéu…) pode ler qualquer campo da configuração: a
// parte dela é refeita a qualquer troca. Um campo que esta tabela não conhece refaz tudo (exceto name e outfit).
// Dentro de uma parte refeita, a malha só é gerada de novo se os voxels mudaram (chave de conteúdo): trocar a camisa
// pode remontar os voxels das pernas, mas a malha delas fica a mesma.
//
// Pernas ou saia refeitas → os limites das pernas na saia são medidos de novo (legLimits). Os clipes são refeitos
// quando muda algo que eles leem: a FORMA de alguma malha (Roll, Death e Sit medem o contorno do corpo; trocar só
// cores não refaz), os ossos que existem, a saia, as armas nas mãos, as medidas ou um campo de CLIP_CONFIG_FIELDS.
// Clipes refeitos e iguais aos anteriores continuam sendo os MESMOS objetos (as ações do mixer seguem); os que
// mudaram vêm em `changedClips`. Passe `{ mixer }` para trocar as ações deles mantendo tempo, peso e laço
// (swapClipActions), ou faça você mesmo com o resultado. Clipes de addClip/removeClip sobrevivem (com saia nova,
// o clipe original do jogo é limitado de novo a ela).

import * as THREE from 'three';
import { S } from './common.js';
import { normalize } from './options.js';
import { context, torsoMeshes, capePart, legPart, armPart, hairMesh, faceMesh, wingParts, tailPart, skirtPart } from './parts.js';
import { legLimits } from './skirt.js';
import { createClips } from './animations/base.js';
import { attachWeapons, fistCenter, weaponsInHands, WEAPON_KEYS } from './weapons/registry.js';
import { cachedGeometries, animationClipKey, headContentKey, CLIP_CONFIG_FIELDS } from './characterCache.js';
import { buildFace } from './face.js';
import { partOrFallback, accessorySlot, isPackagePart } from './parts/store.js';

/**
 * Grupos de troca e os campos da configuração de cada um (os campos `name` e `outfit` valem em qualquer grupo).
 * @type {Record<'body' | 'head' | 'face' | 'top' | 'bottom' | 'shoes' | 'gloves' | 'accessories' | 'weapons', string[]>}
 */
export const PART_GROUPS = {
  body: ['height', 'width', 'breasts', 'bust', 'skin'],
  head: ['hair', 'hairColor', 'hairColor2', 'streakColor', 'headwear', 'headwearColor1', 'headwearColor2', 'glasses', 'glassesColor', 'earrings', 'earringsColor'],
  face: ['expression', 'eyes', 'eyeColor', 'eyeColor2', 'brows', 'mouth', 'blush', 'freckles', 'scar', 'facePaint', 'paintColor'],
  top: ['top', 'topColor1', 'topColor2'],
  bottom: ['bottom', 'bottomColor1', 'bottomColor2'],
  shoes: ['shoes', 'shoeColor'],
  gloves: ['gloves', 'gloveColor'],
  accessories: ['accessories', 'accessoryColor', 'accessoryColor2'],
  weapons: [...Object.values(WEAPON_KEYS.D), ...Object.values(WEAPON_KEYS.E)],
};
/** Campos aceitos em qualquer grupo e que não refazem nada (o nome vira o nome do grupo raiz). */
const SWAP_FREE_FIELDS = new Set(['name', 'outfit']);

/** Partes que a troca sabe refazer, na ordem da montagem (a mesma de createCharacter). */
export const SWAP_PARTS = ['torso', 'cape', 'legs', 'skirt', 'arms', 'hair', 'face', 'wings', 'tail'];
const SWAP_BODY = ['torso', 'legs', 'skirt', 'arms'];
const SWAP_CLOTHING = ['top', 'bottom', 'shoes', 'gloves'];
const SWAP_COLOR_TOKENS = { topColor1: 'S1', topColor2: 'S2', bottomColor1: 'I1', bottomColor2: 'I2', shoeColor: 'Z', gloveColor: 'L' };
// campo da receita de roupa → partes que o desenham (parts.js: torsoMeshes, armPart, legPart; skirt.js)
const SWAP_KEY_PARTS = {};
for (const [parts, keys] of [
  [['torso'], 'shirt vest collar breastplate tabard emblem straps scarf corset chestWrap buttons highCollar blouse sash cross neckBow bell neckline belt buckle bigBuckle'],
  [['torso', 'arms'], 'sleeves sleeve stripes mantle seams'],
  [['arms'], 'pauldrons cuff bigCuff wideSleeve puffed gloves gloveCuff bigGlove bracer longGlove'],
  [['legs'], 'pants pantsLength stockingLength shin shinLength legSeam boots barefoot heels'],
  [['skirt'], 'skirt fullSkirt apron'],
]) for (const k of keys.split(' ')) SWAP_KEY_PARTS[k] = parts;
// encaixe de acessório → parte
const SWAP_ACCESSORY_PARTS = { headAccessory: 'hair', bodyAccessory: 'torso', cape: 'cape', wings: 'wings', tail: 'tail' };
// encaixes desenhados (recebem a configuração inteira) → parte
const SWAP_DRAWN = { hair: 'hair', headwear: 'hair', mouth: 'hair', headAccessory: 'hair', bodyAccessory: 'torso', cape: 'cape', wings: 'wings', tail: 'tail' };

const swapSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Partes de uma receita de roupa (as duas peças, a velha e a nova, entram). */
function swapStyleParts(def, out) {
  if (!def) { SWAP_BODY.forEach((p) => out.add(p)); return; }
  for (const k of Object.keys(def.style || {})) (SWAP_KEY_PARTS[k] || SWAP_BODY).forEach((p) => out.add(p));
  if (def.draw) SWAP_BODY.forEach((p) => out.add(p));
}
/** A receita usa o token de cor (S1, I2…)? Valores: 'S1', 'S1+', ['I1', 0.3, 'I2'], ['S1', 2]… */
function swapUsesToken(v, token) {
  if (typeof v === 'string') return v.replace(/[+-]$/, '') === token;
  return Array.isArray(v) && v.some((x) => swapUsesToken(x, token));
}

/**
 * Partes a refazer quando a configuração vai de `prev` a `next` (as duas normalizadas).
 * @param {object} prev
 * @param {object} next
 * @returns {{ fields: string[], parts: Set<string>, weapons: boolean, weaponShapes: boolean, body: boolean, clips: boolean }}
 */
export function partsToRebuild(prev, next) {
  const fields = [...new Set([...Object.keys(prev), ...Object.keys(next)])].filter((k) => !swapSame(prev[k], next[k]));
  const parts = new Set();
  const r = { fields, parts, weapons: false, weaponShapes: false, body: false, clips: false };
  const all = () => SWAP_PARTS.forEach((p) => parts.add(p));
  const weaponFields = new Set(PART_GROUPS.weapons);
  for (const f of fields) {
    if (SWAP_FREE_FIELDS.has(f)) continue;
    if (CLIP_CONFIG_FIELDS.has(f)) r.clips = true;
    if (PART_GROUPS.body.includes(f)) { r.body = true; all(); continue; }
    if (weaponFields.has(f)) { r.weapons = true; continue; }
    switch (f) {
      case 'hair': case 'hairColor2': case 'streakColor': case 'headwear': case 'headwearColor1': case 'headwearColor2':
      case 'glasses': case 'glassesColor': case 'earrings': case 'earringsColor':   // óculos e brincos ficam no modelo do cabelo
        parts.add('hair'); if (f === 'hairColor2') parts.add('tail'); break;
      case 'hairColor': parts.add('hair'); parts.add('face'); parts.add('tail'); break;
      case 'mouth': parts.add('face'); parts.add('hair'); break;
      case 'accessoryColor': case 'accessoryColor2': ['hair', 'torso', 'cape', 'wings', 'tail'].forEach((p) => parts.add(p)); break;
      case 'accessories':
        for (const id of new Set([...(prev.accessories || []), ...(next.accessories || [])])) {
          if ((prev.accessories || []).includes(id) === (next.accessories || []).includes(id)) continue;
          const p = SWAP_ACCESSORY_PARTS[accessorySlot(id)];
          if (p) parts.add(p); else all();
        }
        break;
      default:
        if (PART_GROUPS.face.includes(f)) parts.add('face');
        else if (SWAP_CLOTHING.includes(f)) { swapStyleParts(partOrFallback(f, prev[f]), parts); swapStyleParts(partOrFallback(f, next[f]), parts); }
        else if (SWAP_COLOR_TOKENS[f]) {
          const token = SWAP_COLOR_TOKENS[f];
          for (const slot of SWAP_CLOTHING) {
            const def = partOrFallback(slot, next[slot]);
            if (!def) continue;
            if (def.draw) SWAP_BODY.forEach((p) => parts.add(p));
            for (const [k, v] of Object.entries(def.style || {})) if (swapUsesToken(v, token)) (SWAP_KEY_PARTS[k] || SWAP_BODY).forEach((p) => parts.add(p));
          }
          if (f === 'topColor2') { parts.add('cape'); parts.add('hair'); }   // capa e fitas do cabelo (rabo, maria-chiquinha, coque, trança)
        } else all();   // campo desconhecido (peça nova de outro módulo?): refaz tudo
    }
  }
  // peças registradas fora do pacote recebem a configuração inteira: a parte delas é refeita a qualquer troca
  if (fields.some((f) => !SWAP_FREE_FIELDS.has(f) && !weaponFields.has(f))) {
    for (const [slot, part] of Object.entries(SWAP_DRAWN)) {
      const ids = slot === 'hair' || slot === 'headwear' || slot === 'mouth' ? [next[slot]] : (next.accessories || []).filter((id) => accessorySlot(id) === slot);
      for (const id of ids) if (id && !isPackagePart(slot, id) && partOrFallback(slot, id)?.id === id) parts.add(part);
    }
  }
  if (r.weapons) {   // só as cores das armas não mudam a forma
    const a = weaponsInHands(prev, []), b = weaponsInHands(next, []);
    for (const L of ['D', 'E']) if ((a[L] && a[L].def.id) !== (b[L] && b[L].def.id)) r.weaponShapes = true;
  }
  if (r.body) r.weaponShapes = r.weapons = true;
  return r;
}

// ======================================================================================
// troca das ações do AnimationMixer
// ======================================================================================
/**
 * Troca, num AnimationMixer, as ações dos clipes que mudaram (mesmo nome, outro AnimationClip) por ações dos clipes
 * novos, mantendo tempo (proporcional, se a duração mudou), peso, velocidade, laço, pausa e um fade em curso. As ações
 * velhas param e saem do cache do mixer. Clipes que sumiram têm a ação parada.
 * @param {THREE.AnimationMixer} mixer
 * @param {Record<string, THREE.AnimationClip>} before clipes antes da troca (resultado.previousClips)
 * @param {Record<string, THREE.AnimationClip>} after clipes depois (character.clips)
 * @param {THREE.Object3D} [root] raiz das ações (padrão: a do mixer)
 * @returns {Map<THREE.AnimationAction, THREE.AnimationAction | null>} ação velha → ação nova (null = o clipe sumiu)
 */
export function swapClipActions(mixer, before, after, root = mixer.getRoot()) {
  const out = new Map();
  for (const [name, oldClip] of Object.entries(before || {})) {
    const newClip = after && after[name];
    if (newClip === oldClip) continue;
    const a = mixer.existingAction(oldClip, root);
    if (!a) continue;
    let b = null;
    if (newClip) {
      b = mixer.clipAction(newClip, root, a.blendMode);
      b.loop = a.loop; b.repetitions = a.repetitions; b.clampWhenFinished = a.clampWhenFinished;
      b.zeroSlopeAtStart = a.zeroSlopeAtStart; b.zeroSlopeAtEnd = a.zeroSlopeAtEnd;
      b.timeScale = a.timeScale; b.weight = a.weight; b.enabled = a.enabled;
      b.time = oldClip.duration > 0 && newClip.duration !== oldClip.duration ? a.time * newClip.duration / oldClip.duration : a.time;
      const ia = /** @type {any} */ (a), ib = /** @type {any} */ (b);
      ib._loopCount = ia._loopCount;
      // fade / warp em curso: o interpolador (do mixer) passa para a ação nova
      ib._weightInterpolant = ia._weightInterpolant; ia._weightInterpolant = null;
      ib._timeScaleInterpolant = ia._timeScaleInterpolant; ia._timeScaleInterpolant = null;
      if (a.isScheduled()) { b.play(); b.paused = a.paused; }
      else b.paused = a.paused;
    }
    a.stop();
    mixer.uncacheAction(oldClip, root);
    out.set(a, b);
  }
  return out;
}

// ======================================================================================
// troca no personagem
// ======================================================================================
/**
 * @typedef {object} PartSwapResult
 * @property {string[]} fields campos da configuração que mudaram
 * @property {string[]} parts partes refeitas (torso, cape, legs, skirt, arms, hair, face, wings, tail; weapons)
 * @property {string[]} meshes caminhos (a partir do grupo raiz) das malhas cuja geometria mudou, e dos ossos que
 *   entraram (+Capa) ou saíram (-Capa)
 * @property {boolean} clipsChanged algum clipe mudou (ou entrou, ou saiu): troque as ações (ou passe { mixer })
 * @property {string[]} changedClips nomes dos clipes que mudaram, entraram ou saíram
 * @property {Record<string, THREE.AnimationClip>} clips os clipes atuais (= character.clips)
 * @property {Record<string, THREE.AnimationClip>} previousClips os clipes de antes da troca
 * @property {Map<THREE.AnimationAction, THREE.AnimationAction | null> | null} actions com { mixer }: ação velha → nova
 * @property {number} ms tempo da troca (milissegundos)
 */

/**
 * @typedef {object} PartSwapOptions
 * @property {THREE.AnimationMixer} [mixer] troca as ações dos clipes que mudaram (swapClipActions), mantendo o tempo
 * @property {string[]} [warnings] recebe os avisos de normalize (senão vão para console.warn)
 * @property {boolean} [all] avançado: refaz todas as partes (os níveis de LOD precisam das fontes de todas)
 * @property {Map<THREE.BufferGeometry, import('./characterCache.js').GeometrySource>} [sources] avançado: recebe a
 *   fonte (voxels) de cada geometria refeita
 */

const swapPath = (o, root) => { const p = []; for (let x = o; x && x !== root; x = x.parent) p.unshift(x.name || (x.isMesh ? 'malha' : 'no')); return p.join('/'); };
const swapShape = (g) => (g && g.userData.shapeKey) || null;

/**
 * Aplica valores da configuração a um personagem já criado (uso interno de createCharacter: veja
 * character.updateConfig / character.setPart).
 * @param {any} st estado interno do personagem (character.js)
 * @param {object} values campos novos
 * @param {PartSwapOptions} [options]
 * @returns {PartSwapResult}
 */
export function updateCharacterConfig(st, values, options = {}) {
  const t0 = performance.now();
  const { root, cc, bake, owned, rest, spare } = st;
  const prev = st.cfg;
  const next = normalize({ ...prev, ...values }, options.warnings);
  const plan = partsToRebuild(prev, next);
  if (options.all) SWAP_PARTS.forEach((p) => plan.parts.add(p));
  const previousClips = st.clips;
  const result = { fields: plan.fields, parts: [], meshes: [], clipsChanged: false, changedClips: [], clips: previousClips, previousClips, actions: null, ms: 0 };
  Object.assign(prev, next);   // character.config é o mesmo objeto, atualizado
  for (const k of Object.keys(prev)) if (!(k in next)) delete prev[k];
  const cfg = prev;
  if (plan.fields.includes('name')) root.name = cfg.name || 'Personagem';
  if (!plan.parts.size && !plan.weapons && !plan.clips) { result.ms = performance.now() - t0; return result; }

  // ---- contexto novo; geometrias: cache (se houver) ou reaproveitamento das velhas de mesmo conteúdo ----
  const life = st.life();
  const rebuild = (p) => plan.parts.has(p);
  /** @type {THREE.BufferGeometry[]} */ const oldGeometries = [];
  const reuse = cc ? null : new Map();
  const ownedOf = (name) => { const b = st.bones.get(name); return (b && owned.get(b)) || []; };
  const partMeshes = {
    torso: () => ownedOf('Tronco'), cape: () => ownedOf('Capa'), legs: () => [...ownedOf('PernaD'), ...ownedOf('PernaE')],
    skirt: () => ownedOf('Saia'), arms: () => ['BracoD', 'AntebracoD', 'BracoE', 'AntebracoE'].flatMap(ownedOf),
    hair: () => ownedOf('Cabeca').slice(1), face: () => (life ? [] : ownedOf('Cabeca').slice(0, 1)), wings: () => [...ownedOf('AsaD'), ...ownedOf('AsaE')], tail: () => ownedOf('Rabo'),
  };
  for (const p of SWAP_PARTS) if (rebuild(p)) for (const me of partMeshes[p]()) {
    const g = me.geometry;
    if (!g) continue;
    oldGeometries.push(g);
    if (reuse && g.userData.contentKey && !reuse.has(g.userData.contentKey)) reuse.set(g.userData.contentKey, g);
  }
  const ctx = context(cfg, { bake, geometries: cachedGeometries(cc, { sources: options.sources || null, keys: true, reuse }) });
  const m = ctx.m;
  const measuresChanged = !swapSame(m, st.m);
  if (measuresChanged) Object.assign(st.m, m);
  ctx.m = st.m;
  st.ctx = ctx;
  st.setHeight((st.m.leg + ctx.tL + 2 + 16) * S);

  let shapeChanged = false;
  const changedMesh = (me, oldG) => {
    if (me.geometry === oldG) return;
    result.meshes.push(swapPath(me, root));
    if (!oldG || swapShape(oldG) === null || swapShape(oldG) !== swapShape(me.geometry)) shapeChanged = true;
  };
  /** Troca as malhas de um osso pelas novas (a geometria vai para os Mesh existentes). */
  const syncMeshes = (b, meshes, { from = 0, count = Infinity } = {}) => {
    const all = owned.get(b) || [];
    const old = all.slice(from, from + count);
    const out = [];
    meshes.forEach((nm, i) => {
      const me = old[i];
      if (me) { const og = me.geometry; me.geometry = nm.geometry; out.push(me); changedMesh(me, og); }
      else {
        const prevMesh = out[out.length - 1] || all[from - 1] || null;
        nm.material = st.face.material;   // o mesmo material das outras malhas (o contexto novo criou outro igual)
        swapInsert(b, nm, prevMesh);
        out.push(nm); result.meshes.push(swapPath(nm, root)); shapeChanged = true;
      }
    });
    for (const me of old.slice(meshes.length)) { result.meshes.push('-' + swapPath(me, root)); b.remove(me); shapeChanged = true; }
    owned.set(b, [...all.slice(0, from), ...out, ...all.slice(from + old.length)]);
  };
  /** Cria (ou reaproveita) o osso de uma parte, com malhas e filhos; `after` = nomes dos irmãos que vêm antes. */
  const syncPart = (desc, parent, after) => {
    let b = st.bones.get(desc.name);
    if (!b) {
      b = spare.get(desc.name) || new THREE.Group();
      spare.delete(desc.name);
      b.name = desc.name;
      let prevSibling = null;
      for (const n of after) { const s = n === '*meshes' ? (owned.get(parent) || []).slice(-1)[0] : st.bones.get(n); if (s && s.parent === parent) prevSibling = s; }
      swapInsert(parent, b, prevSibling);
      st.bones.set(desc.name, b); owned.set(b, []);
      result.meshes.push('+' + swapPath(b, root)); shapeChanged = true;
    }
    b.position.set(desc.pos[0] * S, desc.pos[1] * S, desc.pos[2] * S);
    rest.set(b, b.position.clone());
    if (desc.hand) b.userData.hand = desc.hand.map((v) => v * S);
    syncMeshes(b, desc.meshes);
    for (const f of desc.children || []) syncPart(f, b, []);
  };
  /** Tira o osso de uma parte que deixou de existir (guardado para voltar como o mesmo objeto). */
  const dropPart = (name) => {
    const b = st.bones.get(name);
    if (!b) return;
    for (const me of owned.get(b) || []) b.remove(me);
    owned.delete(b); st.bones.delete(name); rest.delete(b);
    result.meshes.push('-' + swapPath(b, root));
    if (b.parent) b.parent.remove(b);
    spare.set(name, b); shapeChanged = true;
  };
  const { hips, torso } = st;
  if (measuresChanged) { hips.position.set(0, st.m.leg * S, 0); rest.set(hips, hips.position.clone()); }

  // ---- partes, na ordem da montagem (as cores convertidas antes de cada desenho são as mesmas de createCharacter) ----
  const TORSO_AFTER = ['*meshes', 'Capa', 'BracoD', 'BracoE', 'Cabeca', 'AsaD', 'AsaE'];
  const HIPS_AFTER = ['Tronco', 'PernaD', 'PernaE', 'Saia', 'Rabo'];
  const before = (list, name) => list.slice(0, list.indexOf(name));
  const prevSkirt = JSON.stringify(root.userData.skirt || null);
  if (rebuild('torso')) syncMeshes(torso, torsoMeshes(ctx));
  if (rebuild('cape')) { const d = capePart(ctx); if (d) syncPart(d, torso, before(TORSO_AFTER, 'Capa')); else dropPart('Capa'); }
  if (rebuild('legs')) for (const s of [-1, 1]) { const d = legPart(ctx, s); syncPart(d, hips, before(HIPS_AFTER, d.name)); }
  if (rebuild('skirt')) {
    const sk = skirtPart(ctx);
    if (sk) { syncPart(sk.part, hips, before(HIPS_AFTER, 'Saia')); root.userData.skirt = sk.info; }
    else { dropPart('Saia'); delete root.userData.skirt; }
  }
  if (root.userData.skirt && (rebuild('legs') || rebuild('skirt'))) swapAtRest(st, () => legLimits(root));
  if (rebuild('arms')) for (const s of [-1, 1]) { const d = armPart(ctx, s); syncPart(d, torso, before(TORSO_AFTER, d.name)); }
  if (rebuild('hair') || rebuild('face')) {
    const head = st.bones.get('Cabeca');
    if (measuresChanged) { head.position.set(0, (ctx.tL + 2) * S, 0); rest.set(head, head.position.clone()); }
    // mesma ordem de headPart: cabelo, depois rosto
    if (rebuild('hair')) { const h = hairMesh(ctx); syncMeshes(head, h ? [h] : [], { from: 1 }); }
    if (rebuild('face')) {
      if (life) {
        life.refresh(cfg, { skin: ctx.skin });
        if (options.sources) options.sources.set(st.face.geometry, { kind: 'head', skin: ctx.skin, key: cc ? headContentKey(buildFace(cfg), ctx.skin, bake) : undefined });
      } else syncMeshes(head, [faceMesh(ctx)], { from: 0, count: 1 });
    }
  }
  if (rebuild('wings')) {
    const ws = wingParts(ctx);
    for (const name of ['AsaD', 'AsaE']) if (!ws.some((d) => d.name === name)) dropPart(name);
    for (const d of ws) syncPart(d, torso, before(TORSO_AFTER, d.name));
  }
  if (rebuild('tail')) { const d = tailPart(ctx); if (d) syncPart(d, hips, before(HIPS_AFTER, 'Rabo')); else dropPart('Rabo'); }
  if (plan.weapons) {
    const gone = swapWeaponBones(st).map((w) => '-' + swapPath(w, root));
    attachWeapons(root, cfg, { bake, warnings: options.warnings });
    const now = swapWeaponBones(st).map((w) => '+' + swapPath(w, root));
    result.meshes.push(...gone.filter((g) => !now.includes('+' + g.slice(1))), ...now);
  }
  const skirtChanged = JSON.stringify(root.userData.skirt || null) !== prevSkirt;

  // ---- geometrias velhas: as do cache voltam a ele; as próprias que não foram reaproveitadas são descartadas ----
  const inUse = new Set();
  for (const list of owned.values()) for (const me of list) inUse.add(me.geometry);
  for (const g of oldGeometries) {
    if (cc && g.userData.cacheKey) cc.geometries.release(g.userData.cacheKey);
    else if (!inUse.has(g)) g.dispose();
  }
  result.parts = SWAP_PARTS.filter(rebuild);
  if (plan.weapons) result.parts.push('weapons');

  // ---- clipes ----
  if (shapeChanged || skirtChanged || measuresChanged || plan.weaponShapes || plan.clips) {
    st.rebuildClips({ skirtChanged });
    const now = st.clips;
    for (const n of new Set([...Object.keys(previousClips), ...Object.keys(now)])) if (previousClips[n] !== now[n]) result.changedClips.push(n);
    result.clipsChanged = result.changedClips.length > 0;
    result.clips = now;
    if (options.mixer && result.clipsChanged) result.actions = swapClipActions(options.mixer, previousClips, now, root);
  }
  root.updateMatrixWorld(true);
  result.ms = performance.now() - t0;
  return result;
}

/** Põe `child` em `parent` logo depois de `prev` (null = no começo), sem disparar outros eventos além de 'added'. */
function swapInsert(parent, child, prev) {
  parent.add(child);   // vai para o fim
  const list = parent.children;
  list.splice(list.indexOf(child), 1);
  list.splice(prev ? list.indexOf(prev) + 1 : 0, 0, child);
}

/**
 * Roda `fn` com o personagem como recém-criado: ossos em repouso (posição de montagem, sem rotação), grupo raiz na
 * origem e sem pai, e só as peças do personagem (o que o jogo pendurou nos ossos e os níveis de LOD saem por um
 * instante). É assim que createClips, legLimits e a chave dos clipes no cache veem o personagem em createCharacter.
 * Tudo volta como estava ao fim (a pose do mixer inclusive).
 * @param {any} st estado interno do personagem
 * @param {() => any} fn
 */
export function swapAtRest(st, fn) {
  const { root, owned, rest } = st;
  const saved = [];
  const pose = (o, pos) => { saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); o.position.copy(pos); o.quaternion.identity(); o.scale.set(1, 1, 1); };
  for (const [o, pos] of rest) pose(o, pos);
  const weapons = swapWeaponBones(st);
  for (const w of weapons) pose(w, fistCenter(w.parent));
  // só as peças do personagem: ossos, malhas deles e as armas (com o que estiver dentro delas)
  const ours = new Set([root]);
  for (const [b, list] of owned) { ours.add(b); list.forEach((me) => ours.add(me)); }
  for (const w of weapons) w.traverse((o) => ours.add(o));
  const detached = [];
  root.traverse((o) => {
    if (!ours.has(o)) return;
    for (let i = o.children.length - 1; i >= 0; i--) if (!ours.has(o.children[i])) detached.push([o, i, o.children.splice(i, 1)[0]]);
  });
  const parent = root.parent;
  const rootT = [root.position.clone(), root.quaternion.clone(), root.scale.clone()];
  root.parent = null; root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  try { return fn(); } finally {
    root.parent = parent; root.position.copy(rootT[0]); root.quaternion.copy(rootT[1]); root.scale.copy(rootT[2]);
    for (let i = detached.length - 1; i >= 0; i--) { const [o, k, c] = detached[i]; o.children.splice(k, 0, c); }
    for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
    root.updateMatrixWorld(true);
  }
}

/** Ossos ArmaD / ArmaE presos aos antebraços (attachWeapons). */
function swapWeaponBones(st) {
  const out = [];
  for (const n of ['AntebracoD', 'AntebracoE']) {
    const f = st.bones.get(n);
    if (f) for (const c of f.children) if (c.name === 'ArmaD' || c.name === 'ArmaE') out.push(c);
  }
  return out;
}

/**
 * Refaz os clipes do pacote (no cache, se houver) e mantém os objetos dos que não mudaram; reaplica addClip/removeClip.
 * @param {any} st estado interno do personagem
 * @param {{ skirtChanged?: boolean }} [options]
 */
export function swapRebuildClips(st, { skirtChanged = false } = {}) {
  const { root, cc, cfg } = st, m = st.m;
  let base, key = null;
  swapAtRest(st, () => {
    if (cc) { const sh = cc.acquireClips(root, m, cfg, () => createClips(root, m, cfg)); base = { ...sh.clips }; key = sh.key; }
    else base = createClips(root, m, cfg);
  });
  if (!cc) {   // sem cache: o clipe igual ao anterior continua o mesmo objeto (as ações do mixer seguem)
    const old = st.baseClips || {};
    for (const [n, c] of Object.entries(base)) if (old[n] && old[n] !== c && swapClipKey(old[n]) === swapClipKey(c)) base[n] = old[n];
  }
  if (st.clipsKey) cc.releaseClips(st.clipsKey);
  st.clipsKey = key;
  st.setBaseClips(base, { relimit: skirtChanged });
}
const SWAP_CLIP_KEYS = new WeakMap();
function swapClipKey(c) { let k = SWAP_CLIP_KEYS.get(c); if (!k) SWAP_CLIP_KEYS.set(c, k = animationClipKey(c)); return k; }

/**
 * Valida o grupo e os campos de character.setPart.
 * @param {string} group
 * @param {object} values
 */
export function checkPartGroup(group, values) {
  const list = PART_GROUPS[group];
  if (!list) throw new TypeError(`setPart: grupo desconhecido "${group}" (use ${Object.keys(PART_GROUPS).join(', ')})`);
  const bad = Object.keys(values || {}).filter((k) => !list.includes(k) && !SWAP_FREE_FIELDS.has(k));
  if (bad.length) throw new TypeError(`setPart: ${bad.join(', ')} não ${bad.length > 1 ? 'são campos' : 'é campo'} do grupo "${group}" (${list.join(', ')}); use updateConfig para campos de vários grupos`);
}
