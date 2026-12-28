// gestos.mjs — confere os gestos em pé e o trabalho: Interact, Talk, TalkBig, Give, Receive, Wave, Nod e Work*.
//
//   node testes/gestos.mjs [--clipe Talk,Give] [--processos 3] [--quadros 15] [--verboso]
//
// Corpos: as 3 alturas × 3 larguras (as combinações de armas e saia são repartidas entre as larguras; a largura média
// tem todas). Cada caso é medido num de N processos. Em cada clipe:
//  - validateAnimation sem problemas (chão, partes, armas, saia, NaN), com o braço medido do cotovelo para baixo: o canto
//    do ombro raspa a base da cabeça sempre que o braço sobe (também em Run, Attack e PickUp), por causa do corpo e não
//    da pose. Mede também a mão dentro do tronco ou da outra mão. Pares que já se tocam no Idle da mesma config não contam;
//  - o quadril não desce mais que 1 voxel e o tronco do Interact inclina no máximo 10°;
//  - os pés não saem do lugar (até 1 voxel);
//  - os de uma vez começam e terminam na pose de Idle em t = 0; os laços fecham sem salto (pose e velocidade).
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import * as P from '../src/index.js';
import { validateAnimation, collisionRules, boneGroup } from 'guigo-voxel-rig/validation';
import { createSkirtMeter } from '../src/validation.js';

const VOXEL = 0.025;
const args = Object.fromEntries(process.argv.slice(2).reduce((a, s, i, l) => (s.startsWith('--') ? [...a, [s.slice(2), l[i + 1] && !l[i + 1].startsWith('--') ? l[i + 1] : true]] : a), []));
const UMA_VEZ = ['Interact', 'Give', 'Receive', 'Wave', 'Nod'], LACO = ['Talk', 'TalkBig', 'WorkHammer', 'WorkHands', 'WorkStir', 'WorkSaw', 'WorkPull'];
const CLIPES = args.clipe ? String(args.clipe).split(',') : [...UMA_VEZ, ...LACO];
const VARIANTES = {
  livre: {}, espada: { rightWeapon: 'sword1H' }, escudo: { leftWeapon: 'shield' }, 'espada+escudo': { rightWeapon: 'sword1H', leftWeapon: 'shield' },
  'duas mãos': { rightWeapon: 'axe2H' }, arco: { leftWeapon: 'bow' }, 'saia longa': { bottom: 'longSkirt' },
};
const casos = [];
for (const height of ['short', 'medium', 'tall']) for (const width of ['medium', 'slim', 'wide']) for (const [i, nome] of Object.keys(VARIANTES).entries())
  if (width === 'medium' || i === 0 || (i % 2 === 0) === (width === 'slim')) casos.push({ height, width, nome });

const REGRAS = collisionRules();
REGRAS.registerGroup('cabeca', boneGroup('Cabeca'));
REGRAS.registerGroup('tronco', (m, c, s) => s[1] === 'Tronco' && !s.some((n) => /^(Cabeca|Braco|Asa|Capa)/.test(n)));
REGRAS.registerGroup('arma', boneGroup('ArmaD', 'ArmaE'));
for (const l of ['D', 'E']) {
  REGRAS.registerGroup('mao' + l, (m, c, s) => s.includes('Antebraco' + l) && !s.includes('Arma' + l));
  REGRAS.registerPair('mao' + l, 'cabeca');
}
for (const g of ['cabeca', 'tronco']) REGRAS.registerPair('arma', g, undefined, { weapon: true });   // a margem das armas
// antebraço dentro do corpo (caixa do tronco) e um punho dentro do outro: encostar pode (mãos em concha), entrar mais de 1,1 voxel não
const MAOS = {
  name: 'hands', pair: 'mão no tronco ou na outra mão', valueKey: 'depth', tolerance: 1.1 * VOXEL,
  create(p) {
    const o = (n) => p.group.getObjectByName(n), m = p.measurements, v = new THREE.Vector3(), w = new THREE.Vector3(), inv = new THREE.Matrix4();
    const lado = { D: o('AntebracoD'), E: o('AntebracoE') }, malhas = Object.values(lado).map((b) => b.children.find((c) => c.isMesh));
    const punho = (b, out) => out.set(...b.userData.hand).addScalar(VOXEL / 2).applyMatrix4(b.matrixWorld);
    return { pose() {
      p.group.updateMatrixWorld(true); inv.copy(o('Tronco').matrixWorld).invert();
      let d = 3 * VOXEL - punho(lado.D, v).distanceTo(punho(lado.E, w));
      for (const me of malhas) { const pos = me.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(me.matrixWorld).applyMatrix4(inv); d = Math.max(d, Math.min(m.tw / 2 * VOXEL - Math.abs(v.x), m.td / 2 * VOXEL - Math.abs(v.z), m.torso * VOXEL - v.y)); } }
      return d;
    } };
  },
};
const SAIA = { name: 'skirt', pair: 'perna×saia', valueKey: 'protrusion', tolerance: VOXEL, create: (p) => { const m = createSkirtMeter(p); return m && { pose: () => m.pose().protrusion }; } };
const validar = (p, c, step) => validateAnimation(p, c, { step, rules: REGRAS, meters: [SAIA, MAOS], reach: 0.03 });

function medir({ height, width, nome }) {
  const falhas = [], id = `${height}/${width}/${nome}`, passo = 1 / Number(args.quadros || 15);
  const p = P.createCharacter({ ...P.DEFAULT_CONFIG, height, width, ...VARIANTES[nome] });
  const tocam = (r) => new Set(r.problems.map((x) => x.pair || x.kind));
  const noIdle = tocam(validar(p, p.clips.Idle, 0.25));
  const idle = new Map(p.clips.Idle.tracks.map((t) => [t.name, t]));
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), base = p.measurements.leg * VOXEL;
  const giro = (t, a, b) => q1.fromArray(t.values, a * 4).angleTo(q2.fromArray(t.values, b * 4)) * 180 / Math.PI;
  for (const c of CLIPES.map((n) => p.clips[n])) {
    const f = (x) => falhas.push(`${id} ${c.name}: ${x}`);
    const r = validar(p, c, passo);
    for (const par of tocam(r)) if (!noIdle.has(par)) { const xs = r.problems.filter((x) => (x.pair || x.kind) === par), pior = xs.reduce((a, b) => (b.value < a.value ? b : a)); f(`${par} em ${xs.length} quadros (${pior.time.toFixed(2)} s, ${(pior.value / VOXEL).toFixed(2)} voxel)`); }
    if ((c.userData.loop !== false) !== LACO.includes(c.name)) f('loop errado');
    const uma = UMA_VEZ.includes(c.name);
    for (const t of c.tracks) {
      const n = t.times.length - 1, w = t.getValueSize();
      if (t.name === 'Quadril.position') {
        let min = 0; for (let i = 0; i <= n; i++) min = Math.min(min, t.values[i * 3 + 1] - base);
        if (min < -VOXEL) f(`quadril desce ${(-min / VOXEL).toFixed(2)} voxel`);
      }
      if (t.name === 'Tronco.quaternion' && c.name === 'Interact') for (let i = 0; i <= n; i++) if (new THREE.Euler().setFromQuaternion(q1.fromArray(t.values, i * 4)).x * 180 / Math.PI > 10.01) { f('tronco passa de 10°'); break; }
      if (w === 4 && !uma && n > 2) {
        const emenda = giro(t, n, 0); let maior = 0;
        for (let i = 1; i < n; i++) maior = Math.max(maior, giro(t, i - 1, i));
        if (emenda > 0.1) f(`salto na emenda de ${t.name}: ${emenda.toFixed(2)}°`);
        if (maior > 55) f(`${t.name} gira ${maior.toFixed(0)}° num quadro`);
      }
      const ref = idle.get(t.name);
      if (uma && ref && w > 1) for (const k of [0, n]) {
        const d = w === 4 ? q1.fromArray(t.values, k * 4).angleTo(q2.fromArray(ref.values, 0)) * 180 / Math.PI : Math.max(...[0, 1, 2].map((j) => Math.abs(t.values[k * w + j] - ref.values[j]))) / VOXEL;
        if (d > 0.2) f(`${t.name} ${k ? 'termina' : 'começa'} fora do Idle (${d.toFixed(2)})`);
      }
    }
    // pés: a sola fica no lugar
    const mixer = new THREE.AnimationMixer(p.group), pe = new THREE.Vector3(), min = {}, max = {};
    mixer.clipAction(c).play();
    for (let t = 0; t < c.duration; t += passo) {
      mixer.setTime(t); p.group.updateMatrixWorld(true);
      for (const n of ['PernaD', 'PernaE']) { pe.set(0, -p.measurements.leg * VOXEL, 0).applyMatrix4(p.group.getObjectByName(n).matrixWorld); (min[n] ??= pe.clone()).min(pe); (max[n] ??= pe.clone()).max(pe); }
    }
    for (const n of Object.keys(min)) if (max[n].sub(min[n]).length() > VOXEL) f(`${n}: o pé escorrega ${(max[n].length() / VOXEL).toFixed(2)} voxel`);
    mixer.stopAllAction(); mixer.uncacheRoot(p.group);
  }
  return falhas;
}

if (args.parte !== undefined) {   // processo filho
  const [i, n] = String(args.parte).split('/').map(Number);
  casos.forEach((c, k) => { if (k % n === i) process.send({ caso: c, falhas: medir(c) }); });
} else {
  const t0 = performance.now(), N = Number(args.processos || 3), falhas = [];
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok) => {
    const f = fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), '--parte', `${i}/${N}`]);
    f.on('message', (m) => { falhas.push(...m.falhas); if (args.verboso) console.log(`${Object.values(m.caso).join('/')}: ${m.falhas.length}`); });
    f.on('exit', (code) => { if (code) falhas.push(`processo ${i} saiu com ${code}`); ok(); });
  })));
  console.log(`${casos.length} corpos × ${CLIPES.length} clipes: ${falhas.length} falha(s); ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  falhas.sort().forEach((f) => console.error(' -', f));
  process.exit(falhas.length ? 1 : 0);
}
