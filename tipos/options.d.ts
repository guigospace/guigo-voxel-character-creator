export function conjunto(nome: any, P: any, Q: any): {
    conjunto: any;
    superior: any;
    corSuperior1: any;
    corSuperior2: any;
    inferior: any;
    corInferior1: any;
    corInferior2: any;
    sapatos: any;
    corSapatos: any;
    luvas: any;
    corLuvas: any;
    cabeca: any;
    corCabeca1: any;
    corCabeca2: any;
    _cape: boolean;
    _quiver: boolean;
};
export function normalize(cfg: any): any;
export function measurements(cfg: any): {
    leg: number;
    torso: number;
    arm: number;
    tw: number;
    td: number;
    pw: number;
    pd: number;
    bw: number;
    bd: number;
};
export function randomConfig(seed?: number): any;
export namespace OPTIONS {
    let cabelos: string[][];
    let expressoes: string[][];
    let olhos: string[][];
    let sobrancelhas: string[][];
    let bocas: string[][];
    let superiores: string[][];
    let inferiores: string[][];
    let sapatos: string[][];
    let luvas: string[][];
    let cabecas: string[][];
    let conjuntos: string[][];
    let alturas: string[][];
    let larguras: string[][];
    let bustos: string[][];
    let acessorios: string[][];
}
export namespace PALETTES {
    export let pele: string[];
    export let cabelo: string[];
    let olhos_1: string[];
    export { olhos_1 as olhos };
    export let roupa: string[];
}
export namespace OUTFITS {
    namespace aventureira {
        export let P: string;
        export let Q: string;
        export let superior: string[];
        export let inferior: string[];
        let sapatos_1: string[];
        export { sapatos_1 as sapatos };
        let luvas_1: string[];
        export { luvas_1 as luvas };
        export let cabeca: string[];
        export let capa: boolean;
    }
    namespace campones {
        let P_1: string;
        export { P_1 as P };
        let Q_1: string;
        export { Q_1 as Q };
        let superior_1: string[];
        export { superior_1 as superior };
        let inferior_1: string[];
        export { inferior_1 as inferior };
        let sapatos_2: string[];
        export { sapatos_2 as sapatos };
        let luvas_2: string[];
        export { luvas_2 as luvas };
        let cabeca_1: string[];
        export { cabeca_1 as cabeca };
    }
    namespace cavaleiro {
        let P_2: string;
        export { P_2 as P };
        let Q_2: string;
        export { Q_2 as Q };
        let superior_2: string[];
        export { superior_2 as superior };
        let inferior_2: string[];
        export { inferior_2 as inferior };
        let sapatos_3: string[];
        export { sapatos_3 as sapatos };
        let luvas_3: string[];
        export { luvas_3 as luvas };
        let cabeca_2: string[];
        export { cabeca_2 as cabeca };
    }
    namespace mago {
        let P_3: string;
        export { P_3 as P };
        let Q_3: string;
        export { Q_3 as Q };
        let superior_3: string[];
        export { superior_3 as superior };
        let inferior_3: string[];
        export { inferior_3 as inferior };
        let sapatos_4: string[];
        export { sapatos_4 as sapatos };
        let luvas_4: string[];
        export { luvas_4 as luvas };
        let cabeca_3: string[];
        export { cabeca_3 as cabeca };
    }
    namespace ladino {
        let P_4: string;
        export { P_4 as P };
        let Q_4: string;
        export { Q_4 as Q };
        let superior_4: string[];
        export { superior_4 as superior };
        let inferior_4: string[];
        export { inferior_4 as inferior };
        let sapatos_5: string[];
        export { sapatos_5 as sapatos };
        let luvas_5: string[];
        export { luvas_5 as luvas };
        let cabeca_4: string[];
        export { cabeca_4 as cabeca };
    }
    namespace vestido {
        let P_5: string;
        export { P_5 as P };
        let Q_5: string;
        export { Q_5 as Q };
        let superior_5: string[];
        export { superior_5 as superior };
        let inferior_5: string[];
        export { inferior_5 as inferior };
        let sapatos_6: string[];
        export { sapatos_6 as sapatos };
        let luvas_6: string[];
        export { luvas_6 as luvas };
        let cabeca_5: string[];
        export { cabeca_5 as cabeca };
    }
    namespace barbaro {
        let P_6: string;
        export { P_6 as P };
        let Q_6: string;
        export { Q_6 as Q };
        let superior_6: string[];
        export { superior_6 as superior };
        let inferior_6: string[];
        export { inferior_6 as inferior };
        let sapatos_7: string[];
        export { sapatos_7 as sapatos };
        let luvas_7: string[];
        export { luvas_7 as luvas };
        let cabeca_6: string[];
        export { cabeca_6 as cabeca };
    }
    namespace clerigo {
        let P_7: string;
        export { P_7 as P };
        let Q_7: string;
        export { Q_7 as Q };
        let superior_7: string[];
        export { superior_7 as superior };
        let inferior_7: string[];
        export { inferior_7 as inferior };
        let sapatos_8: string[];
        export { sapatos_8 as sapatos };
        let luvas_8: string[];
        export { luvas_8 as luvas };
        let cabeca_7: string[];
        export { cabeca_7 as cabeca };
    }
    namespace nobre {
        let P_8: string;
        export { P_8 as P };
        let Q_8: string;
        export { Q_8 as Q };
        let superior_8: string[];
        export { superior_8 as superior };
        let inferior_8: string[];
        export { inferior_8 as inferior };
        let sapatos_9: string[];
        export { sapatos_9 as sapatos };
        let luvas_9: string[];
        export { luvas_9 as luvas };
        let cabeca_8: string[];
        export { cabeca_8 as cabeca };
    }
    namespace cacador {
        let P_9: string;
        export { P_9 as P };
        let Q_9: string;
        export { Q_9 as Q };
        let superior_9: string[];
        export { superior_9 as superior };
        let inferior_9: string[];
        export { inferior_9 as inferior };
        let sapatos_10: string[];
        export { sapatos_10 as sapatos };
        let luvas_10: string[];
        export { luvas_10 as luvas };
        let cabeca_9: string[];
        export { cabeca_9 as cabeca };
        export let aljava: boolean;
    }
    namespace gotica {
        let P_10: string;
        export { P_10 as P };
        let Q_10: string;
        export { Q_10 as Q };
        let superior_10: string[];
        export { superior_10 as superior };
        let inferior_10: string[];
        export { inferior_10 as inferior };
        let sapatos_11: string[];
        export { sapatos_11 as sapatos };
        let luvas_11: string[];
        export { luvas_11 as luvas };
        let cabeca_10: string[];
        export { cabeca_10 as cabeca };
    }
}
export const DEFAULT_CONFIG: {
    acessorios: any[];
    conjunto: any;
    superior: any;
    corSuperior1: any;
    corSuperior2: any;
    inferior: any;
    corInferior1: any;
    corInferior2: any;
    sapatos: any;
    corSapatos: any;
    luvas: any;
    corLuvas: any;
    cabeca: any;
    corCabeca1: any;
    corCabeca2: any;
    _cape: boolean;
    _quiver: boolean;
    armaD: string;
    armaE: string;
    arquetipoD: string;
    arquetipoE: string;
    corArmaD1: string;
    corArmaD2: string;
    corArmaE1: string;
    corArmaE2: string;
    nome: string;
    altura: string;
    largura: string;
    seios: boolean;
    busto: string;
    pele: string;
    cabelo: string;
    corCabelo: string;
    expressao: string;
    olhos: string;
    corOlhos: string;
    sobrancelha: string;
    boca: string;
    rubor: boolean;
    corAcessorio: string;
    sardas: boolean;
    cicatriz: string;
    pinturaFacial: string;
    corPintura: string;
};
export namespace RACES {
    namespace humano {
        let nome: string;
        namespace config {
            let acessorios_1: any[];
            export { acessorios_1 as acessorios };
            export { nome as conjunto };
            let superior_11: any;
            export { superior_11 as superior };
            export let corSuperior1: any;
            export let corSuperior2: any;
            let inferior_11: any;
            export { inferior_11 as inferior };
            export let corInferior1: any;
            export let corInferior2: any;
            let sapatos_12: any;
            export { sapatos_12 as sapatos };
            export let corSapatos: any;
            let luvas_12: any;
            export { luvas_12 as luvas };
            export let corLuvas: any;
            let cabeca_11: any;
            export { cabeca_11 as cabeca };
            export let corCabeca1: any;
            export let corCabeca2: any;
            export let _cape: boolean;
            export let _quiver: boolean;
            export let altura: string;
            export let largura: string;
            let pele_1: string;
            export { pele_1 as pele };
        }
    }
    namespace elfo {
        let nome_1: string;
        export { nome_1 as nome };
        export namespace config_1 {
            let altura_1: string;
            export { altura_1 as altura };
            let largura_1: string;
            export { largura_1 as largura };
            let pele_2: string;
            export { pele_2 as pele };
            let cabelo_1: string;
            export { cabelo_1 as cabelo };
            export let corCabelo: string;
            let olhos_2: string;
            export { olhos_2 as olhos };
            export let corOlhos: string;
            export let sobrancelha: string;
        }
        export { config_1 as config };
    }
    namespace fada {
        let nome_2: string;
        export { nome_2 as nome };
        export namespace config_2 {
            let altura_2: string;
            export { altura_2 as altura };
            let largura_2: string;
            export { largura_2 as largura };
            let pele_3: string;
            export { pele_3 as pele };
            let cabelo_2: string;
            export { cabelo_2 as cabelo };
            let corCabelo_1: string;
            export { corCabelo_1 as corCabelo };
            let olhos_3: string;
            export { olhos_3 as olhos };
            let corOlhos_1: string;
            export { corOlhos_1 as corOlhos };
            export let expressao: string;
            export let corAcessorio: string;
        }
        export { config_2 as config };
    }
    namespace orc {
        let nome_3: string;
        export { nome_3 as nome };
        export namespace config_3 {
            let altura_3: string;
            export { altura_3 as altura };
            let largura_3: string;
            export { largura_3 as largura };
            export let seios: boolean;
            let pele_4: string;
            export { pele_4 as pele };
            let cabelo_3: string;
            export { cabelo_3 as cabelo };
            let corCabelo_2: string;
            export { corCabelo_2 as corCabelo };
            let olhos_4: string;
            export { olhos_4 as olhos };
            let corOlhos_2: string;
            export { corOlhos_2 as corOlhos };
            let sobrancelha_1: string;
            export { sobrancelha_1 as sobrancelha };
            let expressao_1: string;
            export { expressao_1 as expressao };
            export let boca: string;
            export let rubor: boolean;
        }
        export { config_3 as config };
    }
    namespace felino {
        let nome_4: string;
        export { nome_4 as nome };
        export namespace config_4 {
            let altura_4: string;
            export { altura_4 as altura };
            let largura_4: string;
            export { largura_4 as largura };
            let pele_5: string;
            export { pele_5 as pele };
            let cabelo_4: string;
            export { cabelo_4 as cabelo };
            let corCabelo_3: string;
            export { corCabelo_3 as corCabelo };
            let olhos_5: string;
            export { olhos_5 as olhos };
            let corOlhos_3: string;
            export { corOlhos_3 as corOlhos };
            let boca_1: string;
            export { boca_1 as boca };
        }
        export { config_4 as config };
    }
    namespace anao {
        let nome_5: string;
        export { nome_5 as nome };
        export namespace config_5 {
            let altura_5: string;
            export { altura_5 as altura };
            let largura_5: string;
            export { largura_5 as largura };
            let seios_1: boolean;
            export { seios_1 as seios };
            let pele_6: string;
            export { pele_6 as pele };
            let cabelo_5: string;
            export { cabelo_5 as cabelo };
            let corCabelo_4: string;
            export { corCabelo_4 as corCabelo };
            let olhos_6: string;
            export { olhos_6 as olhos };
            let corOlhos_4: string;
            export { corOlhos_4 as corOlhos };
            let sobrancelha_2: string;
            export { sobrancelha_2 as sobrancelha };
            let boca_2: string;
            export { boca_2 as boca };
            let rubor_1: boolean;
            export { rubor_1 as rubor };
        }
        export { config_5 as config };
    }
    namespace demonio {
        let nome_6: string;
        export { nome_6 as nome };
        export namespace config_6 {
            let altura_6: string;
            export { altura_6 as altura };
            let largura_6: string;
            export { largura_6 as largura };
            let pele_7: string;
            export { pele_7 as pele };
            let cabelo_6: string;
            export { cabelo_6 as cabelo };
            let corCabelo_5: string;
            export { corCabelo_5 as corCabelo };
            let olhos_7: string;
            export { olhos_7 as olhos };
            let corOlhos_5: string;
            export { corOlhos_5 as corOlhos };
            let sobrancelha_3: string;
            export { sobrancelha_3 as sobrancelha };
            let boca_3: string;
            export { boca_3 as boca };
            let corAcessorio_1: string;
            export { corAcessorio_1 as corAcessorio };
        }
        export { config_6 as config };
    }
}
export function indexOf(list: any, v: any): number;
export const EXCLUDED_FROM_RANDOM: Set<string>;
export namespace CHARACTERS {
    namespace femmeSoule {
        let nome_7: string;
        export { nome_7 as nome };
        let config_7: {
            acessorios: any[];
            conjunto: any;
            superior: any;
            corSuperior1: any;
            corSuperior2: any;
            inferior: any;
            corInferior1: any;
            corInferior2: any;
            sapatos: any;
            corSapatos: any;
            luvas: any;
            corLuvas: any;
            cabeca: any;
            corCabeca1: any;
            corCabeca2: any;
            _cape: boolean;
            _quiver: boolean;
            nome: string;
            altura: string;
            largura: string;
            seios: boolean;
            busto: string;
            pele: string;
            cabelo: string;
            corCabelo: string;
            corCabelo2: string;
            corMecha: string;
            expressao: string;
            olhos: string;
            corOlhos: string;
            corOlhos2: string;
            sobrancelha: string;
            boca: string;
            rubor: boolean;
            corAcessorio: string;
            corAcessorio2: string;
            armaD: string;
            armaE: string;
            arquetipoD: string;
            arquetipoE: string;
            corArmaD1: string;
            corArmaD2: string;
            corArmaE1: string;
            corArmaE2: string;
            sardas: boolean;
            cicatriz: string;
            pinturaFacial: string;
            corPintura: string;
        };
        export { config_7 as config };
    }
}
