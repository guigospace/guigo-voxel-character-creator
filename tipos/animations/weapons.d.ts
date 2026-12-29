export { heldArms } from "./held.js";
export { POSES as WEAPON_POSES };
declare namespace POSES {
    namespace sword1H {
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
            let impact: number;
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
    namespace sword2H {
        export namespace hold_1 {
            export { GUARD_2H as D };
            export { HEAD_UP as shortBody };
        }
        export { hold_1 as hold };
        export namespace run_1 {
            export { GUARD_2H_RUN as D };
            export { HEAD_UP as shortBody };
        }
        export { run_1 as run };
        let swing_1: number;
        export { swing_1 as swing };
        export { STRIKE_SWORD as attack };
        export namespace attack2 {
            export { dur };
            export { impact };
            export namespace arc {
                let from: number[];
                let to: number[];
                namespace short {
                    let from_1: number[];
                    export { from_1 as from };
                    let to_1: number[];
                    export { to_1 as to };
                }
            }
            let keys_1: any[];
            export { keys_1 as keys };
        }
        export namespace attack3 {
            export { dur };
            export { impact };
            export namespace spin {
                let from_2: number;
                export { from_2 as from };
                let to_2: any;
                export { to_2 as to };
                export let hop: number;
            }
            export namespace arc_1 {
                let from_3: number[];
                export { from_3 as from };
                let to_3: number[];
                export { to_3 as to };
                export namespace short_1 {
                    let from_4: number[];
                    export { from_4 as from };
                    let to_4: number[];
                    export { to_4 as to };
                }
                export { short_1 as short };
            }
            export { arc_1 as arc };
            let keys_2: any[];
            export { keys_2 as keys };
        }
        export namespace guard {
            export namespace D_2 {
                let hand_2: number[];
                export { hand_2 as hand };
                export let mid: boolean;
                export let chin: number;
                let tip_2: number[];
                export { tip_2 as tip };
                export let edge: number[];
                export namespace short_2 {
                    let hand_3: number[];
                    export { hand_3 as hand };
                    let chin_1: number;
                    export { chin_1 as chin };
                    let tip_3: number[];
                    export { tip_3 as tip };
                    let edge_1: number[];
                    export { edge_1 as edge };
                }
                export { short_2 as short };
            }
            export { D_2 as D };
        }
        export { ACTIONS_2H as actions };
    }
    namespace axe2H {
        export namespace hold_2 {
            let D_3: any;
            export { D_3 as D };
            export { HEAD_UP as shortBody };
        }
        export { hold_2 as hold };
        export namespace run_2 {
            let D_4: any;
            export { D_4 as D };
            export { HEAD_UP as shortBody };
        }
        export { run_2 as run };
        let swing_2: number;
        export { swing_2 as swing };
        export { STRIKE_AXE as attack };
        export namespace attack2_1 { }
        export { attack2_1 as attack2 };
        export namespace attack3_1 { }
        export { attack3_1 as attack3 };
        export namespace guard_1 {
            export namespace D_5 {
                let hand_4: number[];
                export { hand_4 as hand };
                let mid_1: boolean;
                export { mid_1 as mid };
                let chin_2: number;
                export { chin_2 as chin };
                let tip_4: number[];
                export { tip_4 as tip };
                let edge_2: number[];
                export { edge_2 as edge };
                export namespace short_3 {
                    let hand_5: number[];
                    export { hand_5 as hand };
                    let chin_3: number;
                    export { chin_3 as chin };
                    let tip_5: number[];
                    export { tip_5 as tip };
                    let edge_3: number[];
                    export { edge_3 as edge };
                }
                export { short_3 as short };
            }
            export { D_5 as D };
        }
        export { guard_1 as guard };
        export { ACTIONS_2H as actions };
    }
    namespace spear {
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
        export namespace attack_1 {
            let dur_1: number;
            export { dur_1 as dur };
            let impact_1: number;
            export { impact_1 as impact };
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
        export { attack_1 as attack };
    }
    namespace dagger {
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
        export namespace attack_2 {
            let dur_2: number;
            export { dur_2 as dur };
            let impact_2: number;
            export { impact_2 as impact };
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
        export { attack_2 as attack };
    }
    namespace wand {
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
        export namespace attack_3 {
            let dur_3: number;
            export { dur_3 as dur };
            let impact_3: number;
            export { impact_3 as impact };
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
        export { attack_3 as attack };
    }
    namespace staff {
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
        export namespace attack_4 {
            let dur_4: number;
            export { dur_4 as dur };
            let impact_4: number;
            export { impact_4 as impact };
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
        export { attack_4 as attack };
    }
    namespace crossbow {
        export namespace hold_7 {
            export namespace D_14 {
                let hand_14: number[];
                export { hand_14 as hand };
                let mid_2: boolean;
                export { mid_2 as mid };
                let tip_14: number[];
                export { tip_14 as tip };
                let edge_4: number[];
                export { edge_4 as edge };
                export namespace short_4 {
                    let hand_15: number[];
                    export { hand_15 as hand };
                    let tip_15: number[];
                    export { tip_15 as tip };
                    let edge_5: number[];
                    export { edge_5 as edge };
                }
                export { short_4 as short };
            }
            export { D_14 as D };
            export namespace body {
                let Tronco: number[];
                let Cabeca: number[];
            }
            export namespace shortBody {
                let Tronco_1: number[];
                export { Tronco_1 as Tronco };
                let Cabeca_1: number[];
                export { Cabeca_1 as Cabeca };
            }
        }
        export { hold_7 as hold };
        export namespace run_7 {
            export namespace D_15 {
                let hand_16: number[];
                export { hand_16 as hand };
                let mid_3: boolean;
                export { mid_3 as mid };
                let tip_16: number[];
                export { tip_16 as tip };
                let edge_6: number[];
                export { edge_6 as edge };
                export namespace short_5 {
                    let hand_17: number[];
                    export { hand_17 as hand };
                    let tip_17: number[];
                    export { tip_17 as tip };
                    let edge_7: number[];
                    export { edge_7 as edge };
                }
                export { short_5 as short };
            }
            export { D_15 as D };
            export namespace body_1 {
                let Tronco_2: number[];
                export { Tronco_2 as Tronco };
                let Cabeca_2: number[];
                export { Cabeca_2 as Cabeca };
            }
            export { body_1 as body };
            export namespace shortBody_1 {
                let Tronco_3: number[];
                export { Tronco_3 as Tronco };
                let Cabeca_3: number[];
                export { Cabeca_3 as Cabeca };
            }
            export { shortBody_1 as shortBody };
        }
        export { run_7 as run };
        export namespace aim {
            export namespace D_16 {
                let hand_18: number[];
                export { hand_18 as hand };
                let mid_4: boolean;
                export { mid_4 as mid };
                let tip_18: number[];
                export { tip_18 as tip };
                let edge_8: number[];
                export { edge_8 as edge };
                export namespace short_6 {
                    let hand_19: number[];
                    export { hand_19 as hand };
                    let tip_19: number[];
                    export { tip_19 as tip };
                    let edge_9: number[];
                    export { edge_9 as edge };
                }
                export { short_6 as short };
            }
            export { D_16 as D };
            export namespace body_2 {
                let Tronco_4: number[];
                export { Tronco_4 as Tronco };
                let Cabeca_4: number[];
                export { Cabeca_4 as Cabeca };
            }
            export { body_2 as body };
            export namespace shortBody_2 {
                let Tronco_5: number[];
                export { Tronco_5 as Tronco };
                let Cabeca_5: number[];
                export { Cabeca_5 as Cabeca };
            }
            export { shortBody_2 as shortBody };
        }
        export namespace prone {
            let hand_20: number[];
            export { hand_20 as hand };
            let tip_20: number[];
            export { tip_20 as tip };
            let edge_10: number[];
            export { edge_10 as edge };
            export let chest: number;
        }
        let swing_7: number;
        export { swing_7 as swing };
        export namespace attack_5 {
            let dur_5: number;
            export { dur_5 as dur };
            let impact_5: number;
            export { impact_5 as impact };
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
                    mid: boolean;
                    tip: number[];
                    edge: number[];
                };
                hold?: undefined;
                aim?: undefined;
            })[];
            export { keys_7 as keys };
        }
        export { attack_5 as attack };
    }
    namespace shield {
        export namespace hold_8 {
            namespace E {
                let hand_21: number[];
                export { hand_21 as hand };
                let tip_21: number[];
                export { tip_21 as tip };
                let edge_11: number[];
                export { edge_11 as edge };
            }
        }
        export { hold_8 as hold };
        export namespace run_8 {
            export namespace E_1 {
                let hand_22: number[];
                export { hand_22 as hand };
                let tip_22: number[];
                export { tip_22 as tip };
                let edge_12: number[];
                export { edge_12 as edge };
                export namespace short_7 {
                    let hand_23: number[];
                    export { hand_23 as hand };
                    let tip_23: number[];
                    export { tip_23 as tip };
                    let edge_13: number[];
                    export { edge_13 as edge };
                }
                export { short_7 as short };
            }
            export { E_1 as E };
        }
        export { run_8 as run };
        export namespace block {
            export namespace E_2 {
                let hand_24: number[];
                export { hand_24 as hand };
                let tip_24: number[];
                export { tip_24 as tip };
                let edge_14: number[];
                export { edge_14 as edge };
                export namespace short_8 {
                    let hand_25: number[];
                    export { hand_25 as hand };
                    let tip_25: number[];
                    export { tip_25 as tip };
                    let edge_15: number[];
                    export { edge_15 as edge };
                }
                export { short_8 as short };
            }
            export { E_2 as E };
            export namespace body_3 {
                let Tronco_6: number[];
                export { Tronco_6 as Tronco };
                let Cabeca_6: number[];
                export { Cabeca_6 as Cabeca };
            }
            export { body_3 as body };
        }
        let swing_8: number;
        export { swing_8 as swing };
        export namespace attack_6 {
            let dur_6: number;
            export { dur_6 as dur };
            let impact_6: number;
            export { impact_6 as impact };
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
        export { attack_6 as attack };
    }
    namespace bow {
        export namespace hold_9 {
            export namespace E_3 {
                let hand_26: number[];
                export { hand_26 as hand };
                let tip_26: number[];
                export { tip_26 as tip };
                let edge_16: number[];
                export { edge_16 as edge };
            }
            export { E_3 as E };
        }
        export { hold_9 as hold };
        export namespace run_9 {
            export namespace E_4 {
                let hand_27: number[];
                export { hand_27 as hand };
                let tip_27: number[];
                export { tip_27 as tip };
                let edge_17: number[];
                export { edge_17 as edge };
            }
            export { E_4 as E };
        }
        export { run_9 as run };
        export namespace aim_1 {
            export namespace E_5 {
                let hand_28: number[];
                export { hand_28 as hand };
                let tip_28: number[];
                export { tip_28 as tip };
                let edge_18: number[];
                export { edge_18 as edge };
                export namespace short_9 {
                    let hand_29: number[];
                    export { hand_29 as hand };
                    let tip_29: number[];
                    export { tip_29 as tip };
                }
                export { short_9 as short };
            }
            export { E_5 as E };
            export namespace body_4 {
                let Tronco_7: number[];
                export { Tronco_7 as Tronco };
                let Cabeca_7: number[];
                export { Cabeca_7 as Cabeca };
            }
            export { body_4 as body };
        }
        export { aim_1 as aim };
        export namespace lift {
            let hand_30: number[];
            export { hand_30 as hand };
            let tip_30: number[];
            export { tip_30 as tip };
            let edge_19: number[];
            export { edge_19 as edge };
        }
        export namespace pass {
            let hand_31: number[];
            export { hand_31 as hand };
            let tip_31: number[];
            export { tip_31 as tip };
            let edge_20: number[];
            export { edge_20 as edge };
        }
        export let draw: number;
        export let shortDraw: number;
        export namespace prone_1 {
            let hand_32: number[];
            export { hand_32 as hand };
            let tip_32: number[];
            export { tip_32 as tip };
            let edge_21: number[];
            export { edge_21 as edge };
            let chest_1: number;
            export { chest_1 as chest };
        }
        export { prone_1 as prone };
        let swing_9: number;
        export { swing_9 as swing };
    }
}
declare namespace GUARD_2H {
    let hand_33: number[];
    export { hand_33 as hand };
    let mid_5: boolean;
    export { mid_5 as mid };
    let chin_4: number;
    export { chin_4 as chin };
    let tip_33: number[];
    export { tip_33 as tip };
    let edge_22: number[];
    export { edge_22 as edge };
    export namespace short_10 {
        let hand_34: number[];
        export { hand_34 as hand };
        let chin_5: number;
        export { chin_5 as chin };
        let tip_34: number[];
        export { tip_34 as tip };
        let edge_23: number[];
        export { edge_23 as edge };
    }
    export { short_10 as short };
}
declare namespace HEAD_UP {
    let Cabeca_8: number[];
    export { Cabeca_8 as Cabeca };
}
declare namespace GUARD_2H_RUN {
    let hand_35: number[];
    export { hand_35 as hand };
    let mid_6: boolean;
    export { mid_6 as mid };
    let chin_6: number;
    export { chin_6 as chin };
    let tip_35: number[];
    export { tip_35 as tip };
    let edge_24: number[];
    export { edge_24 as edge };
    export namespace short_11 {
        let hand_36: number[];
        export { hand_36 as hand };
        let chin_7: number;
        export { chin_7 as chin };
        let tip_36: number[];
        export { tip_36 as tip };
        let edge_25: number[];
        export { edge_25 as edge };
    }
    export { short_11 as short };
}
declare namespace STRIKE_SWORD {
    let dur_7: number;
    export { dur_7 as dur };
    let impact_7: number;
    export { impact_7 as impact };
    export namespace arc_2 {
        let from_5: number[];
        export { from_5 as from };
        let to_5: number[];
        export { to_5 as to };
        export namespace short_12 {
            let from_6: number[];
            export { from_6 as from };
            let to_6: number[];
            export { to_6 as to };
        }
        export { short_12 as short };
    }
    export { arc_2 as arc };
    let keys_9: any[];
    export { keys_9 as keys };
}
declare namespace ACTIONS_2H {
    namespace Roll {
        let ground: boolean;
    }
    namespace DodgeLeft {
        let ground_1: boolean;
        export { ground_1 as ground };
    }
    namespace DodgeRight {
        let ground_2: boolean;
        export { ground_2 as ground };
    }
    namespace Death {
        let ground_3: boolean;
        export { ground_3 as ground };
    }
    namespace Prone {
        let ground_4: boolean;
        export { ground_4 as ground };
        export let until: number;
        export let release: boolean;
        export namespace D_17 {
            let hand_37: number[];
            export { hand_37 as hand };
            let tip_37: number[];
            export { tip_37 as tip };
            let edge_26: number[];
            export { edge_26 as edge };
        }
        export { D_17 as D };
    }
    namespace ProneWalk {
        let ground_5: boolean;
        export { ground_5 as ground };
        export let always: boolean;
        let release_1: boolean;
        export { release_1 as release };
        export namespace D_18 {
            let hand_38: number[];
            export { hand_38 as hand };
            let tip_38: number[];
            export { tip_38 as tip };
            let edge_27: number[];
            export { edge_27 as edge };
        }
        export { D_18 as D };
    }
    namespace Sit {
        export namespace D_19 {
            let hand_39: number[];
            export { hand_39 as hand };
            let mid_7: boolean;
            export { mid_7 as mid };
            let tip_39: number[];
            export { tip_39 as tip };
            let edge_28: number[];
            export { edge_28 as edge };
            export namespace short_13 {
                let hand_40: number[];
                export { hand_40 as hand };
                let tip_40: number[];
                export { tip_40 as tip };
            }
            export { short_13 as short };
        }
        export { D_19 as D };
        let until_1: number;
        export { until_1 as until };
    }
}
declare namespace STRIKE_AXE {
    let dur_8: number;
    export { dur_8 as dur };
    let impact_8: number;
    export { impact_8 as impact };
    export namespace arc_3 {
        let from_7: number[];
        export { from_7 as from };
        let to_7: number[];
        export { to_7 as to };
        export namespace short_14 {
            let from_8: number[];
            export { from_8 as from };
            let to_8: number[];
            export { to_8 as to };
        }
        export { short_14 as short };
    }
    export { arc_3 as arc };
    let keys_10: any[];
    export { keys_10 as keys };
}
