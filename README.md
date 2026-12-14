# guigo-voxel-character-creator

Criador de personagens voxel para Three.js (usa guigo-voxel-engine): corpo, rosto, roupas, armas e animações.

Em construção. Planejamento em andamento.

## Uso

```js
import * as THREE from 'three';
import { criarPersonagem, RACAS, PADRAO } from 'guigo-voxel-character-creator';

const p = criarPersonagem({ ...PADRAO, ...RACAS.elfo.config, cabelo: 'longo' });
cena.add(p.grupo);
const mixer = new THREE.AnimationMixer(p.grupo);
mixer.clipAction(p.clipes.Walk).play();   // Idle, Walk, Run, Attack
p.mudarExpressao('feliz');
```

`three` (^0.170.0) e `guigo-voxel-engine` são **peerDependencies**: o projeto que usa instala os dois, e assim existe uma só cópia de cada.

## Estrutura

- `src/`: `opcoes.js` (opções, paletas, raças, `normalizar`), `rosto.js`, `busto.js`, `cabeca.js` (cabelos, acessórios, chapéus), `roupas.js`, `partes.js` (construtores de cada parte), `personagem.js` (montagem) e `animacoes/base.js` (`clipe()`, `registrarClipes` e os clipes básicos).
- `tipos/`: `.d.ts` gerados por `npm run tipos` (versionados).
- `app/`: `criador.src.html`; `npm run montar` gera o `criador.html`, que abre direto do disco.
- `testes/`: `npm run testar` (648 instantâneos de geometria e animação + geração de todas as combinações), `npm run colisao` (distâncias entre partes em todas as animações) e `npm run testar:ts` (projeto mínimo em TypeScript).

A versão original de um arquivo só está no primeiro commit de `legado/` no histórico (para comparar: `git show d4250dd:legado/personagem.js`).
