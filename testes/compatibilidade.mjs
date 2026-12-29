// compatibilidade.mjs — configurações no formato antigo (chaves e valores em português) continuam abrindo igual.
//
// testes/configs_antigas.json foi gravado com o código anterior à tradução: para cada caso dos instantâneos,
// cada preset, personagem pronto, conjunto, NPC, config aleatória, arma e peça do rosto, a config no formato
// antigo e o hash da geometria e dos clipes que o código antigo produzia com ela.
// Aqui cada config antiga passa por createCharacter() (que chama normalize()) e o resultado tem de ser
// idêntico; clipes criados depois (que o código antigo não tinha) ficam fora da comparação. Nos casos com escudo, `clipes` foi
// regravado quando o Run passou a levar o escudo à frente (só o Run mudou); `geo` e `clipes` foram regravados
// quando a perna ganhou joelho (a superfície em repouso, voxel a voxel, só mudou nos cabelos que ficavam soltos) (a malha da arma se chama 'Arma_' + id e o id mudou: o nome volta ao antigo só para o hash).
// Para os casos dos instantâneos, presets, NPCs e configs aleatórias confere também que
// normalize(config antiga) === normalize(config nova), com a config nova feita pelo código novo.
//
//   node testes/compatibilidade.mjs [--lib caminho]
import { CAUDAS_ANTIGAS } from './caudas_antigas.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { lerArgs, carregar, PASTA_TESTES, resumoObjeto, resumoClipe, resumoNumeros, formatarTempo, ant } from './comum.mjs';
import { configsPersonagem } from './casos.mjs';
import { LEGACY_KEYS, LEGACY_VALUES } from '../src/legacyConfig.js';

const args = lerArgs();
const { P } = await carregar(args);
await import(new URL('../exemplos/espada_flamejante.js', import.meta.url).href);

const t0 = performance.now();
const { padrao, casos } = JSON.parse(fs.readFileSync(path.join(PASTA_TESTES, 'configs_antigas.json'), 'utf8'));
const completa = (c) => {
  if (c.completo) return structuredClone(c.cfg);
  const cfg = structuredClone(padrao);
  for (const [k, v] of Object.entries(c.cfg)) { if (v === null) delete cfg[k]; else cfg[k] = v; }
  return cfg;
};

const ARMA_ANTIGA = Object.fromEntries(Object.entries(LEGACY_VALUES.weapon).map(([a, n]) => [n, a]));

// as caudas de antes foram redesenhadas (src/parts/tails.js): aqui valem os desenhos antigos
for (const [id, draw] of Object.entries(CAUDAS_ANTIGAS)) P.registerPart('tail', { ...P.getPart('tail', id), draw });
// idem para a cintura da saia, que antes ficava aberta
P.SKIRT_SETTINGS.closedWaist = false;
function resumo(cfg, bake, expressao, nomes) {
  const avisos = [];
  const orig = console.warn; console.warn = (m) => avisos.push(String(m));
  try {
    const p = P.createCharacter(cfg, { bake });
    if (expressao) p.setExpression(expressao);
    // a malha da arma se chama 'Arma_' + id: volta ao id antigo para o hash ser comparável ao gravado
    const nomesAntigos = [];
    p.group.traverse((o) => { const id = o.name.startsWith('Arma_') && ARMA_ANTIGA[o.name.slice(5)]; if (id) { nomesAntigos.push([o, o.name]); o.name = 'Arma_' + id; } });
    const geo = resumoNumeros(resumoObjeto(p.group));
    for (const [o, n] of nomesAntigos) o.name = n;
    // só os clipes que existiam na época, na ordem antiga (o Interact de então é o PickUp de hoje)
    const atual = (k) => (k === 'Interact' ? p.clips.PickUp : p.clips[k]);
    const conhecidos = nomes.split(',').filter(atual);
    const clipes = Object.fromEntries(conhecidos.map((k) => { const c = atual(k); return [k, resumoClipe({ name: k, duration: c.duration, tracks: c.tracks }).hash]; }));
    return { p, geo, clipes: resumoNumeros(clipes), nomesClipes: conhecidos.join(','), avisos: avisos.length };
  } finally { console.warn = orig; }
}

// chaves em ordem: a comparação não depende da ordem dos campos
const ordenada = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
const novas = new Map(configsPersonagem({ P }).map((c) => [c.id, c]));
// presets, personagens prontos, NPCs, multidão e configs aleatórias: o gerador novo tem de dar a mesma config
// que o antigo dava (mesma semente → mesmo NPC)
const nova = (id, cfg) => novas.set(id, { id, cfg });
nova('preset:PADRAO', P.DEFAULT_CONFIG);
for (const [k, r] of Object.entries(P.RACES)) nova('preset:raca:' + ant('race', k), { ...P.DEFAULT_CONFIG, ...r.config });
for (const [k, r] of Object.entries(P.CHARACTERS)) nova('preset:pronto:' + k, r.config);
for (const k of Object.keys(P.OUTFITS)) {
  const r = P.outfit(k, 'A8282C', '2F4F8F'); delete r._cape; delete r._quiver;
  nova('preset:conjunto:' + ant('outfit', k), { ...P.DEFAULT_CONFIG, ...r });
}
for (const r of P.NPC_RACES) for (let s = 0; s < 6; s++) nova(`npc:${ant('race', r)}:${s}`, P.randomNpc(r, s));
for (const role of P.NPC_ROLES) nova(`npc:papel:${ant('role', role)}`, P.randomNpc('human', 11, { role, age: 'elder', gender: 'female', expression: 'happy' }));
P.crowd(12, 'vila').forEach((c, i) => nova(`npc:multidao:${i}`, c));
for (let s = 41; s <= 60; s++) nova(`aleatorio:${s}`, P.randomConfig(s));
// as versões em níveis de detalhe (parts/detail.js) não existiam no formato antigo: não há com o que comparar
const EXTRA = new Set(P.EXTRA_PARTS.map(([s, d]) => s + '/' + d.id));
const semAntiga = (c) => { const n = P.normalize(c.cfg); return c.id?.startsWith('personagem:extra:') || ['expression', 'mouth', 'hair', 'headwear', 'top', 'bottom', 'shoes', 'gloves'].some((k) => EXTRA.has(k + '/' + n[k])) || ['hair', 'headwear', 'top', 'bottom', 'shoes', 'gloves'].some((k) => P.getPart(k, n[k])?.upgradeOf); };
for (const [id, c] of novas) if (semAntiga(c)) novas.delete(id);
const totalNovas = novas.size;

const ANTIGAS = { ...LEGACY_KEYS, roupa: 1, corRoupa1: 1, corRoupa2: 1 };
// careca com chifres: a base deles agora desce até a cabeça (antes sobrava um vão), então só a geometria difere
const GEO_CORRIGIDA = new Set(['npc:demonio:4']);
const falhas = [];
let comparadasNovas = 0;
for (const c of casos) {
  const cfg = completa(c);
  let r;
  try { r = resumo(cfg, c.assar, c.expressao, c.nomesClipes); } catch (e) { falhas.push(`${c.id}: erro ${e.message}`); continue; }
  for (const k of ['geo', 'clipes', 'nomesClipes', 'avisos']) if (r[k] !== c[k] && !(k === 'geo' && GEO_CORRIGIDA.has(c.id))) falhas.push(`${c.id}: ${k} ${c[k]} → ${r[k]}`);
  // a config devolvida já está no formato novo: nenhuma chave antiga sobra
  for (const k of Object.keys(r.p.config)) if (k in ANTIGAS) falhas.push(`${c.id}: sobrou a chave antiga "${k}"`);
  // normalize() é idempotente: a config já no formato novo não muda
  if (ordenada(P.normalize(r.p.config)) !== ordenada(r.p.config)) falhas.push(`${c.id}: normalize(config nova) mudou a config`);
  const nova = novas.get(c.id);
  if (nova) {
    comparadasNovas++;
    const a = P.normalize(cfg), b = P.normalize(nova.cfg);
    if (ordenada(a) !== ordenada(b)) {
      const d = Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      falhas.push(`${c.id}: normalize(antiga) ≠ normalize(nova) em ${d.join(', ')}`);
    }
  }
}

const t = formatarTempo(performance.now() - t0);
if (comparadasNovas !== totalNovas) falhas.push(`só ${comparadasNovas} de ${totalNovas} configs novas estão em configs_antigas.json`);
if (falhas.length) {
  console.error(`FALHOU: ${falhas.length} problema(s) em ${casos.length} configs antigas (${t}):`);
  falhas.slice(0, 40).forEach((f) => console.error('  -', f));
  if (falhas.length > 40) console.error(`  … e mais ${falhas.length - 40}`);
  process.exit(1);
}
console.log(`OK: ${casos.length} configs antigas dão a mesma geometria, os mesmos clipes e os mesmos avisos; ` +
  `${comparadasNovas} delas normalizam igual à config nova equivalente (casos dos instantâneos, presets, NPCs, multidão, aleatórias) (${t})`);
