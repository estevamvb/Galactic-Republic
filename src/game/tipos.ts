/** Tipos do domínio. Nada aqui depende de React ou de boardgame.io. */

export type JogadorId = string;
export type Categoria = 'militar' | 'economia' | 'ciencia' | 'social';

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
  habilidade: string;
  /** Permanentes não são gastas. */
  permanente?: boolean;
}

/** Voto já revelado. O valor pode mudar por habilidade; a carta física é a mesma. */
export interface VotoNaMesa {
  carta: CartaVoto;
  valor: number;
  /** Preenchido só em voto separado para valer o dobro, que todos sabem de quem é. */
  dono?: JogadorId;
}

export interface Efeito {
  jogador: JogadorId;
  texto: string;
  /** Jogador citado no fim do texto. */
  alvo?: JogadorId;
}

export interface Jogador {
  /** Oferecidas na preparação; vazio depois da escolha. */
  opcoesRaca: string[];
  raca: string | null;
  objetivos: Objetivo[];
  mao: CartaVoto[];
  habilidadeUsada: boolean;
  /** Ids dos Objetivos abertos para reativar a habilidade. */
  revelados: string[];
  /** Thal'Kori: troca em andamento. */
  troca: { sai: string; opcoes: Objetivo[] } | null;
  /** Nymorianos: voto que está sendo espiado. */
  espiada: { alvo: JogadorId; valor: number } | null;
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
  /** Auraliths: a votação não valeu e o Projeto voltou ao baralho. */
  anulada: boolean;
  efeitos: Efeito[];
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
  comHabilidades: boolean;
  segredo: {
    baralhoVotos: CartaVoto[];
    /** O índice 0 é o topo. */
    baralhoProjetos: string[];
    /** Objetivos que sobraram da distribuição, dos dois tipos, em um só baralho. */
    baralhoObjetivos: Objetivo[];
    /** Votos virados para baixo na votação atual. */
    votos: Record<JogadorId, CartaVoto>;
    /** Projetos em avaliação e quem os vê. */
    pauta: string[];
    pautaDe: JogadorId | null;
  };
  jogadores: Record<JogadorId, Jogador>;
  descarteVotos: CartaVoto[];
  descarteProjetos: string[];
  aprovados: string[];
  projetoEmVotacao: string | null;
  /** Votos separados antes de embaralhar e quantas vezes cada um dobra. */
  separados: Record<JogadorId, number>;
  /** Votos revelados, enquanto as habilidades são resolvidas. */
  mesa: VotoNaMesa[];
  /** Quem ainda pode usar habilidade nesta votação, na ordem de decisão. */
  fila: JogadorId[];
  efeitos: Efeito[];
  jaReembaralhou: boolean;
  historico: Votacao[];
  resultado: Resultado | null;
}

/** O que um jogador pode ver. É o único formato que a interface e os bots recebem. */
export interface VisaoJogo {
  comHabilidades: boolean;
  meuId: JogadorId | null;
  /** Jogador da vez. */
  propositor: JogadorId;
  eu: Jogador | null;
  /** Voto que o próprio jogador já depositou. */
  meuVoto: CartaVoto | null;
  /** Projetos em avaliação; só quem está escolhendo recebe esta lista preenchida. */
  pauta: string[];
  jogadores: Record<
    JogadorId,
    {
      raca: string | null;
      cartasNaMao: number;
      jaVotou: boolean;
      jaEscolheuRaca: boolean;
      habilidadeUsada: boolean;
      objetivosRevelados: Objetivo[];
    }
  >;
  projetosNoBaralho: number;
  votosNoBaralho: number;
  descarteProjetos: string[];
  aprovados: string[];
  projetoEmVotacao: string | null;
  separados: Record<JogadorId, number>;
  mesa: VotoNaMesa[];
  fila: JogadorId[];
  efeitos: Efeito[];
  jaReembaralhou: boolean;
  historico: Votacao[];
  resultado: Resultado | null;
}
