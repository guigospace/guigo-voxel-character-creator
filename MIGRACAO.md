# Migração para a API em inglês (0.1 → 0.2)

A partir da 0.2 o código, a API e a configuração (JSON) do criador estão em inglês. No código não há
apelidos com os nomes antigos: troque os nomes pelas tabelas abaixo. Já as **configurações salvas no
formato antigo continuam abrindo**: `normalize()` converte as chaves e os valores antigos (veja
[Configuração (JSON)](#configuração-json)). A geometria e as animações não mudaram (os mesmos instantâneos
passam antes e depois; só o hash da própria config mudou).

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

**Tabelas de opções e dados** (os ids seguem a configuração, veja abaixo):
`OPTIONS`: `cabelos` → `hair`, `expressoes` → `expressions`, `olhos` → `eyes`, `sobrancelhas` → `brows`, `bocas` → `mouths`,
`superiores` → `tops`, `inferiores` → `bottoms`, `sapatos` → `shoes`, `luvas` → `gloves`, `cabecas` → `headwear`,
`conjuntos` → `outfits`, `alturas` → `heights`, `larguras` → `widths`, `bustos` → `busts`, `acessorios` → `accessories`
(o apelido antigo `OPTIONS.roupas` saiu). `PALETTES`: `pele` → `skin`, `cabelo` → `hair`, `olhos` → `eyes`, `roupa` → `clothes`.
As chaves de `RACES` e `OUTFITS` são os ids novos de raça e de conjunto (`RACES.human`, `OUTFITS.knight`…).
Em `RACES`, `CHARACTERS`, nos arquétipos e nas definições de arma, `nome` → `name`.
`conjunto(id, P, Q)` → `outfit(id, P, Q)` (devolve os campos novos; `_cape` / `_quiver` não mudam).

**Armas**: na definição, `nome` → `name`, `cores` → `colors`, `pontos` → `points` (também nos arquétipos, em `createWeapon()`,
que devolve `{ mesh, points }`, e em `userData.points` da malha). Ids das armas e arquétipos: `espada1M` → `sword1H`, `espada2M` → `sword2H`,
`escudo` → `shield`, `lanca` → `spear`, `machado2M` → `axe2H`, `arco` → `bow`, `besta` → `crossbow`, `cajado` → `staff`,
`adaga` → `dagger`, `varinha` → `wand` (e a do exemplo, `espadaFlamejante` → `flamingSword`); a malha continua se chamando
`Arma_<id>`, agora com o id novo. Novo: `WEAPON_KEYS` (`{ D: { weapon: 'rightWeapon', archetype, color1, color2 }, E: … }`).

**Rosto**: no estado da vida no rosto e de `buildFace(cfg, state)`, `boca` → `mouth`; formas da boca (`MOUTH_SHAPES`)
`'fechada'` / `'entreaberta'` / `'aberta'` / `'o'` → `'closed'` / `'ajar'` / `'open'` / `'o'`. Opção `pele` de `createFaceLife` → `skin`.
`setExpression()` e a opção `expressao` → `expression` do retrato aceitam também os nomes antigos das expressões.

**NPCs**: opções de `randomNpc` `papel` / `idade` / `genero` / `expressao` → `role` / `age` / `gender` / `expression`
(`'feminino'` / `'masculino'` → `'female'` / `'male'`); opções de `crowd` `racas` / `papeis` → `races` / `roles`. Raças e papéis
aceitam também os ids antigos (com ou sem acento). A config devolvida traz `race`, `role` e `age` (antes `raca`, `papel`, `idade`).

## Configuração (JSON)

As chaves e os valores da configuração do personagem também passaram para o inglês. **As configurações antigas continuam
abrindo**: `normalize()` (chamada por `createCharacter()`) reconhece as chaves e os valores antigos e devolve tudo no formato novo,
que é o que o criador salva. Uma config já no formato novo passa por `normalize()` sem mudar; se a mesma config tiver a chave antiga
e a nova, vale a nova. O formato bem antigo (`roupa` + `corRoupa1` / `corRoupa2`) também continua aceito. A conversão fica em
`src/legacyConfig.js` (`LEGACY_KEYS`, `LEGACY_VALUES`, `fromLegacy(cfg)`, `legacyValue(campo, valor)`, também exportados pelo pacote).
O teste `npm run testar:compat` confere que 893 configs gravadas com o código antigo dão exatamente a mesma geometria.

### Chaves

| Antes | Agora |
| --- | --- |
| `nome` | `name` |
| `altura` | `height` |
| `largura` | `width` |
| `seios` | `breasts` |
| `busto` | `bust` |
| `pele` | `skin` |
| `cabelo` | `hair` |
| `corCabelo` | `hairColor` |
| `corCabelo2` | `hairColor2` |
| `corMecha` | `streakColor` |
| `expressao` | `expression` |
| `olhos` | `eyes` |
| `corOlhos` | `eyeColor` |
| `corOlhos2` | `eyeColor2` |
| `sobrancelha` | `brows` |
| `boca` | `mouth` |
| `rubor` | `blush` |
| `corAcessorio` | `accessoryColor` |
| `corAcessorio2` | `accessoryColor2` |
| `sardas` | `freckles` |
| `cicatriz` | `scar` |
| `pinturaFacial` | `facePaint` |
| `corPintura` | `paintColor` |
| `armaD` | `rightWeapon` |
| `armaE` | `leftWeapon` |
| `arquetipoD` | `rightArchetype` |
| `arquetipoE` | `leftArchetype` |
| `corArmaD1` | `rightWeaponColor1` |
| `corArmaD2` | `rightWeaponColor2` |
| `corArmaE1` | `leftWeaponColor1` |
| `corArmaE2` | `leftWeaponColor2` |
| `conjunto` | `outfit` |
| `superior` | `top` |
| `corSuperior1` | `topColor1` |
| `corSuperior2` | `topColor2` |
| `inferior` | `bottom` |
| `corInferior1` | `bottomColor1` |
| `corInferior2` | `bottomColor2` |
| `sapatos` | `shoes` |
| `corSapatos` | `shoeColor` |
| `luvas` | `gloves` |
| `corLuvas` | `gloveColor` |
| `cabeca` | `headwear` |
| `corCabeca1` | `headwearColor1` |
| `corCabeca2` | `headwearColor2` |
| `acessorios` | `accessories` |
| `raca` | `race` |
| `papel` | `role` |
| `idade` | `age` |

### Valores

- **Altura**: `baixa` → `short`, `media` → `medium`, `alta` → `tall`.
- **Largura**: `estreita` → `narrow`, `media` → `medium`, `larga` → `wide`.
- **Busto**: `pequeno` → `small`, `medio` → `medium`, `grande` → `large`.
- **Cabelo**: `careca` → `bald`, `curto` → `short`, `espetado` → `spiky`, `chanel` → `bob`, `longo` → `long`, `rabo` → `ponytail`, `chiquinhas` → `pigtails`, `coque` → `bun`, `moicano` → `mohawk`, `cacheado` → `curly`, `tranca` → `braid`, `volumoso` → `voluminous`.
- **Expressão**: `neutro` → `neutral`, `feliz` → `happy`, `triste` → `sad`, `raiva` → `angry`, `rindo` → `laughing`, `surpreso` → `surprised`, `babando` → `drooling`, `malicia` → `sly`, `tedio` → `bored`, `loucura` → `crazed`.
- **Olhos**: `neutro` → `neutral`, `simples` → `simple`, `amendoado` → `almond`, `pontinho` → `dot`, `anime` → `anime`, `redondo` → `round`, `felino` → `feline`, `feliz` → `happy`, `sereno` → `serene`, `cruz` → `cross`, `arregalado` → `wide`.
- **Sobrancelha**: `fina` → `thin`, `reta` → `straight`, `grossa` → `thick`, `arqueada` → `arched`, `curta` → `short`, `nenhuma` → `none`.
- **Boca**: `pequena` → `small`, `sorriso` → `smile`, `aberta` → `open`, `presas` → `tusks`, `caninos` → `fangs`, `linha` → `line`, `triste` → `sad`, `lingua` → `tongue`, `dentes` → `teeth`, `gato` → `cat`.
- **Parte de cima**: `tunica` → `tunic`, `camisa` → `shirt`, `regata` → `tankTop`, `armadura` → `armor`, `robe` → `robe`, `gibao` → `doublet`, `espartilho` → `corset`, `peles` → `furs`, `tabardo` → `tabard`, `nobre` → `noble`, `manto` → `mantle`, `gotico` → `gothic`.
- **Parte de baixo**: `calca` → `pants`, `bermuda` → `shorts`, `saiaCurta` → `shortSkirt`, `saiaLonga` → `longSkirt`, `tanga` → `loincloth`, `armadura` → `armor`, `babados` → `ruffledSkirt`.
- **Sapatos**: `botas` → `boots`, `botasAltas` → `tallBoots`, `sapatos` → `shoes`, `botasMetal` → `metalBoots`, `botasPelo` → `furBoots`, `descalco` → `barefoot`, `salto` → `heels`.
- **Luvas**: `nenhuma` → `none`, `couro` → `leather`, `metal` → `metal`, `bracadeiras` → `bracers`, `longas` → `long`.
- **Cabeça**: `nenhum` → `none`, `chapeuMago` → `wizardHat`, `chapeuCacador` → `hunterHat`, `capuz` → `hood`, `elmo` → `helmet`, `elmoViking` → `vikingHelmet`, `coroa` → `crown`, `bandana` → `bandana`.
- **Conjunto**: `aventureira` → `adventurer`, `campones` → `peasant`, `cavaleiro` → `knight`, `mago` → `mage`, `ladino` → `rogue`, `vestido` → `dress`, `barbaro` → `barbarian`, `clerigo` → `cleric`, `nobre` → `noble`, `cacador` → `hunter`, `gotica` → `gothic`.
- **Acessórios**: `orelhasElficas` → `elfEars`, `orelhasFelinas` → `catEars`, `chifres` → `horns`, `chifresCarneiro` → `ramHorns`, `asasFada` → `fairyWings`, `asasMorcego` → `batWings`, `raboFelino` → `catTail`, `raboRaposa` → `foxTail`, `raboDragao` → `dragonTail`, `barba` → `beard`, `capa` → `cape`, `aljava` → `quiver`, `chifresCurvos` → `curvedHorns`, `raboDemonio` → `demonTail`.
- **Cicatriz**: `nenhuma` → `none`, `olho` → `eye`, `bochecha` → `cheek`, `queixo` → `chin`.
- **Pintura facial**: `nenhuma` → `none`, `tribal` → `tribal`, `faixa` → `band`, `pontos` → `dots`, `riscas` → `stripes`.
- **Armas (rightWeapon, leftWeapon, rightArchetype, leftArchetype)**: `espada1M` → `sword1H`, `espada2M` → `sword2H`, `escudo` → `shield`, `lanca` → `spear`, `machado2M` → `axe2H`, `arco` → `bow`, `besta` → `crossbow`, `cajado` → `staff`, `adaga` → `dagger`, `varinha` → `wand`, `espadaFlamejante` → `flamingSword`.
- **Raça (NPCs: race)**: `humano` → `human`, `elfo` → `elf`, `fada` → `fairy`, `orc` → `orc`, `felino` → `feline`, `anao` → `dwarf`, `demonio` → `demon`.
- **Papel (NPCs: role)**: `guarda` → `guard`, `campones` → `peasant`, `mago` → `mage`, `mercador` → `merchant`, `nobre` → `noble`, `ladino` → `rogue`, `clerigo` → `cleric`, `cacador` → `hunter`, `barbaro` → `barbarian`.
- **Idade (NPCs: age)**: `jovem` → `young`, `adulto` → `adult`, `idoso` → `elder`.
- **Cicatriz** `true` (formato bem antigo) continua valendo `'eye'`.

## `Interact` virou dois clipes

O `Interact` antigo (abaixa até o chão) agora se chama `PickUp`, sem nenhuma mudança nos valores. `Interact` passou a ser um toque em pé,
na altura do peito, de 0,8 s (era 1,1 s). Quem usa `Interact` para pegar algo do chão deve trocar por `PickUp`; para portas, botões,
alavancas e mesas, não precisa mudar nada além de conferir o tempo.
