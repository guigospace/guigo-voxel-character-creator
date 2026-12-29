// animacoes_custom.mjs — testa a API de animações customizadas: registerClips com { name, when, priority },
// unregisterClips, listClipFactories, character.addClip/removeClip/hasClip, validateAnimation e loadClipsFromGLB.
//
//   node testes/animacoes_custom.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import * as P from '../src/index.js';
import '../src/animations/actions.js';

// o GLTFExporter usa FileReader (navegador): um substituto mínimo para o Node
globalThis.FileReader ??= class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
};

let n = 0;
const ok = (nome) => { n++; console.log('  ok  ' + nome); };
const avisos = [];
const aviso = console.warn;
const capturar = () => { avisos.length = 0; console.warn = (...a) => avisos.push(a.join(' ')); };
const soltar = () => { console.warn = aviso; };


// ---- fábricas do pacote ----
assert.deepEqual(P.listClipFactories(), [
  { name: 'base', priority: 0, conditional: false },
  { name: 'movement', priority: 0, conditional: false },
  { name: 'unarmed', priority: 10, conditional: true },
  { name: 'actions', priority: 10, conditional: false },
  { name: 'gestures', priority: 10, conditional: false },
  { name: 'jumpAir', priority: 10, conditional: false },
  { name: 'work', priority: 10, conditional: false },
  { name: 'weapons', priority: 100, conditional: false },
]);
ok('fábricas do pacote têm nome e prioridade (base e movement 0; ações, gestos, trabalho e mãos vazias 10; weapons 100)');

// ---- prioridade ----
{
  P.registerClips((ctx) => ({ Zzz: ctx.clip('Zzz', 1, [{ t: 0, p: {} }]) , Tag: tag('baixa') }), { name: 'baixa', priority: 5 });
  function tag(v) { const c = new THREE.AnimationClip('Tag', 1, []); c.userData = { v }; return c; }
  P.registerClips(() => ({ Tag: tag('alta') }), { name: 'alta', priority: 50 });
  P.registerClips(() => ({ Tag: tag('media') }), { name: 'media', priority: 20 });   // registrada depois, mas de prioridade menor
  assert.equal(P.createCharacter(P.DEFAULT_CONFIG).clips.Tag.userData.v, 'alta');
  ok('prioridade maior vence, independente da ordem de registro');
  assert.deepEqual(P.listClipFactories().map((f) => f.name).filter((nm) => ['baixa', 'media', 'alta'].includes(nm)), ['baixa', 'media', 'alta']);
  ok('listClipFactories ordena da menor para a maior prioridade');
  for (const nm of ['baixa', 'media', 'alta']) assert.ok(P.unregisterClips(nm));
  assert.equal(P.unregisterClips('alta'), false);
  assert.equal(P.createCharacter(P.DEFAULT_CONFIG).clips.Tag, undefined);
  ok('unregisterClips remove a fábrica (e devolve false se não existe)');
}
{
  capturar();
  P.registerClips(() => ({ Dup: dupClip('a') }), { name: 'empate-a', priority: 7 });
  P.registerClips(() => ({ Dup: dupClip('b') }), { name: 'empate-b', priority: 7 });
  function dupClip(v) { const c = new THREE.AnimationClip('Dup', 1, []); c.userData = { v }; return c; }
  const c = P.createCharacter(P.DEFAULT_CONFIG);
  soltar();
  assert.equal(c.clips.Dup.userData.v, 'b');
  assert.equal(avisos.filter((a) => a.includes('Dup') && a.includes('empate-a') && a.includes('empate-b')).length, 1);
  ok('empate de prioridade: vence o último e avisa no console');
  P.unregisterClips('empate-a'); P.unregisterClips('empate-b');
}
{
  P.registerClips(() => ({ Old: new THREE.AnimationClip('Old', 1, []) }), { name: 'mesmo' });
  P.registerClips(() => ({ New: new THREE.AnimationClip('New', 1, []) }), { name: 'mesmo' });
  const c = P.createCharacter(P.DEFAULT_CONFIG);
  assert.ok(c.clips.New && !c.clips.Old);
  assert.equal(P.listClipFactories().filter((f) => f.name === 'mesmo').length, 1);
  P.unregisterClips('mesmo');
  ok('registrar o mesmo nome substitui a fábrica anterior');
}
{
  // chamada antiga, sem opções: vale para todos e o último substitui
  const antes = P.listClipFactories().map((f) => f.name);
  capturar();
  P.registerClips(() => ({ Walk: new THREE.AnimationClip('Walk', 3, []) }));
  assert.equal(P.createCharacter(P.DEFAULT_CONFIG).clips.Walk.duration, 3);
  soltar();
  assert.ok(avisos.some((a) => a.includes('Walk') && a.includes('base')));   // empate com a base (prioridade 0)
  const nova = P.listClipFactories().map((f) => f.name).find((nm) => !antes.includes(nm));
  P.unregisterClips(nova);
  assert.equal(P.createCharacter(P.DEFAULT_CONFIG).clips.Walk.duration, 1);
  ok('registerClips(fabrica) sem opções continua funcionando (prioridade 0, substitui o clipe)');
}

// ---- condição ----
{
  P.registerClips((ctx) => ({ Flutter: ctx.clip('Flutter', 1, [{ t: 0, p: {} }, { t: 1, p: {} }]) }), { name: 'so-asas', when: (ctx) => ctx.has('AsaD') });
  assert.ok(P.createCharacter({ ...P.DEFAULT_CONFIG, accessories: ['fairyWings'] }).clips.Flutter);
  assert.equal(P.createCharacter(P.DEFAULT_CONFIG).clips.Flutter, undefined);
  assert.equal(P.listClipFactories().find((f) => f.name === 'so-asas').conditional, true);
  ok('when(ctx): clipe só para quem tem asas');
  P.unregisterClips('so-asas');
  // contexto: ossos e medidas
  let visto;
  P.registerClips((ctx) => { visto = ctx; return {}; }, { name: 'espiao' });
  P.createCharacter({ ...P.DEFAULT_CONFIG, accessories: ['batWings'] });
  P.unregisterClips('espiao');
  assert.ok(visto.bones.includes('AsaD') && visto.bones.includes('Quadril') && !visto.bones.includes('Rabo'));
  assert.equal(visto.baseY, visto.m.leg * 0.025);
  assert.equal(typeof visto.clip, 'function'); assert.equal(typeof visto.has, 'function');
  ok('contexto traz bones, baseY, m, has e clip');
  // when por arma
  P.registerClips((ctx) => ({ Salute: ctx.clip('Salute', 1, [{ t: 0, p: {} }, { t: 1, p: {} }]) }), { name: 'so-arma', when: (ctx) => !!ctx.cfg.rightWeapon });
  const armado = P.equipWeapons(P.createCharacter(P.DEFAULT_CONFIG), { ...P.DEFAULT_CONFIG, rightWeapon: 'sword1H' });
  assert.ok(armado.clips.Salute && !P.createCharacter(P.DEFAULT_CONFIG).clips.Salute);
  P.unregisterClips('so-arma');
  ok('when(ctx) vê a configuração (clipe só com arma, refeito em equipWeapons)');
}

// ---- addClip / removeClip / hasClip ----
{
  const c = P.createCharacter(P.DEFAULT_CONFIG);
  const clip = new THREE.AnimationClip('Dance', 2, [new THREE.QuaternionKeyframeTrack('Tronco.quaternion', [0, 2], [0, 0, 0, 1, 0, 0, 0, 1])]);
  assert.equal(c.hasClip('Dance'), false);
  assert.equal(c.addClip(clip), clip);
  assert.ok(c.hasClip('Dance') && c.clips.Dance === clip);
  assert.throws(() => c.addClip(new THREE.AnimationClip('', 1, [])));
  ok('addClip / hasClip atualizam character.clips');
  const armado = P.equipWeapons(c, { ...P.DEFAULT_CONFIG, rightWeapon: 'sword1H' });
  assert.equal(armado.clips.Dance, clip);
  ok('clipe acrescentado sobrevive a equipWeapons (que refaz os clipes)');
  assert.ok(c.removeClip('Dance'));
  assert.ok(!c.hasClip('Dance') && !('Dance' in c.clips));
  assert.equal(c.removeClip('Dance'), false);
  P.equipWeapons(c, { ...P.DEFAULT_CONFIG, rightWeapon: 'sword1H' });
  assert.ok(!c.hasClip('Dance'));
  ok('removeClip remove (e continua removido após equipWeapons)');
  const outro = P.createCharacter(P.DEFAULT_CONFIG);
  assert.ok(outro.removeClip('Walk') && !outro.clips.Walk && outro.clips.Run);
  ok('removeClip também remove clipe do pacote, só neste personagem');
  assert.ok(P.createCharacter(P.DEFAULT_CONFIG).clips.Walk);
}

// ---- validateAnimation ----
{
  const p = P.createCharacter(P.DEFAULT_CONFIG);
  const sink = new THREE.AnimationClip('Sink', 1, [new THREE.VectorKeyframeTrack('Quadril.position', [0, 0.5, 1], [0, p.measurements.leg * 0.025, 0, 0, 0.1, 0, 0, p.measurements.leg * 0.025, 0])]);
  const r = P.validateAnimation(p, sink, { step: 1 / 30 });
  assert.equal(r.ok, false);
  assert.ok(r.minGroundDistance < -0.05, 'minGroundDistance ' + r.minGroundDistance);
  const g = r.problems.filter((x) => x.kind === 'ground');
  assert.ok(g.length > 3 && g.every((x) => x.value < -0.025) && Math.abs(r.minGroundFrame - 15) <= 1);
  assert.ok(r.finalGroundDistance > -0.001);
  ok('validateAnimation acusa um clipe que atravessa o chão (e dá o quadro)');
  const antes = p.group.getObjectByName('Quadril').position.y;
  assert.equal(antes, p.measurements.leg * 0.025);
  ok('validateAnimation devolve o personagem à pose original');

  const walk = P.validateAnimation(p, p.clips.Walk);
  assert.equal(walk.problems.filter((x) => x.kind === 'ground').length, 0);
  assert.equal(P.validateAnimation(p, p.clips.Idle).problems.length, 0);
  assert.ok(walk.minGroundDistance > -0.025 && walk.minPartDistance && walk.minPartDistance.distance >= 0);
  assert.ok(walk.pairs['pernaD×pernaE'] && walk.frames === 61);
  ok('Walk: sem atravessar o chão e com pares de partes medidos (juntas encostadas não acusam)');

  // braço atravessando a cabeça
  const arm = new THREE.AnimationClip('ArmHead', 1, [new THREE.QuaternionKeyframeTrack('BracoD.quaternion', [0, 1], [0, 0, 0, 1, ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI * 0.95, 0, 0)).toArray()])]);
  const ar = P.validateAnimation(p, arm, { step: 1 / 20 });
  assert.ok(ar.problems.some((x) => x.kind === 'parts'), JSON.stringify(ar.minPartDistance));
  ok('validateAnimation acusa partes do corpo se tocando (' + ar.minPartDistance.pair + ' a ' + (ar.minPartDistance.distance * 1000).toFixed(0) + ' mm)');

  // com arma: medidas incluem a arma
  const armado = P.equipWeapons(P.createCharacter(P.DEFAULT_CONFIG), { ...P.DEFAULT_CONFIG, rightWeapon: 'sword1H' });
  const wr = P.validateAnimation(armado, armado.clips.Attack, { step: 1 / 30 });
  assert.ok(Object.keys(wr.pairs).some((k) => k.startsWith('arma×')));
  ok('com arma, a validação mede também arma × corpo (' + Object.keys(wr.pairs).filter((k) => k.startsWith('arma')).join(', ') + ')');
  assert.throws(() => P.validateAnimation(p, p.clips.Walk, { step: 0 }), RangeError);
}

// ---- GLB ----
{
  const asas = P.createCharacter({ ...P.DEFAULT_CONFIG, accessories: ['fairyWings'] });
  const exportar = (pers, nomes) => new GLTFExporter().parseAsync(pers.group, { binary: true, animations: nomes.map((nm) => pers.clips[nm]) });
  const buf = await exportar(asas, ['Walk', 'Jump']);
  assert.ok(buf instanceof ArrayBuffer && buf.byteLength > 1000);
  capturar();
  const comAsas = await P.loadClipsFromGLB(buf, { character: asas });
  assert.deepEqual(Object.keys(comAsas).sort(), ['Jump', 'Walk']);
  assert.equal(avisos.length, 0);
  assert.equal(comAsas.Walk.tracks.length, asas.clips.Walk.tracks.length);
  assert.ok(Math.abs(comAsas.Walk.duration - 1) < 1e-6);
  assert.equal(comAsas.Walk.userData.loop, true);
  ok('GLB exportado pelo pacote: lê Walk e Jump com todas as trilhas');
  // saia: as pernas de um GLB (ou de addClip) ficam limitadas ao que cabe nela; as do pacote já vêm limitadas
  {
    const saia = P.createCharacter({ ...P.DEFAULT_CONFIG, bottom: 'longSkirt' });
    const lim = saia.group.userData.skirt.limits;
    assert.ok(lim && lim.forward > 0 && lim.forward < 20, JSON.stringify(lim));
    const balanco = (c) => {
      let max = 0;
      for (const [n, side] of [['PernaD', -1], ['PernaE', 1]]) {
        const t = c.tracks.find((x) => x.name === n + '.quaternion');
        for (let i = 0; t && i < t.values.length; i += 4) {
          const a = P.legAngles(new THREE.Quaternion().fromArray(t.values, i), side);
          max = Math.max(max, a.swing / (a.swing >= 0 ? lim.forward : lim.back));
        }
      }
      return max;
    };
    assert.ok(balanco(saia.clips.Walk) <= 1 + 1e-3 && balanco(saia.clips.PickUp) <= 1 + 1e-3);
    assert.ok(balanco(saia.clips.Sit) > 2 && saia.clips.Sit.tracks.some((t) => t.name === 'Saia.scale'));   // sentada, a saia é que acompanha as coxas
    const largo = new THREE.AnimationClip('Passo', 1, [new THREE.QuaternionKeyframeTrack('PernaD.quaternion', [0, 1],
      [...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8, 0, 0)).toArray(), 0, 0, 0, 1])]);
    const semSaia = P.createCharacter(P.DEFAULT_CONFIG);
    const lidos = await P.loadClipsFromGLB(await exportar({ group: semSaia.group, clips: { Passo: largo } }, ['Passo']), { character: saia });
    assert.ok(balanco(lidos.Passo) <= 1 + 1e-3, String(balanco(lidos.Passo)));
    const meu = saia.addClip(largo);
    assert.ok(meu !== largo && balanco(meu) <= 1 + 1e-3 && balanco(largo) > 2);   // o original não muda
    assert.equal(avisos.length, 0);
    ok(`saia: pernas limitadas ao sino (vestido longo: ${lim.forward}° à frente) nos clipes do pacote, no GLB e em addClip`);
  }
  // para um personagem sem asas: trilhas AsaD/AsaE descartadas com aviso
  const semAsas = P.createCharacter(P.DEFAULT_CONFIG);
  capturar();
  const filtrados = await P.loadClipsFromGLB(new Uint8Array(buf), { character: semAsas });
  soltar();
  assert.ok(filtrados.Walk.tracks.every((t) => !/^Asa/.test(t.name)));
  assert.ok(filtrados.Walk.tracks.length > 5 && filtrados.Walk.tracks.every((t) => semAsas.group.getObjectByName(t.name.split('.')[0])));
  assert.ok(avisos.some((a) => a.includes('Walk') && a.includes('AsaD') && a.includes('AsaE')));
  ok('trilhas de ossos inexistentes são descartadas com aviso');
  // o clipe lido toca no personagem e pode ser validado/adicionado
  semAsas.addClip(filtrados.Walk);
  const v = P.validateAnimation(semAsas, filtrados.Walk, { step: 1 / 30 });
  assert.equal(v.problems.filter((x) => x.kind === 'ground').length, 0);
  ok('clipe do GLB entra com addClip e passa em validateAnimation');
  // osso desconhecido (clipe de outro rig) é descartado; sem nenhuma trilha, o clipe é ignorado
  const falso = new THREE.Group(); const osso = new THREE.Group(); osso.name = 'Tentaculo'; falso.add(osso);
  const clipeFalso = new THREE.AnimationClip('Wiggle', 1, [new THREE.QuaternionKeyframeTrack('Tentaculo.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1])]);
  const bufFalso = await new GLTFExporter().parseAsync(falso, { binary: true, animations: [clipeFalso] });
  capturar();
  const nenhum = await P.loadClipsFromGLB(bufFalso);
  soltar();
  assert.deepEqual(nenhum, {});
  assert.ok(avisos.some((a) => a.includes('Tentaculo')) && avisos.some((a) => a.includes('ignorado')));
  ok('rig estranho: trilhas descartadas, clipe vazio ignorado, ambos com aviso');
}

// ---- suavização por chave (ease) em clip() ----
{
  P.registerClips(({ clip }) => ({
    Lin: clip('Lin', 1, [{ t: 0, p: { Tronco: [0, 0, 0] } }, { t: 1, y: -0.1, p: { Tronco: [90, 0, 0] } }], false),
    Out: clip('Out', 1, [{ t: 0, p: { Tronco: [0, 0, 0] } }, { t: 1, ease: 'out', y: -0.1, p: { Tronco: [90, 0, 0] } }], false),
  }), { name: 'teste-ease' });
  const c = P.createCharacter(P.DEFAULT_CONFIG);
  const trilha = (nome, osso) => c.clips[nome].tracks.find((t) => t.name === osso);
  const ang = (nome, t) => 2 * Math.asin(trilha(nome, 'Tronco.quaternion').createInterpolant().evaluate(t)[0]) * 180 / Math.PI;
  assert.equal(trilha('Lin', 'Tronco.quaternion').times.length, 2);            // sem ease: as chaves como estão
  assert.ok(Math.abs(ang('Lin', 0.5) - 45) < 1e-3);
  assert.ok(trilha('Out', 'Tronco.quaternion').times.length > 2);              // com ease: chaves intermediárias
  assert.ok(Math.abs(ang('Out', 0.5) - 67.5) < 1e-3 && Math.abs(ang('Out', 1) - 90) < 1e-3);   // 'out' = 1 − (1 − u)²
  const y = (nome, t) => trilha(nome, 'Quadril.position').createInterpolant().evaluate(t)[1];
  assert.ok(Math.abs((y('Out', 0.5) - y('Out', 0)) / (y('Out', 1) - y('Out', 0)) - 0.75) < 1e-4);
  P.unregisterClips('teste-ease');
  ok('clip(): ease por chave suaviza o trecho (ângulos e quadril); sem ease, nada muda');
}

soltar();
console.log(`\n${n} verificações ok`);
