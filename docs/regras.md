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

## Habilidades

Valem os textos das cartas do Protótipo V1 (decisão de Estevam em 29/12/2026). O manual 1.0 traz textos antigos para Thal'Kori, Odrak, Nymorianos, Kheltari, Auraliths e Sythari.

### Definições provisórias

O texto das cartas não resolve estes pontos. As escolhas abaixo ainda não foram confirmadas por Estevam e são fáceis de mudar.

| Ponto | Como o protótipo resolve |
| --- | --- |
| Duas habilidades na mesma votação | Decide primeiro o jogador da vez, depois os demais em sentido horário. Cada um decide uma vez |
| Usos por votação | No máximo um por jogador, mesmo com reativação |
| Reativação | Na hora em que o jogador poderia usar a habilidade. Cada Objetivo só pode ser revelado uma vez |
| Dravenn | O jogador marca quais votos são adversários. Arredonda para baixo: 3 vira 1 e −3 vira −2 |
| Elyndris e Zyrakianos | O jogador declara qual voto é "adversário" ou "seu". Na prática, as duas dobram qualquer voto |
| Kheltari | Os 3 preteridos voltam ao topo na ordem que o jogador escolher. Com menos de 4 cartas, saca as que houver |
| Thal'Kori | Usa antes de escolher o Projeto do seu turno. As 2 cartas são do mesmo tipo da trocada; se faltarem específicas, são de categoria. Objetivo revelado não pode ser trocado |
| Odrak | Depois de jogar a carta, a mão volta a 3 |
| Sythari | O Projeto não escolhido volta ao topo. Se só houver 1 carta no baralho, saca 1 |
| Auraliths | A anulação encerra a votação na hora, e a vez passa ao próximo jogador |
| Vitória após troca de Objetivo | Conferida na apuração do turno, como no manual |

## Correções confirmadas para o manual

Decididas por Estevam em 29/12/2026. O protótipo já as segue; o arquivo do manual ainda precisa ser alterado.

- São 24 cartas de Objetivo, e não 26.
- Projetos não têm valor. Os números de 1 a 3 só identificam cada Projeto dentro da sua categoria.
- A quarta categoria se chama "Social", e não "Diplomacia".
- As 6 raças citadas na seção de habilidades usam os textos das cartas V1.
