/** Define um grupo de malhas do personagem (para medir distâncias entre grupos). */
export function registerGroup(name: any, predicate: any): void;
/** Define um par de grupos cuja distância é medida. */
export function registerPair(a: any, b: any, label?: string): void;
export function meshesOf(root: any): Generator<any, void, unknown>;
export function pathOf(node: any, root: any): string;
/**
 * Prepara a medição de um personagem: devolve `pose(cotas, reach)`, que mede todos os pares ativos na pose
 * atual (`{ rótulo: { distancia, ponto } }`, em metros, limitados a `reach` ou à cota do rótulo).
 * @param {{ group: THREE.Object3D }} character
 */
export function createMeasurer(character: {
    group: THREE.Object3D;
}): {
    labels: string[];
    pose(cotas?: {}, reach?: number): {};
};
/**
 * Medidor de quanto a coxa sai do contorno da saia acima da barra (perna × saia). Devolve null se o personagem
 * não tem saia. `pose()` mede a pose atual: a maior distância (m) de um ponto da superfície das pernas para fora
 * da face de fora de um painel, contando só os pontos acima da fileira da barra e dentro da largura do painel
 * (a perna aparecendo por baixo da barra não conta). Negativo = a perna fica toda por dentro.
 * Saia sem painéis (`panels: false`) é medida como uma peça só, presa ao Quadril.
 * @param {{ group: THREE.Object3D }} character
 */
export function createSkirtMeter(character: {
    group: THREE.Object3D;
}): {
    pose(): {
        protrusion: number;
        at: {
            panel: any;
            point: number[];
        };
    };
};
/**
 * Ponto mais baixo (y de mundo, em metros) de todas as malhas do personagem, na pose atual.
 * @param {{ group: THREE.Object3D }} character
 */
export function lowestPoint(character: {
    group: THREE.Object3D;
}): number;
/** Há NaN/Infinity em alguma posição ou rotação do personagem? */
export function hasNaN(group: any): boolean;
/**
 * Toca o clipe nos instantes `times` (segundos) e chama `onFrame(índice, tempo)` com a pose aplicada.
 * Ao final, o personagem volta exatamente à pose em que estava.
 * @param {{ group: THREE.Object3D }} character
 * @param {THREE.AnimationClip} clip
 * @param {number[]} times
 * @param {(frame: number, time: number) => void} onFrame
 */
export function sweepClip(character: {
    group: THREE.Object3D;
}, clip: THREE.AnimationClip, times: number[], onFrame: (frame: number, time: number) => void): void;
/**
 * @typedef {object} ValidationProblem
 * @property {'ground' | 'parts' | 'skirt' | 'nan'} kind `ground`: corpo abaixo do chão; `parts`: duas partes do corpo (ou a arma) que estavam afastadas no repouso agora se tocam; `skirt`: a coxa sai do contorno da saia acima da barra mais que `skirtTolerance`; `nan`: transformação inválida.
 * @property {number} frame Índice do quadro (tempo = frame × step, exceto o último, que é a duração do clipe).
 * @property {number} time Segundos.
 * @property {number} value Metros (altura do ponto mais baixo, distância entre as partes, ou quanto a perna sai da saia); 0 para `nan`.
 * @property {string} [pair] Rótulo do par de partes (ex.: `bracoD×cabeca`, `arma×tronco`).
 */
/**
 * @typedef {object} ValidationResult
 * @property {string} clip Nome do clipe.
 * @property {number} duration Segundos.
 * @property {number} step Passo usado, em segundos.
 * @property {number} frames Quadros medidos.
 * @property {number} minGroundDistance Menor altura (m) do ponto mais baixo do corpo (inclui capa, asas, rabo e arma) em relação ao chão (y = 0) em todo o clipe; negativo = atravessa o chão.
 * @property {number} minGroundFrame Quadro em que isso ocorre.
 * @property {number} finalGroundDistance Altura (m) do ponto mais baixo no último quadro (0 = apoiado no chão).
 * @property {{ distance: number, pair: string, frame: number, time: number } | null} minPartDistance A menor distância (m) entre duas partes do corpo (e a arma, se houver) em todo o clipe, com o par e o quadro; `null` se nenhum par pôde ser medido.
 * @property {Record<string, { distance: number, frame: number, time: number }>} pairs Menor distância (m) de cada par de partes, limitada a `reach`.
 * @property {{ protrusion: number, frame: number, time: number, panel: string | null } | null} skirt Perna × saia: o quanto (m) a perna
 *   mais sai do contorno da saia acima da barra em todo o clipe (negativo = sempre por dentro), com o quadro e o painel; `null` sem saia.
 * @property {ValidationProblem[]} problems Quadros problemáticos (chão, partes, NaN), em ordem de quadro.
 * @property {boolean} ok `problems` está vazio.
 */
/**
 * Valida um clipe num personagem: toca o clipe quadro a quadro e mede a distância ao chão e entre as partes.
 * Não altera o personagem (a pose original é restaurada). Precisão da distância: ~meio voxel (1,25 cm).
 * Um clipe que mexe em ossos que o personagem não tem apenas não os move.
 *
 * @param {{ group: THREE.Object3D }} character personagem de `createCharacter` (com `group`)
 * @param {THREE.AnimationClip} clip
 * @param {object} [options]
 * @param {number} [options.step=1/60] passo da amostragem, em segundos
 * @param {number} [options.groundTolerance=0.025] quanto (m) o corpo pode afundar no chão antes de acusar (padrão: 1 voxel)
 * @param {number} [options.partLimit=0.0025] distância (m) até a qual duas partes contam como "se tocando" (padrão: 1/10 de voxel). Só acusa
 *   pares que estavam afastados (mais de meio voxel) no repouso: partes ligadas (perna×tronco, ombro×tronco) encostam sempre e não são problema
 * @param {number} [options.reach=0.4] distâncias acima disso são registradas como o próprio alcance (m)
 * @param {number} [options.skirtTolerance=0.025] quanto (m) a perna pode sair da saia acima da barra antes de acusar (padrão: 1 voxel)
 * @returns {ValidationResult}
 */
export function validateAnimation(character: {
    group: THREE.Object3D;
}, clip: THREE.AnimationClip, { step, groundTolerance, partLimit, reach, skirtTolerance }?: {
    step?: number;
    groundTolerance?: number;
    partLimit?: number;
    reach?: number;
    skirtTolerance?: number;
}): ValidationResult;
/**
 * Mede todos os pares a 60 quadros/s em cada clipe do personagem (ou só em `clips`).
 * Devolve `{ repouso: { par: min }, clipes: { clipe: { par: { min, quadro, tempo, ponto } } } }` (metros).
 * @param {{ group: THREE.Object3D, clips: Record<string, THREE.AnimationClip> }} p
 * @param {{ clips?: string[], reach?: number, fps?: number }} [options]
 */
export function measureClips(p: {
    group: THREE.Object3D;
    clips: Record<string, THREE.AnimationClip>;
}, { clips, reach, fps }?: {
    clips?: string[];
    reach?: number;
    fps?: number;
}): {
    repouso: {};
    clipes: {};
};
/** nome → predicado(malha, caminho, segmentos) => boolean. Os testes de armas acrescentam os seus. */
export const GROUPS: Map<any, any>;
/** @type {{ a: string, b: string, label: string }[]} */
export const PAIRS: {
    a: string;
    b: string;
    label: string;
}[];
export type ValidationProblem = {
    /**
     * `ground`: corpo abaixo do chão; `parts`: duas partes do corpo (ou a arma) que estavam afastadas no repouso agora se tocam; `skirt`: a coxa sai do contorno da saia acima da barra mais que `skirtTolerance`; `nan`: transformação inválida.
     */
    kind: "ground" | "parts" | "skirt" | "nan";
    /**
     * Índice do quadro (tempo = frame × step, exceto o último, que é a duração do clipe).
     */
    frame: number;
    /**
     * Segundos.
     */
    time: number;
    /**
     * Metros (altura do ponto mais baixo, distância entre as partes, ou quanto a perna sai da saia); 0 para `nan`.
     */
    value: number;
    /**
     * Rótulo do par de partes (ex.: `bracoD×cabeca`, `arma×tronco`).
     */
    pair?: string;
};
export type ValidationResult = {
    /**
     * Nome do clipe.
     */
    clip: string;
    /**
     * Segundos.
     */
    duration: number;
    /**
     * Passo usado, em segundos.
     */
    step: number;
    /**
     * Quadros medidos.
     */
    frames: number;
    /**
     * Menor altura (m) do ponto mais baixo do corpo (inclui capa, asas, rabo e arma) em relação ao chão (y = 0) em todo o clipe; negativo = atravessa o chão.
     */
    minGroundDistance: number;
    /**
     * Quadro em que isso ocorre.
     */
    minGroundFrame: number;
    /**
     * Altura (m) do ponto mais baixo no último quadro (0 = apoiado no chão).
     */
    finalGroundDistance: number;
    /**
     * A menor distância (m) entre duas partes do corpo (e a arma, se houver) em todo o clipe, com o par e o quadro; `null` se nenhum par pôde ser medido.
     */
    minPartDistance: {
        distance: number;
        pair: string;
        frame: number;
        time: number;
    } | null;
    /**
     * Menor distância (m) de cada par de partes, limitada a `reach`.
     */
    pairs: Record<string, {
        distance: number;
        frame: number;
        time: number;
    }>;
    /**
     * Perna × saia: o quanto (m) a perna
     * mais sai do contorno da saia acima da barra em todo o clipe (negativo = sempre por dentro), com o quadro e o painel; `null` sem saia.
     */
    skirt: {
        protrusion: number;
        frame: number;
        time: number;
        panel: string | null;
    } | null;
    /**
     * Quadros problemáticos (chão, partes, NaN), em ordem de quadro.
     */
    problems: ValidationProblem[];
    /**
     * `problems` está vazio.
     */
    ok: boolean;
};
import * as THREE from 'three';
