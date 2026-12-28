export function outfit(name: any, P: any, Q: any): {
    outfit: any;
    top: any;
    topColor1: any;
    topColor2: any;
    bottom: any;
    bottomColor1: any;
    bottomColor2: any;
    shoes: any;
    shoeColor: any;
    gloves: any;
    gloveColor: any;
    headwear: any;
    headwearColor1: any;
    headwearColor2: any;
    _cape: any;
    _quiver: boolean;
};
/**
 * Completa e normaliza uma configuração. Aceita o formato antigo (chaves e valores em português, até a
 * versão 0.1, e o campo bem antigo "roupa" + corRoupa1/2) e sempre devolve o formato novo.
 * Peça não registrada (cabelo, olhos, chapéu, roupa…) vira a padrão do encaixe e acessório não registrado
 * sai da lista, com aviso; arma personalizada não registrada vira a básica do mesmo arquétipo.
 * @param {object} [cfg]
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object}
 */
export function normalize(cfg?: object, warnings?: string[]): object;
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
    const hair: Array<[string, string]>;
    const expressions: Array<[string, string]>;
    const eyes: Array<[string, string]>;
    const brows: Array<[string, string]>;
    const mouths: Array<[string, string]>;
    const tops: Array<[string, string]>;
    const bottoms: Array<[string, string]>;
    const shoes: Array<[string, string]>;
    const gloves: Array<[string, string]>;
    const headwear: Array<[string, string]>;
    const glasses: Array<[string, string]>;
    const earrings: Array<[string, string]>;
    const accessories: Array<[string, string]>;
    const animalHeads: Array<[string, string]>;
    const scars: Array<[string, string]>;
    const facePaints: Array<[string, string]>;
    let outfits: string[][];
    let heights: string[][];
    let widths: string[][];
    let busts: string[][];
}
export namespace PALETTES {
    export let skin: string[];
    let hair_1: string[];
    export { hair_1 as hair };
    let eyes_1: string[];
    export { eyes_1 as eyes };
    export let clothes: string[];
}
export namespace OUTFITS {
    namespace adventurer {
        export let P: string;
        export let Q: string;
        export let top: string[];
        export let bottom: string[];
        let shoes_1: string[];
        export { shoes_1 as shoes };
        let gloves_1: string[];
        export { gloves_1 as gloves };
        let headwear_1: string[];
        export { headwear_1 as headwear };
        export let cape: boolean;
    }
    namespace peasant {
        let P_1: string;
        export { P_1 as P };
        let Q_1: string;
        export { Q_1 as Q };
        let top_1: string[];
        export { top_1 as top };
        let bottom_1: string[];
        export { bottom_1 as bottom };
        let shoes_2: string[];
        export { shoes_2 as shoes };
        let gloves_2: string[];
        export { gloves_2 as gloves };
        let headwear_2: string[];
        export { headwear_2 as headwear };
    }
    namespace knight {
        let P_2: string;
        export { P_2 as P };
        let Q_2: string;
        export { Q_2 as Q };
        let top_2: string[];
        export { top_2 as top };
        let bottom_2: string[];
        export { bottom_2 as bottom };
        let shoes_3: string[];
        export { shoes_3 as shoes };
        let gloves_3: string[];
        export { gloves_3 as gloves };
        let headwear_3: string[];
        export { headwear_3 as headwear };
    }
    namespace mage {
        let P_3: string;
        export { P_3 as P };
        let Q_3: string;
        export { Q_3 as Q };
        let top_3: string[];
        export { top_3 as top };
        let bottom_3: string[];
        export { bottom_3 as bottom };
        let shoes_4: string[];
        export { shoes_4 as shoes };
        let gloves_4: string[];
        export { gloves_4 as gloves };
        let headwear_4: string[];
        export { headwear_4 as headwear };
    }
    namespace rogue {
        let P_4: string;
        export { P_4 as P };
        let Q_4: string;
        export { Q_4 as Q };
        let top_4: string[];
        export { top_4 as top };
        let bottom_4: string[];
        export { bottom_4 as bottom };
        let shoes_5: string[];
        export { shoes_5 as shoes };
        let gloves_5: string[];
        export { gloves_5 as gloves };
        let headwear_5: string[];
        export { headwear_5 as headwear };
    }
    namespace dress {
        let P_5: string;
        export { P_5 as P };
        let Q_5: string;
        export { Q_5 as Q };
        let top_5: string[];
        export { top_5 as top };
        let bottom_5: string[];
        export { bottom_5 as bottom };
        let shoes_6: string[];
        export { shoes_6 as shoes };
        let gloves_6: string[];
        export { gloves_6 as gloves };
        let headwear_6: string[];
        export { headwear_6 as headwear };
    }
    namespace barbarian {
        let P_6: string;
        export { P_6 as P };
        let Q_6: string;
        export { Q_6 as Q };
        let top_6: string[];
        export { top_6 as top };
        let bottom_6: string[];
        export { bottom_6 as bottom };
        let shoes_7: string[];
        export { shoes_7 as shoes };
        let gloves_7: string[];
        export { gloves_7 as gloves };
        let headwear_7: string[];
        export { headwear_7 as headwear };
    }
    namespace cleric {
        let P_7: string;
        export { P_7 as P };
        let Q_7: string;
        export { Q_7 as Q };
        let top_7: string[];
        export { top_7 as top };
        let bottom_7: string[];
        export { bottom_7 as bottom };
        let shoes_8: string[];
        export { shoes_8 as shoes };
        let gloves_8: string[];
        export { gloves_8 as gloves };
        let headwear_8: string[];
        export { headwear_8 as headwear };
    }
    namespace noble {
        let P_8: string;
        export { P_8 as P };
        let Q_8: string;
        export { Q_8 as Q };
        let top_8: string[];
        export { top_8 as top };
        let bottom_8: string[];
        export { bottom_8 as bottom };
        let shoes_9: string[];
        export { shoes_9 as shoes };
        let gloves_9: string[];
        export { gloves_9 as gloves };
        let headwear_9: string[];
        export { headwear_9 as headwear };
    }
    namespace hunter {
        let P_9: string;
        export { P_9 as P };
        let Q_9: string;
        export { Q_9 as Q };
        let top_9: string[];
        export { top_9 as top };
        let bottom_9: string[];
        export { bottom_9 as bottom };
        let shoes_10: string[];
        export { shoes_10 as shoes };
        let gloves_10: string[];
        export { gloves_10 as gloves };
        let headwear_10: string[];
        export { headwear_10 as headwear };
        export let quiver: boolean;
    }
    namespace gothic {
        let P_10: string;
        export { P_10 as P };
        let Q_10: string;
        export { Q_10 as Q };
        let top_10: string[];
        export { top_10 as top };
        let bottom_10: string[];
        export { bottom_10 as bottom };
        let shoes_11: string[];
        export { shoes_11 as shoes };
        let gloves_11: string[];
        export { gloves_11 as gloves };
        let headwear_11: string[];
        export { headwear_11 as headwear };
        export let tier: string;
    }
    namespace adventurerDetailed {
        let P_11: string;
        export { P_11 as P };
        let Q_11: string;
        export { Q_11 as Q };
        let top_11: string[];
        export { top_11 as top };
        let bottom_11: string[];
        export { bottom_11 as bottom };
        let shoes_12: string[];
        export { shoes_12 as shoes };
        let gloves_12: string[];
        export { gloves_12 as gloves };
        let headwear_12: string[];
        export { headwear_12 as headwear };
        let cape_1: string;
        export { cape_1 as cape };
        let tier_1: string;
        export { tier_1 as tier };
        export let upgradeOf: string;
    }
    namespace mageDetailed {
        let P_12: string;
        export { P_12 as P };
        let Q_12: string;
        export { Q_12 as Q };
        let top_12: string[];
        export { top_12 as top };
        let bottom_12: string[];
        export { bottom_12 as bottom };
        let shoes_13: string[];
        export { shoes_13 as shoes };
        let gloves_13: string[];
        export { gloves_13 as gloves };
        let headwear_13: string[];
        export { headwear_13 as headwear };
        let tier_2: string;
        export { tier_2 as tier };
        let upgradeOf_1: string;
        export { upgradeOf_1 as upgradeOf };
    }
    namespace adventurerPlayer {
        let P_13: string;
        export { P_13 as P };
        let Q_13: string;
        export { Q_13 as Q };
        let top_13: string[];
        export { top_13 as top };
        let bottom_13: string[];
        export { bottom_13 as bottom };
        let shoes_14: string[];
        export { shoes_14 as shoes };
        let gloves_14: string[];
        export { gloves_14 as gloves };
        let headwear_14: string[];
        export { headwear_14 as headwear };
        let cape_2: string;
        export { cape_2 as cape };
        let tier_3: string;
        export { tier_3 as tier };
        let upgradeOf_2: string;
        export { upgradeOf_2 as upgradeOf };
    }
    namespace magePlayer {
        let P_14: string;
        export { P_14 as P };
        let Q_14: string;
        export { Q_14 as Q };
        let top_14: string[];
        export { top_14 as top };
        let bottom_14: string[];
        export { bottom_14 as bottom };
        let shoes_15: string[];
        export { shoes_15 as shoes };
        let gloves_15: string[];
        export { gloves_15 as gloves };
        let headwear_15: string[];
        export { headwear_15 as headwear };
        let tier_4: string;
        export { tier_4 as tier };
        let upgradeOf_3: string;
        export { upgradeOf_3 as upgradeOf };
    }
    namespace street {
        let P_15: string;
        export { P_15 as P };
        let Q_15: string;
        export { Q_15 as Q };
        let top_15: string[];
        export { top_15 as top };
        let bottom_15: string[];
        export { bottom_15 as bottom };
        let shoes_16: string[];
        export { shoes_16 as shoes };
        let gloves_16: string[];
        export { gloves_16 as gloves };
        let headwear_16: string[];
        export { headwear_16 as headwear };
        export let theme: string;
    }
    namespace biker {
        let P_16: string;
        export { P_16 as P };
        let Q_16: string;
        export { Q_16 as Q };
        let top_16: string[];
        export { top_16 as top };
        let bottom_16: string[];
        export { bottom_16 as bottom };
        let shoes_17: string[];
        export { shoes_17 as shoes };
        let gloves_17: string[];
        export { gloves_17 as gloves };
        let headwear_17: string[];
        export { headwear_17 as headwear };
        let theme_1: string;
        export { theme_1 as theme };
    }
    namespace office {
        let P_17: string;
        export { P_17 as P };
        let Q_17: string;
        export { Q_17 as Q };
        let top_17: string[];
        export { top_17 as top };
        let bottom_17: string[];
        export { bottom_17 as bottom };
        let shoes_18: string[];
        export { shoes_18 as shoes };
        let gloves_18: string[];
        export { gloves_18 as gloves };
        let headwear_18: string[];
        export { headwear_18 as headwear };
        let theme_2: string;
        export { theme_2 as theme };
    }
    namespace soldier {
        let P_18: string;
        export { P_18 as P };
        let Q_18: string;
        export { Q_18 as Q };
        let top_18: string[];
        export { top_18 as top };
        let bottom_18: string[];
        export { bottom_18 as bottom };
        let shoes_19: string[];
        export { shoes_19 as shoes };
        let gloves_19: string[];
        export { gloves_19 as gloves };
        let headwear_19: string[];
        export { headwear_19 as headwear };
        let theme_3: string;
        export { theme_3 as theme };
    }
    namespace scientist {
        let P_19: string;
        export { P_19 as P };
        let Q_19: string;
        export { Q_19 as Q };
        let top_19: string[];
        export { top_19 as top };
        let bottom_19: string[];
        export { bottom_19 as bottom };
        let shoes_20: string[];
        export { shoes_20 as shoes };
        let gloves_20: string[];
        export { gloves_20 as gloves };
        let headwear_20: string[];
        export { headwear_20 as headwear };
        let theme_4: string;
        export { theme_4 as theme };
    }
    namespace student {
        let P_20: string;
        export { P_20 as P };
        let Q_20: string;
        export { Q_20 as Q };
        let top_20: string[];
        export { top_20 as top };
        let bottom_20: string[];
        export { bottom_20 as bottom };
        let shoes_21: string[];
        export { shoes_21 as shoes };
        let gloves_21: string[];
        export { gloves_21 as gloves };
        let headwear_21: string[];
        export { headwear_21 as headwear };
        let theme_5: string;
        export { theme_5 as theme };
    }
    namespace athlete {
        let P_21: string;
        export { P_21 as P };
        let Q_21: string;
        export { Q_21 as Q };
        let top_21: string[];
        export { top_21 as top };
        let bottom_21: string[];
        export { bottom_21 as bottom };
        let shoes_22: string[];
        export { shoes_22 as shoes };
        let gloves_22: string[];
        export { gloves_22 as gloves };
        let headwear_22: string[];
        export { headwear_22 as headwear };
        let theme_6: string;
        export { theme_6 as theme };
    }
    namespace builder {
        let P_22: string;
        export { P_22 as P };
        let Q_22: string;
        export { Q_22 as Q };
        let top_22: string[];
        export { top_22 as top };
        let bottom_22: string[];
        export { bottom_22 as bottom };
        let shoes_23: string[];
        export { shoes_23 as shoes };
        let gloves_23: string[];
        export { gloves_23 as gloves };
        let headwear_23: string[];
        export { headwear_23 as headwear };
        let theme_7: string;
        export { theme_7 as theme };
    }
    namespace underwearBasic {
        let P_23: string;
        export { P_23 as P };
        let Q_23: string;
        export { Q_23 as Q };
        let top_23: string[];
        export { top_23 as top };
        let bottom_23: string[];
        export { bottom_23 as bottom };
        let shoes_24: string[];
        export { shoes_24 as shoes };
        let gloves_24: string[];
        export { gloves_24 as gloves };
        let headwear_24: string[];
        export { headwear_24 as headwear };
        let theme_8: string;
        export { theme_8 as theme };
    }
    namespace underwearSport {
        let P_24: string;
        export { P_24 as P };
        let Q_24: string;
        export { Q_24 as Q };
        let top_24: string[];
        export { top_24 as top };
        let bottom_24: string[];
        export { bottom_24 as bottom };
        let shoes_25: string[];
        export { shoes_25 as shoes };
        let gloves_25: string[];
        export { gloves_25 as gloves };
        let headwear_25: string[];
        export { headwear_25 as headwear };
        let theme_9: string;
        export { theme_9 as theme };
    }
    namespace underwearLace {
        let P_25: string;
        export { P_25 as P };
        let Q_25: string;
        export { Q_25 as Q };
        let top_25: string[];
        export { top_25 as top };
        let bottom_25: string[];
        export { bottom_25 as bottom };
        let shoes_26: string[];
        export { shoes_26 as shoes };
        let gloves_26: string[];
        export { gloves_26 as gloves };
        let headwear_26: string[];
        export { headwear_26 as headwear };
        let theme_10: string;
        export { theme_10 as theme };
    }
    namespace nightwear {
        let P_26: string;
        export { P_26 as P };
        let Q_26: string;
        export { Q_26 as Q };
        let top_26: string[];
        export { top_26 as top };
        let bottom_26: string[];
        export { bottom_26 as bottom };
        let shoes_27: string[];
        export { shoes_27 as shoes };
        let gloves_27: string[];
        export { gloves_27 as gloves };
        let headwear_27: string[];
        export { headwear_27 as headwear };
        let theme_11: string;
        export { theme_11 as theme };
    }
}
export function outfitAtTier(name: string, tier: "basic" | "detailed" | "player"): string;
export const DEFAULT_CONFIG: {
    accessories: any[];
    outfit: any;
    top: any;
    topColor1: any;
    topColor2: any;
    bottom: any;
    bottomColor1: any;
    bottomColor2: any;
    shoes: any;
    shoeColor: any;
    gloves: any;
    gloveColor: any;
    headwear: any;
    headwearColor1: any;
    headwearColor2: any;
    _cape: any;
    _quiver: boolean;
    rightWeapon: string;
    leftWeapon: string;
    rightArchetype: string;
    leftArchetype: string;
    rightWeaponColor1: string;
    rightWeaponColor2: string;
    leftWeaponColor1: string;
    leftWeaponColor2: string;
    name: string;
    height: string;
    width: string;
    breasts: boolean;
    bust: string;
    skin: string;
    hair: string;
    hairColor: string;
    expression: string;
    eyes: string;
    eyeColor: string;
    brows: string;
    mouth: string;
    blush: boolean;
    accessoryColor: string;
    freckles: boolean;
    scar: string;
    facePaint: string;
    paintColor: string;
};
export namespace RACES {
    namespace human {
        let name: string;
        namespace config {
            let accessories_1: any[];
            export { accessories_1 as accessories };
            export { name as outfit };
            let top_27: any;
            export { top_27 as top };
            export let topColor1: any;
            export let topColor2: any;
            let bottom_27: any;
            export { bottom_27 as bottom };
            export let bottomColor1: any;
            export let bottomColor2: any;
            let shoes_28: any;
            export { shoes_28 as shoes };
            export let shoeColor: any;
            let gloves_28: any;
            export { gloves_28 as gloves };
            export let gloveColor: any;
            let headwear_28: any;
            export { headwear_28 as headwear };
            export let headwearColor1: any;
            export let headwearColor2: any;
            export let _cape: any;
            export let _quiver: boolean;
            export let height: string;
            export let width: string;
            let skin_1: string;
            export { skin_1 as skin };
        }
    }
    namespace elf {
        let name_2: string;
        export { name_2 as name };
        export namespace config_1 {
            let height_1: string;
            export { height_1 as height };
            let width_1: string;
            export { width_1 as width };
            let skin_2: string;
            export { skin_2 as skin };
            let hair_2: string;
            export { hair_2 as hair };
            export let hairColor: string;
            let eyes_2: string;
            export { eyes_2 as eyes };
            export let eyeColor: string;
            let brows_1: string;
            export { brows_1 as brows };
        }
        export { config_1 as config };
    }
    namespace fairy {
        let name_3: string;
        export { name_3 as name };
        export namespace config_2 {
            let height_2: string;
            export { height_2 as height };
            let width_2: string;
            export { width_2 as width };
            let skin_3: string;
            export { skin_3 as skin };
            let hair_3: string;
            export { hair_3 as hair };
            let hairColor_1: string;
            export { hairColor_1 as hairColor };
            let eyes_3: string;
            export { eyes_3 as eyes };
            let eyeColor_1: string;
            export { eyeColor_1 as eyeColor };
            export let expression: string;
            export let accessoryColor: string;
        }
        export { config_2 as config };
    }
    namespace orc {
        let name_4: string;
        export { name_4 as name };
        export namespace config_3 {
            let height_3: string;
            export { height_3 as height };
            let width_3: string;
            export { width_3 as width };
            export let breasts: boolean;
            let skin_4: string;
            export { skin_4 as skin };
            let hair_4: string;
            export { hair_4 as hair };
            let hairColor_2: string;
            export { hairColor_2 as hairColor };
            let eyes_4: string;
            export { eyes_4 as eyes };
            let eyeColor_2: string;
            export { eyeColor_2 as eyeColor };
            let brows_2: string;
            export { brows_2 as brows };
            let expression_1: string;
            export { expression_1 as expression };
            export let mouth: string;
            export let blush: boolean;
        }
        export { config_3 as config };
    }
    namespace feline {
        let name_5: string;
        export { name_5 as name };
        export namespace config_4 {
            let height_4: string;
            export { height_4 as height };
            let width_4: string;
            export { width_4 as width };
            let skin_5: string;
            export { skin_5 as skin };
            let hair_5: string;
            export { hair_5 as hair };
            let hairColor_3: string;
            export { hairColor_3 as hairColor };
            let eyes_5: string;
            export { eyes_5 as eyes };
            let eyeColor_3: string;
            export { eyeColor_3 as eyeColor };
            let mouth_1: string;
            export { mouth_1 as mouth };
        }
        export { config_4 as config };
    }
    namespace dwarf {
        let name_6: string;
        export { name_6 as name };
        export namespace config_5 {
            let height_5: string;
            export { height_5 as height };
            let width_5: string;
            export { width_5 as width };
            let breasts_1: boolean;
            export { breasts_1 as breasts };
            let skin_6: string;
            export { skin_6 as skin };
            let hair_6: string;
            export { hair_6 as hair };
            let hairColor_4: string;
            export { hairColor_4 as hairColor };
            let eyes_6: string;
            export { eyes_6 as eyes };
            let eyeColor_4: string;
            export { eyeColor_4 as eyeColor };
            let brows_3: string;
            export { brows_3 as brows };
            let mouth_2: string;
            export { mouth_2 as mouth };
            let blush_1: boolean;
            export { blush_1 as blush };
        }
        export { config_5 as config };
    }
    namespace demon {
        let name_7: string;
        export { name_7 as name };
        export namespace config_6 {
            let height_6: string;
            export { height_6 as height };
            let width_6: string;
            export { width_6 as width };
            let skin_7: string;
            export { skin_7 as skin };
            let hair_7: string;
            export { hair_7 as hair };
            let hairColor_5: string;
            export { hairColor_5 as hairColor };
            let eyes_7: string;
            export { eyes_7 as eyes };
            let eyeColor_5: string;
            export { eyeColor_5 as eyeColor };
            let brows_4: string;
            export { brows_4 as brows };
            let mouth_3: string;
            export { mouth_3 as mouth };
            let accessoryColor_1: string;
            export { accessoryColor_1 as accessoryColor };
        }
        export { config_6 as config };
    }
}
export function indexOf(list: any, v: any): number;
export const EXCLUDED_FROM_RANDOM: Set<string>;
export namespace CHARACTERS {
    namespace femmeSoule {
        let name_8: string;
        export { name_8 as name };
        let config_7: {
            accessories: any[];
            outfit: any;
            top: any;
            topColor1: any;
            topColor2: any;
            bottom: any;
            bottomColor1: any;
            bottomColor2: any;
            shoes: any;
            shoeColor: any;
            gloves: any;
            gloveColor: any;
            headwear: any;
            headwearColor1: any;
            headwearColor2: any;
            _cape: any;
            _quiver: boolean;
            name: string;
            height: string;
            width: string;
            breasts: boolean;
            bust: string;
            skin: string;
            hair: string;
            hairColor: string;
            hairColor2: string;
            streakColor: string;
            expression: string;
            eyes: string;
            eyeColor: string;
            eyeColor2: string;
            brows: string;
            mouth: string;
            blush: boolean;
            accessoryColor: string;
            accessoryColor2: string;
            rightWeapon: string;
            leftWeapon: string;
            rightArchetype: string;
            leftArchetype: string;
            rightWeaponColor1: string;
            rightWeaponColor2: string;
            leftWeaponColor1: string;
            leftWeaponColor2: string;
            freckles: boolean;
            scar: string;
            facePaint: string;
            paintColor: string;
        };
        export { config_7 as config };
    }
}
