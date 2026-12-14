# Testes

Gravados a partir do código original (antes da divisão em módulos) para provar que nenhuma refatoração muda um voxel ou uma animação.

| Comando | O que faz |
|---|---|
| `npm run testar` | confere os 648 instantâneos (585 de personagem, 63 de animação) e gera todas as combinações sem erro/NaN |
| `npm run gravar` | regrava os instantâneos: **só** quando a mudança visual for intencional (e aprovada) |
| `npm run colisao` | mede a menor distância entre partes do corpo em cada quadro (60 quadros/s) e falha se piorar em relação a `colisao_base.json` |
| `npm run testar:acoes` | confere Jump, Roll, Hit, Death, Interact e Sit (7 raças × 3 alturas: sem NaN, sem atravessar o chão, Death/Sit apoiados no chão) e mede a colisão deles contra o pior caso da base |
| `npm run testar:ts` | compila `consumo-ts/` para garantir que um projeto em TypeScript enxerga os tipos |

## Opções

- Padrão: o motor instalado (`node_modules/guigo-voxel-engine/src/index.js`) e o personagem em `src/index.js`.
- `--voxel <arquivo>` e `--personagem <arquivo>` apontam para outros arquivos; `--lib <pasta>` usa `<pasta>/voxel.js` e `<pasta>/personagem.js`.
- `instantaneo.mjs`: `--so personagem,animacao` (padrão), `--verboso`. As categorias `motor` e `cenario` existem, mas o motor tem testes próprios no repositório dele (`cenario` exige `--objetos <arquivo>`).
- `colisao.mjs`: `--limite <voxels>`, `--informativo` (só imprime), `--base <json>` (falha só se piorar), `--clipe Walk,Run`. Novos grupos e pares: `registrarGrupo(nome, predicado)` e `registrarPar(a, b)`, exportados pelo módulo.

## Observações

- A comparação é bit a bit: mudar a ordem dos vértices, das malhas ou dos ossos aparece como diferença.
- O `three` dos testes e o do código precisam ser o mesmo pacote (uma única cópia em `node_modules`).
