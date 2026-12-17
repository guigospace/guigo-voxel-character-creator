// Confere que um projeto em TypeScript enxerga os tipos do criador e do motor.
import * as THREE from 'three';
import { createCharacter, DEFAULT_CONFIG, RACES, normalize, randomNpc, portrait, equipWeapons, WEAPON_KEYS, type Character,
  registerPart, validatePart, listParts, type HeadDrawContext, type PartSlot } from 'guigo-voxel-character-creator';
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
// peça personalizada: acessório de cabeça (contexto tipado) e olho
const desenhar = ({ voxels, side = 1, color1, head }: HeadDrawContext) => { voxels.box(side * 5, head.HC + 8, 0, side * 5 + 1, head.HC + 12, 1, color1); };
registerPart('headAccessory', { id: 'antenas', name: 'Antenas', paired: true, draw: desenhar });
const erros: string[] = validatePart('eyes', { id: 'x', name: 'X', y: 8, rows: ['LLLL', 'MHMM'] });
const encaixe: PartSlot = 'eyes';
const olhos: string[] = listParts(encaixe).map((o) => o.id);
console.log(g, andar, altura, cfg, malha, retrato, erros, olhos);
