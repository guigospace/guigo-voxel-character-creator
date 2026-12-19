// Confere que um projeto em TypeScript enxerga os tipos do criador, do rig e do motor.
import * as THREE from 'three';
import { characterCache, createCharacterLOD, crowd, type CharacterCache, type CharacterWithLOD } from 'guigo-voxel-character-creator';
import { createCharacter, DEFAULT_CONFIG, RACES, normalize, randomNpc, portrait, equipWeapons, WEAPON_KEYS, registerClips, unregisterClips, listClipFactories, validateAnimation, loadClipsFromGLB, type Character, type ClipContext, type ClipFactoryInfo, type ValidationResult } from 'guigo-voxel-character-creator';
import { registerPart, validatePart, listParts, type HeadDrawContext, type PartSlot } from 'guigo-voxel-character-creator';
import { PART_GROUPS, swapClipActions, type PartSwapResult } from 'guigo-voxel-character-creator';
import { HUMANOID_SOCKETS, HAND_SOCKETS, type SocketDefinition } from 'guigo-voxel-character-creator';
import { mountWeapons, setArchetypePose, collisionRules, boneGroup, validateAnimation as validarNoRig, characterCache as cacheDoRig, type CollisionRules, type ValidationResult as ResultadoRig } from 'guigo-voxel-rig';
import { Voxels, PIXEL, defineObject } from 'guigo-voxel-engine';

const p: Character = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elf.config, hair: 'ponytail', rightWeapon: 'sword1H' });
const g: THREE.Group = p.group;
const andar: THREE.AnimationClip = p.clips.Walk;
p.setExpression('happy');
const altura: number = p.heightMeters;
const cfg = normalize({ cabelo: 'rabo', roupa: 'mago' });   // formato antigo continua aceito
const npc = randomNpc('dwarf', 42, { role: 'guard' });
const armado: Character = equipWeapons(createCharacter(npc), { ...npc, [WEAPON_KEYS.D.weapon]: 'axe2H' });
const retrato = (r: THREE.WebGLRenderer) => portrait(armado, { renderer: r, size: 64, framing: 'bust', expression: 'angry' });
const v = new Voxels().box(0, 0, 0, 2, 2, 2, 'A0703A');
const tam: number = PIXEL;
const caixa = defineObject(() => ({ voxels: v, size: tam }));
const malha: THREE.Mesh = caixa.create({});
const cache: CharacterCache = characterCache();
const multidao: CharacterWithLOD[] = crowd(10, 1).map((c) => createCharacterLOD(c, { cache, distances: [10, 30], hysteresis: 0.15 }));
const nivel: number = multidao[0].lod.update(new THREE.Vector3(0, 2, 20));
const comCache: Character = createCharacter(npc, { cache });
const entradas: number = cache.stats().geometries.entries;
comCache.dispose(); for (const p of multidao) p.dispose();
// animações customizadas: registro com opções, validação e leitura de GLB
registerClips((ctx: ClipContext) => ({ Dance: ctx.clip('Dance', 1, [{ t: 0, p: {} }, { t: 1, p: { Tronco: [5, 0, 0] } }]) }), { name: 'jogo/danca', priority: 1000, when: (ctx) => ctx.has('AsaD') });
const fabricas: ClipFactoryInfo[] = listClipFactories();
unregisterClips('jogo/danca');
p.addClip(new THREE.AnimationClip('Nada', 1, []));
const tem: boolean = p.hasClip('Nada') && p.removeClip('Nada');
const relatorio: ValidationResult = validateAnimation(p, andar, { step: 1 / 30 });
const doGlb: Promise<Record<string, THREE.AnimationClip>> = loadClipsFromGLB(new ArrayBuffer(0), { character: p });
console.log(fabricas, tem, relatorio.minGroundDistance, relatorio.problems[0]?.kind, doGlb);
// peça personalizada: acessório de cabeça (contexto tipado) e olho
const desenhar = ({ voxels, side = 1, color1, head }: HeadDrawContext) => { voxels.box(side * 5, head.HC + 8, 0, side * 5 + 1, head.HC + 12, 1, color1); };
registerPart('headAccessory', { id: 'antenas', name: 'Antenas', paired: true, draw: desenhar });
const erros: string[] = validatePart('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLL', 'MHMM'] });
const encaixe: PartSlot = 'eyes';
const olhos: string[] = listParts(encaixe).map((o) => o.id);
console.log(g, andar, altura, cfg, malha, retrato, nivel, entradas, erros, olhos);
// troca de peças num personagem já criado
const mixerTroca = new THREE.AnimationMixer(p.group);
const troca: PartSwapResult = p.setPart('head', { headwear: 'wizardHat' }, { mixer: mixerTroca });
const troca2: PartSwapResult = p.updateConfig({ top: 'robe', height: 'tall' });
const acoes = swapClipActions(mixerTroca, troca2.previousClips, p.clips);
console.log(troca.clipsChanged, troca.changedClips, troca2.parts, acoes.size, PART_GROUPS.head);
// encaixes nomeados (rig): uma espada nas costas do humanoide, com a pose 'back' acrescentada ao arquétipo
const encaixes: readonly SocketDefinition[] = p.sockets;
setArchetypePose('sword1H', 'back', { mount: { x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] } });
const nasCostas: Record<string, THREE.Mesh | null> = mountWeapons(p.group, encaixes, { costas: { id: 'sword1H' } });
const regras: CollisionRules = collisionRules();
regras.registerGroup('costas', boneGroup('ArmaCostas'));
regras.registerGroup('cabeca', boneGroup('Cabeca'));
regras.registerPair('costas', 'cabeca');
const peloRig: ResultadoRig = validarNoRig(p, andar, { rules: regras });
const mesmoCache: boolean = cacheDoRig === characterCache;
console.log(nasCostas.costas, peloRig.ok, mesmoCache, HUMANOID_SOCKETS.length, HAND_SOCKETS.D);
