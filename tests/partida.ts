import { Client } from 'boardgame.io/client';
import { decidir, type Estilo } from '../src/game/bots';
import { criarJogo } from '../src/game/jogo';
import type { EstadoJogo, VisaoJogo } from '../src/game/tipos';

export function criarPartida(numPlayers: number, seed: string, habilidades = false) {
  const client = Client({ game: { ...criarJogo({ habilidades }), seed }, numPlayers, debug: false });
  return {
    client,
    /** Estado completo, sem passar por playerView. */
    bruto: () => client.store.getState().G as EstadoJogo,
    ctx: () => client.getState()!.ctx,
    ver(j: string) {
      client.updatePlayerID(j);
      return client.getState()!.G as unknown as VisaoJogo;
    },
    jogar(j: string, nome: string, ...args: unknown[]) {
      client.updatePlayerID(j);
      client.moves[nome]!(...args);
    },
  };
}

/** Joga até o fim só com bots. `aCadaJogada` permite verificar invariantes. */
export function simular(
  numPlayers: number,
  seed: string,
  estilo: Estilo,
  sorteio: () => number,
  { habilidades = false, aCadaJogada }: { habilidades?: boolean; aCadaJogada?: (p: ReturnType<typeof criarPartida>) => void } = {},
) {
  const p = criarPartida(numPlayers, seed, habilidades);
  for (let n = 0; n < 1000 && !p.ctx().gameover; n++) {
    const [j, etapa] = Object.entries(p.ctx().activePlayers!).find(
      ([id, e]) =>
        !(e === 'votar' && p.bruto().segredo.votos[id]) && !(e === 'raca' && p.bruto().jogadores[id]!.raca),
    )!;
    const [nome, ...args] = decidir(etapa, p.ver(j), estilo, sorteio);
    const antes = p.client.store.getState()._stateID;
    p.jogar(j, nome, ...args);
    if (p.client.store.getState()._stateID === antes) throw new Error(`Jogada recusada: ${nome} ${JSON.stringify(args)}`);
    aCadaJogada?.(p);
  }
  return p;
}

export function gerador(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
