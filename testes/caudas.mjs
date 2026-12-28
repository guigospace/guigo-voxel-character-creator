// caudas.mjs — as caudas (src/parts/tails.js) em todos os clipes: não encostam na cabeça nem na nuca e não atravessam o
// chão mais que a cauda antiga de dragão, a mais comprida de antes.
//   node testes/caudas.mjs [--verboso]
import * as THREE from 'three';
import * as P from '../src/index.js';
import { CAUDAS_ANTIGAS } from './caudas_antigas.mjs';

const VOXEL = 0.025, FPS = 12, LIVRE = 1.5;   // LIVRE: folga mínima até a cabeça, em voxels
const CORPOS = [['short', 'wide'], ['medium', 'medium'], ['tall', 'narrow']];
// a cabeça como caixa, no espaço dela (com a camada de pelo ou cabelo curto); o pescoço, a caixa logo abaixo
const CAIXAS = [new THREE.Box3(new THREE.Vector3(-9, 0, -8), new THREE.Vector3(9, 17, 8)), new THREE.Box3(new THREE.Vector3(-3, -3, -3), new THREE.Vector3(3, 0, 3))]
  .map((b) => new THREE.Box3(b.min.multiplyScalar(VOXEL), b.max.multiplyScalar(VOXEL)));

function medir(cauda, height, width) {
  const p = P.createCharacter({ ...P.DEFAULT_CONFIG, hair: 'bald', headwear: 'none', height, width, accessories: [cauda] });
  let osso, cabeca; p.group.traverse((o) => { if (o.name === 'Rabo') osso = o; if (o.name === 'Cabeca') cabeca = o; });
  const pts = []; osso.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position, vistos = new Set();
    for (let i = 0; i < a.count; i++) { const k = `${a.getX(i)},${a.getY(i)},${a.getZ(i)}`; if (!vistos.has(k)) { vistos.add(k); pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrix)); } } });
  const mixer = new THREE.AnimationMixer(p.group), v = new THREE.Vector3(), inv = new THREE.Matrix4(), out = {};
  for (const [nome, clip] of Object.entries(p.clips)) {
    mixer.stopAllAction(); const ac = mixer.clipAction(clip); ac.setLoop(THREE.LoopOnce); ac.clampWhenFinished = true; ac.reset().play();
    let chao = 1e9, livre = 1e9; const n = Math.max(1, Math.ceil(clip.duration * FPS));
    for (let q = 0; q <= n; q++) {
      mixer.setTime((q / n) * clip.duration); p.group.updateMatrixWorld(true); inv.copy(cabeca.matrixWorld).invert();
      for (const b of pts) { v.copy(b).applyMatrix4(osso.matrixWorld); chao = Math.min(chao, v.y); v.applyMatrix4(inv); for (const c of CAIXAS) livre = Math.min(livre, c.distanceToPoint(v)); }
    }
    out[nome] = { chao: chao / VOXEL, livre: livre / VOXEL };
  }
  return out;
}

const t0 = performance.now(), falhas = [], verboso = process.argv.includes('--verboso');
const caudas = P.listParts('tail').map((t) => t.id);
P.registerPart('tail', { id: 'antigaDragao', name: 'antiga', menu: false, draw: CAUDAS_ANTIGAS.dragonTail });
let clipes = 0;
for (const [h, w] of CORPOS) {
  const antes = medir('antigaDragao', h, w); clipes = Object.keys(antes).length;
  for (const id of caudas) for (const [nome, { chao, livre }] of Object.entries(medir(id, h, w))) {
    const lim = Math.min(-1, antes[nome].chao) - 0.5;
    if (livre < LIVRE && nome !== 'Roll') falhas.push(`${id} ${h} ${nome}: a ${livre.toFixed(2)} voxel da cabeça`);   // na cambalhota o corpo se enrola sobre a cauda
    if (chao < lim && id !== 'demonTail') falhas.push(`${id} ${h} ${nome}: ${chao.toFixed(1)} no chão (limite ${lim.toFixed(1)})`);   // a do demônio já se arrastava, de propósito
    if (verboso) console.log(id, h, nome, chao.toFixed(1), livre.toFixed(1));
  }
}
console.log(`${caudas.length} caudas × ${CORPOS.length} corpos × ${clipes} clipes em ${((performance.now() - t0) / 1000).toFixed(1)} s`);
if (falhas.length) { console.error(`FALHOU: ${falhas.length}\n - ` + falhas.join('\n - ')); process.exit(1); }
console.log('OK: nenhuma cauda encosta na cabeça nem afunda no chão mais que antes');
