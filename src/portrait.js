// portrait.js — retratos automáticos de personagens (HUD, diálogos, listas de NPCs).
//
//   import { portrait, portraitPNG, portraitBatch, disposePortraits } from './portrait.js';
//   const canvas = portrait(personagem, { renderer, size: 128, background: '#2a2a3a', expression: 'happy' });
//   const png = await portraitPNG(personagem, { size: 64, framing: 'bust' });   // Blob
//   const todos = portraitBatch([cfgA, cfgB, personagemC], { size: 96 });             // canvases
//   disposePortraits();   // ao sair da tela: libera o renderer e os alvos de render criados aqui
//
// Como funciona: o personagem é CLONADO (geometrias e materiais compartilhados, nada é copiado nem alterado),
// levado à pose de repouso e fotografado por uma câmera ortográfica frontal, centrada na cabeça, que enquadra
// cabelo, chapéu, orelhas e chifres (caixa da cabeça em espaço de mundo). O personagem do jogo — pose, animação,
// expressão, posição — nunca é tocado, então dá para tirar o retrato com o personagem no meio de uma luta.
//
// Pixel art nítida: a janela da câmera tem um número INTEIRO de pixels por voxel e suas bordas caem sobre a grade
// de voxels, então cada voxel vira um bloco de pixels exato (sem antialias, sem borrar). Para ampliar sem borrar
// use `scale` (inteiro) ou, em CSS, `image-rendering: pixelated`.
//
// Nada é criado ao importar. Sem `renderer`, um WebGLRenderer interno é criado na primeira chamada e reaproveitado
// até disposePortraits(). Com `renderer`, o estado dele (alvo de render, cor de fundo) é salvo e restaurado.
// O render é feito em um alvo (WebGLRenderTarget) sem MSAA; mapeamento de tons do renderer não se aplica a ele.

import * as THREE from 'three';
import { color } from 'guigo-voxel-engine';
import { S } from './common.js';
import { createCharacter } from './character.js';
import { headGeometry, buildFace } from './face.js';
import { legacyValue } from './legacyConfig.js';

/**
 * @typedef {object} LightOptions
 * @property {number} [ambient] intensidade da luz hemisférica (padrão 1,4, como no criador)
 * @property {number} [sun] intensidade da luz principal, vinda de cima à frente e à direita (padrão 2,2)
 * @property {number} [backlight] intensidade do contraluz azulado de trás (padrão 0,8)
 * @property {[number, number, number]} [direction] posição da luz principal (padrão [2, 4, 3])
 */
/**
 * @typedef {object} PortraitOptions
 * @property {THREE.WebGLRenderer} [renderer] renderer a usar (padrão: um interno, reaproveitado)
 * @property {number} [size] lado do retrato em pixels, sem a escala (padrão 128)
 * @property {number} [scale] ampliação inteira sem borrar, saída = size × scale (padrão 1)
 * @property {string | number | THREE.Color | null} [background] cor de fundo (CSS, 0xRRGGBB ou Color); sem ela o fundo é transparente
 * @property {string} [expression] expressão do retrato, sem mudar a do personagem (padrão: a atual dele)
 * @property {'face' | 'bust'} [framing] 'face' (cabeça inteira, padrão) ou 'bust' (cabeça e ombros)
 * @property {number} [yaw] giro horizontal da câmera em graus (padrão 0 = de frente; positivo mostra o lado esquerdo do personagem)
 * @property {number} [pitch] inclinação vertical da câmera em graus (padrão 0; positivo olha de cima)
 * @property {LightOptions | 'flat' | false} [light] iluminação ('flat' = só luz ambiente, sem sombreamento)
 * @property {number} [margin] folga em voxels em volta do enquadramento (padrão 1)
 * @property {number} [maxHeight] altura máxima do enquadramento, em voxels acima da base da cabeça (padrão 24; Infinity = chapéu inteiro, mas o rosto encolhe)
 * @property {boolean} [crisp] true (padrão): pixels por voxel inteiros; false: ajusta o enquadramento exato (pode borrar)
 * @property {boolean} [fit] false (padrão): escala fixa, igual para todos os personagens (janela de 24 voxels no
 *   'face' e 30 no 'bust'; o que passa sai do quadro). true: a janela se ajusta ao que a cabeça tem (cada retrato numa escala)
 * @property {boolean} [offscreen] true: devolve OffscreenCanvas (padrão: HTMLCanvasElement quando há `document`)
 */

// ======================================================================================
// Renderer interno e alvos de render
// ======================================================================================
/** @type {THREE.WebGLRenderer | null} */
let internalRenderer = null;
/** @type {Map<number, THREE.WebGLRenderTarget>} */
const internalTargets = new Map();

const hasDocument = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function createInternalRenderer() {
  const canvas = hasDocument() ? document.createElement('canvas')
    : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : null;
  if (!canvas) throw new Error('retrato: sem WebGL neste ambiente (passe `renderer` ou rode no navegador)');
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(1);
  return r;
}

function newTarget(size) {
  const rt = new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    depthBuffer: true, samples: 0, generateMipmaps: false,
  });
  rt.texture.colorSpace = THREE.SRGBColorSpace;   // o shader grava já em sRGB, como na tela
  return rt;
}

/** Libera o renderer interno e os alvos de render criados por este módulo (o `renderer` do chamador nunca é mexido). */
export function disposePortraits() {
  for (const rt of internalTargets.values()) rt.dispose();
  internalTargets.clear();
  if (internalRenderer) {
    internalRenderer.dispose();
    try { internalRenderer.forceContextLoss(); } catch { /* sem extensão: tudo bem */ }
    internalRenderer = null;
  }
}

/** Reúne renderer + alvo para uma ou mais fotos. `end()` devolve ao renderer o estado que ele tinha. */
function openSession(renderer, size) {
  let r = renderer, rt, owned = false;
  if (!r) {
    r = internalRenderer || (internalRenderer = createInternalRenderer());
    rt = internalTargets.get(size);
    if (!rt) { rt = newTarget(size); internalTargets.set(size, rt); }
  } else { rt = newTarget(size); owned = true; }
  const saved = { target: r.getRenderTarget(), color: r.getClearColor(new THREE.Color()), alpha: r.getClearAlpha(), autoClear: r.autoClear };
  return {
    renderer: r, rt,
    end() {
      r.setRenderTarget(saved.target); r.setClearColor(saved.color, saved.alpha); r.autoClear = saved.autoClear;
      if (owned) rt.dispose();
    },
  };
}

// ======================================================================================
// Pose de repouso, caixas e câmera
// ======================================================================================
const REST_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo',
  'SaiaF', 'SaiaT', 'SaiaD', 'SaiaE'];

/** Clona o personagem, leva o clone à pose de repouso e o coloca na origem. O original não é tocado. */
function cloneAtRest(character) {
  const root = character.group.clone(true);
  root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1); root.visible = true;
  root.traverse((o) => {
    if (REST_BONES.includes(o.name)) { o.quaternion.identity(); o.scale.set(1, 1, 1); }
  });
  const hips = root.getObjectByName('Quadril');
  if (hips && character.measurements) hips.position.set(0, character.measurements.leg * S, 0);   // a animação só mexe aqui
  root.updateMatrixWorld(true);
  return root;
}

/** Cantos (em espaço de mundo) das caixas das malhas de um objeto. */
function cornersOf(obj, output = []) {
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < 8; i++)
      output.push(new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld));
  });
  return output;
}

function addLights(scene, light) {
  if (light === false) return;
  if (light === 'flat') { scene.add(new THREE.AmbientLight(0xffffff, 2.6)); return; }
  const L = { ambient: 1.4, sun: 2.2, backlight: 0.8, direction: [2, 4, 3], ...(light || {}) };
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x3a3020, L.ambient));
  const sun = new THREE.DirectionalLight(0xffffff, L.sun); sun.position.set(...L.direction); scene.add(sun);
  const backlight = new THREE.DirectionalLight(0x9ab8ff, L.backlight); backlight.position.set(-3, 2, -3); scene.add(backlight);
}

const newCanvas = (w, h, offscreen) => {
  if (!offscreen && hasDocument()) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas === 'undefined') throw new Error('retrato: sem canvas neste ambiente');
  return new OffscreenCanvas(w, h);
};

// ======================================================================================
// Retrato
// ======================================================================================
/** Fotografa um personagem (ou uma configuração) com uma sessão já aberta. */
function shoot(input, opts, session) {
  const { size, scale, framing, margin, crisp } = opts;
  // aceita a configuração em vez do personagem: cria, fotografa e descarta
  const created = !input.group;
  const character = created ? createCharacter(input) : input;
  const clone = cloneAtRest(character);
  /** @type {THREE.BufferGeometry | null} */
  let faceGeo = null;
  try {
    // expressão só no clone: geometria nova do rosto, a do personagem do jogo fica como está
    const cfg = character.config || {}, expression = opts.expression && legacyValue('expression', opts.expression);
    if (expression && expression !== cfg.expression) {
      const mr = clone.getObjectByName('Cabeca')?.getObjectByName('Rosto');
      if (mr) { faceGeo = headGeometry(buildFace({ ...cfg, expression }), color(cfg.skin), 0); mr.geometry = faceGeo; }
    }
    const headBone = clone.getObjectByName('Cabeca');
    if (!headBone) throw new Error('retrato: personagem sem o osso "Cabeca"');

    // direção da câmera (de frente = +Z) e base da câmera
    const yaw = THREE.MathUtils.degToRad(opts.yaw), pitch = THREE.MathUtils.degToRad(opts.pitch);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const straight = Math.abs(opts.yaw) < 1e-6 && Math.abs(opts.pitch) < 1e-6;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);

    // pontos que o enquadramento precisa conter
    const points = cornersOf(headBone);
    // chapéus muito altos (mago) não podem encolher o rosto: o topo é cortado acima de `maxHeight` voxels
    // sobre a base da cabeça (cabelo, chifres, elmo viking e orelhas cabem; só a ponta do chapéu de mago some);
    // o limite de baixo é 5 voxels abaixo do queixo no 'face' e 8 no 'bust'
    const headBase = new THREE.Vector3().setFromMatrixPosition(headBone.matrixWorld);
    const topY = headBase.y + opts.maxHeight * S;
    // cabelo e barba compridos descem muito além do queixo: o fundo também é limitado (o que passa sai do quadro)
    const bottomY = headBase.y - (framing === 'bust' ? 8 : 5) * S;
    for (const p of points) p.y = Math.min(topY, Math.max(bottomY, p.y));
    if (framing === 'bust') {
      const m = character.measurements, base = new THREE.Vector3().setFromMatrixPosition(headBone.matrixWorld);
      const mid = (m ? m.tw / 2 + 1 + m.bw : 8) * S;
      for (const sx of [-1, 1]) points.push(new THREE.Vector3(sx * mid, base.y - 8 * S, 0));
    }
    const worldCenter = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    cam.position.copy(worldCenter).addScaledVector(dir, 10); cam.lookAt(worldCenter); cam.updateMatrixWorld(true);
    const inv = cam.matrixWorldInverse;
    const box = new THREE.Box3().setFromPoints(points.map((p) => p.clone().applyMatrix4(inv)));
    const w = (box.max.x - box.min.x) / S, alt = (box.max.y - box.min.y) / S;   // em voxels
    let needed = Math.max(w, alt) + 2 * margin;
    // escala fixa (padrão): todos os retratos na mesma escala, alinhados pela base da cabeça
    const fixed = !opts.fit;
    if (fixed) needed = framing === 'bust' ? 30 : 24;

    // pixels por voxel inteiros: a janela passa a medir tamanho/ppv voxels
    const ppv = crisp ? Math.max(1, Math.floor(size / needed)) : size / needed;
    const window = crisp && size / needed >= 1 ? size / ppv : needed;   // voxels
    let cx = (box.min.x + box.max.x) / 2 / S, cy = (box.min.y + box.max.y) / 2 / S;   // centro em voxels (espaço da câmera)
    if (fixed) {   // centro horizontal na cabeça; a borda de baixo da janela fica no limite de baixo (abaixo do queixo)
      const b = new THREE.Vector3(headBase.x, bottomY, headBase.z).applyMatrix4(inv);
      cx = b.x / S; cy = b.y / S - margin + window / 2;
    }
    if (crisp && straight) {   // câmera de frente: encaixa as bordas da janela na grade de voxels (o espaço da câmera tem a origem do mundo + 10 em z)
      const left = Math.round(cx + cam.position.x / S - window / 2), bottom = Math.round(cy + cam.position.y / S - window / 2);
      cx = left + window / 2 - cam.position.x / S; cy = bottom + window / 2 - cam.position.y / S;
    }
    cam.left = (cx - window / 2) * S; cam.right = (cx + window / 2) * S;
    cam.bottom = (cy - window / 2) * S; cam.top = (cy + window / 2) * S;
    cam.updateProjectionMatrix();

    // cena, luzes e render
    const scene = new THREE.Scene();
    scene.add(clone); addLights(scene, opts.light);
    const { renderer, rt } = session;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
    renderer.clear(); renderer.render(scene, cam);
    const buf = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);

    // inverte as linhas (o GL lê de baixo para cima) e passa para o canvas
    const line = size * 4, img = new Uint8ClampedArray(buf.length);
    for (let y = 0; y < size; y++) img.set(buf.subarray((size - 1 - y) * line, (size - y) * line), y * line);
    const data = new ImageData(img, size, size);
    const output = newCanvas(size * scale, size * scale, opts.offscreen);
    const ctx = output.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (opts.background == null && scale === 1) ctx.putImageData(data, 0, 0);
    else {
      const tmp = newCanvas(size, size, opts.offscreen);
      tmp.getContext('2d').putImageData(data, 0, 0);
      if (opts.background != null) { ctx.fillStyle = '#' + new THREE.Color(opts.background).getHexString(THREE.SRGBColorSpace); ctx.fillRect(0, 0, output.width, output.height); }
      ctx.drawImage(tmp, 0, 0, output.width, output.height);
    }
    scene.remove(clone);
    return output;
  } finally {
    if (faceGeo) faceGeo.dispose();   // só o do clone (a geometria compartilhada do personagem não é nossa)
    if (created) character.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  }
}

/** Preenche os padrões e valida as opções. */
function complete(o = {}) {
  const size = Math.max(8, Math.round(o.size ?? 128));
  const scale = Math.max(1, Math.round(o.scale ?? 1));
  if (o.framing && !['face', 'bust'].includes(o.framing)) throw new Error(`retrato: enquadramento "${o.framing}" desconhecido (use 'face' ou 'bust')`);
  return {
    ...o, size, scale, framing: o.framing || 'face', yaw: o.yaw ?? 0, pitch: o.pitch ?? 0,
    margin: o.margin ?? 1, maxHeight: o.maxHeight ?? 24, crisp: o.crisp !== false, background: o.background ?? null, light: o.light === undefined ? {} : o.light,
  };
}

/**
 * Tira o retrato de um personagem e devolve um canvas (HTMLCanvasElement, ou OffscreenCanvas sem `document`).
 * Não altera o personagem. Precisa de WebGL.
 * @param {import('./character.js').Character | object} character o personagem (ou a configuração dele, que é criada e descartada)
 * @param {PortraitOptions} [options]
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function portrait(character, options = {}) {
  const opts = complete(options);
  const session = openSession(opts.renderer, opts.size);
  try { return shoot(character, opts, session); } finally { session.end(); }
}

/** Converte um canvas em PNG. */
function toBlob(canvas) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type: 'image/png' });
  return new Promise((ok, error) => canvas.toBlob((b) => (b ? ok(b) : error(new Error('retrato: toBlob falhou'))), 'image/png'));
}

/**
 * Como retrato(), mas devolve o PNG (use para o botão "Baixar retrato" ou para salvar em disco).
 * @param {import('./character.js').Character | object} character
 * @param {PortraitOptions} [options]
 * @returns {Promise<Blob>}
 */
export function portraitPNG(character, options = {}) {
  try { return toBlob(portrait(character, options)); } catch (e) { return Promise.reject(e); }
}

/**
 * Tira vários retratos com um só renderer (e um só alvo de render).
 * Cada item é um personagem ou uma configuração (por exemplo de randomNpc()).
 * @param {Array<import('./character.js').Character | object>} list
 * @param {PortraitOptions} [options] valem para todos
 * @returns {Array<HTMLCanvasElement | OffscreenCanvas>}
 */
export function portraitBatch(list, options = {}) {
  const opts = complete(options);
  const session = openSession(opts.renderer, opts.size);
  try { return list.map((p) => shoot(p, opts, session)); } finally { session.end(); }
}
