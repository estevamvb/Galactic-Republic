import { comSinal, nomeRaca, projeto } from '../game/cartas';
import { objetivosCumpridos } from '../game/regras';
import type { JogadorId, Resultado, VisaoJogo } from '../game/tipos';
import { CartaObjetivo, imagem } from './Carta';
import { Efeitos } from './Habilidades';
import { Historico, Votos } from './Mesa';

interface Props {
  resultado: Resultado;
  visao: VisaoJogo;
  nome: (j: JogadorId) => string;
  aoRepetir: () => void;
  aoSair: () => void;
}

export function Final({ resultado, visao, nome, aoRepetir, aoSair }: Props) {
  const ultima = visao.historico.at(-1)!;
  const raca = visao.jogadores[resultado.vencedor]!.raca!;
  return (
    <main className="final">
      <header>
        <img src={imagem('racas', raca)} alt="" />
        <div>
          <h1>Vitória de {nome(resultado.vencedor)}</h1>
          <p>
            {resultado.motivo === 'objetivos'
              ? `${nomeRaca(raca)}: 3 Objetivos cumpridos no turno ${ultima.turno}.`
              : `${nomeRaca(raca)}: mais bem colocado quando o baralho de Projetos se esgotou.`}
            {resultado.vitoriaSimultanea && ' Mais de um senador completou os 3 Objetivos; valeu o desempate do manual.'}
          </p>
          <p>
            Última votação: {projeto(ultima.projeto).nome}, total {comSinal(ultima.total)}.
          </p>
          <Votos votos={ultima.votos} />
          <Efeitos efeitos={ultima.efeitos} nome={nome} />
          <div className="acoes">
            <button className="principal" onClick={aoRepetir}>
              Jogar de novo
            </button>
            <button onClick={aoSair}>Mudar jogadores</button>
          </div>
        </div>
      </header>

      <ol className="classificacao">
        {resultado.classificacao.map((c) => {
          const objetivos = resultado.objetivos[c.jogador]!;
          const ok = objetivosCumpridos(objetivos, visao.aprovados);
          return (
            <li key={c.jogador}>
              <h2>
                {nome(c.jogador)} <span>{c.cumpridos} de 3</span>
              </h2>
              <div className="fila">
                {objetivos.map((o, i) => (
                  <CartaObjetivo key={o.id} objetivo={o} cumprido={ok[i]!} />
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <Historico v={visao} nome={nome} />
    </main>
  );
}
