export { POSES as WEAPON_POSES };
declare namespace POSES {
    namespace espada1M {
        namespace hold {
            namespace D {
                let hand: number[];
                let tip: number[];
            }
        }
        namespace run {
            export namespace D_1 {
                let hand_1: number[];
                export { hand_1 as hand };
                let tip_1: number[];
                export { tip_1 as tip };
            }
            export { D_1 as D };
        }
        let swing: number;
        namespace attack {
            let dur: number;
            let keys: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge?: undefined;
                };
                hold?: undefined;
            })[];
        }
    }
    namespace espada2M {
        export namespace hold_1 {
            export namespace D_2 {
                let hand_2: number[];
                export { hand_2 as hand };
                let tip_2: number[];
                export { tip_2 as tip };
                export let edge: number[];
                export let free: boolean;
            }
            export { D_2 as D };
        }
        export { hold_1 as hold };
        export namespace run_1 {
            export namespace D_3 {
                let hand_3: number[];
                export { hand_3 as hand };
                let tip_3: number[];
                export { tip_3 as tip };
                let edge_1: number[];
                export { edge_1 as edge };
                let free_1: boolean;
                export { free_1 as free };
            }
            export { D_3 as D };
        }
        export { run_1 as run };
        let swing_1: number;
        export { swing_1 as swing };
        export namespace attack_1 {
            let dur_1: number;
            export { dur_1 as dur };
            let keys_1: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
            })[];
            export { keys_1 as keys };
        }
        export { attack_1 as attack };
    }
    namespace machado2M {
        export namespace hold_2 {
            export namespace D_4 {
                let hand_4: number[];
                export { hand_4 as hand };
                let tip_4: number[];
                export { tip_4 as tip };
                let edge_2: number[];
                export { edge_2 as edge };
                let free_2: boolean;
                export { free_2 as free };
            }
            export { D_4 as D };
        }
        export { hold_2 as hold };
        export namespace run_2 {
            export namespace D_5 {
                let hand_5: number[];
                export { hand_5 as hand };
                let tip_5: number[];
                export { tip_5 as tip };
                let edge_3: number[];
                export { edge_3 as edge };
                let free_3: boolean;
                export { free_3 as free };
            }
            export { D_5 as D };
        }
        export { run_2 as run };
        let swing_2: number;
        export { swing_2 as swing };
        export namespace attack_2 {
            let dur_2: number;
            export { dur_2 as dur };
            let keys_2: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
            })[];
            export { keys_2 as keys };
        }
        export { attack_2 as attack };
    }
    namespace lanca {
        export namespace hold_3 {
            export namespace D_6 {
                let hand_6: number[];
                export { hand_6 as hand };
                let tip_6: number[];
                export { tip_6 as tip };
            }
            export { D_6 as D };
        }
        export { hold_3 as hold };
        export namespace run_3 {
            export namespace D_7 {
                let hand_7: number[];
                export { hand_7 as hand };
                let tip_7: number[];
                export { tip_7 as tip };
            }
            export { D_7 as D };
        }
        export { run_3 as run };
        let swing_3: number;
        export { swing_3 as swing };
        export namespace attack_3 {
            let dur_3: number;
            export { dur_3 as dur };
            let keys_3: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
            })[];
            export { keys_3 as keys };
        }
        export { attack_3 as attack };
    }
    namespace adaga {
        export namespace hold_4 {
            export namespace D_8 {
                let hand_8: number[];
                export { hand_8 as hand };
                let tip_8: number[];
                export { tip_8 as tip };
            }
            export { D_8 as D };
        }
        export { hold_4 as hold };
        export namespace run_4 {
            export namespace D_9 {
                let hand_9: number[];
                export { hand_9 as hand };
                let tip_9: number[];
                export { tip_9 as tip };
            }
            export { D_9 as D };
        }
        export { run_4 as run };
        let swing_4: number;
        export { swing_4 as swing };
        export namespace attack_4 {
            let dur_4: number;
            export { dur_4 as dur };
            let keys_4: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
            })[];
            export { keys_4 as keys };
        }
        export { attack_4 as attack };
    }
    namespace varinha {
        export namespace hold_5 {
            export namespace D_10 {
                let hand_10: number[];
                export { hand_10 as hand };
                let tip_10: number[];
                export { tip_10 as tip };
            }
            export { D_10 as D };
        }
        export { hold_5 as hold };
        export namespace run_5 {
            export namespace D_11 {
                let hand_11: number[];
                export { hand_11 as hand };
                let tip_11: number[];
                export { tip_11 as tip };
            }
            export { D_11 as D };
        }
        export { run_5 as run };
        let swing_5: number;
        export { swing_5 as swing };
        export namespace attack_5 {
            let dur_5: number;
            export { dur_5 as dur };
            let keys_5: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
            })[];
            export { keys_5 as keys };
        }
        export { attack_5 as attack };
    }
    namespace cajado {
        export namespace hold_6 {
            export namespace D_12 {
                let hand_12: number[];
                export { hand_12 as hand };
                let tip_12: number[];
                export { tip_12 as tip };
            }
            export { D_12 as D };
        }
        export { hold_6 as hold };
        export namespace run_6 {
            export namespace D_13 {
                let hand_13: number[];
                export { hand_13 as hand };
                let tip_13: number[];
                export { tip_13 as tip };
            }
            export { D_13 as D };
        }
        export { run_6 as run };
        let swing_6: number;
        export { swing_6 as swing };
        export namespace attack_6 {
            let dur_6: number;
            export { dur_6 as dur };
            let keys_6: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                };
                hold?: undefined;
            })[];
            export { keys_6 as keys };
        }
        export { attack_6 as attack };
    }
    namespace besta {
        export namespace hold_7 {
            export namespace D_14 {
                let hand_14: number[];
                export { hand_14 as hand };
                let tip_14: number[];
                export { tip_14 as tip };
                let edge_4: number[];
                export { edge_4 as edge };
                let free_4: boolean;
                export { free_4 as free };
            }
            export { D_14 as D };
        }
        export { hold_7 as hold };
        export namespace run_7 {
            export namespace D_15 {
                let hand_15: number[];
                export { hand_15 as hand };
                let tip_15: number[];
                export { tip_15 as tip };
                let edge_5: number[];
                export { edge_5 as edge };
                let free_5: boolean;
                export { free_5 as free };
            }
            export { D_15 as D };
        }
        export { run_7 as run };
        export namespace aim {
            export namespace D_16 {
                let hand_16: number[];
                export { hand_16 as hand };
                let tip_16: number[];
                export { tip_16 as tip };
                let edge_6: number[];
                export { edge_6 as edge };
                let free_6: boolean;
                export { free_6 as free };
            }
            export { D_16 as D };
            export namespace body {
                let Tronco: number[];
                let Cabeca: number[];
            }
        }
        let swing_7: number;
        export { swing_7 as swing };
        export namespace attack_7 {
            let dur_7: number;
            export { dur_7 as dur };
            let keys_7: ({
                t: number;
                hold: boolean;
                aim?: undefined;
                linear?: undefined;
                p?: undefined;
                D?: undefined;
            } | {
                t: number;
                aim: boolean;
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    free: boolean;
                };
                hold?: undefined;
                aim?: undefined;
            })[];
            export { keys_7 as keys };
        }
        export { attack_7 as attack };
    }
    namespace escudo {
        export namespace hold_8 {
            namespace E {
                let hand_17: number[];
                export { hand_17 as hand };
                let tip_17: number[];
                export { tip_17 as tip };
                let edge_7: number[];
                export { edge_7 as edge };
            }
        }
        export { hold_8 as hold };
        export namespace run_8 {
            export namespace E_1 {
                let hand_18: number[];
                export { hand_18 as hand };
                let tip_18: number[];
                export { tip_18 as tip };
                let edge_8: number[];
                export { edge_8 as edge };
            }
            export { E_1 as E };
        }
        export { run_8 as run };
        export namespace block {
            export namespace E_2 {
                let hand_19: number[];
                export { hand_19 as hand };
                let tip_19: number[];
                export { tip_19 as tip };
                let edge_9: number[];
                export { edge_9 as edge };
                export namespace short {
                    let hand_20: number[];
                    export { hand_20 as hand };
                    let tip_20: number[];
                    export { tip_20 as tip };
                    let edge_10: number[];
                    export { edge_10 as edge };
                }
            }
            export { E_2 as E };
            export namespace body_1 {
                let Tronco_1: number[];
                export { Tronco_1 as Tronco };
                let Cabeca_1: number[];
                export { Cabeca_1 as Cabeca };
            }
            export { body_1 as body };
        }
        let swing_8: number;
        export { swing_8 as swing };
        export namespace attack_8 {
            let dur_8: number;
            export { dur_8 as dur };
            let keys_8: ({
                t: number;
                hold: boolean;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    short: {
                        hand: number[];
                        tip: number[];
                        edge: number[];
                    };
                };
                hold?: undefined;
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
                    hand: number[];
                    tip: number[];
                    edge: number[];
                    short: {
                        hand: number[];
                        tip: number[];
                        edge: number[];
                    };
                };
                hold?: undefined;
            })[];
            export { keys_8 as keys };
        }
        export { attack_8 as attack };
    }
    namespace arco {
        export namespace hold_9 {
            export namespace E_3 {
                let hand_21: number[];
                export { hand_21 as hand };
                let tip_21: number[];
                export { tip_21 as tip };
                let edge_11: number[];
                export { edge_11 as edge };
            }
            export { E_3 as E };
        }
        export { hold_9 as hold };
        export namespace run_9 {
            export namespace E_4 {
                let hand_22: number[];
                export { hand_22 as hand };
                let tip_22: number[];
                export { tip_22 as tip };
                let edge_12: number[];
                export { edge_12 as edge };
            }
            export { E_4 as E };
        }
        export { run_9 as run };
        export namespace aim_1 {
            export namespace E_5 {
                let hand_23: number[];
                export { hand_23 as hand };
                let tip_23: number[];
                export { tip_23 as tip };
                let edge_13: number[];
                export { edge_13 as edge };
                export namespace short_1 {
                    let hand_24: number[];
                    export { hand_24 as hand };
                    let tip_24: number[];
                    export { tip_24 as tip };
                    let edge_14: number[];
                    export { edge_14 as edge };
                }
                export { short_1 as short };
            }
            export { E_5 as E };
            export namespace body_2 {
                let Tronco_2: number[];
                export { Tronco_2 as Tronco };
                let Cabeca_2: number[];
                export { Cabeca_2 as Cabeca };
            }
            export { body_2 as body };
        }
        export { aim_1 as aim };
        let swing_9: number;
        export { swing_9 as swing };
    }
}
