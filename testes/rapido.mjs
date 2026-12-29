// rapido.mjs — conferida curta enquanto se trabalha: 3 corpos e só as armas e os clipes mexidos. NÃO substitui a bateria
// completa (npm run testar:tudo), que roda uma vez no fim.
//
//   npm run testar:rapido                                       (as áreas mudadas em relação à main, pelo git)
//   npm run testar:rapido -- --armas pistol,sword1H --clipes Aim,Attack [--processos 6]
//
// --armas e --clipes usam os nomes da configuração e de character.clips. Sem mudança reconhecida, usa uma amostra fixa.
import { execFileSync } from 'node:child_process';
import { lerArgs, carregar, RAIZ, ant } from './comum.mjs';
import { rodar, processosPadrao } from './paralelo.mjs';

const args = lerArgs(), { P } = await carregar({}), lista = (v) => (v ? String(v).split(',') : null);
process.chdir(RAIZ);
const ACOES = ['Jump', 'Roll', 'DodgeLeft', 'DodgeRight', 'Hit', 'Death', 'PickUp', 'Sit', 'SitChair', 'Prone', 'ProneWalk'];
const LUTA = ['Crouch', 'CrouchWalk', 'Climb', 'Swim', 'JumpAir', 'Attack2', 'Attack3', 'Guard'];
const GESTOS = ['Interact', 'Talk', 'TalkBig', 'Give', 'Receive', 'Wave', 'Nod', 'WorkHammer', 'WorkHands', 'WorkStir', 'WorkSaw', 'WorkPull'];
const DE_FOGO = P.FIREARM_IDS, BRANCAS = P.ARCHETYPE_IDS.filter((a) => !DE_FOGO.includes(a)), AMOSTRA = ['sword1H', 'bow', 'rifle'];
const MIRA = ['Idle', 'Walk', 'Run', 'Attack', 'Aim', 'AimWalk', 'CrouchAim', 'Fire', 'Block', 'Guard'];
// o que cada arquivo mexe (o primeiro que casar)
const AREAS = [
  [/^src\/mounts\//, { montarias: true }],
  [/^src\/(animations|weapons)\/firearms\.js/, { armas: DE_FOGO, clipes: MIRA }],
  [/^src\/(animations\/(weapons|held)\.js|weapons\/)/, { armas: [...BRANCAS, ...DE_FOGO], clipes: MIRA }],
  [/^src\/animations\/actions\.js/, { clipes: ACOES }],
  [/^src\/animations\/(gestures|work)\.js/, { clipes: GESTOS }],
  [/^src\/animations\/base\.js/, { armas: AMOSTRA, clipes: ['Idle', 'Walk', 'Run', ...LUTA] }],
  [/^src\/(swap|characterCache|character)\.js/, { troca: true }],
  [/^src\/(parts|parts\/.*|head|face|clothing|bust|facewear|skirt|options)\.js/, { pecas: true, clipes: ['Walk', 'Run', 'Sit'] }],
];

let armas = lista(args.armas), clipes = lista(args.clipes), pecas = false, troca = false, montarias = false, origem = 'pedido na linha de comando';
if (!armas && !clipes) {
  let mudados = [];
  try {
    const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
    mudados = [...git('diff', '--name-only', git('merge-base', 'main', 'HEAD')[0]), ...git('ls-files', '--others', '--exclude-standard')];
  } catch { /* sem git ou sem main: amostra fixa */ }
  const achadas = mudados.map((f) => AREAS.find(([r]) => r.test(f))?.[1]).filter(Boolean), junta = (c) => [...new Set(achadas.flatMap((a) => a[c] || []))];
  armas = junta('armas'); clipes = junta('clipes'); pecas = achadas.some((a) => a.pecas); troca = achadas.some((a) => a.troca); montarias = achadas.some((a) => a.montarias);
  origem = 'mudado em relação à main';
  const fora = mudados.filter((f) => /^src\/.*\.js$/.test(f) && !AREAS.some(([r]) => r.test(f)));
  if (fora.length) console.log(`AVISO: mudaram e o teste rápido não os cobre: ${fora.join(', ')}`);
  if (!achadas.length) { armas = AMOSTRA; clipes = ['Idle', 'Walk', 'Attack', 'Aim', 'Guard', 'Roll', 'Sit']; origem = 'amostra fixa: nenhuma mudança reconhecida em src/'; }
} else { armas ??= AMOSTRA; clipes ??= MIRA; }
const estranhas = armas.filter((a) => !P.ARCHETYPE_IDS.includes(a));
if (estranhas.length) { console.error(`arma desconhecida: ${estranhas.join(', ')} (há: ${P.ARCHETYPE_IDS.join(', ')})`); process.exit(2); }
const existentes = new Set([null, ...P.ARCHETYPE_IDS].flatMap((a) => Object.keys(P.createCharacter({ ...P.DEFAULT_CONFIG, leftWeapon: null, rightWeapon: null, ...(a && { [P.ARCHETYPES[a].hands === 'left' ? 'leftWeapon' : 'rightWeapon']: a }) }).clips)));
const semClipe = clipes.filter((c) => !existentes.has(c));
if (semClipe.length) { console.error(`clipe desconhecido: ${semClipe.join(', ')}`); process.exit(2); }

const N = processosPadrao(args.processos), metade = Math.max(1, N >> 1), de = (l) => clipes.filter((c) => l.includes(c)).join(',');
const partes = [], dividida = (nome, ...a) => partes.push({ nome, args: [...a, '--processos', String(metade)], peso: metade }), uma = (nome, ...a) => partes.push({ nome, args: a, peso: 1 });
if (armas.length && clipes.length) dividida('colisao:armas', 'testes/colisao_armas.mjs', '--so-novas', '--arma', armas.map((a) => ant('weapon', a)).join(','), '--corpos', ['short/wide', 'medium/medium', 'tall/narrow'].map((c) => c.split('/').map((v, i) => ant(i ? 'width' : 'height', v)).join('/')).join(','), '--clipe', clipes.join(','));
if (de(LUTA)) dividida('luta', 'testes/luta.mjs', '--corpos', 'short/wide,medium/medium,tall/narrow', '--arma', ['nada', ...armas].join(','), '--clipe', de(LUTA));
if (de(ACOES)) {
  dividida('acoes', 'testes/acoes.mjs', '--raca', 'human,dwarf', '--saia', 'longSkirt', '--clipe', de(ACOES));
  dividida('colisao_acoes', 'testes/colisao_acoes.mjs', '--raca', 'human,dwarf', '--clipe', de(ACOES));
}
if (de(GESTOS)) dividida('gestos', 'testes/gestos.mjs', '--clipe', de(GESTOS));
if (troca) dividida('troca', 'testes/troca.mjs', '--rapido');
if (montarias) dividida('montarias', 'testes/montarias.mjs', '--arma', 'sword1H,bow,rifle');
if (pecas) uma('pecas', 'testes/pecas.mjs');
uma('clipes', 'testes/clipes.mjs');

console.log(`TESTE RÁPIDO (${origem}); não substitui a bateria completa: npm run testar:tudo\n  armas: ${armas.join(', ') || '—'}\n  clipes: ${clipes.join(', ') || '—'}\n`);
const falhou = (await rodar(partes, N)).length;
console.log('Teste rápido: 3 corpos e só o que está acima. Antes de fechar, rode a bateria completa: npm run testar:tudo');
if (falhou) process.exit(1);
