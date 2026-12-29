/**
 * Uma partida no navegador: um cliente boardgame.io por assento, todos ligados ao
 * mesmo master local. Bots e pessoas recebem apenas a visão do próprio assento.
 * Para jogar online, troca-se o transporte `Local()` e mantém-se o resto.
 */
import type { Ctx } from 'boardgame.io';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { decidir, type Estilo } from '../game/bots';
import { criarJogo } from '../game/jogo';
import type { JogadorId, Resultado, VisaoJogo } from '../game/tipos';

export interface Assento {
  nome: string;
  tipo: 'humano' | 'bot';
}

export interface Foto {
  ctx: Ctx;
  etapa: string | null;
  visoes: Record<JogadorId, VisaoJogo>;
  resultado: Resultado | null;
}

const ESPERA_BOT = 650;
const ESTILOS: Estilo[] = ['neutro', 'opositor'];

export function temPendencia(foto: Foto, j: JogadorId): boolean {
  const etapa = foto.ctx.activePlayers?.[j];
  const situacao = foto.visoes[j]!.jogadores[j]!;
  if (!etapa || foto.resultado) return false;
  if (etapa === 'votar') return !situacao.jaVotou;
  if (etapa === 'raca') return !situacao.jaEscolheuRaca;
  return true;
}

export interface Opcoes {
  habilidades: boolean;
}

export function criarSessao(assentos: Assento[], opcoes: Opcoes) {
  const game = criarJogo(opcoes);
  const multiplayer = Local();
  const matchID = crypto.randomUUID();
  const ids = assentos.map((_, i) => String(i));
  const clientes = ids.map((playerID) =>
    Client({ game, numPlayers: ids.length, multiplayer, matchID, playerID, debug: false }),
  );
  const estilos = ids.map(() => ESTILOS[Math.floor(Math.random() * ESTILOS.length)]!);

  let foto: Foto | null = null;
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const ouvintes = new Set<() => void>();

  function atualizar() {
    const estados = clientes.map((c) => c.getState());
    if (estados.some((e) => e === null)) return;
    // Cada jogada chega aos clientes um a um; só publica quando todos estão no mesmo ponto.
    if (new Set(estados.map((e) => e!._stateID)).size > 1) return;
    const ctx = estados[0]!.ctx;
    foto = {
      ctx,
      etapa: Object.values(ctx.activePlayers ?? {})[0] ?? null,
      visoes: Object.fromEntries(ids.map((j, i) => [j, estados[i]!.G as unknown as VisaoJogo])),
      resultado: (ctx.gameover as Resultado | undefined) ?? null,
    };
    ouvintes.forEach((avisar) => avisar());
    agendarBot();
  }

  function agendarBot() {
    clearTimeout(relogio);
    // A apuração espera uma pessoa, para dar tempo de ler o resultado.
    if (!foto || foto.resultado || foto.etapa === 'apuracao') return;
    const bot = ids.find((j, i) => assentos[i]!.tipo === 'bot' && temPendencia(foto!, j));
    if (bot === undefined) return;
    relogio = setTimeout(() => {
      jogar(bot, ...decidir(foto!.etapa!, foto!.visoes[bot]!, estilos[Number(bot)]!, Math.random));
    }, ESPERA_BOT);
  }

  function jogar(j: JogadorId, nome: string, ...args: unknown[]) {
    clientes[Number(j)]!.moves[nome]!(...args);
  }

  return {
    assentos,
    opcoes,
    jogar,
    foto: () => foto,
    assinar(avisar: () => void) {
      ouvintes.add(avisar);
      return () => void ouvintes.delete(avisar);
    },
    iniciar() {
      clientes.forEach((c) => {
        c.subscribe(atualizar);
        c.start();
      });
      atualizar();
    },
    encerrar() {
      clearTimeout(relogio);
      clientes.forEach((c) => c.stop());
    },
  };
}

export type Sessao = ReturnType<typeof criarSessao>;
