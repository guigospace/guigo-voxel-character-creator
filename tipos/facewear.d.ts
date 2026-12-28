/** Desenha um lado da armação. side -1 = olho direito (x -8..-2), +1 = esquerdo (espelho). */
export function lensFrame(V: any, rows: any, s: any, frame: any, lens: any, rim: any): void;
/** Haste: da lateral da armação até a frente da orelha (y = 7). Por fora do cabelo, se houver. */
export function temple(V: any, s: any, frame: any, y?: number, z0?: number): void;
/** Chapéus que escondem os óculos (cobrem as laterais do rosto). */
export const GLASSES_HIDDEN_BY: Set<string>;
/** Camada dos óculos: uma à frente do rosto (o rosto é o plano z = 7). */
export const GLASSES_Z: 8;
export namespace GLASSES {
    function round({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
    function square({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
    function halfMoon({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
    function sun({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
    function monocle({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
    function eyepatch({ voxels: V, color1: frame }: {
        voxels: any;
        color1: any;
    }): void;
}
export namespace EARRINGS {
    function hoop({ voxels: V, side: s, cfg, skin, color1: c }: {
        voxels: any;
        side: any;
        cfg: any;
        skin: any;
        color1: any;
    }): void;
    function stud({ voxels: V, side: s, cfg, skin, color1: c }: {
        voxels: any;
        side: any;
        cfg: any;
        skin: any;
        color1: any;
    }): void;
    function drop({ voxels: V, side: s, cfg, skin, color1: c }: {
        voxels: any;
        side: any;
        cfg: any;
        skin: any;
        color1: any;
    }): void;
    function many({ voxels: V, side: s, cfg, skin, color1: c }: {
        voxels: any;
        side: any;
        cfg: any;
        skin: any;
        color1: any;
    }): void;
}
export const GLASSES_DEFAULT_COLOR: "2B2B33";
export const EARRINGS_DEFAULT_COLOR: "C9A227";
