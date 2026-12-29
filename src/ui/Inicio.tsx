import { useState } from 'react';
import type { Assento, Opcoes } from '../sessao/sessaoLocal';
import { imagem } from './Carta';

const PADRAO: Assento[] = [
  { nome: 'Jogador 1', tipo: 'humano' },
  { nome: 'Senador Vega', tipo: 'bot' },
  { nome: 'Senadora Lyra', tipo: 'bot' },
  { nome: 'Senador Altair', tipo: 'bot' },
  { nome: 'Senadora Mira', tipo: 'bot' },
  { nome: 'Senador Rigel', tipo: 'bot' },
];

export function Inicio({ aoComecar }: { aoComecar: (a: Assento[], o: Opcoes) => void }) {
  const [quantos, setQuantos] = useState(4);
  const [assentos, setAssentos] = useState(PADRAO);
  const [habilidades, setHabilidades] = useState(true);
  const ativos = assentos.slice(0, quantos);
  const semHumano = !ativos.some((a) => a.tipo === 'humano');

  const mudar = (i: number, parte: Partial<Assento>) =>
    setAssentos(assentos.map((a, n) => (n === i ? { ...a, ...parte } : a)));

  return (
    <main className="inicio">
      <div className="leque" aria-hidden="true">
        {['kheltari', 'elyndris', 'terraqueos', 'thal-kori', 'morvaks'].map((r) => (
          <img key={r} src={imagem('racas', r)} alt="" />
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          aoComecar(ativos.map((a, i) => ({ ...a, nome: a.nome.trim() || `Jogador ${i + 1}` })), { habilidades });
        }}
      >
        <h1>República Galática</h1>
        <p>Aprove no Senado os Projetos dos seus 3 Objetivos secretos antes dos outros povos.</p>

        <fieldset>
          <legend>Jogadores</legend>
          <div className="quantidade">
            {[2, 3, 4, 5, 6].map((n) => (
              <label key={n}>
                <input type="radio" name="quantos" checked={quantos === n} onChange={() => setQuantos(n)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <ol className="assentos">
          {ativos.map((a, i) => (
            <li key={i}>
              <input
                aria-label={`Nome do jogador ${i + 1}`}
                value={a.nome}
                maxLength={18}
                onChange={(e) => mudar(i, { nome: e.target.value })}
              />
              <select
                aria-label={`Quem controla o jogador ${i + 1}`}
                value={a.tipo}
                onChange={(e) => mudar(i, { tipo: e.target.value as Assento['tipo'] })}
              >
                <option value="humano">Pessoa</option>
                <option value="bot">Bot</option>
              </select>
            </li>
          ))}
        </ol>

        <label className="opcao">
          <input type="checkbox" checked={habilidades} onChange={(e) => setHabilidades(e.target.checked)} />
          Jogar com as habilidades das raças
        </label>

        <button className="principal" disabled={semHumano}>
          Abrir a sessão
        </button>
        <p className="nota">
          {semHumano
            ? 'Escolha pelo menos uma pessoa para jogar.'
            : 'Com mais de uma pessoa, o jogo avisa quando passar o aparelho. O jogador 1 começa.'}
        </p>
      </form>
    </main>
  );
}
