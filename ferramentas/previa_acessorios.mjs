// previa_acessorios.mjs — prévias dos óculos e brincos (previas/acessorios/), renderizadas por software
// (projeção ortográfica + z-buffer), sem WebGL nem Blender.
//   node ferramentas/previa_acessorios.mjs
// Um arquivo por peça (oculos_<id>.png, brincos_<id>.png): humano, elfo, anão e orc, de frente e de 3/4,
// sem chapéu e com chapéu (e, nos óculos, com elmo e capuz, que os escondem). visao_geral.png junta tudo e
// retrato.png mostra o enquadramento de retrato (rosto).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { createCharacter, DEFAULT_CONFIG, RACES, OPTIONS, normalize } from '../src/index.js';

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
  mkdirSync('previas/acessorios', { recursive: true });
  writeFileSync(arquivo, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', ihdr), pedaco('IDAT', deflateSync(buf)), pedaco('IEND', Buffer.alloc(0))]));
  console.log(`${arquivo} (${W}×${H})`);
}


const S = 0.025;
const RACAS = ['human', 'elf', 'dwarf', 'orc'];
const CHAPEU = { human: 'hunterHat', elf: 'wizardHat', dwarf: 'vikingHelmet', orc: 'bandana' };
const COBRE = { human: 'helmet', elf: 'hood', dwarf: 'helmet', orc: 'hood' };
const base = (raca, extra = {}) => normalize({ ...DEFAULT_CONFIG, ...RACES[raca].config, ...extra });
// cabeça: de frente (yaw 0) ou de 3/4 (yaw -0.6), em projeção ortográfica
function cabeca(cfg, yaw, tam = 220, janela = 36) {
  const p = createCharacter(cfg), y = p.group.getObjectByName('Cabeca').getWorldPosition(new THREE.Vector3()).y + 8 * S;
  return render(p, { w: tam, h: tam, yaw, pitch: -0.05, center: new THREE.Vector3(0, y, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.05)), size: janela * S });
}
const linha = (extra, chapeu) => RACAS.flatMap((r) => {
  const c = base(r, { ...extra, ...(chapeu ? { headwear: chapeu[r], headwearColor1: '5B3A8E', headwearColor2: 'C9A227' } : {}) });
  return [cabeca(c, 0), cabeca(c, -0.6)];
});
const todos = [];
for (const [campo, cor, lista] of [['glasses', 'glassesColor', OPTIONS.glasses], ['earrings', 'earringsColor', OPTIONS.earrings]]) {
  for (const [id] of lista) {
    if (id === 'none') continue;
    const extra = { [campo]: id };
    const linhas = [linha(extra), linha(extra, CHAPEU)];
    if (campo === 'glasses') linhas.push(linha(extra, COBRE));
    folha(linhas, `previas/acessorios/${campo === 'glasses' ? 'oculos' : 'brincos'}_${id}.png`);
    todos.push(linhas[0]);
  }
}
// visão geral: todos sem chapéu (uma linha por peça)
folha(todos, 'previas/acessorios/visao_geral.png');
// retrato: cabeça inteira, de frente, janela de 24 voxels como o portrait() ('face'), com óculos e brincos juntos
const ret = [['human', { glasses: 'round', earrings: 'drop', hair: 'long' }], ['elf', { glasses: 'halfMoon', earrings: 'many' }], ['dwarf', { glasses: 'monocle', earrings: 'hoop' }], ['orc', { glasses: 'eyepatch', earrings: 'stud' }],
  ['human', { glasses: 'sun', earrings: 'hoop', hair: 'bob' }]];
folha([ret.map(([r, e]) => cabeca(base(r, e), 0, 200, 26))], 'previas/acessorios/retrato.png');
