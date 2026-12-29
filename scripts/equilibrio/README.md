# Análise de equilíbrio das raças

Joga milhares de partidas entre bots e mede as vitórias de cada raça. As jogadas são as de `src/game/jogo.ts`, sem cópia de regras: uma mudança no jogo vale aqui também.

| Arquivo | O que faz |
| --- | --- |
| `motor.ts` | Roda as jogadas do jogo sem o boardgame.io em volta, para ganhar velocidade |
| `motor.test.ts` | Confere se o motor rápido dá as mesmas médias que o boardgame.io |
| `politicas.ts` | Bots. O calculista imagina o que não vê, joga cada opção até o fim várias vezes e fica com a que mais vence |
| `rodar.ts` | Joga um lote e grava uma linha JSON por partida |

## Como rodar

```
npx rolldown scripts/equilibrio/rodar.ts --platform node --format esm --file /tmp/rodar.mjs
node /tmp/rodar.mjs saida.jsonl 1200 4 calc30 11
```

Os argumentos são: arquivo de saída, partidas, jogadores, bot e semente. `calc30` é o calculista com 30 simulações por opção, e `regra1` é o bot rápido de regras fixas. Um sexto argumento, `controle`, põe na mesa um jogador sem habilidade, para comparação.

Em cada linha, `racas` traz a raça de cada assento e `v`, o assento vencedor. Mil partidas de 4 jogadores com `calc30` levam cerca de 4 minutos em 4 núcleos.
