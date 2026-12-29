/** Compara as raças em partidas de 4 jogadores. O esperado é 25% de vitórias. */
import { it } from 'vitest';
import { nomeRaca, RACAS } from '../src/game/cartas';
import type { Resultado } from '../src/game/tipos';
import { gerador, simular } from '../tests/partida';

const PARTIDAS = Number(process.env.PARTIDAS_RACAS ?? 1200);

it.each(['neutro', 'opositor'] as const)('%s', (estilo) => {
  const placar = Object.fromEntries(RACAS.map((r) => [r.id, { jogos: 0, vitorias: 0, usos: 0 }]));
  for (let s = 0; s < PARTIDAS; s++) {
    const p = simular(4, `raca-${estilo}-${s}`, estilo, gerador(s * 104729), { habilidades: true });
    const G = p.bruto();
    const { vencedor } = p.ctx().gameover as Resultado;
    for (const [j, dados] of Object.entries(G.jogadores)) {
      const linha = placar[dados.raca!]!;
      linha.jogos++;
      if (j === vencedor) linha.vitorias++;
      if (dados.habilidadeUsada || dados.revelados.length > 0) linha.usos++;
    }
  }
  const linhas = Object.entries(placar)
    .sort(([, a], [, b]) => b.vitorias / b.jogos - a.vitorias / a.jogos)
    .map(([id, l]) => `${nomeRaca(id)} ${Math.round((100 * l.vitorias) / l.jogos)}% (usou ${Math.round((100 * l.usos) / l.jogos)}%)`);
  console.log(`raças, bots ${estilo} | ${linhas.join(', ')}`);
});
