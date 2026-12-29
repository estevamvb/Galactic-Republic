# República Galática

Protótipo web do jogo de política intergaláctica para 2 a 6 jogadores, feito para testar e refinar as regras.

## Rodar

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run dev       # abre o jogo em modo de desenvolvimento
npm test          # testa as regras e joga partidas completas
npm run simular   # mede duração, empates e equilíbrio das raças com bots
npm run build     # gera a página estática em dist/
```

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/game` | Cartas, regras, fluxo do turno e bots. Não depende da interface |
| `src/sessao` | Partida local: liga pessoas e bots ao jogo |
| `src/ui` | Telas em React |
| `tests` | Testes das regras, do sigilo das cartas e de partidas completas |
| `docs/regras.md` | Interpretações adotadas e pontos em aberto |

## Etapas

1. **Jogo base (pronto):** pauta, votação, bônus, objetivos e fim de partida, com bots ou passando o aparelho.
2. **Habilidades das raças (pronto):** textos das cartas do Protótipo V1.
3. **Playtest (próxima):** registro das partidas para análise.
4. **Multiplayer online:** avaliar P2P ou servidor próprio.

## Publicar no GitHub Pages

Em **Settings > Pages > Source**, escolha **GitHub Actions**. Cada envio para `main` roda os testes e publica a página.
