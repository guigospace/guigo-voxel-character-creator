/** Libera o renderer interno e os alvos de render criados por este módulo (o `renderer` do chamador nunca é mexido). */
export function liberarRetratos(): void;
/**
 * Tira o retrato de um personagem e devolve um canvas (HTMLCanvasElement, ou OffscreenCanvas sem `document`).
 * Não altera o personagem. Precisa de WebGL.
 * @param {import('./personagem.js').Personagem | object} personagem o personagem (ou a configuração dele, que é criada e descartada)
 * @param {OpcoesRetrato} [opcoes]
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function retrato(personagem: import("./personagem.js").Personagem | object, opcoes?: OpcoesRetrato): HTMLCanvasElement | OffscreenCanvas;
/**
 * Como retrato(), mas devolve o PNG (use para o botão "Baixar retrato" ou para salvar em disco).
 * @param {import('./personagem.js').Personagem | object} personagem
 * @param {OpcoesRetrato} [opcoes]
 * @returns {Promise<Blob>}
 */
export function retratoPNG(personagem: import("./personagem.js").Personagem | object, opcoes?: OpcoesRetrato): Promise<Blob>;
/**
 * Tira vários retratos com um só renderer (e um só alvo de render).
 * Cada item é um personagem ou uma configuração (por exemplo de npcAleatorio()).
 * @param {Array<import('./personagem.js').Personagem | object>} lista
 * @param {OpcoesRetrato} [opcoes] valem para todos
 * @returns {Array<HTMLCanvasElement | OffscreenCanvas>}
 */
export function retratosEmLote(lista: Array<import("./personagem.js").Personagem | object>, opcoes?: OpcoesRetrato): Array<HTMLCanvasElement | OffscreenCanvas>;
export type OpcoesLuz = {
    /**
     * intensidade da luz hemisférica (padrão 1,4, como no criador)
     */
    ambiente?: number;
    /**
     * intensidade da luz principal, vinda de cima à frente e à direita (padrão 2,2)
     */
    sol?: number;
    /**
     * intensidade do contraluz azulado de trás (padrão 0,8)
     */
    contra?: number;
    /**
     * posição da luz principal (padrão [2, 4, 3])
     */
    direcao?: [number, number, number];
};
export type OpcoesRetrato = {
    /**
     * renderer a usar (padrão: um interno, reaproveitado)
     */
    renderer?: THREE.WebGLRenderer;
    /**
     * lado do retrato em pixels, sem a escala (padrão 128)
     */
    tamanho?: number;
    /**
     * ampliação inteira sem borrar, saída = tamanho × escala (padrão 1)
     */
    escala?: number;
    /**
     * cor de fundo (CSS, 0xRRGGBB ou Color); sem ela o fundo é transparente
     */
    fundo?: string | number | THREE.Color | null;
    /**
     * expressão do retrato, sem mudar a do personagem (padrão: a atual dele)
     */
    expressao?: string;
    /**
     * 'rosto' (cabeça inteira, padrão) ou 'busto' (cabeça e ombros)
     */
    enquadramento?: "rosto" | "busto";
    /**
     * giro horizontal da câmera em graus (padrão 0 = de frente; positivo mostra o lado esquerdo do personagem)
     */
    angulo?: number;
    /**
     * inclinação vertical da câmera em graus (padrão 0; positivo olha de cima)
     */
    inclinacao?: number;
    /**
     * iluminação ('plana' = só luz ambiente, sem sombreamento)
     */
    luz?: OpcoesLuz | "plana" | false;
    /**
     * folga em voxels em volta do enquadramento (padrão 1)
     */
    margem?: number;
    /**
     * altura máxima do enquadramento, em voxels acima da base da cabeça (padrão 24; Infinity = chapéu inteiro, mas o rosto encolhe)
     */
    alturaMax?: number;
    /**
     * true (padrão): pixels por voxel inteiros; false: ajusta o enquadramento exato (pode borrar)
     */
    nitido?: boolean;
    /**
     * false (padrão): escala fixa, igual para todos os personagens (janela de 24 voxels no
     * 'rosto' e 30 no 'busto'; o que passa sai do quadro). true: a janela se ajusta ao que a cabeça tem (cada retrato numa escala)
     */
    ajustar?: boolean;
    /**
     * true: devolve OffscreenCanvas (padrão: HTMLCanvasElement quando há `document`)
     */
    offscreen?: boolean;
};
import * as THREE from 'three';
