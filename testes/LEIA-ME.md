# Testes

Gravados a partir do código original (antes da divisão em módulos) para provar que nenhuma refatoração muda um voxel ou uma animação.

| Comando | O que faz |
|---|---|
| `npm run testar` | confere os 800 instantâneos (737 de personagem, 63 de animação) e gera todas as combinações sem erro/NaN |
| `npm run gravar` | regrava os instantâneos: **só** quando a mudança visual for intencional (e aprovada) |
| `npm run colisao` | mede a menor distância entre partes do corpo em cada quadro (60 quadros/s) e falha se piorar em relação a `colisao_base.json` |
| `npm run testar:animacoes` | API de animações customizadas: prioridade, `when`, `unregisterClips`, `addClip`/`removeClip`, `validateAnimation` (chão e partes) e `loadClipsFromGLB` (GLB exportado pelo próprio pacote) |
| `npm run testar:acoes` | confere Jump, Roll, Hit, Death, Interact e Sit (7 raças × 3 alturas: sem NaN, sem atravessar o chão, Death/Sit apoiados no chão) e mede a colisão deles contra o pior caso da base |
| `npm run testar:compat` | abre as 893 configs no formato antigo (chaves e valores em português) de `configs_antigas.json`, gravadas com o código anterior à tradução, e confere a mesma geometria, os mesmos clipes e os mesmos avisos; confere também que elas normalizam igual às configs novas equivalentes |
| `npm run testar:npc` / `npm run testar:rosto` | NPCs aleatórios (7000) e rosto/vida no rosto |
| `npm run testar:multidao` | cache por parte (geometria idêntica à sem cache, mesma `BufferGeometry` para partes iguais, `dispose()` libera certo), clipes compartilhados iguais aos individuais, LOD sem nível vazio para nenhuma raça/altura/largura/papel/arma, acompanhando os ossos, com histerese |
| `npm run colisao:armas` | arma básica desenhada de cada arquétipo contra cabeça, tronco e pernas nos clipes de arma (critério ≥ 1 voxel) e altura mínima da arma acima do chão (critério ≥ 0), por raça; distância mão esquerda × pega nas armas de duas mãos; envelope máximo só como aviso (demora) |
| `npm run testar:ts` | compila `consumo-ts/` para garantir que um projeto em TypeScript enxerga os tipos |

## Opções

- Padrão: o motor instalado (`node_modules/guigo-voxel-engine/src/index.js`) e o personagem em `src/index.js`.
- `--voxel <arquivo>` e `--personagem <arquivo>` apontam para outros arquivos; `--lib <pasta>` usa `<pasta>/voxel.js` e `<pasta>/personagem.js`.
- `instantaneo.mjs`: `--so personagem,animacao` (padrão), `--verboso`. As categorias `motor` e `cenario` existem, mas o motor tem testes próprios no repositório dele (`cenario` exige `--objetos <arquivo>`).
- `colisao.mjs`: `--limite <voxels>`, `--informativo` (só imprime), `--base <json>` (falha só se piorar), `--clipe Walk,Run`. Novos grupos e pares: `registrarGrupo(nome, predicado)` e `registrarPar(a, b)`, exportados pelo módulo (o núcleo da medição mora em `src/validation.js`, o mesmo de `validateAnimation`).

## Observações

- Os ids dos casos, as chaves de `colisao_base.json` e os rótulos dos relatórios usam os valores antigos da configuração
  (`personagem:cabelo:rabo:…`, `raca:humano`), para não mudarem com a tradução; `ant(campo, valor)` e `novo(campo, valor)`, em
  `comum.mjs`, convertem entre os dois. Os argumentos `--raca`, `--altura` e `--largura` aceitam os dois formatos.

- A comparação é bit a bit: mudar a ordem dos vértices, das malhas ou dos ossos aparece como diferença.
- O `three` dos testes e o do código precisam ser o mesmo pacote (uma única cópia em `node_modules`).
# Testes

Gravados a partir do código original (antes da divisão em módulos) para provar que nenhuma refatoração muda um voxel ou uma animação.

| Comando | O que faz |
|---|---|
| `npm run testar` | confere os 800 instantâneos (737 de personagem, 63 de animação) e gera todas as combinações sem erro/NaN |
| `npm run gravar` | regrava os instantâneos: **só** quando a mudança visual for intencional (e aprovada) |
| `npm run colisao` | mede a menor distância entre partes do corpo em cada quadro (60 quadros/s) e falha se piorar em relação a `colisao_base.json` |
| `npm run testar:acoes` | confere Jump, Roll, Hit, Death, Interact e Sit (7 raças × 3 alturas: sem NaN, sem atravessar o chão, Death/Sit apoiados no chão) e mede a colisão deles contra o pior caso da base |
| `npm run testar:compat` | abre as 893 configs no formato antigo (chaves e valores em português) de `configs_antigas.json`, gravadas com o código anterior à tradução, e confere a mesma geometria, os mesmos clipes e os mesmos avisos; confere também que elas normalizam igual às configs novas equivalentes |
| `npm run testar:pecas` | registro de peças: validação (campos, espaço do encaixe, área do rosto), registrar, sobrescrever, remover, JSON com peça ausente, `OPTIONS` igual à lista antiga, rosto vivo com olho novo e sorteios (só peças com `random`) |
| `npm run testar:npc` / `npm run testar:rosto` | NPCs aleatórios (7000) e rosto/vida no rosto |
| `npm run colisao:armas` | envelope de cada arquétipo contra cabeça, tronco e pernas em todos os clipes (relatório; demora) |
| `npm run testar:ts` | compila `consumo-ts/` para garantir que um projeto em TypeScript enxerga os tipos |

## Opções

- Padrão: o motor instalado (`node_modules/guigo-voxel-engine/src/index.js`) e o personagem em `src/index.js`.
- `--voxel <arquivo>` e `--personagem <arquivo>` apontam para outros arquivos; `--lib <pasta>` usa `<pasta>/voxel.js` e `<pasta>/personagem.js`.
- `instantaneo.mjs`: `--so personagem,animacao` (padrão), `--verboso`. As categorias `motor` e `cenario` existem, mas o motor tem testes próprios no repositório dele (`cenario` exige `--objetos <arquivo>`).
- `colisao.mjs`: `--limite <voxels>`, `--informativo` (só imprime), `--base <json>` (falha só se piorar), `--clipe Walk,Run`. Novos grupos e pares: `registrarGrupo(nome, predicado)` e `registrarPar(a, b)`, exportados pelo módulo.

## Observações

- Os ids dos casos, as chaves de `colisao_base.json` e os rótulos dos relatórios usam os valores antigos da configuração
  (`personagem:cabelo:rabo:…`, `raca:humano`), para não mudarem com a tradução; `ant(campo, valor)` e `novo(campo, valor)`, em
  `comum.mjs`, convertem entre os dois. Os argumentos `--raca`, `--altura` e `--largura` aceitam os dois formatos.

- A comparação é bit a bit: mudar a ordem dos vértices, das malhas ou dos ossos aparece como diferença.
- O `three` dos testes e o do código precisam ser o mesmo pacote (uma única cópia em `node_modules`).
