# MeuIAGRO — guia para o Claude

Leia o `README.md` primeiro: ele descreve o produto, a estrutura de pastas e a numeração de páginas (G M T SS).

## Convenções

- Tudo em **português do Brasil**: interface, código novo (nomes de telas, campos), commits e conversa.
- Linguagem da interface simples, voltada ao produtor rural e ao técnico de campo. Nada de jargão de TI.
- Toda tela nova recebe um código de página no padrão G M T SS e entra no menu `GESTOES`/lista de páginas em `prototipo/app.js`.
- Dados são fictícios; use placeholders como `[Município]` em vez de inventar dados reais.
- Acessibilidade: botões reais, `label` em campos, alvos de toque ≥ 44 px, contraste 4.5:1.

## Protótipo (`prototipo/`)

- HTML + JS puro, sem build e sem dependências. Rodar: `cd prototipo && python3 -m http.server 8000`.
- Estado em `localStorage` (funções `seedDemo()`, `save()` em `app.js`).
- Estilos ficam todos em `index.html`; reaproveite as classes existentes (`.card`, `.btn`, `.btn.pri`, `.grid2`, `.badge`, `.note`, `.formgrid`…).
- O protótipo também é publicado como artifact no claude.ai (link em `docs/origem.md`); ao atualizar lá, publicar a partir destes arquivos.

## Design (`design/`)

- Cópias dos canvases do claude.ai, só para referência. As alterações de design de verdade são feitas no canvas (links em `docs/origem.md`).
