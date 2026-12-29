# Marca MeuIAgro (v24): Folhas

Um "M" feito de duas folhas, com o nome em Outfit e o "IA" em destaque.

- `folhas/`: logo horizontal e vertical para fundo claro e escuro, e o símbolo (SVG com as letras já em curvas, não precisa da fonte).
- Cores: verde `#1B6B2F`, folha clara `#6DB52B` (fundo claro) e `#A6E35F` (fundo escuro), texto `#123A20`.
- No app: `prototipo/marca.webp` (tela inicial), `prototipo/marca-topo.webp` (barra do topo) e `prototipo/icones/*` (ícone do celular).

`gen.mjs` e `br.json` são da marca anterior, guardados só para consulta:

## Marca anterior MeuIAgro (v18)

Mapa do Brasil em traço dourado com trator, milho, folha, silo e boi ligados por pontilhado; cana-de-açúcar à esquerda e pé de soja à direita, tudo em dourado sobre verde escuro.

- `gen.mjs` gera os SVGs (`node gen.mjs app` → pasta `app/`). Precisa de `@fontsource/space-grotesk` e `@fontsource/inter` em `node_modules`.
- `br.json`: contorno do Brasil (world-atlas, domínio público) já projetado em 400×400.
- No app: `prototipo/marca.webp` (tela inicial), `prototipo/marca-topo.webp` (barra do topo) e `prototipo/icones/*` (ícone do celular).
- O "I" de "IA" tem serifas para não ser lido como "l".
