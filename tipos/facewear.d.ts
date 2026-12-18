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
