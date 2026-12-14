export { POSES as POSES_ARMAS };
declare namespace POSES {
    namespace espada1M {
        namespace segurar {
            namespace D {
                let mao: number[];
                let ponta: number[];
            }
        }
        namespace correr {
            export namespace D_1 {
                let mao_1: number[];
                export { mao_1 as mao };
                let ponta_1: number[];
                export { ponta_1 as ponta };
            }
            export { D_1 as D };
        }
        let balanco: number;
        namespace ataque {
            let dur: number;
            let chaves: ({
                t: number;
                segurar: boolean;
                p: {
                    AntebracoE: number[];
                    Tronco?: undefined;
                    Cabeca?: undefined;
                    BracoE?: undefined;
                    PernaD?: undefined;
                    PernaE?: undefined;
                    Capa?: undefined;
                };
                D?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                };
                segurar?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    BracoE?: undefined;
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio?: undefined;
                };
                segurar?: undefined;
            })[];
        }
    }
    namespace espada2M {
        export namespace segurar_1 {
            export namespace D_2 {
                let mao_2: number[];
                export { mao_2 as mao };
                let ponta_2: number[];
                export { ponta_2 as ponta };
                export let fio: number[];
                export let livre: boolean;
            }
            export { D_2 as D };
        }
        export { segurar_1 as segurar };
        export namespace correr_1 {
            export namespace D_3 {
                let mao_3: number[];
                export { mao_3 as mao };
                let ponta_3: number[];
                export { ponta_3 as ponta };
                let fio_1: number[];
                export { fio_1 as fio };
                let livre_1: boolean;
                export { livre_1 as livre };
            }
            export { D_3 as D };
        }
        export { correr_1 as correr };
        let balanco_1: number;
        export { balanco_1 as balanco };
        export namespace ataque_1 {
            let dur_1: number;
            export { dur_1 as dur };
            let chaves_1: ({
                t: number;
                segurar: boolean;
                p?: undefined;
                D?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD?: undefined;
                    PernaE?: undefined;
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
            })[];
            export { chaves_1 as chaves };
        }
        export { ataque_1 as ataque };
    }
    namespace machado2M {
        export namespace segurar_2 {
            export namespace D_4 {
                let mao_4: number[];
                export { mao_4 as mao };
                let ponta_4: number[];
                export { ponta_4 as ponta };
                let fio_2: number[];
                export { fio_2 as fio };
                let livre_2: boolean;
                export { livre_2 as livre };
            }
            export { D_4 as D };
        }
        export { segurar_2 as segurar };
        export namespace correr_2 {
            export namespace D_5 {
                let mao_5: number[];
                export { mao_5 as mao };
                let ponta_5: number[];
                export { ponta_5 as ponta };
                let fio_3: number[];
                export { fio_3 as fio };
                let livre_3: boolean;
                export { livre_3 as livre };
            }
            export { D_5 as D };
        }
        export { correr_2 as correr };
        let balanco_2: number;
        export { balanco_2 as balanco };
        export namespace ataque_2 {
            let dur_2: number;
            export { dur_2 as dur };
            let chaves_2: ({
                t: number;
                segurar: boolean;
                p?: undefined;
                D?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD?: undefined;
                    PernaE?: undefined;
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
            })[];
            export { chaves_2 as chaves };
        }
        export { ataque_2 as ataque };
    }
    namespace lanca {
        export namespace segurar_3 {
            export namespace D_6 {
                let mao_6: number[];
                export { mao_6 as mao };
                let ponta_6: number[];
                export { ponta_6 as ponta };
            }
            export { D_6 as D };
        }
        export { segurar_3 as segurar };
        export namespace correr_3 {
            export namespace D_7 {
                let mao_7: number[];
                export { mao_7 as mao };
                let ponta_7: number[];
                export { ponta_7 as ponta };
            }
            export { D_7 as D };
        }
        export { correr_3 as correr };
        let balanco_3: number;
        export { balanco_3 as balanco };
        export namespace ataque_3 {
            let dur_3: number;
            export { dur_3 as dur };
            let chaves_3: ({
                t: number;
                segurar: boolean;
                p: {
                    AntebracoE: number[];
                    Tronco?: undefined;
                    Cabeca?: undefined;
                    BracoE?: undefined;
                    PernaD?: undefined;
                    PernaE?: undefined;
                    Capa?: undefined;
                };
                y?: undefined;
                D?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            })[];
            export { chaves_3 as chaves };
        }
        export { ataque_3 as ataque };
    }
    namespace adaga {
        export namespace segurar_4 {
            export namespace D_8 {
                let mao_8: number[];
                export { mao_8 as mao };
                let ponta_8: number[];
                export { ponta_8 as ponta };
            }
            export { D_8 as D };
        }
        export { segurar_4 as segurar };
        export namespace correr_4 {
            export namespace D_9 {
                let mao_9: number[];
                export { mao_9 as mao };
                let ponta_9: number[];
                export { ponta_9 as ponta };
            }
            export { D_9 as D };
        }
        export { correr_4 as correr };
        let balanco_4: number;
        export { balanco_4 as balanco };
        export namespace ataque_4 {
            let dur_4: number;
            export { dur_4 as dur };
            let chaves_4: ({
                t: number;
                segurar: boolean;
                p: {
                    AntebracoE: number[];
                    Tronco?: undefined;
                    Cabeca?: undefined;
                    BracoE?: undefined;
                    PernaD?: undefined;
                    PernaE?: undefined;
                };
                D?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    AntebracoE: number[];
                    BracoE?: undefined;
                    PernaD?: undefined;
                    PernaE?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            })[];
            export { chaves_4 as chaves };
        }
        export { ataque_4 as ataque };
    }
    namespace varinha {
        export namespace segurar_5 {
            export namespace D_10 {
                let mao_10: number[];
                export { mao_10 as mao };
                let ponta_10: number[];
                export { ponta_10 as ponta };
            }
            export { D_10 as D };
        }
        export { segurar_5 as segurar };
        export namespace correr_5 {
            export namespace D_11 {
                let mao_11: number[];
                export { mao_11 as mao };
                let ponta_11: number[];
                export { ponta_11 as ponta };
            }
            export { D_11 as D };
        }
        export { correr_5 as correr };
        let balanco_5: number;
        export { balanco_5 as balanco };
        export namespace ataque_5 {
            let dur_5: number;
            export { dur_5 as dur };
            let chaves_5: ({
                t: number;
                segurar: boolean;
                p?: undefined;
                D?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD?: undefined;
                    PernaE?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca?: undefined;
                    PernaD?: undefined;
                    PernaE?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaD: number[];
                    PernaE: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            })[];
            export { chaves_5 as chaves };
        }
        export { ataque_5 as ataque };
    }
    namespace cajado {
        export namespace segurar_6 {
            export namespace D_12 {
                let mao_12: number[];
                export { mao_12 as mao };
                let ponta_12: number[];
                export { ponta_12 as ponta };
            }
            export { D_12 as D };
        }
        export { segurar_6 as segurar };
        export namespace correr_6 {
            export namespace D_13 {
                let mao_13: number[];
                export { mao_13 as mao };
                let ponta_13: number[];
                export { ponta_13 as ponta };
            }
            export { D_13 as D };
        }
        export { correr_6 as correr };
        let balanco_6: number;
        export { balanco_6 as balanco };
        export namespace ataque_6 {
            let dur_6: number;
            export { dur_6 as dur };
            let chaves_6: ({
                t: number;
                segurar: boolean;
                y?: undefined;
                p?: undefined;
                D?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD?: undefined;
                    PernaE?: undefined;
                    Capa?: undefined;
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    BracoE: number[];
                    AntebracoE: number[];
                    PernaD: number[];
                    PernaE: number[];
                    Capa: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                };
                segurar?: undefined;
            })[];
            export { chaves_6 as chaves };
        }
        export { ataque_6 as ataque };
    }
    namespace besta {
        export namespace segurar_7 {
            export namespace D_14 {
                let mao_14: number[];
                export { mao_14 as mao };
                let ponta_14: number[];
                export { ponta_14 as ponta };
                let fio_4: number[];
                export { fio_4 as fio };
                let livre_4: boolean;
                export { livre_4 as livre };
            }
            export { D_14 as D };
        }
        export { segurar_7 as segurar };
        export namespace correr_7 {
            export namespace D_15 {
                let mao_15: number[];
                export { mao_15 as mao };
                let ponta_15: number[];
                export { ponta_15 as ponta };
                let fio_5: number[];
                export { fio_5 as fio };
                let livre_5: boolean;
                export { livre_5 as livre };
            }
            export { D_15 as D };
        }
        export { correr_7 as correr };
        export namespace mirar {
            export namespace D_16 {
                let mao_16: number[];
                export { mao_16 as mao };
                let ponta_16: number[];
                export { ponta_16 as ponta };
                let fio_6: number[];
                export { fio_6 as fio };
                let livre_6: boolean;
                export { livre_6 as livre };
            }
            export { D_16 as D };
            export namespace corpo {
                let Tronco: number[];
                let Cabeca: number[];
            }
        }
        let balanco_7: number;
        export { balanco_7 as balanco };
        export namespace ataque_7 {
            let dur_7: number;
            export { dur_7 as dur };
            let chaves_7: ({
                t: number;
                segurar: boolean;
                mirar?: undefined;
                linear?: undefined;
                p?: undefined;
                D?: undefined;
            } | {
                t: number;
                mirar: boolean;
                segurar?: undefined;
                linear?: undefined;
                p?: undefined;
                D?: undefined;
            } | {
                t: number;
                linear: boolean;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                };
                D: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    livre: boolean;
                };
                segurar?: undefined;
                mirar?: undefined;
            })[];
            export { chaves_7 as chaves };
        }
        export { ataque_7 as ataque };
    }
    namespace escudo {
        export namespace segurar_8 {
            namespace E {
                let mao_17: number[];
                export { mao_17 as mao };
                let ponta_17: number[];
                export { ponta_17 as ponta };
                let fio_7: number[];
                export { fio_7 as fio };
            }
        }
        export { segurar_8 as segurar };
        export namespace correr_8 {
            export namespace E_1 {
                let mao_18: number[];
                export { mao_18 as mao };
                let ponta_18: number[];
                export { ponta_18 as ponta };
                let fio_8: number[];
                export { fio_8 as fio };
            }
            export { E_1 as E };
        }
        export { correr_8 as correr };
        export namespace defender {
            export namespace E_2 {
                let mao_19: number[];
                export { mao_19 as mao };
                let ponta_19: number[];
                export { ponta_19 as ponta };
                let fio_9: number[];
                export { fio_9 as fio };
                export namespace curto {
                    let mao_20: number[];
                    export { mao_20 as mao };
                    let ponta_20: number[];
                    export { ponta_20 as ponta };
                    let fio_10: number[];
                    export { fio_10 as fio };
                }
            }
            export { E_2 as E };
            export namespace corpo_1 {
                let Tronco_1: number[];
                export { Tronco_1 as Tronco };
                let Cabeca_1: number[];
                export { Cabeca_1 as Cabeca };
            }
            export { corpo_1 as corpo };
        }
        let balanco_8: number;
        export { balanco_8 as balanco };
        export namespace ataque_8 {
            let dur_8: number;
            export { dur_8 as dur };
            let chaves_8: ({
                t: number;
                segurar: boolean;
                p: {
                    AntebracoD: number[];
                    Tronco?: undefined;
                    Cabeca?: undefined;
                    PernaE?: undefined;
                    PernaD?: undefined;
                };
                E?: undefined;
                y?: undefined;
            } | {
                t: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaE: number[];
                    AntebracoD: number[];
                    PernaD?: undefined;
                };
                E: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    curto: {
                        mao: number[];
                        ponta: number[];
                        fio: number[];
                    };
                };
                segurar?: undefined;
                y?: undefined;
            } | {
                t: number;
                y: number;
                p: {
                    Tronco: number[];
                    Cabeca: number[];
                    PernaE: number[];
                    PernaD: number[];
                    AntebracoD: number[];
                };
                E: {
                    mao: number[];
                    ponta: number[];
                    fio: number[];
                    curto: {
                        mao: number[];
                        ponta: number[];
                        fio: number[];
                    };
                };
                segurar?: undefined;
            })[];
            export { chaves_8 as chaves };
        }
        export { ataque_8 as ataque };
    }
    namespace arco {
        export namespace segurar_9 {
            export namespace E_3 {
                let mao_21: number[];
                export { mao_21 as mao };
                let ponta_21: number[];
                export { ponta_21 as ponta };
                let fio_11: number[];
                export { fio_11 as fio };
            }
            export { E_3 as E };
        }
        export { segurar_9 as segurar };
        export namespace correr_9 {
            export namespace E_4 {
                let mao_22: number[];
                export { mao_22 as mao };
                let ponta_22: number[];
                export { ponta_22 as ponta };
                let fio_12: number[];
                export { fio_12 as fio };
            }
            export { E_4 as E };
        }
        export { correr_9 as correr };
        export namespace mirar_1 {
            export namespace E_5 {
                let mao_23: number[];
                export { mao_23 as mao };
                let ponta_23: number[];
                export { ponta_23 as ponta };
                let fio_13: number[];
                export { fio_13 as fio };
                export namespace curto_1 {
                    let mao_24: number[];
                    export { mao_24 as mao };
                    let ponta_24: number[];
                    export { ponta_24 as ponta };
                    let fio_14: number[];
                    export { fio_14 as fio };
                }
                export { curto_1 as curto };
            }
            export { E_5 as E };
            export namespace corpo_2 {
                let Tronco_2: number[];
                export { Tronco_2 as Tronco };
                let Cabeca_2: number[];
                export { Cabeca_2 as Cabeca };
            }
            export { corpo_2 as corpo };
        }
        export { mirar_1 as mirar };
        let balanco_9: number;
        export { balanco_9 as balanco };
    }
}
