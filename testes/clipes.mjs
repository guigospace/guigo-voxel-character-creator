// clipes.mjs — clipes criados só no primeiro uso, divididos entre corpos, e a troca de arma que não os recria.
//
//   node testes/clipes.mjs
//
// As contas são de clipes criados (cache.stats().clips.created), não de tempo.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { peekClip, animationClipKey } from 'guigo-voxel-rig';
import * as P from '../src/index.js';

const C = { ...P.DEFAULT_CONFIG, rightWeapon: null, leftWeapon: null };
const novo = (cfg, cache) => P.createCharacter({ ...C, ...cfg }, { cache });
const criados = (c) => c.stats().clips.created;
const feitos = (clips) => Object.keys(clips).filter((n) => peekClip(clips, n));
const chaves = (clips, ordem = Object.keys(clips)) => { const o = {}; for (const n of ordem) o[n] = animationClipKey(clips[n]); return Object.fromEntries(Object.keys(clips).map((n) => [n, o[n]])); };
let n = 0; const ok = (nome) => { n++; console.log('  ok  ' + nome); };

{
  const p = novo({});
  assert.ok('Walk' in p.clips && p.hasClip('Roll') && Object.keys(p.clips).length >= 10);
  assert.deepEqual(feitos(p.clips), []);
  const w = p.clips.Walk;
  assert.ok(w instanceof THREE.AnimationClip && p.clips.Walk === w);
  assert.deepEqual(feitos(p.clips), ['Walk']);
  p.prepareClips(['Run']); assert.deepEqual(feitos(p.clips), ['Walk', 'Run']);
  assert.ok(Object.values(p.clips).every((c) => c instanceof THREE.AnimationClip));
  p.prepareClips(); assert.equal(feitos(p.clips).length, Object.keys(p.clips).length);
  ok('nada é criado até o primeiro acesso; Object.values continua dando todos');
}
for (const armas of [{}, { rightWeapon: 'sword1H', leftWeapon: 'shield' }, { rightWeapon: 'axe2H' }, { leftWeapon: 'bow' }, { rightWeapon: 'crossbow' }, { rightWeapon: 'pistol' }, { rightWeapon: 'minigun' }]) for (const extra of [{}, { bottom: 'longSkirt', height: 'short', accessories: ['fairyWings'] }]) {
  const cfg = { ...armas, ...extra }, certo = chaves(novo(cfg).clips);
  // ordem inversa, com o personagem numa cena, girado, no meio de uma animação e com um objeto do jogo num osso
  const p = novo(cfg), pai = new THREE.Group(); pai.position.set(3, 2, 1); pai.rotation.y = 1; pai.add(p.group);
  p.group.rotation.set(0.2, 2.5, 0.1); p.group.position.x = 7;
  const mixer = new THREE.AnimationMixer(p.group);
  const gira = new THREE.AnimationClip('g', 1, [new THREE.QuaternionKeyframeTrack('Tronco.quaternion', [0, 1], [0, 0, 0, 1, 0, 1, 0, 0]), new THREE.VectorKeyframeTrack('Quadril.position', [0, 1], [0, 0, 0, 4, 4, 4])]);
  mixer.clipAction(gira).play(); mixer.update(0.4);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(2)); p.group.getObjectByName('PernaD').add(bola);
  const costas = new THREE.Group(); costas.name = 'ArmaCostas'; costas.add(new THREE.Mesh(new THREE.BoxGeometry(1, 9, 1))); p.group.getObjectByName('Tronco').add(costas);   // arma presa nas costas depois da criação
  const antes = [p.group.rotation.toArray(), p.group.getObjectByName('Tronco').quaternion.toArray(), bola.parent.name];
  assert.deepEqual(chaves(p.clips, Object.keys(p.clips).reverse()), certo);
  assert.deepEqual([p.group.rotation.toArray(), p.group.getObjectByName('Tronco').quaternion.toArray(), bola.parent.name], antes);
  assert.equal(p.group.parent, pai);
}
ok('criar tarde, em qualquer ordem e pose, dá os mesmos clipes e não mexe no personagem');
{
  const cache = P.characterCache(), a = novo({ hair: 'short' }, cache), b = novo({ hair: 'long' }, cache);
  for (const p of [a, b]) p.updateConfig({ rightWeapon: 'sword1H' });
  assert.equal(criados(cache), 0, 'trocar de arma sem mixer não cria clipe');
  a.prepareClips(['Idle', 'Walk', 'Run', 'Attack']); assert.equal(criados(cache), 4);
  b.prepareClips(['Idle', 'Walk', 'Run', 'Attack']); assert.equal(criados(cache), 4, 'só o cabelo muda: nada é recriado');
  assert.equal(a.clips.Attack, b.clips.Attack);
  a.clips.Roll; b.clips.Roll; assert.equal(criados(cache), 6, 'Roll mede o contorno: um por corpo');
  const g = novo({ height: 'tall', rightWeapon: 'sword1H' }, cache); assert.notEqual(g.clips.Attack, a.clips.Attack);
  for (const p of [a, b, g]) p.dispose();
  const s = cache.stats().clips; assert.deepEqual([s.sets, s.unique, s.references], [0, 0, 0]);
  ok('cache: cabelo diferente divide Attack; tudo é liberado no fim');
}
{
  const cache = P.characterCache(), p = novo({}, cache), mixer = new THREE.AnimationMixer(p.group);
  const idle = mixer.clipAction(p.clips.Idle).play(), ataque = mixer.clipAction(p.clips.Attack); ataque.play(); mixer.update(0.1); ataque.stop();
  const c0 = criados(cache), r = p.updateConfig({ rightWeapon: 'spear' }, { mixer });
  assert.equal(criados(cache) - c0, 1, 'com mixer, só o clipe que está tocando (Idle) é criado');
  assert.equal(r.actions.get(idle).getClip(), p.clips.Idle);
  assert.equal(criados(cache) - c0, 1);
  assert.equal(r.actions.get(ataque).getClip(), p.clips.Attack); assert.equal(criados(cache) - c0, 2);
  assert.ok(r.clipsChanged && r.changedClips.includes('Idle') && r.changedClips.includes('Attack'));
  // o registro velho guarda o que já tinha e não cria mais nada
  assert.equal(r.previousClips.Idle, idle.getClip()); assert.equal(r.previousClips.Run, undefined);
  const c1 = criados(cache);
  p.updateConfig({ rightWeapon: null }, { mixer }); p.updateConfig({ rightWeapon: 'spear' }, { mixer });
  assert.ok(criados(cache) - c1 <= 2, 'ida e volta só refaz o Idle');
  ok('troca de arma: cria só o que está tocando; ações paradas e changedClips, ao consultar');
}
{
  // quem abriu o conjunto troca de arma ou sai antes de criar o clipe: o outro cria com o próprio corpo
  const certo = chaves(novo({ rightWeapon: 'axe2H' }).clips), cache = P.characterCache();
  const a = novo({ rightWeapon: 'axe2H' }, cache), b = novo({ rightWeapon: 'axe2H' }, cache), c = novo({ rightWeapon: 'axe2H' }, cache);
  a.updateConfig({ rightWeapon: null, height: 'short' });
  assert.deepEqual(chaves({ Death: b.clips.Death }), { Death: certo.Death });
  b.dispose(); assert.deepEqual(chaves(c.clips), certo);
  const d = novo({ rightWeapon: 'axe2H' }, cache); c.dispose(); d.dispose();
  assert.deepEqual(chaves({ Hit: d.clips.Hit }), { Hit: certo.Hit }, 'depois do dispose ainda dá para ler');
  a.dispose(); assert.equal(cache.stats().clips.unique, 0);
  ok('cache: quem pede cria com o próprio esqueleto');
}
{
  const p = novo({}), walk = p.clips.Walk, roll = p.clips.Roll;
  const r = p.updateConfig({ hair: 'long' });
  assert.equal(p.clips.Walk, walk, 'sem cache: clipe igual, mesmo objeto');
  assert.ok(!r.changedClips.includes('Walk') && (p.clips.Roll === roll) === !r.changedClips.includes('Roll'));
  ok('sem cache: o clipe que não mudou continua o mesmo objeto');
}
{
  const p = novo({}); let vezes = 0;
  const guarda = (q) => { vezes++; const c = q.clips.Idle.clone(); c.userData = { loop: false }; return c; };
  p.addClip('Guarda', guarda); assert.ok(p.hasClip('Guarda') && vezes === 0);
  const braco = (c) => Array.from(c.tracks.find((t) => t.name === 'BracoD.quaternion').values.slice(0, 4));
  const g = p.clips.Guarda; assert.equal(vezes, 1); assert.equal(g.name, 'Guarda'); assert.equal(p.clips.Guarda, g);
  p.updateConfig({ hairColor: '112233' }); assert.equal(p.clips.Guarda, g);
  const r = p.updateConfig({ rightWeapon: 'spear' }); assert.equal(vezes, 1, 'trocar não a refaz até alguém usar');
  assert.equal(r.previousClips.Guarda, g);
  assert.deepEqual(braco(p.clips.Guarda), braco(p.clips.Idle)); assert.notDeepEqual(braco(p.clips.Guarda), braco(g)); assert.equal(vezes, 2);
  p.addClip('Walk', (q) => { const c = q.clips.Walk.clone(); c.duration = 5; return c; }); assert.equal(p.clips.Walk.duration, 5);
  p.removeClip('Guarda'); p.updateConfig({ rightWeapon: null }); assert.ok(!p.hasClip('Guarda') && p.clips.Walk.duration === 5);
  assert.throws(() => p.addClip('X'), TypeError);
  ok('addClip com função: refeita a cada troca de arma, só quando usada');
}
{
  const cache = P.characterCache(), usados = ['Idle', 'Walk', 'Run', 'Attack', 'Block'], pre = P.createClipPreloader(C, { cache, clips: usados });
  pre.prepare(); pre.prepare({ rightWeapon: 'spear' }); pre.prepare({ rightWeapon: 'sword1H', leftWeapon: 'shield' });
  assert.ok(pre.has({ rightWeapon: 'spear' }) && !pre.has({ rightWeapon: 'dagger' }));
  const c0 = criados(cache), p = novo({}, cache), mixer = new THREE.AnimationMixer(p.group); mixer.clipAction(p.clips.Idle).play();
  for (const v of [{ rightWeapon: 'spear' }, { rightWeapon: 'sword1H', leftWeapon: 'shield' }, { rightWeapon: null, leftWeapon: null }]) { p.updateConfig(v, { mixer }); p.prepareClips(usados.filter((x) => p.hasClip(x))); }
  assert.equal(criados(cache), c0, 'armas preparadas: a troca não cria nenhum clipe');
  const l = P.createCharacterLOD({ ...C, rightWeapon: 'spear' }, { cache }); l.prepareClips(['Attack']); assert.equal(criados(cache), c0, 'vale também para o personagem com LOD');
  p.dispose(); l.dispose(); pre.release(); assert.deepEqual([cache.stats().clips.sets, cache.stats().geometries.references], [0, 0]);
  ok('createClipPreloader: armas prontas antes de equipar, soltas com release');
}
{
  const cache = P.characterCache(), a = novo({}, cache); a.clips.Idle;
  P.registerClips(({ clip }) => ({ Extra: () => clip('Extra', 1, [{ t: 0, p: {} }, { t: 1, p: {} }]) }), { name: 'extra', priority: 1 });
  const b = novo({}, cache); assert.equal(b.clips.Extra.duration, 1); assert.ok(!a.hasClip('Extra'));
  P.unregisterClips('extra'); assert.ok(!novo({}, cache).hasClip('Extra'));
  ok('registerClips depois de um conjunto pronto no cache vale para os próximos personagens');
}
console.log(`\n${n} testes ok`);
