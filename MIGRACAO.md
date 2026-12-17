# Migração para a API em inglês (0.1 → 0.2)

A partir da 0.2 o código e a API do criador estão em inglês. Não há apelidos com os nomes antigos:
troque os nomes pela tabela abaixo. A geometria e as animações não mudaram (os mesmos instantâneos
passam antes e depois).

Ficaram em português, de propósito:

- **nomes dos ossos** (`Quadril`, `Tronco`, `Cabeca`, `BracoD`, `AntebracoD`, `PernaD`, `Capa`, `AsaD`,
  `Rabo`, `ArmaD`, `CordaSup`, `Flecha`…) e das malhas (`Rosto`, `Arma_<id>`…): vão para o GLB e para
  as tracks das animações;
- nomes das animações (`Idle`, `Walk`, `Run`, `Attack`, `Jump`, `Roll`, `Hit`, `Death`, `Interact`, `Sit`,
  `Block`, `Aim`), que já eram em inglês;
- comentários, textos da interface (o criador continua todo em português, inclusive os rótulos das
  opções e os nomes das armas e arquétipos) e as mensagens de aviso;
- as pastas e os scripts de teste e de ferramentas (`testes/`, `ferramentas/`, `exemplos/`, `tipos/`).

## Arquivos

| Antes | Agora |
| --- | --- |
| `src/opcoes.js` | `src/options.js` |
| `src/personagem.js` | `src/character.js` |
| `src/partes.js` | `src/parts.js` |
| `src/rosto.js` | `src/face.js` |
| `src/vida.js` | `src/faceLife.js` |
| `src/cabeca.js` | `src/head.js` |
| `src/busto.js` | `src/bust.js` |
| `src/roupas.js` | `src/clothing.js` |
| `src/retrato.js` | `src/portrait.js` |
| `src/comum.js` | `src/common.js` |
| `src/npc.js` | `src/npc.js` |
| `src/animacoes/base.js` | `src/animations/base.js` |
| `src/animacoes/acoes.js` | `src/animations/actions.js` |
| `src/animacoes/armas.js` | `src/animations/weapons.js` |
| `src/armas/index.js` | `src/weapons/index.js` |
| `src/armas/arquetipos.js` | `src/weapons/archetypes.js` |
| `src/armas/registro.js` | `src/weapons/registry.js` |
| `src/armas/basicas.js` | `src/weapons/basic.js` |

## Funções e constantes exportadas

| Antes | Agora |
| --- | --- |
| `criarPersonagem(cfg, { assar })` | `createCharacter(cfg, { bake })` |
| `normalizar(cfg)` | `normalize(cfg)` |
| `aleatorioConfig(semente)` | `randomConfig(seed)` |
| `OPCOES` | `OPTIONS` |
| `PALETAS` | `PALETTES` |
| `PADRAO` | `DEFAULT_CONFIG` |
| `RACAS` | `RACES` |
| `CONJUNTOS` | `OUTFITS` |
| `PERSONAGENS` | `CHARACTERS` |
| `FORA_DO_SORTEIO` | `EXCLUDED_FROM_RANDOM` |
| `IDX(lista, v)` | `indexOf(list, v)` |
| `medidas(cfg)` | `measurements(cfg)` |
| `registrarClipes(fabrica)` | `registerClips(factory)` |
| `criarClipes(raiz, m, cfg)` | `createClips(root, m, cfg)` |
| `criarVida(malha, cfg, opcoes)` | `createFaceLife(mesh, cfg, options)` |
| `formasDoTexto(texto)` | `mouthShapesFromText(text)` |
| `npcAleatorio(raca, semente, opcoes)` | `randomNpc(race, seed, options)` |
| `multidao(n, semente, opcoes)` | `crowd(n, seed, options)` |
| `RACAS_NPC` / `PAPEIS_NPC` | `NPC_RACES` / `NPC_ROLES` |
| `retrato(p, opcoes)` | `portrait(character, options)` |
| `retratoPNG(p, opcoes)` | `portraitPNG(character, options)` |
| `retratosEmLote(lista, opcoes)` | `portraitBatch(list, options)` |
| `liberarRetratos()` | `disposePortraits()` |
| `montarRosto(cfg, estado)` | `buildFace(cfg, state)` |
| `geometriasRosto(cfg, pele, assar)` | `faceGeometries(cfg, skin, bake)` |
| `geometriaCabeca(rosto, pele, assar)` | `headGeometry(face, skin, bake)` |
| `normalizarEstado(cfg, estado)` | `normalizeState(cfg, state)` |
| `estiloOlho(cfg)` | `eyeStyle(cfg)` |
| `naCabeca(x, y)` / `celulaNaCabeca(x, y, z)` | `inHead(x, y)` / `cellInHead(x, y, z)` |
| `FORMAS_BOCA` | `MOUTH_SHAPES` |
| `CICATRIZES` | `SCARS` |
| `PINTURAS` | `FACE_PAINTS` |
| `OLHOS` / `SOBRANCELHAS` / `BOCAS` / `EXPRESSOES` | `EYES` / `BROWS` / `MOUTHS` / `EXPRESSIONS` |
| `CABELOS` / `CABECAS` | `HAIRSTYLES` / `HEADWEAR` |
| `corDeCabelo` / `mechaCabelo` / `acessoriosCabeca` | `hairColorFn` / `hairStreak` / `headAccessories` |
| `naFranja` / `sdfCab` / `encosta` / `cortar` | `inBangs` / `headSdf` / `touchesHead` / `trim` |
| `BUSTOS` / `geometriaBusto` | `BUST_DEPTH` / `bustGeometry` |
| `SUPERIORES` / `INFERIORES` / `SAPATOS` / `LUVAS` | `TOPS` / `BOTTOMS` / `SHOES` / `GLOVES` |
| `resolver(token, cfg)` | `resolve(token, cfg)` |
| `contexto(cfg, { assar })` | `context(cfg, { bake })` |
| `malhasTronco` / `parteCapa` / `partePerna` / `parteBraco` | `torsoMeshes` / `capePart` / `legPart` / `armPart` |
| `parteCabeca` / `malhaRosto` / `malhaCabelo` | `headPart` / `faceMesh` / `hairMesh` |
| `partesAsas` / `parteRabo` | `wingParts` / `tailPart` |
| `registrarArma(def)` | `registerWeapon(def)` |
| `validarArma(def)` | `validateWeapon(def)` |
| `criarArma(id, opcoes)` | `createWeapon(id, options)` |
| `listarArmas()` | `listWeapons()` |
| `definicaoArma(id)` | `weaponDefinition(id)` |
| `normalizarArmas(cfg, avisos)` | `normalizeWeapons(cfg, warnings)` |
| `armasDasMaos(cfg, avisos)` | `weaponsInHands(cfg, warnings)` |
| `prenderArmas(raiz, cfg, opcoes)` | `attachWeapons(root, cfg, options)` |
| `equiparArmas(p, cfg, { avisos })` | `equipWeapons(character, cfg, { warnings })` |
| `centroDoPunho(antebraco)` | `fistCenter(forearm)` |
| `quaternionEncaixe(arq, lado)` | `mountQuaternion(arch, side)` |
| `pontosDaArma(def)` | `weaponPoints(def)` |
| `arquetipo(id)` / `ARQUETIPOS` / `IDS_ARQUETIPOS` | `archetype(id)` / `ARCHETYPES` / `ARCHETYPE_IDS` |
| `encaixeDoLado(arq, lado)` | `mountForSide(arch, side)` |
| `BASICAS` | `BASIC_WEAPONS` |
| `PADRAO_ARMAS` | `WEAPON_DEFAULTS` |
| `POSES_ARMAS` | `WEAPON_POSES` |

Tipos (JSDoc / `tipos/`): `Personagem` → `Character`, `Vida` → `FaceLife`, `Arquetipo` → `Archetype`,
`DefinicaoArma` → `WeaponDefinition`, `OpcoesArma` → `WeaponBuildOptions`, `OpcoesRetrato` → `PortraitOptions`,
`OpcoesLuz` → `LightOptions`, `TabelaRaca` → `RaceTable`, `TabelaPapel` → `RoleTable`.

## Propriedades e opções

**Personagem** (o que `createCharacter` devolve): `grupo` → `group`, `clipes` → `clips`, `medidas` → `measurements`,
`alturaMetros` → `heightMeters`, `mudarExpressao(nome)` → `setExpression(name)`, `criarVida(opcoes)` → `createFaceLife(options)`,
`armas` → `weapons` (depois de `equipWeapons`); `config` não muda. Opção `assar` → `bake`.

**Medidas do corpo**: `perna` → `leg`, `tronco` → `torso`, `braco` → `arm` (`tw`, `td`, `pw`, `pd`, `bw`, `bd` não mudam).

**Vida no rosto** (`createFaceLife`): `atualizar(dt)` → `update(dt)`, `falar(o)` → `say(o)`, `calar()` → `stopTalking()`,
`mudarExpressao(nome)` → `setExpression(name)`, `liberar()` → `dispose()`, `falando` → `talking`, `estado` → `state`;
no estado, `piscar` → `blink`. Opções: `semente` → `seed`, `preaquecer` → `prewarm`, `piscarAuto` → `autoBlink`, `assar` → `bake`.

**Cache de geometrias do rosto** (`faceGeometries`): `obter(estado)` → `get(state)`, `preparar()` → `prepare()`,
`tamanho` → `size` (`dispose()` não muda).

**Retrato** (`portrait`, `portraitPNG`, `portraitBatch`): `tamanho` → `size`, `escala` → `scale`, `fundo` → `background`,
`enquadramento` → `framing` (`'rosto'` → `'face'`, `'busto'` → `'bust'`), `angulo` → `yaw`, `inclinacao` → `pitch`,
`luz` → `light` (`'plana'` → `'flat'`; `ambiente` → `ambient`, `sol` → `sun`, `contra` → `backlight`, `direcao` → `direction`),
`margem` → `margin`, `alturaMax` → `maxHeight`, `nitido` → `crisp`, `ajustar` → `fit` (`renderer` e `offscreen` não mudam).

**Partes** (`context` e os construtores de parte): na descrição devolvida, `malhas` → `meshes`, `filhos` → `children`,
`mao` → `hand` (também em `userData.hand` do antebraço); no contexto, `assar` → `bake`, `malhaDe` → `meshOf`.

**Fábrica de clipes** (`registerClips`): o contexto passa a ser `{ root, m, cfg, has, baseY, clip, wings, tail, isFairy }`
(antes `{ raiz, m, cfg, tem, baseY, clipe, asas, rabo, fada }`).

**Arquétipos**: `maos` → `hands` e `maosPermitidas` → `allowedHands`, com os valores `'direita'` / `'esquerda'` / `'duas'`
→ `'right'` / `'left'` / `'both'`; `encaixe` → `mount`, `pegada` → `grip`, `pegadaSecundaria` → `secondaryGrip`,
`clipes` → `clips`, `corda` → `bowstring` (`cordaSup` / `cordaInf` → `bowstringTop` / `bowstringBottom`).
Pontos nomeados: `ponta` → `tip`, `laminaInicio` → `bladeStart`, `laminaFim` → `bladeEnd`, `centro` → `center`,
`disparo` → `fire`, `efeito` → `effect`.

**Definição de arma** (`registerWeapon`): `arquetipo` → `archetype`, `construir({ cor1, cor2, semente })` → `build({ color1, color2, seed })`,
`aoCriar(malha)` → `onCreate(mesh)`. Opções de `createWeapon`: `cor1` / `cor2` / `semente` / `assar` → `color1` / `color2` / `seed` / `bake`; ele devolve `{ mesh, … }` (antes `{ malha, … }`); `listWeapons()` devolve
`{ id, …, archetype, hands }`; `weaponsInHands` devolve `{ D: { def, archetype }, E: … }`.
Na malha da arma: `userData.arma` → `userData.weapon`, `userData.arquetipo` → `userData.archetype`, `userData.lado` → `userData.side`;
no osso da arma, `userData.erroMaoSecundaria` → `userData.secondaryHandError` e `userData.alvos` → `userData.targets`.
Opção `avisos` → `warnings`.

**Poses de arma** (`WEAPON_POSES`): `segurar` → `hold`, `correr` → `run`, `mirar` → `aim`, `defender` → `block`,
`balanco` → `swing`, `ataque` → `attack` (`chaves` → `keys`); nos alvos, `mao` → `hand`, `ponta` → `tip`, `fio` → `edge`,
`livre` → `free`, `meio` → `mid`, `curto` → `short`; nas chaves, `corpo` → `body`.

**NPCs**: opção de `crowd` `pesosRacas` → `raceWeights`.
