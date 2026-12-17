// previa-rosto.mjs — gera PNGs (frente plana do rosto, sem cabelo) com piscar, fala e detalhes em previas/rosto/.
//   node ferramentas/previa-rosto.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { color, darken } from 'guigo-voxel-engine';
import { DEFAULT_CONFIG, RACES, normalize } from '../src/options.js';
import { buildFace, inHead, MOUTH_SHAPES } from '../src/face.js';

const E = 12, M = 14, FUNDO = [30, 32, 40];
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
function rosto(cfg, estado) {
  const r = buildFace(cfg, estado), pele = color(cfg.pele);
  const w = 16 * E, h = 16 * E, img = [];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const x = Math.floor(px / E) - 8, y = 15 - Math.floor(py / E);
    let c = FUNDO;
    if (inHead(x + 0.5, y + 0.5)) {
      const v = r.get(x + ',' + y) || (y < 2 ? darken(pele, 0.93) : pele);
      c = [byte(v[0]), byte(v[1]), byte(v[2])];
      if (px % E === 0 || py % E === 0) c = c.map((q) => Math.round(q * 0.93));   // grade discreta de pixels
    }
    img.push(c);
  }
  return { w, h, img };
}
function folha(linhas, nome) {
  const cols = Math.max(...linhas.map((l) => l.length)), W = cols * (16 * E + M) + M, H = linhas.length * (16 * E + M) + M;
  const buf = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { buf[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) buf.set(FUNDO, y * (W * 3 + 1) + 1 + x * 3); }
  linhas.forEach((l, ri) => l.forEach((f, ci) => {
    const { w, h, img } = f, ox = M + ci * (w + M), oy = M + ri * (h + M);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf.set(img[y * w + x], (oy + y) * (W * 3 + 1) + 1 + (ox + x) * 3);
  }));
  const crc = (b) => { let c, t = crc.t || (crc.t = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; })); let r = ~0; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return ~r >>> 0; };
  const pedaco = (tipo, dados) => { const t = Buffer.concat([Buffer.from(tipo), dados]), l = Buffer.alloc(4), k = Buffer.alloc(4); l.writeUInt32BE(dados.length); k.writeUInt32BE(crc(t)); return Buffer.concat([l, t, k]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', ihdr), pedaco('IDAT', deflateSync(buf)), pedaco('IEND', Buffer.alloc(0))]);
  mkdirSync('previas/rosto', { recursive: true });
  writeFileSync(`previas/rosto/${nome}.png`, png);
  console.log(`previas/rosto/${nome}.png (${W}×${H})`);
}
const base = (o) => normalize({ ...DEFAULT_CONFIG, ...o });
const racas = Object.values(RACES).map((r) => base(r.config));
const mod = (c, o) => ({ ...c, ...o });

// 1) piscar: cada raça (e todos os estilos de olho) com aberto / meio / fechado
const estilos = ['neutro', 'simples', 'amendoado', 'pontinho', 'anime', 'redondo', 'felino', 'feliz', 'sereno'];
folha(estilos.map((o) => [0, 1, 2].map((piscar) => rosto(base({ olhos: o }), { blink: piscar }))), 'piscar_olhos');
folha(racas.map((c) => [0, 1, 2].map((piscar) => rosto(c, { blink: piscar }))), 'piscar_racas');
// 2) fala: formas de boca (fechada, entreaberta, aberta, o) em várias bocas / expressões
const bocas = ['pequena', 'sorriso', 'presas', 'caninos', 'dentes', 'gato', 'triste'];
folha(bocas.map((b) => MOUTH_SHAPES.map((forma) => rosto(base({ boca: b }), { boca: forma }))), 'fala_bocas');
folha(['neutro', 'feliz', 'triste', 'raiva', 'rindo', 'surpreso'].map((e) => MOUTH_SHAPES.map((boca) => rosto(base({ expressao: e, boca: 'presas' }), { boca }))), 'fala_expressoes');
// 3) detalhes
const det = [{ sardas: true }, { cicatriz: 'olho' }, { cicatriz: 'bochecha' }, { cicatriz: 'queixo' }, { pinturaFacial: 'tribal' }, { pinturaFacial: 'faixa' }, { pinturaFacial: 'pontos' }, { pinturaFacial: 'riscas' }];
folha(racas.map((c) => [mod(c, {}), ...det.map((d) => mod(c, { corPintura: 'B53A2E', ...d }))].map((c2) => rosto(c2, {}))), 'detalhes_racas');
folha([det.slice(0, 4), det.slice(4)].map((l) => l.map((d) => rosto(mod(base({ olhos: 'redondo', sobrancelha: 'arqueada' }), { corPintura: '2F6FB5', ...d }), { blink: 1, boca: 'aberta' }))), 'detalhes_em_vida');
