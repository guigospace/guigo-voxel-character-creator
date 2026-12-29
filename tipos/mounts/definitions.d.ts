/** Problemas de uma definição de montaria (lista vazia = válida). @param {any} def @returns {string[]} */
export function validateMount(def: any): string[];
/**
 * Registra (ou substitui) uma montaria.
 * @param {string} id em geral o `config.type` da criatura
 * @param {MountDefinition} def
 */
export function registerMount(id: string, def: MountDefinition): void;
/** @param {string} id @returns {boolean} se havia uma montaria com esse id */
export function unregisterMount(id: string): boolean;
/** Montarias registradas, todas ou as de um meio. @param {string} [medium] */
export function listMounts(medium?: string): {
    id: string;
    name: string;
    medium: "ground" | "air" | "water";
}[];
/**
 * Definição completa: a registrada (ou a dada), com os estados do meio por baixo.
 * @param {string | MountDefinition} idOrDef
 * @returns {MountDefinition & { states: Record<string, MountState> }}
 */
export function mountDefinition(idOrDef: string | MountDefinition): MountDefinition & {
    states: Record<string, MountState>;
};
/** @typedef {[number, number, number]} MountVec3 */
/**
 * Um jeito de a montaria se mover (parada, a galope, voando…) e como o cavaleiro a acompanha.
 * @typedef {object} MountState
 * @property {string | string[]} clip clipe da montaria; numa lista vale o primeiro que ela tiver
 * @property {number} [speed] velocidade natural do clipe, em m/s (quem move a montaria é o jogo)
 * @property {number} [rate] velocidade de reprodução do clipe (padrão 1)
 * @property {string} [enter] clipe da montaria tocado uma vez ao entrar neste estado (ex.: 'TakeOff')
 * @property {string} [rider] clipe do cavaleiro neste estado (padrão: a pose de montar com a arma dele)
 * @property {number} [lean] quanto o cavaleiro se inclina para a frente (graus)
 * @property {number} [rise] quanto ele se ergue do assento (voxels)
 * @property {number} [bob] quanto ele sobe e desce com o passo (voxels)
 * @property {number} [wind] quanto a capa se ergue com o vento (graus)
 * @property {number} [neck] quanto o pescoço (os ossos de `duck`) se ergue neste estado (graus)
 * @property {number} [duck] troca o ângulo de `duck` da montaria neste estado (graus; negativo = ergue em vez de baixar)
 */
/**
 * @typedef {object} MountSeat
 * @property {string} [bone] osso que leva o cavaleiro (padrão 'Corpo')
 * @property {number} [z] onde sentar ao longo do osso: 0 = no meio, 1 = na frente, -1 = atrás (padrão 0)
 * @property {number} [lift] voxels acima do que foi medido (padrão 0)
 * @property {number} [top] altura do dorso no osso, em voxels a partir da origem dele (padrão: medida)
 * @property {number} [width] meia largura do dorso onde as pernas passam, em voxels (padrão: medida)
 * @property {number} [follow] quanto o cavaleiro gira junto com o osso: 0 = sempre em pé, 1 = preso (padrão 0,5)
 */
/**
 * @typedef {object} MountDefinition
 * @property {string} name texto da interface
 * @property {'ground' | 'air' | 'water'} medium terra, voador ou água: traz os estados padrão (MOUNT_MEDIA)
 * @property {MountSeat} [seat]
 * @property {string} [style] postura do cavaleiro (registerRidingStyle); padrão 'auto'
 * @property {Record<string, Partial<MountState>>} [states] acrescenta ou ajusta estados do meio
 * @property {{ bones: string, angle: number } | null} [duck] ao mirar para a frente a montaria baixa o pescoço: prefixo dos ossos dele e quantos graus
 * @property {number} [aside] nos golpes de uma mão o tronco vira para a direita (graus), para a arma passar ao lado de um pescoço comprido
 * @property {boolean} [saddle] false = sem sela por padrão (a opção `saddle` de createRide vence)
 * @property {{ bone: string, points: MountVec3[] } | null} [reins] onde as rédeas se prendem (voxels, no osso); null = sem rédeas
 * @property {number} [waterline] só na água: altura da superfície a partir dos pés da montaria (voxels)
 */
/** Estados padrão de cada meio. @type {Record<string, { states: Record<string, MountState> }>} */
export const MOUNT_MEDIA: Record<string, {
    states: Record<string, MountState>;
}>;
export type MountVec3 = [number, number, number];
/**
 * Um jeito de a montaria se mover (parada, a galope, voando…) e como o cavaleiro a acompanha.
 */
export type MountState = {
    /**
     * clipe da montaria; numa lista vale o primeiro que ela tiver
     */
    clip: string | string[];
    /**
     * velocidade natural do clipe, em m/s (quem move a montaria é o jogo)
     */
    speed?: number;
    /**
     * velocidade de reprodução do clipe (padrão 1)
     */
    rate?: number;
    /**
     * clipe da montaria tocado uma vez ao entrar neste estado (ex.: 'TakeOff')
     */
    enter?: string;
    /**
     * clipe do cavaleiro neste estado (padrão: a pose de montar com a arma dele)
     */
    rider?: string;
    /**
     * quanto o cavaleiro se inclina para a frente (graus)
     */
    lean?: number;
    /**
     * quanto ele se ergue do assento (voxels)
     */
    rise?: number;
    /**
     * quanto ele sobe e desce com o passo (voxels)
     */
    bob?: number;
    /**
     * quanto a capa se ergue com o vento (graus)
     */
    wind?: number;
    /**
     * quanto o pescoço (os ossos de `duck`) se ergue neste estado (graus)
     */
    neck?: number;
    /**
     * troca o ângulo de `duck` da montaria neste estado (graus; negativo = ergue em vez de baixar)
     */
    duck?: number;
};
export type MountSeat = {
    /**
     * osso que leva o cavaleiro (padrão 'Corpo')
     */
    bone?: string;
    /**
     * onde sentar ao longo do osso: 0 = no meio, 1 = na frente, -1 = atrás (padrão 0)
     */
    z?: number;
    /**
     * voxels acima do que foi medido (padrão 0)
     */
    lift?: number;
    /**
     * altura do dorso no osso, em voxels a partir da origem dele (padrão: medida)
     */
    top?: number;
    /**
     * meia largura do dorso onde as pernas passam, em voxels (padrão: medida)
     */
    width?: number;
    /**
     * quanto o cavaleiro gira junto com o osso: 0 = sempre em pé, 1 = preso (padrão 0,5)
     */
    follow?: number;
};
export type MountDefinition = {
    /**
     * texto da interface
     */
    name: string;
    /**
     * terra, voador ou água: traz os estados padrão (MOUNT_MEDIA)
     */
    medium: "ground" | "air" | "water";
    seat?: MountSeat;
    /**
     * postura do cavaleiro (registerRidingStyle); padrão 'auto'
     */
    style?: string;
    /**
     * acrescenta ou ajusta estados do meio
     */
    states?: Record<string, Partial<MountState>>;
    /**
     * ao mirar para a frente a montaria baixa o pescoço: prefixo dos ossos dele e quantos graus
     */
    duck?: {
        bones: string;
        angle: number;
    } | null;
    /**
     * nos golpes de uma mão o tronco vira para a direita (graus), para a arma passar ao lado de um pescoço comprido
     */
    aside?: number;
    /**
     * false = sem sela por padrão (a opção `saddle` de createRide vence)
     */
    saddle?: boolean;
    /**
     * onde as rédeas se prendem (voxels, no osso); null = sem rédeas
     */
    reins?: {
        bone: string;
        points: MountVec3[];
    } | null;
    /**
     * só na água: altura da superfície a partir dos pés da montaria (voxels)
     */
    waterline?: number;
};
