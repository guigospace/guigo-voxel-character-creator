// animacoes/acoes.js — animações gerais de ação, para todo personagem:
//   Jump (pular), Roll (rolar/esquivar), Hit (levar dano), Death (morrer),
//   Interact (interagir/pegar item) e Sit (sentar). Todas tocam uma vez (loop = false);
//   Death e Sit terminam numa pose que se mantém (use LoopOnce + clampWhenFinished).
//
// As animações ficam no lugar: o jogo move o personagem. O Quadril sobe, desce, gira e se desloca
// só um pouco em Z (tranco, queda).
//
// Como o chão é respeitado nas 3 alturas e com qualquer roupa, cabelo, capa, asas ou rabo:
// a cada chave o esqueleto real do personagem é posto na pose e as malhas são medidas. O Quadril é
// baixado/levantado (y) até o ponto mais baixo do corpo tocar o chão (y = 0). Capa, asas e rabo não
// seguram o corpo no ar: eles é que giram (em X) o mínimo necessário para não atravessar o chão.
// As chaves são calculadas uma vez, na criação do personagem (alguns milissegundos).
//
// Ligação: em src/index.js, `import './animacoes/acoes.js';` (depois de base.js), ou
// importe-o em qualquer lugar antes de criarPersonagem(). Não exporta nada.

import * as THREE from 'three';
import { S } from '../comum.js';
import { registrarClipes } from './base.js';

const NOMES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
const MOLES = ['Capa', 'AsaD', 'AsaE', 'Rabo'];   // partes soltas: giram para não atravessar o chão
const RAD = Math.PI / 180;
const PASSO = 24;   // quanto uma parte solta pode girar (graus) de uma chave para a outra, ao desviar do chão

/**
 * Medidor do esqueleto real: põe o personagem numa pose e mede onde ficam o chão e os pés.
 * Restaura o repouso ao terminar cada medição.
 */
function criarMedidor(raiz, m, baseY) {
  const ossos = {};
  for (const n of NOMES) { const o = raiz.getObjectByName(n); if (o) ossos[n] = o; }
  const grupos = { corpo: [] };
  for (const n of MOLES) grupos[n] = [];
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    let g = 'corpo';
    for (let p = o.parent; p && p !== raiz; p = p.parent) if (MOLES.includes(p.name)) { g = p.name; break; }
    grupos[g].push({ malha: o, pos: o.geometry.getAttribute('position').array });
  });
  const eu = new THREE.Euler();
  const salvo = NOMES.filter((n) => ossos[n]).map((n) => [ossos[n], ossos[n].quaternion.clone(), ossos[n].position.clone()]);
  const pe = new THREE.Vector3();

  function aplicar(p) {
    for (const n in ossos) {
      const r = p[n] || [0, 0, 0];
      eu.set(r[0] * RAD, r[1] * RAD, r[2] * RAD);
      ossos[n].quaternion.setFromEuler(eu);
    }
    ossos.Quadril.position.set(0, baseY, 0);
    raiz.updateMatrixWorld(true);
  }
  function restaurar() { for (const [o, q, p] of salvo) { o.quaternion.copy(q); o.position.copy(p); } raiz.updateMatrixWorld(true); }
  // y mínimo (e z mínimo/máximo) de um grupo de malhas, no espaço do personagem
  function caixa(lista) {
    let ymin = Infinity, zmin = Infinity, zmax = -Infinity;
    for (const { malha, pos } of lista) {
      const e = malha.matrixWorld.elements;
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        const wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (wy < ymin) ymin = wy;
        if (wz < zmin) zmin = wz;
        if (wz > zmax) zmax = wz;
      }
    }
    return { ymin, zmin, zmax };
  }
  const zPes = () => {
    let z = 0, n = 0;
    for (const nome of ['PernaD', 'PernaE']) if (ossos[nome]) { pe.set(0, (-m.perna + 1) * S, 0).applyMatrix4(ossos[nome].matrixWorld); z += pe.z; n++; }
    return n ? z / n : 0;
  };

  /**
   * Resolve uma chave: devolve { y, z, p } com o Quadril na altura em que o ponto mais baixo do corpo
   * toca o chão (mais `alto`, em metros), e as partes soltas giradas se precisarem.
   * zModo: 0 (sem deslocar), 'pes' (pés plantados: o quadril anda para onde os pés ficam no lugar) ou
   * 'centro' (o corpo fica centrado em z = 0).
   */
  function resolver(pose, { alto = 0, zModo = 0, dz = 0 } = {}, anterior = {}) {
    const p = {}; for (const k in pose) p[k] = pose[k].slice();
    aplicar(p);
    const c = caixa(grupos.corpo);
    let sobe = 0;
    const chao = c.ymin;
    for (const n of MOLES) {
      if (!ossos[n] || !grupos[n].length) continue;
      const base = p[n] || [0, 0, 0];
      // Escolhe o ângulo mais próximo do pedido que cabe, sem andar mais que PASSO° em relação à chave
      // anterior (movimento contínuo, sem varrer o chão entre duas chaves). Se nenhum cabe, usa o menos
      // ruim e o corpo sobe o que faltar.
      const folga = (x) => { p[n] = [x, base[1], base[2]]; aplicar(p); return caixa(grupos[n]).ymin - (chao - 0.35 * S); };
      const ref = anterior[n] ?? base[0];
      const cand = [Math.max(ref - PASSO, Math.min(ref + PASSO, base[0]))];
      for (let d = 4; d <= PASSO; d += 4) cand.push(ref + d, ref - d);
      cand.sort((u, v) => Math.abs(u - base[0]) - Math.abs(v - base[0]));
      let x = cand[0], f = -Infinity;
      for (const c of cand) { const g = folga(c); if (g > f) { f = g; x = c; } if (g >= 0) { x = c; f = g; break; } }
      if (f < 0) sobe = Math.max(sobe, -f);
      anterior[n] = x;
      p[n] = [x, base[1], base[2]];
    }
    aplicar(p);
    let z = dz;
    if (zModo === 'pes') z += -zPes();
    else if (zModo === 'centro') z += -(c.zmin + c.zmax) / 2;
    restaurar();
    return { y: -chao + alto + sobe, z, p };
  }
  return { resolver };
}

registrarClipes(({ raiz, m, baseY, clipe, asas, rabo, fada }) => {
  const medidor = criarMedidor(raiz, m, baseY);
  const ante = (a = 8) => ({ AntebracoD: [-a, 0, 0], AntebracoE: [-a, 0, 0] });
  // chave: pose (graus por osso), opções do Quadril: alto (m acima do chão), zModo, dz (m), t (s)
  // `rot` gira o Quadril [x, y, z]. As partes soltas (asas, rabo) recebem o movimento padrão.
  function chave(t, p, { alto = 0, zModo = 0, dz = 0, rot = null, fase = t, rapido = false, capa = 0, ra = 1 } = {}) {
    const pose = {
      BracoD: [0, 0, -3], BracoE: [0, 0, 3], ...ante(), Capa: [capa, 0, 0],
      ...asas(fase, rapido || fada), ...rabo(fase, ra),
      ...p,
    };
    if (rot) pose.Quadril = rot;
    return { t, pose, alto, zModo, dz };
  }
  // Interpola as especificações em passos de no máximo `dt` s (as chaves intermediárias também são
  // apoiadas no chão, então o corpo não afunda entre duas chaves) e resolve cada uma.
  const lerp = (a, b, f) => a + (b - a) * f;
  function montar(specs, dt = 0.025) {
    const lista = [];
    specs.forEach((b, i) => {
      if (i) {
        const a = specs[i - 1], n = Math.max(1, Math.ceil((b.t - a.t) / dt));
        for (let k = 1; k < n; k++) {
          const f = k / n, pose = {};
          for (const nome of new Set([...Object.keys(a.pose), ...Object.keys(b.pose)])) {
            const ra = a.pose[nome] || [0, 0, 0], rb = b.pose[nome] || [0, 0, 0];
            pose[nome] = [lerp(ra[0], rb[0], f), lerp(ra[1], rb[1], f), lerp(ra[2], rb[2], f)];
          }
          lista.push({ t: lerp(a.t, b.t, f), pose, alto: lerp(a.alto, b.alto, f), zModo: b.zModo || a.zModo, dz: lerp(a.dz, b.dz, f) });
        }
      }
      lista.push(b);
    });
    const anterior = {};
    return lista.map((c) => { const r = medidor.resolver(c.pose, c, anterior); return { t: c.t, y: r.y, z: r.z, p: r.p }; });
  }
  // asas e rabo encolhidos, para as poses que ficam (Death e Sit)
  const quieto = { AsaD: [0, -6, 0], AsaE: [0, 6, 0], Rabo: [4, 0, 0] };

  // ---------------- Jump: agacha, impulso, voo com as pernas dobradas, aterrissa e amortece ----------------
  const DUR_JUMP = 1.0, T0 = 0.26, T1 = 0.72, ALT = 0.32;
  const voo = (t) => { const u = (t - T0) / (T1 - T0); return ALT * 4 * u * (1 - u); };
  const jump = [
    chave(0, {}),
    chave(0.16, { Tronco: [32, 0, 0], Cabeca: [-22, 0, 0], PernaD: [-34, 0, -9], PernaE: [-34, 0, 9],
      BracoD: [30, 0, -12], BracoE: [30, 0, 12], ...ante(25) }, { zModo: 'pes', capa: -2 }),
    chave(T0, { Tronco: [8, 0, 0], Cabeca: [-8, 0, 0], PernaD: [-4, 0, -4], PernaE: [8, 0, 4],
      BracoD: [-135, 0, -24], BracoE: [-135, 0, 24], ...ante(18) }, { zModo: 'pes', capa: 6 }),
    chave(0.40, { Tronco: [8, 0, 0], PernaD: [-50, 0, -8], PernaE: [-38, 0, 8], Cabeca: [-6, 0, 0],
      BracoD: [-150, 0, -30], BracoE: [-150, 0, 30], ...ante(14) }, { alto: voo(0.40), capa: 42, rapido: true }),
    chave(0.52, { Tronco: [10, 0, 0], PernaD: [-62, 0, -8], PernaE: [-48, 0, 8], Cabeca: [-4, 0, 0],
      BracoD: [-80, 0, -48], BracoE: [-80, 0, 48], ...ante(30) }, { alto: voo(0.52), capa: 48, rapido: true }),
    chave(0.62, { Tronco: [10, 0, 0], PernaD: [-30, 0, -7], PernaE: [-18, 0, 7],
      BracoD: [-40, 0, -52], BracoE: [-40, 0, 52], ...ante(20) }, { alto: voo(0.62), capa: 55, rapido: true }),
    chave(T1, { Tronco: [18, 0, 0], PernaD: [-26, 0, -8], PernaE: [-32, 0, 8], Cabeca: [-10, 0, 0],
      BracoD: [-18, 0, -38], BracoE: [-18, 0, 38], ...ante(14) }, { zModo: 'pes', capa: 22 }),
    chave(0.84, { Tronco: [38, 0, 0], Cabeca: [-28, 0, 0], PernaD: [-42, 0, -11], PernaE: [-42, 0, 11],
      BracoD: [12, 0, -22], BracoE: [12, 0, 22], ...ante(24) }, { zModo: 'pes', capa: 4 }),
    chave(DUR_JUMP, {}, { fase: 1 }),
  ];

  // ---------------- Roll: cambalhota para a frente (Quadril gira 360° em X) e volta de pé ----------------
  const DUR_ROLL = 0.84;
  const enrolado = { Tronco: [58, 0, 0], Cabeca: [38, 0, 0], PernaD: [-78, 0, -4], PernaE: [-78, 0, 4],
    BracoD: [-62, 0, -10], BracoE: [-62, 0, 10], ...ante(70) };
  const roll = [
    chave(0, {}),
    chave(0.10, { Tronco: [40, 0, 0], Cabeca: [-18, 0, 0], PernaD: [-26, 0, -7], PernaE: [-26, 0, 7],
      BracoD: [-48, 0, -14], BracoE: [-48, 0, 14], ...ante(14) }, { zModo: 'pes', capa: 2 }),
  ];
  const PASSOS = 12, T_INI = 0.20, T_FIM = 0.62;
  for (let i = 0; i <= PASSOS; i++) {
    const f = i / PASSOS, t = T_INI + (T_FIM - T_INI) * f;
    roll.push(chave(t, enrolado, { rot: [360 * f, 0, 0], zModo: 'centro', capa: 10, fase: f, rapido: true }));
  }
  roll.push(chave(0.72, { Tronco: [30, 0, 0], Cabeca: [-12, 0, 0], PernaD: [-30, 0, -6], PernaE: [-30, 0, 6],
    BracoD: [-20, 0, -26], BracoE: [-20, 0, 26], ...ante(16) }, { rot: [360, 0, 0], zModo: 'pes', capa: 20 }));
  roll.push(chave(DUR_ROLL, {}, { rot: [360, 0, 0], fase: 1 }));

  // ---------------- Hit: tranco para trás e volta ----------------
  const DUR_HIT = 0.6;
  const hit = [
    chave(0, {}),
    chave(0.07, { Tronco: [-18, 0, 4], Cabeca: [-26, 0, -4], PernaD: [-10, 0, -3], PernaE: [14, 0, 3],
      BracoD: [-18, 0, -42], BracoE: [-18, 0, 42], ...ante(34) }, { rot: [-5, 0, 0], dz: -0.04, capa: -4 }),
    chave(0.16, { Tronco: [-12, 0, 2], Cabeca: [-14, 0, -2], PernaD: [-8, 0, -4], PernaE: [12, 0, 4],
      BracoD: [-10, 0, -36], BracoE: [-10, 0, 36], ...ante(26) }, { rot: [-3, 0, 0], dz: -0.06, capa: 10 }),
    chave(0.32, { Tronco: [8, 0, 0], Cabeca: [4, 0, 0], PernaD: [-6, 0, -3], PernaE: [6, 0, 3],
      BracoD: [-6, 0, -16], BracoE: [-6, 0, 16], ...ante(16) }, { rot: [2, 0, 0], dz: -0.03, capa: 24 }),
    chave(DUR_HIT, {}, { fase: 1 }),
  ];

  // ---------------- Interact: abaixa, estende o braço direito para a frente e para baixo e volta ----------------
  const DUR_INTERACT = 1.1;
  const alcance = (b, a) => ({ Tronco: [46, 0, 0], Cabeca: [-36, 0, 0], PernaD: [-32, 0, -9], PernaE: [-32, 0, 9],
    BracoD: [b, 0, -8], BracoE: [26, 0, 14], AntebracoD: [-a, 0, 0], AntebracoE: [-24, 0, 0] });
  const interact = [
    chave(0, {}),
    chave(0.28, alcance(-72, 10), { zModo: 'pes', capa: 2 }),
    chave(0.46, alcance(-88, 6), { zModo: 'pes', capa: 4 }),
    chave(0.58, alcance(-88, 8), { zModo: 'pes', capa: 4 }),
    chave(0.82, { Tronco: [14, 0, 0], Cabeca: [-6, 0, 0], PernaD: [-8, 0, -3], PernaE: [-8, 0, 3],
      BracoD: [-48, 0, -10], BracoE: [8, 0, 8], AntebracoD: [-78, 0, 0], AntebracoE: [-10, 0, 0] }, { zModo: 'pes', capa: 6 }),
    chave(DUR_INTERACT, {}, { fase: 1 }),
  ];

  // ---------------- Sit: senta no chão com as pernas para a frente; a pose final se mantém ----------------
  const DUR_SIT = 1.3;
  const sit = [
    chave(0, {}),
    chave(0.22, { Tronco: [14, 0, 0], PernaD: [-30, 0, -6], PernaE: [-30, 0, 6], Cabeca: [-8, 0, 0],
      BracoD: [-16, 0, -10], BracoE: [-16, 0, 10] }, { zModo: 'pes', capa: 0 }),
    chave(0.5, { Tronco: [28, 0, 0], PernaD: [-62, 0, -8], PernaE: [-62, 0, 8], Cabeca: [-18, 0, 0],
      BracoD: [-44, 0, -12], BracoE: [-44, 0, 12], ...ante(16) }, { zModo: 'pes', capa: 8 }),
    chave(0.82, { Tronco: [14, 0, 0], PernaD: [-84, 0, -7], PernaE: [-84, 0, 7], Cabeca: [-8, 0, 0],
      BracoD: [18, 0, -16], BracoE: [18, 0, 16], ...ante(10) }, { zModo: 'centro', capa: 16 }),
    chave(DUR_SIT, { Tronco: [4, 0, 0], PernaD: [-86, 0, -8], PernaE: [-86, 0, 8], Cabeca: [2, 0, 0],
      BracoD: [-28, 0, -13], BracoE: [-28, 0, 13], AntebracoD: [-38, 0, 0], AntebracoE: [-38, 0, 0], ...quieto }, { zModo: 'centro', capa: 20 }),
  ];

  // ---------------- Death: cai e fica no chão (de bruços); a última pose é a final ----------------
  const DUR_DEATH = 1.6;
  const death = [
    chave(0, {}),
    chave(0.07, { Tronco: [-16, 0, 4], Cabeca: [-26, 0, -4], PernaD: [-8, 0, -3], PernaE: [12, 0, 3],
      BracoD: [-14, 0, -42], BracoE: [-14, 0, 42], ...ante(30) }, { rot: [-4, 0, 0], dz: -0.03, capa: -3 }),
    chave(0.30, { Tronco: [8, 0, 0], Cabeca: [-6, 0, 0], PernaD: [34, 0, -5], PernaE: [24, 0, 5],
      BracoD: [10, 0, -14], BracoE: [10, 0, 14], ...ante(14) }, { zModo: 'pes', capa: 6 }),
    chave(0.52, { Tronco: [6, 0, 0], Cabeca: [-24, 0, 0], PernaD: [24, 0, -6], PernaE: [18, 0, 6],
      BracoD: [-34, 0, -30], BracoE: [-30, 0, 30], ...ante(20) }, { rot: [34, 0, 0], zModo: 'pes', capa: 14 }),
    chave(0.74, { Tronco: [2, 0, 0], Cabeca: [-30, 0, 0], PernaD: [10, 0, -6], PernaE: [6, 0, 6],
      BracoD: [-90, 0, -26], BracoE: [-74, 0, 26], ...ante(16) }, { rot: [72, 0, 0], zModo: 'centro', capa: 10 }),
    chave(0.92, { Tronco: [0, 0, 0], Cabeca: [-34, 10, 0], PernaD: [4, 0, -6], PernaE: [0, 0, 6],
      BracoD: [-130, 0, -24], BracoE: [-60, 0, 22], ...ante(24) }, { rot: [90, 0, 0], zModo: 'centro', capa: 0 }),
    chave(1.08, { Tronco: [0, 0, 0], Cabeca: [-14, 40, 0], PernaD: [0, 0, -7], PernaE: [-2, 0, 8],
      BracoD: [-150, 0, -22], BracoE: [-30, 0, 20], ...ante(20), ...quieto }, { rot: [90, 0, 0], zModo: 'centro', capa: 0 }),
    chave(DUR_DEATH, { Tronco: [0, 0, 0], Cabeca: [0, 72, 0], PernaD: [0, 0, -8], PernaE: [-3, 0, 9],
      BracoD: [-156, 0, -22], BracoE: [-24, 0, 20], AntebracoD: [-14, 0, 0], AntebracoE: [-12, 0, 0], ...quieto }, { rot: [90, 0, 0], zModo: 'centro', capa: 0 }),
  ];

  const mk = (nome, dur, chaves, dt) => clipe(nome, dur, montar(chaves, dt), false);
  return {
    Jump: mk('Jump', DUR_JUMP, jump),
    Roll: mk('Roll', DUR_ROLL, roll, 0.008),
    Hit: mk('Hit', DUR_HIT, hit),
    Death: mk('Death', DUR_DEATH, death),
    Interact: mk('Interact', DUR_INTERACT, interact),
    Sit: mk('Sit', DUR_SIT, sit),
  };
});
