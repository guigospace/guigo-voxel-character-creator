/**
 * Converte um valor antigo de um campo (chave nova) para o valor novo; outros valores voltam iguais.
 * @param {string} field campo no formato novo (ex.: 'hair', 'accessories', 'rightWeapon')
 * @param {any} value
 */
export function legacyValue(field: string, value: any): any;
/**
 * Converte uma configuração antiga (chaves e valores em português) para o formato novo. Uma configuração
 * que já está no formato novo volta igual (cópia). Se a chave antiga e a nova estiverem presentes, vale a nova.
 * O campo bem antigo `roupa` (com corRoupa1 / corRoupa2) fica como está, com o id do conjunto já traduzido:
 * normalize() o expande nas partes da roupa.
 * @param {object} cfg
 * @returns {object}
 */
export function fromLegacy(cfg: object): object;
export namespace LEGACY_KEYS {
    let nome: string;
    let altura: string;
    let largura: string;
    let seios: string;
    let busto: string;
    let pele: string;
    let cabelo: string;
    let corCabelo: string;
    let corCabelo2: string;
    let corMecha: string;
    let expressao: string;
    let olhos: string;
    let corOlhos: string;
    let corOlhos2: string;
    let sobrancelha: string;
    let boca: string;
    let rubor: string;
    let corAcessorio: string;
    let corAcessorio2: string;
    let sardas: string;
    let cicatriz: string;
    let pinturaFacial: string;
    let corPintura: string;
    let armaD: string;
    let armaE: string;
    let arquetipoD: string;
    let arquetipoE: string;
    let corArmaD1: string;
    let corArmaD2: string;
    let corArmaE1: string;
    let corArmaE2: string;
    let conjunto: string;
    let superior: string;
    let corSuperior1: string;
    let corSuperior2: string;
    let inferior: string;
    let corInferior1: string;
    let corInferior2: string;
    let sapatos: string;
    let corSapatos: string;
    let luvas: string;
    let corLuvas: string;
    let cabeca: string;
    let corCabeca1: string;
    let corCabeca2: string;
    let acessorios: string;
    let raca: string;
    let papel: string;
    let idade: string;
}
export namespace LEGACY_VALUES {
    namespace height {
        let baixa: string;
        let media: string;
        let alta: string;
    }
    namespace width {
        export let estreita: string;
        let media_1: string;
        export { media_1 as media };
        export let larga: string;
    }
    namespace bust {
        let pequeno: string;
        let medio: string;
        let grande: string;
    }
    namespace hair {
        let careca: string;
        let curto: string;
        let espetado: string;
        let chanel: string;
        let longo: string;
        let rabo: string;
        let chiquinhas: string;
        let coque: string;
        let moicano: string;
        let cacheado: string;
        let tranca: string;
        let volumoso: string;
    }
    namespace expression {
        let neutro: string;
        let feliz: string;
        let triste: string;
        let raiva: string;
        let rindo: string;
        let surpreso: string;
        let babando: string;
        let malicia: string;
        let tedio: string;
        let loucura: string;
    }
    namespace eyes {
        let neutro_1: string;
        export { neutro_1 as neutro };
        export let simples: string;
        export let amendoado: string;
        export let pontinho: string;
        export let anime: string;
        export let redondo: string;
        export let felino: string;
        let feliz_1: string;
        export { feliz_1 as feliz };
        export let sereno: string;
        export let cruz: string;
        export let arregalado: string;
    }
    namespace brows {
        let fina: string;
        let reta: string;
        let grossa: string;
        let arqueada: string;
        let curta: string;
        let nenhuma: string;
    }
    namespace mouth {
        export let pequena: string;
        export let sorriso: string;
        export let aberta: string;
        export let presas: string;
        export let caninos: string;
        export let linha: string;
        let triste_1: string;
        export { triste_1 as triste };
        export let lingua: string;
        export let dentes: string;
        export let gato: string;
    }
    namespace top {
        let tunica: string;
        let camisa: string;
        let regata: string;
        let armadura: string;
        let robe: string;
        let gibao: string;
        let espartilho: string;
        let peles: string;
        let tabardo: string;
        let nobre: string;
        let manto: string;
        let gotico: string;
    }
    namespace bottom {
        export let calca: string;
        export let bermuda: string;
        export let saiaCurta: string;
        export let saiaLonga: string;
        export let tanga: string;
        let armadura_1: string;
        export { armadura_1 as armadura };
        export let babados: string;
    }
    namespace shoes {
        export let botas: string;
        export let botasAltas: string;
        let sapatos_1: string;
        export { sapatos_1 as sapatos };
        export let botasMetal: string;
        export let botasPelo: string;
        export let descalco: string;
        export let salto: string;
    }
    namespace gloves {
        let nenhuma_1: string;
        export { nenhuma_1 as nenhuma };
        export let couro: string;
        export let metal: string;
        export let bracadeiras: string;
        export let longas: string;
    }
    namespace headwear {
        let nenhum: string;
        let chapeuMago: string;
        let chapeuCacador: string;
        let capuz: string;
        let elmo: string;
        let elmoViking: string;
        let coroa: string;
        let bandana: string;
    }
    namespace outfit {
        export let aventureira: string;
        export let campones: string;
        export let cavaleiro: string;
        export let mago: string;
        export let ladino: string;
        export let vestido: string;
        export let barbaro: string;
        export let clerigo: string;
        let nobre_1: string;
        export { nobre_1 as nobre };
        export let cacador: string;
        export let gotica: string;
    }
    namespace accessories {
        let orelhasElficas: string;
        let orelhasFelinas: string;
        let chifres: string;
        let chifresCarneiro: string;
        let asasFada: string;
        let asasMorcego: string;
        let raboFelino: string;
        let raboRaposa: string;
        let raboDragao: string;
        let barba: string;
        let capa: string;
        let aljava: string;
        let chifresCurvos: string;
        let raboDemonio: string;
    }
    namespace scar {
        let nenhuma_2: string;
        export { nenhuma_2 as nenhuma };
        export let olho: string;
        export let bochecha: string;
        export let queixo: string;
    }
    namespace facePaint {
        let nenhuma_3: string;
        export { nenhuma_3 as nenhuma };
        export let tribal: string;
        export let faixa: string;
        export let pontos: string;
        export let riscas: string;
    }
    namespace weapon {
        let espada1M: string;
        let espada2M: string;
        let escudo: string;
        let lanca: string;
        let machado2M: string;
        let arco: string;
        let besta: string;
        let cajado: string;
        let adaga: string;
        let varinha: string;
        let espadaFlamejante: string;
    }
    namespace race {
        export let humano: string;
        export let elfo: string;
        export let fada: string;
        export let orc: string;
        let felino_1: string;
        export { felino_1 as felino };
        export let anao: string;
        export let demonio: string;
    }
    namespace role {
        export let guarda: string;
        let campones_1: string;
        export { campones_1 as campones };
        let mago_1: string;
        export { mago_1 as mago };
        export let mercador: string;
        let nobre_2: string;
        export { nobre_2 as nobre };
        let ladino_1: string;
        export { ladino_1 as ladino };
        let clerigo_1: string;
        export { clerigo_1 as clerigo };
        let cacador_1: string;
        export { cacador_1 as cacador };
        let barbaro_1: string;
        export { barbaro_1 as barbaro };
    }
    namespace age {
        let jovem: string;
        let adulto: string;
        let idoso: string;
    }
}
