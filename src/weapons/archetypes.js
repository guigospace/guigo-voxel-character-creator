// weapons/archetypes.js — os arquétipos de arma vivem no rig (guigo-voxel-rig): o "molde" de cada tipo de arma e a
// pose dele em cada tipo de encaixe. Os 10 básicos valem para o encaixe de mão ('hand'); no humanoide, o encaixe de
// mão fica no centro do punho (meio voxel além de userData.hand do antebraço, nos três eixos: assim nenhuma face da
// arma fica no mesmo plano de uma face do braço). Veja guigo-voxel-rig/src/archetypes.js.
//
// As animações de cada arquétipo são testadas (testes/colisao_armas.mjs) com a arma básica desenhada, que deve ficar
// a ≥ 1 voxel de cabeça, cabelo, chapéu, tronco e pernas; o envelope inteiro é medido só como aviso.
export { ARCHETYPES, ARCHETYPE_IDS, archetype, mountForSide, registerArchetype, setArchetypePose, canMount, archetypeSocketTypes, validateArchetype } from 'guigo-voxel-rig/archetypes';

/** @typedef {import('guigo-voxel-rig').Archetype} Archetype */
/** @typedef {import('guigo-voxel-rig').SocketPose} SocketPose */
