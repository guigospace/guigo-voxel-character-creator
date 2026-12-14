# testes — linha de base da geometria e das animações

Suíte em Node (v22) que grava a geometria (voxel a voxel, via hashes) e as animações do código **original**
(`criador/voxel.js`, `criador/personagem.js`, `cenario/objetos.js`) para provar que uma refatoração não muda nada.
Não altera nenhum arquivo do projeto.

## Preparação (uma vez)

```powershell
npm install --no-save --no-package-lock three@0.170.0
```

Os módulos usam `import` mas não há `"type":"module"`; cada script reexecuta a si mesmo com
`node --experimental-default-type=module` (feito em `comum.mjs`), então basta chamar `node arquivo.mjs`.
O `three` é resolvido a partir da raiz (`node_modules`).

## Comandos

| Comando | O que faz |
|---|---|
| `node testes/instantaneo.mjs --gravar` | grava `instantaneos/{motor,cenario,personagem,animacao}.json` |
| `node testes/instantaneo.mjs --conferir` | compara o código atual com os instantâneos (sai com 1 se diferir) |
| `node testes/gerar_todos.mjs` | gera todas as combinações; falha em erro, NaN/Infinity ou malha vazia |
| `node testes/colisao.mjs --informativo` | mede distâncias mínimas entre partes do corpo nas animações |

Opções comuns a todos:

- `--lib <pasta>` (padrão `criador`): pasta com `voxel.js` e `personagem.js`.
- `--cenario <pasta>` (padrão `cenario`): pasta com `objetos.js`.
- Layout fora do padrão: `--voxel`, `--personagem`, `--objetos` apontam direto para os arquivos.
- `instantaneo.mjs`: `--so motor,cenario,personagem,animacao`, `--verboso` (lista mais diferenças).
- O `three` dos testes e o dos módulos precisam ser o mesmo pacote (hoist na raiz do monorepo).

Exemplo para a nova estrutura: `node testes/instantaneo.mjs --conferir --lib pacotes/criador/src --cenario pacotes/cenario/src`.

## O que é comparado

Para cada caso, cada malha (identificada pelo caminho do nó, ex.: `Quadril/Tronco/Cabeca/Rosto`;
malhas sem nome viram `malha0`, `malha1`… por ordem entre irmãs) tem o sha1 de `position`, `normal`,
`color`, `index` (e dos grupos de material), além do hash das transformações dos nós. Nas animações, o hash
de cada track (nome, tempos, valores). Comparação **exata, bit a bit**: a ordem dos vértices conta, e mudar o
nome/ordem de malhas aparece como diferença. Hashes foram gerados em x64/Windows com Node 22.11; outra
CPU/versão do V8 pode, em tese, alterar o último bit de `Math.sin`.

Casos: motor (caixa, elipsoide, cilindro, linha, `reduzir`, `assarRuido`, origens, quantização, utilitários,
`InstanciasLOD`), cenário (7 objetos × sementes + `niveis()`), personagem (raças, conjuntos × altura × largura,
cabelo × cabeça, expressão × olhos/boca/sobrancelha, acessórios, bustos, peças de roupa, configs antigas,
`aleatorioConfig(1..40)`, `mudarExpressao`, `assar: 0.04`) e animações (altura × largura × conjunto de ossos
× Idle/Walk/Run/Attack). Rodam em cerca de 10 s.

## Colisão (`colisao.mjs`)

Amostra cada clipe a 60 quadros/s com `AnimationMixer`, amostra a superfície das malhas (a cada meio voxel) e
mede a menor distância no mundo entre grupos. `--limite <voxels>` (padrão 1) define a falha; `--informativo`
só imprime; `--json arq` grava o resultado; `--base colisao_base.json` falha só se piorar em relação à base.
`--raca humano,elfo|todas`, `--altura/--largura`, `--config arq.json`, `--clipe Walk,Run`, `--alcance <m>`.
`colisao_base.json` guarda os valores atuais (referência; contatos estruturais braço/perna×tronco são ~0).

Extensível: `import { registrarGrupo, registrarPar } from './colisao.mjs'`, por exemplo
`registrarGrupo('lamina', (malha, caminho, segmentos) => malha.userData.parte === 'lamina'); registrarPar('lamina', 'cabeca');`
