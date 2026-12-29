// montaria-propria.js — uma montaria feita pelo jogo, do zero: a criatura, a definição, a postura e uma animação.
//
//   import './montaria-propria.js';
//   const tartaruga = createCreature('turtle');
//   const ride = createRide(heroi, tartaruga);          // usa registerMount('turtle')
//   heroi.addClip('Salute', saluteClip(heroi)); ride.play('Salute');   // animação sua, na versão montada
import * as THREE from 'three';
import { registerCreatureType } from 'guigo-voxel-creature-creator';
import { registerMount, registerRidingStyle } from '../src/index.js';

const wave = (t, k = 0) => Math.sin((t + k) * Math.PI * 2);

// 1. a criatura: um tipo do guigo-voxel-creature-creator (casco, cabeça, cauda e quatro nadadeiras)
registerCreatureType('turtle', {
  id: 'turtle', name: 'Tartaruga marinha',
  fields: {
    shell: { type: 'color', label: 'Casco', group: 'body', default: '5B6B3A', palette: 'shell' },
    skin: { type: 'color', label: 'Pele', group: 'body', default: '7FA27A', palette: 'skin' },
  },
  groups: { body: 'Corpo' },
  palettes: { shell: ['5B6B3A', '7A5A3A', '3F5F6E'], skin: ['7FA27A', 'A8A070', '6F93A0'] },
  bones: [
    { name: 'Corpo', pivot: [0, 6, 0], draw: (v, { colors }) => {
      v.ellipsoid(0, 0, 0, 13, 9, 17, (x, y, z) => ((Math.abs(x) % 6 === 0 || Math.abs(z) % 7 === 0) ? '3E4A28' : colors.shell));
      for (const [k, e] of [...v.cells]) if (e.y < -1) v.cells.delete(k);   // só a metade de cima do casco
      v.ellipsoid(0, -1, 0, 12, 3, 16, 'D8CFA0');
    } },
    { name: 'Pescoco1', parent: 'Corpo', pivot: [0, 0, 15], draw: (v, { colors }) => v.box(-2, -2, -1, 2, 2, 6, colors.skin) },
    { name: 'Cabeca', parent: 'Pescoco1', pivot: [0, 0, 6], draw: (v, { colors }) => {
      v.box(-3, -2, -1, 3, 4, 7, colors.skin); v.box(-2, -2, 7, 2, 1, 8, 'D8CFA0');
      for (const x of [-4, 3]) v.box(x, 1, 3, x + 1, 3, 5, '1E1E22');
    } },
    { name: 'Cauda1', parent: 'Corpo', pivot: [0, -1, -15], draw: (v, { colors }) => v.box(-1, -1, -5, 1, 1, 1, colors.skin) },
    ...[['DF', -1, 9, 17], ['EF', 1, 9, 17], ['DT', -1, -10, 9], ['ET', 1, -10, 9]].map(([id, s, z, len]) => ({
      name: 'Nadadeira' + id, parent: 'Corpo', pivot: [s * 10, -1, z],
      draw: (v, { colors }) => { for (let i = 0; i < len; i++) { const w = 3 - Math.floor(i / len * 2), x = s > 0 ? i : -i - 1, back = Math.floor(i * 0.5); v.box(x, -1, -w - back, x + 1, 1, w - back, colors.skin); } },
    })),
  ],
  sockets: [{ name: 'boca', type: 'mouth', bone: 'Cabeca', position: [0, 0, 7] }],
  clips: [{ name: 'base', create: ({ clip }) => {
    const swim = (name, dur, stroke, pitch) => clip(name, dur, Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, f = stroke * wave(t), g = stroke * 0.5 * wave(t, 0.4);
      return { t: t * dur, y: 0.02 * wave(t, 0.25), p: { Corpo: [pitch * wave(t, 0.1), 0, 0], Pescoco1: [-4 * wave(t, 0.2), 0, 0], Cauda1: [0, 14 * wave(t), 0],
        NadadeiraDF: [0, 12 * wave(t, 0.25), -f], NadadeiraEF: [0, -12 * wave(t, 0.25), f], NadadeiraDT: [0, 0, -g], NadadeiraET: [0, 0, g] } };
    }));
    return {
      Idle: swim('Idle', 3.2, 10, 1.5), Swim: swim('Swim', 1.8, 34, 4), Dash: swim('Dash', 0.9, 46, 6),
      Attack: Object.assign(clip('Attack', 0.7, [{ t: 0, p: {} }, { t: 0.25, p: { Pescoco1: [-24, 0, 0], Cabeca: [-10, 0, 0] } }, { t: 0.38, z: 0.05, p: { Pescoco1: [16, 0, 0], Cabeca: [-6, 0, 0] } }, { t: 0.7, p: {} }], false), { userData: { loop: false, impact: 0.38 } }),
    };
  } }],
});

// 2. a postura: em pé no casco, joelhos dobrados e um pé à frente (como numa prancha)
registerRidingStyle('surfing', ({ m }) => ({
  lift: m.leg * 0.88,
  yaw: -35,
  legs: { D: { thigh: [-0.42, -1, 0.42], shin: [-0.12, -1, -0.5] }, E: { thigh: [0.42, -1, 0.42], shin: [0.12, -1, -0.5] } },
}));

// 3. a montaria: água, com a postura nova; os estados que faltam vêm do meio ('water')
registerMount('turtle', {
  name: 'Tartaruga marinha', medium: 'water', style: 'surfing', waterline: 8, saddle: false,
  seat: { bone: 'Corpo', z: 0, follow: 0.8 },
  states: { swim: { speed: 2 }, dash: { speed: 4.5, lean: 10 } },
  duck: { bones: 'Pescoco', angle: 12 },
});

// 4. uma animação do jogo: continência. Escrita uma vez, serve a pé (character.clips.Salute) e montado (ride.play('Salute'))
export function saluteClip(character) {
  const D = Math.PI / 180, q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D, y * D, z * D)).toArray();
  const times = [0, 0.3, 1.1, 1.5], rest = q(-6, 0, -4), fore = q(-10, 0, 0);
  const c = new THREE.AnimationClip('Salute', 1.5, [
    new THREE.QuaternionKeyframeTrack('BracoD.quaternion', times, [...rest, ...q(-95, 0, -50), ...q(-95, 0, -50), ...rest]),
    new THREE.QuaternionKeyframeTrack('AntebracoD.quaternion', times, [...fore, ...q(-120, 0, 0), ...q(-120, 0, 0), ...fore]),
    new THREE.QuaternionKeyframeTrack('Cabeca.quaternion', times, [...q(0, 0, 0), ...q(-6, 0, 0), ...q(-6, 0, 0), ...q(0, 0, 0)]),
  ]);
  c.userData.loop = false;
  return c;
}
