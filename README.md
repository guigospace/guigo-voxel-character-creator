# guigo-voxel-character-creator

Criador de personagens voxel para Three.js (usa guigo-voxel-engine): corpo, rosto, roupas, armas e animações.

Em construção. Planejamento em andamento.

## Estado atual

- `legado/`: cópia intacta do código original (voxel.js, personagem.js, criador.html). É a referência dos testes e será removida ao fim da refatoração.
- `testes/`: instantâneos de geometria e animação (`npm run testar`) e medição de colisão (`npm run colisao`). Ver `testes/LEIA-ME.md`.
- `app/` e `ferramentas/montar.mjs`: geram o `criador.html`, que abre direto do disco.
