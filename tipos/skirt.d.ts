/**
 * Forma da saia em voxels, no espaço do Quadril: uma fileira por altura, da barra (y = 1 - len) à cintura
 * (y = 0), com o retângulo de fora [x0, x1) × [z0, z1) de cada fileira. Mesmas contas da saia antiga.
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 */
export function skirtShape(ctx: ReturnType<typeof import("./parts.js").context>): {
    len: number;
    length: any;
    full: boolean;
    rows: {
        y: number;
        ab: number;
        x0: number;
        x1: number;
        z0: number;
        z1: any;
    }[];
    top: {
        y: number;
        ab: number;
        x0: number;
        x1: number;
        z0: number;
        z1: any;
    };
};
/**
 * Dono de cada célula da casca: 'F', 'T', 'D', 'E' (ou null = fora da saia). Coordenadas do Quadril.
 * Devolve também a lista de células por painel.
 */
export function skirtCells(ctx: any, shape: any): {
    cells: {
        F: any[];
        T: any[];
        D: any[];
        E: any[];
    };
    owner: Map<any, any>;
};
/**
 * Monta os painéis da saia: descrições de parte (como as de parts.js) para os ossos SaiaF/T/D/E, presos ao
 * Quadril, e as informações que vão em `root.userData.skirt` (comprimento e forma, para os clipes e a validação).
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 * @param {(ctx: any, voxels: Voxels, region: string, side?: number, extra?: object) => void} [draws] desenho extra das roupas
 * @returns {{ parts: { name: string, pos: number[], meshes: THREE.Mesh[] }[], info: SkirtInfo } | null}
 */
export function skirtParts(ctx: ReturnType<typeof import("./parts.js").context>, draws?: (ctx: any, voxels: Voxels, region: string, side?: number, extra?: object) => void): {
    parts: {
        name: string;
        pos: number[];
        meshes: THREE.Mesh[];
    }[];
    info: SkirtInfo;
} | null;
/**
 * Rotação pedida (graus, Euler XYZ local) de cada painel para as pernas nesta pose, antes do encosto no chão.
 * F vai para a frente com a perna mais à frente; T para trás com a perna mais atrás; os lados abrem (Z) com
 * a perna do lado e vão para a frente (X) quando as DUAS pernas vão (sentar, rolar, agachar): o vestido
 * desce sobre as coxas e os lados fecham a caixa até o chão.
 * @param {THREE.Quaternion} qD rotação da PernaD
 * @param {THREE.Quaternion} qE rotação da PernaE
 * @param {THREE.Quaternion} [qHips] rotação do Quadril (rolando, as costas podem fechar para desviar do chão)
 * @returns {{ F: number[], T: number[], D: number[], E: number[], close: Record<string, number> }}
 */
export function skirtRotations(qD: THREE.Quaternion, qE: THREE.Quaternion, qHips?: THREE.Quaternion): {
    F: number[];
    T: number[];
    D: number[];
    E: number[];
    close: Record<string, number>;
};
/** Compatível com o medidor das ações: abertura da frente (graus ≥ 0). */
export function skirtOpenings(qD: any, qE: any): {
    F: number;
    T: number;
    D: number;
    E: number;
};
/**
 * Quaternion do painel: a rotação `rot` (graus) mais `extra` graus na direção em que o painel abre
 * (F para a frente, T para trás, D/E para fora).
 */
export function panelQuaternion(k: any, rot: any, extra?: number, target?: THREE.Quaternion): THREE.Quaternion;
/** Informações da saia de um personagem (ou null). */
export function skirtInfo(target: any): any;
/**
 * Acrescenta a um clipe as trilhas dos painéis da saia (SaiaF.quaternion, SaiaT…, SaiaD…, SaiaE…),
 * derivadas das trilhas PernaD/PernaE (e do Quadril, para o chão) quadro a quadro. Não faz nada se o
 * personagem não tem painéis. Um painel que o clipe já anima (as ações animam as costas, como a capa) guarda o
 * movimento do clipe, que só ganha o encosto no chão, amostrado como os outros. Muda o clipe e o devolve.
 *
 * O chão é y = 0 no espaço do personagem (o grupo raiz): cada painel abre o mínimo para não atravessá-lo.
 *
 * @param {THREE.AnimationClip} clip
 * @param {{ group: THREE.Object3D } | THREE.Object3D} character personagem (ou o grupo raiz dele)
 * @param {{ fps?: number }} [options] fps: amostragem mínima entre as chaves das pernas (padrão 60)
 * @returns {THREE.AnimationClip}
 */
export function addSkirtTracks(clip: THREE.AnimationClip, character: {
    group: THREE.Object3D;
} | THREE.Object3D, { fps }?: {
    fps?: number;
}): THREE.AnimationClip;
/** Ossos dos painéis, na ordem em que são criados. */
export const SKIRT_BONES: string[];
export namespace SKIRT_SETTINGS {
    namespace front {
        let factor: number;
        let fullFrom: number;
        let fullAt: number;
        let extra: number;
        let max: number;
    }
    namespace back {
        let factor_1: number;
        export { factor_1 as factor };
        let max_1: number;
        export { max_1 as max };
        export let close: number;
    }
    namespace side {
        let factor_2: number;
        export { factor_2 as factor };
        let max_2: number;
        export { max_2 as max };
        export let forward: number;
        export let spread: number;
    }
    namespace pivotRise {
        let F: number;
        let T: number;
        let D: number;
        let E: number;
    }
    let flapSlope: number;
    namespace groundMax {
        let F_1: number;
        export { F_1 as F };
        let T_1: number;
        export { T_1 as T };
        let D_1: number;
        export { D_1 as D };
        let E_1: number;
        export { E_1 as E };
    }
    let groundStepMax: number;
    let groundStep: number;
    let groundTolerance: number;
    let longLength: number;
    let longStep: number;
}
export type SkirtInfo = {
    /**
     * comprimento pedido (fração da perna + 3)
     */
    length: number;
    /**
     * fileiras
     */
    len: number;
    /**
     * sino com anágua (babados)
     */
    full: boolean;
    /**
     * painéis com ossos próprios
     */
    panels: boolean;
    /**
     * pivô de cada painel (voxels, espaço do Quadril)
     */
    pivots: Record<"F" | "T" | "D" | "E", number[]>;
    /**
     * [y, x0, x1, z0, z1] de cada fileira, da barra à cintura (voxels, espaço do Quadril)
     */
    rows: number[][];
    /**
     * cantos de cada painel (voxels, espaço local do painel; x,y,z…)
     */
    hull: Record<"F" | "T" | "D" | "E", number[]>;
};
import { Voxels } from 'guigo-voxel-engine';
import * as THREE from 'three';
