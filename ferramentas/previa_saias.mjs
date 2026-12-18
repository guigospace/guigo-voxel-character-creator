// previa_saias.mjs — prévias das saias (peça só em sino, pernas limitadas a ela), renderizadas por software
// (projeção ortográfica + z-buffer), sem WebGL nem Blender.
//
//   node ferramentas/previa_saias.mjs [--saias shortSkirt,longSkirt] [--clipes Walk,Run] [--racas human,dwarf,fairy]
//        [--quadros 8] [--saida previas/saias] [--sem-gif]
//
// Para cada saia e cada clipe: uma tira PNG (uma linha por raça e vista — frente e lado —, os quadros nas
// colunas) e um GIF animado com as mesmas 6 vistas lado a lado. Saias: curta, tanga, armadura, babados, longa.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { createCharacter, DEFAULT_CONFIG, RACES } from '../src/index.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, s, i, l) => (s.startsWith('--') ? [...a, [s.slice(2), l[i + 1] && !l[i + 1].startsWith('--') ? l[i + 1] : true]] : a), []));
const lista = (v, d) => (v ? String(v).split(',') : d);
const SAIAS = lista(args.saias, ['shortSkirt', 'loincloth', 'armor', 'ruffledSkirt', 'longSkirt']);
const CLIPES = lista(args.clipes, ['Walk', 'Run', 'Jump', 'Roll', 'Sit', 'Death']);
const RACAS = lista(args.racas, ['human', 'dwarf', 'fairy']);
const QUADROS = Number(args.quadros || 8);
const SAIDA = args.saida || 'previas/saias';
const NOME = { shortSkirt: 'curta', loincloth: 'tanga', armor: 'armadura', ruffledSkirt: 'babados', longSkirt: 'longa' };
const VISTAS = [['frente', -0.35], ['lado', -Math.PI / 2 + 0.12]];
const FUNDO = [30, 32, 40], CHAO = [52, 56, 66];
const srgb = (v) => Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * 255)));
// cores de saia que contrastam com a pele e com a calça (as roupas usam topColor/bottomColor)
const CORES = { bottomColor1: '2E5FA8', bottomColor2: 'D9C06A', topColor1: '7A3B2E', topColor2: 'E8DCC0' };

// ---------------- render ----------------
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3();
const luz = new THREE.Vector3(-0.4, 0.7, 0.6).normalize();
export function render(group, { w, h, yaw, pitch = -0.18, center, size }) {
  group.updateMatrixWorld(true);
  const rot = new THREE.Matrix4().makeRotationX(-pitch).multiply(new THREE.Matrix4().makeRotationY(yaw));
  const zbuf = new Float32Array(w * h).fill(-Infinity), img = new Uint8Array(w * h * 3);
  const k = Math.min(w, h) / size, cx = w / 2, cy = h / 2;
  // fundo e chão (linha do horizonte de y = 0)
  const chao = new THREE.Vector3(0, 0, 0).applyMatrix4(rot).sub(center);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.set(y > cy - chao.y * k ? CHAO : FUNDO, (y * w + x) * 3);
  const M = new THREE.Matrix4();
  group.traverse((o) => {
    if (!o.isMesh || !o.visible || o.isSkinnedMesh) return;
    const g = o.geometry, pos = g.attributes.position, col = g.attributes.color, idx = g.index;
    M.multiplyMatrices(rot, o.matrixWorld);
    const tri = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(M).sub(center); b.fromBufferAttribute(pos, i1).applyMatrix4(M).sub(center); c.fromBufferAttribute(pos, i2).applyMatrix4(M).sub(center);
      n.subVectors(b, a).cross(e1.subVectors(c, a)).normalize();
      if (n.z <= 0) continue;
      const sh = 0.45 + 0.55 * Math.max(0, n.dot(luz));
      const r = col ? srgb(col.getX(i0) * sh) : 200, gg = col ? srgb(col.getY(i0) * sh) : 200, bb = col ? srgb(col.getZ(i0) * sh) : 200;
      const P0x = cx + a.x * k, P0y = cy - a.y * k, P1x = cx + b.x * k, P1y = cy - b.y * k, P2x = cx + c.x * k, P2y = cy - c.y * k;
      const minX = Math.max(0, Math.floor(Math.min(P0x, P1x, P2x))), maxX = Math.min(w - 1, Math.ceil(Math.max(P0x, P1x, P2x)));
      const minY = Math.max(0, Math.floor(Math.min(P0y, P1y, P2y))), maxY = Math.min(h - 1, Math.ceil(Math.max(P0y, P1y, P2y)));
      const area = (P1x - P0x) * (P2y - P0y) - (P2x - P0x) * (P1y - P0y);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((P1x - px) * (P2y - py) - (P2x - px) * (P1y - py)) / area;
        const w1 = ((P2x - px) * (P0y - py) - (P0x - px) * (P2y - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * a.z + w1 * b.z + w2 * c.z;
        const i = y * w + x;
        if (z > zbuf[i]) { zbuf[i] = z; img[i * 3] = r; img[i * 3 + 1] = gg; img[i * 3 + 2] = bb; }
      }
    }
  });
  return { w, h, img };
}

// ---------------- composição ----------------
export function grade(linhas, M = 6) {
  const W = Math.max(...linhas.map((l) => l.reduce((s, f) => s + f.w + M, M)));
  const H = linhas.reduce((s, l) => s + Math.max(...l.map((f) => f.h)) + M, M);
  const img = new Uint8Array(W * H * 3);
  for (let i = 0; i < W * H; i++) img.set([18, 19, 24], i * 3);
  let oy = M;
  for (const l of linhas) {
    let ox = M;
    for (const f of l) {
      for (let y = 0; y < f.h; y++) img.set(f.img.subarray(y * f.w * 3, (y + 1) * f.w * 3), ((oy + y) * W + ox) * 3);
      ox += f.w + M;
    }
    oy += Math.max(...l.map((f) => f.h)) + M;
  }
  return { w: W, h: H, img };
}

export function png({ w, h, img }, arquivo) {
  const buf = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { buf[y * (w * 3 + 1)] = 0; Buffer.from(img.buffer, img.byteOffset + y * w * 3, w * 3).copy(buf, y * (w * 3 + 1) + 1); }
  const crcT = Array.from({ length: 256 }, (_, q) => { let r = q; for (let j = 0; j < 8; j++) r = r & 1 ? 0xedb88320 ^ (r >>> 1) : r >>> 1; return r >>> 0; });
  const crc = (d) => { let r = ~0; for (const x of d) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return ~r >>> 0; };
  const pedaco = (tipo, dados) => { const t = Buffer.concat([Buffer.from(tipo), dados]), l = Buffer.alloc(4), q = Buffer.alloc(4); l.writeUInt32BE(dados.length); q.writeUInt32BE(crc(t)); return Buffer.concat([l, t, q]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(arquivo, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', ihdr), pedaco('IDAT', deflateSync(buf)), pedaco('IEND', Buffer.alloc(0))]));
}

// GIF: paleta única (cubo 6×7×6 = 252 cores) e LZW
export function gif(quadros, arquivo, atraso = 6) {
  const { w, h } = quadros[0];
  const pal = [];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) for (let bl = 0; bl < 6; bl++) pal.push([Math.round(r * 51), Math.round(g * 42.5), Math.round(bl * 51)]);
  while (pal.length < 256) pal.push([0, 0, 0]);
  const idx = (r, g, bl) => Math.round(r / 51) * 42 + Math.round(g / 42.5) * 6 + Math.round(bl / 51);
  const out = [];
  const bytes = (...v) => out.push(...v);
  const u16 = (v) => bytes(v & 255, v >> 8);
  bytes(...Buffer.from('GIF89a')); u16(w); u16(h); bytes(0xf7, 0, 0);
  for (const [r, g, bl] of pal) bytes(r, g, bl);
  bytes(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  for (const q of quadros) {
    bytes(0x21, 0xf9, 4, 0, atraso & 255, atraso >> 8, 0, 0);
    bytes(0x2c); u16(0); u16(0); u16(w); u16(h); bytes(0);
    const px = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) px[i] = idx(q.img[i * 3], q.img[i * 3 + 1], q.img[i * 3 + 2]);
    // LZW (código mínimo 8)
    const min = 8, clear = 256, end = 257;
    let size = min + 1, next = 258, dict = new Map();
    const data = []; let acc = 0, nb = 0;
    const emit = (code) => { acc |= code << nb; nb += size; while (nb >= 8) { data.push(acc & 255); acc >>>= 8; nb -= 8; } };
    emit(clear);
    let cur = px[0];
    for (let i = 1; i < px.length; i++) {
      const key = cur * 256 + px[i];
      if (dict.has(key)) { cur = dict.get(key); continue; }
      emit(cur);
      if (next === 4096) { emit(clear); dict = new Map(); size = min + 1; next = 258; }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      cur = px[i];
    }
    emit(cur); emit(end);
    if (nb > 0) data.push(acc & 255);
    bytes(min);
    for (let i = 0; i < data.length; i += 255) { const blk = data.slice(i, i + 255); bytes(blk.length, ...blk); }
    bytes(0);
  }
  bytes(0x3b);
  writeFileSync(arquivo, Buffer.from(out));
}

// ---------------- cenas ----------------
if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
function main() {
mkdirSync(SAIDA, { recursive: true });
const t0 = performance.now();
for (const saia of SAIAS) {
  const personagens = RACAS.map((r) => createCharacter({ ...DEFAULT_CONFIG, ...RACES[r].config, ...CORES, bottom: saia, top: 'tunic', name: r }));
  for (const nomeClipe of CLIPES) {
    const vistas = [];   // [{ p, yaw, label }]
    for (const p of personagens) for (const [label, yaw] of VISTAS) vistas.push({ p, yaw, label });
    const quadroDe = (p, clip, t) => {
      const mixer = new THREE.AnimationMixer(p.group);
      mixer.clipAction(clip).play(); mixer.setTime(t);
      return mixer;
    };
    const desenha = (v, t) => {
      const clip = v.p.clips[nomeClipe];
      const mixer = quadroDe(v.p, clip, Math.min(t, clip.duration - 1e-4));
      const hgt = v.p.heightMeters, size = Math.max(1.25, hgt * 1.25);
      const f = render(v.p.group, { w: Number(args.largura || 180), h: Number(args.altura || 210), yaw: v.yaw, center: new THREE.Vector3(0, size * 0.42, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.18)), size });
      mixer.stopAllAction(); mixer.uncacheRoot(v.p.group);
      return f;
    };
    const dur = Math.max(...personagens.map((p) => p.clips[nomeClipe].duration));
    // tira: uma linha por raça × vista, QUADROS colunas (do começo ao fim)
    const linhas = vistas.map((v) => Array.from({ length: QUADROS }, (_, i) => desenha(v, (v.p.clips[nomeClipe].duration * i) / (QUADROS - 1))));
    const base = path.join(SAIDA, `${NOME[saia] || saia}_${nomeClipe}`);
    png(grade(linhas), base + '.png');
    if (!args['sem-gif']) {
      const fps = 15, N = Math.max(2, Math.round(dur * fps)) + 1, quadros = [];
      for (let i = 0; i < N; i++) {
        const t = (dur * i) / (N - 1);
        quadros.push(grade(VISTAS.map(([label]) => vistas.filter((v) => v.label === label).map((v) => desenha(v, t)))));
      }
      for (let i = 0; i < 5; i++) quadros.push(quadros[quadros.length - 1]);   // segura a pose final
      gif(quadros, base + '.gif', Math.round(100 / fps));
    }
    console.log(`${base}.png${args['sem-gif'] ? '' : ' + .gif'}`);
  }
  for (const p of personagens) p.dispose();
}
console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
