// vida.js — "vida no rosto": piscar automático e boca falando, sem DOM e sem relógio global.
//
//   const vida = criarVida(malhaRosto, p.config, { pele: cor, assar, semente: 7 });
//   // a cada quadro:  vida.atualizar(dt);
//   vida.falar('Bem-vinda, viajante!');   // ou vida.falar(2.5) (segundos)
//   vida.calar();  vida.mudarExpressao('feliz');  vida.liberar();
//
// Custo por quadro: só contas simples; a malha troca de geometria (já pronta no cache) quando o estado muda.
import { geometriasRosto, geometriaCabeca, montarRosto } from './rosto.js';

/** Gerador pseudoaleatório determinístico (mulberry32). */
function aleatorioVida(semente) {
  let a = (Math.floor(Number(semente) || 0) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TROCAS_POR_SEGUNDO = 11;
const VOGAIS = { a: 'aberta', e: 'entreaberta', i: 'entreaberta', o: 'o', u: 'o' };

/** Converte um texto em formas de boca (uma por vogal; b/m/p fecham os lábios; pontuação faz pausa). */
export function formasDoTexto(texto) {
  const t = String(texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const f = [];
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (VOGAIS[ch]) {
      // 'ã/õ' perdem o til na normalização e viram a/o: aceitável; ditongos repetidos contam uma vez
      if (f[f.length - 1] !== VOGAIS[ch] || !VOGAIS[t[i - 1]]) f.push(VOGAIS[ch]);
    } else if ('bmp'.includes(ch)) f.push('fechada');
    else if (',.;:!?'.includes(ch)) f.push('fechada', 'fechada');
  }
  return f.length ? f : ['entreaberta'];
}

/**
 * @typedef {object} Vida
 * @property {(dt: number) => boolean} atualizar avança o tempo (segundos); devolve true se a geometria mudou
 * @property {(o: number | string) => number} falar duração em segundos ou texto; devolve a duração prevista
 * @property {() => void} calar para a fala (boca fecha)
 * @property {(nome: string) => void} mudarExpressao refaz o cache para a nova expressão
 * @property {() => void} liberar libera as geometrias do cache
 * @property {boolean} falando
 * @property {{ piscar: number, boca: string }} estado
 */

/**
 * Liga piscar e fala a uma malha de rosto (a malha 'Rosto' do personagem).
 * @param {import('three').Mesh} malha malha do rosto (troca-se `malha.geometry`)
 * @param {object} cfg configuração normalizada do personagem
 * @param {{ pele: any, assar?: number, semente?: number, preaquecer?: boolean, piscarAuto?: boolean }} opcoes
 *   preaquecer (padrão true): gera as 12 geometrias já na criação; false = sob demanda (primeira vez de cada estado).
 *   piscarAuto (padrão true): false desliga o piscar automático.
 * @returns {Vida}
 */
export function criarVida(malha, cfg, { pele, assar = 0, semente = 1, preaquecer = true, piscarAuto = true } = {}) {
  const rnd = aleatorioVida(semente);
  const c = { ...cfg };
  let cache = geometriasRosto(c, pele, assar);
  const usarGeometria = () => {
    const g = cache.obter(estado);
    if (malha.geometry !== g) { malha.geometry = g; return true; }
    return false;
  };
  const estado = { piscar: 0, boca: 'fechada' };

  // geometria inicial: troca a da malha (idêntica ao rosto parado) pela do cache
  const original = malha.geometry;
  if (preaquecer) cache.preparar();
  usarGeometria();
  if (original && original !== malha.geometry) original.dispose();

  // ---- piscar ----
  let tPiscar = 2 + rnd() * 4;                // segundos até a próxima piscada
  /** @type {Array<[number, number]>} */ let fila = [];      // [piscar, duração] restantes
  let tFila = 0;
  const sorteiaPiscada = () => {
    fila = [[1, 0.04], [2, 0.07], [1, 0.04]];                 // ≈ 0,15 s
    if (rnd() < 0.2) fila.push([0, 0.1], [1, 0.04], [2, 0.07], [1, 0.04]);   // piscada dupla
    tFila = fila[0][1];
    estado.piscar = fila[0][0];
  };

  // ---- fala ----
  /** @type {string[]} */ let formas = [];
  let iForma = 0, tForma = 0, falando = false, tRestante = 0, ultimaForma = '';
  const intervalo = () => (1 / TROCAS_POR_SEGUNDO) * (0.85 + rnd() * 0.3);
  const sorteiaForma = () => {
    // aberta e entreaberta mais comuns; fechada entre palavras; nunca repete a anterior
    const tabela = ['entreaberta', 'aberta', 'aberta', 'o', 'fechada', 'entreaberta'];
    let f; do f = tabela[Math.floor(rnd() * tabela.length)]; while (f === ultimaForma);
    return f;
  };

  const vida = {
    atualizar(dt) {
      if (dt > 0.25) dt = 0.25;                // aba em segundo plano: não dispare uma rajada de piscadas
      // piscar
      if (piscarAuto || fila.length) {
        if (fila.length) {
          tFila -= dt;
          while (fila.length && tFila <= 0) {
            const resto = -tFila;
            fila.shift();
            if (!fila.length) { estado.piscar = 0; tPiscar = 2 + rnd() * 4; break; }
            estado.piscar = fila[0][0]; tFila = fila[0][1] - resto;
          }
        } else if (piscarAuto) {
          tPiscar -= dt;
          if (tPiscar <= 0) sorteiaPiscada();
        }
      }
      // fala
      if (falando) {
        tForma -= dt; tRestante -= dt;
        if (tRestante <= 0 && !formas.length) { falando = false; estado.boca = 'fechada'; }
        else if (tForma <= 0) {
          tForma += intervalo(); if (tForma < 0) tForma = 0;
          if (formas.length) {
            if (iForma >= formas.length) { falando = false; estado.boca = 'fechada'; }
            else { estado.boca = formas[iForma++]; }
          } else estado.boca = sorteiaForma();
          ultimaForma = estado.boca;
        }
      }
      return usarGeometria();
    },
    falar(o) {
      falando = true; tForma = 0; iForma = 0;
      if (typeof o === 'number') { formas = []; tRestante = Math.max(0, o); return tRestante; }
      formas = formasDoTexto(o); tRestante = formas.length / TROCAS_POR_SEGUNDO;
      return tRestante;
    },
    calar() { falando = false; formas = []; estado.boca = 'fechada'; usarGeometria(); },
    mudarExpressao(nome) {
      c.expressao = nome;
      const antigo = cache;
      cache = geometriasRosto(c, pele, assar);
      if (preaquecer) cache.preparar();
      usarGeometria();
      antigo.dispose();
    },
    liberar() {
      malha.geometry = geometriaCabeca(montarRosto(c), pele, assar);   // a malha continua válida (rosto parado)
      cache.dispose();
    },
    get falando() { return falando; },
    get estado() { return { ...estado }; },
  };
  return vida;
}
