# Ferramentas

## montar-criador.mjs / montar.mjs

`npm run montar` gera `app/criador.html` (abre direto do disco) colando no lugar de `__LIB__` do modelo `app/criador.src.html`
o motor (`node_modules/guigo-voxel-engine/src/colors.js`, `voxel.js` e `cache.js`), o rig (`node_modules/guigo-voxel-rig/src/`:
animações, arquétipos, encaixes, armas, cache e troca de peças; a multidão leva também o LOD) e os módulos de `src/`, sem as
linhas `import`/`export` (os dois pacotes vão em `--colado`, para os imports deles sumirem). O rig é colado antes dos módulos de
`src/`, e nenhum nome de topo pode se repetir entre os módulos colados (o `montar.mjs` avisa colisões).
`npm run montar -- --conferir` só compara (sai com código 1 se o HTML estiver desatualizado).

`montar.mjs` é o script genérico:

```powershell
node ferramentas/montar.mjs --modelo <modelo.src.html> --saida <arquivo.html> --colado guigo-voxel-engine --colado guigo-voxel-rig --lib <m1.js> --lib <m2.js> ...
```

- A ordem dos `--lib` é a ordem de colagem (dependências primeiro).
- `--colado <pacote>`: imports desse pacote também somem (os módulos dele foram colados).
- Avisa quando dois módulos declaram o mesmo nome de topo.
- O app usa direto, sem `import`, os nomes exportados (`DEFAULT_CONFIG`, `RACES`, `OPTIONS`, `createCharacter`…): eles são contrato com o modelo.

## montar-colisao.mjs

`npm run montar:colisao` gera `avaliar/colisao.html` (abre direto do disco) a partir de `avaliar/colisao.src.html`: os casos de arma fora
da margem gravados em `testes/colisao_armas_excecoes.json`, com filtros, controle de quadro e câmera. Refaça depois de
`node testes/colisao_armas.mjs --gravar-excecoes`. Aceita `-- --conferir`, como os outros dois.

## exportar_glb.mjs / validar_glb.py

`npm run testar:glb` exporta personagens (saia longa, capa, asas, rabo, escudo, espada de duas mãos, arco, óculos…) com as mesmas opções do
botão "Exportar GLB" e roda `validar_glb.py` no Blender 5.3 sem janela. `node ferramentas/exportar_glb.mjs --saida <pasta> --sem-blender` só
exporta. No GLB, malhas sem nome no three.js aparecem como `Mesh_<n>`, e a flecha do arco não vai (está escondida ao exportar e glTF não
guarda visibilidade).

## previa_pecas.mjs

`node ferramentas/previa_pecas.mjs` registra as peças de `exemplos/pecas_personalizadas.js` e grava em `previas/pecas/`
`personagem.png` (corpo inteiro de frente e de costas; cabeça aberta, meio fechada e fechada) e `olho_gema.png` (rosto plano:
parado / meio fechado / fechado × neutro, feliz, com raiva, triste e maliciosa). Render por software (sem WebGL nem Blender).

## previa_acessorios.mjs

`node ferramentas/previa_acessorios.mjs` grava em `previas/acessorios/` um arquivo por peça (`oculos_<id>.png`, `brincos_<id>.png`): humano,
elfo, anão e orc, de frente e de 3/4, sem chapéu (linha 1), com chapéu (linha 2) e, nos óculos, com elmo e capuz, que os escondem (linha 3);
`visao_geral.png` junta todos sem chapéu e `retrato.png` mostra o enquadramento de retrato com óculos e brincos. Render por software.
