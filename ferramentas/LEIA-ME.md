# Ferramentas

## montar.mjs

Gera o `criador.html` (que abre direto do disco) colando os módulos JS no lugar de `__LIB__` do modelo, sem as linhas `import`/`export` entre eles.

```powershell
node ferramentas/montar.mjs --modelo app/criador.src.html --saida app/criador.html --lib legado/voxel.js --lib legado/personagem.js
```

- A ordem dos `--lib` é a ordem de colagem (o motor primeiro).
- `--conferir` compara a saída com o arquivo de destino sem escrever (sai com código 1 se diferir; ignora CRLF/LF).
- Avisa quando dois módulos colados declaram o mesmo nome de topo.
- O app usa direto, sem `import`, os nomes exportados (`PADRAO`, `RACAS`, `OPCOES`, `criarPersonagem`…): eles são contrato com o modelo.
