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

## Multidões (cache por parte, clipes compartilhados e LOD)

Para dezenas ou centenas de NPCs, crie-os com um cache e, se a câmera se afasta, com níveis de detalhe:

```js
import { crowd, createCharacter, createCharacterLOD, characterCache } from 'guigo-voxel-character-creator';

const cache = characterCache();                         // ou { cache: true }: o cache compartilhado do módulo
const gente = crowd(200, 'praça').map((cfg) => createCharacterLOD(cfg, { cache, distances: [12, 35] }));
for (const p of gente) {
  cena.add(p.group);
  p.mixer = new THREE.AnimationMixer(p.group);
  p.mixer.clipAction(p.clips.Walk).play();               // a animação vale em todos os níveis
}
// a cada quadro:
for (const p of gente) { p.mixer.update(dt); p.lod.update(camera); }   // lod.update devolve 0, 1, 2 (ou -1 = escondido)
// ao sair da cena:
for (const p of gente) p.dispose();                     // devolve as geometrias e os clipes ao cache
```

- **Cache por parte** — `createCharacter(cfg, { cache })`: partes com os mesmos voxels (mesmo tronco, mesma perna, mesmo
  cabelo; também braço direito = esquerdo) usam a mesma `BufferGeometry`, com contagem de referências. A chave é o
  conteúdo da parte (voxels, cores, brilho), então a geometria de cada personagem é idêntica à sem cache. Com cache,
  libere com `p.dispose()` (não chame `geometry.dispose()` nas malhas); `setExpression` e `createFaceLife` já sabem
  não descartar o rosto compartilhado. `cache.stats()` mostra entradas, referências e acertos.
- **Clipes compartilhados** — com cache, corpos com a mesma forma (medidas, ossos, silhueta das malhas, armas) usam o
  mesmo conjunto de `AnimationClip` sem rodar `createClips`, e cada clipe idêntico a um já criado é trocado por ele
  (Idle/Walk/Run/Attack se repetem muito; Roll/Death/Sit dependem do contorno exato do corpo e quase sempre são únicos).
  Uma fábrica de clipes nova que leia outro campo da configuração deve entrar em `CLIP_CONFIG_FIELDS`.
- **LOD** — `createCharacterLOD(cfg, { distances, factors, hysteresis, hideBeyond, shadows, cache })`: nível 0 é o
  personagem completo; cada nível seguinte é **uma** `SkinnedMesh` com as partes reduzidas por `Voxels.reduce`
  (padrão ½ a partir de 12 m e ¼ a partir de 35 m, histerese de 10%), presa aos mesmos ossos — a troca não
  interrompe a animação. A cabeça vira um bloco de pele (sem os detalhes pequenos do rosto). Armas continuam como
  estão em todos os níveis. `p.lod.triangles` e `p.lod.drawCalls` dizem o custo de cada nível.

`exemplos/multidao.html` (gerado por `npm run montar:multidao`; abre do disco) mostra 50 a 300 NPCs de `crowd()`
andando num chão, com FPS, chamadas de desenho, triângulos, memória e o botão "Medir os 3 modos" (sem cache/LOD,
cache, cache + LOD). Medido num Ryzen 5 5600 + RTX 4060, Chrome 157 (ANGLE/D3D11), 1264×625, 200 NPCs, vista
geral com sombras: 34 → 60 FPS (limitado pelo vsync), 1873 → 207 chamadas, 719 mil → 98 mil triângulos,
33 → 9 ms de CPU por quadro.

## Estrutura

- `src/`: `options.js` (opções, paletas, raças, conjuntos, `normalize`, `randomConfig`), `legacyConfig.js` (leitura do formato
  antigo da configuração), `face.js` e `faceLife.js` (rosto e vida no rosto), `bust.js`, `head.js` (cabelos, acessórios, chapéus),
  `clothing.js`, `parts.js` (construtores de cada parte), `character.js` (montagem, `createCharacter`), `npc.js` (`randomNpc`, `crowd`),
  `portrait.js` (retratos), `characterCache.js` (cache por parte e clipes compartilhados), `lod.js` (`createCharacterLOD`), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, grade de retratos, rosto vivo e multidão (`multidao.src.html` → `npm run montar:multidao`).
- `testes/`: `npm run testar` (800 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run testar:multidao` (cache, clipes compartilhados e LOD), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`
  (projeto mínimo em TypeScript); veja `testes/LEIA-ME.md`.

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).
