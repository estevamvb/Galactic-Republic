/** Regras puras: recebem dados e devolvem dados. É o arquivo a editar ao refinar o jogo. */
import { PROJETOS, projeto } from './cartas';
import type { Classificacao, EstadoJogo, JogadorId, Objetivo, Resultado } from './tipos';

export const REGRAS = {
  cartasNaMao: 3,
  projetosPorPauta: 2,
  projetosKheltari: 4,
  bonus: 5,
} as const;

export function bonusDe(projetoId: string, aprovados: string[]): number {
  return PROJETOS.filter((p) => p.bonusPara === projetoId && aprovados.includes(p.id)).length * REGRAS.bonus;
}

export function apurar(projetoId: string, votos: number[], aprovados: string[]) {
  const bonus = bonusDe(projetoId, aprovados);
  const total = votos.reduce((soma, v) => soma + v, 0) + bonus;
  return { bonus, total, aprovado: total > 0 };
}

/**
 * Diz quais Objetivos estão cumpridos, na ordem recebida.
 * Cada Projeto aprovado cumpre um só Objetivo: um Projeto que já atende a um
 * Objetivo específico do jogador não conta também para o de categoria.
 */
export function objetivosCumpridos(objetivos: Objetivo[], aprovados: string[]): boolean[] {
  const livres = new Set(aprovados);
  for (const o of objetivos) if (o.tipo === 'especifico') livres.delete(o.projeto);
  return objetivos.map((o) => {
    if (o.tipo === 'especifico') return aprovados.includes(o.projeto);
    const usado = [...livres].find((id) => projeto(id).categoria === o.categoria);
    return usado !== undefined && livres.delete(usado);
  });
}

/**
 * Ordena por Objetivos cumpridos, depois por específicos cumpridos, depois pela
 * distância do jogador inicial em sentido horário (o mais distante fica à frente).
 */
export function classificar(
  jogadores: Record<JogadorId, { objetivos: Objetivo[] }>,
  ordem: JogadorId[],
  aprovados: string[],
): Classificacao[] {
  return ordem
    .map((jogador, distancia) => {
      const { objetivos } = jogadores[jogador]!;
      const ok = objetivosCumpridos(objetivos, aprovados);
      return {
        distancia,
        jogador,
        cumpridos: ok.filter(Boolean).length,
        especificosCumpridos: objetivos.filter((o, i) => ok[i] && o.tipo === 'especifico').length,
      };
    })
    .sort(
      (a, b) =>
        b.cumpridos - a.cumpridos || b.especificosCumpridos - a.especificosCumpridos || b.distancia - a.distancia,
    )
    .map(({ distancia: _, ...resto }) => resto);
}

/** Devolve o resultado se a partida acabou, ou null se ela continua. */
export function verificarFim(G: EstadoJogo, ordem: JogadorId[], baralhoEsgotado: boolean): Resultado | null {
  const classificacao = classificar(G.jogadores, ordem, G.aprovados);
  const completos = classificacao.filter((c) => c.cumpridos === G.jogadores[c.jogador]!.objetivos.length);
  if (completos.length === 0 && !baralhoEsgotado) return null;
  return {
    vencedor: classificacao[0]!.jogador,
    motivo: completos.length > 0 ? 'objetivos' : 'baralho-esgotado',
    vitoriaSimultanea: completos.length > 1,
    classificacao,
    objetivos: Object.fromEntries(ordem.map((j) => [j, G.jogadores[j]!.objetivos])),
  };
}
