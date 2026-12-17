// Confere que um projeto em TypeScript enxerga os tipos do criador e do motor.
import * as THREE from 'three';
import { createCharacter, DEFAULT_CONFIG, RACES, normalize, type Character } from 'guigo-voxel-character-creator';
import { Voxels, PIXEL, defineObject } from 'guigo-voxel-engine';

const p: Character = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elfo.config });
const g: THREE.Group = p.group;
const andar: THREE.AnimationClip = p.clips.Walk;
p.setExpression('feliz');
const altura: number = p.heightMeters;
const cfg = normalize({ roupa: 'mago' });
const v = new Voxels().box(0, 0, 0, 2, 2, 2, 'A0703A');
const tam: number = PIXEL;
const caixa = defineObject(() => ({ voxels: v, size: tam }));
const malha: THREE.Mesh = caixa.create({});
console.log(g, andar, altura, cfg, malha);
