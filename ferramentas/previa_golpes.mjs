// previa_golpes.mjs — tiras de quadros e GIF dos golpes (render por software, sem WebGL nem Blender).
//
//   node ferramentas/previa_golpes.mjs [--arma sword2H,axe2H] [--racas human,dwarf,elf] [--clipe Attack]
//        [--passo 0.04] [--saida previas/armas] [--sem-gif]
//
// Para cada arma e raça grava em previas/armas/:
//  - golpe_<arma>_<raça>.png: uma tira com um quadro a cada `passo` segundos (padrão 0,04 s); linha de cima
//    de frente (um pouco pelo lado da arma), linha de baixo de lado (o lado direito). O tempo vai em cima de cada
//    quadro; o quadro do contato (clip.userData.impact) tem a moldura vermelha e o chão é a faixa escura;
//  - golpe_<arma>_<raça>.gif: o golpe em tempo real (30 quadros/s), frente e lado juntos, com uma pausa no fim
//    (precisa do ffmpeg no PATH; sem ele, só a tira).
// Com --clipe Jump (ou outro), faz o mesmo para outro clipe (arquivo <clipe>_<arma>_<raça>).
import { deflateSync } from 'node:zlib';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, s, i, l) => (s.startsWith('--') ? [...a, [s.slice(2), l[i + 1] && !l[i + 1].startsWith('--') ? l[i + 1] : true]] : a), []));
const P = await import(pathToFileURL(path.join(RAIZ, 'src/index.js')).href);
const A = await import(pathToFileURL(path.join(RAIZ, 'src/weapons/index.js')).href);

const ARMAS = String(args.arma || 'sword2H,axe2H').split(',');
const RACAS = String(args.racas || 'human,dwarf,elf').split(',');
const CLIPE = String(args.clipe || 'Attack');
const PASSO = Number(args.passo || 0.04);
const SAIDA = path.resolve(RAIZ, args.saida || 'previas/armas');
const NOME_RACA = { human: 'humano', dwarf: 'anao', elf: 'elfo', orc: 'orc', feline: 'felino', fairy: 'fada', demon: 'demonio' };
const S = 0.025;
const FUNDO = [232, 235, 240], CHAO = [150, 140, 128], TEXTO = [40, 40, 48], IMPACTO = [215, 40, 40];
const srgb = (v) => Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * 255)));
fs.mkdirSync(SAIDA, { recursive: true });

// ---------------- render ortográfico com z-buffer ----------------
function render(group, { w, h, yaw, center, size }) {
  group.updateMatrixWorld(true);
  const rot = new THREE.Matrix4().makeRotationY(yaw);
  const luz = new THREE.Vector3(-0.3, 0.75, 0.6).normalize();
  const zbuf = new Float32Array(w * h).fill(-Infinity), img = new Array(w * h);
  const k = h / size, cx = w / 2, cy = h / 2;
  const chaoY = Math.round(cy + center.y * k);   // linha do chão (y = 0)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img[y * w + x] = y >= chaoY ? CHAO : FUNDO;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const g = o.geometry, pos = g.attributes.position, col = g.attributes.color, idx = g.index;
    const M = new THREE.Matrix4().multiplyMatrices(rot, o.matrixWorld);
    const tri = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(M).sub(center); b.fromBufferAttribute(pos, i1).applyMatrix4(M).sub(center); c.fromBufferAttribute(pos, i2).applyMatrix4(M).sub(center);
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize();
      if (n.z <= 0) continue;
      const sh = 0.45 + 0.55 * Math.max(0, n.dot(luz));
      const rgb = col ? [srgb(col.getX(i0) * sh), srgb(col.getY(i0) * sh), srgb(col.getZ(i0) * sh)] : [128, 128, 128];
      const Pp = [a, b, c].map((v) => [cx + v.x * k, cy - v.y * k, v.z]);
      const minX = Math.max(0, Math.floor(Math.min(Pp[0][0], Pp[1][0], Pp[2][0]))), maxX = Math.min(w - 1, Math.ceil(Math.max(Pp[0][0], Pp[1][0], Pp[2][0])));
      const minY = Math.max(0, Math.floor(Math.min(Pp[0][1], Pp[1][1], Pp[2][1]))), maxY = Math.min(h - 1, Math.ceil(Math.max(Pp[0][1], Pp[1][1], Pp[2][1])));
      const area = (Pp[1][0] - Pp[0][0]) * (Pp[2][1] - Pp[0][1]) - (Pp[2][0] - Pp[0][0]) * (Pp[1][1] - Pp[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((Pp[1][0] - px) * (Pp[2][1] - py) - (Pp[2][0] - px) * (Pp[1][1] - py)) / area;
        const w1 = ((Pp[2][0] - px) * (Pp[0][1] - py) - (Pp[0][0] - px) * (Pp[2][1] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * Pp[0][2] + w1 * Pp[1][2] + w2 * Pp[2][2];
        if (z > zbuf[y * w + x]) { zbuf[y * w + x] = z; img[y * w + x] = rgb; }
      }
    }
  });
  return { w, h, img };
}

// ---------------- texto (fonte 3×5) ----------------
const FONTE = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '.': '000000000000010', 's': '000011110011110', ' ': '000000000000000' };
function escrever(f, texto, x0, y0, cor, E = 2) {
  let x = x0;
  for (const ch of texto) {
    const m = FONTE[ch] || FONTE[' '];
    for (let i = 0; i < 15; i++) if (m[i] === '1') for (let dy = 0; dy < E; dy++) for (let dx = 0; dx < E; dx++) {
      const px = x + (i % 3) * E + dx, py = y0 + Math.floor(i / 3) * E + dy;
      if (px >= 0 && py >= 0 && px < f.w && py < f.h) f.img[py * f.w + px] = cor;
    }
    x += 4 * E;
  }
}
function moldura(f, cor, L = 2) { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (x < L || y < L || x >= f.w - L || y >= f.h - L) f.img[y * f.w + x] = cor; }

// ---------------- PNG ----------------
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let r = ~0; for (const x of b) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return ~r >>> 0; };
const pedaco = (tipo, dados) => { const t = Buffer.concat([Buffer.from(tipo), dados]), l = Buffer.alloc(4), k = Buffer.alloc(4); l.writeUInt32BE(dados.length); k.writeUInt32BE(crc(t)); return Buffer.concat([l, t, k]); };
function folha(linhas, arquivo, M = 6) {
  const W = Math.max(...linhas.map((l) => l.reduce((s, f) => s + f.w + M, M)));
  const H = linhas.reduce((s, l) => s + Math.max(...l.map((f) => f.h)) + M, M);
  const buf = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) buf.set([255, 255, 255], y * (W * 3 + 1) + 1 + x * 3);
  let oy = M;
  for (const l of linhas) {
    let ox = M;
    for (const f of l) {
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) buf.set(f.img[y * f.w + x], (oy + y) * (W * 3 + 1) + 1 + (ox + x) * 3);
      ox += f.w + M;
    }
    oy += Math.max(...l.map((f) => f.h)) + M;
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(arquivo, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', ihdr), pedaco('IDAT', deflateSync(buf)), pedaco('IEND', Buffer.alloc(0))]));
}

const temFfmpeg = !args['sem-gif'] && spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
for (const arma of ARMAS) for (const raca of RACAS) {
  const cfg = { ...P.DEFAULT_CONFIG, ...P.RACES[raca].config, rightWeapon: arma };
  const p = A.equipWeapons(P.createCharacter(cfg), cfg, { warnings: [] });
  const c = p.clips[CLIPE];
  if (!c) { console.error(`${arma}/${raca}: sem o clipe ${CLIPE}`); continue; }
  const alt = p.heightMeters, size = alt + 0.95, center = new THREE.Vector3(0, size / 2 - 0.12, 0);
  const H = 210, W = 150;
  const mixer = new THREE.AnimationMixer(p.group);
  mixer.clipAction(c).play();
  const quadro = (t, yaw) => { mixer.setTime(Math.min(t, c.duration - 1e-4)); return render(p.group, { w: W, h: H, yaw, center, size }); };
  const impacto = c.userData.impact;
  // tira
  const tempos = [];
  for (let t = 0; t <= c.duration + 1e-6; t += PASSO) tempos.push(+t.toFixed(3));
  const linhas = [[], []];
  for (const t of tempos) {
    [0.35, Math.PI / 2].forEach((yaw, i) => {
      const f = quadro(t, yaw);
      escrever(f, t.toFixed(2) + 's', 4, 4, TEXTO);
      if (impacto !== undefined && Math.abs(t - impacto) < PASSO / 2) moldura(f, IMPACTO);
      linhas[i].push(f);
    });
  }
  const base = `${CLIPE === 'Attack' ? 'golpe' : CLIPE}_${arma}_${NOME_RACA[raca] || raca}`;
  folha(linhas, path.join(SAIDA, base + '.png'));
  console.log(`${base}.png (${tempos.length} quadros, impacto ${impacto ?? '-'} s)`);
  // GIF em tempo real
  if (temFfmpeg) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'golpe-'));
    const fps = 30, n = Math.round(c.duration * fps), pausa = 12;
    for (let i = 0; i <= n + pausa; i++) {
      const t = Math.min(i, n) / fps;
      folha([[quadro(t, 0.35), quadro(t, Math.PI / 2)]], path.join(tmp, `q${String(i).padStart(4, '0')}.png`), 2);
    }
    const gif = path.join(SAIDA, base + '.gif');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, 'q%04d.png'),
      '-vf', 'split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', '-loop', '0', gif], { stdio: 'inherit' });
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status === 0) console.log(`${base}.gif`);
  }
  mixer.stopAllAction(); mixer.uncacheRoot(p.group);
}
