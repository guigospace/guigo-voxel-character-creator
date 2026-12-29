// mounts/ride.js — um personagem montado numa criatura: estados, golpes, tiros e mira.
//
//   const cavalo = createCreature('quadruped', QUADRUPED_PRESETS.horse);     // guigo-voxel-creature-creator, ou a sua criatura
//   const ride = createRide(heroi, cavalo);                                   // a definição vem de cavalo.config.type
//   cena.add(cavalo.group);
//   ride.setState('run');                 // idle, walk, run · fly, glide · swim, dash · os da definição
//   ride.attack();                        // o golpe ou tiro da arma que estiver na mão
//   ride.aimAt(inimigo.position);         // mira (arco, besta, armas de fogo) ou ergue a guarda; ride.stopAim()
//   ride.on('shot', ({ origin, direction }) => …);
//   ride.update(dt);                      // a cada quadro: anima os dois. O jogo move cavalo.group
//   ride.dismount();                      // devolve o personagem ao pai de cavalo.group, ao lado dela
//
// `ride.update` atualiza os dois mixers: não chame mixer.update você mesmo enquanto o personagem estiver montado (a mira
// e o balanço são somados aos ossos depois dos clipes e desfeitos antes do quadro seguinte).
import * as THREE from 'three';
import { S, D2R, TAU } from '../common.js';
import { peekClip } from 'guigo-voxel-rig/lazyClips';
import { mountDefinition } from './definitions.js';
import { measureSeat, matrixIn } from './seat.js';
import { ridingPosture } from './styles.js';
import { rideClip, canRide, freeHands } from './rideClips.js';
import { createSaddle, createReins } from './gear.js';

/** Quanto o tronco fica virado para a direita levando uma arma de duas mãos (graus). */
const CARRY_ASIDE = 32;
/** Quanto o arco inclina ao mirar por cima da montaria (graus). */
const BOW_CANT = 50;
/** Limites da mira (graus): `yaw` = giro máximo do tronco a partir dos quadris; `hips` = quanto os quadris ajudam. */
export const RIDING_AIM = { yaw: 115, hips: 25, up: 60, down: 40 };
/** Clipes de uma mão em que a outra segue nas rédeas. */
const ONE_HANDED = /^(Idle|Walk|Run|Attack\d?|Guard|Block|Aim|Hit)$/;
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
const clampTo = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * @typedef {object} RideOptions
 * @property {string | import('./definitions.js').MountDefinition} [mount] id registrado ou definição (padrão: `config.type` da montaria)
 * @property {string} [style] postura (padrão: a da definição, ou 'auto')
 * @property {boolean | { color1?: string, color2?: string, length?: number } | THREE.Object3D} [saddle] sela: true (padrão), cores, um objeto seu ou false
 * @property {boolean} [reins] rédeas visíveis (padrão true, se a definição as tiver)
 * @property {string} [state] estado inicial (padrão 'idle')
 * @property {THREE.AnimationMixer} [mixer] mixer do personagem (padrão: um novo)
 * @property {THREE.AnimationMixer} [mountMixer] mixer da montaria (padrão: um novo)
 */
/**
 * @typedef {object} Ride
 * @property {any} character
 * @property {any} mount
 * @property {ReturnType<typeof mountDefinition>} definition
 * @property {string} style postura em uso
 * @property {string} state estado atual
 * @property {string[]} states estados que esta montaria tem
 * @property {string | null} action ação do cavaleiro em curso
 * @property {{ active: boolean, yaw: number, pitch: number, onTarget: boolean }} aiming mira atual (graus, em relação à montaria); onTarget = o alvo está dentro do alcance do giro
 * @property {THREE.AnimationMixer} mixer
 * @property {THREE.AnimationMixer} mountMixer
 * @property {(name: string, options?: { fade?: number, rate?: number }) => boolean} setState
 * @property {(name: string, options?: { fade?: number, from?: number, rate?: number, loop?: boolean }) => boolean} play toca qualquer clipe do personagem na versão montada ('Attack2', 'Wave', um seu…); false se não existir ou não couber na sela
 * @property {(options?: { fade?: number }) => boolean} attack golpe ou tiro da arma; mirando, atira sem baixar a arma
 * @property {(options?: { fade?: number }) => boolean} fire rajada contínua (armas automáticas) até stop()
 * @property {(fade?: number) => void} stop encerra a ação do cavaleiro
 * @property {(name: string, options?: { fade?: number }) => boolean} mountAction toca um clipe da montaria uma vez (mordida, coice, sopro) e volta ao estado
 * @property {(angles?: { yaw?: number, pitch?: number }) => void} aim mira por ângulos (graus): yaw positivo = esquerda da montaria; pitch positivo = para cima
 * @property {(point: THREE.Vector3) => void} aimAt mira num ponto do mundo (chame a cada quadro se ele se mover)
 * @property {() => void} stopAim
 * @property {(type: 'shot' | 'impact' | 'mountImpact' | 'end', listener: (event: any) => void) => () => void} on devolve a função que cancela
 * @property {(dt: number) => void} update
 * @property {(options?: { side?: 1 | -1 }) => void} dismount desmonta ao lado (1 = esquerda, padrão) e encerra
 */

/**
 * Monta um personagem numa criatura. Chame com as duas em repouso (antes de animá-las) ou passe os mixers delas.
 * @param {any} character personagem de createCharacter
 * @param {{ group: THREE.Object3D, clips: Record<string, THREE.AnimationClip>, config?: any }} mount
 * @param {RideOptions} [options]
 * @returns {Ride}
 */
export function createRide(character, mount, options = {}) {
  const definition = mountDefinition(options.mount ?? mount.config?.type);
  const has = (n) => Object.prototype.hasOwnProperty.call(mount.clips, n);
  const clipFor = (s) => [s.clip].flat().find(has);
  const states = Object.keys(definition.states).filter((n) => clipFor(definition.states[n]));
  if (!states.length) throw new Error(`a montaria não tem nenhum clipe dos estados de "${definition.name}" (tem: ${Object.keys(mount.clips).join(', ')})`);
  const mixer = options.mixer || new THREE.AnimationMixer(character.group), mountMixer = options.mountMixer || new THREE.AnimationMixer(mount.group);
  mixer.stopAllAction(); mountMixer.stopAllAction();   // volta ao repouso, para medir

  const measure = measureSeat(mount, definition.seat), follow = definition.seat?.follow ?? 0.5;
  const saddleOption = options.saddle ?? definition.saddle ?? true;
  /** @type {any} */ const saddle = saddleOption === false ? null : /** @type {any} */ (saddleOption).isObject3D ? saddleOption
    : createSaddle(measure.width, { length: Math.min(12, measure.length * 0.5), ...(saddleOption === true ? {} : saddleOption) });
  const ownSaddle = saddle && saddle !== saddleOption, width = measure.width + (ownSaddle ? 1 : 0);
  if (saddle) { saddle.position.add(measure.point); measure.bone.add(saddle); }
  let posture = null;

  // o cavaleiro fica num nó do grupo da montaria, que acompanha o osso do assento sem herdar todo o giro dele
  const seat = new THREE.Group(); seat.name = 'Assento'; mount.group.add(seat);
  const home = { parent: character.group.parent, position: character.group.position.clone(), quaternion: character.group.quaternion.clone() };
  seat.add(character.group); character.group.position.set(0, 0, 0); character.group.quaternion.identity();
  const bones = Object.fromEntries(['Quadril', 'Tronco', 'Cabeca', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Capa', 'AntebracoD', 'AntebracoE'].map((n) => [n, character.group.getObjectByName(n)]));
  const neck = [];
  if (definition.duck) mount.group.traverse((o) => { if (o.name.startsWith(definition.duck.bones) && /^\d+$/.test(o.name.slice(definition.duck.bones.length))) neck.push(o); });
  neck.sort((a, b) => Number(a.name.match(/\d+$/)[0]) - Number(b.name.match(/\d+$/)[0]));
  const reinBone = options.reins !== false && definition.reins ? mount.group.getObjectByName(definition.reins.bone) : null;
  const reins = reinBone ? createReins(definition.reins.points.length) : null;
  if (reins) mount.group.add(reins.group);

  const listeners = { shot: new Set(), impact: new Set(), mountImpact: new Set(), end: new Set() };
  const emit = (type, event) => { for (const f of [...listeners[type]]) f(event); };
  const added = new Set();       // clipes que esta montaria pôs no personagem
  let hands = null, state = '', base = null, act = null, mountAct = null, mountBase = null, time = 0, disposed = false;
  const mood = { lean: 0, rise: 0, bob: 0, wind: 0, neck: 0, duck: 0 };                                   // o do estado, suavizado
  const aim = { active: false, yaw: 0, pitch: 0, goalYaw: 0, goalPitch: 0, point: null, offset: [0, 0], onTarget: true, weight: 0, duck: 0, clear: 0, aside: 0 };

  // ---------------- clipes do cavaleiro ----------------
  const ownClip = (n) => character.hasClip(n);
  /** Nome do clipe montado de um clipe do personagem; cria-o na primeira vez. */
  function riding(name) {
    const ride = 'Ride' + name;
    if (ownClip(ride)) return ride;                                                       // já feito, ou um do jogo
    if (name !== 'Carry' && !ownClip(name)) return null;
    if (/^Ride[A-Z]/.test(name)) return name;
    if (!canRide(name)) return null;
    added.add(ride);
    character.addClip(ride, (c) => {
      const free = freeHands(c.config);
      if (name !== 'Carry') return rideClip(c, c.clips[name], posture, { name: ride, reins: free.armed && !free.bow && ONE_HANDED.test(name) ? 'free' : 'none' });
      // a pose de levar a arma: a de sempre; com arma de fogo, a da guarda (cano para cima, longe do pescoço da montaria)
      if (!free.gun) return rideClip(c, c.clips.Idle, posture, { name: ride });
      const guard = c.clips.Guard, end = guard.clone();
      end.tracks = guard.tracks.map((t) => { const T = /** @type {any} */ (t.constructor), n = t.getValueSize(); return new T(t.name, [0], Array.from(t.values.slice(-n))); });
      end.duration = 2; end.userData = {};
      return rideClip(c, end, posture, { name: ride });
    });
    return ride;
  }
  const start = (name, { fade = 0.15, from = 0, rate = 1, loop } = {}) => {
    const clip = character.clips[name], a = mixer.clipAction(clip), repeat = loop ?? clip.userData?.loop !== false;
    a.reset().setLoop(repeat ? THREE.LoopRepeat : THREE.LoopOnce, repeat ? Infinity : 1);
    a.clampWhenFinished = true; a.time = Math.min(from, clip.duration); a.setEffectiveTimeScale(rate).setEffectiveWeight(1);
    if (fade > 0) a.fadeIn(fade);
    return a.play();
  };
  const leave = (a, fade) => { if (a) { if (fade > 0) a.fadeOut(fade); else a.stop(); } };
  /** O que o cavaleiro faz entre as ações: mirar (ou erguer a guarda) ou levar a arma. */
  function baseName() {
    if (aim.active) return riding(['Aim', 'Block', 'Guard'].find(ownClip));
    const own = definition.states[state]?.rider;
    return (own && riding(own)) || riding('Carry');
  }
  function settle(fade, from = 0) {
    const name = baseName();
    if (base && base.name === name && base.action.isRunning() && base.action.getEffectiveWeight() > 0.99) return;
    const old = base;
    if (old && old.name === name) old.action.stop();   // a mesma ação recomeça
    else leave(old && old.action, fade);
    base = { name, clip: character.clips[name], action: start(name, { fade: old || act ? fade : 0, from }) };
  }
  /** A arma ou a roupa mudou: o corpo, a postura e os clipes também. */
  function refresh() {
    restore(); mixer.stopAllAction(); act = null; base = null;
    posture = ridingPosture(character, width, options.style ?? definition.style);
    hands = freeHands(character.config);
    settle(0);
  }
  const bodyKey = () => character.clips;
  let body = null;

  function play(name, { fade = 0.12, from = 0, rate = 1, loop } = {}) {
    const ride = riding(name);
    if (!ride || !character.clips[ride]) return false;
    if (act) leave(act.action, fade); else leave(base && base.action, fade);
    const same = act && act.name === ride;
    if (same) act.action.stop();
    act = { name: ride, source: name, clip: character.clips[ride], action: start(ride, { fade: same ? 0 : fade, from, rate, loop }), last: from - 1e-6 };
    act.loops = act.action.loop === THREE.LoopRepeat;
    return true;
  }
  function stop(fade = 0.18) {
    if (!act) return;
    const { source, action } = act; leave(action, fade); act = null;
    if (base) { base.action.stop(); base = { ...base, name: '' }; }
    settle(fade, aim.active ? (hands.bow ? 0.3 : Infinity) : 0);   // mirando, volta com a arma já erguida (o arco puxa de novo)
    emit('end', { name: source });
  }

  // ---------------- montaria ----------------
  function startMount(clipName, { fade = 0.25, rate = 1, once = false } = {}) {
    const a = mountMixer.clipAction(mount.clips[clipName]);
    a.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = true;
    a.setEffectiveTimeScale(rate).setEffectiveWeight(1); if (fade > 0) a.fadeIn(fade);
    return a.play();
  }
  function setState(name, { fade = 0.25, rate } = {}) {
    if (!states.includes(name)) return false;
    const s = definition.states[name], speed = rate ?? s.rate ?? 1;
    if (name === state) { if (mountBase) mountBase.setEffectiveTimeScale(speed); return true; }
    const before = definition.states[state], first = !state; state = name;
    leave(mountBase, first ? 0 : fade);
    if (mountAct) { leave(mountAct.action, fade); mountAct = null; }
    const enter = s.enter && !first && before?.enter !== s.enter && has(s.enter) ? s.enter : null;
    if (enter) { mountBase = null; mountAct = { name: enter, action: startMount(enter, { fade, once: true }), last: -1e-6, rate: speed }; }
    else mountBase = startMount(clipFor(s), { fade: first ? 0 : fade, rate: speed });
    if (!act && base) settle(fade);
    return true;
  }
  function mountAction(name, { fade = 0.12 } = {}) {
    if (!has(name)) return false;
    leave(mountAct ? mountAct.action : mountBase, fade); mountBase = null;
    mountAct = { name, action: startMount(name, { fade, once: true }), last: -1e-6, rate: definition.states[state].rate ?? 1 };
    return true;
  }

  // ---------------- somas aos ossos, desfeitas antes de cada quadro ----------------
  /** @type {[THREE.Object3D, THREE.Quaternion][]} */ const touched = [];
  let hipY = null;
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), M = new THREE.Matrix4();
  function restore() {
    for (const [b, r] of touched) b.quaternion.copy(r);
    touched.length = 0;
    if (hipY !== null) { bones.Quadril.position.y = hipY; hipY = null; }
  }
  /** Gira um osso no sistema do pai dele. */
  const turn = (b, r) => { if (b) { if (!touched.some(([x]) => x === b)) touched.push([b, b.quaternion.clone()]); b.quaternion.premultiply(r); } };

  const seatM = new THREE.Matrix4(), at = new THREE.Vector3(), spin = new THREE.Quaternion(), one = new THREE.Vector3(), ident = new THREE.Quaternion();
  function placeSeat() {
    matrixIn(mount.group, measure.bone, seatM);
    seat.position.copy(measure.point).applyMatrix4(seatM);
    seatM.decompose(at, spin, one);
    seat.quaternion.copy(ident).slerp(spin.multiply(q.copy(measure.rest).invert()), follow);
    mount.group.updateWorldMatrix(true, false); one.setFromMatrixScale(mount.group.matrixWorld);
    seat.scale.set(1 / one.x, 1 / one.y, 1 / one.z);   // uma montaria aumentada não aumenta o cavaleiro
  }

  // ---------------- mira ----------------
  /** Limites do giro com a arma atual: o tronco dela já parte de lado (`rest`, graus). */
  function yawLimits() {
    const clip = base && base.clip, tr = aim.active && clip && clip.tracks.find((t) => t.name === 'Tronco.quaternion'); let rest = 0;
    if (tr) { q.fromArray(tr.values, tr.values.length - 4).premultiply(posture.hips); v.set(0, 0, 1).applyQuaternion(q); rest = Math.atan2(v.x, v.z) / D2R; }
    const max = RIDING_AIM.yaw + RIDING_AIM.hips;
    return [Math.max(-150, -max - rest), Math.min(150, max - rest), rest];
  }
  const muzzle = () => {
    for (const L of ['D', 'E']) { const w = character.group.getObjectByName('Arma' + L)?.children.find((o) => o.isMesh && o.userData.points?.fire); if (w) return w; }
    return null;
  };
  /** De onde sai o tiro e para onde (mundo). A arma aponta por +Y; o arco, por +Z. */
  function shotLine() {
    const w = muzzle(); if (!w) return null;
    w.updateWorldMatrix(true, false);
    const axis = w.userData.archetype === 'bow' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    return { origin: w.localToWorld(w.userData.points.fire.clone()), direction: axis.transformDirection(w.matrixWorld) };
  }
  const anglesOf = (d) => [Math.atan2(d.x, d.z) / D2R, Math.atan2(d.y, Math.hypot(d.x, d.z)) / D2R];
  const nearTurn = (a) => a - 360 * Math.round(a / 360);
  function setGoal(yaw, pitch) {
    const [lo, hi] = yawLimits(), want = nearTurn(yaw);
    aim.goalYaw = clampTo(want, lo, hi); aim.goalPitch = clampTo(pitch, -RIDING_AIM.down, RIDING_AIM.up);
    aim.onTarget = Math.abs(aim.goalYaw - want) < 0.5 && Math.abs(aim.goalPitch - pitch) < 0.5;
  }
  /** Para onde virar para a linha de tiro passar pelo ponto: parte do peito e corrige com a boca da arma. */
  function track() {
    if (!aim.point) return;
    mount.group.updateWorldMatrix(true, true);
    const inv = M.copy(mount.group.matrixWorld).invert(), target = aim.point.clone().applyMatrix4(inv);
    const chest = character.group.getObjectByName('Cabeca').getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    let [yaw, pitch] = anglesOf(target.clone().sub(chest));
    // a boca da arma não está no eixo do corpo: mede o desvio dela com a mira parada e o guarda para durante os tiros
    const line = aim.weight === 1 && !act && base.action.getEffectiveWeight() > 0.99 && base.action.time >= base.clip.duration - 1e-3 ? shotLine() : null;
    if (line) {
      const o = line.origin.applyMatrix4(inv);
      if (target.distanceTo(o) > 0.6) {
        const want = anglesOf(target.clone().sub(o)), have = anglesOf(line.direction.transformDirection(inv));
        aim.offset = [nearTurn(aim.yaw + want[0] - have[0] - yaw), aim.pitch + want[1] - have[1] - pitch];
      }
    }
    yaw += aim.offset[0]; pitch += aim.offset[1];
    setGoal(yaw, pitch);
  }

  const down = new THREE.Vector3(), foot = new THREE.Vector3();
  /**
   * Ergue o quadril `rise` metros com os pés parados nos estribos: as pernas esticam. Devolve o quanto ele pôde subir.
   * De saia as pernas ficam (ela as cobre) e ele quase não se ergue.
   */
  function standUp(rise) {
    if (posture.lap) return clampTo(rise, -S, S);
    const legs = ['D', 'E'].map((L) => {
      const thigh = bones['Perna' + L], shin = bones['Canela' + L], a = -shin.position.y, b = character.measurements.leg * S - a;
      return { thigh, shin, a, b, foot: foot.set(0, -b, 0).applyQuaternion(shin.quaternion).add(down.set(0, -a, 0)).applyQuaternion(thigh.quaternion).clone() };
    });
    for (const { a, b, foot: f } of legs) {   // até onde a perna alcança
      const reach = 0.995 * (a + b), side = f.x * f.x + f.z * f.z;
      if (rise > 0) rise = Math.min(rise, Math.max(0, f.y + Math.sqrt(Math.max(0, reach * reach - side))));
    }
    for (const { thigh, shin, a, b, foot: f } of legs) {
      const goal = f.clone(); goal.y -= rise;
      const d = Math.max(Math.abs(a - b) + 1e-3, goal.length()), bend = Math.PI - Math.acos(clampTo((a * a + b * b - d * d) / (2 * a * b), -1, 1));
      const next = new THREE.Quaternion().setFromAxisAngle(SIDE, bend);
      down.set(0, -b, 0).applyQuaternion(next); down.y -= a; down.applyQuaternion(thigh.quaternion).normalize();
      turn(shin, next.multiply(q.copy(shin.quaternion).invert())); turn(thigh, new THREE.Quaternion().setFromUnitVectors(down, goal.normalize()));
    }
    return rise;
  }

  function pose(dt) {
    const s = definition.states[state], ease = (k) => 1 - Math.exp(-dt * k), calm = 1 - 0.75 * aim.weight;
    for (const k of ['lean', 'rise', 'bob', 'wind', 'neck']) mood[k] += ((s[k] || 0) - mood[k]) * ease(6);
    if (definition.duck) mood.duck += ((s.duck ?? definition.duck.angle) - mood.duck) * ease(6);
    aim.weight += ((aim.active ? 1 : 0) - aim.weight) * ease(12); if (aim.active && aim.weight > 0.995) aim.weight = 1;
    aim.yaw += ((aim.active ? aim.goalYaw : 0) - aim.yaw) * ease(14); aim.pitch += ((aim.active ? aim.goalPitch : 0) - aim.pitch) * ease(14);
    placeSeat();
    // passo: sobe e desce duas vezes por ciclo da montaria
    const cycle = mountBase ? mountBase.time / mountBase.getClip().duration : 0;
    // o tiro para a frente passa por cima da cabeça da montaria: ele se ergue nos estribos e ela baixa o pescoço
    // (também no golpe ou no tiro sem mirar); a arma de duas mãos em repouso fica de lado, fora do pescoço dela
    const large = hands.bow || hands.both, busy = !!act && hands.armed && /^(Attack|Fire|Skill|Combo|Guard|Block)/.test(act.source);
    aim.clear += ((busy ? 1 : 0) - aim.clear) * ease(16);
    const aside = aim.active ? 0 : !act ? (hands.both && !hands.gun ? CARRY_ASIDE : 0) : busy && !large ? definition.aside || 0 : 0;
    aim.aside += (aside - aim.aside) * ease(busy ? 16 : 8);
    const ahead = Math.max(hands.armed ? aim.weight : 0, aim.clear) * clampTo(1 - (Math.abs(aim.yaw) - 35) / 35, 0, 1), rise = mood.rise + (hands.bow ? 5 : large ? 3 : 2) * ahead;
    hipY = bones.Quadril.position.y;
    bones.Quadril.position.y += standUp((rise + mood.bob * Math.sin(cycle * 2 * TAU)) * S);
    const [, , rest] = yawLimits(), twist = rest + aim.yaw, extra = Math.sign(twist) * clampTo(Math.abs(twist) - RIDING_AIM.yaw, 0, RIDING_AIM.hips) * aim.weight;
    // tronco no sistema do quadril (que pode estar virado): inclina com o assento e mira no sistema da montaria
    const hips = bones.Quadril.quaternion.clone(), undo = hips.clone().invert();
    if (Math.abs(extra) > 0.01) {
      turn(bones.Quadril, q.setFromAxisAngle(UP, extra * D2R));
      for (const n of ['PernaD', 'PernaE']) turn(bones[n], q.setFromAxisAngle(UP, -extra * D2R));   // as pernas ficam no lugar
    }
    q.setFromAxisAngle(SIDE, mood.lean * calm * D2R);
    q.premultiply(q2.setFromAxisAngle(SIDE, -aim.pitch * D2R)).premultiply(q2.setFromAxisAngle(UP, aim.yaw * D2R));
    if (aim.weight > 0) q.premultiply(q2.copy(seat.quaternion).invert().slerp(ident, 1 - aim.weight));   // mirando, o balanço da montaria não mexe na arma
    q.premultiply(q2.setFromAxisAngle(UP, -extra * D2R));
    if (aim.aside > 0.1) { q.premultiply(q2.setFromAxisAngle(UP, -aim.aside * D2R)); turn(bones.Cabeca, q2.setFromAxisAngle(UP, aim.aside * D2R)); }
    turn(bones.Tronco, q.multiply(hips).premultiply(undo));
    if (hands.bow && ahead > 0.01) {   // o arco inclina em volta da flecha: a ponta de baixo passa ao lado do pescoço
      const bow = muzzle();
      if (bow) turn(bow.parent, q.setFromAxisAngle(v.set(0, 0, 1).applyQuaternion(bow.quaternion).applyQuaternion(bow.parent.quaternion), BOW_CANT * ahead * D2R));
    }
    if (bones.Capa && mood.wind > 0.1) turn(bones.Capa, q.setFromAxisAngle(SIDE, (mood.wind * 0.35 + 4 * Math.sin(time * 9) * mood.wind / 30) * D2R));
    // pescoço da montaria: baixa na base e a cabeça volta a olhar para a frente
    aim.duck += (ahead * clampTo(1 - (aim.pitch - 15) / 25, 0, 1) - aim.duck) * ease(busy ? 16 : 8);
    const down = mood.duck * aim.duck - mood.neck * (1 - aim.duck);
    if (neck.length && Math.abs(down) > 0.1) {
      const n = Math.max(1, Math.ceil(neck.length / 2));
      for (let i = 0; i < n; i++) turn(neck[i], q.setFromAxisAngle(SIDE, down / n * D2R));
      turn(neck[neck.length - 1].children.find((o) => !/** @type {any} */ (o).isMesh && o.name === 'Cabeca'), q.setFromAxisAngle(SIDE, -down * (down > 0 ? 0.7 : 1) * D2R));
    }
  }
  function pullReins() {
    if (!reins) return;
    const L = hands.E ? 'E' : hands.D ? 'D' : null, two = hands.D && hands.E;
    reins.group.visible = !hands.both && !(hands.bow && (act || aim.active));   // puxando o arco não sobra mão
    matrixIn(mount.group, reinBone, M);
    definition.reins.points.forEach((p, i) => {
      const hand = bones['Antebraco' + (two ? (p[0] < 0 ? 'D' : 'E') : L || 'E')], end = new THREE.Vector3();
      if (L) end.fromArray(hand.userData.hand).applyMatrix4(matrixIn(mount.group, hand));
      else end.set(0, 5 * S, measure.length * 0.25 * S).add(seat.position);   // sem mão livre, ficam no pito da sela
      reins.stretch(i, new THREE.Vector3(...p).multiplyScalar(S).applyMatrix4(M), end);
    });
  }

  /** Avisa os instantes marcados no clipe que passaram neste quadro. */
  function marks(a, clip, times, fn) {
    const now = a.action.time, loops = now < a.last;
    for (const t of times) if (loops ? t > a.last || t <= now : t > a.last && t <= now) fn(t);
    a.last = now;
  }

  /** @type {Ride} */ const ride = {
    character, mount, definition, mixer, mountMixer,
    get style() { return posture.style; },
    get state() { return state; },
    states,
    get action() { return act ? act.source : null; },
    get aiming() { return { active: aim.active, yaw: aim.yaw, pitch: aim.pitch, onTarget: aim.active && aim.onTarget }; },
    setState, play, stop, mountAction,
    attack(o) {
      if (aim.active && ownClip('AttackWalk')) return play('AttackWalk', o);   // armas de fogo: o tiro que parte da mira e volta a ela
      const early = aim.active && ownClip('Aim') ? character.clips.Attack.userData.impact - 0.15 : 0;   // arco e besta: já puxados
      return play('Attack', { ...o, from: early });
    },
    fire(o) { return ownClip('FireWalk') && play('FireWalk', { ...o, loop: true }); },
    aim({ yaw = 0, pitch = 0 } = {}) { const on = aim.active; aim.active = true; aim.point = null; if (!on && !act) settle(0.12); setGoal(yaw, pitch); },
    aimAt(point) { const on = aim.active; aim.active = true; (aim.point ||= new THREE.Vector3()).copy(point); if (!on && !act) settle(0.12); if (!on) track(); },
    stopAim() { if (!aim.active) return; aim.active = false; aim.point = null; if (!act) settle(0.2); },
    on(type, f) { if (!listeners[type]) throw new Error(`evento desconhecido: "${type}" (há: ${Object.keys(listeners).join(', ')})`); listeners[type].add(f); return () => listeners[type].delete(f); },
    update(dt) {
      if (disposed) return;
      time += dt; track(); if (act) act.line = shotLine();   // a linha do tiro é a de antes do coice (ou de a corda soltar)
      restore();   // a mira se corrige pela arma como ficou no quadro anterior
      if (bodyKey() !== body || (base && peekClip(character.clips, base.name) !== base.clip)) { body = bodyKey(); refresh(); }
      mixer.update(dt); mountMixer.update(dt);
      pose(dt); pullReins();
      if (act) {
        const u = act.clip.userData, shots = u.shots || (u.impact !== undefined && muzzle() && !/^(Attack2|Guard|Block)/.test(act.source) ? [u.impact] : []), current = act;
        marks(current, current.clip, shots.length ? shots : u.impact !== undefined ? [u.impact] : [], (t) => (shots.length ? emit('shot', { name: current.source, time: t, ...(current.line || shotLine()) }) : emit('impact', { name: current.source, time: t })));
        if (act === current && !current.loops && current.action.time >= current.clip.duration - 1e-6) stop();
      }
      if (mountAct) {
        const m = mountAct, clip = m.action.getClip();
        marks(m, clip, clip.userData?.impact !== undefined ? [clip.userData.impact] : [], (t) => emit('mountImpact', { name: m.name, time: t }));
        if (mountAct === m && m.action.time >= clip.duration - 1e-6) { leave(m.action, 0.2); mountAct = null; mountBase = startMount(clipFor(definition.states[state]), { fade: 0.2, rate: m.rate }); }
      }
    },
    dismount({ side = 1 } = {}) {
      if (disposed) return;
      disposed = true; restore();
      mixer.stopAllAction(); if (!options.mountMixer) mountMixer.stopAllAction();
      for (const n of added) character.removeClip(n);
      const g = character.group, parent = mount.group.parent || home.parent;
      mount.group.updateWorldMatrix(true, false); one.setFromMatrixScale(mount.group.matrixWorld);
      const p = mount.group.localToWorld(new THREE.Vector3(side * (width + 10) * S, 0, measure.point.z)), turnW = mount.group.getWorldQuaternion(new THREE.Quaternion());
      seat.remove(g); seat.removeFromParent(); if (saddle) { saddle.removeFromParent(); if (ownSaddle) saddle.geometry.dispose(); else saddle.position.sub(measure.point); } if (reins) reins.dispose();
      if (parent) { parent.add(g); parent.updateWorldMatrix(true, false); parent.worldToLocal(p); turnW.premultiply(parent.getWorldQuaternion(new THREE.Quaternion()).invert()); }
      g.position.copy(p); g.quaternion.copy(turnW);
    },
  };
  body = bodyKey(); refresh(); setState(options.state && states.includes(options.state) ? options.state : states[0]);
  ride.update(0);
  return ride;
}
