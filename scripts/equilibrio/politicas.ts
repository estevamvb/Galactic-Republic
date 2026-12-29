/**
 * Bots da análise de equilíbrio. Decidem só com o que o jogador pode saber.
 *  - regra: regras fixas e rápidas, em três temperamentos (oposição sempre, metade das vezes, nunca).
 *  - calculista: para cada opção, imagina o que não vê, joga a partida até o fim muitas vezes
 *    e escolhe a opção que mais vence. Assim ninguém precisa dizer a ele como usar cada habilidade.
 */
import { projeto } from '../../src/game/cartas';
import { alvoValido, novoValor } from '../../src/game/habilidades';
import { bonusDe, objetivosCumpridos } from '../../src/game/regras';
import type { CartaVoto, JogadorId, Objetivo } from '../../src/game/tipos';
import type { Partida, Sorteio } from './motor';

export type Jogada = [string, ...any[]];
/** Uma opção pode ser uma sequência: reativar e depois usar. */
export type Opcao = Jogada[];
export interface Bot { decidir(p: Partida, j: JogadorId): Opcao }

const contar = (o: Objetivo[], aprovados: string[]) => {
  let n = 0;
  for (const ok of objetivosCumpridos(o, aprovados)) if (ok) n++;
  return n;
};

/** Positivo: a aprovação me serve. Negativo: serve a um Objetivo aberto de outro jogador. */
export function interesse(p: Partida, j: JogadorId, id: string): number {
  const { G } = p;
  const meus = G.jogadores[j]!.objetivos;
  const ganho = contar(meus, [...G.aprovados, id]) - contar(meus, G.aprovados);
  if (ganho > 0) return 2 * ganho;
  const alvo = projeto(id).bonusPara;
  if (!G.aprovados.includes(alvo) && meus.some((o) => o.tipo === 'especifico' && o.projeto === alvo)) return 1;
  for (const outro of p.ctx.playOrder) {
    if (outro === j) continue;
    const o = G.jogadores[outro]!;
    if (o.revelados.length === 0) continue;
    const abertos = o.objetivos.filter((x) => o.revelados.includes(x.id));
    if (contar(abertos, [...G.aprovados, id]) > contar(abertos, G.aprovados)) return -1;
  }
  return 0;
}

const melhor = <T>(l: T[], nota: (t: T) => number) => {
  let m = 0, n = -Infinity;
  l.forEach((x, i) => { const v = nota(x); if (v > n) { n = v; m = i; } });
  return m;
};
const soma = (l: number[]) => l.reduce((a, b) => a + b, 0);

/** Usos relevantes: maior e menor total possível e, para Odrak, a troca mais barata que vira o resultado. */
export function usos(p: Partida, j: JogadorId): { args: any[]; total: number }[] {
  const { G } = p;
  const eu = G.jogadores[j]!;
  const raca = eu.raca!;
  const v = G.mesa.map((m) => m.valor);
  const base = soma(v) + bonusDe(G.projetoEmVotacao!, G.aprovados);
  const alvos = G.mesa.flatMap((m, i) => (alvoValido(raca, m) ? [i] : []));
  let l: { args: any[]; total: number; carta?: number }[];
  if (raca === 'odrak') {
    l = alvos.flatMap((i) => eu.mao.map((c, k) => ({ args: [[i], k], total: base - v[i]! + c.valor, carta: Math.abs(c.valor) })));
  } else if (raca === 'morvaks') l = alvos.map((i) => ({ args: [[i]], total: base - v[i]! }));
  else if (raca === 'dravenn') {
    l = [(x: number) => x > 0, (x: number) => x < 0]
      .map((f) => v.flatMap((x, i) => (f(x) ? [i] : [])))
      .filter((a) => a.length > 0)
      .map((a) => ({ args: [a], total: base + soma(a.map((i) => novoValor(raca, v[i]!) - v[i]!)) }));
  } else l = alvos.map((i) => ({ args: [[i]], total: base - v[i]! + novoValor(raca, v[i]!) }));
  if (l.length <= 2) return l;
  const idx = new Set([melhor(l, (u) => u.total), melhor(l, (u) => -u.total)]);
  if (raca === 'odrak') {
    const vira = l.filter((u) => u.total > 0 !== base > 0);
    if (vira.length) idx.add(l.indexOf(vira[melhor(vira, (u) => -u.carta!)]!));
  }
  return [...idx].map((i) => l[i]!);
}

/** Abre primeiro um Objetivo já cumprido; senão, o de categoria, que diz menos. */
export function paraRevelar(p: Partida, j: JogadorId): number | null {
  const eu = p.G.jogadores[j]!;
  const ok = objetivosCumpridos(eu.objetivos, p.G.aprovados);
  const f = eu.objetivos.flatMap((o, i) => (eu.revelados.includes(o.id) ? [] : [i]));
  if (!f.length) return null;
  return f[melhor(f, (i) => (ok[i] ? 2 : 0) + (eu.objetivos[i]!.tipo === 'categoria' ? 1 : 0))]!;
}

export class BotRegra implements Bot {
  constructor(private oposicao: number) {}

  decidir(p: Partida, j: JogadorId): Opcao {
    const { G, sorteio } = p;
    const eu = G.jogadores[j]!;
    switch (p.etapa) {
      case 'pautar': {
        if (eu.troca) {
          const outros = eu.objetivos.filter((o) => o.id !== eu.troca!.sai);
          return [['escolherObjetivo', melhor(eu.troca.opcoes, (o) => this.chance(p, outros, o))]];
        }
        if (eu.raca === 'thal-kori' && !eu.habilidadeUsada) {
          const k = eu.objetivos.findIndex((o) => !eu.revelados.includes(o.id) && o.tipo === 'especifico' && G.descarteProjetos.includes(o.projeto));
          if (k >= 0) return [['trocarObjetivo', k]];
        }
        return [['pautar', melhor(G.segredo.pauta, (x) => interesse(p, j, x))]];
      }
      case 'votar': {
        const q = interesse(p, j, G.projetoEmVotacao!);
        const contra = q < 0 || (q === 0 && sorteio() < this.oposicao);
        if (eu.raca === 'nymorianos' && !eu.trocouVoto) {
          const k = melhor(eu.mao, (c) => (contra ? c.valor : -c.valor));
          // Não gasta uma carta boa só para trocar.
          if (contra ? eu.mao[k]!.valor < 7 : eu.mao[k]!.valor < 3) return [['trocarVoto', k]];
        }
        return [['votar', melhor(eu.mao, (c) => (q > 0 ? c.valor : contra ? -c.valor : -Math.abs(c.valor)))]];
      }
      case 'separar': {
        const q = interesse(p, j, G.projetoEmVotacao!);
        const v = G.segredo.votos[j]!.valor;
        if (q > 0 ? v >= 5 : v <= -7 && (q < 0 || sorteio() < this.oposicao)) return this.gastar(p, j, ['separar'], q) ?? [['naoSeparar']];
        return [['naoSeparar']];
      }
      case 'habilidade': {
        if (G.segredo.pautaDe === j) return [['substituirProjeto', melhor(G.segredo.pauta, (x) => interesse(p, j, x))]];
        const q = interesse(p, j, G.projetoEmVotacao!);
        const hoje = soma(G.mesa.map((m) => m.valor)) + bonusDe(G.projetoEmVotacao!, G.aprovados) > 0;
        const quer = q > 0;
        if (hoje === quer || (!quer && q === 0 && sorteio() >= this.oposicao)) return [['passar']];
        let jogada: Jogada | null = null;
        if (eu.raca === 'auraliths') jogada = ['usarHabilidade'];
        else if (eu.raca === 'sythari') jogada = quer ? null : ['usarHabilidade'];
        else {
          const u = usos(p, j).filter((x) => x.total > 0 === quer).at(-1);
          if (u) jogada = ['usarHabilidade', ...u.args];
        }
        return (jogada && this.gastar(p, j, jogada, q)) ?? [['passar']];
      }
      default: return [['encerrarTurno']];
    }
  }

  private gastar(p: Partida, j: JogadorId, jogada: Jogada, q: number): Opcao | null {
    if (!p.G.jogadores[j]!.habilidadeUsada) return [jogada];
    if (q < 2) return null;
    const k = paraRevelar(p, j);
    return k === null ? null : [['reativar', k], jogada];
  }

  private chance(p: Partida, outros: Objetivo[], o: Objetivo): number {
    const { G } = p;
    if (contar([...outros, o], G.aprovados) > contar(outros, G.aprovados)) return 9;
    if (o.tipo === 'categoria') return 3;
    return G.descarteProjetos.includes(o.projeto) ? (G.jaReembaralhou ? 0 : 1) : 2;
  }
}

function embaralhar<T>(l: T[], s: Sorteio): T[] {
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(s() * (i + 1)); const t = l[i]!; l[i] = l[k]!; l[k] = t; }
  return l;
}

/** Troca tudo o que o jogador não vê por uma versão sorteada e compatível com o que ele vê. */
export function imaginar(p: Partida, eu: JogadorId, s: Sorteio, regra: Bot): Partida {
  const m = p.copiar(s);
  const { G } = m;
  const outros: JogadorId[] = m.ctx.playOrder.filter((x: string) => x !== eu);
  const votos: CartaVoto[] = [...G.segredo.baralhoVotos];
  const jaVotaram = outros.filter((o) => G.segredo.votos[o]);
  for (const o of outros) {
    votos.push(...G.jogadores[o]!.mao);
    if (G.segredo.votos[o]) votos.push(G.segredo.votos[o]!);
  }
  embaralhar(votos, s);
  const esp: Objetivo[] = [], cat: Objetivo[] = [];
  const guarda = (o: Objetivo) => (o.tipo === 'especifico' ? esp : cat).push(o);
  G.segredo.baralhoObjetivos.forEach(guarda);
  for (const o of outros) for (const x of G.jogadores[o]!.objetivos) if (!G.jogadores[o]!.revelados.includes(x.id)) guarda(x);
  embaralhar(esp, s); embaralhar(cat, s);
  for (const o of outros) {
    const d = G.jogadores[o]!;
    d.mao = votos.splice(0, d.mao.length);
    d.objetivos = d.objetivos.map((x) => (d.revelados.includes(x.id) ? x : x.tipo === 'especifico' ? esp.pop()! : cat.pop()!));
  }
  // Quem já votou vota de novo, com a mão imaginada, conforme os interesses imaginados.
  if (jaVotaram.length) {
    const etapa = m.etapa; m.etapa = 'votar';
    for (const o of jaVotaram) {
      const d = G.jogadores[o]!;
      const trocou = d.trocouVoto; d.trocouVoto = true;
      const [[, k]] = regra.decidir(m, o) as [Jogada];
      d.trocouVoto = trocou;
      G.segredo.votos[o] = d.mao.splice(k, 1)[0]!;
      d.mao.push(votos.pop()!);
    }
    m.etapa = etapa;
  }
  G.segredo.baralhoVotos = votos;
  G.segredo.baralhoObjetivos = embaralhar([...esp, ...cat], s);
  embaralhar(G.segredo.baralhoProjetos, s);
  return m;
}

export function executar(p: Partida, j: JogadorId, o: Opcao) { for (const [nome, ...a] of o) p.jogar(j, nome, ...a); }

/** Faz a próxima decisão de quem estiver na vez. Os votos são simultâneos: todos decidem antes de votar. */
export function passo(p: Partida, bots: Record<JogadorId, Bot>, aoDecidir?: (j: JogadorId, o: Opcao) => void) {
  const agir = (j: JogadorId, o: Opcao) => { aoDecidir?.(j, o); executar(p, j, o); };
  if (p.etapa === 'votar') {
    const faltam: JogadorId[] = p.ctx.playOrder.filter((j: string) => !p.G.segredo.votos[j]);
    const decisoes = new Map<JogadorId, Opcao>();
    for (const j of faltam) {
      let d = bots[j]!.decidir(p, j);
      if (d[0]![0] === 'trocarVoto') { agir(j, d); d = bots[j]!.decidir(p, j); }
      decisoes.set(j, d);
    }
    for (const [j, d] of decisoes) agir(j, d);
  } else {
    const j = p.vez ?? p.ctx.currentPlayer;
    agir(j, p.etapa === 'apuracao' ? [['encerrarTurno']] : bots[j]!.decidir(p, j));
  }
}

const semente = (n: number): Sorteio => { let s = n >>> 0; return () => {
  s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export { semente as gerador };

export class BotCalculista implements Bot {
  constructor(private amostras: number, private regra: Bot) {}

  decidir(p: Partida, j: JogadorId): Opcao {
    const opcoes = this.opcoes(p, j);
    let o = this.escolher(p, j, opcoes);
    // Kheltari: escolhido o Projeto, escolhe a ordem dos preteridos.
    if (o[0]![0] === 'pautar' && p.G.segredo.pauta.length === 4) {
      const k = o[0]![1];
      o = this.escolher(p, j, [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((ordem) => [['pautar', k, ordem] as Jogada]));
    }
    return o;
  }

  private escolher(p: Partida, j: JogadorId, opcoes: Opcao[]): Opcao {
    if (opcoes.length === 1) return opcoes[0]!;
    const pontos = opcoes.map(() => 0);
    const bots = Object.fromEntries(p.ctx.playOrder.map((x: string) => [x, this.regra]));
    for (let a = 0; a < this.amostras; a++) {
      const s1 = Math.floor(p.sorteio() * 2 ** 32), s2 = Math.floor(p.sorteio() * 2 ** 32);
      const mundo = imaginar(p, j, semente(s1), this.regra);
      opcoes.forEach((o, i) => {
        const m = mundo.copiar(semente(s2));
        executar(m, j, o);
        while (!m.G.resultado) passo(m, bots);
        if (m.G.resultado.vencedor === j) pontos[i]!++;
        // Empate entre opções: prefere a que cumpre mais Objetivos.
        pontos[i]! += 0.05 * m.G.resultado.classificacao.find((c) => c.jogador === j)!.cumpridos;
      });
    }
    return opcoes[melhor(pontos, (x) => x)]!;
  }

  private opcoes(p: Partida, j: JogadorId): Opcao[] {
    const { G } = p;
    const eu = G.jogadores[j]!;
    const comUso = (nada: Jogada, l: Jogada[]): Opcao[] => {
      if (!eu.habilidadeUsada) return [[nada], ...l.map((x) => [x])];
      const k = paraRevelar(p, j);
      return k === null ? [[nada]] : [[nada], ...l.map((x) => [['reativar', k] as Jogada, x])];
    };
    switch (p.etapa) {
      case 'pautar': {
        if (eu.troca) return eu.troca.opcoes.map((_, i) => [['escolherObjetivo', i]]);
        const l: Opcao[] = G.segredo.pauta.map((_, i) => [['pautar', i]]);
        if (eu.raca === 'thal-kori') {
          const ok = objetivosCumpridos(eu.objetivos, G.aprovados);
          const troca = (i: number) => !eu.revelados.includes(eu.objetivos[i]!.id) && !ok[i];
          const abrir = eu.habilidadeUsada ? paraRevelar(p, j) : null;
          for (let i = 0; i < 3; i++) if (troca(i) && i !== abrir) {
            if (!eu.habilidadeUsada) l.push([['trocarObjetivo', i]]);
            else if (abrir !== null) l.push([['reativar', abrir], ['trocarObjetivo', i]]);
          }
        }
        return l;
      }
      case 'votar': {
        const l: Opcao[] = eu.mao.map((_, i) => [['votar', i]]);
        if (eu.raca === 'nymorianos' && !eu.trocouVoto) eu.mao.forEach((_, i) => l.push([['trocarVoto', i]]));
        return l;
      }
      case 'separar': return comUso(['naoSeparar'], [['separar']]);
      case 'habilidade':
        if (G.segredo.pautaDe === j) return G.segredo.pauta.map((_, i) => [['substituirProjeto', i]]);
        if (eu.raca === 'auraliths' || eu.raca === 'sythari') return comUso(['passar'], [['usarHabilidade']]);
        return comUso(['passar'], usos(p, j).map((u) => ['usarHabilidade', ...u.args]));
      default: return [[['encerrarTurno']]];
    }
  }
}
