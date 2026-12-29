/**
 * @typedef {object} RideOptions
 * @property {string | import('./definitions.js').MountDefinition} [mount] id registrado ou definição (padrão: `config.type` da montaria)
 * @property {string} [style] postura (padrão: a da definição, ou 'auto')
 * @property {boolean | { color1?: string, color2?: string, length?: number } | THREE.Object3D} [saddle] sela: true (padrão), cores, um objeto seu ou false
 * @property {boolean} [reins] rédeas visíveis (padrão true, se a definição as tiver)
 * @property {string} [state] estado inicial (padrão 'idle')
 * @property {THREE.AnimationMixer} [mixer] mixer do personagem (padrão: um novo)
 * @property {THREE.AnimationMixer} [mountMixer] mixer da montaria (padrão: um novo)
 */
/**
 * @typedef {object} Ride
 * @property {any} character
 * @property {any} mount
 * @property {ReturnType<typeof mountDefinition>} definition
 * @property {string} style postura em uso
 * @property {string} state estado atual
 * @property {string[]} states estados que esta montaria tem
 * @property {string | null} action ação do cavaleiro em curso
 * @property {{ active: boolean, yaw: number, pitch: number, onTarget: boolean }} aiming mira atual (graus, em relação à montaria); onTarget = o alvo está dentro do alcance do giro
 * @property {THREE.AnimationMixer} mixer
 * @property {THREE.AnimationMixer} mountMixer
 * @property {(name: string, options?: { fade?: number, rate?: number }) => boolean} setState
 * @property {(name: string, options?: { fade?: number, from?: number, rate?: number, loop?: boolean }) => boolean} play toca qualquer clipe do personagem na versão montada ('Attack2', 'Wave', um seu…); false se não existir ou não couber na sela
 * @property {(options?: { fade?: number }) => boolean} attack golpe ou tiro da arma; mirando, atira sem baixar a arma
 * @property {(options?: { fade?: number }) => boolean} fire rajada contínua (armas automáticas) até stop()
 * @property {(fade?: number) => void} stop encerra a ação do cavaleiro
 * @property {(name: string, options?: { fade?: number }) => boolean} mountAction toca um clipe da montaria uma vez (mordida, coice, sopro) e volta ao estado
 * @property {(angles?: { yaw?: number, pitch?: number }) => void} aim mira por ângulos (graus): yaw positivo = esquerda da montaria; pitch positivo = para cima
 * @property {(point: THREE.Vector3) => void} aimAt mira num ponto do mundo (chame a cada quadro se ele se mover)
 * @property {() => void} stopAim
 * @property {(type: 'shot' | 'impact' | 'mountImpact' | 'end', listener: (event: any) => void) => () => void} on devolve a função que cancela
 * @property {(dt: number) => void} update
 * @property {(options?: { side?: 1 | -1 }) => void} dismount desmonta ao lado (1 = esquerda, padrão) e encerra
 */
/**
 * Monta um personagem numa criatura. Chame com as duas em repouso (antes de animá-las) ou passe os mixers delas.
 * @param {any} character personagem de createCharacter
 * @param {{ group: THREE.Object3D, clips: Record<string, THREE.AnimationClip>, config?: any }} mount
 * @param {RideOptions} [options]
 * @returns {Ride}
 */
export function createRide(character: any, mount: {
    group: THREE.Object3D;
    clips: Record<string, THREE.AnimationClip>;
    config?: any;
}, options?: RideOptions): Ride;
export namespace RIDING_AIM {
    let yaw: number;
    let hips: number;
    let up: number;
    let down: number;
}
export type RideOptions = {
    /**
     * id registrado ou definição (padrão: `config.type` da montaria)
     */
    mount?: string | import("./definitions.js").MountDefinition;
    /**
     * postura (padrão: a da definição, ou 'auto')
     */
    style?: string;
    /**
     * sela: true (padrão), cores, um objeto seu ou false
     */
    saddle?: boolean | {
        color1?: string;
        color2?: string;
        length?: number;
    } | THREE.Object3D;
    /**
     * rédeas visíveis (padrão true, se a definição as tiver)
     */
    reins?: boolean;
    /**
     * estado inicial (padrão 'idle')
     */
    state?: string;
    /**
     * mixer do personagem (padrão: um novo)
     */
    mixer?: THREE.AnimationMixer;
    /**
     * mixer da montaria (padrão: um novo)
     */
    mountMixer?: THREE.AnimationMixer;
};
export type Ride = {
    character: any;
    mount: any;
    definition: ReturnType<typeof mountDefinition>;
    /**
     * postura em uso
     */
    style: string;
    /**
     * estado atual
     */
    state: string;
    /**
     * estados que esta montaria tem
     */
    states: string[];
    /**
     * ação do cavaleiro em curso
     */
    action: string | null;
    /**
     * mira atual (graus, em relação à montaria); onTarget = o alvo está dentro do alcance do giro
     */
    aiming: {
        active: boolean;
        yaw: number;
        pitch: number;
        onTarget: boolean;
    };
    mixer: THREE.AnimationMixer;
    mountMixer: THREE.AnimationMixer;
    setState: (name: string, options?: {
        fade?: number;
        rate?: number;
    }) => boolean;
    /**
     * toca qualquer clipe do personagem na versão montada ('Attack2', 'Wave', um seu…); false se não existir ou não couber na sela
     */
    play: (name: string, options?: {
        fade?: number;
        from?: number;
        rate?: number;
        loop?: boolean;
    }) => boolean;
    /**
     * golpe ou tiro da arma; mirando, atira sem baixar a arma
     */
    attack: (options?: {
        fade?: number;
    }) => boolean;
    /**
     * rajada contínua (armas automáticas) até stop()
     */
    fire: (options?: {
        fade?: number;
    }) => boolean;
    /**
     * encerra a ação do cavaleiro
     */
    stop: (fade?: number) => void;
    /**
     * toca um clipe da montaria uma vez (mordida, coice, sopro) e volta ao estado
     */
    mountAction: (name: string, options?: {
        fade?: number;
    }) => boolean;
    /**
     * mira por ângulos (graus): yaw positivo = esquerda da montaria; pitch positivo = para cima
     */
    aim: (angles?: {
        yaw?: number;
        pitch?: number;
    }) => void;
    /**
     * mira num ponto do mundo (chame a cada quadro se ele se mover)
     */
    aimAt: (point: THREE.Vector3) => void;
    stopAim: () => void;
    /**
     * devolve a função que cancela
     */
    on: (type: "shot" | "impact" | "mountImpact" | "end", listener: (event: any) => void) => () => void;
    update: (dt: number) => void;
    /**
     * desmonta ao lado (1 = esquerda, padrão) e encerra
     */
    dismount: (options?: {
        side?: 1 | -1;
    }) => void;
};
import * as THREE from 'three';
import { mountDefinition } from './definitions.js';
