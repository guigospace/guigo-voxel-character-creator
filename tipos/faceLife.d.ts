/** Converte um texto em formas de boca (uma por vogal; b/m/p fecham os lábios; pontuação faz pausa). */
export function mouthShapesFromText(text: any): any[];
/**
 * @typedef {object} FaceLife
 * @property {(dt: number) => boolean} update avança o tempo (segundos); devolve true se a geometria mudou
 * @property {(o: number | string) => number} say duração em segundos ou texto; devolve a duração prevista
 * @property {() => void} stopTalking para a fala (boca fecha)
 * @property {(name: string) => void} setExpression refaz o cache para a nova expressão
 * @property {(cfg: object, options?: { skin?: any }) => void} refresh refaz o cache para um rosto novo (olhos, boca,
 *   pele…: a troca de peças do personagem chama), mantendo o piscar e a fala em curso
 * @property {() => void} dispose libera as geometrias do cache
 * @property {boolean} talking
 * @property {{ blink: number, mouth: string }} state
 */
/**
 * Liga piscar e fala a uma malha de rosto (a malha 'Rosto' do personagem).
 * @param {import('three').Mesh} mesh malha do rosto (troca-se `malha.geometry`)
 * @param {object} cfg configuração normalizada do personagem
 * @param {{ skin: any, bake?: number, seed?: number, prewarm?: boolean, autoBlink?: boolean }} options
 *   prewarm (padrão true): gera as 12 geometrias já na criação; false = sob demanda (primeira vez de cada estado).
 *   autoBlink (padrão true): false desliga o piscar automático.
 * @returns {FaceLife}
 */
export function createFaceLife(mesh: import("three").Mesh, cfg: object, { skin, bake, seed, prewarm, autoBlink }?: {
    skin: any;
    bake?: number;
    seed?: number;
    prewarm?: boolean;
    autoBlink?: boolean;
}): FaceLife;
export type FaceLife = {
    /**
     * avança o tempo (segundos); devolve true se a geometria mudou
     */
    update: (dt: number) => boolean;
    /**
     * duração em segundos ou texto; devolve a duração prevista
     */
    say: (o: number | string) => number;
    /**
     * para a fala (boca fecha)
     */
    stopTalking: () => void;
    /**
     * refaz o cache para a nova expressão
     */
    setExpression: (name: string) => void;
    /**
     * refaz o cache para um rosto novo (olhos, boca,
     * pele…: a troca de peças do personagem chama), mantendo o piscar e a fala em curso
     */
    refresh: (cfg: object, options?: {
        skin?: any;
    }) => void;
    /**
     * libera as geometrias do cache
     */
    dispose: () => void;
    talking: boolean;
    state: {
        blink: number;
        mouth: string;
    };
};
