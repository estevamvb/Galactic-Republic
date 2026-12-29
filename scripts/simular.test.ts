/** Mede o jogo base com bots. Rodar: npm run simular */
import { it } from 'vitest';
import type { Estilo } from '../src/game/bots';
import type { Resultado } from '../src/game/tipos';
import { gerador, simular } from '../tests/partida';

const PARTIDAS = Number(process.env.PARTIDAS ?? 400);

it.concurrent.each(
  (['neutro', 'opositor'] as Estilo[]).flatMap((e) => [2, 4, 6].flatMap((n) => [false, true].map((h) => [e, n, h] as const))),
)('%s, %i jogadores, habilidades: %s', (estilo, n, habilidades) => {
  let turnos = 0, aprovados = 0, completas = 0, simultaneas = 0, desempate = 0;
  const vitorias = Array(n).fill(0);
  for (let s = 0; s < PARTIDAS; s++) {
    const p = simular(n, `${estilo}${n}-${s}`, estilo, gerador(s * 7919 + n), { habilidades });
    const r = p.ctx().gameover as Resultado;
    const G = p.bruto();
    turnos += G.historico.length;
    aprovados += G.aprovados.length;
    if (r.motivo === 'objetivos') completas++;
    if (r.vitoriaSimultanea) simultaneas++;
    const [a, b] = r.classificacao;
    if (a!.cumpridos === b!.cumpridos && a!.especificosCumpridos === b!.especificosCumpridos) desempate++;
    vitorias[Number(r.vencedor)]++;
  }
  const pct = (x: number) => `${Math.round((100 * x) / PARTIDAS)}%`;
  console.log(
    `${estilo} ${n}j ${habilidades ? 'COM' : 'sem'} habilidades | turnos ${(turnos / PARTIDAS).toFixed(1)} | aprovação ${Math.round((100 * aprovados) / turnos)}% | ` +
      `3 objetivos ${pct(completas)} | simultânea ${pct(simultaneas)} | decidida pela posição ${pct(desempate)} | ` +
      `vitórias por assento ${vitorias.map(pct).join(' ')}`,
  );
});
