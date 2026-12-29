/** Liga as regras ao boardgame.io: fases, etapas do turno, jogadas e informação secreta. */
import type { Ctx, Game, LongFormMove, MoveFn } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { comSinal, OBJETIVOS_CATEGORIA, OBJETIVOS_ESPECIFICOS, PROJETOS, projeto as dadosProjeto, RACAS, VOTOS } from './cartas';
import { alvoValido, ANTES_DE_EMBARALHAR, APOS_REVELACAO, descreverMudanca, novoValor, podeAgir, temUso } from './habilidades';
import { apurar, REGRAS, verificarFim } from './regras';
import type { EstadoJogo, JogadorId, VisaoJogo } from './tipos';

type Embaralhar = <T>(cartas: T[]) => T[];

function comprarVoto(G: EstadoJogo, jogador: JogadorId, embaralhar: Embaralhar) {
  if (G.segredo.baralhoVotos.length === 0) {
    G.segredo.baralhoVotos = embaralhar(G.descarteVotos);
    G.descarteVotos = [];
  }
  const carta = G.segredo.baralhoVotos.shift();
  if (carta) G.jogadores[jogador]!.mao.push(carta);
}

/**
 * Com 1 carta no baralho de Projetos, o descarte volta uma única vez.
 * Devolve true quando não é mais possível abrir uma nova pauta.
 */
function reporProjetos(G: EstadoJogo, embaralhar: Embaralhar): boolean {
  if (G.segredo.baralhoProjetos.length > 1) return false;
  if (G.jaReembaralhou) return true;
  G.jaReembaralhou = true;
  G.segredo.baralhoProjetos = embaralhar([...G.segredo.baralhoProjetos, ...G.descarteProjetos]);
  G.descarteProjetos = [];
  return G.segredo.baralhoProjetos.length <= 1;
}

/**
 * Kheltari e Sythari: saca até `quantos` Projetos. Se faltarem cartas e o baralho ainda
 * não foi reembaralhado, o descarte volta agora e completa o saque.
 */
function sacarProjetos(G: EstadoJogo, quantos: number, embaralhar: Embaralhar): string[] {
  const saque = G.segredo.baralhoProjetos.splice(0, quantos);
  if (saque.length < quantos && !G.jaReembaralhou && G.descarteProjetos.length > 0) {
    G.jaReembaralhou = true;
    G.segredo.baralhoProjetos = embaralhar(G.descarteProjetos);
    G.descarteProjetos = [];
    saque.push(...G.segredo.baralhoProjetos.splice(0, quantos - saque.length));
  }
  return saque;
}

const indiceValido = (i: unknown, lista: unknown[]): i is number =>
  Number.isInteger(i) && (i as number) >= 0 && (i as number) < lista.length;

const escolherRaca: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, indice: number) => {
  const jogador = G.jogadores[playerID]!;
  if (jogador.raca !== null || !indiceValido(indice, jogador.opcoesRaca)) return INVALID_MOVE;
  jogador.raca = jogador.opcoesRaca[indice]!;
  jogador.opcoesRaca = [];
  if (ctx.playOrder.some((j) => G.jogadores[j]!.raca === null)) return;

  const especificos = random.Shuffle(OBJETIVOS_ESPECIFICOS);
  const categorias = random.Shuffle(OBJETIVOS_CATEGORIA);
  for (const j of ctx.playOrder) {
    G.jogadores[j]!.objetivos = [
      ...especificos.splice(0, 2),
      ...categorias.splice(0, 1),
    ];
    for (let i = 0; i < REGRAS.cartasNaMao; i++) comprarVoto(G, j, random.Shuffle);
  }
  G.segredo.baralhoObjetivos = random.Shuffle([...especificos, ...categorias]);
  events.setPhase('sessao');
};

const ehPermutacao = (ordem: unknown, n: number): ordem is number[] =>
  Array.isArray(ordem) && ordem.length === n && new Set(ordem).size === n && ordem.every((i) => i >= 0 && i < n);

/** `ordem` arruma os Projetos preteridos, do topo para baixo. Só importa para os Kheltari. */
const pautar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, events }, indice: number, ordem?: number[]) => {
  const { segredo } = G;
  if (playerID !== ctx.currentPlayer || G.jogadores[playerID]!.troca) return INVALID_MOVE;
  if (!indiceValido(indice, segredo.pauta)) return INVALID_MOVE;
  const preteridos = segredo.pauta.filter((_, i) => i !== indice);
  if (ordem !== undefined && !ehPermutacao(ordem, preteridos.length)) return INVALID_MOVE;
  G.projetoEmVotacao = segredo.pauta[indice]!;
  segredo.baralhoProjetos.unshift(...(ordem ? ordem.map((i) => preteridos[i]!) : preteridos));
  segredo.pauta = [];
  segredo.pautaDe = null;
  events.setActivePlayers({ all: 'votar' });
};

const votar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, indice: number) => {
  const { mao } = G.jogadores[playerID]!;
  if (G.segredo.votos[playerID] || !indiceValido(indice, mao)) return INVALID_MOVE;
  G.segredo.votos[playerID] = mao.splice(indice, 1)[0]!;
  comprarVoto(G, playerID, random.Shuffle);
  if (ctx.playOrder.some((j) => !G.segredo.votos[j])) return;

  G.fila = ordemDeDecisao(G, ctx);
  avancarAntes(G, ctx, random.Shuffle, events);
};

/** Decide primeiro o jogador da vez, depois os demais em sentido horário. */
const ordemDeDecisao = (G: EstadoJogo, ctx: Ctx): JogadorId[] =>
  G.comHabilidades ? ctx.playOrder.map((_, i) => ctx.playOrder[(ctx.playOrderPos + i) % ctx.numPlayers]!) : [];

type Eventos = Parameters<MoveFn<EstadoJogo>>[0]['events'];

/** Habilidades usadas com os votos ainda fechados. Quando ninguém mais decide, revela. */
function avancarAntes(G: EstadoJogo, ctx: Ctx, embaralhar: Embaralhar, events: Eventos) {
  G.fila = G.fila.filter((id) => {
    const j = G.jogadores[id]!;
    return ANTES_DE_EMBARALHAR.includes(j.raca!) && podeAgir(j);
  });
  const vez = G.fila[0];
  if (vez === undefined) revelar(G, ctx, embaralhar, events);
  else events.setActivePlayers({ value: { [vez]: G.jogadores[vez]!.raca === 'nymorianos' ? 'espiar' : 'separar' } });
}

/** Embaralha e revela. Os votos separados ficam por último e valem o dobro. */
function revelar(G: EstadoJogo, ctx: Ctx, embaralhar: Embaralhar, events: Eventos) {
  const { votos } = G.segredo;
  const comuns = ctx.playOrder.filter((j) => !G.separados[j]).map((j) => votos[j]!);
  G.mesa = [
    ...embaralhar(comuns).map((carta) => ({ carta, valor: carta.valor })),
    ...Object.entries(G.separados).map(([dono, vezes]) => ({
      carta: votos[dono]!,
      valor: votos[dono]!.valor * 2 ** vezes,
      dono,
    })),
  ];
  G.separados = {};
  G.segredo.votos = {};
  G.fila = ordemDeDecisao(G, ctx);
  avancarFila(G, ctx, embaralhar, events);
}

/** Passa a vez a quem ainda pode usar habilidade ou, se não houver ninguém, apura. */
function avancarFila(G: EstadoJogo, ctx: Ctx, embaralhar: Embaralhar, events: Eventos) {
  G.fila = G.fila.filter((id) => {
    const j = G.jogadores[id]!;
    return APOS_REVELACAO.includes(j.raca!) && podeAgir(j) && temUso(j.raca!, G.mesa);
  });
  if (G.fila[0] !== undefined) events.setActivePlayers({ value: { [G.fila[0]]: 'habilidade' } });
  else concluir(G, ctx, embaralhar, events, false);
}

function concluir(G: EstadoJogo, ctx: Ctx, embaralhar: Embaralhar, events: Eventos, anulada: boolean) {
  const projeto = G.projetoEmVotacao!;
  const votos = G.mesa.map((v) => v.valor);
  const apuracao = apurar(projeto, votos, G.aprovados);
  if (anulada) {
    apuracao.aprovado = false;
    G.segredo.baralhoProjetos.unshift(projeto);
  } else {
    (apuracao.aprovado ? G.aprovados : G.descarteProjetos).push(projeto);
  }
  G.historico.push({
    turno: G.historico.length + 1,
    propositor: ctx.currentPlayer,
    projeto,
    votos,
    ...apuracao,
    anulada,
    efeitos: G.efeitos,
  });
  G.descarteVotos.push(...G.mesa.map((v) => v.carta));
  G.mesa = [];
  G.fila = [];
  G.efeitos = [];

  G.resultado = verificarFim(G, ctx.playOrder, false);
  if (!G.resultado && reporProjetos(G, embaralhar)) G.resultado = verificarFim(G, ctx.playOrder, true);
  if (!G.resultado) events.setActivePlayers({ all: 'apuracao' });
}

/** Nymorianos: escolhe de quem ver o voto. */
const espiar: MoveFn<EstadoJogo> = ({ G, playerID }, alvo: JogadorId) => {
  const voto = G.segredo.votos[alvo];
  if (!voto || alvo === playerID || G.jogadores[playerID]!.espiada) return INVALID_MOVE;
  G.jogadores[playerID]!.espiada = { alvo, valor: voto.valor };
};

const fecharEspiada: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }) => {
  if (!G.jogadores[playerID]!.espiada) return INVALID_MOVE;
  G.jogadores[playerID]!.espiada = null;
  G.fila.shift();
  avancarAntes(G, ctx, random.Shuffle, events);
};

/** Elyndris separam o voto de um adversário; Zyrakianos, o próprio. Ele será revelado por último, em dobro. */
const separar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, alvo?: JogadorId) => {
  const j = G.jogadores[playerID]!;
  if (G.fila[0] !== playerID || j.habilidadeUsada) return INVALID_MOVE;
  const proprio = j.raca === 'zyrakianos';
  const dono = proprio ? playerID : alvo;
  if (dono === undefined || !G.segredo.votos[dono] || (!proprio && dono === playerID)) return INVALID_MOVE;
  j.habilidadeUsada = true;
  G.separados[dono] = (G.separados[dono] ?? 0) + 1;
  G.efeitos.push(
    proprio
      ? { jogador: playerID, texto: 'separou o próprio voto para valer o dobro' }
      : { jogador: playerID, texto: 'separou, para valer o dobro, o voto de', alvo: dono },
  );
  G.fila.shift();
  avancarAntes(G, ctx, random.Shuffle, events);
};

const naoSeparar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }) => {
  if (G.fila[0] !== playerID) return INVALID_MOVE;
  G.fila.shift();
  avancarAntes(G, ctx, random.Shuffle, events);
};

/**
 * Usa a habilidade depois da revelação. `alvos` são índices dos votos na mesa;
 * `daMao` é a carta que os Odrak jogam no lugar.
 */
const usarHabilidade: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, alvos: number[] = [], daMao?: number) => {
  const jogador = G.jogadores[playerID]!;
  const raca = jogador.raca!;
  if (G.fila[0] !== playerID || jogador.habilidadeUsada || G.segredo.pautaDe === playerID) return INVALID_MOVE;
  const registrar = (texto: string) => G.efeitos.push({ jogador: playerID, texto });

  if (raca === 'auraliths') {
    jogador.habilidadeUsada = true;
    registrar('anulou a votação');
    concluir(G, ctx, random.Shuffle, events, true);
    return;
  }
  if (raca === 'sythari') {
    jogador.habilidadeUsada = true;
    G.segredo.pauta = sacarProjetos(G, REGRAS.projetosPorPauta, random.Shuffle);
    G.segredo.pautaDe = playerID;
    return;
  }

  const variosAlvos = raca === 'dravenn';
  if (!Array.isArray(alvos) || alvos.length === 0 || (!variosAlvos && alvos.length > 1)) return INVALID_MOVE;
  if (new Set(alvos).size !== alvos.length) return INVALID_MOVE;
  if (alvos.some((i) => !indiceValido(i, G.mesa) || !alvoValido(raca, G.mesa[i]!))) return INVALID_MOVE;
  const alvo = G.mesa[alvos[0]!]!;

  if (raca === 'odrak') {
    if (!indiceValido(daMao, jogador.mao)) return INVALID_MOVE;
    const nova = jogador.mao.splice(daMao, 1)[0]!;
    G.descarteVotos.push(alvo.carta);
    registrar(`trocou ${comSinal(alvo.valor)} por ${comSinal(nova.valor)}`);
    G.mesa[alvos[0]!] = { carta: nova, valor: nova.valor };
    comprarVoto(G, playerID, random.Shuffle);
  } else if (raca === 'morvaks') {
    G.descarteVotos.push(alvo.carta);
    registrar(`removeu ${comSinal(alvo.valor)}`);
    G.mesa.splice(alvos[0]!, 1);
  } else {
    for (const i of alvos) {
      const voto = G.mesa[i]!;
      const depois = novoValor(raca, voto.valor);
      registrar(descreverMudanca(voto.valor, depois));
      voto.valor = depois;
    }
  }
  jogador.habilidadeUsada = true;
  G.fila.shift();
  avancarFila(G, ctx, random.Shuffle, events);
};

/** Sythari: escolhe o novo Projeto. O outro volta ao topo e o substituído vai para o descarte. */
const substituirProjeto: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }, indice: number) => {
  const { segredo } = G;
  if (segredo.pautaDe !== playerID || !indiceValido(indice, segredo.pauta)) return INVALID_MOVE;
  const antigo = G.projetoEmVotacao!;
  G.descarteProjetos.push(antigo);
  G.projetoEmVotacao = segredo.pauta[indice]!;
  segredo.baralhoProjetos.unshift(...segredo.pauta.filter((_, i) => i !== indice));
  segredo.pauta = [];
  segredo.pautaDe = null;
  G.efeitos.push({
    jogador: playerID,
    texto: `trocou ${dadosProjeto(antigo).nome} por ${dadosProjeto(G.projetoEmVotacao).nome}`,
  });
  G.fila.shift();
  avancarFila(G, ctx, random.Shuffle, events);
};

const passar: MoveFn<EstadoJogo> = ({ G, ctx, playerID, random, events }) => {
  if (G.fila[0] !== playerID || G.segredo.pautaDe === playerID) return INVALID_MOVE;
  G.fila.shift();
  avancarFila(G, ctx, random.Shuffle, events);
};

/** Abre um Objetivo a todos para recuperar a habilidade gasta. */
const reativar: MoveFn<EstadoJogo> = ({ G, playerID }, indice: number) => {
  const j = G.jogadores[playerID]!;
  if (!G.comHabilidades || !j.habilidadeUsada || j.troca) return INVALID_MOVE;
  // Sythari com a troca de Projeto aberta precisa terminá-la antes.
  if (G.fila[0] === playerID && G.segredo.pautaDe === playerID) return INVALID_MOVE;
  if (!indiceValido(indice, j.objetivos) || j.revelados.includes(j.objetivos[indice]!.id)) return INVALID_MOVE;
  j.revelados.push(j.objetivos[indice]!.id);
  j.habilidadeUsada = false;
};

/** Thal'Kori: separa um Objetivo secreto e saca 2 do baralho de Objetivos, que tem sempre 6 cartas ou mais. */
const trocarObjetivo: MoveFn<EstadoJogo> = ({ G, playerID }, indice: number) => {
  const j = G.jogadores[playerID]!;
  if (!G.comHabilidades || j.raca !== 'thal-kori' || j.habilidadeUsada || j.troca) return INVALID_MOVE;
  if (!indiceValido(indice, j.objetivos) || j.revelados.includes(j.objetivos[indice]!.id)) return INVALID_MOVE;
  const sai = j.objetivos[indice]!;
  j.habilidadeUsada = true;
  j.troca = { sai: sai.id, opcoes: G.segredo.baralhoObjetivos.splice(0, 2) };
};

const escolherObjetivo: MoveFn<EstadoJogo> = ({ G, playerID, random }, indice: number) => {
  const j = G.jogadores[playerID]!;
  if (!j.troca || !indiceValido(indice, j.troca.opcoes)) return INVALID_MOVE;
  const posicao = j.objetivos.findIndex((o) => o.id === j.troca!.sai);
  G.segredo.baralhoObjetivos.push(j.objetivos[posicao]!, j.troca.opcoes[1 - indice]!);
  j.objetivos[posicao] = j.troca.opcoes[indice]!;
  j.troca = null;
  G.segredo.baralhoObjetivos = random.Shuffle(G.segredo.baralhoObjetivos);
};

/** Qualquer jogador pode seguir depois de ver a apuração. */
const encerrarTurno: MoveFn<EstadoJogo> = ({ G, events }) => {
  G.projetoEmVotacao = null;
  events.endTurn();
};

/** Jogadas que tocam em segredos rodam só no master, e os argumentos não vão para o log dos outros. */
const secreta = (move: MoveFn<EstadoJogo>): LongFormMove<EstadoJogo> => ({ move, client: false, redact: true });

export function visaoDoJogador(G: EstadoJogo, atual: JogadorId, playerID: JogadorId | null | undefined): VisaoJogo {
  const { segredo, jogadores, ...publico } = G;
  const racasAbertas = Object.values(jogadores).every((j) => j.raca !== null);
  return {
    ...publico,
    meuId: playerID ?? null,
    propositor: atual,
    eu: (playerID != null && jogadores[playerID]) || null,
    meuVoto: (playerID != null && segredo.votos[playerID]) || null,
    pauta: playerID != null && playerID === segredo.pautaDe ? segredo.pauta : [],
    projetosNoBaralho: segredo.baralhoProjetos.length,
    votosNoBaralho: segredo.baralhoVotos.length,
    jogadores: Object.fromEntries(
      Object.entries(jogadores).map(([id, j]) => [
        id,
        {
          raca: racasAbertas ? j.raca : null,
          jaEscolheuRaca: j.raca !== null,
          cartasNaMao: j.mao.length,
          jaVotou: id in segredo.votos,
          habilidadeUsada: j.habilidadeUsada,
          objetivosRevelados: j.objetivos.filter((o) => j.revelados.includes(o.id)),
        },
      ]),
    ),
  };
}

export const criarJogo = ({ habilidades }: { habilidades: boolean }): Game<EstadoJogo> => ({
  name: 'republica-galatica',
  minPlayers: 2,
  maxPlayers: 6,
  disableUndo: true,

  setup: ({ ctx, random }) => {
    const racas = random.Shuffle(RACAS.map((r) => r.id));
    return {
      comHabilidades: habilidades,
      segredo: {
        baralhoVotos: random.Shuffle(VOTOS),
        baralhoProjetos: random.Shuffle(PROJETOS.map((p) => p.id)),
        baralhoObjetivos: [],
        votos: {},
        pauta: [],
        pautaDe: null,
      },
      jogadores: Object.fromEntries(
        ctx.playOrder.map((j) => [
          j,
          {
            opcoesRaca: racas.splice(0, 2),
            raca: null,
            objetivos: [],
            mao: [],
            habilidadeUsada: false,
            revelados: [],
            troca: null,
            espiada: null,
          },
        ]),
      ),
      descarteVotos: [],
      descarteProjetos: [],
      aprovados: [],
      projetoEmVotacao: null,
      separados: {},
      mesa: [],
      fila: [],
      efeitos: [],
      jaReembaralhou: false,
      historico: [],
      resultado: null,
    };
  },

  phases: {
    preparacao: {
      start: true,
      turn: { activePlayers: { all: 'raca' }, stages: { raca: { moves: { escolherRaca: secreta(escolherRaca) } } } },
    },
    sessao: {
      turn: {
        order: { first: () => 0, next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers },
        activePlayers: { currentPlayer: 'pautar' },
        onBegin: ({ G, ctx, random }) => {
          const kheltari = G.comHabilidades && G.jogadores[ctx.currentPlayer]!.raca === 'kheltari';
          const saque = kheltari ? REGRAS.projetosKheltari : REGRAS.projetosPorPauta;
          G.segredo.pauta = sacarProjetos(G, saque, random.Shuffle);
          G.segredo.pautaDe = ctx.currentPlayer;
        },
        stages: {
          pautar: {
            moves: {
              pautar: secreta(pautar),
              trocarObjetivo: secreta(trocarObjetivo),
              escolherObjetivo: secreta(escolherObjetivo),
              reativar: secreta(reativar),
            },
          },
          votar: { moves: { votar: secreta(votar) } },
          espiar: { moves: { espiar: secreta(espiar), fecharEspiada: secreta(fecharEspiada) } },
          separar: { moves: { separar: secreta(separar), naoSeparar: secreta(naoSeparar), reativar: secreta(reativar) } },
          habilidade: {
            moves: {
              usarHabilidade: secreta(usarHabilidade),
              substituirProjeto: secreta(substituirProjeto),
              reativar: secreta(reativar),
              passar: secreta(passar),
            },
          },
          apuracao: { moves: { encerrarTurno: secreta(encerrarTurno) } },
        },
      },
    },
  },

  endIf: ({ G }) => G.resultado ?? undefined,
  // O tipo de playerView na biblioteca é aberto; a interface lê o retorno como VisaoJogo.
  playerView: ({ G, ctx, playerID }) => visaoDoJogador(G, ctx.currentPlayer, playerID),
});
