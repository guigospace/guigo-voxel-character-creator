// clipPreloader.js — cria no carregamento os clipes de um corpo com as armas (ou roupas) que ele ainda vai usar.
//
//   const pronto = createClipPreloader(rival.config, { clips: ['Idle', 'Walk', 'Run', 'Attack'] });
//   pronto.prepare({ rightWeapon: 'sword1H' });        // uma arma por chamada: o jogo reparte o trabalho entre os quadros
//   pronto.prepare({ rightWeapon: 'spear' });
//   pronto.has({ rightWeapon: 'spear' });              // true: trocar para ela não cria clipe nenhum da lista
//   rival.updateConfig({ rightWeapon: 'spear' }, { mixer });
//   pronto.release();                                   // solta os clipes que mais ninguém usa
//
// Só vale para personagens criados com o mesmo cache ({ cache: true } = o do módulo). Corpos que só diferem no cabelo
// ou nas cores dividem os clipes que não medem o contorno (Idle, Walk, Run, Attack…): o segundo corpo sai quase de graça.

import { createCharacter } from './character.js';
import { sharedCharacterCache, clipKey } from './characterCache.js';
import { normalize } from './options.js';

/**
 * @typedef {object} ClipPreloader
 * @property {(values?: object, names?: string[]) => void} prepare cria e segura os clipes do corpo com estes valores
 *   trocados (rightWeapon, leftWeapon, top…); `names` substitui a lista de clipes nesta chamada
 * @property {(values?: object) => boolean} has este conjunto já foi preparado?
 * @property {() => void} release solta tudo (os clipes em uso por algum personagem continuam)
 */

/**
 * @param {object} config configuração do personagem
 * @param {{ cache?: true | import('./characterCache.js').CharacterCache, clips?: string[] }} [options] clips: nomes a
 *   preparar (padrão: todos os do pacote, bem mais demorado). Nomes que o corpo não tem são ignorados
 * @returns {ClipPreloader}
 */
export function createClipPreloader(config, { cache = true, clips } = {}) {
  const cc = cache === true ? sharedCharacterCache() : cache;
  /** @type {import('./character.js').Character | null} */ let body = null;
  /** @type {Map<string, string>} */ const held = new Map();   // configuração → conjunto seguro no cache
  const full = (values) => normalize({ ...config, ...values }, []);
  const idOf = (cfg) => JSON.stringify(Object.entries(cfg).sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    prepare(values = {}, names = clips) {
      const cfg = full(values), id = idOf(cfg);
      if (body) body.updateConfig(cfg, { warnings: [] }); else body = createCharacter(cfg, { cache: cc });
      body.prepareClips(names && names.filter((n) => body.hasClip(n)));
      if (held.has(id)) return;
      const key = clipKey(body.group, body.measurements, body.config);
      if (cc.retainClips(key)) held.set(id, key);
    },
    has: (values = {}) => held.has(idOf(full(values))),
    release() {
      for (const key of held.values()) cc.releaseClips(key);
      held.clear();
      if (body) { body.dispose(); body = null; }
    },
  };
}
