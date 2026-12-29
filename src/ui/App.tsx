import { useState } from 'react';
import { criarSessao, type Assento, type Opcoes, type Sessao } from '../sessao/sessaoLocal';
import { Inicio } from './Inicio';
import { Mesa } from './Mesa';

export function App() {
  const [sessao, setSessao] = useState<Sessao | null>(null);

  function comecar(assentos: Assento[], opcoes: Opcoes) {
    sessao?.encerrar();
    const nova = criarSessao(assentos, opcoes);
    nova.iniciar();
    setSessao(nova);
  }

  function sair() {
    sessao?.encerrar();
    setSessao(null);
  }

  if (!sessao) return <Inicio aoComecar={comecar} />;
  return <Mesa sessao={sessao} aoSair={sair} aoRepetir={() => comecar(sessao.assentos, sessao.opcoes)} />;
}
