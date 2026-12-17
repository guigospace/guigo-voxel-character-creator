// Confere que um projeto em TypeScript enxerga os tipos do criador e do motor.
import * as THREE from 'three';
import { criarPersonagem, PADRAO, RACAS, normalizar, type Personagem } from 'guigo-voxel-character-creator';
import { Voxels, PIXEL, defineObject } from 'guigo-voxel-engine';

const p: Personagem = criarPersonagem({ ...PADRAO, ...RACAS.elfo.config });
const g: THREE.Group = p.grupo;
const andar: THREE.AnimationClip = p.clipes.Walk;
p.mudarExpressao('feliz');
const altura: number = p.alturaMetros;
const cfg = normalizar({ roupa: 'mago' });
const v = new Voxels().box(0, 0, 0, 2, 2, 2, 'A0703A');
const tam: number = PIXEL;
const caixa = defineObject(() => ({ voxels: v, size: tam }));
const malha: THREE.Mesh = caixa.create({});
console.log(g, andar, altura, cfg, malha);
