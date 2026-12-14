# ferramentas/montar.mjs

Gera os HTML que abrem direto do disco (`file://`) colando os módulos JS dentro de um único
`<script type="module">`. Node 22, sem dependências. Os modelos (`*.src.html`) têm uma linha
`__LIB__` no lugar do código colado; as linhas `import`/`export` entre os módulos são removidas
(o `import * as THREE` e os addons do importmap ficam).

Criador (na raiz do repositório):

```powershell
node ferramentas/montar.mjs --modelo criador.src.html --saida criador/criador.html --lib criador/voxel.js --lib criador/personagem.js
```

Cenário:

```powershell
node ferramentas/montar.mjs --modelo demo_cenario.src.html --saida cenario/demo_cenario.html --lib cenario/voxel.js --lib cenario/objetos.js
```

- A ordem dos `--lib` é a ordem de colagem (dependências primeiro).
- `--conferir` não escreve nada: compara com o `--saida` existente (ignora CRLF/LF) e sai com 1 mostrando a primeira diferença.
- Avisa se dois módulos declaram o mesmo nome de topo (todos ficam no mesmo escopo).
- Caminhos são sempre argumentos; ao mover para o monorepo basta trocar os caminhos.

Observação: os dois HTML foram regerados por este script (o demo agora usa o `voxel.js` atual, com `assarRuido`). Os imports dos addons do three ficam no modelo, antes de `__LIB__`.
