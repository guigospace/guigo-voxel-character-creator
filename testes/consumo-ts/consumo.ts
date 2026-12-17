// Confere que um projeto em TypeScript enxerga os tipos do criador e do motor.
import * as THREE from 'three';
import { createCharacter, DEFAULT_CONFIG, RACES, normalize, randomNpc, portrait, equipWeapons, WEAPON_KEYS, type Character } from 'guigo-voxel-character-creator';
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
console.log(g, andar, altura, cfg, malha, retrato);
