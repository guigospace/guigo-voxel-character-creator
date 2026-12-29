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
mixer.clipAction(p.clips.Walk).play();   // Idle, Walk, Run, Attack, Jump, Roll, DodgeLeft, DodgeRight, Hit, Death, PickUp, Sit, SitChair, Prone, ProneWalk, os gestos e o trabalho (+ Block / Aim com escudo, arco, besta ou arma de fogo)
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

**Movimento e luta** (criados só na primeira vez que são usados; valem com qualquer arma, escudo ou saia):

| Clipe | Duração | |
|---|---|---|
| `Crouch` / `CrouchWalk` | 2 s / 1 s, laço | o quadril desce ~30% da perna, com os pés no chão (com saia longa, só o tronco se inclina) |
| `Climb` | 1,05 s, laço | de frente para a parede; arma de duas mãos fica na direita e a esquerda escala |
| `Swim` | 1,3 s, laço | crawl, cabeça fora da água; a altura do personagem é do jogo |
| `JumpAir` | 0,8 s, fica no fim | só o voo; ajuste `action.timeScale = clip.duration / tempoNoAr` |
| `Attack2` | = `Attack` | golpe no sentido contrário (sem arma, soco de esquerda; arco e besta batem com a própria arma) |
| `Attack3` | 1,12 × `Attack` | uma volta completa do corpo e o golpe final (arco e besta giram e disparam) |
| `Guard` | 0,5 s, fica no fim | arma ou braços à frente; com escudo, é a pose de `Block` |

`Attack`, `Attack2` e `Attack3` trazem o instante do contato em `clip.userData.impact` (s). Para encadear, comece o próximo logo depois
dele com uma transição curta (`crossFadeTo(proximo, 0.08)`). Correndo com escudo, ele cobre a frente do corpo.

**Golpes de duas mãos** (`sword2H` — e armas do mesmo arquétipo, como a espada flamejante — e `axe2H`): o `Attack` tem
antecipação, golpe rápido, contato, segue com uma pausa curta e recuperação, sempre cortando de fio. O instante do contato fica
em `clip.userData.impact` (segundos), para o jogo sincronizar dano, som e *hit-stop*:

```js
const atk = p.clips.Attack;               // userData.loop === false: LoopOnce + clampWhenFinished
atk.userData.impact;                      // espada 0,46 s de 0,95 s; machado 0,58 s de 1,18 s
mixer.addEventListener('finished', …);    // e, no seu laço, dispare o dano quando action.time cruzar atk.userData.impact
```

Fases (s): espada — antecipação 0–0,36, golpe 0,36–0,46, segue 0,46–0,58, pausa 0,58–0,63, recuperação 0,63–0,95; machado
(mais pesado) — 0–0,46, 0,46–0,58, 0,58–0,74, 0,74–0,81, 0,81–1,18. Com essas armas, Jump, Roll, Hit, Death, PickUp, Sit e SitChair
também ficam com as duas mãos na arma (sentado, a arma fica de pé ao lado direito).

**Armas de fogo** (`pistol`, `smg`, `rifle`, `shotgun`, `sniper`, `rocketLauncher`, `minigun`; lista em `FIREARM_IDS`): todas de duas mãos,
na mão direita com a esquerda na pega da frente (a pistola, com as duas mãos na empunhadura). Têm os mesmos clipes das outras
armas e mais:

| Clipe | |
|---|---|
| `Attack` | mira, atira e volta: pistola 1 tiro, escopeta 1 tiro e a bombada, sniper 1 tiro e o ferrolho, submetralhadora e fuzil uma rajada curta, lança-míssil 1 míssil (e o próximo sai do tubo), minigun acelera os canos, atira e para |
| `Aim` | leva a arma à mira e fica nela |
| `Fire` | só `smg`, `rifle` e `minigun`: rajada contínua, em laço, a partir de `Aim` |
| `CrouchAim` / `CrouchAttack` / `CrouchFire` | o mesmo, agachado: partem da pose de `Crouch` e voltam a ela (`CrouchFire` só nas automáticas) |
| `ProneAttack` / `ProneFire` | o mesmo, deitado: partem da pose final de `Prone` e ficam nela (`ProneFire` só nas automáticas; o lança-míssil atira com uma mão só) |
| `Attack2` / `Attack3` | golpe com a arma / volta completa e tiro |

Sem mirar (`Idle`, `Walk`, `Run`, gestos e ações), é como com as armas brancas: o corpo reto para a frente e a arma baixa, atravessada à frente do corpo (a pistola na mão
direita e o lança-míssil no ombro, com o braço esquerdo solto). Com a arma no alvo e o tronco de lado, use `Aim` e `AimWalk`.

O instante de cada tiro está em `clip.userData.shots` (lista, em segundos); `userData.impact` é o primeiro. O recuo, o clarão, o
ferrolho, a telha, os canos e o míssil já vêm nos clipes; projétil, som e munição são do jogo. O cano é o +Y do nó da arma: o nó
`Clarao` (escondido fora do tiro) marca a boca, de onde sai o projétil:

```js
const boca = p.group.getObjectByName('Clarao').getWorldPosition(new THREE.Vector3());
for (const t of p.clips.Attack.userData.shots) { /* dispare quando action.time cruzar t */ }
```

`createMissile()` devolve o míssil em voo, com as aletas abertas e o nó `Chama`; ele aponta para +Y.

Armas de fogo próprias funcionam como as outras: `registerWeapon({ id, archetype: 'shotgun', name, colors, build })`, com qualquer id de
`FIREARM_IDS` como arquétipo. A arma herda o encaixe e todos os clipes. As peças que se mexem são opcionais, em `movingParts`: `Ferrolho`
(pistola e sniper), `Telha` (escopeta), `Canos` (minigun) e `Missil` (lança-míssil); as que faltarem só ficam sem animação. O registro
confere o tamanho e se há voxels onde as mãos seguram. Exemplo completo em `exemplos/bacamarte.js`.

**Deitar**: `Prone` (0,9 s) deita de bruços, com qualquer arma ou sem nenhuma, e fica na pose final. Para levantar, toque o clipe ao
contrário (`action.timeScale = -1`, a partir do fim). `ProneWalk` (1,2 s, laço) é o andar deitado: parte da pose final de `Prone`, com
a arma nas mãos (com arma de fogo, o corpo fica reto na direção da mira e do movimento; ao rastejar, a arma vai na mão direita e a esquerda puxando o corpo); o clipe fica no lugar e o jogo move o personagem (perto de 0,5 m/s combina com os braços).

**Em movimento e agachado**: toda ação que termina parada numa postura tem três versões, com qualquer arma (e `Guard` também sem arma):

| Postura | andando (1 s, laço) | agachado (parte de `Crouch` e fica) | agachado andando (1 s, laço) |
|---|---|---|---|
| `Aim` (arco, besta e armas de fogo) | `AimWalk` | `CrouchAim` | `CrouchAimWalk` |
| `Block` (escudo) | `BlockWalk` | `CrouchBlock` | `CrouchBlockWalk` |
| `Guard` (todas) | `GuardWalk` | `CrouchGuard` | `CrouchGuardWalk` |

Os que andam partem da pose final da postura parada: toque `Aim` e, quando o personagem se mover, passe para `AimWalk`. As armas de
fogo também atiram andando: `AttackWalk` e `CrouchAttackWalk` (um número inteiro de passos, para voltar ao `AimWalk` sem salto) e, nas
automáticas, `FireWalk` e `CrouchFireWalk` (laço). Arco e besta miram deitados: `ProneAim` parte da pose final de `Prone` e fica;
`ProneAimWalk` (laço) rasteja só com as pernas, sem desfazer a mira.

**Esquiva sem rolar**: `DodgeLeft` e `DodgeRight` (0,6 s) são um pulo para o lado, com qualquer arma; o `Roll` continua igual. O
clipe fica no lugar e o jogo desloca o personagem enquanto os pés estão no ar: `clip.userData.airborne` = `[início, fim]` em
segundos e `clip.userData.side` = 1 (esquerda do personagem, +X) ou −1 (direita).

### Gestos e trabalho

> **Atenção (mudou):** `Interact` agora é em pé, para portas, botões, alavancas e mesas. A animação antiga, que se abaixa até o
> chão, chama-se `PickUp` (mesmos valores). Onde o item estiver no chão (itens, plantas, baús), troque `Interact` por `PickUp`.

| Clipe | Movimento | Duração | Repete |
|---|---|---|---|
| `PickUp` | abaixa e pega algo do chão | 1,1 s | não |
| `Interact` | toca à frente, na altura do peito, e recolhe | 0,8 s | não |
| `Talk` / `TalkBig` | conversa / fala para o público, de braços abertos | 2,4 / 2,8 s | sim |
| `Give` / `Receive` | estende algo com uma mão / recebe com as duas e traz ao peito | 1,2 s | não |
| `Wave` / `Nod` | dois acenos / dois "sim" com a cabeça | 1,4 / 0,8 s | não |
| `WorkHammer` | martela a peça que a outra mão segura; `clip.userData.impact` = instante da batida | 1,0 s | sim |
| `WorkHands` | trabalho miúdo com as duas mãos | 1,6 s | sim |
| `WorkStir` / `WorkSaw` | mexe em círculos / serra, com o tronco junto | 1,8 / 1,2 s | sim |
| `WorkPull` | puxa uma corda, uma mão de cada vez | 1,6 s | sim |

Fora `PickUp`, os pés ficam parados e o quadril não desce. Com uma arma (ou escudo) numa mão, o gesto vai para a mão livre, espelhado
se for a esquerda; com arma de duas mãos, arco ou as duas mãos ocupadas, só a cabeça e o tronco se mexem. A ferramenta, a corda e a
bancada são do jogo. Para um gesto novo, veja `gestureKit` em `src/animations/gestures.js`.

`three` (`>=0.170.0 <0.188.0`; testado na r170 e na r187) `guigo-voxel-engine` e `guigo-voxel-rig` são **peerDependencies**: o projeto que usa instala os três, e assim existe uma só cópia de cada.

## Instalação e o pacote-base (guigo-voxel-rig)

O que é comum a personagens e a futuras criaturas não humanoides (base das animações e registro de clipes, encaixes
nomeados, arquétipos e registro de armas, validação de colisão, cache por parte, LOD, troca de peças e leitura de
clipes de GLB) fica no pacote [`guigo-voxel-rig`](https://github.com/guigospace/guigo-voxel-rig), que depende só do
motor e de three. Este pacote depende do rig e **continua exportando toda a API de antes com os mesmos nomes**
(`registerClips`, `validateAnimation`, `characterCache`, `createCharacterLOD`, `swapClipActions`, `registerWeapon`,
`ARCHETYPES`…): quem já usa não muda nada.

```json
"dependencies": {
  "three": "0.187.0",
  "guigo-voxel-engine": "github:guigospace/guigo-voxel-engine#v0.4.0",
  "guigo-voxel-rig": "github:guigospace/guigo-voxel-rig#v0.4.0",
  "guigo-voxel-character-creator": "github:guigospace/guigo-voxel-character-creator#v0.5.1"
}
```

Para conferir que há uma cópia só de cada (`deduped`): `npm ls three guigo-voxel-engine guigo-voxel-rig`.

**Versão do rig.** Este pacote e o criador de criaturas pedem o rig `^0.3.0`; num jogo com os dois, o npm mantém uma cópia só dele.

### Encaixes nomeados

Cada personagem tem `character.sockets` (`HUMANOID_SOCKETS`): `maoD` e `maoE` (tipo `hand`, no centro do punho; os
nós são os ossos `ArmaD`/`ArmaE` de sempre), `costas` (`back`) e `cintura` (`belt`), estes dois ainda sem armas
guardadas. `rightWeapon`/`leftWeapon`, `attachWeapons`, `equipWeapons` e `setPart('weapons', …)` prendem as armas
nos encaixes das mãos; os arquétipos dizem em quais tipos de encaixe podem ir (`ARCHETYPES.sword1H.sockets` — os
básicos só têm a pose `hand`). Para prender algo nas costas pelo rig:

```js
import { setArchetypePose, mountWeapons } from 'guigo-voxel-rig';
setArchetypePose('sword1H', 'back', { mount: { x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] } });   // ponta para baixo
mountWeapons(p.group, p.sockets, { costas: { id: 'sword1H' } });   // só o encaixe pedido muda; as mãos ficam
```

## Trocar peças durante a partida

Chapéu, roupa, sapatos, luvas, acessórios, armas, rosto e até o corpo mudam no personagem já criado, sem recriá-lo: os
ossos (e o que o jogo pendurou neles: câmera, física, objetos) ficam, só a geometria das malhas afetadas é trocada, e o
`AnimationMixer` continua.

```js
const r = p.setPart('head', { headwear: 'wizardHat', headwearColor1: '5B3A8E' }, { mixer });
p.setPart('bottom', { bottom: 'longSkirt' }, { mixer });   // saia: as pernas passam a caber nela
p.updateConfig({ top: 'robe', shoes: 'heels', accessories: ['cape'] });   // vários grupos de uma vez
r.parts;          // ['hair']: o que foi refeito
r.changedClips;   // clipes que mudaram (Roll, Death, Sit medem o contorno do corpo; o chapéu muda o contorno)
```

Grupos (`PART_GROUPS`): `head` (cabelo, chapéu e cores), `face` (olhos, boca, expressão…), `top`, `bottom`, `shoes`,
`gloves`, `accessories` (lista e cores), `weapons` e `body` (altura, largura, busto, pele: refaz tudo). `character.config`
passa a ser a configuração nova (normalizada). O que cada grupo remonta está no começo de `src/swap.js`; dentro das partes
refeitas, a malha só é gerada de novo se os voxels mudaram.

**Clipes.** Cada clipe só é criado quando alguém lê `p.clips[nome]` (`Object.keys` e `in` não criam nada), então a troca
custa só os que estão tocando. Se a troca muda a forma do corpo, a saia, as armas nas mãos ou as medidas, os clipes do pacote são refeitos;
os que saem iguais continuam sendo os mesmos objetos. Com `{ mixer }`, as ações dos que mudaram são trocadas mantendo o
tempo, o peso, o laço e um *fade* em curso (`r.actions`: ação velha → nova; guarde a nova se você guardava a velha). Sem
`mixer`, faça o mesmo com `swapClipActions(mixer, r.previousClips, p.clips)` ou à mão:

```js
for (const n of r.changedClips) {
  if (!r.previousClips[n]) continue;   // não chegou a ser usado antes da troca
  const velha = mixer.existingAction(r.previousClips[n]);
  if (!velha || !p.clips[n]) continue;
  const nova = mixer.clipAction(p.clips[n]);
  nova.time = velha.time; nova.weight = velha.weight; nova.loop = velha.loop; nova.clampWhenFinished = velha.clampWhenFinished;
  if (velha.isRunning()) nova.play();
  velha.stop(); mixer.uncacheAction(r.previousClips[n]);
}
```

Clipes de `addClip`/`removeClip` sobrevivem (com saia nova, o clipe do jogo é limitado de novo a ela). Funciona com
`{ cache }` (a geometria compartilhada volta ao cache, nunca é descartada) e com `createCharacterLOD` (os níveis reduzidos
são refeitos, no nível em que estavam), e com `createFaceLife` (as geometrias do rosto vivo acompanham). `equipWeapons`
usa a mesma troca.

**Preparar no carregamento.** `p.prepareClips(['Idle', 'Walk', 'Run', 'Attack'])` cria já os clipes citados (sem nomes, todos).
Para as armas que o personagem ainda vai pegar, com cache:

```js
const pronto = createClipPreloader(p.config, { clips: ['Idle', 'Walk', 'Run', 'Attack'] });   // o cache do módulo
pronto.prepare({ rightWeapon: 'spear' });   // uma arma por chamada: reparta entre os quadros do carregamento
pronto.has({ rightWeapon: 'spear' });       // true: equipar não cria nenhum clipe da lista
pronto.release();                           // solta os clipes que ninguém mais usa
```

## Multidões (cache por parte, clipes compartilhados e LOD)

Para dezenas ou centenas de NPCs, crie-os com um cache e, se a câmera se afasta, com níveis de detalhe:

```js
import { crowd, createCharacter, createCharacterLOD, characterCache } from 'guigo-voxel-character-creator';

const cache = characterCache();                         // ou { cache: true }: o cache compartilhado do módulo
const gente = crowd(200, 'praça').map((cfg) => createCharacterLOD(cfg, { cache, distances: [40, 90] }));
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
  Corpos que só diferem no cabelo ou nas cores dividem, sem recriar, todos os que não medem o contorno.
  Uma fábrica de clipes nova que leia outro campo da configuração deve entrar em `CLIP_CONFIG_FIELDS`.
- **LOD** — `createCharacterLOD(cfg, { distances, factors, hysteresis, hideBeyond, shadows, screenSize, fade, cache })`: nível 0 é o
  personagem completo; cada nível seguinte é **uma** `SkinnedMesh` com as partes reduzidas por `Voxels.reduce`
  (padrão ½ a partir de 40 m e ¼ a partir de 90 m, histerese de 10%), presa aos mesmos ossos — a troca não
  interrompe a animação. O **rosto fica inteiro em todos os níveis** (a mesma malha: expressão, fala e piscar valem de
  longe) e o cabelo é reduzido em volta dele; armas também continuam como estão. As distâncias valem para uma câmera de
  50°: com `p.lod.update(camera)` o nível considera o campo de visão, o zoom e a escala (uma mira com zoom traz o detalhe de
  volta); `update(ponto)` ou `screenSize: false` usam só metros. A troca é suave: por `fade` segundos (padrão 0,25; 0
  desliga) os dois níveis se misturam ponto a ponto. `setLevel()` troca na hora. `p.lod.triangles` e `p.lod.drawCalls` dizem o custo de cada nível.

`exemplos/multidao.html` (gerado por `npm run montar:multidao`; abre do disco) mostra 50 a 300 NPCs de `crowd()`
andando num chão, com FPS, chamadas de desenho, triângulos, memória e o botão "Medir os 3 modos" (sem cache/LOD,
cache, cache + LOD). Medido num Ryzen 5 5600 + RTX 4060, Chrome 157 (ANGLE/D3D11), 1264×625, 200 NPCs, vista
geral com sombras: 34 → 60 FPS (limitado pelo vsync), 1873 → 207 chamadas, 719 mil → 98 mil triângulos,
33 → 9 ms de CPU por quadro.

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

- **Prioridade**: as fábricas do pacote são `base` (0: Idle, Walk, Run, Attack), `movement` (0: Crouch, CrouchWalk, Climb, Swim), `jumpAir` (10), `unarmed` (10: Attack2, Attack3 e Guard sem arma), `actions` (10: Jump, Roll, Hit, Death, PickUp, Sit, SitChair, Prone, ProneWalk), `gestures` e
  `work` (10: os gestos em pé e o trabalho, abaixo)
  e `weapons` (100: poses de arma). Quando duas fábricas devolvem o mesmo clipe, vence a de maior prioridade; em **empate** vence a
  última registrada e o pacote avisa no console (dê prioridades diferentes). `registerClips(fabrica)` sem opções continua valendo.
- **Contexto** (`ClipContext`, tipos em `tipos/animations/base.d.ts`): `root` (grupo do personagem), `m` (medidas em voxels),
  `cfg` (configuração), `has(osso)` e `bones` (ossos que existem: Quadril, Tronco, Cabeca, BracoD/E, AntebracoD/E, PernaD/E, CanelaD/E e,
  se houver, Capa, AsaD/E, Rabo, ArmaD/E), `baseY` (altura do Quadril em repouso, m), `clip(nome, duração, chaves, repete)`,
  `wings(fase, rápido)` e `tail(fase, frequência)` (movimento padrão de asas e rabo, para incluir em `p` com `...`) e `isFairy`.
  Chave: `{ t, x?, y?, z?, ease?, p: { Osso: [rx, ry, rz] } }`: `t` em segundos, `x/y/z` deslocam o Quadril (m, `y` é somado a `baseY`),
  `p` em graus; ossos omitidos na chave voltam a 0. `ease` (opcional: `'in'`, `'out'`, `'inOut'`) suaviza o trecho que chega à
  chave (acelera, desacelera ou os dois; o clipe ganha chaves intermediárias); sem `ease`, a interpolação entre chaves é linear. Convenções: X negativo leva braços e pernas para a frente, o tronco inclina para
  a frente com X positivo, braço direito para fora = Z negativo.

```js
// 2. Num personagem já criado
p.addClip(clip);            // acrescenta/substitui em p.clips (sobrevive a equipWeapons e setPart)
p.addClip('Guarda', (q) => derivar(q.clips.Idle));   // derivado: criado ao ser usado, e de novo a cada troca de arma ou de corpo
p.hasClip('Wave');          // true
p.removeClip('Wave');       // remove (também serve para um clipe do pacote, só neste personagem)

// 3. Conferir antes de publicar
const r = validateAnimation(p, p.clips.Wave, { step: 1 / 30 });
r.minGroundDistance;        // menor altura (m) do ponto mais baixo do corpo; negativo = atravessa o chão
r.minPartDistance;          // { distance, pair, frame, time }: partes do corpo (e a arma) mais próximas
r.problems;                 // [{ kind: 'ground' | 'parts' | 'skirt' | 'nan', frame, time, value, pair? }]
r.skirt;                    // com saia: { protrusion, frame, time }: quanto a perna sai da saia acima da barra (m)
r.ok;                       // sem quadros problemáticos

// 4. Clipes feitos em outra ferramenta: GLB com os mesmos nomes de osso (ex.: um personagem exportado com GLTFExporter)
const clipes = await loadClipsFromGLB(arrayBufferOuUrl, { character: p });   // trilhas de ossos inexistentes: descartadas com aviso
Object.values(clipes).forEach((c) => p.addClip(c));
```

`validateAnimation` mede com precisão de meio voxel (1,25 cm) e **não altera o personagem**. Só acusa partes que estavam afastadas
(mais de meio voxel) no repouso e passam a se tocar: partes ligadas (perna×tronco, ombro×tronco) sempre encostam. A cabeça fica a
1 voxel do ombro, então levantar muito o braço já acusa `braco×cabeca`. Ajuste com `groundTolerance`, `partLimit` e `reach`
(e `skirtTolerance`, 1 voxel, para o par `perna×saia`).

### Saias e vestidos

A saia (`skirt` na receita da parte de baixo: `shortSkirt`, `loincloth`, `armor`, `ruffledSkirt`, `longSkirt` ou peça registrada)
não fica nas pernas: é uma peça só em forma de sino, no osso `Saia` (filho do Quadril), e a silhueta fica sempre
fechada. Ao montar o personagem, `legLimits` mede o maior ângulo da perna (para a frente, para trás e para fora) que cabe dentro do
sino entre a barra e a cintura, com meio voxel de folga, e guarda em `p.group.userData.skirt.limits`. Todos os clipes têm as pernas
limitadas a isso (`limitLegs(clip, personagem)`, `src/skirt.js`): os do pacote (Walk e Run já nascem com o passo desse tamanho;
as ações medem o chão com as pernas limitadas), os de `addClip` e os de `loadClipsFromGLB` (com `character`). Abaixo da barra a
perna aparece normalmente (saia curta). Limites típicos: saias curtas 17° a 30°, babados 25° a 36°, vestido longo 3° a 8° — com
vestido longo o passo é curtinho.

**Joelhos.** A perna tem dois ossos: a coxa (`PernaD/E`) e a canela com o sapato (`CanelaD/E`, filha dela, como o antebraço), com a
dobradiça na frente do joelho. `CanelaD: [graus, 0, 0]` positivo dobra o joelho. Dobram o joelho os clipes agachados (Crouch, CrouchWalk e tudo
o que começa com `Crouch`), Sit e SitChair; nos outros a canela fica esticada. Um clipe seu feito só com `PernaD/E` continua valendo.

**Sentar.** `Sit` senta no chão: de pernas cruzadas ou, de saia, sobre os calcanhares. `SitChair` senta numa cadeira: os pés ficam no lugar e o quadril
vai para trás. Os dois tocam uma vez e ficam na pose final; para levantar, toque ao contrário (`action.timeScale = -1`). A cadeira é do jogo:
`p.clips.SitChair.userData.seat` diz onde pôr o assento, em metros: `{ height, back, edge }` = altura, distância do quadril atrás do personagem e onde a borda
da frente deve parar, também atrás dele, para não encostar nas canelas.
Nesses clipes a saia acompanha as coxas (o osso `Saia` gira e se encurta até o joelho), em vez de limitar as pernas.
Prévias em `previas/saias/` (`node ferramentas/previa_saias.mjs`).
Um GLB usa a posição do Quadril em metros absolutos: faça-o para um corpo da mesma altura.

## Montarias

Qualquer criatura do [guigo-voxel-creature-creator](https://github.com/guigospace/guigo-voxel-creature-creator) vira montaria (ou qualquer objeto
com `group` e `clips`: este pacote não depende daquele). São três meios: `ground` (terra), `air` (voador) e `water` (água).

```js
import { createRide } from 'guigo-voxel-character-creator';
import { createCreature, QUADRUPED_PRESETS } from 'guigo-voxel-creature-creator';

const cavalo = createCreature('quadruped', QUADRUPED_PRESETS.horse);
scene.add(cavalo.group);
const ride = createRide(heroi, cavalo);      // senta o personagem, com sela e rédeas
ride.setState('run');                        // terra: idle, walk, run · voador: + fly, glide · água: idle, swim, dash
ride.attack();                               // o golpe ou o tiro da arma que ele tiver; ride.fire() = rajada
ride.aimAt(alvo.position);                   // mira num ponto do mundo (chame a cada quadro se ele anda); ride.aim({ yaw, pitch }) em graus
ride.on('shot', ({ origin, direction }) => atirar(origin, direction));
ride.update(dt);                             // a cada quadro, no lugar dos mixers; o jogo move cavalo.group
ride.dismount();                             // desce ao lado e devolve o personagem como era
```

- **Armas**: todas funcionam, as medievais, as de fogo e as registradas pelo jogo. Trocar de arma ou de roupa montado (`setPart`) refaz a pose.
- **Animações**: `ride.play('Wave')` converte qualquer clipe feito a pé, inclusive os de `addClip`: pernas e quadril ficam na sela, o resto segue o clipe.
  Não valem os de corpo inteiro (rolar, pular, rastejar, sentar…). Para uma versão só sua, registre `Ride<Nome>` com `addClip`.
- **Eventos**: `shot`, `impact` (golpe), `mountImpact` (`ride.mountAction('Attack')`) e `end`.
- **Mira**: até 140° para os lados, 60° para cima e 40° para baixo. `ride.aiming.onTarget` diz se o alvo está ao alcance. Para a frente, ele se ergue nos estribos e a montaria baixa o pescoço.
- **Postura**: `astride`, `sidesaddle` (saias) ou `perched` (dorso largo), escolhida pelo corpo e pela roupa, ou fixa com `{ style }`.

**Montaria própria**: `registerMount('turtle', { name: 'Tartaruga', medium: 'water', seat: { bone: 'Corpo' }, waterline: 8, states: { swim: { speed: 2 } } })`, com o que
faltar vindo do meio; `registerRidingStyle` cria posturas. O exemplo completo (criatura, montaria, postura e animação próprias) é
`exemplos/montaria-propria.js`. `avaliar/montarias.html` (`npm run montar:montarias`) mostra tudo.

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

| Encaixe | Campo da config | Definição (além de `id`, `name`, `random?`, `menu?`, `tier?`, `upgradeOf?`) |
|---|---|---|
| `hair` | `hair` | `draw(ctx: HeadDrawContext)`: voxels no modelo do cabelo (cobrir trás/laterais com `head.touchesHead`, franja em z = 7 e 8) |
| `headAccessory` | `accessories` | `draw(ctx)`, `paired?` (um lado por chamada, `ctx.side`), `layer?` (ordem de pintura) |
| `headwear` | `headwear` | `draw(ctx)`: pinta depois do cabelo e corta o que fica por cima com `ctx.trim(yMin, guardar?)` |
| `glasses` | `glasses` | `draw(ctx)`: depois do chapéu, na camada z = 8 (uma à frente do rosto); cor `glassesColor` em `ctx.color1` |
| `earrings` | `earrings` | `draw(ctx)` com `paired` (um lado por chamada, `ctx.side`); cor `earringsColor` em `ctx.color1` |
| `eyes` | `eyes` | `y`, `rows` (linhas de 4 pixels: `. L H S P D M G b` ou códigos de `palette`), `lash?`, `blinks?`, `half?`, `closed?`, `variants?` (`noBottom`, `angry`, `sad`), `palette?`, `browY?` |
| `eyebrows` | `brows` | `pixels: [coluna 0..3, linha 0..2][]` |
| `mouth` | `mouth` | `pixels: [x -4..3, y 0..3, 'm'/'e'/'l'/'d'/'g'][]`, `keep?` (expressões que não trocam a boca), `upperLip?`, `drawHead?(ctx)` (voxels fora do rosto, como as presas) |
| `expression` | `expression` | `mouth?(id, def)`, `eyes?`, `eyesOverride?`, `brow?(coluna)`, `lid?`, `flush?`, `blush?` |
| `top`, `bottom`, `shoes`, `gloves` | `top`, `bottom`, `shoes`, `gloves` | `style` (receita para os pintores do pacote: `RECIPE_KEYS`) e `draw?(ctx: BodyDrawContext)` por região (`torso`, `arm`, `forearm`, `leg` e, com saia, `skirt`: origem no Quadril) |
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

### Níveis de detalhe

Cada peça tem um nível (`tier`), e as versões melhores dizem de qual peça simples vieram (`upgradeOf`):

| Nível | Para quem | Como é feita |
|---|---|---|
| `basic` (padrão) | todos | as peças de sempre |
| `detailed` | NPCs com `detail: 'detailed'`, e o jogador | forma em camadas e poucos tons em blocos grandes: o motor junta faces da mesma cor, então pesa **menos** que a básica |
| `player` | só o jogador e personagens importantes | mais volume e forma; não pode ter `random`, então nunca é sorteada |

O nível só limita os sorteios: **o jogador pode usar qualquer peça, inclusive as de NPC**.

```js
randomNpc('human', 42, { detail: 'detailed' });      // o mesmo NPC da semente 42, com as peças intermediárias
crowd(200, 'praça', { detail: 'detailed' });
outfit(outfitAtTier('mage', 'player'));              // roupa completa de mago (jogador)
partAtTier('hair', 'long', 'detailed');              // 'longLayered' (ou o próprio id, se não houver versão)
partTier('hair', 'longBraided');                     // 'player'
```

Hoje têm versões: os cabelos `ponytail` e `long`, o chapéu `wizardHat`, a capa e os conjuntos `adventurer` e `mage`
(`src/parts/detail.js`). O padrão de `randomNpc` e `crowd` continua `'basic'`: as sementes já usadas dão o mesmo NPC.
Uma peça do jogo com `tier: 'detailed'` e `upgradeOf` entra do mesmo jeito. Regra de desenho: **um destaque por região**
(cabeça, peito, cintura, saia) e o resto liso. `avaliar/niveis.html` (`npm run montar:niveis`) mostra os três níveis lado a lado. `avaliar/armas-de-fogo.html` (`npm run montar:armas`) mostra as armas de fogo e a esquiva.

### Cabeças de animais (furry)

`animalHead` escolhe uma de 20 cabeças: `dog`, `cat`, `mouse`, `fox`, `dragon`, `wolf`, `rabbit`, `bear`, `panda`, `tiger`, `lion`, `cow`,
`pig`, `deer`, `horse`, `raccoon`, `owl`, `crocodile`, `sheep`, `koala`. O focinho é relevo na malha do rosto: olhos, boca, piscar, fala e
expressões continuam funcionando na ponta dele. A pelagem substitui a cor da pele no corpo todo. Cores (ausentes ou `''` = as do
animal): `furColor` (pelagem), `furColor2` (focinho e partes claras), `furMarkColor` (manchas, listras, juba), `furEarColor` (dentro da
orelha), `furNoseColor`, `furHornColor`. Campos **fora de `DEFAULT_CONFIG`**: configs antigas não mudam.

```js
createCharacter({ ...DEFAULT_CONFIG, animalHead: 'fox', hair: 'bald', furColor: '4A7BD8', accessories: [ANIMAL_TAILS.fox] });
```

Óculos, acessórios de cabeça, bocas em voxel e chapéus são levados para a frente do focinho na montagem (`overMuzzle` em `parts.js`). Um
acessório com `fitsMuzzle: true` se molda sozinho: recebe `muzzle(x, y)`, o relevo em voxels (`null` sem cabeça de animal).

Os brincos ficam na orelha do animal: a peça diz onde em `ear: [x para fora, y, z]` (cabeças de animais, `catEars` e `bunnyEars`); sem orelha,
ou com ela cortada por um chapéu, ficam no lado da cabeça.

`ANIMAL_TAILS` diz a cauda de cada animal (o acessório é à parte: dá para trocar ou tirar). As caudas (`src/parts/tails.js`) saem para
trás e para baixo e nunca chegam à nuca (`npm run testar:caudas`).

### Mundo moderno

Peças com `theme: 'modern'` (`src/parts/modern.js`): roupas, sapatos, luvas, chapéus, óculos e acessórios atuais, num grupo próprio
do criador, e os conjuntos `street`, `biker`, `office`, `soldier`, `scientist`, `student`, `athlete` e `builder`. O coldre (`holster`), a
cartucheira (`ammoBelt`) e o colete (`tacticalVest`) já existem à espera das armas de fogo.

### Roupas íntimas

Peças com `theme: 'underwear'` (`src/parts/underwear.js`) nos encaixes `top` e `bottom`, e os conjuntos `underwearBasic`, `underwearSport`,
`underwearLace` e `nightwear`. São peças comuns: ocupam o lugar da roupa, não ficam por baixo dela.

Nenhuma peça de `EXTRA_PARTS` (extras, animais, modernas e íntimas) entra nos sorteios de `randomNpc`, `crowd` ou `randomConfig`.

### Óculos e brincos

Campos `glasses` (`none`, `round`, `square`, `halfMoon`, `monocle`, `sun`, `eyepatch`, `aviator`, `techVisor`) e `glassesColor`; `earrings` (`none`, `hoop`, `stud`,
`drop`, `many`) e `earringsColor`. Ficam **fora de `DEFAULT_CONFIG`**: ausentes = `none` (cores padrão `2B2B33` e `C9A227`), então `normalize()`
não acrescenta campos e configs antigas e JSON salvos continuam idênticos; um valor não registrado vira `none`, com aviso. As peças vão para o
mesmo modelo de voxels do cabelo (`src/facewear.js`, registradas em `parts/builtin.js`), desenhadas depois do chapéu:

- **Óculos**: a armação fica na camada z = 8, uma à frente do rosto (o rosto em pixel art é o plano z = 7), então nenhuma face fica
  coplanar com o rosto e piscar, fala e expressões seguem intactos. A lente é vazada (moldura de 1 voxel em volta do olho); só os óculos
  `sun` e o `eyepatch` (olho esquerdo) cobrem o olho, de propósito; `monocle` é no olho direito, com correntinha. As hastes seguem pela
  lateral até a frente da orelha, por fora do cabelo quando há cabelo na lateral.
- **Chapéus**: os voxels do chapéu têm prioridade e nunca são sobrescritos (no elmo viking a proteção de nariz fica no lugar da ponte;
  no chapéu de mago, no de caçador, na coroa e na bandana os óculos aparecem normalmente). **Elmo e capuz escondem os óculos** (cobrem as
  laterais do rosto; regra `GLASSES_HIDDEN_BY` em `facewear.js`) e também cobrem os brincos, que ficam sob eles.
- **Brincos** (um por orelha): na orelha élfica ficam pendurados na borda de baixo; nas raças sem orelha desenhada (humano, anão, orc,
  felino) o brinco desenha um lóbulo de pele na lateral da cabeça, e, se o cabelo cobre a lateral, fica por fora do cabelo (até 3
  camadas), visível mesmo com cabelo longo. `many` (argolas em fileira) segue a borda da orelha pontuda.
- **NPCs**: `randomNpc(raça, semente, { faceWear: true })` e `crowd(n, semente, { faceWear: true })` sorteiam óculos e brincos de vez em
  quando, por raça, papel e idade (magos e idosos mais óculos; elfos, fadas, ladinos e bárbaros mais brincos; tapa-olho e óculos de sol
  em ladinos, guardas, bárbaros e orcs; sem óculos sob elmo/capuz), com um sorteador próprio: o resto do NPC não muda. Desligado por padrão,
  para as sementes já usadas continuarem dando o mesmo NPC. `randomConfig` não usa.

`three` (^0.170.0) e `guigo-voxel-engine` são **peerDependencies**: o projeto que usa instala os dois, e assim existe uma só cópia de cada.

## Estrutura

- `src/`: `options.js` (opções, paletas, raças, conjuntos, `normalize`, `randomConfig`), `legacyConfig.js` (leitura do formato
  antigo da configuração), `face.js` e `faceLife.js` (rosto e vida no rosto), `bust.js`, `head.js` (cabelos, acessórios, chapéus), `facewear.js` (óculos e brincos),
  `parts/` (registro e desenhos: `detail.js` níveis de detalhe, `extraHead.js`, `extraClothes.js`, `extraFace.js`, `tails.js`, `animalHeads.js`, `modern.js`, `underwear.js`),
  `clothing.js`, `parts.js` (construtores de cada parte), `character.js` (montagem, `createCharacter`), `npc.js` (`randomNpc`, `crowd`),
  `portrait.js` (retratos), `characterCache.js` (cache por parte e clipes compartilhados), `lod.js` (`createCharacterLOD`), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas e as 7 de fogo).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, grade de retratos, rosto vivo e multidão (`multidao.src.html` → `npm run montar:multidao`).

  `portrait.js` (retratos), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`), `validation.js` (`validateAnimation`), `clipsGLB.js` (`loadClipsFromGLB`), `skirt.js` (saia e limite das pernas)
  e `weapons/` (arquétipos, registro e as 10 armas básicas e as 7 de fogo).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, animação customizada (dança e aceno), grade de retratos e rosto vivo.
- `testes/`: `npm run testar` (935 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run testar:multidao` (cache, clipes compartilhados e LOD), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`

  `portrait.js` (retratos), `parts/` (registro de peças: `store.js`, `registry.js` e as peças do pacote em `builtin.js`), `animations/` (`base.js` com `clip()`, `registerClips` e os clipes básicos; `actions.js`; `weapons.js`)
  e `weapons/` (arquétipos, registro e as 10 armas básicas e as 7 de fogo).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `exemplos/`: arma personalizada, peças personalizadas (chifre em espiral e olho de gema), grade de retratos e rosto vivo.
- `testes/`: `npm run testar` (935 instantâneos de geometria e animação + geração de todas as combinações), `npm run testar:compat`
  (configs no formato antigo), `npm run testar:pecas` (registro de peças), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts`
  (projeto mínimo em TypeScript); veja `testes/LEIA-ME.md`.

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).
