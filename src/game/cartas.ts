import type { CartaVoto, Categoria, Objetivo, Projeto, Raca } from './tipos';

export const CATEGORIAS: Record<Categoria, string> = {
  militar: 'Militar',
  economia: 'Economia',
  ciencia: 'Ciência',
  diplomacia: 'Diplomacia',
};

/** Os bônus formam um ciclo: cada Projeto ajuda o seguinte, e o último ajuda o primeiro. */
const LISTA: [id: string, nome: string, categoria: Categoria][] = [
  ['exercito-cibernetico', 'Exército Cibernético', 'militar'],
  ['armada-espacial', 'Armada Espacial', 'militar'],
  ['base-de-comando', 'Base de Comando Interplanetária', 'militar'],
  ['ultraotimizacao', 'Ultraotimização de Mineração e Agricultura', 'economia'],
  ['fabricas-autonomas', 'Fábricas Autônomas', 'economia'],
  ['ia-monetaria', 'IA de Controle Monetário', 'economia'],
  ['terraformacao', 'Terraformação Severa', 'ciencia'],
  ['energia-infinita', 'Energia Infinita', 'ciencia'],
  ['teleporte', 'Teleporte', 'ciencia'],
  ['renda-universal', 'Lei da Garantia de Renda Universal', 'diplomacia'],
  ['conselho-popular', 'Conselho Popular Interplanetário', 'diplomacia'],
  ['tratado-de-paz', 'Tratado de Paz Intergalática', 'diplomacia'],
];

export const PROJETOS: Projeto[] = LISTA.map(([id, nome, categoria], i) => ({
  id,
  nome,
  categoria,
  bonusPara: LISTA[(i + 1) % LISTA.length]![0],
}));

const porId = new Map(PROJETOS.map((p) => [p.id, p]));

export function projeto(id: string): Projeto {
  const p = porId.get(id);
  if (!p) throw new Error(`Projeto desconhecido: ${id}`);
  return p;
}

/** 2 cópias de cada valor de -10 a +10, sem o zero: 40 cartas. */
export const VOTOS: CartaVoto[] = Array.from({ length: 10 }, (_, i) => i + 1).flatMap((n) =>
  [n, -n].flatMap((valor) => ['a', 'b'].map((copia) => ({ id: `voto${valor}${copia}`, valor }))),
);

export const OBJETIVOS_ESPECIFICOS: Objetivo[] = PROJETOS.map((p) => ({
  id: `obj-${p.id}`,
  tipo: 'especifico',
  projeto: p.id,
}));

/** 3 cópias por categoria: 12 cartas. */
export const OBJETIVOS_CATEGORIA: Objetivo[] = (Object.keys(CATEGORIAS) as Categoria[]).flatMap((categoria) =>
  [1, 2, 3].map((n) => ({ id: `obj-${categoria}-${n}`, tipo: 'categoria' as const, categoria })),
);

/** Habilidades ficam fora desta etapa: manual e cartas divergem em 6 raças. */
export const RACAS: Raca[] = [
  ['terraqueos', 'Terráqueos'],
  ['varkhianos', 'Varkhianos'],
  ['elyndris', 'Elyndris'],
  ['thal-kori', "Thal'Kori"],
  ['zyrakianos', 'Zyrakianos'],
  ['odrak', 'Odrak'],
  ['nymorianos', 'Nymorianos'],
  ['kheltari', 'Kheltari'],
  ['auraliths', 'Auraliths'],
  ['dravenn', 'Dravenn'],
  ['sythari', 'Sythari'],
  ['morvaks', 'Morvaks'],
].map(([id, nome]) => ({ id: id!, nome: nome! }));

export const nomeRaca = (id: string | null) => RACAS.find((r) => r.id === id)?.nome ?? '';
