/** Habilidades usadas depois da revelação dos votos. Funções puras sobre os votos na mesa. */
import { comSinal } from './cartas';
import type { Objetivo, VotoNaMesa } from './tipos';

/** Raças que agem com os votos na mesa, ainda fechados e antes de embaralhar. */
export const ANTES_DE_EMBARALHAR = ['nymorianos', 'zyrakianos'];

/** Raças que agem depois da revelação e antes do resultado. */
export const APOS_REVELACAO = [
  'terraqueos', 'varkhianos', 'elyndris', 'odrak', 'auraliths', 'dravenn', 'sythari', 'morvaks',
];

/** Quais votos a raça pode escolher como alvo. */
export function alvoValido(raca: string, voto: VotoNaMesa): boolean {
  if (raca === 'terraqueos') return voto.valor < 0;
  if (raca === 'varkhianos') return voto.valor > 0;
  return ['elyndris', 'odrak', 'dravenn', 'morvaks'].includes(raca);
}

export function temUso(raca: string, mesa: VotoNaMesa[]): boolean {
  if (raca === 'auraliths' || raca === 'sythari') return true;
  return mesa.some((voto) => alvoValido(raca, voto));
}

/** Muda o sinal, dobra ou divide um voto. Metade arredonda para baixo: 3 vira 1 e -3 vira -2. */
export function novoValor(raca: string, valor: number): number {
  switch (raca) {
    case 'terraqueos':
    case 'varkhianos':
      return -valor;
    case 'elyndris':
      return valor * 2;
    case 'dravenn':
      return Math.floor(valor / 2);
    default:
      return valor;
  }
}

export const descreverMudanca = (antes: number, depois: number) => `mudou ${comSinal(antes)} para ${comSinal(depois)}`;

/** Um jogador pode agir se a habilidade está ativa ou se ainda tem Objetivo a revelar para reativá-la. */
export function podeAgir(j: { habilidadeUsada: boolean; revelados: string[]; objetivos: Objetivo[] }): boolean {
  return !j.habilidadeUsada || j.objetivos.some((o) => !j.revelados.includes(o.id));
}
