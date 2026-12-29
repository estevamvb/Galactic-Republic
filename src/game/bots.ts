/** Bots simples para playtest. Decidem só com a visão do próprio jogador, sem trapacear. */
import { projeto } from './cartas';
import { objetivosCumpridos } from './regras';
import type { VisaoJogo } from './tipos';

/** O que o bot faz com um Projeto que não lhe interessa. */
export type Estilo = 'neutro' | 'opositor' | 'aleatorio';
export type Jogada = [nome: string, indice?: number];

/** Quanto a aprovação do Projeto ajuda os Objetivos do jogador. */
function interesse(v: VisaoJogo, id: string): number {
  const conta = (aprovados: string[]) => objetivosCumpridos(v.eu!.objetivos, aprovados).filter(Boolean).length;
  const ganho = conta([...v.aprovados, id]) - conta(v.aprovados);
  const alvo = projeto(id).bonusPara;
  const ajudaDepois =
    !v.aprovados.includes(alvo) && v.eu!.objetivos.some((o) => o.tipo === 'especifico' && o.projeto === alvo);
  return ganho * 2 + (ajudaDepois ? 1 : 0);
}

const melhor = <T>(itens: T[], nota: (item: T) => number) =>
  itens.reduce((m, item, i) => (nota(item) > nota(itens[m]!) ? i : m), 0);

export function decidir(etapa: string, v: VisaoJogo, estilo: Estilo, sorteio: () => number): Jogada {
  const qualquer = (n: number) => Math.floor(sorteio() * n);
  switch (etapa) {
    case 'raca':
      return ['escolherRaca', qualquer(v.eu!.opcoesRaca.length)];
    case 'pautar':
      return ['pautar', estilo === 'aleatorio' ? qualquer(v.pauta.length) : melhor(v.pauta, (p) => interesse(v, p))];
    case 'votar': {
      const { mao } = v.eu!;
      if (estilo === 'aleatorio') return ['votar', qualquer(mao.length)];
      if (interesse(v, v.projetoEmVotacao!) > 0) return ['votar', melhor(mao, (c) => c.valor)];
      return ['votar', melhor(mao, (c) => (estilo === 'opositor' ? -c.valor : -Math.abs(c.valor)))];
    }
    default:
      return ['encerrarTurno'];
  }
}
