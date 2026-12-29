/** Liga as regras ao boardgame.io: fases, etapas do turno, jogadas e informação secreta. */
import type { Game, LongFormMove, MoveFn } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { OBJETIVOS_CATEGORIA, OBJETIVOS_ESPECIFICOS, PROJETOS, RACAS, VOTOS } from './cartas';
import { apurar, REGRAS, verificarFim } from './regras';
import type { EstadoJogo, JogadorId, VisaoJogo } from './tipos';

type Embaralhar = <T>(cartas: T[]) => T[];

function comprarVoto(G: EstadoJogo, jogador: JogadorId, embaralhar: Embaralhar) {
  if (G.segredo.baralhoVotos.length === 0) {
    G.segredo.baralhoVotos = embaralhar(G.descarteVotos);
    G.descarteVotos = [];
  }
  const carta = G.segredo.baralhoVotos.shift();
  if (carta) G.jogadores[jogador]!.mao.push(carta);
}

/**
 * Com 1 carta no baralho de Projetos, o descarte volta uma única vez.
 * Devolve true quando não é mais possível abrir uma nova pauta.
 */
function reporProjetos(G: EstadoJogo, embaralhar: Embaralhar): boolean {
  if (G.segredo.baralhoProjetos.length > 1) return false;
  if (G.jaReembaralhou) return true;
  G.jaReembaralhou = true;
  G.segredo.baralhoProjetos = embaralhar([...G.segredo.baralhoProjetos, ...G.descarteProjetos]);
  G.descarteProjetos = [];
  return G.segredo.baralhoProjetos.length <= 1;
}

const indiceValido = (i: unknown, lista: unknown[]): i is number =>
  Number.isInteger(i) && (i as number) >= 0 && (i as number) < lista.length;

const escolherRaca: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, indice: number) => {
  const jogador = G.jogadores[playerID]!;
  if (jogador.raca !== null || !indiceValido(indice, jogador.opcoesRaca)) return INVALID_MOVE;
  jogador.raca = jogador.opcoesRaca[indice]!;
  jogador.opcoesRaca = [];
  if (ctx.playOrder.some((j) => G.jogadores[j]!.raca === null)) return;

  for (const j of ctx.playOrder) {
    G.jogadores[j]!.objetivos = [
      ...G.segredo.baralhoEspecificos.splice(0, 2),
      ...G.segredo.baralhoCategorias.splice(0, 1),
    ];
    for (let i = 0; i < REGRAS.cartasNaMao; i++) comprarVoto(G, j, random.Shuffle);
  }
  events.setPhase('sessao');
};

const pautar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, events }, indice: number) => {
  if (playerID !== ctx.currentPlayer || !indiceValido(indice, G.segredo.pauta)) return INVALID_MOVE;
  G.projetoEmVotacao = G.segredo.pauta[indice]!;
  G.segredo.baralhoProjetos.unshift(...G.segredo.pauta.filter((_, i) => i !== indice));
  G.segredo.pauta = [];
  events.setActivePlayers({ all: 'votar' });
};

const votar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, indice: number) => {
  const { mao } = G.jogadores[playerID]!;
  if (G.segredo.votos[playerID] || !indiceValido(indice, mao)) return INVALID_MOVE;
  G.segredo.votos[playerID] = mao.splice(indice, 1)[0]!;
  comprarVoto(G, playerID, random.Shuffle);
  if (ctx.playOrder.some((j) => !G.segredo.votos[j])) return;

  // Último voto na mesa: embaralha, revela e apura.
  const cartas = random.Shuffle(ctx.playOrder.map((j) => G.segredo.votos[j]!));
  const votos = cartas.map((c) => c.valor);
  const projeto = G.projetoEmVotacao!;
  const apuracao = apurar(projeto, votos, G.aprovados);
  (apuracao.aprovado ? G.aprovados : G.descarteProjetos).push(projeto);
  G.historico.push({ turno: G.historico.length + 1, propositor: ctx.currentPlayer, projeto, votos, ...apuracao });
  G.descarteVotos.push(...cartas);
  G.segredo.votos = {};

  G.resultado = verificarFim(G, ctx.playOrder, false);
  if (!G.resultado && reporProjetos(G, random.Shuffle)) G.resultado = verificarFim(G, ctx.playOrder, true);
  if (!G.resultado) events.setActivePlayers({ all: 'apuracao' });
};

/** Qualquer jogador pode seguir depois de ver a apuração. */
const encerrarTurno: MoveFn<EstadoJogo> = ({ G, events }) => {
  G.projetoEmVotacao = null;
  events.endTurn();
};

/** Jogadas que tocam em segredos rodam só no master, e os argumentos não vão para o log dos outros. */
const secreta = (move: MoveFn<EstadoJogo>): LongFormMove<EstadoJogo> => ({ move, client: false, redact: true });

export function visaoDoJogador(G: EstadoJogo, atual: JogadorId, playerID: JogadorId | null | undefined): VisaoJogo {
  const { segredo, jogadores, ...publico } = G;
  const racasAbertas = Object.values(jogadores).every((j) => j.raca !== null);
  return {
    ...publico,
    eu: (playerID != null && jogadores[playerID]) || null,
    pauta: playerID === atual ? segredo.pauta : [],
    projetosNoBaralho: segredo.baralhoProjetos.length,
    votosNoBaralho: segredo.baralhoVotos.length,
    jogadores: Object.fromEntries(
      Object.entries(jogadores).map(([id, j]) => [
        id,
        {
          raca: racasAbertas ? j.raca : null,
          jaEscolheuRaca: j.raca !== null,
          cartasNaMao: j.mao.length,
          jaVotou: id in segredo.votos,
        },
      ]),
    ),
  };
}

export const RepublicaGalatica: Game<EstadoJogo> = {
  name: 'republica-galatica',
  minPlayers: 2,
  maxPlayers: 6,
  disableUndo: true,

  setup: ({ ctx, random }) => {
    const racas = random.Shuffle(RACAS.map((r) => r.id));
    return {
      segredo: {
        baralhoVotos: random.Shuffle(VOTOS),
        baralhoProjetos: random.Shuffle(PROJETOS.map((p) => p.id)),
        baralhoEspecificos: random.Shuffle(OBJETIVOS_ESPECIFICOS),
        baralhoCategorias: random.Shuffle(OBJETIVOS_CATEGORIA),
        votos: {},
        pauta: [],
      },
      jogadores: Object.fromEntries(
        ctx.playOrder.map((j) => [j, { opcoesRaca: racas.splice(0, 2), raca: null, objetivos: [], mao: [] }]),
      ),
      descarteVotos: [],
      descarteProjetos: [],
      aprovados: [],
      projetoEmVotacao: null,
      jaReembaralhou: false,
      historico: [],
      resultado: null,
    };
  },

  phases: {
    preparacao: {
      start: true,
      turn: { activePlayers: { all: 'raca' }, stages: { raca: { moves: { escolherRaca: secreta(escolherRaca) } } } },
    },
    sessao: {
      turn: {
        order: { first: () => 0, next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers },
        activePlayers: { currentPlayer: 'pautar' },
        onBegin: ({ G }) => {
          G.segredo.pauta = G.segredo.baralhoProjetos.splice(0, REGRAS.projetosPorPauta);
        },
        stages: {
          pautar: { moves: { pautar: secreta(pautar) } },
          votar: { moves: { votar: secreta(votar) } },
          apuracao: { moves: { encerrarTurno: secreta(encerrarTurno) } },
        },
      },
    },
  },

  endIf: ({ G }) => G.resultado ?? undefined,
  // O tipo de playerView na biblioteca é aberto; a interface lê o retorno como VisaoJogo.
  playerView: ({ G, ctx, playerID }) => visaoDoJogador(G, ctx.currentPlayer, playerID),
};
