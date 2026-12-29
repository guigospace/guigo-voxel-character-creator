# Testes

Gravados a partir do código original (antes da divisão em módulos) para provar que nenhuma refatoração muda um voxel ou uma animação.

| Comando | O que faz |
|---|---|
| `npm run testar` | confere os 935 instantâneos (872 de personagem, 63 de animação) e gera todas as combinações sem erro/NaN |
| `npm run gravar` | regrava os instantâneos: **só** quando a mudança visual for intencional (e aprovada) |
| `npm run colisao` | mede a menor distância entre partes do corpo em cada quadro (60 quadros/s), nos 10 clipes das 7 raças, e falha se piorar em relação a `colisao_base.json` |
| `npm run testar:animacoes` | API de animações customizadas: prioridade, `when`, `unregisterClips`, `addClip`/`removeClip`, `validateAnimation` (chão e partes) e `loadClipsFromGLB` (GLB exportado pelo próprio pacote; com saia, as pernas do GLB ficam limitadas a ela) |
| `npm run testar:acoes` | confere Jump, Roll, DodgeLeft, DodgeRight, Hit, Death, PickUp, Sit e SitChair (7 raças × 3 alturas: sem NaN, sem atravessar o chão, Death/Sit apoiados no chão), as 9 saias em todos os clipes (a perna não sai da saia, a saia não atravessa o chão) e mede a colisão deles contra o pior caso da base |
| `npm run testar:gestos` | gestos em pé e trabalho (45 corpos: 3 alturas × 3 larguras, sem arma, espada, escudo, espada e escudo, duas mãos, arco, saia longa): colisão, quadril até 1 voxel, pés no lugar, início e fim no Idle, laços sem emenda; 3 processos, ~1 min (`--processos`, `--clipe`, `--quadros`) |
| `npm run testar:luta` | Crouch, CrouchWalk, Climb, Swim, JumpAir, Attack2, Attack3, Guard e o Run com escudo em 9 corpos × 21 configurações de mão e saia: duração, chão, emenda do laço, começo e fim no Idle, `impact`, volta completa do Attack3 e sequência dos golpes (~1 min) |
| `npm run testar:compat` | abre as 893 configs no formato antigo (chaves e valores em português) de `configs_antigas.json`, gravadas com o código anterior à tradução, e confere a mesma geometria, os mesmos clipes e os mesmos avisos; confere também que elas normalizam igual às configs novas equivalentes |
| `npm run testar:pecas` | registro de peças: validação (campos, espaço do encaixe, área do rosto), registrar, sobrescrever, remover, JSON com peça ausente, `OPTIONS` igual à lista antiga, rosto vivo com olho novo e sorteios (só peças com `random`) |
| `npm run testar:detalhe` | roupas e cabelos em níveis de detalhe: em 27 corpos e todos os clipes, nenhuma parte fica mais perto de outra que na versão básica (com a capa contra o cabelo); mais 52 corpos vestindo as peças extras, modernas e íntimas e as 20 cabeças de animais com máscara ou headset; `--extra 9,11` mede só esses; `--clipe Walk,Run` mede só alguns |
| `npm run testar:caudas` | todas as caudas em 3 corpos e todos os clipes: folga de 1,5 voxel até a cabeça e o pescoço (menos na cambalhota) e nenhuma afunda no chão mais que a antiga de dragão; ~10 s |
| `npm run testar:troca` | troca de peças num personagem já criado (`setPart` / `updateConfig`): campo a campo, as partes cujos voxels mudam estão entre as que a troca refaz (tabela de dependências); ~400 trocas (configs × grupos) com geometria, ossos e clipes idênticos a `createCharacter` da config final, sem cache, com cache (vizinhos intactos, cache vazio no fim), com LOD e com vida no rosto; geometria que sai é liberada; personagem na cena e no meio de uma animação (`rotation.y` além de 90° não muda, pose e objetos do jogo voltam; `AnimationMixer` segue no mesmo tempo); `addClip`/`removeClip` sobrevivem; mede o tempo de cada troca contra recriar (`--rapido`: amostra menor) |
| `npm run testar:clipes` | clipes criados só no primeiro uso (contagem, não tempo): iguais em qualquer ordem e pose, divididos entre corpos, troca de arma, `addClip` com função, `createClipPreloader` |
| `npm run testar:npc` / `npm run testar:rosto` | NPCs aleatórios (7000) e rosto/vida no rosto |
| `npm run testar:multidao` | cache por parte (geometria idêntica à sem cache, mesma `BufferGeometry` para partes iguais, `dispose()` libera certo), clipes compartilhados iguais aos individuais, LOD sem nível vazio para nenhuma raça/altura/largura/papel/arma, acompanhando os ossos, com histerese, rosto e expressão em todos os níveis, cabelo reduzido sem cobrir o rosto |
| `npm run colisao:armas` | arma desenhada de cada arquétipo (básicas e de fogo) contra a cabeça, o tronco e o chão, em todos os clipes de 31 corpos (regra abaixo); passa só quando tudo está na margem |
| `npm run testar:glb` | exporta 6 personagens em GLB (como o botão do criador) e os abre no Blender 5.3 sem janela: ossos, malhas, cores por vértice, nome e duração dos clipes e a posição de cada osso num instante de cada clipe (caminho do Blender: variável `BLENDER`) |
| `npm run testar:ts` | compila `consumo-ts/` para garantir que um projeto em TypeScript enxerga os tipos |

## Regra de colisão das armas

A arma desenhada pode entrar **até 1 voxel** no rosto/cabeça, no tronco ou no chão, em **quadros isolados**. Chapéu, chifre, barba,
cabelo e roupa são livres; pernas, braços, capa, asas e rabo não contam. A regra está em `regra_armas.mjs`:

- **Profundidade**: distância de um ponto da superfície da arma (amostrada a cada 1/4 de voxel) que está dentro da parte até a superfície
  mais próxima dela. A cabeça é o prisma do rosto; o tronco é o do corpo sem os relevos da roupa (caixa, pescoço, ombros e busto).
  No chão, é quanto o ponto mais baixo fica abaixo de y = 0.
- **Contato**: mais de 0,05 voxel (1,25 mm); menos que isso é encostar.
- **Quadro isolado**: a 60 quadros/s, um trecho de contato de no máximo **6 quadros seguidos (0,1 s)** que não inclua a pose em que um
  clipe sem laço para. Num clipe com laço, o trecho é contado através da emenda.
- **Fora da margem**: um quadro com mais de 1 voxel, ou um trecho de contato que não é isolado (mesmo raso).

O comando lista cada caso fora da margem (arma, corpo, clipe, parte, quadro, profundidade e motivo) e sai com erro. Os que já se conhecem
estão em `colisao_armas_excecoes.json` e aparecem como `conhecido`; isso **não** faz o comando passar. Opções: `--so-novas` falha só com
casos novos ou piores (serve para ver se uma mudança estragou algo), `--gravar-excecoes` regrava o arquivo, `--arma`, `--corpos` e
`--clipe` medem uma parte, `--processos <n>` muda o número de processos (padrão: metade dos núcleos, até 8).
`avaliar/colisao.html` (abre do disco; `npm run montar:colisao` refaz) mostra cada caso em 3D, quadro a quadro.

## Opções

- Padrão: o motor instalado (`node_modules/guigo-voxel-engine/src/index.js`) e o personagem em `src/index.js`.
- `--voxel <arquivo>` e `--personagem <arquivo>` apontam para outros arquivos; `--lib <pasta>` usa `<pasta>/voxel.js` e `<pasta>/personagem.js`.
- `instantaneo.mjs`: `--so personagem,animacao` (padrão), `--verboso`. As categorias `motor` e `cenario` existem, mas o motor tem testes próprios no repositório dele (`cenario` exige `--objetos <arquivo>`).
- `colisao.mjs`: `--limite <voxels>`, `--informativo` (só imprime), `--base <json>` (falha só se piorar), `--clipe Walk,Run`. Novos grupos e pares: `registrarGrupo(nome, predicado)` e `registrarPar(a, b)`, exportados pelo módulo (as regras do humanoide moram em `src/validation.js`, o mesmo de `validateAnimation`; o núcleo da medição é o do guigo-voxel-rig).

## Observações

- Os ids dos casos, as chaves de `colisao_base.json` e os rótulos dos relatórios usam os valores antigos da configuração
  (`personagem:cabelo:rabo:…`, `raca:humano`), para não mudarem com a tradução; `ant(campo, valor)` e `novo(campo, valor)`, em
  `comum.mjs`, convertem entre os dois. Os argumentos `--raca`, `--altura` e `--largura` aceitam os dois formatos.

- A comparação é bit a bit: mudar a ordem dos vértices, das malhas ou dos ossos aparece como diferença.
- O `three` dos testes e o do código precisam ser o mesmo pacote (uma única cópia em `node_modules`).
