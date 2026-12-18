/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado (e em `equipWeapons`).
 * Sem opções, comporta-se como antes: vale para todos e o último registrado vence um nome repetido.
 * @param {ClipFactory} factory
 * @param {ClipFactoryOptions} [options]
 */
export function registerClips(factory: ClipFactory, { name, when, priority }?: ClipFactoryOptions): void;
/**
 * Remove uma fábrica registrada. Os personagens já criados não mudam (use `character.removeClip`).
 * @param {string} name
 * @returns {boolean} se havia uma fábrica com esse nome
 */
export function unregisterClips(name: string): boolean;
/**
 * Lista as fábricas registradas, da menor para a maior prioridade (a última vence).
 * @returns {ClipFactoryInfo[]}
 */
export function listClipFactories(): ClipFactoryInfo[];
/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 * @returns {Record<string, THREE.AnimationClip>}
 */
export function createClips(root: THREE.Object3D, m: object, cfg?: object): Record<string, THREE.AnimationClip>;
/**
 * Contexto recebido por toda fábrica de clipes (e pela condição `when`), uma vez por personagem criado.
 *
 * Convenções de rotação (graus, Euler XYZ local de cada osso): X negativo leva braços e pernas para a
 * frente; o tronco inclina para a frente com X positivo; braço direito para fora = Z negativo.
 */
export type ClipContext = {
    /**
     * Grupo do personagem (a raiz; os ossos são filhos dele, procure com `root.getObjectByName`).
     */
    root: THREE.Object3D;
    /**
     * Medidas do corpo em voxels (ex.: `m.leg` = comprimento da perna; 1 voxel = 0,025 m). Mesmo objeto de `character.measurements`.
     */
    m: object;
    /**
     * Configuração normalizada do personagem (raça, corpo, armas, asas…). Só leitura.
     */
    cfg: object;
    /**
     * Diz se o osso existe neste personagem (ex.: `has('AsaD')`, `has('Capa')`, `has('ArmaD')`).
     */
    has: (boneName: string) => boolean;
    /**
     * Nomes dos ossos animáveis que existem neste personagem (Quadril, Tronco, Cabeca, BracoD/E, AntebracoD/E, PernaD/E e, se houver, Capa, AsaD/E, Rabo, ArmaD/E).
     */
    bones: string[];
    /**
     * Altura do Quadril em repouso, em metros (`m.leg * 0.025`). A trilha `Quadril.position` do clipe é `baseY + y`.
     */
    baseY: number;
    /**
     * Monta um `THREE.AnimationClip` a partir de chaves (veja `ClipKey`). Ossos que existem e não aparecem nas chaves ficam em repouso (rotação 0).
     */
    clip: ClipBuilder;
    /**
     * Pose de bater de asas (`AsaD`/`AsaE`) na fase `t` (0..1); `fast` bate rápido (fadas). Inclua com `...wings(f)` em `p`.
     */
    wings: (t: number, fast?: boolean) => Record<string, number[]>;
    /**
     * Pose de balanço do rabo na fase `t` (0..1) com frequência `f`. Inclua com `...tail(f)` em `p`.
     */
    tail: (t: number, f?: number) => Record<string, number[]>;
    /**
     * Verdadeiro se as asas são de fada (batem rápido).
     */
    isFairy: boolean;
    /**
     * Saia (comprimento, forma e `limits`), ou null. As pernas de
     * todos os clipes são limitadas depois ao que cabe na saia (limitLegs): a fábrica pode usar `skirt.limits` para
     * já nascer com o passo certo, como Walk e Run.
     */
    skirt: import("../skirt.js").SkirtInfo | null;
    /**
     * Balanço de pernas (graus) que cabe na saia: `stride(28)` é 28 sem saia,
     * ou o menor entre 28 e os limites para a frente e para trás.
     */
    stride: (deg: number) => number;
};
/**
 * Chave de animação passada a `ctx.clip`.
 */
export type ClipKey = {
    /**
     * Tempo da chave em segundos (crescente, de 0 até a duração).
     */
    t: number;
    /**
     * Deslocamento lateral do Quadril em metros (somado a 0).
     */
    x?: number;
    /**
     * Deslocamento vertical do Quadril em metros (somado a `baseY`; negativo agacha).
     */
    y?: number;
    /**
     * Deslocamento do Quadril para a frente em metros.
     */
    z?: number;
    /**
     * Pose: `{ Osso: [rx, ry, rz] }` em graus (Euler XYZ local). Ossos omitidos voltam a [0, 0, 0] nesta chave.
     */
    p: Record<string, number[]>;
    /**
     * Curva do trecho que chega a esta chave (opcional; padrão: linear, como antes). 'in' acelera, 'out' desacelera, 'inOut' as duas; o trecho ganha chaves intermediárias (30 por segundo).
     */
    ease?: "linear" | "in" | "out" | "inOut";
};
/**
 * `ctx.clip(nome, duração, chaves, repete = true)`: `repete = false` marca um clipe de uma vez só
 * (`clip.userData.loop === false`: o jogo deve usar `LoopOnce` + `clampWhenFinished`).
 */
export type ClipBuilder = (name: string, duration: number, keys: ClipKey[], loop?: boolean) => THREE.AnimationClip;
export type ClipFactory = (ctx: ClipContext) => Record<string, THREE.AnimationClip>;
export type ClipFactoryOptions = {
    /**
     * Nome da fábrica (identifica-a em `unregisterClips`/`listClipFactories`; registrar o mesmo nome de novo a substitui). Padrão: `factory-N`.
     */
    name?: string;
    /**
     * Condição: a fábrica só vale para o personagem quando devolve verdadeiro (ex.: `ctx.has('AsaD')`). Padrão: sempre.
     */
    when?: (ctx: ClipContext) => boolean;
    /**
     * Quem vence quando duas fábricas devolvem o mesmo clipe: a de maior prioridade. Padrão 0. Pacote: base 0, ações 10, armas 100. Empate: vence a registrada por último, com aviso no console.
     */
    priority?: number;
};
export type ClipFactoryInfo = {
    name: string;
    priority: number;
    /**
     * Tem `when`.
     */
    conditional: boolean;
};
import * as THREE from 'three';
