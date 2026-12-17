export function resolver(nome: any, cfg: any): number[];
export namespace BASE {
    let C: string;
    let Cd: string;
    let M: string;
    let Md: string;
    let O: string;
    let escuro: string;
    let branco: string;
    let pelo: string;
    let preto: string;
    let cinzaClaro: string;
    let costura: string;
}
export namespace SUPERIORES {
    export namespace tunica {
        let camisa: string;
        let colete: string;
        let gola: string;
        let mangas: string;
        let manga: string;
        let ombreiras: (string | number)[];
    }
    export namespace camisa_1 {
        let camisa_2: string;
        export { camisa_2 as camisa };
        let mangas_1: string;
        export { mangas_1 as mangas };
        let manga_1: string;
        export { manga_1 as manga };
        let gola_1: string;
        export { gola_1 as gola };
    }
    export { camisa_1 as camisa };
    export namespace regata {
        let camisa_3: string;
        export { camisa_3 as camisa };
        let mangas_2: string;
        export { mangas_2 as mangas };
        export let decote: boolean;
    }
    export namespace armadura {
        let camisa_4: string;
        export { camisa_4 as camisa };
        export let peitoral: boolean;
        export let tabardo: string;
        export let emblema: string;
        let mangas_3: string;
        export { mangas_3 as mangas };
        let manga_2: string;
        export { manga_2 as manga };
        let ombreiras_1: (string | number)[];
        export { ombreiras_1 as ombreiras };
    }
    export namespace robe {
        let camisa_5: string;
        export { camisa_5 as camisa };
        let gola_2: string;
        export { gola_2 as gola };
        let mangas_4: string;
        export { mangas_4 as mangas };
        let manga_3: string;
        export { manga_3 as manga };
        export let punho: string;
        export let mangaLarga: boolean;
    }
    export namespace gibao {
        let camisa_6: string;
        export { camisa_6 as camisa };
        export let alcas: string;
        let mangas_5: string;
        export { mangas_5 as mangas };
        let manga_4: string;
        export { manga_4 as manga };
        export let cachecol: string;
    }
    export namespace espartilho {
        let camisa_7: string;
        export { camisa_7 as camisa };
        export let corset: string;
        let mangas_6: string;
        export { mangas_6 as mangas };
        let manga_5: string;
        export { manga_5 as manga };
        export let bufante: boolean;
    }
    export namespace peles {
        let camisa_8: string;
        export { camisa_8 as camisa };
        export let faixaSeios: string;
        let mangas_7: string;
        export { mangas_7 as mangas };
        let ombreiras_2: (string | number | boolean)[];
        export { ombreiras_2 as ombreiras };
    }
    export namespace tabardo_1 {
        let camisa_9: string;
        export { camisa_9 as camisa };
        let tabardo_2: string;
        export { tabardo_2 as tabardo };
        let emblema_1: string;
        export { emblema_1 as emblema };
        let mangas_8: string;
        export { mangas_8 as mangas };
        let manga_6: string;
        export { manga_6 as manga };
    }
    export { tabardo_1 as tabardo };
    export namespace nobre {
        let camisa_10: string;
        export { camisa_10 as camisa };
        export let botoes: string;
        let mangas_9: string;
        export { mangas_9 as mangas };
        let manga_7: string;
        export { manga_7 as manga };
        export let listras: string;
        export let golaAlta: string;
    }
    export namespace manto {
        let camisa_11: string;
        export { camisa_11 as camisa };
        let manto_1: string;
        export { manto_1 as manto };
        let mangas_10: string;
        export { mangas_10 as mangas };
        let manga_8: string;
        export { manga_8 as manga };
    }
    export namespace gotico {
        let camisa_12: string;
        export { camisa_12 as camisa };
        export let blusa: string;
        export let cinta: string;
        export let cruz: string;
        export let laco: string;
        export let sino: string;
        let golaAlta_1: string;
        export { golaAlta_1 as golaAlta };
        export let costuras: string;
        let mangas_11: string;
        export { mangas_11 as mangas };
        let manga_9: string;
        export { manga_9 as manga };
        let bufante_1: boolean;
        export { bufante_1 as bufante };
        let punho_1: string;
        export { punho_1 as punho };
        export let punhoGrande: boolean;
    }
}
export namespace INFERIORES {
    export namespace calca {
        let calca_1: string;
        export { calca_1 as calca };
        export let cinto: string;
        export let fivela: string;
    }
    export namespace bermuda {
        let calca_2: string;
        export { calca_2 as calca };
        export let calcaAte: number;
        let cinto_1: string;
        export { cinto_1 as cinto };
        let fivela_1: string;
        export { fivela_1 as fivela };
    }
    export namespace saiaCurta {
        let calca_3: string;
        export { calca_3 as calca };
        export let saia: (string | number)[];
        let cinto_2: string;
        export { cinto_2 as cinto };
        let fivela_2: string;
        export { fivela_2 as fivela };
    }
    export namespace saiaLonga {
        let calca_4: string;
        export { calca_4 as calca };
        let saia_1: (string | number)[];
        export { saia_1 as saia };
        let cinto_3: string;
        export { cinto_3 as cinto };
    }
    export namespace tanga {
        let calca_5: string;
        export { calca_5 as calca };
        let saia_2: (string | number)[];
        export { saia_2 as saia };
        let cinto_4: string;
        export { cinto_4 as cinto };
        let fivela_3: string;
        export { fivela_3 as fivela };
        export let fivelaGrande: boolean;
    }
    export namespace armadura_1 {
        let calca_6: string;
        export { calca_6 as calca };
        let saia_3: (string | number)[];
        export { saia_3 as saia };
        let cinto_5: string;
        export { cinto_5 as cinto };
        let fivela_4: string;
        export { fivela_4 as fivela };
    }
    export { armadura_1 as armadura };
    export namespace babados {
        let calca_7: string;
        export { calca_7 as calca };
        export let meiaAte: number;
        export let canela: string;
        export let canelaAte: number;
        export let costuraPerna: string;
        let saia_4: (string | number)[];
        export { saia_4 as saia };
        export let saiaRodada: boolean;
        export let avental: string;
    }
}
export namespace SAPATOS {
    namespace botas {
        let botas_1: (string | number)[];
        export { botas_1 as botas };
    }
    namespace botasAltas {
        let botas_2: (string | number)[];
        export { botas_2 as botas };
    }
    namespace sapatos {
        let botas_3: (string | number)[];
        export { botas_3 as botas };
    }
    namespace botasMetal {
        let botas_4: (string | number)[];
        export { botas_4 as botas };
    }
    namespace botasPelo {
        let botas_5: (string | number)[];
        export { botas_5 as botas };
    }
    namespace descalco {
        let descalco_1: boolean;
        export { descalco_1 as descalco };
    }
    namespace salto {
        let botas_6: (string | number)[];
        export { botas_6 as botas };
        let salto_1: boolean;
        export { salto_1 as salto };
    }
}
export namespace LUVAS {
    let nenhuma: {};
    namespace couro {
        let luvas: string;
        let punhoLuva: boolean;
    }
    namespace metal {
        let luvas_1: string;
        export { luvas_1 as luvas };
        let punhoLuva_1: boolean;
        export { punhoLuva_1 as punhoLuva };
        export let luvaGrande: boolean;
    }
    namespace bracadeiras {
        let bracadeira: string;
    }
    namespace longas {
        let luvas_2: string;
        export { luvas_2 as luvas };
        export let luvaLonga: boolean;
    }
}
