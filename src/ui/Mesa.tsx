import { useState, useSyncExternalStore } from 'react';
import { nomeRaca, projeto } from '../game/cartas';
import { bonusDe, objetivosCumpridos } from '../game/regras';
import type { JogadorId, VisaoJogo } from '../game/tipos';
import { temPendencia, type Sessao } from '../sessao/sessaoLocal';
import { Carta, CartaDeVoto, CartaObjetivo, comSinal, imagem } from './Carta';
import { Final } from './Final';

export function Mesa({ sessao, aoSair, aoRepetir }: { sessao: Sessao; aoSair: () => void; aoRepetir: () => void }) {
  const foto = useSyncExternalStore(sessao.assinar, sessao.foto);
  /** Pessoa que está com o aparelho, quando há mais de uma. */
  const [comAparelho, setComAparelho] = useState<JogadorId | null>(null);
  if (!foto) return null;

  const { assentos } = sessao;
  const nome = (j: JogadorId) => assentos[Number(j)]!.nome;
  const humanos = assentos.flatMap((a, i) => (a.tipo === 'humano' ? [String(i)] : []));
  const sozinho = humanos.length === 1;
  const emApuracao = foto.etapa === 'apuracao';
  const deveAgir = emApuracao ? undefined : humanos.find((j) => temPendencia(foto, j));
  const eu = sozinho ? humanos[0]! : deveAgir;
  const passar = !sozinho && deveAgir !== undefined && deveAgir !== comAparelho;
  // Sem ninguém para agir, a tela é de todos: nenhuma carta secreta aparece.
  const v = foto.visoes[eu ?? humanos[0]!]!;
  const atual = foto.ctx.currentPlayer;

  if (foto.resultado) {
    return <Final resultado={foto.resultado} visao={v} nome={nome} aoRepetir={aoRepetir} aoSair={aoSair} />;
  }

  if (passar) {
    return (
      <main className="passagem">
        <h1>Passe o aparelho para {nome(deveAgir!)}</h1>
        <p>As cartas de {nome(deveAgir!)} aparecem na próxima tela.</p>
        <button className="principal" onClick={() => setComAparelho(deveAgir!)}>
          Sou {nome(deveAgir!)}
        </button>
      </main>
    );
  }

  const jogar = (jogada: string, indice?: number) => {
    sessao.jogar(eu ?? humanos[0]!, jogada, ...(indice === undefined ? [] : [indice]));
  };
  function seguir() {
    // A apuração é vista por todos: pede confirmação antes de mostrar segredos de novo.
    setComAparelho(null);
    jogar('encerrarTurno');
  }
  const faseRaca = foto.etapa === 'raca';

  return (
    <main className="mesa">
      <header className="topo">
        <strong>República Galática</strong>
        <span>{faseRaca ? 'Preparação' : `Turno ${v.historico.length + (emApuracao ? 0 : 1)}`}</span>
        <span>Projetos no baralho: {v.projetosNoBaralho}</span>
        <span>Rejeitados: {v.descarteProjetos.length}</span>
        <span>{v.jaReembaralhou ? 'Último baralho de Projetos' : 'O descarte ainda volta 1 vez'}</span>
        <button onClick={aoSair}>Sair</button>
      </header>

      <ul className="senadores" aria-label="Senadores">
        {assentos.map((a, i) => {
          const j = String(i);
          const s = v.jogadores[j]!;
          const preside = !faseRaca && j === atual;
          const situacao = faseRaca
            ? s.jaEscolheuRaca ? 'Raça escolhida' : 'Escolhendo raça'
            : foto.etapa === 'votar'
              ? s.jaVotou ? 'Votou' : 'Decidindo o voto'
              : preside ? 'Preside a sessão' : 'Aguardando';
          return (
            <li key={j} className={preside ? 'preside' : ''}>
              {s.raca ? <img src={imagem('racas', s.raca)} alt="" /> : <span className="vazio" />}
              <div>
                <strong>{a.nome}</strong>
                <span>{nomeRaca(s.raca)}</span>
                <span className={s.jaVotou ? 'votou' : ''}>{situacao}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="plenario" aria-live="polite">
        {faseRaca && <EscolhaDeRaca v={v} podeAgir={eu !== undefined && temPendencia(foto, eu)} jogar={jogar} />}
        {foto.etapa === 'pautar' &&
          (eu === atual ? (
            <>
              <h2>Escolha o Projeto que vai a votação</h2>
              <p>O outro volta ao topo do baralho e será visto pelo próximo senador.</p>
              <div className="fila">
                {v.pauta.map((id, i) => (
                  <Carta key={id} pasta="projetos" nome={id} alt={projeto(id).nome} classe="grande" aoClicar={() => jogar('pautar', i)} />
                ))}
              </div>
            </>
          ) : (
            <h2>{nome(atual)} está escolhendo o Projeto</h2>
          ))}
        {foto.etapa === 'votar' && <EmVotacao v={v} podeVotar={eu !== undefined && temPendencia(foto, eu)} />}
        {emApuracao && <Apuracao v={v} aoSeguir={seguir} />}
      </section>

      <section className="aprovados">
        <h2>Projetos aprovados</h2>
        {v.aprovados.length === 0 ? (
          <p>Nenhum ainda.</p>
        ) : (
          <div className="fila">
            {v.aprovados.map((id) => (
              <Carta key={id} pasta="projetos" nome={id} alt={projeto(id).nome} classe="pequena" />
            ))}
          </div>
        )}
      </section>

      {eu !== undefined && !faseRaca && (
        <section className="minha-area">
          <div>
            <h2>Seus Objetivos secretos</h2>
            <div className="fila">
              {v.eu!.objetivos.map((o, i) => (
                <CartaObjetivo key={o.id} objetivo={o} cumprido={objetivosCumpridos(v.eu!.objetivos, v.aprovados)[i]!} />
              ))}
            </div>
          </div>
          <div>
            <h2>Seus votos</h2>
            <div className="fila">
              {v.eu!.mao.map((c, i) => (
                <CartaDeVoto
                  key={c.id}
                  carta={c}
                  aoClicar={foto.etapa === 'votar' && temPendencia(foto, eu) ? () => jogar('votar', i) : undefined}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {v.historico.length > 0 && <Historico v={v} nome={nome} />}
    </main>
  );
}

function EscolhaDeRaca({ v, podeAgir, jogar }: { v: VisaoJogo; podeAgir: boolean; jogar: (m: string, i: number) => void }) {
  if (!podeAgir) return <h2>Os outros senadores estão escolhendo suas raças</h2>;
  return (
    <>
      <h2>Escolha a raça que você vai representar</h2>
      <p>Nesta etapa do protótipo as habilidades ainda não têm efeito.</p>
      <div className="fila">
        {v.eu!.opcoesRaca.map((id, i) => (
          <Carta key={id} pasta="racas" nome={id} alt={nomeRaca(id)} classe="grande" aoClicar={() => jogar('escolherRaca', i)} />
        ))}
      </div>
    </>
  );
}

function EmVotacao({ v, podeVotar }: { v: VisaoJogo; podeVotar: boolean }) {
  const id = v.projetoEmVotacao!;
  const bonus = bonusDe(id, v.aprovados);
  const votantes = Object.values(v.jogadores);
  return (
    <div className="votacao">
      <Carta pasta="projetos" nome={id} alt={projeto(id).nome} classe="grande" />
      <div>
        <h2>Em votação: {projeto(id).nome}</h2>
        <p>
          {bonus > 0
            ? `Um Projeto já aprovado dá ${comSinal(bonus)} a esta votação.`
            : 'Nenhum Projeto aprovado dá bônus a esta votação.'}
        </p>
        <div className="fila">
          {votantes.map((s, i) => (
            <Carta key={i} pasta="versos" nome="voto" alt={s.jaVotou ? 'Voto depositado' : 'Voto pendente'} classe={`mini ${s.jaVotou ? '' : 'pendente'}`} />
          ))}
        </div>
        <p className="chamada">
          {podeVotar ? 'Escolha uma das suas cartas de voto.' : `${votantes.filter((s) => s.jaVotou).length} de ${votantes.length} votos na urna.`}
        </p>
      </div>
    </div>
  );
}

function Apuracao({ v, aoSeguir }: { v: VisaoJogo; aoSeguir: () => void }) {
  const r = v.historico.at(-1)!;
  return (
    <div className="votacao">
      <Carta pasta="projetos" nome={r.projeto} alt={projeto(r.projeto).nome} classe="grande" />
      <div>
        <h2>{projeto(r.projeto).nome}</h2>
        <Votos votos={r.votos} />
        <p className={`veredito ${r.aprovado ? 'sim' : 'nao'}`}>
          <strong>{comSinal(r.total)}</strong> {r.aprovado ? 'Aprovado' : 'Rejeitado'}
        </p>
        {r.bonus > 0 && <p>O total inclui {comSinal(r.bonus)} de bônus.</p>}
        <button className="principal" onClick={aoSeguir}>
          Próximo turno
        </button>
      </div>
    </div>
  );
}

export function Votos({ votos }: { votos: number[] }) {
  return (
    <div className="fila">
      {votos.map((valor, i) => (
        <div key={i} className="revelar" style={{ animationDelay: `${i * 180}ms` }}>
          <Carta pasta="votos" nome={valor} alt={`Voto ${comSinal(valor)}`} classe="mini" />
        </div>
      ))}
    </div>
  );
}

export function Historico({ v, nome }: { v: VisaoJogo; nome: (j: JogadorId) => string }) {
  return (
    <details className="historico">
      <summary>Histórico de votações ({v.historico.length})</summary>
      <ol>
        {v.historico.map((r) => (
          <li key={r.turno}>
            <strong>{projeto(r.projeto).nome}</strong>, pautado por {nome(r.propositor)}: {r.votos.map(comSinal).join(', ')}
            {r.bonus > 0 && `, bônus ${comSinal(r.bonus)}`}. Total {comSinal(r.total)},{' '}
            <span className={r.aprovado ? 'sim' : 'nao'}>{r.aprovado ? 'aprovado' : 'rejeitado'}</span>.
          </li>
        ))}
      </ol>
    </details>
  );
}
