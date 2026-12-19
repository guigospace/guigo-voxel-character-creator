/**
 * Cria um personagem com níveis de detalhe. Aceita a mesma configuração de createCharacter.
 * @param {object} [input]
 * @param {LODOptions} [options]
 * @returns {CharacterWithLOD}
 */
export function createCharacterLOD(input?: object, options?: LODOptions): CharacterWithLOD;
export type LODOptions = import("guigo-voxel-rig").LODOptions;
export type CharacterLOD = import("guigo-voxel-rig").CharacterLOD;
export type CharacterWithLOD = import("./character.js").Character & {
    lod: CharacterLOD;
};
