/**
 * Joga um lote e grava uma linha JSON por partida.
 * Uso (depois de empacotar, ver README desta pasta):
 *   node rodar.mjs saida.jsonl partidas jogadores bots semente [controle]
 * bots: um só ("calc40", "regra1", "regra0.5", "regra0") ou um por assento, separados por vírgula.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { RACAS } from '../../src/game/cartas';
import { objetivosCumpridos } from '../../src/game/regras';
import { CONTROLE, Partida } from './motor';
import { type Bot, BotCalculista, BotRegra, gerador, passo } from './politicas';

const criarBot = (nome: string): Bot => {
  if (nome.startsWith('calc')) return new BotCalculista(Number(nome.slice(4)), new BotRegra(Number(process.env.OPOSICAO ?? 1)));
  return new BotRegra(Number(nome.slice(5)));
};

function jogar(n: number, nomes: string[], semente: number, controle: boolean) {
  const s = gerador(semente);
  const racas = RACAS.map((r) => r.id);
  for (let i = racas.length - 1; i > 0; i--) { const k = Math.floor(s() * (i + 1)); [racas[i], racas[k]] = [racas[k]!, racas[i]!]; }
  const mesa = racas.slice(0, n);
  if (controle) mesa[semente % n] = CONTROLE;
  const giro = Math.floor(s() * n);
  const bot = mesa.map((_, i) => nomes[(i + giro) % nomes.length]!);
  const bots = Object.fromEntries(bot.map((b, i) => [String(i), criarBot(b)]));
  const p = Partida.nova(mesa, s);
  const usos = mesa.map(() => 0), oportunidades = mesa.map(() => 0), abertos = mesa.map(() => 0);
  /** Thal'Kori: trocas feitas e trocas por um Objetivo que já estava cumprido. */
  let trocas = 0, trocasProntas = 0;
  while (!p.G.resultado) passo(p, bots, (j, o) => {
    if (p.etapa === 'habilidade' || p.etapa === 'separar') oportunidades[+j]!++;
    for (const [nome, k] of o) {
      if (nome === 'escolherObjetivo') {
        const eu = p.G.jogadores[j]!;
        const antes = eu.objetivos.filter((x) => x.id !== eu.troca!.sai);
        const n = (l: typeof antes) => objetivosCumpridos(l, p.G.aprovados).filter(Boolean).length;
        trocas++;
        if (n([...antes, eu.troca!.opcoes[k]!]) > n(antes)) trocasProntas++;
      }
      if (['usarHabilidade', 'separar', 'trocarObjetivo', 'trocarVoto'].includes(nome)) usos[+j]!++;
      if (nome === 'reativar') abertos[+j]!++;
    }
  });
  const r = p.G.resultado;
  const [a, b] = r.classificacao;
  return {
    s: semente, racas: mesa, bots: bot, v: +r.vencedor, fim: r.motivo === 'objetivos' ? 1 : 0,
    pos: a!.cumpridos === b!.cumpridos && a!.especificosCumpridos === b!.especificosCumpridos ? 1 : 0,
    turnos: p.G.historico.length, aprov: p.G.aprovados.length,
    obj: mesa.map((_, i) => r.classificacao.find((c) => +c.jogador === i)!.cumpridos), usos, oportunidades, abertos, trocas, trocasProntas,
  };
}

if (isMainThread) {
  const [saida, partidas, n, bots, semente = '1', controle] = process.argv.slice(2) as string[];
  writeFileSync(saida!, '');
  const w = availableParallelism();
  for (let i = 0; i < w; i++) {
    const t = new Worker(new URL(import.meta.url), { workerData: { i, w, saida, partidas: +partidas!, n: +n!, bots: bots!.split(','), semente: +semente, controle: controle === 'controle' } });
    t.on('error', (e) => { console.error(e); process.exit(1); });
  }
} else {
  const d = workerData;
  let linhas: string[] = [];
  const grava = () => { if (linhas.length) appendFileSync(d.saida, linhas.join('\n') + '\n'); linhas = []; };
  for (let k = d.i; k < d.partidas; k += d.w) {
    linhas.push(JSON.stringify(jogar(d.n, d.bots, d.semente * 1_000_003 + k, d.controle)));
    if (linhas.length >= 50) grava();
  }
  grava();
}
