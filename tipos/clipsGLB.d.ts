/**
 * @typedef {object} LoadClipsOptions
 * @property {{ group: import('three').Object3D }} [character] Personagem de destino: as trilhas de ossos que ele não tem são descartadas (com aviso). Sem ele, vale a lista de ossos do pacote.
 *   Com saia em painéis, os clipes que não animam os painéis (SaiaF/T/D/E) ganham as trilhas derivadas das pernas (addSkirtTracks).
 * @property {(message: string) => void} [onWarning] Recebe cada aviso (padrão: `console.warn`).
 * @property {boolean} [loop=true] Valor de `clip.userData.loop` dos clipes lidos que não o definem (`false` = toca uma vez).
 */
/**
 * Lê os clipes de um GLB. Cada trilha é ligada a um osso pelo nome (`Osso.quaternion`, `Quadril.position`…);
 * trilhas de ossos inexistentes são descartadas com aviso, e clipes que ficam sem trilhas são omitidos.
 * Os valores do GLB são usados como estão: posição do Quadril em metros absolutos (o repouso é `m.leg * 0.025`),
 * então o GLB deve ter sido feito para um corpo da mesma altura.
 *
 * @param {ArrayBuffer | ArrayBufferView | string} source conteúdo do GLB ou URL
 * @param {LoadClipsOptions} [options]
 * @returns {Promise<Record<string, import('three').AnimationClip>>} clipes por nome (use `character.addClip` para cada um)
 */
export function loadClipsFromGLB(source: ArrayBuffer | ArrayBufferView | string, { character, onWarning, loop }?: LoadClipsOptions): Promise<Record<string, import("three").AnimationClip>>;
export type LoadClipsOptions = {
    /**
     * Personagem de destino: as trilhas de ossos que ele não tem são descartadas (com aviso). Sem ele, vale a lista de ossos do pacote.
     * Com saia em painéis, os clipes que não animam os painéis (SaiaF/T/D/E) ganham as trilhas derivadas das pernas (addSkirtTracks).
     */
    character?: {
        group: import("three").Object3D;
    };
    /**
     * Recebe cada aviso (padrão: `console.warn`).
     */
    onWarning?: (message: string) => void;
    /**
     * Valor de `clip.userData.loop` dos clipes lidos que não o definem (`false` = toca uma vez).
     */
    loop?: boolean;
};
