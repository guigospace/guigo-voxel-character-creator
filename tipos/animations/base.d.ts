/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado (e em `equipWeapons`).
 * Sem opções, comporta-se como antes: vale para todos e o último registrado vence um nome repetido.
 * @param {ClipFactory} factory
 * @param {ClipFactoryOptions} [options]
 */
export function registerClips(factory: ClipFactory, options?: ClipFactoryOptions): void;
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
/** Muda a cada registerClips / unregisterClips (entra na chave dos clipes no cache). */
export function clipsVersion(): number;
/**
 * Chave de conteúdo dos clipes que NÃO medem o contorno do corpo, para `lazyClip(() => clip(…), () => bodyClipKey(ctx))`:
 * corpos com as mesmas medidas, ossos, asas, saia e armas dividem o clipe, seja qual for o cabelo ou a roupa. Um clipe
 * que lê mais que isto do personagem não pode usá-la (ou acrescenta o que lê: `bodyClipKey(ctx) + …`).
 * @param {ClipContext} ctx
 * @returns {string}
 */
export function bodyClipKey(ctx: ClipContext): string;
/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 * @returns {Record<string, THREE.AnimationClip>}
 */
export function createClips(root: THREE.Object3D, m: object, cfg?: object): Record<string, THREE.AnimationClip>;
/**
 * Medidor das pernas: `(pD, pE)` (graus, joelho esticado) ou `(pose)` → altura (m) do Quadril acima da de repouso (negativa = desceu) em que a mais
 * baixa das duas toca o chão. Com saia, mede as pernas já limitadas ao que cabe nela (o clipe é limitado igual).
 */
export function legGround(ctx: any): ((pD: any, pE: any) => number) & {
    low: (k: any, r: any, bend?: number, free?: boolean) => number;
};
/**
 * Clipe amostrado que respeita o que está nas mãos: `fn(f)` (f = 0..1) devolve a chave { x, y, z, p } de mãos vazias, e
 * `arms(lado, f, mãos)` os ângulos do braço armado (padrão: a pose de segurar com `shift(lado, f)` graus somados ao X).
 */
export function moveClip(ctx: any, name: any, dur: any, n: any, fn: any, { shift, arms, loop, free }?: {
    shift?: () => number;
    arms?: any;
    loop?: boolean;
    free?: boolean;
}): any;
/**
 * Pernas com joelho: `(feet, down)` → { PernaD, PernaE, CanelaD, CanelaE, Saia? } (graus) que põem os pés onde se pede.
 * feet = [[z, lift], [z, lift]] dos pés direito e esquerdo (voxels: à frente do quadril e fora do chão); down = altura do quadril
 * (voxels). O joelho dobra para a frente. Com saia, ela acompanha as coxas (skirtLap).
 */
export function kneeLegs(ctx: any): {
    ground: ((pD: any, pE: any) => number) & {
        low: (k: any, r: any, bend?: number, free?: boolean) => number;
    };
    pose: (feet: any, down: any, open?: number) => any;
};
/** Com saia: ela gira com a média das coxas, que não se afastam dela mais do que cabe no sino. */
export function drape(p: any, lim: any): any;
/** Agachado: um pé à frente, plantado, e o outro atrás, com o joelho perto do chão; o quadril desce `drop` da perna. */
export function crouchLegs(ctx: any, drop?: number): {
    ground: ((pD: any, pE: any) => number) & {
        low: (k: any, r: any, bend?: number, free?: boolean) => number;
    };
    legs: any;
};
/** O passo do andar agachado: `(f)` (0..1) → pose das pernas. O pé no chão recua, o outro passa por cima; o quadril segue na mesma altura. */
export function crouchStep(ctx: any, drop?: number): (f: any) => any;
/** A pose de um clipe pronto no instante `t` (padrão: o fim): { x, y, z, p }, como uma chave (y a partir da altura de repouso). */
export function poseOf(ctx: any, c: any, t?: any): {
    x: any;
    y: number;
    z: any;
    p: {};
};
/** Mistura duas poses osso a osso, pelo caminho mais curto (u = 0 → a, 1 → b). */
export function mixPose(a: any, b: any, u: any): {};
/** O corpo de quem anda mantendo a pose `p`: as pernas dão o passo e o tronco só balança um pouco (a mira fica firme). */
export function carryStep(ctx: any, p: any, legs: any, ground: any, f: any, cape: any): {
    y: any;
    p: any;
};
/**
 * Fábricas das versões de uma ação que termina parada (Aim, Block, Guard): `<nome>Walk` (laço), `Crouch<nome>` (parte do
 * Crouch e fica) e `Crouch<nome>Walk` (laço).
 *  - dur, pose(t): a ação em pé, como função; clipOf(nome): o clipe pronto (dele sai a pose mantida ao andar)
 *  - emit(nome, dur, fn, laço, semente): monta o clipe; lean: inclinação extra agachado; own: `Crouch<nome>` já existe
 *  - lift(chave): quanto a arma entra no chão naquela pose (m); agachado, o corpo desce só até onde ela cabe; steady: o que acompanha a pose mantida (corda, flecha)
 */
export function stanceClips(ctx: any, name: any, { dur, pose, clipOf, emit, lean, own, lift, steady }: {
    dur: any;
    pose: any;
    clipOf: any;
    emit: any;
    lean?: number;
    own?: boolean;
    lift?: any;
    steady?: {};
}): {
    [x: string]: (() => any) | (() => any) | (() => any);
};
export function kneeSlide(m: any, bend: any): number;
export function withImpact(c: any, t: any): any;
export namespace CROUCH {
    let lean: number;
    let head: number;
    let gunShift: number;
}
export function steadyStep(ctx: any): (f: any) => {
    PernaD: number[];
    PernaE: number[];
};
/** Quanto as posturas agachadas descem (fração da perna). */
export const LOW_STANCE: 0.48;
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
 * Chave de animação passada a `ctx.clip` (no humanoide, o osso raiz é o Quadril).
 */
export type ClipKey = import("guigo-voxel-rig").ClipKey;
/**
 * `ctx.clip(nome, duração, chaves, repete = true)`: `repete = false` marca um clipe de uma vez só
 * (`clip.userData.loop === false`: o jogo deve usar `LoopOnce` + `clampWhenFinished`).
 */
export type ClipBuilder = import("guigo-voxel-rig").ClipBuilder;
/**
 * Fábrica de clipes. Devolva uma função no lugar do clipe (`Nome: () => clip(…)`) para ele só ser criado no primeiro uso.
 */
export type ClipFactory = (ctx: ClipContext) => Record<string, THREE.AnimationClip | import("guigo-voxel-rig").LazyClip>;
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
export type ClipFactoryInfo = import("guigo-voxel-rig").ClipFactoryInfo;
import * as THREE from 'three';
