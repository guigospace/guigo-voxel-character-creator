// paralelo.mjs — divide as tarefas de um teste entre núcleos (worker_threads). O próprio teste é o trabalhador:
//
//   if (!isMainThread) atender(medir);                                          // medir(tarefa) → resultado (ou promessa)
//   else { const res = await dividir(import.meta.url, tarefas); … }             // resultados na ordem das tarefas
//
// Cada trabalhador carrega o teste (e os caches dele) uma vez e recebe uma tarefa por vez. Um erro no trabalhador, ou a
// saída dele antes do fim, rejeita a promessa: o comando falha.
import os from 'node:os';
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

/** Processos padrão: metade dos núcleos, até 8 (--processos muda). */
export const processosPadrao = (pedido) => Math.max(1, Math.floor(Number(pedido)) || Math.min(8, os.availableParallelism() >> 1));

/** @template R @param {string} url import.meta.url do teste @param {any[]} tarefas @returns {Promise<R[]>} */
export async function dividir(url, tarefas, { processos } = {}) {
  const out = new Array(tarefas.length);
  let prox = 0;
  await Promise.all(Array.from({ length: Math.min(tarefas.length, processosPadrao(processos)) }, () => new Promise((ok, erro) => {
    const w = new Worker(fileURLToPath(url));
    let i = -1;
    const mandar = () => { if (prox < tarefas.length) w.postMessage(tarefas[i = prox++]); else { i = -1; ok(); w.terminate(); } };
    w.on('message', (r) => { out[i] = r; mandar(); });
    w.on('error', erro);
    w.on('exit', (c) => { if (i >= 0) erro(new Error(`trabalhador saiu (código ${c}) na tarefa ${i}`)); });
    mandar();
  })));
  return out;
}
export function atender(fn) {
  if (isMainThread) throw new Error('atender: só num trabalhador');
  parentPort.on('message', async (t) => parentPort.postMessage(await fn(t)));
}
/** Corta uma lista em lotes de até `n`. */
export const lotes = (lista, n) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));

/**
 * Roda comandos (`{ nome, args, peso }`: argumentos do node e quantos processos usa) sem passar de `processos` ao mesmo
 * tempo: começa o primeiro da fila que couber. Mostra uma linha por parte e, no fim, a saída inteira das que falharam.
 * @returns {Promise<string[]>} nomes das que falharam
 */
export async function rodar(partes, processos) {
  const fila = partes.slice(), falharam = [], t0 = performance.now();
  const s = (t) => ((performance.now() - t) / 1000).toFixed(1) + ' s';
  let livres = processos, abertos = 0;
  await new Promise((fim) => {
    const encher = () => {
      for (let i; (i = fila.findIndex((p) => p.peso <= livres || !abertos)) >= 0;) {
        const p = fila.splice(i, 1)[0], t = performance.now(), saida = [];
        livres -= p.peso; abertos++;
        const f = spawn(process.execPath, p.args, { stdio: ['ignore', 'pipe', 'pipe'] });
        let acabou = false;
        const acabar = (c) => {
          if (acabou) return;
          acabou = true; livres += p.peso; abertos--;
          if (c !== 0) falharam.push({ nome: p.nome, saida: Buffer.concat(saida).toString() });
          console.log(`${c === 0 ? 'ok    ' : 'FALHOU'} ${p.nome.padEnd(20)} ${s(t).padStart(8)}`);
          encher();
        };
        f.stdout.on('data', (b) => saida.push(b)); f.stderr.on('data', (b) => saida.push(b));
        f.on('error', (e) => { saida.push(Buffer.from(String(e))); acabar(-1); }); f.on('close', acabar);
      }
      if (!abertos) fim();
    };
    encher();
  });
  for (const f of falharam) console.error(`\n===== ${f.nome} =====\n${f.saida.trimEnd()}`);
  if (falharam.length) console.error(`\nFALHOU: ${falharam.map((f) => f.nome).join(', ')} (${falharam.length} de ${partes.length} partes; ${s(t0)})`);
  else console.log(`\nOK: ${partes.length} partes; ${s(t0)}`);
  return falharam.map((f) => f.nome);
}
