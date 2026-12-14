/** Converte um texto em formas de boca (uma por vogal; b/m/p fecham os lábios; pontuação faz pausa). */
export function formasDoTexto(texto: any): any[];
/**
 * @typedef {object} Vida
 * @property {(dt: number) => boolean} atualizar avança o tempo (segundos); devolve true se a geometria mudou
 * @property {(o: number | string) => number} falar duração em segundos ou texto; devolve a duração prevista
 * @property {() => void} calar para a fala (boca fecha)
 * @property {(nome: string) => void} mudarExpressao refaz o cache para a nova expressão
 * @property {() => void} liberar libera as geometrias do cache
 * @property {boolean} falando
 * @property {{ piscar: number, boca: string }} estado
 */
/**
 * Liga piscar e fala a uma malha de rosto (a malha 'Rosto' do personagem).
 * @param {import('three').Mesh} malha malha do rosto (troca-se `malha.geometry`)
 * @param {object} cfg configuração normalizada do personagem
 * @param {{ pele: any, assar?: number, semente?: number, preaquecer?: boolean, piscarAuto?: boolean }} opcoes
 *   preaquecer (padrão true): gera as 12 geometrias já na criação; false = sob demanda (primeira vez de cada estado).
 *   piscarAuto (padrão true): false desliga o piscar automático.
 * @returns {Vida}
 */
export function criarVida(malha: import("three").Mesh, cfg: object, { pele, assar, semente, preaquecer, piscarAuto }?: {
    pele: any;
    assar?: number;
    semente?: number;
    preaquecer?: boolean;
    piscarAuto?: boolean;
}): Vida;
export type Vida = {
    /**
     * avança o tempo (segundos); devolve true se a geometria mudou
     */
    atualizar: (dt: number) => boolean;
    /**
     * duração em segundos ou texto; devolve a duração prevista
     */
    falar: (o: number | string) => number;
    /**
     * para a fala (boca fecha)
     */
    calar: () => void;
    /**
     * refaz o cache para a nova expressão
     */
    mudarExpressao: (nome: string) => void;
    /**
     * libera as geometrias do cache
     */
    liberar: () => void;
    falando: boolean;
    estado: {
        piscar: number;
        boca: string;
    };
};
