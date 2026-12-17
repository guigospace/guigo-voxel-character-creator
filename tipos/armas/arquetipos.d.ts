/**
 * Devolve o arquétipo (ou undefined).
 * @param {string} id
 * @returns {Arquetipo | undefined}
 */
export function arquetipo(id: string): Arquetipo | undefined;
/**
 * Eixos de encaixe para um lado: no lado oposto ao padrão do arquétipo, espelha em X.
 * @param {Arquetipo} a
 * @param {'direita' | 'esquerda'} lado
 * @returns {{ x: Vec3, y: Vec3, z: Vec3 }}
 */
export function encaixeDoLado(a: Arquetipo, lado: "direita" | "esquerda"): {
    x: Vec3;
    y: Vec3;
    z: Vec3;
};
/** @type {Record<string, Arquetipo>} */
export const ARQUETIPOS: Record<string, Arquetipo>;
/** Lista dos ids de arquétipo, na ordem da interface. */
export const IDS_ARQUETIPOS: string[];
export type Vec3 = [number, number, number];
export type Arquetipo = {
    id: string;
    /**
     * texto da interface
     */
    nome: string;
    /**
     * mão padrão; 'duas' = presa na direita, a esquerda segura a pegadaSecundaria
     */
    maos: "direita" | "esquerda" | "duas";
    /**
     * em quais mãos a arma pode ir (arma de duas mãos: só 'direita')
     */
    maosPermitidas: Array<"direita" | "esquerda">;
    /**
     * eixos da arma no sistema do antebraço (do lado de `maos`)
     */
    encaixe: {
        x: Vec3;
        y: Vec3;
        z: Vec3;
    };
    /**
     * região (voxels) onde a mão fecha: precisa ter ao menos um voxel
     */
    pegada: {
        min: Vec3;
        max: Vec3;
    };
    /**
     * onde a outra mão segura (voxels, posição fixa: as poses dependem dela)
     */
    pegadaSecundaria: Vec3 | null;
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
     * clipes que o arquétipo substitui ou acrescenta (veja animacoes/armas.js)
     */
    clipes: string[];
    /**
     * só no arco: pontas da corda (voxels); a corda e a flecha são montadas pelo registro
     */
    corda?: Record<string, Vec3>;
};
