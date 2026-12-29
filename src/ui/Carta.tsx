import type { ReactNode } from 'react';
import { projeto } from '../game/cartas';
import type { CartaVoto, Categoria, Objetivo } from '../game/tipos';

export type Pasta = 'racas' | 'projetos' | 'objetivos' | 'votos' | 'versos';
export const imagem = (pasta: Pasta, nome: string | number) => `${import.meta.env.BASE_URL}cartas/${pasta}/${nome}.webp`;
export const comSinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** Como a carta de Objetivo chama cada categoria. */
const ADJETIVO: Record<Categoria, string> = {
  militar: 'Militar',
  economia: 'Econômico',
  ciencia: 'Científico',
  social: 'Social',
};

export const nomeObjetivo = (o: Objetivo) =>
  o.tipo === 'especifico' ? projeto(o.projeto).nome : `Mais 1 Projeto ${ADJETIVO[o.categoria]}`;

interface Props {
  pasta: Pasta;
  nome: string | number;
  alt: string;
  classe?: string;
  aoClicar?: () => void;
  children?: ReactNode;
}

export function Carta({ pasta, nome, alt, classe = '', aoClicar, children }: Props) {
  const conteudo = (
    <>
      <img src={imagem(pasta, nome)} alt={alt} draggable={false} />
      {children}
    </>
  );
  return aoClicar ? (
    <button type="button" className={`carta ${classe}`} onClick={aoClicar}>
      {conteudo}
    </button>
  ) : (
    <div className={`carta ${classe}`}>{conteudo}</div>
  );
}

export function CartaObjetivo({ objetivo, cumprido }: { objetivo: Objetivo; cumprido: boolean }) {
  return (
    <Carta
      pasta="objetivos"
      nome={objetivo.tipo === 'especifico' ? objetivo.projeto : objetivo.categoria}
      alt={`Objetivo: ${nomeObjetivo(objetivo)}${cumprido ? ' (cumprido)' : ''}`}
      classe={cumprido ? 'cumprida' : ''}
    >
      {cumprido && <span className="selo">Cumprido</span>}
    </Carta>
  );
}

export function CartaDeVoto({ carta, aoClicar }: { carta: CartaVoto; aoClicar?: () => void }) {
  return <Carta pasta="votos" nome={carta.valor} alt={`Voto ${comSinal(carta.valor)}`} aoClicar={aoClicar} />;
}
