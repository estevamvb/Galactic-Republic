# Regras no protótipo web

Base: Manual de Regras 1.0 e cartas do Protótipo V1. As regras ficam em `src/game/regras.ts` e o fluxo do turno em `src/game/jogo.ts`.

## Interpretações adotadas

| Situação | Como o protótipo resolve | Origem |
| --- | --- | --- |
| Um Projeto aprovado serve a dois Objetivos do mesmo jogador | Cumpre só um; o específico tem prioridade | A carta diz "mais 1 Projeto" |
| Dois ou mais jogadores completam os 3 Objetivos na mesma votação | Aplica o desempate do manual: mais específicos, depois o mais distante do jogador inicial | Lacuna do manual |
| Baralho de Projetos com 1 carta | Junta o descarte e embaralha, uma única vez. Na segunda vez, a partida acaba | Manual |
| Descarte vazio na hora de reembaralhar | A partida acaba, pois não há 2 Projetos para a pauta | Lacuna do manual |
| Confirmação de vitória | Automática | Adaptação digital |
| Jogador inicial | O jogador 1 | Adaptação digital |

## Habilidades (etapa 2)

Valem os textos das cartas do Protótipo V1 (decisão de 29/12/2026). O manual 1.0 traz textos antigos para Thal'Kori, Odrak, Nymorianos, Kheltari, Auraliths e Sythari.

| Raça | Texto da carta V1 | Falta definir |
| --- | --- | --- |
| Terráqueos | Altere uma carta de voto de Negativa para Positiva | |
| Varkhianos | Altere uma carta de voto de Positiva para Negativa | |
| Elyndris | Dobre uma carta de voto adversária | Na prática, igual a Zyrakianos |
| Zyrakianos | Dobre uma carta de voto sua | Na prática, igual a Elyndris |
| Thal'Kori | Troque sem revelar uma carta de Objetivo, sacando 2 novas e escolhendo uma | De qual baralho sacar. Com 6 jogadores não sobram específicos |
| Odrak | Descarte um voto revelado e jogue um da sua mão, revelado, no lugar | Se a mão volta a 3 cartas |
| Nymorianos (permanente) | A cada votação, veja o voto de um jogador antes de embaralhar | |
| Kheltari (permanente) | Saque 4 Projetos em vez de 2 | A ordem em que os 3 preteridos voltam ao baralho; o que fazer com menos de 4 cartas |
| Auraliths | Anule a votação após a revelação; o Projeto volta ao topo | |
| Dravenn | Divida pela metade todos os votos adversários, arredondando para baixo | Se −3 vira −1 ou −2; se o jogador escolhe quais votos são adversários |
| Sythari | Após a revelação, troque o Projeto sacando 2 e escolhendo um | O que fazer com menos de 2 cartas no baralho |
| Morvaks | Descarte da votação uma carta revelada | |

Falta também a ordem de uso quando dois jogadores ativam habilidades na mesma votação.

## Correções confirmadas para o manual

Decididas por Estevam em 29/12/2026. O protótipo já as segue; o arquivo do manual ainda precisa ser alterado.

- São 24 cartas de Objetivo, e não 26.
- Projetos não têm valor. Os números de 1 a 3 só identificam cada Projeto dentro da sua categoria.
- A quarta categoria se chama "Social", e não "Diplomacia".
- As 6 raças listadas acima usam os textos das cartas V1.
