import type { CartaVoto, Categoria, Objetivo, Projeto, Raca } from './tipos';

export const CATEGORIAS: Record<Categoria, string> = {
  militar: 'Militar',
  economia: 'Economia',
  ciencia: 'Ciência',
  social: 'Social',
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
  ['renda-universal', 'Lei da Garantia de Renda Universal', 'social'],
  ['conselho-popular', 'Conselho Popular Interplanetário', 'social'],
  ['tratado-de-paz', 'Tratado de Paz Intergalática', 'social'],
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

/** Textos das cartas do Protótipo V1, com as mudanças posteriores de Estevam (ver docs/regras.md). */
export const RACAS: Raca[] = [
  { id: 'terraqueos', nome: 'Terráqueos', habilidade: 'Altere uma carta de voto de Negativa para Positiva.' },
  { id: 'varkhianos', nome: 'Varkhianos', habilidade: 'Altere uma carta de voto de Positiva para Negativa.' },
  { id: 'elyndris', nome: 'Elyndris', habilidade: 'Dobre uma carta de voto adversária, escolhida entre as reveladas.' },
  {
    id: 'thal-kori',
    nome: "Thal'Kori",
    habilidade: 'Troque sem revelar, no seu turno, uma de suas cartas de Objetivo: saque 2 novas e escolha uma.',
  },
  { id: 'zyrakianos', nome: 'Zyrakianos', habilidade: 'Dobre uma carta de voto sua: separe-a antes de embaralhar.' },
  {
    id: 'odrak',
    nome: 'Odrak',
    habilidade: 'Descarte uma das cartas de voto reveladas e jogue no lugar uma carta da sua mão.',
  },
  {
    id: 'nymorianos',
    nome: 'Nymorianos',
    habilidade: 'Após uma carta de projeto ter sido selecionada para a votação, você pode descartar uma carta de voto de sua mão e sacar uma nova do deck de cartas de votos.',
    permanente: true,
  },
  {
    id: 'kheltari',
    nome: 'Kheltari',
    habilidade: 'Ao escolher um Projeto para votação, saque 4 cartas em vez de 2.',
    permanente: true,
  },
  {
    id: 'auraliths',
    nome: 'Auraliths',
    habilidade: 'Anule a votação após a revelação: o Projeto volta ao topo do baralho e os votos são descartados.',
  },
  {
    id: 'dravenn',
    nome: 'Dravenn',
    habilidade: 'Divida pela metade todas as cartas de voto adversárias (arredondado para baixo).',
  },
  {
    id: 'sythari',
    nome: 'Sythari',
    habilidade: 'Após a revelação, troque o Projeto: saque 2, escolha um novo e descarte o substituído.',
  },
  { id: 'morvaks', nome: 'Morvaks', habilidade: 'Descarte e remova da votação uma carta de voto revelada.' },
];

export const raca = (id: string | null) => RACAS.find((r) => r.id === id);
export const nomeRaca = (id: string | null) => raca(id)?.nome ?? '';
export const comSinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
