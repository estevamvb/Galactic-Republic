/** Confere se o motor rápido joga como o boardgame.io: mesmos bots do site, mesmas médias por raça. */
import { expect, it } from 'vitest';
import { decidir } from '../../src/game/bots';
import { RACAS } from '../../src/game/cartas';
import { visaoDoJogador } from '../../src/game/jogo';
import type { EstadoJogo } from '../../src/game/tipos';
import { gerador, simular } from '../../tests/partida';
import { Partida } from './motor';

const N = Number(process.env.PARTIDAS_MOTOR ?? 1500);

function rapida(semente: number): EstadoJogo {
  const s = gerador(semente);
  const racas = RACAS.map((r) => ({ id: r.id, x: s() })).sort((a, b) => a.x - b.x).slice(0, 4).map((r) => r.id);
  const p = Partida.nova(racas, s);
  while (!p.G.resultado) {
    const j = p.etapa === 'votar' ? p.ctx.playOrder.find((x: string) => !p.G.segredo.votos[x]) : (p.vez ?? '0');
    const [nome, ...args] = decidir(p.etapa, visaoDoJogador(p.G, p.ctx.currentPlayer, j), 'opositor', s);
    p.jogar(j, nome, ...args);
  }
  return p.G;
}

it('motor rápido e boardgame.io dão o mesmo resultado médio', () => {
  const medir = (jogar: (i: number) => EstadoJogo) => {
    const r = { turnos: 0, aprovados: 0, objetivos: 0, terraqueos: 0, varkhianos: 0 } as Record<string, number>;
    for (let i = 0; i < N; i++) {
      const G = jogar(i);
      r.turnos! += G.historico.length / N;
      r.aprovados! += G.aprovados.length / N;
      if (G.resultado!.motivo === 'objetivos') r.objetivos! += 100 / N;
      const v = G.jogadores[G.resultado!.vencedor]!.raca!;
      if (v in r) r[v]! += 100 / N;
    }
    return r;
  };
  const a = medir((i) => rapida(i + 1));
  const b = medir((i) => simular(4, `motor-${i}`, 'opositor', gerador(i * 104729), { habilidades: true }).bruto());
  console.log('rápido', a, 'boardgame.io', b);
  expect(Math.abs(a.turnos! - b.turnos!)).toBeLessThan(0.6);
  expect(Math.abs(a.aprovados! - b.aprovados!)).toBeLessThan(0.4);
  expect(Math.abs(a.objetivos! - b.objetivos!)).toBeLessThan(5);
});
