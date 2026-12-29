# Regras no protótipo web

Base: Manual de Regras 1.1 e cartas do Protótipo V1. As regras ficam em `src/game/regras.ts` e o fluxo do turno em `src/game/jogo.ts`.

## Interpretações adotadas

| Situação | Como o protótipo resolve | Origem |
| --- | --- | --- |
| Um Projeto aprovado serve a dois Objetivos do mesmo jogador | Cumpre só um; o específico tem prioridade | A carta diz "mais 1 Projeto" |
| Dois ou mais jogadores completam os 3 Objetivos na mesma votação | Aplica o desempate do manual: mais específicos, depois o mais distante do jogador inicial | Lacuna do manual |
| Baralho de Projetos com 1 carta no fim do turno | Junta o descarte e embaralha, uma única vez. Na segunda vez, a partida acaba | Manual |
| Descarte vazio na hora de reembaralhar | A partida acaba, pois não há 2 Projetos para a pauta | Lacuna do manual |
| Confirmação de vitória | Automática | Adaptação digital |
| Jogador inicial | O jogador 1 | Adaptação digital |

## Habilidades

Valem os textos das cartas do Protótipo V1 (decisão de Estevam em 29/12/2026), exceto o dos Nymorianos, que ele trocou depois. A carta nova está em `public/cartas/racas/nymorianos.webp`.

### Definições de Estevam

Decididas em 29/12/2026, aplicadas no jogo e no manual 1.1.

| Raça ou situação | Definição |
| --- | --- |
| Voto adversário (Elyndris e Dravenn) | O jogador que usa a habilidade escolhe quais das cartas reveladas são adversárias, como no manual 1.0 |
| Elyndris | Usa depois da revelação: escolhe uma carta revelada que considere adversária, e ela vale o dobro |
| Zyrakianos | Usa logo após a escolha dos votos e antes de embaralhar. A própria carta fica separada, é revelada depois das demais e vale o dobro |
| Nymorianos | Nova habilidade permanente: "Após uma carta de projeto ter sido selecionada para a votação, você pode descartar uma carta de voto de sua mão e sacar uma nova do deck de cartas de votos". A troca é opcional. Substitui a de ver o voto de um jogador |
| Thal'Kori | Saca as 2 cartas do baralho de Objetivos restantes. Com 6 jogadores, 18 cartas ficam nas mãos e sobram 6 |
| Odrak | Repõe a mão imediatamente após usar a habilidade |
| Kheltari | Escolhe a ordem em que os Projetos preteridos voltam ao topo do baralho |
| Kheltari e Sythari | Se faltarem cartas, sacam as que houver. Se houver descarte e o baralho ainda não tiver sido reembaralhado, embaralham o descarte e completam o saque |
| Dravenn | Arredonda para baixo: −3 vira −2 |
| Várias habilidades na mesma votação | Decide primeiro o jogador da vez, depois os demais em sentido horário. As usadas antes de embaralhar vêm antes das usadas após a revelação |
| Elyndris escolhem a carta já dobrada pelos Zyrakianos | Ela vale 4 vezes o valor |
| Momento da troca dos Thal'Kori | Antes de escolher o Projeto do turno. A carta impressa ainda diz "a qualquer momento no seu turno" |

### Definições provisórias

O texto das cartas não resolve estes pontos. Estevam ainda não os confirmou, e eles não constam do manual 1.1.

| Ponto | Como o protótipo resolve |
| --- | --- |
| Usos por votação | No máximo um por jogador, mesmo com reativação |
| Reativação | Na hora em que o jogador poderia usar a habilidade. Cada Objetivo só pode ser revelado uma vez |
| Troca dos Nymorianos | Uma vez por votação, em qualquer turno e antes de o próprio jogador votar. Os outros sabem que houve troca, mas não veem a carta descartada |
| Baralho único de Objetivos (Thal'Kori) | Os específicos e os de categoria que sobram ficam misturados, então a carta nova pode ser de outro tipo |
| Objetivo já revelado (Thal'Kori) | Não pode ser trocado |
| Projeto substituído (Sythari) | Vai para o descarte depois do saque, então não pode voltar no mesmo saque. O não escolhido volta ao topo |
| Auraliths | A anulação encerra a votação na hora, e a vez passa ao próximo jogador |
| Vitória após troca de Objetivo | Conferida na apuração do turno, como no manual |

## Manual 1.1

O manual 1.1 corrige os pontos do 1.0:

- São 24 cartas de Objetivo, e não 26.
- Projetos não têm valor. Os números de 1 a 3 só identificam cada Projeto dentro da sua categoria.
- A quarta categoria se chama "Social", e não "Diplomacia".
- Thal'Kori, Odrak, Kheltari, Auraliths e Sythari usam os textos das cartas V1.
- Os Nymorianos usam o novo texto definido por Estevam.
- As considerações sobre habilidades trazem as definições de Estevam acima.
