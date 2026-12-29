import { describe, expect, it } from 'vitest';
import { OBJETIVOS_CATEGORIA, OBJETIVOS_ESPECIFICOS, PROJETOS, RACAS, VOTOS } from '../src/game/cartas';
import { apurar, classificar, objetivosCumpridos } from '../src/game/regras';
import type { Categoria, Objetivo } from '../src/game/tipos';

const esp = (projeto: string): Objetivo => ({ id: projeto, tipo: 'especifico', projeto });
const cat = (categoria: Categoria): Objetivo => ({ id: categoria, tipo: 'categoria', categoria });

describe('componentes', () => {
  it('tem as quantidades do protótipo V1', () => {
    expect([VOTOS, PROJETOS, OBJETIVOS_ESPECIFICOS, OBJETIVOS_CATEGORIA, RACAS].map((c) => c.length)).toEqual([
      40, 12, 12, 12, 12,
    ]);
    expect(new Set(VOTOS.map((v) => v.id)).size).toBe(40);
    expect(VOTOS.reduce((s, v) => s + v.valor, 0)).toBe(0);
  });
  it('cada Projeto recebe bônus de exatamente um outro', () => {
    expect(new Set(PROJETOS.map((p) => p.bonusPara)).size).toBe(12);
  });
});

describe('apuração', () => {
  it('reproduz o exemplo do manual: -3 com +5 aprova a Armada Espacial', () => {
    expect(apurar('armada-espacial', [7, -4, 2, -8], ['exercito-cibernetico'])).toEqual({
      bonus: 5,
      total: 2,
      aprovado: true,
    });
    expect(apurar('armada-espacial', [7, -4, 2, -8], []).aprovado).toBe(false);
  });
  it('rejeita soma zero', () => expect(apurar('teleporte', [4, -4], []).aprovado).toBe(false));
});

describe('objetivos', () => {
  const objetivos = [esp('exercito-cibernetico'), esp('conselho-popular'), cat('militar')];
  it('um Projeto não cumpre dois Objetivos do mesmo jogador', () => {
    expect(objetivosCumpridos(objetivos, ['exercito-cibernetico'])).toEqual([true, false, false]);
    expect(objetivosCumpridos(objetivos, ['exercito-cibernetico', 'armada-espacial'])).toEqual([true, false, true]);
  });
  it('dois Objetivos da mesma categoria pedem dois Projetos', () => {
    const dois = [cat('ciencia'), cat('ciencia')];
    expect(objetivosCumpridos(dois, ['teleporte'])).toEqual([true, false]);
    expect(objetivosCumpridos(dois, ['teleporte', 'terraformacao'])).toEqual([true, true]);
  });
});

describe('desempate', () => {
  const ordem = ['0', '1', '2'];
  it('prefere quem tem mais específicos', () => {
    const j = { '0': { objetivos: [esp('teleporte')] }, '1': { objetivos: [cat('ciencia')] }, '2': { objetivos: [] } };
    expect(classificar(j, ordem, ['teleporte'])[0]!.jogador).toBe('0');
  });
  it('persistindo, prefere o mais distante do jogador inicial', () => {
    const j = { '0': { objetivos: [] }, '1': { objetivos: [] }, '2': { objetivos: [] } };
    expect(classificar(j, ordem, []).map((c) => c.jogador)).toEqual(['2', '1', '0']);
  });
});
