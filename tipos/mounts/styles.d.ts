/** Registra uma postura. @param {string} id @param {(ctx: RidingStyleContext) => RidingPosture} make */
export function registerRidingStyle(id: string, make: (ctx: RidingStyleContext) => RidingPosture): void;
/**
 * Postura de um personagem num dorso, com as rotações prontas.
 * @param {{ group: THREE.Object3D, measurements: any }} character
 * @param {number} width meia largura do dorso (voxels)
 * @param {string} [style] id registrado, ou 'auto': montado, de lado (saia estreita) ou sentado em cima (dorso largo)
 */
export function ridingPosture(character: {
    group: THREE.Object3D;
    measurements: any;
}, width: number, style?: string): {
    style: string;
    lift: number;
    hips: THREE.Quaternion;
    legs: {
        D: {
            thigh: THREE.Quaternion;
            bend: number;
        };
        E: {
            thigh: THREE.Quaternion;
            bend: number;
        };
    };
    lap: {
        rotation: THREE.Quaternion;
        scale: [number, number, number];
    };
};
export function listRidingStyles(): string[];
/**
 * O que a postura recebe.
 */
export type RidingStyleContext = {
    /**
     * medidas do personagem (voxels)
     */
    m: any;
    /**
     * meia largura do dorso, já com a sela
     */
    width: number;
    /**
     * comprimento da coxa
     */
    knee: number;
    /**
     * distância do pivô da perna ao meio do corpo
     */
    hipX: number;
    skirt: import("../skirt.js").SkirtInfo | null;
};
export type RidingPosture = {
    /**
     * altura do quadril acima do assento (voxels)
     */
    lift: number;
    /**
     * giro do quadril (graus; positivo = para a esquerda). O tronco continua virado para a frente
     */
    yaw?: number;
    /**
     * perna direita e esquerda
     */
    legs: {
        D: RidingLeg;
        E: RidingLeg;
    };
    /**
     * quanto a saia sobe com as coxas (graus; padrão 75)
     */
    lap?: number;
};
/**
 * direções da coxa e da canela, no sistema do quadril
 */
export type RidingLeg = {
    thigh: [number, number, number];
    shin: [number, number, number];
};
import * as THREE from 'three';
