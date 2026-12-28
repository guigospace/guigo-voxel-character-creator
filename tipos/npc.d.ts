/**
 * Gera uma configuração de NPC coerente com a raça (e o papel). Mesma raça + semente + opções → mesma configuração.
 * @param {string} [race] 'human' | 'elf' | 'fairy' | 'orc' | 'feline' | 'dwarf' | 'demon' (se omitida, é sorteada; os ids antigos em português também valem)
 * @param {number | string} [seed] semente do sorteio (se omitida, aleatória)
 * @param {{ role?: string, age?: 'young' | 'adult' | 'elder', gender?: 'female' | 'male', expression?: string, faceWear?: boolean, detail?: 'basic' | 'detailed' }} [options]
 *   role: 'guard' | 'peasant' | 'mage' | 'merchant' | 'noble' | 'rogue' | 'cleric' | 'hunter' | 'barbarian' (os ids antigos também valem);
 *   age e gender forçam o valor (gender 'female' = corpo com seios); expression força a expressão inicial;
 *   detail: 'detailed' troca as peças que têm versão intermediária (parts/detail.js) por ela e dá às vezes pontas ou mecha
 *   de outra cor ao cabelo; o resto do NPC é o mesmo da semente (padrão 'basic'). Peças exclusivas do jogador nunca saem;
 *   faceWear: true acrescenta, de vez em quando e de forma coerente com a raça, o papel e a idade, óculos e brincos
 *   (campos glasses/earrings e cores). Desligado por padrão: as sementes já usadas continuam dando o mesmo NPC.
 * @returns {Record<string, any>} configuração completa, aceita por createCharacter()
 */
export function randomNpc(race?: string, seed?: number | string, options?: {
    role?: string;
    age?: "young" | "adult" | "elder";
    gender?: "female" | "male";
    expression?: string;
    faceWear?: boolean;
    detail?: "basic" | "detailed";
}): Record<string, any>;
/**
 * Gera uma multidão variada (mesma semente → mesma multidão).
 * @param {number} n quantidade
 * @param {number | string} [seed]
 * @param {{ races?: string[], roles?: string[], raceWeights?: Record<string, number>, faceWear?: boolean, detail?: 'basic' | 'detailed' }} [options]
 *   races: raças permitidas (padrão: todas; humanos entram com peso maior); roles: papéis permitidos (padrão: o mais comum de cada raça);
 *   detail: 'detailed' usa as peças intermediárias (ver randomNpc).
 * @returns {Record<string, any>[]} lista de configurações
 */
export function crowd(n: number, seed?: number | string, { races, roles, raceWeights, faceWear, detail }?: {
    races?: string[];
    roles?: string[];
    raceWeights?: Record<string, number>;
    faceWear?: boolean;
    detail?: "basic" | "detailed";
}): Record<string, any>[];
export const NPC_ROLES: string[];
export const NPC_RACES: string[];
export type RaceTable = {
    /**
     * tons de pele [cor, peso]
     */
    skin: any[];
    /**
     * [valor, peso]
     */
    height: any[];
    /**
     * [valor, peso]
     */
    width: any[];
    /**
     * chance de seios (corpo feminino)
     */
    breasts: number;
    /**
     * [estilo, peso] masculino e feminino
     */
    hair: any[];
    /**
     * [cor, peso]
     */
    hairColor: any[];
    /**
     * estilos de olho [estilo, peso]
     */
    eyes: any[];
    eyeColor: any[];
    brows: any[];
    /**
     * [estilo, peso]
     */
    mouths: any[];
    /**
     * acessórios sempre presentes
     */
    fixed: string[];
    /**
     * acessórios com chance [nome, chance]
     */
    optional: any[];
    /**
     * chapéus que combinam com a anatomia (chifres e orelhas de gato não cabem sob chapéus)
     */
    headwearOk: string[];
    accessoryColor: string[];
    /**
     * [idade, peso]
     */
    ages: any[];
    /**
     * [papel, peso] papéis mais comuns da raça
     */
    roles: any[];
    /**
     * chance de rubor
     */
    blush: number;
    /**
     * [expressão, peso]
     */
    expressions: any[];
};
export type RoleTable = {
    /**
     * [conjunto, peso]; 'vestido' só vale para corpos com seios
     */
    outfits: any[];
    /**
     * pares [P, Q] para o conjunto
     */
    colors: string[][];
    /**
     * [chapéu, peso]
     */
    headwear: any[];
    /**
     * [acessório, chance]
     */
    accessories: any[];
    /**
     * estilos preferidos (se vazio, o da raça)
     */
    hair?: string[];
    gloves?: string;
};
