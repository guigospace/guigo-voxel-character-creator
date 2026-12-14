/**
 * Gera uma configuração de NPC coerente com a raça (e o papel). Mesma raça + semente + opções → mesma configuração.
 * @param {string} [raca] 'humano' | 'elfo' | 'fada' | 'orc' | 'felino' | 'anao' | 'demonio' (se omitida, é sorteada)
 * @param {number | string} [semente] semente do sorteio (se omitida, aleatória)
 * @param {{ papel?: string, idade?: 'jovem' | 'adulto' | 'idoso', genero?: 'feminino' | 'masculino', expressao?: string }} [opcoes]
 *   papel: 'guarda' | 'campones' | 'mago' | 'mercador' | 'nobre' | 'ladino' | 'clerigo' | 'cacador' | 'barbaro' (com ou sem acento);
 *   idade e genero forçam o valor (genero 'feminino' = corpo com seios); expressao força a expressão inicial.
 * @returns {Record<string, any>} configuração completa, aceita por criarPersonagem()
 */
export function npcAleatorio(raca?: string, semente?: number | string, opcoes?: {
    papel?: string;
    idade?: "jovem" | "adulto" | "idoso";
    genero?: "feminino" | "masculino";
    expressao?: string;
}): Record<string, any>;
/**
 * Gera uma multidão variada (mesma semente → mesma multidão).
 * @param {number} n quantidade
 * @param {number | string} [semente]
 * @param {{ racas?: string[], papeis?: string[], pesosRacas?: Record<string, number> }} [opcoes]
 *   racas: raças permitidas (padrão: todas; humanos entram com peso maior); papeis: papéis permitidos (padrão: o mais comum de cada raça).
 * @returns {Record<string, any>[]} lista de configurações
 */
export function multidao(n: number, semente?: number | string, { racas, papeis, pesosRacas }?: {
    racas?: string[];
    papeis?: string[];
    pesosRacas?: Record<string, number>;
}): Record<string, any>[];
export const PAPEIS_NPC: string[];
export const RACAS_NPC: string[];
export type TabelaRaca = {
    /**
     * tons de pele [cor, peso]
     */
    pele: any[];
    /**
     * [valor, peso]
     */
    altura: any[];
    /**
     * [valor, peso]
     */
    largura: any[];
    /**
     * chance de seios (corpo feminino)
     */
    seios: number;
    /**
     * [estilo, peso] masculino e feminino
     */
    cabelos: any[];
    /**
     * [cor, peso]
     */
    corCabelo: any[];
    /**
     * estilos de olho [estilo, peso]
     */
    olhos: any[];
    corOlhos: any[];
    sobrancelha: any[];
    /**
     * [estilo, peso]
     */
    bocas: any[];
    /**
     * acessórios sempre presentes
     */
    fixos: string[];
    /**
     * acessórios com chance [nome, chance]
     */
    opcionais: any[];
    /**
     * chapéus que combinam com a anatomia (chifres e orelhas de gato não cabem sob chapéus)
     */
    cabecasOk: string[];
    corAcessorio: string[];
    /**
     * [idade, peso]
     */
    idades: any[];
    /**
     * [papel, peso] papéis mais comuns da raça
     */
    papeis: any[];
    /**
     * chance de rubor
     */
    rubor: number;
    /**
     * [expressão, peso]
     */
    expressoes: any[];
};
export type TabelaPapel = {
    /**
     * [conjunto, peso]; 'vestido' só vale para corpos com seios
     */
    conjuntos: any[];
    /**
     * pares [P, Q] para o conjunto
     */
    cores: string[][];
    /**
     * [chapéu, peso]
     */
    cabecas: any[];
    /**
     * [acessório, chance]
     */
    acessorios: any[];
    /**
     * estilos preferidos (se vazio, o da raça)
     */
    cabelos?: string[];
    luvas?: string;
};
