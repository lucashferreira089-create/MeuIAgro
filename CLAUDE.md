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
- Módulos novos vão em arquivo próprio carregado depois do `app.js` (exemplos: `compras-financeiro.js`, `lavoura.js`): registram páginas em `GESTOES`/`PAGES`/`CRUD`, completam a demo envolvendo `seedDemo()`, acrescentam ações em `A` e põem as telas em `window`. Contadores do menu lateral ficam em `MODCOUNT`.
- Teste no navegador (Playwright) antes de dar como pronto: percorrer o fluxo e conferir que não há erro no console.
- Meteorologia (`meteorologia.js`) grava no banco do artifact (coleções `pluviometros` e `precipitacoes`), não no `localStorage`: não mude os nomes das coleções nem apague campos antigos, porque há dados gravados.
- Nunca coloque telefone, e-mail ou dado pessoal real no código: o app é público no Cloudflare. Cada pessoa cadastra o seu no próprio aparelho (pág. 61101) e o atalho da Siri leva o número no próprio iPhone.
- Dados de exemplo sempre nas fazendas da base (`fazendas.js`), nunca em "fazenda de batata" genérica. Código de talhão não repete dentro da fazenda; variedade não repete dentro do talhão.
- Apontamento de campo novo entra também na lista `LANCAR` de `prototipo/celular.js` (botão Lançar da barra do celular). Nenhuma tela pode ficar mais larga que o celular (393 px): tabela larga vai dentro de `.tbox`.
- Telas de apontamento de campo: data com atalhos Hoje/Ontem, talhão escolhido por cartões (não por lista), números grandes, botão de salvar preso no rodapé no celular.
- App instalável: arquivo novo do app entra na lista `ARQUIVOS` de `prototipo/sw.js`, e toda publicação que muda arquivos aumenta `VERSAO` ali. O PWA só liga fora do claude.ai (`pwa.js`).
- Sincronização (`sync.js`): todo array de objetos com `id` em `S` vira registros no Supabase; o resto vai como `_meta`. Dado que deve ficar só no aparelho entra em `SO_LOCAL` ou `CAMPOS_LOCAIS`. Mudanças no banco vão em `supabase/schema.sql` de forma que possa rodar de novo.
- "Hoje no agro" (`mercado.js`): letreiro no topo da tela inicial (não volte a pôr a faixa grande embaixo); detalhes só no painel ao tocar. Tempo só pela localização de quem usa (uma leitura com `getCurrentPosition` por abertura, nunca `watchPosition`). Dólar/euro e tempo vêm de APIs grátis sem chave (AwesomeAPI, Open-Meteo), guardados em `localStorage` (`meuiagro-mercado`, fora do `S`). Cotações agro (pág. 51101): campo `auto` = indicador lido por `worker/index.js` em `/api/cotacoes` (CEPEA/Esalq e Yahoo, guardado 1 h); sem `auto`, valor digitado. Nunca invente valores de cotação nos dados de exemplo. Indicador novo entra nas duas listas: `CEPEA`/`YAHOO` no worker e `AUTO` em `mercado.js`. O nome em `wrangler.jsonc` tem de continuar `meuiagro`. `/api/local` devolve só a cidade aproximada do IP de quem pede e não guarda nada; não registrar IP nem localização no worker.
- WhatsApp (`prototipo/whatsapp.js` + `worker/whatsapp.js`): API oficial da Meta. Token e senhas só como segredos `WHATS_*` no painel da Cloudflare (`keep_vars` no `wrangler.jsonc`), nunca no código nem no chat. A chave de envio fica no `localStorage` (`meuiagro-whats`), fora do `S`. O webhook só aceita POST com assinatura `X-Hub-Signature-256` válida; não registrar conteúdo de mensagens nem números.
- Gestão Geral (`geral.js`, gestão 0, módulo 01): a agenda (`S.agenda`) é pessoal e está em `SO_LOCAL` do `sync.js`; não sincronizar com a empresa sem o usuário pedir. A cada publicação que o usuário percebe, acrescente uma linha no topo de `NOVIDADES` (pág. 01101) com a mesma versão do `VERSAO`. O serviço worker nunca guarda `/api/*`.
- Modo app (`modo-app.js`, carregado antes do `seguranca.js`): no celular, só lançamentos e consulta rápida; cadastro, relatório pesado e configuração ficam na web. Tela nova só entra no `MENU_APP` se for para lançar ou olhar rápido, e tem de continuar acessível pelo "sistema completo". Preferências do aparelho (`meuiagro-modo`, `meuiagro-perfil`) ficam fora do `S`.
- Menos é mais no celular: Início com nove atalhos por perfil (fundo verde da marca, ícone dourado), um aviso visível e o resto em "Ver mais". Detalhe de tela vai em `dobra(título, html)` (`maquinas.js`), que dobra no celular e aparece direto na web. Não imite o visual de outros aplicativos.
- Mapa dos talhões (`mapa.js`, pág. 11109, Leaflet em `vendor/`): contorno em `t.contorno` = `[[lat,lng],…]`; `t.contornoEx` marca desenho de exemplo (tracejado, com aviso na tela). Nunca apresente desenho de exemplo como real. Foto de satélite só da Esri, com a chave `ARCGIS_KEY` da Cloudflare (`/api/mapa`); não use imagem do Google para desenhar (os termos proíbem) nem guarde a foto no aparelho. Localização só ao tocar no botão. Dentro da página o mapa fica parado (o dedo rola a tela e o toque só escolhe o talhão); mexer e dar zoom só em "Tela cheia" ou desenhando. Fazendas de exemplo ficam na região de Araçatuba (`FAZ_ARACATUBA`).
- Indicadores (`indicadores.js`): telas de olhar em fundo escuro, classe `.dk`. Todo relatório (3º dígito 3) recebe sozinho a classe `.tema-ind`; tela de lançar e cadastro continua clara. Resumo com gráfico de um relatório entra em `RESUMOS`. No mapa de calor não invente ponto exato dentro do talhão: o cadastro não tem contorno nem GPS da praga.
- Termômetro dos insumos (`insumos.js`): números de mercado só de fonte oficial, sempre com fonte e data; nunca estime mês que falta. A cada boletim novo, atualize `BM`, `PROJ`, `ERRO` e `FATOS` juntos (e `FUT0`/`SACA0`, a cópia de Chicago, Focus e saca usada sem internet) (`FATOS` some sozinho após 75 dias). Não escreva "compre" ou "espere": mostre a conta e deixe a decisão com o produtor.
- Histórico do clima (`clima.js`, pág. 11306, `worker/clima.js`): NASA POWER, sempre com crédito (CC BY 4.0) e data. É estimativa de uma região de uns 50 km: nunca apresente como medida da fazenda. Valor -999 é falta de dado; normal só com mês completo e pelo menos 10 anos. Fica em `localStorage` (`meuiagro-clima`, fora do `S`). Não guarde a localização no worker.
- O motivo (`motivos.js`): as parcelas têm de somar exatamente a diferença (há teste disso); registro do produtor é "pode ter pesado", nunca "foi a causa". Gasto novo no talhão entra em `baseCusto` e em `custosHa`.
- Custo por talhão (`custeio.js`): insumo e combustível entram pelo uso, nunca pelo rateio do contas a pagar (contaria duas vezes). Material sem preço deixa o talhão como "Falta preço"; nunca trate como zero.
- Segurança (`seguranca.js`, gestão 8, carregado por último, e `sync.js`): no app o usuário é membro da empresa no Supabase e quem confere o acesso é o banco (RLS em `supabase/schema.sql`); `pode(pg)` só arruma as telas. Coleção nova em `S` precisa de linha em `regras` no schema (sem ela só o gestor lê e grava) e relatório novo do assistente entra em `PG_REL`. Quem entra pelo código espera o gestor liberar. Ao entrar numa empresa que já tem dados, os do aparelho são trocados pelos dela; ao sair, são apagados do aparelho. Na prévia do claude.ai o cadastro é só local (`usuarios`, `acessos` em `SO_LOCAL`), sem senha. Ações da tela Conta começam com `cn` (`ct` é da cotação).
- Numeração e estoque: registro novo pega número com `proxNum('serie')` ou `newId('XX')`, nunca com `S.seq` direto; série nova entra em `SEQ_PRE`/`SEQ_POS` (`sync.js`) e no `case` de `reservar_numeros` (`schema.sql`). Mexeu em `saldo` ou `reservado`, grave também o movimento em `S.movs`: o saldo é recalculado por eles (`efeitoMov`). Mudou a situação de OS ou ordem de compra, confira o gatilho `registros_aprovacao`.
- Módulo novo com dado de exemplo: só preencher se `ehBaseDemo(d)`; empresa de verdade começa com a lista vazia. Lista com id numérico entra em `SEQ_POS` do `sync.js`.
- Estilos ficam todos em `index.html`; reaproveite as classes existentes (`.card`, `.btn`, `.btn.pri`, `.grid2`, `.badge`, `.note`, `.formgrid`…).
- O protótipo também é publicado como artifact no claude.ai (link em `docs/origem.md`); ao atualizar lá, publicar a partir destes arquivos.

## Design (`design/`)

- Cópias dos canvases do claude.ai, só para referência. As alterações de design de verdade são feitas no canvas (links em `docs/origem.md`).
