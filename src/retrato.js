// retrato.js — retratos automáticos de personagens (HUD, diálogos, listas de NPCs).
//
//   import { retrato, retratoPNG, retratosEmLote, liberarRetratos } from './retrato.js';
//   const canvas = retrato(personagem, { renderer, tamanho: 128, fundo: '#2a2a3a', expressao: 'feliz' });
//   const png = await retratoPNG(personagem, { tamanho: 64, enquadramento: 'busto' });   // Blob
//   const todos = retratosEmLote([cfgA, cfgB, personagemC], { tamanho: 96 });             // canvases
//   liberarRetratos();   // ao sair da tela: libera o renderer e os alvos de render criados aqui
//
// Como funciona: o personagem é CLONADO (geometrias e materiais compartilhados, nada é copiado nem alterado),
// levado à pose de repouso e fotografado por uma câmera ortográfica frontal, centrada na cabeça, que enquadra
// cabelo, chapéu, orelhas e chifres (caixa da cabeça em espaço de mundo). O personagem do jogo — pose, animação,
// expressão, posição — nunca é tocado, então dá para tirar o retrato com o personagem no meio de uma luta.
//
// Pixel art nítida: a janela da câmera tem um número INTEIRO de pixels por voxel e suas bordas caem sobre a grade
// de voxels, então cada voxel vira um bloco de pixels exato (sem antialias, sem borrar). Para ampliar sem borrar
// use `escala` (inteiro) ou, em CSS, `image-rendering: pixelated`.
//
// Nada é criado ao importar. Sem `renderer`, um WebGLRenderer interno é criado na primeira chamada e reaproveitado
// até liberarRetratos(). Com `renderer`, o estado dele (alvo de render, cor de fundo) é salvo e restaurado.
// O render é feito em um alvo (WebGLRenderTarget) sem MSAA; mapeamento de tons do renderer não se aplica a ele.

import * as THREE from 'three';
import { color } from 'guigo-voxel-engine';
import { S } from './comum.js';
import { criarPersonagem } from './personagem.js';
import { geometriaCabeca, montarRosto } from './rosto.js';

/**
 * @typedef {object} OpcoesLuz
 * @property {number} [ambiente] intensidade da luz hemisférica (padrão 1,4, como no criador)
 * @property {number} [sol] intensidade da luz principal, vinda de cima à frente e à direita (padrão 2,2)
 * @property {number} [contra] intensidade do contraluz azulado de trás (padrão 0,8)
 * @property {[number, number, number]} [direcao] posição da luz principal (padrão [2, 4, 3])
 */
/**
 * @typedef {object} OpcoesRetrato
 * @property {THREE.WebGLRenderer} [renderer] renderer a usar (padrão: um interno, reaproveitado)
 * @property {number} [tamanho] lado do retrato em pixels, sem a escala (padrão 128)
 * @property {number} [escala] ampliação inteira sem borrar, saída = tamanho × escala (padrão 1)
 * @property {string | number | THREE.Color | null} [fundo] cor de fundo (CSS, 0xRRGGBB ou Color); sem ela o fundo é transparente
 * @property {string} [expressao] expressão do retrato, sem mudar a do personagem (padrão: a atual dele)
 * @property {'rosto' | 'busto'} [enquadramento] 'rosto' (cabeça inteira, padrão) ou 'busto' (cabeça e ombros)
 * @property {number} [angulo] giro horizontal da câmera em graus (padrão 0 = de frente; positivo mostra o lado esquerdo do personagem)
 * @property {number} [inclinacao] inclinação vertical da câmera em graus (padrão 0; positivo olha de cima)
 * @property {OpcoesLuz | 'plana' | false} [luz] iluminação ('plana' = só luz ambiente, sem sombreamento)
 * @property {number} [margem] folga em voxels em volta do enquadramento (padrão 1)
 * @property {number} [alturaMax] altura máxima do enquadramento, em voxels acima da base da cabeça (padrão 24; Infinity = chapéu inteiro, mas o rosto encolhe)
 * @property {boolean} [nitido] true (padrão): pixels por voxel inteiros; false: ajusta o enquadramento exato (pode borrar)
 * @property {boolean} [ajustar] false (padrão): escala fixa, igual para todos os personagens (janela de 24 voxels no
 *   'rosto' e 30 no 'busto'; o que passa sai do quadro). true: a janela se ajusta ao que a cabeça tem (cada retrato numa escala)
 * @property {boolean} [offscreen] true: devolve OffscreenCanvas (padrão: HTMLCanvasElement quando há `document`)
 */

// ======================================================================================
// Renderer interno e alvos de render
// ======================================================================================
/** @type {THREE.WebGLRenderer | null} */
let rendererInterno = null;
/** @type {Map<number, THREE.WebGLRenderTarget>} */
const alvosInternos = new Map();

const temDocumento = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function criarRendererInterno() {
  const canvas = temDocumento() ? document.createElement('canvas')
    : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : null;
  if (!canvas) throw new Error('retrato: sem WebGL neste ambiente (passe `renderer` ou rode no navegador)');
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(1);
  return r;
}

function novoAlvo(tamanho) {
  const rt = new THREE.WebGLRenderTarget(tamanho, tamanho, {
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    depthBuffer: true, samples: 0, generateMipmaps: false,
  });
  rt.texture.colorSpace = THREE.SRGBColorSpace;   // o shader grava já em sRGB, como na tela
  return rt;
}

/** Libera o renderer interno e os alvos de render criados por este módulo (o `renderer` do chamador nunca é mexido). */
export function liberarRetratos() {
  for (const rt of alvosInternos.values()) rt.dispose();
  alvosInternos.clear();
  if (rendererInterno) {
    rendererInterno.dispose();
    try { rendererInterno.forceContextLoss(); } catch { /* sem extensão: tudo bem */ }
    rendererInterno = null;
  }
}

/** Reúne renderer + alvo para uma ou mais fotos. `fim()` devolve ao renderer o estado que ele tinha. */
function abrirSessao(renderer, tamanho) {
  let r = renderer, rt, proprio = false;
  if (!r) {
    r = rendererInterno || (rendererInterno = criarRendererInterno());
    rt = alvosInternos.get(tamanho);
    if (!rt) { rt = novoAlvo(tamanho); alvosInternos.set(tamanho, rt); }
  } else { rt = novoAlvo(tamanho); proprio = true; }
  const salvo = { alvo: r.getRenderTarget(), cor: r.getClearColor(new THREE.Color()), alfa: r.getClearAlpha(), autoClear: r.autoClear };
  return {
    renderer: r, rt,
    fim() {
      r.setRenderTarget(salvo.alvo); r.setClearColor(salvo.cor, salvo.alfa); r.autoClear = salvo.autoClear;
      if (proprio) rt.dispose();
    },
  };
}

// ======================================================================================
// Pose de repouso, caixas e câmera
// ======================================================================================
const OSSOS_REPOUSO = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];

/** Clona o personagem, leva o clone à pose de repouso e o coloca na origem. O original não é tocado. */
function clonarEmRepouso(personagem) {
  const raiz = personagem.grupo.clone(true);
  raiz.position.set(0, 0, 0); raiz.quaternion.identity(); raiz.scale.set(1, 1, 1); raiz.visible = true;
  raiz.traverse((o) => {
    if (OSSOS_REPOUSO.includes(o.name)) { o.quaternion.identity(); o.scale.set(1, 1, 1); }
  });
  const quadril = raiz.getObjectByName('Quadril');
  if (quadril && personagem.medidas) quadril.position.set(0, personagem.medidas.perna * S, 0);   // a animação só mexe aqui
  raiz.updateMatrixWorld(true);
  return raiz;
}

/** Cantos (em espaço de mundo) das caixas das malhas de um objeto. */
function cantosDe(obj, saida = []) {
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < 8; i++)
      saida.push(new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld));
  });
  return saida;
}

function montarLuzes(cena, luz) {
  if (luz === false) return;
  if (luz === 'plana') { cena.add(new THREE.AmbientLight(0xffffff, 2.6)); return; }
  const L = { ambiente: 1.4, sol: 2.2, contra: 0.8, direcao: [2, 4, 3], ...(luz || {}) };
  cena.add(new THREE.HemisphereLight(0xfff4e6, 0x3a3020, L.ambiente));
  const sol = new THREE.DirectionalLight(0xffffff, L.sol); sol.position.set(...L.direcao); cena.add(sol);
  const contra = new THREE.DirectionalLight(0x9ab8ff, L.contra); contra.position.set(-3, 2, -3); cena.add(contra);
}

const novoCanvas = (w, h, offscreen) => {
  if (!offscreen && temDocumento()) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas === 'undefined') throw new Error('retrato: sem canvas neste ambiente');
  return new OffscreenCanvas(w, h);
};

// ======================================================================================
// Retrato
// ======================================================================================
/** Fotografa um personagem (ou uma configuração) com uma sessão já aberta. */
function fotografar(entrada, opc, sessao) {
  const { tamanho, escala, enquadramento, margem, nitido } = opc;
  // aceita a configuração em vez do personagem: cria, fotografa e descarta
  const criado = !entrada.grupo;
  const personagem = criado ? criarPersonagem(entrada) : entrada;
  const clone = clonarEmRepouso(personagem);
  /** @type {THREE.BufferGeometry | null} */
  let geoRosto = null;
  try {
    // expressão só no clone: geometria nova do rosto, a do personagem do jogo fica como está
    const cfg = personagem.config || {};
    if (opc.expressao && opc.expressao !== cfg.expressao) {
      const mr = clone.getObjectByName('Cabeca')?.getObjectByName('Rosto');
      if (mr) { geoRosto = geometriaCabeca(montarRosto({ ...cfg, expressao: opc.expressao }), color(cfg.pele), 0); mr.geometry = geoRosto; }
    }
    const cabeca = clone.getObjectByName('Cabeca');
    if (!cabeca) throw new Error('retrato: personagem sem o osso "Cabeca"');

    // direção da câmera (de frente = +Z) e base da câmera
    const yaw = THREE.MathUtils.degToRad(opc.angulo), pitch = THREE.MathUtils.degToRad(opc.inclinacao);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const reto = Math.abs(opc.angulo) < 1e-6 && Math.abs(opc.inclinacao) < 1e-6;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);

    // pontos que o enquadramento precisa conter
    const pontos = cantosDe(cabeca);
    // chapéus muito altos (mago) não podem encolher o rosto: o topo é cortado acima de `alturaMax` voxels
    // sobre a base da cabeça (cabelo, chifres, elmo viking e orelhas cabem; só a ponta do chapéu de mago some);
    // o limite de baixo é 5 voxels abaixo do queixo no 'rosto' e 8 no 'busto'
    const baseCabeca = new THREE.Vector3().setFromMatrixPosition(cabeca.matrixWorld);
    const tetoY = baseCabeca.y + opc.alturaMax * S;
    // cabelo e barba compridos descem muito além do queixo: o fundo também é limitado (o que passa sai do quadro)
    const fundoY = baseCabeca.y - (enquadramento === 'busto' ? 8 : 5) * S;
    for (const p of pontos) p.y = Math.min(tetoY, Math.max(fundoY, p.y));
    if (enquadramento === 'busto') {
      const m = personagem.medidas, base = new THREE.Vector3().setFromMatrixPosition(cabeca.matrixWorld);
      const meio = (m ? m.tw / 2 + 1 + m.bw : 8) * S;
      for (const sx of [-1, 1]) pontos.push(new THREE.Vector3(sx * meio, base.y - 8 * S, 0));
    }
    const centroMundo = new THREE.Box3().setFromPoints(pontos).getCenter(new THREE.Vector3());
    cam.position.copy(centroMundo).addScaledVector(dir, 10); cam.lookAt(centroMundo); cam.updateMatrixWorld(true);
    const inv = cam.matrixWorldInverse;
    const caixa = new THREE.Box3().setFromPoints(pontos.map((p) => p.clone().applyMatrix4(inv)));
    const larg = (caixa.max.x - caixa.min.x) / S, alt = (caixa.max.y - caixa.min.y) / S;   // em voxels
    let precisa = Math.max(larg, alt) + 2 * margem;
    // escala fixa (padrão): todos os retratos na mesma escala, alinhados pela base da cabeça
    const fixa = !opc.ajustar;
    if (fixa) precisa = enquadramento === 'busto' ? 30 : 24;

    // pixels por voxel inteiros: a janela passa a medir tamanho/ppv voxels
    const ppv = nitido ? Math.max(1, Math.floor(tamanho / precisa)) : tamanho / precisa;
    const janela = nitido && tamanho / precisa >= 1 ? tamanho / ppv : precisa;   // voxels
    let cx = (caixa.min.x + caixa.max.x) / 2 / S, cy = (caixa.min.y + caixa.max.y) / 2 / S;   // centro em voxels (espaço da câmera)
    if (fixa) {   // centro horizontal na cabeça; a borda de baixo da janela fica no limite de baixo (abaixo do queixo)
      const b = new THREE.Vector3(baseCabeca.x, fundoY, baseCabeca.z).applyMatrix4(inv);
      cx = b.x / S; cy = b.y / S - margem + janela / 2;
    }
    if (nitido && reto) {   // câmera de frente: encaixa as bordas da janela na grade de voxels (o espaço da câmera tem a origem do mundo + 10 em z)
      const esq = Math.round(cx + cam.position.x / S - janela / 2), baixo = Math.round(cy + cam.position.y / S - janela / 2);
      cx = esq + janela / 2 - cam.position.x / S; cy = baixo + janela / 2 - cam.position.y / S;
    }
    cam.left = (cx - janela / 2) * S; cam.right = (cx + janela / 2) * S;
    cam.bottom = (cy - janela / 2) * S; cam.top = (cy + janela / 2) * S;
    cam.updateProjectionMatrix();

    // cena, luzes e render
    const cena = new THREE.Scene();
    cena.add(clone); montarLuzes(cena, opc.luz);
    const { renderer, rt } = sessao;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
    renderer.clear(); renderer.render(cena, cam);
    const buf = new Uint8Array(tamanho * tamanho * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, tamanho, tamanho, buf);

    // inverte as linhas (o GL lê de baixo para cima) e passa para o canvas
    const linha = tamanho * 4, img = new Uint8ClampedArray(buf.length);
    for (let y = 0; y < tamanho; y++) img.set(buf.subarray((tamanho - 1 - y) * linha, (tamanho - y) * linha), y * linha);
    const dados = new ImageData(img, tamanho, tamanho);
    const saida = novoCanvas(tamanho * escala, tamanho * escala, opc.offscreen);
    const ctx = saida.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (opc.fundo == null && escala === 1) ctx.putImageData(dados, 0, 0);
    else {
      const tmp = novoCanvas(tamanho, tamanho, opc.offscreen);
      tmp.getContext('2d').putImageData(dados, 0, 0);
      if (opc.fundo != null) { ctx.fillStyle = '#' + new THREE.Color(opc.fundo).getHexString(THREE.SRGBColorSpace); ctx.fillRect(0, 0, saida.width, saida.height); }
      ctx.drawImage(tmp, 0, 0, saida.width, saida.height);
    }
    cena.remove(clone);
    return saida;
  } finally {
    if (geoRosto) geoRosto.dispose();   // só o do clone (a geometria compartilhada do personagem não é nossa)
    if (criado) personagem.grupo.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  }
}

/** Preenche os padrões e valida as opções. */
function completar(o = {}) {
  const tamanho = Math.max(8, Math.round(o.tamanho ?? 128));
  const escala = Math.max(1, Math.round(o.escala ?? 1));
  if (o.enquadramento && !['rosto', 'busto'].includes(o.enquadramento)) throw new Error(`retrato: enquadramento "${o.enquadramento}" desconhecido (use 'rosto' ou 'busto')`);
  return {
    ...o, tamanho, escala, enquadramento: o.enquadramento || 'rosto', angulo: o.angulo ?? 0, inclinacao: o.inclinacao ?? 0,
    margem: o.margem ?? 1, alturaMax: o.alturaMax ?? 24, nitido: o.nitido !== false, fundo: o.fundo ?? null, luz: o.luz === undefined ? {} : o.luz,
  };
}

/**
 * Tira o retrato de um personagem e devolve um canvas (HTMLCanvasElement, ou OffscreenCanvas sem `document`).
 * Não altera o personagem. Precisa de WebGL.
 * @param {import('./personagem.js').Personagem | object} personagem o personagem (ou a configuração dele, que é criada e descartada)
 * @param {OpcoesRetrato} [opcoes]
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function retrato(personagem, opcoes = {}) {
  const opc = completar(opcoes);
  const sessao = abrirSessao(opc.renderer, opc.tamanho);
  try { return fotografar(personagem, opc, sessao); } finally { sessao.fim(); }
}

/** Converte um canvas em PNG. */
function paraBlob(canvas) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type: 'image/png' });
  return new Promise((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('retrato: toBlob falhou'))), 'image/png'));
}

/**
 * Como retrato(), mas devolve o PNG (use para o botão "Baixar retrato" ou para salvar em disco).
 * @param {import('./personagem.js').Personagem | object} personagem
 * @param {OpcoesRetrato} [opcoes]
 * @returns {Promise<Blob>}
 */
export function retratoPNG(personagem, opcoes = {}) {
  try { return paraBlob(retrato(personagem, opcoes)); } catch (e) { return Promise.reject(e); }
}

/**
 * Tira vários retratos com um só renderer (e um só alvo de render).
 * Cada item é um personagem ou uma configuração (por exemplo de npcAleatorio()).
 * @param {Array<import('./personagem.js').Personagem | object>} lista
 * @param {OpcoesRetrato} [opcoes] valem para todos
 * @returns {Array<HTMLCanvasElement | OffscreenCanvas>}
 */
export function retratosEmLote(lista, opcoes = {}) {
  const opc = completar(opcoes);
  const sessao = abrirSessao(opc.renderer, opc.tamanho);
  try { return lista.map((p) => fotografar(p, opc, sessao)); } finally { sessao.fim(); }
}
