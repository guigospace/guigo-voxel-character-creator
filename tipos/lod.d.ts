/**
 * Cria um personagem com níveis de detalhe. Aceita a mesma configuração de createCharacter.
 * @param {object} [input]
 * @param {LODOptions} [options]
 * @returns {CharacterWithLOD}
 */
export function createCharacterLOD(input?: object, options?: LODOptions): CharacterWithLOD;
export type LODOptions = {
    /**
     * distância (m) em que cada nível reduzido começa; o tamanho define quantos
     * níveis há além do completo (padrão [12, 35] → 3 níveis)
     */
    distances?: number[];
    /**
     * fator de Voxels.reduce de cada nível reduzido (padrão [2, 4])
     */
    factors?: number[];
    /**
     * margem relativa da troca (padrão 0,1: entra no nível 1 a 13,2 m e volta ao 0 a 10,8 m)
     */
    hysteresis?: number;
    /**
     * esconde o personagem além desta distância (padrão Infinity = nunca)
     */
    hideBeyond?: number;
    /**
     * se cada nível projeta sombra (padrão [true, true, false])
     */
    shadows?: boolean[];
    /**
     * padrão true (o cache compartilhado do módulo); false desliga
     */
    cache?: boolean | import("./characterCache.js").CharacterCache;
    bake?: number;
    /**
     * nível inicial (padrão 0)
     */
    level?: number;
};
export type CharacterLOD = {
    /**
     * nível atual (0 = completo; -1 = escondido por hideBeyond)
     */
    level: number;
    /**
     * quantos níveis existem (completo incluído)
     */
    count: number;
    distances: number[];
    /**
     * triângulos de cada nível (armas incluídas)
     */
    triangles: number[];
    /**
     * malhas desenhadas em cada nível (sem sombra)
     */
    drawCalls: number[];
    /**
     * escolhe o nível pela distância da câmera
     * (ou de um ponto) até o personagem, com histerese; devolve o nível
     */
    update: (target: THREE.Object3D | THREE.Vector3) => number;
    /**
     * força um nível (-1 esconde); update() volta a decidir depois
     */
    setLevel: (level: number) => void;
    /**
     * nível que update() escolheria para esta distância (sem trocar)
     */
    levelFor: (distance: number) => number;
};
export type CharacterWithLOD = import("./character.js").Character & {
    lod: CharacterLOD;
};
import * as THREE from 'three';
