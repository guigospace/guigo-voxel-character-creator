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

## Peças personalizadas

Cabelos, acessórios de cabeça (orelhas, chifres, barba), chapéus, olhos, sobrancelhas, bocas, expressões, roupas, asas, rabos,
capa e aljava são **peças registradas** num encaixe (`src/parts/registry.js`), no mesmo modelo das armas. Todas as peças do
pacote passam pelo mesmo caminho (`src/parts/builtin.js`), e `OPTIONS` é lida do registro: uma peça registrada pelo jogo aparece
no criador (na grade da seção dela), no JSON, no rosto vivo, nos retratos e, se marcada com `random`, em `randomConfig` e `randomNpc`.

```js
import { registerPart, createCharacter, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';

registerPart('headAccessory', {
  id: 'spiralHorns', name: 'Chifres em espiral', paired: true,   // paired: draw é chamado para side = -1 e +1
  random: { chance: 0.25, races: ['demon', 'elf'] },               // opcional: entra nos NPCs dessas raças
  draw({ voxels, side, color1 }) { voxels.curve([[side * 5, 15, 1], [side * 7, 20, -1], [side * 8, 24, -3]], 1.6, 0.5, color1); },
});
registerPart('eyes', {
  id: 'gemEyes', name: 'Olho de gema', y: 8, lash: true, palette: { R: 'E8C25A' },
  rows:   ['LLLL', 'RDDR', 'RMHR', 'RGMR', '.RR.'],                // olho direito, de fora (x = -6) para dentro (x = -3)
  half:   ['....', '....', 'LLLL', 'RGMR', '.RR.'],                // piscar: meio fechado e fechado (opcionais;
  closed: ['....', '....', '....', 'LRRL', '.LL.'],                // sem eles, são calculados como nos olhos do pacote)
});
const p = createCharacter({ ...DEFAULT_CONFIG, eyes: 'gemEyes', accessories: ['spiralHorns'] });
```

`registerPart(slot, def)` valida e registra (mesmo id = substitui, mantendo a posição no menu); `validatePart(slot, def)` devolve a
lista de erros (campos faltando, desenho que falha, voxels fora do espaço do encaixe em `SLOT_BOUNDS`, pixels fora da área do rosto em
`FACE_AREAS`, campo de receita desconhecido); `unregisterPart(slot, id)` remove (menos a peça padrão do encaixe); `listParts(slot)` e
`getPart(slot, id)` consultam. Na config, peça não registrada vira a padrão do encaixe (`SLOTS[slot].fallback`) e acessório não
registrado sai da lista, com aviso (`normalize(cfg, avisos)`).

| Encaixe | Campo da config | Definição (além de `id`, `name`, `random?`, `menu?`) |
|---|---|---|
| `hair` | `hair` | `draw(ctx: HeadDrawContext)`: voxels no modelo do cabelo (cobrir trás/laterais com `head.touchesHead`, franja em z = 7 e 8) |
| `headAccessory` | `accessories` | `draw(ctx)`, `paired?` (um lado por chamada, `ctx.side`), `layer?` (ordem de pintura) |
| `headwear` | `headwear` | `draw(ctx)`: pinta depois do cabelo e corta o que fica por cima com `ctx.trim(yMin, guardar?)` |
| `eyes` | `eyes` | `y`, `rows` (linhas de 4 pixels: `. L H S P D M G b` ou códigos de `palette`), `lash?`, `blinks?`, `half?`, `closed?`, `variants?` (`noBottom`, `angry`, `sad`), `palette?`, `browY?` |
| `eyebrows` | `brows` | `pixels: [coluna 0..3, linha 0..2][]` |
| `mouth` | `mouth` | `pixels: [x -4..3, y 0..3, 'm'/'e'/'l'/'d'/'g'][]`, `keep?` (expressões que não trocam a boca), `upperLip?`, `drawHead?(ctx)` (voxels fora do rosto, como as presas) |
| `expression` | `expression` | `mouth?(id, def)`, `eyes?`, `eyesOverride?`, `brow?(coluna)`, `lid?`, `flush?`, `blush?` |
| `top`, `bottom`, `shoes`, `gloves` | `top`, `bottom`, `shoes`, `gloves` | `style` (receita para os pintores do pacote: `RECIPE_KEYS`) e `draw?(ctx: BodyDrawContext)` por região (`torso`, `arm`, `forearm`, `leg`) |
| `wings` | `accessories` | `draw(ctx)` para cada lado (ossos `AsaD` / `AsaE`) |
| `tail` | `accessories` | `draw(ctx)` (osso `Rabo`; só o primeiro rabo escolhido) |
| `cape` | `accessories` | `draw(ctx)` (osso `Capa`) |
| `bodyAccessory` | `accessories` | `draw(ctx)` no modelo do tronco (aljava) |

O contexto de desenho traz o modelo do motor (`voxels`: `set`, `box`, `line`, `curve`, `ellipsoid`…), a configuração, as cores
(`skin`, `hairColor(x, y, z, mecha?, ponta?)`, `color1`, `color2`), o lado (`side`: -1 direito = -x, +1 esquerdo) e, na cabeça,
`head` (`HW`, `HC`, `HZ`, `cellInHead`, `touchesHead`, `headSdf`, `inBangs`) e `trim`; no corpo, as medidas (`m`), a caixa do tronco
(`torso`), os acessórios escolhidos e `recipeColor`. Coordenadas em voxels de 2,5 cm, locais à cabeça (x -8..8, y 0..16, frente em
z = 7) ou ao osso. `SLOTS[slot].rebuilds` e `SLOT_BUILDERS` (em `parts.js`) dizem o que remontar quando a peça de um encaixe muda.
Exemplo completo em `exemplos/pecas_personalizadas.js`; prévias em `previas/pecas/` (`node ferramentas/previa_pecas.mjs`).

`three` (^0.170.0) e `guigo-voxel-engine` são **peerDependencies**: o projeto que usa instala os dois, e assim existe uma só cópia de cada.

## Estrutura

- `src/`: `options.js` (opções, paletas, raças, conjuntos, `normalize`, `randomConfig`), `legacyConfig.js` (leitura do formato
  antigo da configuração), `face.js` e `faceLife.js` (rosto e vida no rosto), `bust.js`, `head.js` (cabelos, acessórios, chapéus),
  `clothing.js`, `parts.js` (construtores de cada parte), `character.js` (montagem, `createCharacter`), `npc.js` (`randomNpc`, `crowd`),
  `portrait.js` (retratos), `parts/` (registro de peças: `store.js`, `registry.js` e as peças do pacote em `builtin.js`), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, peças personalizadas (chifre em espiral e olho de gema), grade de retratos e rosto vivo.
- `testes/`: `npm run testar` (800 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run testar:pecas` (registro de peças), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`
  (projeto mínimo em TypeScript); veja `testes/LEIA-ME.md`.

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).
