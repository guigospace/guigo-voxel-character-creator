/**
 * Reduz cabelo, chapéu e acessórios em volta do rosto inteiro. Cada bloco f × f × f vira uma caixa da cor mais comum
 * nele (média daria uma cor por bloco e mais triângulos), do tamanho do que havia nele (uma camada fina continua fina), sem entrar na cabeça (nada fica no plano dela) nem passar
 * na frente de um ponto do rosto que estava descoberto. O que cobria o rosto (franja, óculos) continua cobrindo.
 * @param {Voxels} B
 * @param {number} f
 */
export function reduceHair(B: Voxels, f: number): Voxels;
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
import { Voxels } from 'guigo-voxel-engine';
