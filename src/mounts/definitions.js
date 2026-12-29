// mounts/definitions.js — registro de montarias: o que o cavaleiro precisa saber de um tipo de criatura.
//
//   registerMount('tartaruga', { name: 'Tartaruga', medium: 'water', seat: { bone: 'Corpo' }, states: { swim: { clip: 'Swim', speed: 2 } } });
//
// O pacote não cria a criatura nem depende de quem a cria: serve qualquer objeto com `group` e `clips` (o formato do
// guigo-voxel-creature-creator, o de um GLB carregado…). O id costuma ser o `config.type` da criatura: assim
// createRide(personagem, criatura) acha a definição sozinho. O que a definição não diz vem do meio (MOUNT_MEDIA).

/** @typedef {[number, number, number]} MountVec3 */
/**
 * Um jeito de a montaria se mover (parada, a galope, voando…) e como o cavaleiro a acompanha.
 * @typedef {object} MountState
 * @property {string | string[]} clip clipe da montaria; numa lista vale o primeiro que ela tiver
 * @property {number} [speed] velocidade natural do clipe, em m/s (quem move a montaria é o jogo)
 * @property {number} [rate] velocidade de reprodução do clipe (padrão 1)
 * @property {string} [enter] clipe da montaria tocado uma vez ao entrar neste estado (ex.: 'TakeOff')
 * @property {string} [rider] clipe do cavaleiro neste estado (padrão: a pose de montar com a arma dele)
 * @property {number} [lean] quanto o cavaleiro se inclina para a frente (graus)
 * @property {number} [rise] quanto ele se ergue do assento (voxels)
 * @property {number} [bob] quanto ele sobe e desce com o passo (voxels)
 * @property {number} [wind] quanto a capa se ergue com o vento (graus)
 * @property {number} [neck] quanto o pescoço (os ossos de `duck`) se ergue neste estado (graus)
 * @property {number} [duck] troca o ângulo de `duck` da montaria neste estado (graus; negativo = ergue em vez de baixar)
 */
/**
 * @typedef {object} MountSeat
 * @property {string} [bone] osso que leva o cavaleiro (padrão 'Corpo')
 * @property {number} [z] onde sentar ao longo do osso: 0 = no meio, 1 = na frente, -1 = atrás (padrão 0)
 * @property {number} [lift] voxels acima do que foi medido (padrão 0)
 * @property {number} [top] altura do dorso no osso, em voxels a partir da origem dele (padrão: medida)
 * @property {number} [width] meia largura do dorso onde as pernas passam, em voxels (padrão: medida)
 * @property {number} [follow] quanto o cavaleiro gira junto com o osso: 0 = sempre em pé, 1 = preso (padrão 0,5)
 */
/**
 * @typedef {object} MountDefinition
 * @property {string} name texto da interface
 * @property {'ground' | 'air' | 'water'} medium terra, voador ou água: traz os estados padrão (MOUNT_MEDIA)
 * @property {MountSeat} [seat]
 * @property {string} [style] postura do cavaleiro (registerRidingStyle); padrão 'auto'
 * @property {Record<string, Partial<MountState>>} [states] acrescenta ou ajusta estados do meio
 * @property {{ bones: string, angle: number } | null} [duck] ao mirar para a frente a montaria baixa o pescoço: prefixo dos ossos dele e quantos graus
 * @property {number} [aside] nos golpes de uma mão o tronco vira para a direita (graus), para a arma passar ao lado de um pescoço comprido
 * @property {boolean} [saddle] false = sem sela por padrão (a opção `saddle` de createRide vence)
 * @property {{ bone: string, points: MountVec3[] } | null} [reins] onde as rédeas se prendem (voxels, no osso); null = sem rédeas
 * @property {number} [waterline] só na água: altura da superfície a partir dos pés da montaria (voxels)
 */

/** Estados padrão de cada meio. @type {Record<string, { states: Record<string, MountState> }>} */
export const MOUNT_MEDIA = {
  ground: { states: {
    idle: { clip: 'Idle', speed: 0 },
    walk: { clip: 'Walk', speed: 1.6, lean: 2, bob: 0.3, wind: 4 },
    run: { clip: ['Run', 'Walk'], speed: 6, lean: 14, rise: 1.5, bob: 0.6, wind: 22 },
  } },
  air: { states: {
    idle: { clip: 'Idle', speed: 0 },
    walk: { clip: 'Walk', speed: 1.4, lean: 2, bob: 0.3, wind: 4 },
    run: { clip: ['Run', 'Walk'], speed: 5, lean: 12, rise: 1, bob: 0.6, wind: 18 },
    fly: { clip: ['Fly', 'Run'], speed: 9, enter: 'TakeOff', lean: 14, rise: 0.5, wind: 26 },
    glide: { clip: ['Glide', 'Fly'], speed: 12, lean: 24, rise: 1, wind: 34 },
  } },
  water: { states: {
    idle: { clip: ['Float', 'Idle'], speed: 0 },
    swim: { clip: ['Swim', 'Walk'], speed: 2.5, lean: 4, wind: 6 },
    dash: { clip: ['Dash', 'Run', 'Swim'], speed: 6, lean: 16, rise: 0.5, wind: 24 },
  } },
};

/** @type {Map<string, MountDefinition>} */
const MOUNTS = new Map();

/** Problemas de uma definição de montaria (lista vazia = válida). @param {any} def @returns {string[]} */
export function validateMount(def) {
  const errors = [];
  if (!def || typeof def !== 'object') return ['definição ausente'];
  if (!def.name) errors.push('falta `name`');
  if (!Object.prototype.hasOwnProperty.call(MOUNT_MEDIA, def.medium)) errors.push(`\`medium\` deve ser ${Object.keys(MOUNT_MEDIA).join(', ')}`);
  for (const [n, s] of Object.entries(def.states || {})) {
    const base = MOUNT_MEDIA[def.medium]?.states[n];
    if (!s || typeof s !== 'object') errors.push(`estado "${n}" inválido`);
    else if (!s.clip && !base) errors.push(`estado "${n}" sem \`clip\``);
  }
  for (const k of ['z', 'lift', 'top', 'width', 'follow']) if (def.seat?.[k] !== undefined && !Number.isFinite(def.seat[k])) errors.push(`\`seat.${k}\` deve ser um número`);
  if (def.reins && !(def.reins.bone && Array.isArray(def.reins.points) && def.reins.points.length)) errors.push('`reins` precisa de `bone` e `points`');
  return errors;
}
/**
 * Registra (ou substitui) uma montaria.
 * @param {string} id em geral o `config.type` da criatura
 * @param {MountDefinition} def
 */
export function registerMount(id, def) {
  const errors = validateMount(def);
  if (typeof id !== 'string' || !id) errors.unshift('id ausente');
  if (errors.length) throw new TypeError(`registerMount("${id}"): ${errors.join('; ')}`);
  MOUNTS.set(id, def);
}
/** @param {string} id @returns {boolean} se havia uma montaria com esse id */
export function unregisterMount(id) { return MOUNTS.delete(id); }
/** Montarias registradas, todas ou as de um meio. @param {string} [medium] */
export function listMounts(medium) { return [...MOUNTS].filter(([, d]) => !medium || d.medium === medium).map(([id, d]) => ({ id, name: d.name, medium: d.medium })); }
/**
 * Definição completa: a registrada (ou a dada), com os estados do meio por baixo.
 * @param {string | MountDefinition} idOrDef
 * @returns {MountDefinition & { states: Record<string, MountState> }}
 */
export function mountDefinition(idOrDef) {
  const def = typeof idOrDef === 'string' ? MOUNTS.get(idOrDef) : idOrDef;
  if (!def) throw new Error(`montaria não registrada: "${idOrDef}" (há: ${[...MOUNTS.keys()].join(', ')}). Use registerMount ou passe a definição em \`mount\``);
  const errors = validateMount(def);
  if (errors.length) throw new TypeError(`montaria inválida: ${errors.join('; ')}`);
  const base = MOUNT_MEDIA[def.medium].states, states = {};
  for (const n of new Set([...Object.keys(base), ...Object.keys(def.states || {})])) states[n] = { ...base[n], ...(def.states || {})[n] };
  return { ...def, states };
}

// ---------------- os tipos do guigo-voxel-creature-creator ----------------
registerMount('quadruped', { name: 'Quadrúpede', medium: 'ground', seat: { z: 0.05 }, duck: { bones: 'Pescoco', angle: 62 }, reins: { bone: 'Cabeca', points: [[-3, 1, 6], [3, 1, 6]] } });
registerMount('dragon', { name: 'Dragão', medium: 'air', seat: { z: 0.55 }, duck: { bones: 'Pescoco', angle: 60 }, reins: { bone: 'Cabeca', points: [[-4, 1, 6], [4, 1, 6]] } });
registerMount('bird', { name: 'Ave', medium: 'air', seat: { z: 0.35 }, duck: { bones: 'Pescoco', angle: 72 }, reins: { bone: 'Cabeca', points: [[-3, 3, 5], [3, 3, 5]] } });
registerMount('serpent', { name: 'Serpente marinha', medium: 'water', seat: { z: 0, follow: 0.35 }, waterline: 7, duck: { bones: 'Frente', angle: 50 }, aside: 38, states: { idle: { duck: 40 }, swim: { neck: 42, duck: -16 }, dash: { neck: 34, duck: -16 } }, reins: { bone: 'Cabeca', points: [[-4, 1, 4], [4, 1, 4]] } });
registerMount('octopus', { name: 'Polvo', medium: 'water', seat: { z: 0, follow: 0.3 }, waterline: 12, reins: null });
