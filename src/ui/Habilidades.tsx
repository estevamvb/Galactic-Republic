/** Telas das habilidades de raça: espiar, agir após a revelação, ordenar Projetos e trocar Objetivo. */
import { useState } from 'react';
import { comSinal, projeto, raca } from '../game/cartas';
import { alvoValido, novoValor } from '../game/habilidades';
import { apurar } from '../game/regras';
import type { Efeito, JogadorId, VisaoJogo } from '../game/tipos';
import { Carta, CartaDeVoto, CartaObjetivo } from './Carta';

type Jogar = (jogada: string, ...args: unknown[]) => void;
type Nome = (j: JogadorId) => string;

const INSTRUCAO: Record<string, string> = {
  terraqueos: 'Escolha um voto negativo para virar positivo.',
  varkhianos: 'Escolha um voto positivo para virar negativo.',
  odrak: 'Escolha o voto que sai e depois a carta da sua mão que entra.',
  morvaks: 'Escolha o voto que sai da votação.',
  dravenn: 'Marque os votos que você declara adversários. Cada um cai pela metade, arredondado para baixo.',
  auraliths: 'Você pode anular esta votação. O Projeto volta ao topo do baralho.',
  sythari: 'Você pode descartar este Projeto, sacar 2 e escolher outro para receber estes votos.',
};

export function Efeitos({ efeitos, nome }: { efeitos: Efeito[]; nome: Nome }) {
  if (efeitos.length === 0) return null;
  return (
    <ul className="efeitos">
      {efeitos.map((e, i) => (
        <li key={i}>
          {nome(e.jogador)} {e.texto}
          {e.alvo !== undefined && ` ${nome(e.alvo)}`}.
        </li>
      ))}
    </ul>
  );
}

/** Votos revelados, enquanto as raças decidem se agem. */
export function Janela({ v, souEu, nome, jogar }: { v: VisaoJogo; souEu: boolean; nome: Nome; jogar: Jogar }) {
  const [marcados, setMarcados] = useState<number[]>([]);
  const id = v.projetoEmVotacao!;
  const { total, bonus, aprovado } = apurar(id, v.mesa.map((m) => m.valor), v.aprovados);
  const eu = v.eu!;
  const minhaRaca = raca(eu.raca)!;
  const ativa = souEu && !eu.habilidadeUsada;
  const escolhendoProjeto = souEu && v.pauta.length > 0;

  function tocar(i: number) {
    if (minhaRaca.id === 'dravenn') setMarcados(marcados.includes(i) ? marcados.filter((m) => m !== i) : [...marcados, i]);
    else if (minhaRaca.id === 'odrak') setMarcados([i]);
    else jogar('usarHabilidade', [i]);
  }

  if (escolhendoProjeto) {
    return (
      <>
        <h2>Escolha o novo Projeto</h2>
        <p>Os votos somam {comSinal(total - bonus)} sem contar bônus. O Projeto não escolhido volta ao topo do baralho.</p>
        <div className="fila">
          {v.pauta.map((p, i) => (
            <Carta key={p} pasta="projetos" nome={p} alt={projeto(p).nome} classe="grande" aoClicar={() => jogar('substituirProjeto', i)} />
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="votacao">
      <Carta pasta="projetos" nome={id} alt={projeto(id).nome} classe="grande" />
      <div>
        <h2>Votos revelados: {projeto(id).nome}</h2>
        <div className="fila">
          {v.mesa.map((m, i) => {
            const mudou = m.valor !== m.carta.valor;
            const alvo = ativa && alvoValido(minhaRaca.id, m);
            return (
              <Carta
                key={m.carta.id}
                pasta="votos"
                nome={m.carta.valor}
                alt={`Voto ${comSinal(m.carta.valor)}${mudou ? `, agora ${comSinal(m.valor)}` : ''}${m.dono ? `, separado, de ${nome(m.dono)}` : ''}`}
                classe={`mini ${marcados.includes(i) ? 'marcada' : ''}`}
                aoClicar={alvo ? () => tocar(i) : undefined}
              >
                {(mudou || marcados.includes(i)) && (
                  <span className="valor-novo">
                    {comSinal(marcados.includes(i) && minhaRaca.id === 'dravenn' ? novoValor('dravenn', m.valor) : m.valor)}
                  </span>
                )}
                {m.dono && <span className="selo aberto">{nome(m.dono)}</span>}
              </Carta>
            );
          })}
        </div>
        <p>
          Total parcial: <strong className={aprovado ? 'sim' : 'nao'}>{comSinal(total)}</strong>
          {bonus > 0 && ` (inclui ${comSinal(bonus)} de bônus)`}
        </p>
        <Efeitos efeitos={v.efeitos} nome={nome} />

        {!souEu && <p className="chamada">{nome(v.fila[0]!)} decide se usa a habilidade.</p>}
        {ativa && (
          <>
            <p className="chamada">{INSTRUCAO[minhaRaca.id]}</p>
            {minhaRaca.id === 'odrak' && marcados.length > 0 && (
              <div className="fila" aria-label="Sua mão">
                {eu.mao.map((c, i) => (
                  <CartaDeVoto key={c.id} carta={c} classe="mini" aoClicar={() => jogar('usarHabilidade', marcados, i)} />
                ))}
              </div>
            )}
          </>
        )}
        {souEu && eu.habilidadeUsada && <Reativar v={v} jogar={jogar} />}
        {souEu && (
          <div className="acoes">
            {ativa && minhaRaca.id === 'dravenn' && (
              <button className="principal" disabled={marcados.length === 0} onClick={() => jogar('usarHabilidade', marcados)}>
                Dividir votos marcados
              </button>
            )}
            {ativa && minhaRaca.id === 'auraliths' && (
              <button className="principal" onClick={() => jogar('usarHabilidade')}>
                Anular a votação
              </button>
            )}
            {ativa && minhaRaca.id === 'sythari' && (
              <button className="principal" onClick={() => jogar('usarHabilidade')}>
                Trocar o Projeto
              </button>
            )}
            <button onClick={() => jogar('passar')}>Não usar agora</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Oferece abrir um Objetivo para recuperar a habilidade gasta. */
export function Reativar({ v, jogar }: { v: VisaoJogo; jogar: Jogar }) {
  const eu = v.eu!;
  return (
    <details className="reativar">
      <summary>Revelar um Objetivo para reativar sua habilidade</summary>
      <p>Todos verão o Objetivo escolhido até o fim da partida.</p>
      <div className="fila">
        {eu.objetivos.map((o, i) =>
          eu.revelados.includes(o.id) ? null : (
            <CartaObjetivo key={o.id} objetivo={o} cumprido={false} aoClicar={() => jogar('reativar', i)} />
          ),
        )}
      </div>
    </details>
  );
}

/** Elyndris e Zyrakianos: separar um voto fechado para valer o dobro. */
export function Separar({ v, souEu, nome, jogar }: { v: VisaoJogo; souEu: boolean; nome: Nome; jogar: Jogar }) {
  if (!souEu) return <h2>{nome(v.fila[0]!)} decide se separa um voto</h2>;
  const eu = v.eu!;
  const proprio = eu.raca === 'zyrakianos';
  return (
    <>
      <h2>{proprio ? 'Separar o seu voto para valer o dobro?' : 'Separar o voto de um adversário para valer o dobro?'}</h2>
      <p>O voto separado é revelado depois dos outros, e todos saberão de quem ele é.</p>
      <p>Em votação: {projeto(v.projetoEmVotacao!).nome}</p>
      {v.meuVoto && <CartaDeVoto carta={v.meuVoto} />}
      <Efeitos efeitos={v.efeitos} nome={nome} />
      {eu.habilidadeUsada && <Reativar v={v} jogar={jogar} />}
      <div className="acoes">
        {!eu.habilidadeUsada &&
          (proprio ? (
            <button className="principal" onClick={() => jogar('separar')}>
              Separar meu voto
            </button>
          ) : (
            Object.keys(v.jogadores)
              .filter((j) => j !== v.meuId)
              .map((j) => (
                <button key={j} className="principal" onClick={() => jogar('separar', j)}>
                  {nome(j)}
                </button>
              ))
          ))}
        <button onClick={() => jogar('naoSeparar')}>Não usar agora</button>
      </div>
    </>
  );
}

export function Espiar({ v, souEu, nome, jogar }: { v: VisaoJogo; souEu: boolean; nome: Nome; jogar: Jogar }) {
  if (!souEu) return <h2>Os Nymorianos estão espiando um voto</h2>;
  const espiada = v.eu!.espiada;
  if (espiada) {
    return (
      <>
        <h2>Voto de {nome(espiada.alvo)}</h2>
        <Carta pasta="votos" nome={espiada.valor} alt={`Voto ${comSinal(espiada.valor)}`} />
        <button className="principal" onClick={() => jogar('fecharEspiada')}>
          Embaralhar e revelar os votos
        </button>
      </>
    );
  }
  return (
    <>
      <h2>De quem você quer ver o voto?</h2>
      <p>Só você verá a carta, antes de os votos serem embaralhados.</p>
      <div className="acoes">
        {Object.keys(v.jogadores)
          .filter((j) => j !== v.meuId)
          .map((j) => (
            <button key={j} onClick={() => jogar('espiar', j)}>
              {nome(j)}
            </button>
          ))}
      </div>
    </>
  );
}

/** Escolha do Projeto. Os Kheltari ordenam os preteridos; os Thal'Kori podem trocar um Objetivo antes. */
export function Pautar({ v, jogar }: { v: VisaoJogo; jogar: Jogar }) {
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const [ordem, setOrdem] = useState<number[]>([]);
  const [trocando, setTrocando] = useState(false);
  const eu = v.eu!;

  if (eu.troca) {
    return (
      <>
        <h2>Escolha seu novo Objetivo</h2>
        <p>O outro e o que você trocou voltam ao baralho, sem ninguém ver.</p>
        <div className="fila">
          {eu.troca.opcoes.map((o, i) => (
            <CartaObjetivo key={o.id} objetivo={o} cumprido={false} aoClicar={() => jogar('escolherObjetivo', i)} />
          ))}
        </div>
      </>
    );
  }
  if (trocando) {
    return (
      <>
        <h2>Qual Objetivo você quer trocar?</h2>
        <p>Objetivos já revelados não podem ser trocados.</p>
        <div className="fila">
          {eu.objetivos.map((o, i) =>
            eu.revelados.includes(o.id) ? null : (
              <CartaObjetivo
                key={o.id}
                objetivo={o}
                cumprido={false}
                aoClicar={() => {
                  setTrocando(false);
                  jogar('trocarObjetivo', i);
                }}
              />
            ),
          )}
        </div>
        <button onClick={() => setTrocando(false)}>Voltar</button>
      </>
    );
  }
  if (escolhido !== null) {
    const preteridos = v.pauta.filter((_, i) => i !== escolhido);
    return (
      <>
        <h2>Em que ordem os outros voltam ao baralho?</h2>
        <p>Toque primeiro no Projeto que fica no topo. O próximo senador verá os dois primeiros.</p>
        <div className="fila">
          {preteridos.map((id, i) => {
            const posicao = ordem.indexOf(i);
            return (
              <Carta
                key={id}
                pasta="projetos"
                nome={id}
                alt={projeto(id).nome}
                classe={posicao >= 0 ? 'marcada' : ''}
                aoClicar={() => {
                  const nova = posicao >= 0 ? ordem.filter((n) => n !== i) : [...ordem, i];
                  if (nova.length === preteridos.length) jogar('pautar', escolhido, nova);
                  else setOrdem(nova);
                }}
              >
                {posicao >= 0 && <span className="valor-novo">{posicao + 1}º</span>}
              </Carta>
            );
          })}
        </div>
        <button
          onClick={() => {
            setEscolhido(null);
            setOrdem([]);
          }}
        >
          Voltar
        </button>
      </>
    );
  }
  const varios = v.pauta.length > 2;
  const thalKori = v.comHabilidades && eu.raca === 'thal-kori';
  const temSecreto = eu.objetivos.some((o) => !eu.revelados.includes(o.id));
  return (
    <>
      <h2>Escolha o Projeto que vai a votação</h2>
      <p>
        {varios
          ? 'Depois você define a ordem em que os outros voltam ao topo do baralho.'
          : 'O outro volta ao topo do baralho e será visto pelo próximo senador.'}
      </p>
      <div className="fila">
        {v.pauta.map((id, i) => (
          <Carta
            key={id}
            pasta="projetos"
            nome={id}
            alt={projeto(id).nome}
            classe={varios ? 'media' : 'grande'}
            aoClicar={() => (varios ? setEscolhido(i) : jogar('pautar', i))}
          />
        ))}
      </div>
      {thalKori && !eu.habilidadeUsada && temSecreto && (
        <button onClick={() => setTrocando(true)}>Usar habilidade: trocar um Objetivo</button>
      )}
      {thalKori && eu.habilidadeUsada && temSecreto && <Reativar v={v} jogar={jogar} />}
    </>
  );
}
