// exportar_glb.mjs — exporta personagens em GLB (como o botão "Exportar GLB" do criador) e os confere no Blender.
//
//   npm run testar:glb
//   node ferramentas/exportar_glb.mjs [--saida <pasta>] [--so elfaSaia,arqueiro] [--sem-blender]
//
// Grava <nome>.glb e <nome>.json (o que o Blender tem de encontrar: ossos, malhas, clipes, cores e a posição dos ossos
// num instante de cada clipe) e roda validar_glb.py no Blender sem janela. Sem --saida, usa uma pasta temporária e a
// apaga no fim. Um nó escondido não vai para o GLB (glTF não tem visibilidade): a flecha do arco fica de fora, com um
// aviso no relatório.
// O Blender é o de BLENDER (variável de ambiente) ou o do caminho padrão do Windows.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createCharacter, DEFAULT_CONFIG, RACES } from '../src/index.js';

// o GLTFExporter usa FileReader (navegador): um substituto mínimo para o Node
globalThis.FileReader ??= /** @type {any} */ (class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
});

const { values: arg } = parseArgs({ options: { saida: { type: 'string' }, so: { type: 'string' }, 'sem-blender': { type: 'boolean', default: false } } });
const BLENDER = process.env.BLENDER || 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';

const CASOS = {
  elfaSaia: { ...RACES.elf.config, bottom: 'longSkirt', glasses: 'round', earrings: 'hoop', rightWeapon: 'staff' },
  cavaleiro: { ...RACES.human.config, top: 'armor', bottom: 'armor', headwear: 'vikingHelmet', accessories: ['cape', 'beard'], rightWeapon: 'sword1H', leftWeapon: 'shield' },
  fada: { ...RACES.fairy.config, bottom: 'ruffledSkirt', accessories: ['fairyWings'], rightWeapon: 'wand' },
  demonio: { ...RACES.demon.config, accessories: ['ramHorns', 'batWings', 'demonTail'], rightWeapon: 'sword2H' },
  arqueiro: { ...RACES.feline.config, accessories: ['catTail', 'quiver', 'cape'], glasses: 'monocle', rightWeapon: 'bow' },
  anao: { ...RACES.dwarf.config, rightWeapon: 'axe2H' },
};
const nomes = arg.so ? arg.so.split(',') : Object.keys(CASOS);
for (const n of nomes) if (!CASOS[n]) { console.error(`caso desconhecido: ${n} (há: ${Object.keys(CASOS).join(', ')})`); process.exit(2); }

const pasta = arg.saida ? path.resolve(arg.saida) : fs.mkdtempSync(path.join(os.tmpdir(), 'validar-glb-'));
fs.mkdirSync(pasta, { recursive: true });
const round = (v) => Math.round(v * 1e5) / 1e5;
let status = 0;
try {
  for (const nome of nomes) {
    const p = createCharacter({ ...DEFAULT_CONFIG, ...CASOS[nome] }, { bake: 0.04 }), raiz = p.group;
    // (como no criador) peças só de voxels luminosos (asas de fada) têm um grupo vazio, que o GLTFExporter escreveria como triângulos soltos
    p.group.traverse((o) => { if (o.isMesh) o.geometry.groups = o.geometry.groups.filter((g) => g.count > 0); });
    // o aviso do exportador sobre trilhas .visible é esperado; qualquer outro aparece
    const aviso = console.warn; console.warn = (...a) => { if (!/Could not export animation track.*\.visible/.test(a.join(' '))) aviso(...a); };
    const glb = await new GLTFExporter().parseAsync(raiz, { binary: true, animations: Object.values(p.clips) });
    fs.writeFileSync(path.join(pasta, nome + '.glb'), Buffer.from(/** @type {ArrayBuffer} */ (glb)));
    console.warn = aviso;
    const e = esperado(p);
    fs.writeFileSync(path.join(pasta, nome + '.json'), JSON.stringify(e));
    if (e.escondidos.length) console.log(`nota: ${nome}.glb sai sem ${e.escondidos.join(', ')} (escondido ao exportar; só aparece em alguns clipes)`);
    p.dispose();
  }
  console.log(`${nomes.length} GLB exportado(s) em ${pasta}`);
  if (!arg['sem-blender']) {
    if (!fs.existsSync(BLENDER)) { console.error(`Blender não encontrado em ${BLENDER} (defina a variável BLENDER)`); status = 2; }
    else {
      const script = path.join(import.meta.dirname, 'validar_glb.py');
      const r = spawnSync(BLENDER, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', ...nomes.map((n) => path.join(pasta, n + '.glb'))], { encoding: 'utf8' });
      // só as linhas do script; se ele não chegou ao fim, a saída toda
      const linhas = (r.stdout || '').split(/\r?\n/).filter((l) => l.startsWith('[glb] ')).map((l) => l.slice(6));
      const fim = linhas.some((l) => l.startsWith('resultado:'));
      console.log(fim ? linhas.join('\n') : (r.stdout || '') + (r.stderr || ''));
      status = r.status === 0 && fim ? 0 : 1;
    }
  }
} finally { if (!arg.saida) fs.rmSync(pasta, { recursive: true, force: true }); }
process.exit(status);

/** O que o Blender deve encontrar no arquivo. */
function esperado(p) {
  const ossos = [], malhas = [], clipes = {}, escondidos = [], posicoes = (lista) => Object.fromEntries(lista.map((o) => [o.name, o.getWorldPosition(new THREE.Vector3()).toArray().map(round)]));
  p.group.updateMatrixWorld(true);
  const nos = [];
  const visitar = (o) => {
    if (!o.visible) { escondidos.push(o.name); return; }
    registrar(o); o.children.forEach(visitar);
  };
  const registrar = (o) => {
    if (!(/** @type {any} */ (o).isMesh)) { nos.push(o); ossos.push({ nome: o.name, pai: o === p.group ? null : o.parent.name, posicao: o.position.toArray(), rotacao: o.quaternion.toArray() }); return; }
    const m = /** @type {THREE.Mesh} */ (o), cor = m.geometry.getAttribute('color'), soma = [0, 0, 0];
    // média das cores pelos triângulos: não depende de como o importador junta vértices
    const idx = m.geometry.index;
    for (let i = 0; i < idx.count; i++) for (let k = 0; k < 3; k++) soma[k] += Math.min(1, cor.array[idx.getX(i) * 3 + k]);   // o brilho pode passar de 1; no Blender satura em 1
    malhas.push({ nome: m.name, pai: m.parent.name, triangulos: idx.count / 3, cor: soma.map((v) => round(v / idx.count)) });
  };
  visitar(p.group);
  for (const [nome, clipe] of Object.entries(p.clips)) {
    const t = Math.round(clipe.duration * 0.4 * 60) / 60, mixer = new THREE.AnimationMixer(p.group);
    mixer.clipAction(clipe).play(); mixer.setTime(t); p.group.updateMatrixWorld(true);
    clipes[nome] = { duracao: clipe.duration, trilhas: clipe.tracks.length, t, ossos: posicoes(nos) };
    mixer.stopAllAction();
  }
  return { ossos, malhas, clipes, escondidos };
}
