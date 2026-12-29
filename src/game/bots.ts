/** Bots simples para playtest. Decidem só com a visão do próprio jogador, sem trapacear. */
import { projeto } from './cartas';
import { alvoValido, novoValor } from './habilidades';
import { apurar, objetivosCumpridos } from './regras';
import type { VisaoJogo } from './tipos';

/** O que o bot faz com um Projeto que não lhe interessa. */
export type Estilo = 'neutro' | 'opositor' | 'aleatorio';
export type Jogada = [nome: string, ...args: unknown[]];

const contar = (v: VisaoJogo, aprovados: string[]) =>
  objetivosCumpridos(v.eu!.objetivos, aprovados).filter(Boolean).length;

/** Quanto a aprovação do Projeto ajuda os Objetivos do jogador. */
function interesse(v: VisaoJogo, id: string): number {
  const ganho = contar(v, [...v.aprovados, id]) - contar(v, v.aprovados);
  const alvo = projeto(id).bonusPara;
  const ajudaDepois =
    !v.aprovados.includes(alvo) && v.eu!.objetivos.some((o) => o.tipo === 'especifico' && o.projeto === alvo);
  return ganho * 2 + (ajudaDepois ? 1 : 0);
}

const melhor = <T>(itens: T[], nota: (item: T) => number) =>
  itens.reduce((m, item, i) => (nota(item) > nota(itens[m]!) ? i : m), 0);

/** Todos os usos possíveis da habilidade e a soma dos votos que cada um produz. */
function usosPossiveis(v: VisaoJogo): { args: unknown[]; votos: number[] }[] {
  const raca = v.eu!.raca!;
  const votos = v.mesa.map((m) => m.valor);
  const alvos = v.mesa.flatMap((m, i) => (alvoValido(raca, m) ? [i] : []));
  if (raca === 'odrak') {
    return alvos.flatMap((i) => v.eu!.mao.map((c, daMao) => ({ args: [[i], daMao], votos: votos.with(i, c.valor) })));
  }
  if (raca === 'morvaks') return alvos.map((i) => ({ args: [[i]], votos: votos.toSpliced(i, 1) }));
  if (raca === 'dravenn') {
    return [votos.flatMap((x, i) => (x > 0 ? [i] : [])), votos.flatMap((x, i) => (x < 0 ? [i] : []))]
      .filter((lista) => lista.length > 0)
      .map((lista) => ({ args: [lista], votos: votos.map((x, i) => (lista.includes(i) ? novoValor(raca, x) : x)) }));
  }
  return alvos.map((i) => ({ args: [[i]], votos: votos.with(i, novoValor(raca, votos[i]!)) }));
}

function decidirHabilidade(v: VisaoJogo, estilo: Estilo, sorteio: () => number): Jogada {
  const eu = v.eu!;
  if (v.pauta.length > 0) return ['substituirProjeto', melhor(v.pauta, (p) => interesse(v, p))];

  const atual = v.projetoEmVotacao!;
  const aprovado = (votos: number[]) => apurar(atual, votos, v.aprovados).aprovado;
  const hoje = aprovado(v.mesa.map((m) => m.valor));
  const quer = interesse(v, atual) > 0;
  const semAlvo = eu.raca === 'auraliths' || eu.raca === 'sythari';
  let jogada: Jogada | null = null;

  if (estilo === 'aleatorio') {
    const usos = usosPossiveis(v);
    if (sorteio() < 0.5) return ['passar'];
    jogada = semAlvo ? ['usarHabilidade'] : ['usarHabilidade', ...usos[Math.floor(sorteio() * usos.length)]!.args];
  } else if (eu.raca === 'sythari') {
    if (hoje && !quer) jogada = ['usarHabilidade'];
  } else if (hoje !== quer && (quer || estilo === 'opositor')) {
    if (eu.raca === 'auraliths') jogada = ['usarHabilidade'];
    else {
      const uso = usosPossiveis(v).find((u) => aprovado(u.votos) === quer);
      if (uso) jogada = ['usarHabilidade', ...uso.args];
    }
  }
  return comReativacao(v, estilo, jogada, ['passar']);
}

/** Se a habilidade está gasta, decide se vale abrir um Objetivo para usá-la. */
function comReativacao(v: VisaoJogo, estilo: Estilo, jogada: Jogada | null, recusa: Jogada): Jogada {
  const eu = v.eu!;
  const atual = v.projetoEmVotacao!;
  if (!jogada) return recusa;
  if (!eu.habilidadeUsada) return jogada;

  // Só abre um Objetivo quando isso cumpre outro agora. Prefere abrir um já cumprido.
  const cumpreAgora = contar(v, [...v.aprovados, atual]) > contar(v, v.aprovados);
  if (estilo !== 'aleatorio' && !cumpreAgora) return recusa;
  const ok = objetivosCumpridos(eu.objetivos, v.aprovados);
  const fechados = eu.objetivos.flatMap((o, i) => (eu.revelados.includes(o.id) ? [] : [i]));
  return ['reativar', fechados.find((i) => ok[i]) ?? fechados[0]];
}

/** Elyndris e Zyrakianos decidem com os votos ainda fechados. */
function decidirSeparar(v: VisaoJogo, estilo: Estilo, sorteio: () => number): Jogada {
  const quer = interesse(v, v.projetoEmVotacao!) > 0;
  const outros = Object.keys(v.jogadores).filter((j) => j !== v.meuId);
  let jogada: Jogada | null = null;
  if (estilo === 'aleatorio') {
    if (sorteio() < 0.5) jogada = ['separar', outros[Math.floor(sorteio() * outros.length)]];
  } else if (v.eu!.raca === 'zyrakianos') {
    const voto = v.meuVoto!.valor;
    if (quer ? voto >= 5 : estilo === 'opositor' && voto <= -7) jogada = ['separar'];
  } else if (quer && v.propositor !== v.meuId) {
    // Quem pautou o Projeto provavelmente votou a favor.
    jogada = ['separar', v.propositor];
  }
  return comReativacao(v, estilo, jogada, ['naoSeparar']);
}

export function decidir(etapa: string, v: VisaoJogo, estilo: Estilo, sorteio: () => number): Jogada {
  const qualquer = (n: number) => Math.floor(sorteio() * n);
  const eu = v.eu!;
  switch (etapa) {
    case 'raca':
      return ['escolherRaca', qualquer(eu.opcoesRaca.length)];
    case 'pautar': {
      if (eu.troca) {
        const outros = eu.objetivos.filter((o) => o.id !== eu.troca!.sai);
        const nota = (o: (typeof eu.objetivos)[number]) =>
          objetivosCumpridos([...outros, o], v.aprovados).filter(Boolean).length;
        return ['escolherObjetivo', melhor(eu.troca.opcoes, nota)];
      }
      if (v.comHabilidades && eu.raca === 'thal-kori' && !eu.habilidadeUsada) {
        // Troca um Objetivo cujo Projeto já foi rejeitado.
        const perdido = eu.objetivos.findIndex(
          (o) => !eu.revelados.includes(o.id) && o.tipo === 'especifico' && v.descarteProjetos.includes(o.projeto),
        );
        if (perdido >= 0) return ['trocarObjetivo', perdido];
      }
      return ['pautar', estilo === 'aleatorio' ? qualquer(v.pauta.length) : melhor(v.pauta, (p) => interesse(v, p))];
    }
    case 'votar': {
      const { mao } = eu;
      if (estilo === 'aleatorio') return ['votar', qualquer(mao.length)];
      if (interesse(v, v.projetoEmVotacao!) > 0) return ['votar', melhor(mao, (c) => c.valor)];
      return ['votar', melhor(mao, (c) => (estilo === 'opositor' ? -c.valor : -Math.abs(c.valor)))];
    }
    case 'espiar': {
      if (eu.espiada) return ['fecharEspiada'];
      const outros = Object.keys(v.jogadores).filter((j) => j !== v.meuId);
      return ['espiar', outros[qualquer(outros.length)]];
    }
    case 'separar':
      return decidirSeparar(v, estilo, sorteio);
    case 'habilidade':
      return decidirHabilidade(v, estilo, sorteio);
    default:
      return ['encerrarTurno'];
  }
}
