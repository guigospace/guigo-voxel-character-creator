// montarias.mjs — montarias (src/mounts) de terra, ar e água com todas as armas, divididas entre núcleos.
//
//   npm run testar:montarias   [-- --montaria horse,serpent] [--arma rifle] [--processos 6] [--verboso]
//
// Confere: registro e validação; em cada montaria × arma, sem NaN, golpes e tiros com os eventos e o fim certos, a mira (o
// primeiro tiro passa a até 20 cm do alvo), troca de arma montado, a arma fora da cabeça e do pescoço da montaria, e o
// personagem devolvido como era ao descer; todos os clipes a pé na versão montada; saias; a montaria do exemplo; e a cabeça
// das montarias aquáticas sempre fora da água.
import { isMainThread } from 'node:worker_threads';
import * as THREE from 'three';
import * as K from 'guigo-voxel-creature-creator';
import * as P from '../src/index.js';
import { lerArgs } from './comum.mjs';
import { atender, dividir } from './paralelo.mjs';
import { saluteClip } from '../exemplos/montaria-propria.js';

const S = 0.025, MONTARIAS = {
  horse: ['quadruped', K.QUADRUPED_PRESETS.horse], dragon: ['dragon', K.DRAGON_PRESETS.fire], shadow: ['dragon', K.DRAGON_PRESETS.shadow], bird: ['bird', K.BIRD_PRESETS.mount],
  serpent: ['serpent', { ...K.SERPENT_PRESETS.seaSerpent, girth: 12 }], kraken: ['octopus', K.OCTOPUS_PRESETS.kraken], turtle: ['turtle', {}],
};
const ARMAS = P.ARCHETYPE_IDS.filter((a) => a !== 'shield');
// quanto da arma (% dos vértices) pode entrar na cabeça ou no pescoço da montaria: em repouso e mirando; nos golpes
const LIMITE = { parado: 8, golpe: 30 };
const maos = (arma) => (!arma ? { rightWeapon: null, leftWeapon: null } : P.ARCHETYPES[arma].hands === 'left' ? { rightWeapon: null, leftWeapon: arma } : { rightWeapon: arma, leftWeapon: null });
const personagem = (arma, extra) => P.createCharacter({ ...P.DEFAULT_CONFIG, ...maos(arma), ...extra });

/** Ponto dentro da malha fechada (paridade de um raio), no sistema dela. */
function dentroDe(mesh) {
  const pos = mesh.geometry.getAttribute('position'), ix = mesh.geometry.index, n = ix ? ix.count : pos.count, tri = [];
  for (let i = 0; i < n; i += 3) tri.push([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k)));
  mesh.geometry.computeBoundingBox();
  const caixa = mesh.geometry.boundingBox, raio = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(1, 1e-4, 2e-4).normalize()), t = new THREE.Vector3();
  return (v) => { if (!caixa.containsPoint(v)) return false; raio.origin.copy(v); let c = 0; for (const [a, b, d] of tri) if (raio.intersectTriangle(a, b, d, false, t)) c++; return c % 2 === 1; };
}
function medidor(ride) {
  const partes = [], v = new THREE.Vector3();
  ride.mount.group.traverse((o) => { if (o.isMesh && /^(Pescoco|Cabeca|Frente|Mandibula)/.test(o.parent.name)) partes.push([o, dentroDe(o)]); });
  return () => {
    let dentro = 0, total = 0;
    ride.mount.group.updateMatrixWorld(true);
    ride.character.group.traverse((o) => {
      if (!o.isMesh || !/^Arma[DE]$/.test(o.parent.name)) return;
      const p = o.geometry.getAttribute('position'), passo = Math.max(1, Math.floor(p.count / 150));
      for (let i = 0; i < p.count; i += passo) { total++; if (partes.some(([m, f]) => f(m.worldToLocal(o.localToWorld(v.fromBufferAttribute(p, i)))))) dentro++; }
    });
    return total ? 100 * dentro / total : 0;
  };
}

function medir({ montaria, arma }) {
  const erros = [], notas = [], onde = `${montaria} × ${arma || 'sem arma'}`, exige = (ok, msg) => { if (!ok) erros.push(`${onde}: ${msg}`); };
  const [tipo, cfg] = MONTARIAS[montaria], cena = new THREE.Scene(), heroi = personagem(arma), bicho = K.createCreature(tipo, cfg);
  cena.add(bicho.group);
  const ossos = [], clipes = Object.keys(heroi.clips).sort().join();
  heroi.group.traverse((o) => ossos.push([o, o.position.clone(), o.scale.clone()]));
  const ride = P.createRide(heroi, bicho), sobra = medidor(ride), alvo = new THREE.Vector3();
  const finito = () => heroi.group.traverse((o) => { if (![...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(Number.isFinite)) exige(false, `NaN em ${o.name}`); });
  let pior = 0;
  const correr = (s, medirArma = false) => { pior = 0; for (let i = 0, n = Math.round(s * 30); i < n; i++) { ride.update(1 / 30); if (medirArma && i % 2 === 0) pior = Math.max(pior, sobra()); } finito(); return pior; };
  const conta = { shot: 0, impact: 0, end: 0 }; let erro = 0, tiros = 1;   // só conta o primeiro tiro de cada mira
  for (const e of ['shot', 'impact', 'end']) ride.on(e, () => conta[e]++);
  ride.on('shot', ({ origin, direction }) => { if (tiros++ === 0) erro = Math.max(erro, alvo.clone().sub(origin).cross(direction).length()); });

  // movimentos
  for (const s of ride.states) { ride.setState(s); correr(0.5); exige(ride.state === s, `estado ${s}`); }
  ride.setState(ride.states[0]); correr(0.8);
  if (arma) { const r = correr(0.6, true); exige(r <= LIMITE.parado, `parado, ${r.toFixed(0)}% da arma dentro da montaria`); }
  // golpes e tiros
  const dispara = !!arma && !!P.ARCHETYPES[arma].points?.fire;
  for (const g of ['Attack', 'Attack2', 'Attack3', 'Guard']) {
    if (!heroi.hasClip(g)) continue;
    const antes = { ...conta }; exige(ride.play(g), `${g} não tocou`);
    const r = correr(heroi.clips[g].duration + 0.4, !!arma);
    exige(ride.action === null && conta.end === antes.end + 1, `${g} não terminou`);
    if (g === 'Attack') exige(conta.shot + conta.impact > antes.shot + antes.impact, 'Attack sem evento');
    exige(r <= LIMITE.golpe, `${g}: ${r.toFixed(0)}% da arma dentro da montaria`);
    if (r > LIMITE.golpe / 2) notas.push(`${onde} ${g} ${r.toFixed(0)}%`);
    correr(0.3);
  }
  // mira num ponto, com a montaria andando
  if (arma) {
    ride.setState(ride.states[1]); correr(0.5);
    for (const p of [[1, 1.5, 8], [-5, 3, 6], [6, 0.5, 3]]) {
      alvo.set(...p); ride.aimAt(alvo); correr(1);
      exige(ride.aiming.active && ride.aiming.onTarget, `alvo ${p} fora do alcance`);
      tiros = 0; ride.attack(); correr(2);
    }
    if (conta.shot) exige(erro <= 0.2, `mira a ${(erro * 100).toFixed(0)} cm do alvo`);
    ride.aim({ yaw: 0, pitch: 0 }); correr(0.7);
    const r = correr(0.4, true); exige(r <= LIMITE.parado, `mirando, ${r.toFixed(0)}% da arma dentro da montaria`);
    ride.stopAim(); exige(!ride.aiming.active, 'stopAim');
  }
  // troca de arma montado
  heroi.setPart('weapons', maos(arma === 'bow' ? 'sword1H' : 'bow')); correr(0.3);
  exige(ride.attack(), 'ataque depois da troca'); correr(1.5); exige(ride.action === null, 'ataque depois da troca não terminou');
  heroi.setPart('weapons', maos(arma)); correr(0.1);
  // desce
  ride.dismount();
  exige(heroi.group.parent === cena, 'não voltou para a cena');
  exige(Object.keys(heroi.clips).sort().join() === clipes, 'sobraram clipes');
  const mixer = new THREE.AnimationMixer(heroi.group); mixer.clipAction(heroi.clips.Idle).play(); mixer.update(0);
  const novo = personagem(arma), m2 = new THREE.AnimationMixer(novo.group), dele = new Map(); m2.clipAction(novo.clips.Idle).play(); m2.update(0); novo.group.traverse((o) => { if (o.name) dele.set(o.name, o); });
  heroi.group.traverse((o) => { const b = dele.get(o.name); if (b && o !== heroi.group && !o.isMesh && (b.position.distanceTo(o.position) > 1e-5 || b.quaternion.angleTo(o.quaternion) > 1e-3 || b.scale.distanceTo(o.scale) > 1e-5)) exige(false, `${o.name} não voltou ao normal`); });
  return { erros, notas };
}

/** Roupas, corpos, clipes todos e água: uma vez por montaria. */
function medirCorpo({ montaria }) {
  const erros = [], [tipo, cfg] = MONTARIAS[montaria], nova = (h, o) => P.createRide(h, K.createCreature(tipo, cfg), o);
  const roda = (r, s) => { for (let i = 0; i < s * 30; i++) r.update(1 / 30); r.character.group.traverse((o) => { if (![...o.position.toArray(), ...o.quaternion.toArray()].every(Number.isFinite)) erros.push(`${montaria}: NaN em ${o.name}`); }); };
  for (const [height, width] of [['short', 'wide'], ['medium', 'medium'], ['tall', 'narrow']]) for (const bottom of ['pants', 'shortSkirt', 'longSkirt']) {
    const r = nova(personagem('rifle', { height, width, bottom })); roda(r, 0.3); r.aim({ yaw: -80 }); roda(r, 0.6); r.attack(); roda(r, 1.5);
    if (r.action !== null) erros.push(`${montaria} ${height}/${width} ${bottom}: o tiro não terminou`);
  }
  const h = personagem(null); h.addClip(saluteClip(h)); const r = nova(h);
  for (const n of Object.keys(h.clips)) { if (n.startsWith('Ride')) continue; const vale = P.canRide(n); if (r.play(n, { loop: false }) !== vale) erros.push(`${montaria}: play('${n}') devia ser ${vale}`); if (vale) { roda(r, 0.2); r.stop(); } }
  if (!r.play('Salute')) erros.push(`${montaria}: clipe do jogo não tocou montado`);
  // cabeça fora da água (a tartaruga e o polvo têm a cabeça no próprio corpo ou rente à água)
  if (montaria === 'serpent') for (const arma of [null, 'sword1H', 'rifle', 'bow']) {
    const s = nova(personagem(arma)), cabeca = s.mount.group.getObjectByName('Cabeca'), v = new THREE.Vector3(), linha = s.definition.waterline * S;
    for (const estado of s.states) for (const acao of ['nada', 'golpe', 'mira']) {
      s.setState(estado); if (acao === 'mira') s.aim({ yaw: 0 }); for (let i = 0; i < 30; i++) s.update(1 / 30);
      let y = Infinity;
      for (let i = 0; i < 90; i++) {
        if (acao === 'golpe' && !s.action) s.attack();
        s.update(1 / 30); if (i % 3) continue;
        s.mount.group.updateMatrixWorld(true);
        for (const o of cabeca.children) if (o.isMesh) { const p = o.geometry.getAttribute('position'); for (let k = 0; k < p.count; k++) y = Math.min(y, o.localToWorld(v.fromBufferAttribute(p, k)).y); }
      }
      s.stop(); s.stopAim();
      if (y < linha) erros.push(`serpent ${estado}/${acao}/${arma || 'sem arma'}: cabeça ${((linha - y) / S).toFixed(1)} voxels dentro da água`);
    }
  }
  return { erros, notas: [] };
}

function api() {
  const erros = [], exige = (ok, msg) => { if (!ok) erros.push('api: ' + msg); }, lanca = (f) => { try { f(); return false; } catch { return true; } };
  for (const m of ['ground', 'air', 'water']) exige(P.listMounts(m).length > 0, `nenhuma montaria de ${m}`);
  exige(lanca(() => P.registerMount('x', { medium: 'espaço' })), 'meio inválido passou');
  exige(lanca(() => P.mountDefinition('nao-existe')), 'montaria inexistente passou');
  P.registerMount('teste', { name: 'Teste', medium: 'water', states: { swim: { speed: 9 } } });
  const d = P.mountDefinition('teste'); exige(d.states.swim.speed === 9 && d.states.swim.clip && d.states.idle, 'estados não herdaram do meio');
  exige(P.unregisterMount('teste') && !P.listMounts().some((m) => m.id === 'teste'), 'unregisterMount');
  exige(lanca(() => P.createRide(personagem(null), K.createCreature('quadruped')).on('nada', () => {})), 'evento desconhecido passou');
  return erros;
}

if (!isMainThread) atender((t) => (t.corpo ? medirCorpo(t) : medir(t)));
else {
  const args = lerArgs(), lista = (v) => (v ? String(v).split(',') : null), ms = lista(args.montaria) || Object.keys(MONTARIAS), as = lista(args.arma) || [null, ...ARMAS], t0 = performance.now();
  for (const m of ms) if (!MONTARIAS[m]) { console.error(`montaria desconhecida: ${m}`); process.exit(2); }
  for (const a of as) if (a && !ARMAS.includes(a)) { console.error(`arma desconhecida: ${a}`); process.exit(2); }
  const daApi = api(), tarefas = [...ms.map((montaria) => ({ montaria, corpo: true })), ...ms.flatMap((montaria) => as.map((arma) => ({ montaria, arma })))];
  const res = await dividir(import.meta.url, tarefas, { processos: args.processos }), erros = [...daApi, ...res.flatMap((r) => r.erros)];
  if (args.verboso) for (const n of res.flatMap((r) => r.notas)) console.log('  nota:', n);
  for (const e of erros) console.error('  ERRO', e);
  console.log(`montarias: ${tarefas.length} tarefas (${ms.length} montarias × ${as.length} mãos), ${erros.length} erros, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(erros.length ? 1 : 0);
}
