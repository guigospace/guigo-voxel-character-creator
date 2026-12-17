/** Libera o renderer interno e os alvos de render criados por este módulo (o `renderer` do chamador nunca é mexido). */
export function disposePortraits(): void;
/**
 * Tira o retrato de um personagem e devolve um canvas (HTMLCanvasElement, ou OffscreenCanvas sem `document`).
 * Não altera o personagem. Precisa de WebGL.
 * @param {import('./character.js').Character | object} character o personagem (ou a configuração dele, que é criada e descartada)
 * @param {PortraitOptions} [options]
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function portrait(character: import("./character.js").Character | object, options?: PortraitOptions): HTMLCanvasElement | OffscreenCanvas;
/**
 * Como retrato(), mas devolve o PNG (use para o botão "Baixar retrato" ou para salvar em disco).
 * @param {import('./character.js').Character | object} character
 * @param {PortraitOptions} [options]
 * @returns {Promise<Blob>}
 */
export function portraitPNG(character: import("./character.js").Character | object, options?: PortraitOptions): Promise<Blob>;
/**
 * Tira vários retratos com um só renderer (e um só alvo de render).
 * Cada item é um personagem ou uma configuração (por exemplo de npcAleatorio()).
 * @param {Array<import('./character.js').Character | object>} list
 * @param {PortraitOptions} [options] valem para todos
 * @returns {Array<HTMLCanvasElement | OffscreenCanvas>}
 */
export function portraitBatch(list: Array<import("./character.js").Character | object>, options?: PortraitOptions): Array<HTMLCanvasElement | OffscreenCanvas>;
export type LightOptions = {
    /**
     * intensidade da luz hemisférica (padrão 1,4, como no criador)
     */
    ambient?: number;
    /**
     * intensidade da luz principal, vinda de cima à frente e à direita (padrão 2,2)
     */
    sun?: number;
    /**
     * intensidade do contraluz azulado de trás (padrão 0,8)
     */
    backlight?: number;
    /**
     * posição da luz principal (padrão [2, 4, 3])
     */
    direction?: [number, number, number];
};
export type PortraitOptions = {
    /**
     * renderer a usar (padrão: um interno, reaproveitado)
     */
    renderer?: THREE.WebGLRenderer;
    /**
     * lado do retrato em pixels, sem a escala (padrão 128)
     */
    size?: number;
    /**
     * ampliação inteira sem borrar, saída = size × scale (padrão 1)
     */
    scale?: number;
    /**
     * cor de fundo (CSS, 0xRRGGBB ou Color); sem ela o fundo é transparente
     */
    background?: string | number | THREE.Color | null;
    /**
     * expressão do retrato, sem mudar a do personagem (padrão: a atual dele)
     */
    expressao?: string;
    /**
     * 'face' (cabeça inteira, padrão) ou 'bust' (cabeça e ombros)
     */
    framing?: "face" | "bust";
    /**
     * giro horizontal da câmera em graus (padrão 0 = de frente; positivo mostra o lado esquerdo do personagem)
     */
    yaw?: number;
    /**
     * inclinação vertical da câmera em graus (padrão 0; positivo olha de cima)
     */
    pitch?: number;
    /**
     * iluminação ('flat' = só luz ambiente, sem sombreamento)
     */
    light?: LightOptions | "flat" | false;
    /**
     * folga em voxels em volta do enquadramento (padrão 1)
     */
    margin?: number;
    /**
     * altura máxima do enquadramento, em voxels acima da base da cabeça (padrão 24; Infinity = chapéu inteiro, mas o rosto encolhe)
     */
    maxHeight?: number;
    /**
     * true (padrão): pixels por voxel inteiros; false: ajusta o enquadramento exato (pode borrar)
     */
    crisp?: boolean;
    /**
     * false (padrão): escala fixa, igual para todos os personagens (janela de 24 voxels no
     * 'face' e 30 no 'bust'; o que passa sai do quadro). true: a janela se ajusta ao que a cabeça tem (cada retrato numa escala)
     */
    fit?: boolean;
    /**
     * true: devolve OffscreenCanvas (padrão: HTMLCanvasElement quando há `document`)
     */
    offscreen?: boolean;
};
import * as THREE from 'three';
