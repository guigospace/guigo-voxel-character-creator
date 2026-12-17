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

## Estrutura

- `src/`: `options.js` (opções, paletas, raças, conjuntos, `normalize`, `randomConfig`), `legacyConfig.js` (leitura do formato
  antigo da configuração), `face.js` e `faceLife.js` (rosto e vida no rosto), `bust.js`, `head.js` (cabelos, acessórios, chapéus),
  `clothing.js`, `parts.js` (construtores de cada parte), `character.js` (montagem, `createCharacter`), `npc.js` (`randomNpc`, `crowd`),
  `portrait.js` (retratos), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, grade de retratos e rosto vivo.
- `testes/`: `npm run testar` (800 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`
  (projeto mínimo em TypeScript); veja `testes/LEIA-ME.md`.

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).
