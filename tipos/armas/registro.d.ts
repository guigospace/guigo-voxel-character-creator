/**
 * Pontos da arma (padrão do arquétipo + os da definição), em voxels.
 * @param {DefinicaoArma} def
 * @returns {Record<string, Vec3>}
 */
export function pontosDaArma(def: DefinicaoArma): Record<string, Vec3>;
/**
 * Confere se uma definição segue o arquétipo. Devolve a lista de erros (vazia = válida).
 * Erros: arquétipo inexistente, construir ausente ou sem voxels, voxels fora do envelope,
 * nenhum voxel na pegada (e na pegada secundária das armas de duas mãos), pontos fora do envelope.
 * @param {DefinicaoArma} def
 * @returns {string[]}
 */
export function validarArma(def: DefinicaoArma): string[];
/**
 * Valida e registra uma arma; ela passa a aparecer em listarArmas() (e nas opções do criador).
 * Uma arma com o mesmo id substitui a anterior. Lança um erro com a lista de problemas se for inválida.
 * @param {DefinicaoArma} def
 * @returns {DefinicaoArma}
 */
export function registrarArma(def: DefinicaoArma): DefinicaoArma;
/**
 * Armas registradas (todas ou de um arquétipo), na ordem de registro.
 * @param {string} [idArquetipo]
 * @returns {Array<{ id: string, nome: string, arquetipo: string, maos: string }>}
 */
export function listarArmas(idArquetipo?: string): Array<{
    id: string;
    nome: string;
    arquetipo: string;
    maos: string;
}>;
/**
 * Definição registrada (ou undefined).
 * @param {string} id
 * @returns {DefinicaoArma | undefined}
 */
export function definicaoArma(id: string): DefinicaoArma | undefined;
/**
 * Cria a malha de uma arma registrada, sozinha (para mostrar no chão, "pegar item", ou prender numa mão).
 * A malha está no sistema de encaixe (origem no centro da pegada, 1 voxel = 2,5 cm).
 * @param {string} id
 * @param {OpcoesArma} [opcoes]
 * @returns {{ malha: THREE.Mesh, pontos: Record<string, THREE.Vector3> }} pontos em metros, locais à malha
 */
export function criarArma(id: string, opcoes?: OpcoesArma): {
    malha: THREE.Mesh;
    pontos: Record<string, THREE.Vector3>;
};
/**
 * Completa os campos de arma de uma configuração e aplica o fallback: arma personalizada não
 * registrada → a arma básica do mesmo arquétipo (o arquétipo vai salvo em arquetipoD/E), com aviso.
 * O arquétipo salvo é atualizado a partir da arma registrada. Não altera a entrada.
 * @param {object} cfg configuração (pode ser antiga, sem campos de arma)
 * @param {string[]} [avisos] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object} cópia de cfg com armaD, armaE, arquetipoD, arquetipoE, corArmaD1/2, corArmaE1/2
 */
export function normalizarArmas(cfg?: object, avisos?: string[]): object;
/**
 * Decide o que vai em cada mão: { D: { def, arquetipo } | null, E: … }. Arma de duas mãos vai na
 * direita e a outra arma é ignorada; o arco vai na esquerda e também ocupa a direita (que puxa a corda). Uma arma posta na mão errada (ex.: escudo em
 * armaD) passa para a mão permitida se ela estiver livre; senão é ignorada, com aviso.
 * @param {object} cfg
 * @param {string[]} [avisos]
 * @returns {{ D: { def: DefinicaoArma, arquetipo: Arquetipo } | null, E: { def: DefinicaoArma, arquetipo: Arquetipo } | null }}
 */
export function armasDasMaos(cfg: object, avisos?: string[]): {
    D: {
        def: DefinicaoArma;
        arquetipo: Arquetipo;
    } | null;
    E: {
        def: DefinicaoArma;
        arquetipo: Arquetipo;
    } | null;
};
/**
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.mao.
 * @param {THREE.Object3D} antebraco
 * @returns {THREE.Vector3}
 */
export function centroDoPunho(antebraco: THREE.Object3D): THREE.Vector3;
/**
 * Rotação fixa da malha da arma dentro do osso ArmaD/ArmaE (eixos do encaixe do arquétipo).
 * @param {Arquetipo} a
 * @param {'direita' | 'esquerda'} lado
 * @returns {THREE.Quaternion}
 */
export function quaternionEncaixe(a: Arquetipo, lado: "direita" | "esquerda"): THREE.Quaternion;
/**
 * Prende as armas da configuração nos antebraços (sem refazer os clipes). Tira as armas anteriores.
 * Use antes de criarClipes (é o que a montagem do personagem deve fazer).
 * @param {THREE.Object3D} grupo raiz do personagem
 * @param {object} cfg configuração com armaD/armaE…
 * @param {{ assar?: number, avisos?: string[] }} [opcoes]
 * @returns {{ D: THREE.Mesh | null, E: THREE.Mesh | null }} malhas presas
 */
export function prenderArmas(grupo: THREE.Object3D, cfg: object, { assar, avisos }?: {
    assar?: number;
    avisos?: string[];
}): {
    D: THREE.Mesh | null;
    E: THREE.Mesh | null;
};
/**
 * Prende as armas num personagem já criado e refaz os clipes (com as animações de arma).
 * Devolve o mesmo personagem, com `armas` ({ D, E }: malhas) e config atualizada.
 * @template {{ grupo: THREE.Object3D, medidas: object, config: object, clipes: Record<string, THREE.AnimationClip> }} P
 * @param {P} personagem
 * @param {object} [cfg] campos de arma (padrão: os da própria configuração do personagem)
 * @param {{ assar?: number, avisos?: string[] }} [opcoes]
 * @returns {P & { armas: { D: THREE.Mesh | null, E: THREE.Mesh | null } }}
 */
export function equiparArmas<P extends {
    grupo: THREE.Object3D;
    medidas: object;
    config: object;
    clipes: Record<string, THREE.AnimationClip>;
}>(personagem: P, cfg?: object, opcoes?: {
    assar?: number;
    avisos?: string[];
}): P & {
    armas: {
        D: THREE.Mesh | null;
        E: THREE.Mesh | null;
    };
};
export namespace PADRAO_ARMAS {
    let armaD: string;
    let armaE: string;
    let arquetipoD: string;
    let arquetipoE: string;
    let corArmaD1: string;
    let corArmaD2: string;
    let corArmaE1: string;
    let corArmaE2: string;
}
export type Arquetipo = import("./arquetipos.js").Arquetipo;
export type Vec3 = [number, number, number];
export type OpcoesArma = {
    /**
     * metal / lâmina / madeira principal (hex sem #); vazio = cor padrão da arma
     */
    cor1?: string;
    /**
     * detalhe / empunhadura
     */
    cor2?: string;
    /**
     * para variações determinísticas
     */
    semente?: number;
    /**
     * variação de cor gravada nos vértices (para exportar GLB)
     */
    assar?: number;
};
export type DefinicaoArma = {
    /**
     * ex.: 'espadaFlamejante'
     */
    id: string;
    /**
     * ex.: 'espada2M' (define encaixe, mãos, envelope e animações)
     */
    arquetipo: string;
    /**
     * texto da interface
     */
    nome: string;
    /**
     * voxels no sistema de encaixe
     */
    construir: (opcoes: {
        cor1: string;
        cor2: string;
        semente: number;
    }) => {
        voxels: Voxels;
    };
    /**
     * cores padrão [cor1, cor2]
     */
    cores?: [string, string];
    /**
     * sobrescreve/acrescenta pontos do arquétipo (voxels)
     */
    pontos?: Record<string, Vec3>;
    /**
     * ex.: userData para efeitos do jogo
     */
    aoCriar?: (malha: THREE.Mesh) => void;
};
import * as THREE from 'three';
import { Voxels } from 'guigo-voxel-engine';
