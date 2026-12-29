/** Tipos do domínio. Nada aqui depende de React ou de boardgame.io. */

export type JogadorId = string;
export type Categoria = 'militar' | 'economia' | 'ciencia' | 'diplomacia';

export interface Projeto {
  id: string;
  nome: string;
  categoria: Categoria;
  /** Projeto que recebe +5 enquanto este estiver aprovado. */
  bonusPara: string;
}

export type Objetivo =
  | { id: string; tipo: 'especifico'; projeto: string }
  | { id: string; tipo: 'categoria'; categoria: Categoria };

export interface CartaVoto {
  id: string;
  valor: number;
}

export interface Raca {
  id: string;
  nome: string;
}

export interface Jogador {
  /** Oferecidas na preparação; vazio depois da escolha. */
  opcoesRaca: string[];
  raca: string | null;
  objetivos: Objetivo[];
  mao: CartaVoto[];
}

export interface Votacao {
  turno: number;
  propositor: JogadorId;
  projeto: string;
  /** Valores em ordem embaralhada: não revelam quem votou. */
  votos: number[];
  bonus: number;
  total: number;
  aprovado: boolean;
}

export interface Classificacao {
  jogador: JogadorId;
  cumpridos: number;
  especificosCumpridos: number;
}

export interface Resultado {
  vencedor: JogadorId;
  motivo: 'objetivos' | 'baralho-esgotado';
  /** Mais de um jogador completou os 3 Objetivos na mesma votação. */
  vitoriaSimultanea: boolean;
  classificacao: Classificacao[];
  /** Abertos a todos no fim da partida. */
  objetivos: Record<JogadorId, Objetivo[]>;
}

/** Estado completo da partida. Só o "master" o enxerga inteiro. */
export interface EstadoJogo {
  segredo: {
    baralhoVotos: CartaVoto[];
    /** O índice 0 é o topo. */
    baralhoProjetos: string[];
    baralhoEspecificos: Objetivo[];
    baralhoCategorias: Objetivo[];
    /** Votos virados para baixo na votação atual. */
    votos: Record<JogadorId, CartaVoto>;
    /** Os 2 Projetos que o jogador da vez está avaliando. */
    pauta: string[];
  };
  jogadores: Record<JogadorId, Jogador>;
  descarteVotos: CartaVoto[];
  descarteProjetos: string[];
  aprovados: string[];
  projetoEmVotacao: string | null;
  jaReembaralhou: boolean;
  historico: Votacao[];
  resultado: Resultado | null;
}

/** O que um jogador pode ver. É o único formato que a interface e os bots recebem. */
export interface VisaoJogo {
  eu: Jogador | null;
  /** Projetos em avaliação; só o jogador da vez recebe esta lista preenchida. */
  pauta: string[];
  jogadores: Record<JogadorId, { raca: string | null; cartasNaMao: number; jaVotou: boolean; jaEscolheuRaca: boolean }>;
  projetosNoBaralho: number;
  votosNoBaralho: number;
  descarteProjetos: string[];
  aprovados: string[];
  projetoEmVotacao: string | null;
  jaReembaralhou: boolean;
  historico: Votacao[];
  resultado: Resultado | null;
}
