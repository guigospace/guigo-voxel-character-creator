/**
 * @typedef {object} ClipPreloader
 * @property {(values?: object, names?: string[]) => void} prepare cria e segura os clipes do corpo com estes valores
 *   trocados (rightWeapon, leftWeapon, top…); `names` substitui a lista de clipes nesta chamada
 * @property {(values?: object) => boolean} has este conjunto já foi preparado?
 * @property {() => void} release solta tudo (os clipes em uso por algum personagem continuam)
 */
/**
 * @param {object} config configuração do personagem
 * @param {{ cache?: true | import('./characterCache.js').CharacterCache, clips?: string[] }} [options] clips: nomes a
 *   preparar (padrão: todos os do pacote, bem mais demorado). Nomes que o corpo não tem são ignorados
 * @returns {ClipPreloader}
 */
export function createClipPreloader(config: object, { cache, clips }?: {
    cache?: true | import("./characterCache.js").CharacterCache;
    clips?: string[];
}): ClipPreloader;
export type ClipPreloader = {
    /**
     * cria e segura os clipes do corpo com estes valores
     * trocados (rightWeapon, leftWeapon, top…); `names` substitui a lista de clipes nesta chamada
     */
    prepare: (values?: object, names?: string[]) => void;
    /**
     * este conjunto já foi preparado?
     */
    has: (values?: object) => boolean;
    /**
     * solta tudo (os clipes em uso por algum personagem continuam)
     */
    release: () => void;
};
