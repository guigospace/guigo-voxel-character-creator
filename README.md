# guigo-voxel-character-creator

Criador de personagens voxel para Three.js (usa guigo-voxel-engine): corpo, rosto, roupas, armas e animações.

Em construção. Planejamento em andamento.

A API e a configuração estão em inglês desde a 0.2; os textos da interface, os comentários e os nomes dos
ossos continuam em português. Quem vem da 0.1 encontra a tabela de nomes antigos → novos em
[MIGRACAO.md](MIGRACAO.md); configurações salvas no formato antigo continuam abrindo.

## Uso

```js
import * as THREE from 'three';
import { createCharacter, RACES, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';

const p = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elf.config, hair: 'long', rightWeapon: 'bow' });
cena.add(p.group);
const mixer = new THREE.AnimationMixer(p.group);
mixer.clipAction(p.clips.Walk).play();   // Idle, Walk, Run, Attack, Jump, Roll, Hit, Death, Interact, Sit (+ Block / Aim com escudo, arco ou besta)
p.setExpression('happy');
```

A configuração é um objeto simples (salve como JSON). Os ids de cada campo estão em `OPTIONS` (cada item é
`[id, rótulo em português]`), as cores sugeridas em `PALETTES`, os conjuntos de roupa em `OUTFITS` e as raças em `RACES`.
`normalize(cfg)` completa uma configuração parcial e converte as do formato antigo (chaves e valores em português).

```js
import { randomNpc, crowd, portraitPNG, createCharacter } from 'guigo-voxel-character-creator';

const guarda = randomNpc('dwarf', 42, { role: 'guard' });          // mesma semente → mesmo NPC
const vila = crowd(30, 'vila', { races: ['human', 'elf'] });
const png = await portraitPNG(createCharacter(guarda), { size: 128, framing: 'bust', expression: 'angry' });

const vida = createCharacter(guarda).createFaceLife({ seed: 7 });  // piscar e boca falando
vida.say('Bem-vinda, viajante!');   // e, a cada quadro, vida.update(dt)
```

Armas personalizadas: `registerWeapon({ id, archetype: 'sword2H', name, colors, build({ color1, color2, seed }) })`
(veja `exemplos/espada_flamejante.js`); a arma herda o encaixe e as animações do arquétipo.

`three` (^0.170.0) e `guigo-voxel-engine` são **peerDependencies**: o projeto que usa instala os dois, e assim existe uma só cópia de cada.

## Animações customizadas

O jogo pode acrescentar os próprios clipes (dança, aceno, emote…) sem mexer no pacote. Exemplo completo em
`exemplos/animacao_customizada.js`.

```js
import { registerClips, unregisterClips, listClipFactories, validateAnimation, loadClipsFromGLB } from 'guigo-voxel-character-creator';

// 1. Registrar uma fábrica: chamada a cada personagem criado (e em equipWeapons)
registerClips((ctx) => ({
  Wave: ctx.clip('Wave', 1.6, [                       // nome, duração (s), chaves, repete = true
    { t: 0,   p: {} },
    { t: 0.4, p: { BracoD: [-15, 0, -90], AntebracoD: [-40, 0, 0] } },   // graus, Euler XYZ local
    { t: 1.6, p: {} },
  ], false),                                           // false = toca uma vez (clip.userData.loop)
}), {
  name: 'meu-jogo/aceno',                              // identifica a fábrica (registrar de novo o mesmo nome a substitui)
  when: (ctx) => ctx.has('AsaD'),                      // só vale para quem tem asas (padrão: todos)
  priority: 1000,                                      // maior vence um clipe de mesmo nome (padrão 0)
});
unregisterClips('meu-jogo/aceno');                     // remove a fábrica (personagens já criados não mudam)
listClipFactories();                                   // [{ name, priority, conditional }], da menor para a maior prioridade
```

- **Prioridade**: as fábricas do pacote são `base` (0: Idle, Walk, Run, Attack), `actions` (10: Jump, Roll, Hit, Death, Interact, Sit)
  e `weapons` (100: poses de arma). Quando duas fábricas devolvem o mesmo clipe, vence a de maior prioridade; em **empate** vence a
  última registrada e o pacote avisa no console (dê prioridades diferentes). `registerClips(fabrica)` sem opções continua valendo.
- **Contexto** (`ClipContext`, tipos em `tipos/animations/base.d.ts`): `root` (grupo do personagem), `m` (medidas em voxels),
  `cfg` (configuração), `has(osso)` e `bones` (ossos que existem: Quadril, Tronco, Cabeca, BracoD/E, AntebracoD/E, PernaD/E e,
  se houver, Capa, AsaD/E, Rabo, ArmaD/E), `baseY` (altura do Quadril em repouso, m), `clip(nome, duração, chaves, repete)`,
  `wings(fase, rápido)` e `tail(fase, frequência)` (movimento padrão de asas e rabo, para incluir em `p` com `...`) e `isFairy`.
  Chave: `{ t, x?, y?, z?, p: { Osso: [rx, ry, rz] } }`: `t` em segundos, `x/y/z` deslocam o Quadril (m, `y` é somado a `baseY`),
  `p` em graus; ossos omitidos na chave voltam a 0. Convenções: X negativo leva braços e pernas para a frente, o tronco inclina para
  a frente com X positivo, braço direito para fora = Z negativo.

```js
// 2. Num personagem já criado
p.addClip(clip);            // acrescenta/substitui em p.clips (sobrevive a equipWeapons)
p.hasClip('Wave');          // true
p.removeClip('Wave');       // remove (também serve para um clipe do pacote, só neste personagem)

// 3. Conferir antes de publicar
const r = validateAnimation(p, p.clips.Wave, { step: 1 / 30 });
r.minGroundDistance;        // menor altura (m) do ponto mais baixo do corpo; negativo = atravessa o chão
r.minPartDistance;          // { distance, pair, frame, time }: partes do corpo (e a arma) mais próximas
r.problems;                 // [{ kind: 'ground' | 'parts' | 'nan', frame, time, value, pair? }]
r.ok;                       // sem quadros problemáticos

// 4. Clipes feitos em outra ferramenta: GLB com os mesmos nomes de osso (ex.: um personagem exportado com GLTFExporter)
const clipes = await loadClipsFromGLB(arrayBufferOuUrl, { character: p });   // trilhas de ossos inexistentes: descartadas com aviso
Object.values(clipes).forEach((c) => p.addClip(c));
```

`validateAnimation` mede com precisão de meio voxel (1,25 cm) e **não altera o personagem**. Só acusa partes que estavam afastadas
(mais de meio voxel) no repouso e passam a se tocar: partes ligadas (perna×tronco, ombro×tronco) sempre encostam. A cabeça fica a
1 voxel do ombro, então levantar muito o braço já acusa `braco×cabeca`. Ajuste com `groundTolerance`, `partLimit` e `reach`.
Um GLB usa a posição do Quadril em metros absolutos: faça-o para um corpo da mesma altura.

## Estrutura

- `src/`: `options.js` (opções, paletas, raças, conjuntos, `normalize`, `randomConfig`), `legacyConfig.js` (leitura do formato
  antigo da configuração), `face.js` e `faceLife.js` (rosto e vida no rosto), `bust.js`, `head.js` (cabelos, acessórios, chapéus),
  `clothing.js`, `parts.js` (construtores de cada parte), `character.js` (montagem, `createCharacter`), `npc.js` (`randomNpc`, `crowd`),
  `portrait.js` (retratos), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`), `validation.js` (`validateAnimation`), `clipsGLB.js` (`loadClipsFromGLB`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, animação customizada (dança e aceno), grade de retratos e rosto vivo.
- `testes/`: `npm run testar` (800 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`
  (projeto mínimo em TypeScript); veja `testes/LEIA-ME.md`.

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).
