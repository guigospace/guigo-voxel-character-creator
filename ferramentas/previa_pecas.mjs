// previa_pecas.mjs — prévias das peças personalizadas do exemplo (chifre em espiral e olho de gema),
// renderizadas por software (projeção ortográfica + z-buffer), sem WebGL nem Blender.
//   node ferramentas/previa_pecas.mjs      -> previas/pecas/personagem.png e previas/pecas/olho_gema.png
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { color, darken } from 'guigo-voxel-engine';
import { createCharacter, DEFAULT_CONFIG, RACES, faceGeometries, normalize } from '../src/index.js';
import { buildFace, inHead } from '../src/face.js';
import '../exemplos/pecas_personalizadas.js';

const FUNDO = [30, 32, 40];
const srgb = (v) => Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * 255)));

// ---------------- render de um personagem (ou só da cabeça) ----------------
function render(p, { w, h, yaw = -0.45, pitch = -0.12, center, size, blink = 0 }) {
  if (blink) {
    const rosto = p.group.getObjectByName('Rosto');
    rosto.geometry = faceGeometries(p.config, color(p.config.skin)).get({ blink });
  }
  p.group.updateMatrixWorld(true);
  const rot = new THREE.Matrix4().makeRotationX(-pitch).multiply(new THREE.Matrix4().makeRotationY(yaw));
  const luz = new THREE.Vector3(-0.4, 0.7, 0.6).normalize();
  const zbuf = new Float32Array(w * h).fill(-Infinity), img = new Array(w * h).fill(FUNDO);
  const k = Math.min(w, h) / size, cx = w / 2, cy = h / 2;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  p.group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry, pos = g.attributes.position, col = g.attributes.color, idx = g.index;
    const M = new THREE.Matrix4().multiplyMatrices(rot, o.matrixWorld);
    const tri = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(M).sub(center); b.fromBufferAttribute(pos, i1).applyMatrix4(M).sub(center); c.fromBufferAttribute(pos, i2).applyMatrix4(M).sub(center);
      n.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      if (n.z <= 0) continue;   // de costas para a câmera
      const sh = 0.5 + 0.5 * Math.max(0, n.dot(luz));
      const rgb = [srgb(col.getX(i0) * sh), srgb(col.getY(i0) * sh), srgb(col.getZ(i0) * sh)];
      const P = [a, b, c].map((v) => [cx + v.x * k, cy - v.y * k, v.z]);
      const minX = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), maxX = Math.min(w - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const minY = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), maxY = Math.min(h - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((P[1][0] - px) * (P[2][1] - py) - (P[2][0] - px) * (P[1][1] - py)) / area;
        const w1 = ((P[2][0] - px) * (P[0][1] - py) - (P[0][0] - px) * (P[2][1] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2];
        if (z > zbuf[y * w + x]) { zbuf[y * w + x] = z; img[y * w + x] = rgb; }
      }
    }
  });
  return { w, h, img };
}

// ---------------- rosto plano (pixels da frente, sem cabelo) ----------------
function rostoPlano(cfg, estado, E = 10) {
  const r = buildFace(cfg, estado), pele = color(cfg.skin);
  const w = 16 * E, h = 16 * E, img = [];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const x = Math.floor(px / E) - 8, y = 15 - Math.floor(py / E);
    let c = FUNDO;
    if (inHead(x + 0.5, y + 0.5)) {
      const v = r.get(x + ',' + y) || (y < 2 ? darken(pele, 0.93) : pele);
      c = v.map(srgb);
      if (px % E === 0 || py % E === 0) c = c.map((q) => Math.round(q * 0.93));
    }
    img.push(c);
  }
  return { w, h, img };
}

// ---------------- folha PNG ----------------
function folha(linhas, arquivo, M = 12) {
  const W = Math.max(...linhas.map((l) => l.reduce((s, f) => s + f.w + M, M)));
  const H = linhas.reduce((s, l) => s + Math.max(...l.map((f) => f.h)) + M, M);
  const buf = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { buf[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) buf.set(FUNDO, y * (W * 3 + 1) + 1 + x * 3); }
  let oy = M;
  for (const l of linhas) {
    let ox = M;
    for (const f of l) {
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) buf.set(f.img[y * f.w + x], (oy + y) * (W * 3 + 1) + 1 + (ox + x) * 3);
      ox += f.w + M;
    }
    oy += Math.max(...l.map((f) => f.h)) + M;
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let r = ~0; for (const x of b) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return ~r >>> 0; };
  const pedaco = (tipo, dados) => { const t = Buffer.concat([Buffer.from(tipo), dados]), l = Buffer.alloc(4), k = Buffer.alloc(4); l.writeUInt32BE(dados.length); k.writeUInt32BE(crc(t)); return Buffer.concat([l, t, k]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  mkdirSync('previas/pecas', { recursive: true });
  writeFileSync(arquivo, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', ihdr), pedaco('IDAT', deflateSync(buf)), pedaco('IEND', Buffer.alloc(0))]));
  console.log(`${arquivo} (${W}×${H})`);
}

// personagem do exemplo: demônia com os chifres em espiral e o olho de gema
const cfg = normalize({ ...DEFAULT_CONFIG, ...RACES.demon.config, hair: 'long', eyes: 'gemEyes', eyeColor: '2BB5B0', accessoryColor: '6A3050',
  accessories: ['spiralHorns', 'dragonTail', 'batWings'] });
const novo = () => createCharacter(cfg);
const S = 0.025, altura = (p) => p.heightMeters;
const corpo = (blink, yaw) => { const p = novo(); return render(p, { w: 300, h: 420, yaw, center: new THREE.Vector3(0, altura(p) / 2, 0), size: altura(p) * 1.12, blink }); };
const cabeca = (blink, yaw = -0.3) => {
  const p = novo(), y = p.group.getObjectByName('Cabeca').getWorldPosition(new THREE.Vector3()).y + 10 * S;
  return render(p, { w: 260, h: 260, yaw, pitch: -0.08, center: new THREE.Vector3(0, y, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.08)), size: 34 * S, blink });
};
folha([[corpo(0, -0.5), corpo(0, 2.4)], [cabeca(0), cabeca(1), cabeca(2)]], 'previas/pecas/personagem.png');

// olho de gema no rosto plano: parado / meio fechado / fechado × expressões
const linhas = [];
for (const expression of ['neutral', 'happy', 'angry', 'sad', 'sly'])
  linhas.push([0, 1, 2].map((blink) => rostoPlano({ ...cfg, expression, blush: false }, { blink })));
folha(linhas, 'previas/pecas/olho_gema.png');
