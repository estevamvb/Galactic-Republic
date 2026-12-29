import { describe, expect, it } from 'vitest';
import { criarPartida, gerador, simular } from './partida';

function iniciar(n: number, seed = 'teste') {
  const p = criarPartida(n, seed);
  for (let j = 0; j < n; j++) p.jogar(String(j), 'escolherRaca', 0);
  return p;
}

describe('fluxo do turno', () => {
  it('distribui 2 específicos, 1 de categoria e 3 votos após a escolha de raça', () => {
    const p = iniciar(6);
    for (let j = 0; j < 6; j++) {
      const { eu } = p.ver(String(j));
      expect(eu!.objetivos.map((o) => o.tipo)).toEqual(['especifico', 'especifico', 'categoria']);
      expect(eu!.mao).toHaveLength(3);
    }
    expect(p.ctx().currentPlayer).toBe('0');
  });

  it('o Projeto preterido fica no topo e volta na pauta seguinte', () => {
    const p = iniciar(3);
    const [a, b] = p.ver('0').pauta;
    p.jogar('0', 'pautar', 1);
    expect(p.bruto().projetoEmVotacao).toBe(b);
    expect(p.bruto().segredo.baralhoProjetos[0]).toBe(a);
    for (const j of ['2', '0', '1']) p.jogar(j, 'votar', 0);
    p.jogar('1', 'encerrarTurno');
    expect(p.ctx().currentPlayer).toBe('1');
    expect(p.ver('1').pauta[0]).toBe(a);
  });

  it('repõe a mão na hora e recusa voto duplo ou fora da vez', () => {
    const p = iniciar(3);
    p.jogar('1', 'pautar', 0);
    expect(p.bruto().projetoEmVotacao).toBeNull();
    p.jogar('0', 'pautar', 0);
    p.jogar('1', 'votar', 0);
    const voto = p.bruto().segredo.votos['1'];
    p.jogar('1', 'votar', 0);
    expect(p.bruto().segredo.votos['1']).toEqual(voto);
    expect(p.bruto().jogadores['1']!.mao).toHaveLength(3);
    p.jogar('2', 'votar', 9);
    expect(p.bruto().segredo.votos['2']).toBeUndefined();
  });
});

describe('informação secreta', () => {
  it('não entrega pauta, votos, mão nem Objetivos alheios', () => {
    const p = iniciar(3);
    const proibido = () => {
      const { jogadores, segredo } = p.bruto();
      return [...jogadores['0']!.objetivos.map((o) => o.id), ...jogadores['0']!.mao.map((c) => c.id), ...segredo.baralhoProjetos];
    };
    expect(p.ver('1').pauta).toEqual([]);
    p.jogar('0', 'pautar', 0);
    p.jogar('0', 'votar', 0);
    // Os Objetivos do próprio jogador 1 podem citar um Projeto do baralho; o resto não.
    const visto = JSON.stringify({ ...p.ver('1'), eu: null });
    for (const id of proibido()) expect(visto).not.toContain(`"${id}"`);
    expect(visto).not.toContain('segredo');
    expect(p.ver('1').jogadores['0']!.jaVotou).toBe(true);
  });
});

describe.each([2, 3, 4, 5, 6])('partidas completas com %i jogadores', (n) => {
  it.each([false, true])('terminam sem perder ou duplicar cartas (habilidades: %s)', (habilidades) => {
    for (let s = 0; s < 18; s++) {
      const estilo = (['neutro', 'opositor', 'aleatorio'] as const)[s % 3]!;
      const p = simular(n, `s${s}`, estilo, gerador(s), {
        habilidades,
        aCadaJogada: ({ bruto }) => {
          const G = bruto();
          const jogadores = Object.values(G.jogadores);
          const votos = [
            ...G.segredo.baralhoVotos,
            ...G.descarteVotos,
            ...Object.values(G.segredo.votos),
            ...G.mesa.map((v) => v.carta),
            ...jogadores.flatMap((j) => j.mao),
          ];
          expect(votos).toHaveLength(40);
          expect(new Set(votos.map((v) => v.id)).size).toBe(40);
          const projetos = new Set([
            ...G.aprovados,
            ...G.descarteProjetos,
            ...G.segredo.baralhoProjetos,
            ...G.segredo.pauta,
            ...(G.projetoEmVotacao ? [G.projetoEmVotacao] : []),
          ]);
          expect(projetos.size).toBe(12);
          const objetivos = [
            ...G.segredo.baralhoObjetivos,
            ...jogadores.flatMap((j) => [...j.objetivos, ...(j.troca?.opcoes ?? [])]),
          ];
          const total = jogadores.some((j) => j.raca === null) ? 0 : 24;
          expect(objetivos).toHaveLength(total);
          expect(new Set(objetivos.map((o) => o.id)).size).toBe(total);
        },
      });
      expect(p.ctx().gameover).toBeTruthy();
    }
  });
});
