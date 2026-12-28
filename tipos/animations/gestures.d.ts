/** Valor (número ou vetor) no tempo t de uma trilha [[t, valor, ease?], …]; `ease` é a curva que chega à chave. */
export function track(t: any, keys: any): any;
/** Pulso suave e periódico (f em 0..1) com pico 1 em `center` e largura total `width`. */
export function pulse(f: any, center: any, width: any): number;
/**
 * Prepara os gestos de um personagem. Chame dentro de um clipe adiado (`Nome: () => gestureKit(ctx).once(…)`): a pose
 * das mãos armadas só existe depois que todas as fábricas rodaram.
 * @param {import('./base.js').ClipContext} ctx
 */
export function gestureKit(ctx: import("./base.js").ClipContext): {
    headOnly: any;
    front: number;
    /** Clipe de uma vez só: começa e termina no Idle (`f(0)` e `f(dur)` devem ter w = 0 e corpo neutro). */
    once: (name: any, dur: any, fn: any) => any;
    /** Clipe em laço: f recebe a fração 0..1. */
    loop: (name: any, dur: any, fn: any) => any;
};
export function easeInOut(u: any): number;
