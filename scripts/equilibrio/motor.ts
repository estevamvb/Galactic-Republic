/**
 * Motor rápido para simulações em massa. Executa as MESMAS jogadas de src/game/jogo.ts,
 * mas sem o boardgame.io em volta (sem log, cópias ou rede).
 */
import { criarJogo } from '../../src/game/jogo';
import type { EstadoJogo, JogadorId } from '../../src/game/tipos';

export type Sorteio = () => number;
const jogo = criarJogo({ habilidades: true }) as any;
const sessao = jogo.phases.sessao.turn;
const MOVES: Record<string, (c: any, ...a: any[]) => unknown> = {
  escolherRaca: jogo.phases.preparacao.turn.stages.raca.moves.escolherRaca.move,
};
for (const etapa of Object.values<any>(sessao.stages))
  for (const [nome, m] of Object.entries<any>(etapa.moves)) MOVES[nome] = m.move;

/** Id de controle: um jogador sem habilidade nenhuma. */
export const CONTROLE = 'controle';

export class Partida {
  G!: EstadoJogo;
  ctx: any;
  etapa = 'raca';
  /** Quem decide sozinho nas etapas de habilidade. */
  vez: JogadorId | null = null;
  sorteio: Sorteio;
  private random: any;
  private events: any;

  constructor(n: number, sorteio: Sorteio) {
    this.sorteio = sorteio;
    const playOrder = Array.from({ length: n }, (_, i) => String(i));
    this.ctx = { numPlayers: n, playOrder, playOrderPos: 0, currentPlayer: '0' };
    this.random = {
      Shuffle: <T>(l: T[]) => {
        const r = l.slice();
        for (let i = r.length - 1; i > 0; i--) {
          const k = Math.floor(this.sorteio() * (i + 1));
          const t = r[i]!; r[i] = r[k]!; r[k] = t;
        }
        return r;
      },
    };
    this.events = {
      setPhase: () => this.iniciarTurno(0),
      endTurn: () => this.iniciarTurno((this.ctx.playOrderPos + 1) % n),
      setActivePlayers: (a: any) => {
        if (a.all) { this.etapa = a.all; this.vez = null; }
        else [[this.vez, this.etapa]] = Object.entries(a.value) as any;
      },
    };
  }

  static nova(racas: string[], sorteio: Sorteio): Partida {
    const p = new Partida(racas.length, sorteio);
    p.G = jogo.setup({ ctx: p.ctx, random: p.random });
    racas.forEach((r, i) => { p.G.jogadores[i]!.opcoesRaca = [r]; });
    racas.forEach((_, i) => p.jogar(String(i), 'escolherRaca', 0));
    return p;
  }

  private iniciarTurno(pos: number) {
    this.ctx.playOrderPos = pos;
    this.ctx.currentPlayer = this.ctx.playOrder[pos];
    this.etapa = 'pautar';
    this.vez = this.ctx.currentPlayer;
    sessao.onBegin({ G: this.G, ctx: this.ctx, random: this.random });
  }

  jogar(j: JogadorId, nome: string, ...args: any[]) {
    const r = MOVES[nome]!({ G: this.G, ctx: this.ctx, playerID: j, random: this.random, events: this.events }, ...args);
    if (r !== undefined) throw new Error(`Jogada recusada: ${nome} ${JSON.stringify(args)}`);
  }

  copiar(sorteio: Sorteio): Partida {
    const p = new Partida(this.ctx.numPlayers, sorteio);
    p.ctx.playOrderPos = this.ctx.playOrderPos;
    p.ctx.currentPlayer = this.ctx.currentPlayer;
    p.etapa = this.etapa;
    p.vez = this.vez;
    const { G } = this;
    const jogadores: EstadoJogo['jogadores'] = {};
    for (const id of this.ctx.playOrder) {
      const j = G.jogadores[id]!;
      jogadores[id] = {
        ...j, objetivos: j.objetivos.slice(), mao: j.mao.slice(), revelados: j.revelados.slice(),
        troca: j.troca && { ...j.troca, opcoes: j.troca.opcoes.slice() },
      };
    }
    const s = G.segredo;
    p.G = {
      ...G, jogadores,
      segredo: {
        ...s, baralhoVotos: s.baralhoVotos.slice(), baralhoProjetos: s.baralhoProjetos.slice(),
        baralhoObjetivos: s.baralhoObjetivos.slice(), votos: { ...s.votos }, pauta: s.pauta.slice(),
      },
      descarteVotos: G.descarteVotos.slice(), descarteProjetos: G.descarteProjetos.slice(),
      aprovados: G.aprovados.slice(), mesa: G.mesa.map((m) => ({ ...m })), fila: G.fila.slice(),
      efeitos: [], historico: [],
    };
    return p;
  }
}
