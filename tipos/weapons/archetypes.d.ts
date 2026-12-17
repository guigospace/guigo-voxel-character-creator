/**
 * Devolve o arquétipo (ou undefined).
 * @param {string} id
 * @returns {Archetype | undefined}
 */
export function archetype(id: string): Archetype | undefined;
/**
 * Eixos de encaixe para um lado: no lado oposto ao padrão do arquétipo, espelha em X.
 * @param {Archetype} a
 * @param {'right' | 'left'} side
 * @returns {{ x: Vec3, y: Vec3, z: Vec3 }}
 */
export function mountForSide(a: Archetype, side: "right" | "left"): {
    x: Vec3;
    y: Vec3;
    z: Vec3;
};
/** @type {Record<string, Archetype>} */
export const ARCHETYPES: Record<string, Archetype>;
/** Lista dos ids de arquétipo, na ordem da interface. */
export const ARCHETYPE_IDS: string[];
export type Vec3 = [number, number, number];
export type Archetype = {
    id: string;
    /**
     * texto da interface
     */
    nome: string;
    /**
     * mão padrão; 'duas' = presa na direita, a esquerda segura a pegadaSecundaria
     */
    hands: "right" | "left" | "both";
    /**
     * em quais mãos a arma pode ir (arma de duas mãos: só 'direita')
     */
    allowedHands: Array<"right" | "left">;
    /**
     * eixos da arma no sistema do antebraço (do lado de `maos`)
     */
    mount: {
        x: Vec3;
        y: Vec3;
        z: Vec3;
    };
    /**
     * região (voxels) onde a mão fecha: precisa ter ao menos um voxel
     */
    grip: {
        min: Vec3;
        max: Vec3;
    };
    /**
     * onde a outra mão segura (voxels, posição fixa: as poses dependem dela)
     */
    secondaryGrip: Vec3 | null;
    /**
     * caixa máxima em voxels (min incluso, max excluso)
     */
    envelope: {
        min: Vec3;
        max: Vec3;
    };
    /**
     * pontos nomeados padrão (voxels): ponta, laminaInicio, laminaFim, disparo, efeito, centro…
     */
    pontos: Record<string, Vec3>;
    /**
     * clipes que o arquétipo substitui ou acrescenta (veja animations/weapons.js)
     */
    clips: string[];
    /**
     * só no arco: pontas da corda (voxels); a corda e a flecha são montadas pelo registro
     */
    bowstring?: Record<string, Vec3>;
};
