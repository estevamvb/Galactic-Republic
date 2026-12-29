import { describe, expect, it } from 'vitest';
import { novoValor } from '../src/game/habilidades';
import { criarPartida, gerador, simular } from './partida';

type Partida = ReturnType<typeof criarPartida>;

/** Procura uma partida em que o jogador `dono` recebe a raça e os outros ficam sem as raças de `evitar`. */
function comRaca(raca: string, dono = '0', n = 3, evitar: string[] = ['kheltari', 'zyrakianos']): Partida {
  for (let s = 0; s < 3000; s++) {
    const p = criarPartida(n, `${raca}${s}`, true);
    const opcoes = Object.entries(p.bruto().jogadores).map(([j, { opcoesRaca }]) =>
      opcoesRaca.findIndex((r) => (j === dono ? r === raca : r !== raca && !evitar.includes(r))),
    );
    if (opcoes.includes(-1)) continue;
    opcoes.forEach((i, j) => p.jogar(String(j), 'escolherRaca', i));
    return p;
  }
  throw new Error(`Nenhuma partida com ${raca}`);
}

const votarTodos = (p: Partida, n = 3) => {
  for (let j = 0; j < n; j++) p.jogar(String(j), 'votar', 0);
};

/** Passa a vez de todos até a fila chegar em `dono`. */
function ateVezDe(p: Partida, dono = '0') {
  while (p.bruto().fila[0] !== undefined && p.bruto().fila[0] !== dono) p.jogar(p.bruto().fila[0]!, 'passar');
  return p.bruto().fila[0] === dono;
}

/** Repete a busca até existir uma votação em que a raça tem alvo. */
function naJanela(raca: string) {
  const p = comRaca(raca);
  for (let t = 0; t < 8; t++) {
    p.jogar(p.ctx().currentPlayer, 'pautar', 0);
    votarTodos(p);
    if (ateVezDe(p)) return p;
    p.jogar('0', 'encerrarTurno');
  }
  throw new Error(`${raca} nunca teve alvo`);
}

describe('valores', () => {
  it('Dravenn arredonda para baixo, inclusive negativos', () => {
    expect([3, 1, -1, -3, -4].map((v) => novoValor('dravenn', v))).toEqual([1, 0, -1, -2, -2]);
  });
});

describe('habilidades após a revelação', () => {
  it.each(['terraqueos', 'varkhianos', 'elyndris'])('%s muda um voto e gasta a habilidade', (raca) => {
    const p = naJanela(raca);
    const i = p.bruto().mesa.findIndex((v) => (raca === 'terraqueos' ? v.valor < 0 : raca === 'elyndris' || v.valor > 0));
    const antes = p.bruto().mesa[i]!.valor;
    p.jogar('0', 'usarHabilidade', [i]);
    expect(p.bruto().jogadores['0']!.habilidadeUsada).toBe(true);
    const efeitos = [...p.bruto().efeitos, ...(p.bruto().historico.at(-1)?.efeitos ?? [])];
    expect(efeitos.some((e) => e.jogador === '0')).toBe(true);
    const votos = p.bruto().mesa.length ? p.bruto().mesa.map((v) => v.valor) : p.bruto().historico.at(-1)!.votos;
    expect(votos[i]).toBe(novoValor(raca, antes));
  });

  it('Terráqueos não mudam voto positivo', () => {
    const p = naJanela('terraqueos');
    const i = p.bruto().mesa.findIndex((v) => v.valor > 0);
    p.jogar('0', 'usarHabilidade', [i < 0 ? 99 : i]);
    expect(p.bruto().jogadores['0']!.habilidadeUsada).toBe(false);
  });

  it('Odrak troca um voto por carta da mão e repõe a mão', () => {
    const p = naJanela('odrak');
    const nova = p.bruto().jogadores['0']!.mao[1]!;
    const velha = p.bruto().mesa[0]!.carta;
    p.jogar('0', 'usarHabilidade', [0], 1);
    const { jogadores, descarteVotos, mesa, historico } = p.bruto();
    expect(mesa[0]?.valor ?? historico.at(-1)!.votos[0]).toBe(nova.valor);
    expect(jogadores['0']!.mao).toHaveLength(3);
    expect(descarteVotos.map((c) => c.id)).toContain(velha.id);
  });

  it('Morvaks removem um voto', () => {
    const p = naJanela('morvaks');
    p.jogar('0', 'usarHabilidade', [0]);
    expect(p.bruto().mesa.length || p.bruto().historico.at(-1)!.votos.length).toBe(2);
  });

  it('Auraliths anulam: o Projeto volta ao topo e não vai para o descarte', () => {
    const p = naJanela('auraliths');
    const projeto = p.bruto().projetoEmVotacao!;
    p.jogar('0', 'usarHabilidade');
    const G = p.bruto();
    expect(G.segredo.baralhoProjetos[0]).toBe(projeto);
    expect(G.historico.at(-1)).toMatchObject({ projeto, anulada: true, aprovado: false });
    expect([...G.aprovados, ...G.descarteProjetos]).not.toContain(projeto);
  });

  it('Sythari trocam o Projeto e o antigo vai para o descarte', () => {
    const p = naJanela('sythari');
    const antigo = p.bruto().projetoEmVotacao!;
    p.jogar('0', 'usarHabilidade');
    const [a, b] = p.ver('0').pauta;
    expect(p.ver('1').pauta).toEqual([]);
    p.jogar('0', 'passar');
    expect(p.bruto().segredo.pauta).toHaveLength(2);
    p.jogar('0', 'substituirProjeto', 1);
    expect(p.bruto().descarteProjetos).toContain(antigo);
    expect(p.bruto().segredo.baralhoProjetos[0]).toBe(a);
    expect(p.bruto().historico.at(-1)?.projeto ?? p.bruto().projetoEmVotacao).toBe(b);
  });

  it('quem decide primeiro é o jogador da vez, e só ele age', () => {
    const p = naJanela('auraliths');
    const outro = p.bruto().fila[1];
    if (outro) {
      p.jogar(outro, 'passar');
      expect(p.bruto().fila[0]).toBe('0');
    }
  });
});

describe('habilidades permanentes', () => {
  it('Kheltari veem 4 Projetos e ordenam os preteridos', () => {
    const p = comRaca('kheltari', '0', 3, []);
    const [a, b, c, d] = p.ver('0').pauta;
    expect(d).toBeDefined();
    p.jogar('0', 'pautar', 1, [2, 0, 1]);
    expect(p.bruto().projetoEmVotacao).toBe(b);
    expect(p.bruto().segredo.baralhoProjetos.slice(0, 3)).toEqual([d, a, c]);
  });

  it('Nymorianos trocam uma carta da mão por votação, antes de votar', () => {
    const p = comRaca('nymorianos', '1');
    p.jogar('1', 'trocarVoto', 0);
    expect(p.bruto().descarteVotos).toEqual([]);
    p.jogar('0', 'pautar', 0);
    const [sai, ...ficam] = p.ver('1').eu!.mao;
    const topo = p.bruto().segredo.baralhoVotos[0]!;
    p.jogar('0', 'trocarVoto', 0);
    p.jogar('1', 'trocarVoto', 0);
    p.jogar('1', 'trocarVoto', 0);
    expect(p.ver('1').eu!.mao).toEqual([...ficam, topo]);
    expect(p.bruto().descarteVotos).toEqual([sai]);
    expect(JSON.stringify({ ...p.ver('0'), eu: null })).not.toContain(`"${sai!.id}"`);
    expect(p.bruto().jogadores['1']!.habilidadeUsada).toBe(false);
    votarTodos(p);
    expect(p.bruto().efeitos.length + (p.bruto().historico[0]?.efeitos.length ?? 0)).toBe(1);
  });

  it('Nymorianos não trocam depois de votar e podem trocar de novo na votação seguinte', () => {
    const p = comRaca('nymorianos', '1');
    p.jogar('0', 'pautar', 0);
    p.jogar('1', 'votar', 0);
    p.jogar('1', 'trocarVoto', 0);
    expect(p.bruto().jogadores['1']!.trocouVoto).toBe(false);
    p.jogar('0', 'votar', 0);
    p.jogar('2', 'votar', 0);
    ateVezDe(p, 'ninguém');
    p.jogar('0', 'encerrarTurno');
    for (let t = 1; t < 3; t++) {
      p.jogar(p.ctx().currentPlayer, 'pautar', 0);
      p.jogar('1', 'trocarVoto', 0);
      expect(p.bruto().jogadores['1']!.trocouVoto).toBe(true);
      votarTodos(p);
      ateVezDe(p, 'ninguém');
      p.jogar('0', 'encerrarTurno');
    }
  });
});

describe("Thal'Kori e reativação", () => {
  it('troca um Objetivo do mesmo tipo, em segredo', () => {
    const p = comRaca('thal-kori');
    const sai = p.bruto().jogadores['0']!.objetivos[0]!;
    p.jogar('0', 'trocarObjetivo', 0);
    const { opcoes } = p.ver('0').eu!.troca!;
    expect(opcoes).toHaveLength(2);
    p.jogar('0', 'pautar', 0);
    expect(p.bruto().projetoEmVotacao).toBeNull();
    p.jogar('0', 'escolherObjetivo', 1);
    expect(p.bruto().jogadores['0']!.objetivos[0]).toEqual(opcoes[1]);
    expect(p.bruto().segredo.baralhoObjetivos.map((o) => o.id)).toContain(sai.id);
  });

  it('com 6 jogadores sobram 6 Objetivos, todos de categoria', () => {
    const p = comRaca('thal-kori', '0', 6, []);
    expect(p.bruto().segredo.baralhoObjetivos).toHaveLength(6);
    p.jogar('0', 'trocarObjetivo', 0);
    expect(p.ver('0').eu!.troca!.opcoes.map((o) => o.tipo)).toEqual(['categoria', 'categoria']);
  });

  it('revelar um Objetivo reativa a habilidade, e cada Objetivo serve uma vez', () => {
    const p = comRaca('thal-kori');
    p.jogar('0', 'reativar', 1);
    expect(p.bruto().jogadores['0']!.revelados).toEqual([]);
    p.jogar('0', 'trocarObjetivo', 0);
    p.jogar('0', 'escolherObjetivo', 0);
    p.jogar('0', 'reativar', 1);
    const aberto = p.bruto().jogadores['0']!.objetivos[1]!;
    expect(p.ver('2').jogadores['0']!.objetivosRevelados).toEqual([aberto]);
    p.jogar('0', 'trocarObjetivo', 1);
    expect(p.bruto().jogadores['0']!.troca).toBeNull();
    p.jogar('0', 'trocarObjetivo', 0);
    p.jogar('0', 'escolherObjetivo', 0);
    p.jogar('0', 'reativar', 1);
    expect(p.bruto().jogadores['0']!.habilidadeUsada).toBe(true);
  });
});

describe('separar antes de embaralhar', () => {
  const daVotacao = (p: Partida) => p.bruto().historico.at(-1)?.votos ?? p.bruto().mesa.map((v) => v.valor);

  it('Zyrakianos dobram o próprio voto, revelado por último', () => {
    const p = comRaca('zyrakianos');
    p.jogar('0', 'pautar', 0);
    votarTodos(p);
    const { valor } = p.bruto().segredo.votos['0']!;
    expect(p.ver('0').meuVoto!.valor).toBe(valor);
    expect(p.bruto().mesa).toEqual([]);
    p.jogar('0', 'separar');
    expect(daVotacao(p).at(2)).toBe(valor * 2);
    expect(p.bruto().jogadores['0']!.habilidadeUsada).toBe(true);
  });

  it('Elyndris agem só depois da revelação e podem dobrar de novo o voto dos Zyrakianos', () => {
    for (let s = 0; s < 3000; s++) {
      const p = criarPartida(2, `dobro${s}`, true);
      const opcoes = p.bruto().jogadores;
      const z = opcoes['0']!.opcoesRaca.indexOf('zyrakianos');
      const e = opcoes['1']!.opcoesRaca.indexOf('elyndris');
      if (z < 0 || e < 0) continue;
      p.jogar('0', 'escolherRaca', z);
      p.jogar('1', 'escolherRaca', e);
      p.jogar('0', 'pautar', 0);
      votarTodos(p, 2);
      const { valor } = p.bruto().segredo.votos['0']!;
      expect(p.bruto().fila).toEqual(['0']);
      p.jogar('1', 'separar');
      p.jogar('1', 'usarHabilidade', [0]);
      expect(p.bruto().mesa).toEqual([]);
      p.jogar('0', 'separar');
      expect(p.bruto().mesa.at(-1)).toMatchObject({ valor: valor * 2, dono: '0' });
      p.jogar('1', 'usarHabilidade', [0, 1]);
      expect(p.bruto().jogadores['1']!.habilidadeUsada).toBe(false);
      p.jogar('1', 'usarHabilidade', [1]);
      expect(p.bruto().historico[0]!.votos.at(-1)).toBe(valor * 4);
      return;
    }
    throw new Error('Nenhuma partida com as duas raças');
  });

  it('não usar mantém a habilidade', () => {
    const p = comRaca('zyrakianos');
    p.jogar('0', 'pautar', 0);
    votarTodos(p);
    p.jogar('0', 'naoSeparar');
    expect(p.bruto().jogadores['0']!.habilidadeUsada).toBe(false);
    expect(p.bruto().segredo.votos).toEqual({});
  });
});

describe('saque com baralho curto', () => {
  it('Kheltari completam 4 cartas com o descarte, que só volta uma vez', () => {
    let vistos = 0;
    for (let s = 0; s < 60; s++) {
      let anterior = { curto: false, ja: false, descarte: 0, turnos: -1, cartas: 0 };
      simular(4, `k${s}`, 'opositor', gerador(s), {
        habilidades: true,
        aCadaJogada: ({ bruto, ctx }) => {
          const G = bruto();
          const abriu = G.segredo.pauta.length > 0 && !G.projetoEmVotacao && G.historico.length !== anterior.turnos;
          if (abriu && G.jogadores[ctx().currentPlayer]!.raca === 'kheltari' && anterior.curto) {
            const disponiveis = anterior.cartas + (anterior.ja ? 0 : anterior.descarte);
            expect(G.segredo.pauta).toHaveLength(Math.min(4, disponiveis));
            if (!anterior.ja && anterior.descarte > 0) expect(G.jaReembaralhou).toBe(true);
            vistos++;
          }
          if (abriu) anterior.turnos = G.historico.length;
          const cartas = G.segredo.baralhoProjetos.length;
          if (!abriu)
            anterior = { ...anterior, curto: cartas < 4, cartas, ja: G.jaReembaralhou, descarte: G.descarteProjetos.length };
        },
      });
    }
    expect(vistos).toBeGreaterThan(0);
  });
});
