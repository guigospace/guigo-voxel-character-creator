export function resolve(name: any, cfg: any): number[];
export namespace BASE {
    let C: string;
    let Cd: string;
    let M: string;
    let Md: string;
    let O: string;
    let dark: string;
    let white: string;
    let fur: string;
    let black: string;
    let lightGray: string;
    let stitch: string;
}
export namespace TOPS {
    export namespace tunic {
        let shirt: string;
        let vest: string;
        let collar: string;
        let sleeves: string;
        let sleeve: string;
        let pauldrons: (string | number)[];
    }
    export namespace shirt_1 {
        let shirt_2: string;
        export { shirt_2 as shirt };
        let sleeves_1: string;
        export { sleeves_1 as sleeves };
        let sleeve_1: string;
        export { sleeve_1 as sleeve };
        let collar_1: string;
        export { collar_1 as collar };
    }
    export { shirt_1 as shirt };
    export namespace tankTop {
        let shirt_3: string;
        export { shirt_3 as shirt };
        let sleeves_2: string;
        export { sleeves_2 as sleeves };
        export let neckline: boolean;
    }
    export namespace armor {
        let shirt_4: string;
        export { shirt_4 as shirt };
        export let breastplate: boolean;
        export let tabard: string;
        export let emblem: string;
        let sleeves_3: string;
        export { sleeves_3 as sleeves };
        let sleeve_2: string;
        export { sleeve_2 as sleeve };
        let pauldrons_1: (string | number)[];
        export { pauldrons_1 as pauldrons };
    }
    export namespace robe {
        let shirt_5: string;
        export { shirt_5 as shirt };
        let collar_2: string;
        export { collar_2 as collar };
        let sleeves_4: string;
        export { sleeves_4 as sleeves };
        let sleeve_3: string;
        export { sleeve_3 as sleeve };
        export let cuff: string;
        export let wideSleeve: boolean;
    }
    export namespace doublet {
        let shirt_6: string;
        export { shirt_6 as shirt };
        export let straps: string;
        let sleeves_5: string;
        export { sleeves_5 as sleeves };
        let sleeve_4: string;
        export { sleeve_4 as sleeve };
        export let scarf: string;
    }
    export namespace corset {
        let shirt_7: string;
        export { shirt_7 as shirt };
        let corset_1: string;
        export { corset_1 as corset };
        let sleeves_6: string;
        export { sleeves_6 as sleeves };
        let sleeve_5: string;
        export { sleeve_5 as sleeve };
        export let puffed: boolean;
    }
    export namespace furs {
        let shirt_8: string;
        export { shirt_8 as shirt };
        export let chestWrap: string;
        let sleeves_7: string;
        export { sleeves_7 as sleeves };
        let pauldrons_2: (string | number | boolean)[];
        export { pauldrons_2 as pauldrons };
    }
    export namespace tabard_1 {
        let shirt_9: string;
        export { shirt_9 as shirt };
        let tabard_2: string;
        export { tabard_2 as tabard };
        let emblem_1: string;
        export { emblem_1 as emblem };
        let sleeves_8: string;
        export { sleeves_8 as sleeves };
        let sleeve_6: string;
        export { sleeve_6 as sleeve };
    }
    export { tabard_1 as tabard };
    export namespace noble {
        let shirt_10: string;
        export { shirt_10 as shirt };
        export let buttons: string;
        let sleeves_9: string;
        export { sleeves_9 as sleeves };
        let sleeve_7: string;
        export { sleeve_7 as sleeve };
        export let stripes: string;
        export let highCollar: string;
    }
    export namespace mantle {
        let shirt_11: string;
        export { shirt_11 as shirt };
        let mantle_1: string;
        export { mantle_1 as mantle };
        let sleeves_10: string;
        export { sleeves_10 as sleeves };
        let sleeve_8: string;
        export { sleeve_8 as sleeve };
    }
    export namespace gothic {
        let shirt_12: string;
        export { shirt_12 as shirt };
        export let blouse: string;
        export let sash: string;
        export let cross: string;
        export let neckBow: string;
        export let bell: string;
        let highCollar_1: string;
        export { highCollar_1 as highCollar };
        export let seams: string;
        let sleeves_11: string;
        export { sleeves_11 as sleeves };
        let sleeve_9: string;
        export { sleeve_9 as sleeve };
        let puffed_1: boolean;
        export { puffed_1 as puffed };
        let cuff_1: string;
        export { cuff_1 as cuff };
        export let bigCuff: boolean;
    }
}
export namespace BOTTOMS {
    export namespace pants {
        let pants_1: string;
        export { pants_1 as pants };
        export let belt: string;
        export let buckle: string;
    }
    export namespace shorts {
        let pants_2: string;
        export { pants_2 as pants };
        export let pantsLength: number;
        let belt_1: string;
        export { belt_1 as belt };
        let buckle_1: string;
        export { buckle_1 as buckle };
    }
    export namespace shortSkirt {
        let pants_3: string;
        export { pants_3 as pants };
        export let skirt: (string | number)[];
        let belt_2: string;
        export { belt_2 as belt };
        let buckle_2: string;
        export { buckle_2 as buckle };
    }
    export namespace longSkirt {
        let pants_4: string;
        export { pants_4 as pants };
        let skirt_1: (string | number)[];
        export { skirt_1 as skirt };
        let belt_3: string;
        export { belt_3 as belt };
    }
    export namespace loincloth {
        let pants_5: string;
        export { pants_5 as pants };
        let skirt_2: (string | number)[];
        export { skirt_2 as skirt };
        let belt_4: string;
        export { belt_4 as belt };
        let buckle_3: string;
        export { buckle_3 as buckle };
        export let bigBuckle: boolean;
    }
    export namespace armor_1 {
        let pants_6: string;
        export { pants_6 as pants };
        let skirt_3: (string | number)[];
        export { skirt_3 as skirt };
        let belt_5: string;
        export { belt_5 as belt };
        let buckle_4: string;
        export { buckle_4 as buckle };
    }
    export { armor_1 as armor };
    export namespace ruffledSkirt {
        let pants_7: string;
        export { pants_7 as pants };
        export let stockingLength: number;
        export let shin: string;
        export let shinLength: number;
        export let legSeam: string;
        let skirt_4: (string | number)[];
        export { skirt_4 as skirt };
        export let fullSkirt: boolean;
        export let apron: string;
    }
}
export namespace SHOES {
    namespace boots {
        let boots_1: (string | number)[];
        export { boots_1 as boots };
    }
    namespace tallBoots {
        let boots_2: (string | number)[];
        export { boots_2 as boots };
    }
    namespace shoes {
        let boots_3: (string | number)[];
        export { boots_3 as boots };
    }
    namespace metalBoots {
        let boots_4: (string | number)[];
        export { boots_4 as boots };
    }
    namespace furBoots {
        let boots_5: (string | number)[];
        export { boots_5 as boots };
    }
    namespace barefoot {
        let barefoot_1: boolean;
        export { barefoot_1 as barefoot };
    }
    namespace heels {
        let boots_6: (string | number)[];
        export { boots_6 as boots };
        let heels_1: boolean;
        export { heels_1 as heels };
    }
}
export namespace GLOVES {
    let none: {};
    namespace leather {
        let gloves: string;
        let gloveCuff: boolean;
    }
    namespace metal {
        let gloves_1: string;
        export { gloves_1 as gloves };
        let gloveCuff_1: boolean;
        export { gloveCuff_1 as gloveCuff };
        export let bigGlove: boolean;
    }
    namespace bracers {
        let bracer: string;
    }
    namespace long {
        let gloves_2: string;
        export { gloves_2 as gloves };
        export let longGlove: boolean;
    }
}
