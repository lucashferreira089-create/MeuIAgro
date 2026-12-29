# MeuIAGRO

**Inteligência a serviço do agro.** Sistema de gestão rural (web + celular) para o produtor: lavoura, tratos e serviços, estoque, compras e notas, financeiro, vendas e custos — com um assistente que responde em cima dos lançamentos do próprio produtor e avisa antes do problema acontecer.

> Status: **protótipo navegável** com dados fictícios + propostas de telas. Ainda não há backend.

## Foto de satélite

O mapa dos talhões usa a foto da Esri (ArcGIS Location Platform). Crie a conta e uma chave que só leia mapas de fundo, limite o uso ao endereço do site e grave a chave como `ARCGIS_KEY` nas variáveis do Worker, no painel da Cloudflare. Sem a chave aparece o mapa de ruas do OpenStreetMap.

## Estrutura

```
meuiagro/
├── prototipo/                     Protótipo navegável (HTML + JS puro, sem build)
│   ├── index.html                 Casca: topo, menu lateral, estilos
│   ├── app.js                     Núcleo: dados demo, menu, rotas, cadastros, Lavoura, Tratos, Estoque, Chuva
│   ├── compras-financeiro.js      Módulos 32 (Compras) e 41 (Financeiro)
│   ├── lavoura.js                 Módulo 11: apontamentos de plantio, qualidade e transporte
│   ├── meteorologia.js            Pontos meteorológicos, lançamento e relatórios (dados no banco do artifact)
│   ├── fazendas.js                Cadastros de fazendas e talhões e a base de 10 fazendas de exemplo
│   ├── pwa.js, sw.js, manifest.webmanifest, icones/   App instalável (PWA) e funcionamento sem internet
│   ├── _headers                   Cabeçalhos para o Cloudflare Pages
│   ├── rh.js                      Cadastro de colaboradores e técnicos (WhatsApp para o assistente)
│   ├── mercado.js                 "Hoje no agro": letreiro no topo da tela inicial com tempo, dólar, euro e cotações (pág. 51101)
│   ├── sync.js, supabase-config.js  Conta (pág. 00002) e sincronização com o Supabase
│   ├── vendor/                    Biblioteca do Supabase (cópia local, funciona offline)
│   ├── geral.js                   Gestão Geral (0): Minha agenda (Siri/WhatsApp), atualizações do app, relatório da agenda
│   ├── celular.js                 Barra de baixo no celular (Início · Lançar · Assistente · Menu)
│   ├── maquinas.js                Módulo 21: máquinas, abastecimento, revisões e consumo
│   ├── custeio.js                 Uso de insumo (12203), colheita (13) e custo/lucro por talhão (71)
│   ├── cotacao.js                 Cotação com fornecedores (32204) e aviso de preço-alvo (51101)
│   ├── indicadores.js             Indicadores (01302, link #indicadores), painel de máquinas (21301) e mapa de calor (14305)
│   ├── insumos.js                 Termômetro dos insumos (32302)
│   ├── mapa.js                    Desenho real dos talhões no mapa (11109): cantos no toque, onde estou, KML/KMZ/GeoJSON; usado no mapa de calor
│   ├── clima.js                   Histórico do clima da região: 30 anos de chuva, temperatura e umidade (11306)
│   ├── motivos.js                 O motivo do lucro, do prejuízo e do gasto da máquina; quebras e consertos (21203)
│   ├── modo-app.js                Celular simples: painel do Início, lançamentos e menu curto
│   ├── seguranca.js               Gestão de Segurança (8): usuários (81101), perfis de acesso (81102), cópia de segurança (81103), trocar usuário (81201)
│   ├── whatsapp.js                WhatsApp automático (pág. 61102): relatório do assistente chega sozinho no WhatsApp
│   ├── assistente.js              Assistente "Ok, MeuIAgro" (pág. 00001): pedidos por voz ou texto viram painéis
│   ├── analises.js                Módulo 14: análises de solo e foliar, painel do Controle de Análises
│   └── marca.webp, marca-topo.webp (marca), bg.jpg, fields.jpg
├── design/
│   ├── proposta-de-telas/         Canvas "MeuIAGRO — Proposta de telas" (23/11)
│   │   └── project/               Painel (web), Lançamento rápido e Assistente (celular)
│   └── recomendacao-e-compras/    Canvas "MeuIAGRO – Recomendação e Onde Comprar" (29/11)
│       └── project/               Apresentação, Sugestões, Financeiro, Compras e notas (celular + web)
├── worker/
│   ├── whatsapp.js                WhatsApp oficial (Cloud API da Meta): envio, status e webhook de mensagens
│   └── index.js                   Serviço do Cloudflare: entrega o app e responde /api/cotacoes (indicadores Cepea/Esalq, açúcar NY e dólar/euro de reserva) e /api/local (cidade aproximada pelo IP)
├── wrangler.jsonc                 Configuração do Cloudflare (nome meuiagro, pasta prototipo, worker/index.js)
├── supabase/
│   └── schema.sql                 Tabelas, segurança (RLS) e funções do banco — colar no SQL Editor do Supabase
└── docs/
    └── origem.md                  De onde veio cada arquivo (links dos artifacts no claude.ai)
```

## Rodar o protótipo

Não precisa instalar nada. Sirva a pasta e abra no navegador:

```bash
cd prototipo && python3 -m http.server 8000
```

Depois acesse http://localhost:8000. Os dados ficam no `localStorage` do navegador.

## Publicar como aplicativo (grátis)

O protótipo é um PWA: instalável no celular e funciona sem internet. Hospedagem no **Cloudflare Pages**, ligado a este repositório:

- Projeto Pages → conectar ao GitHub → repositório **MeuIAgro**, branch `main`
- Framework: nenhum · comando de build: (vazio) · pasta de saída: `prototipo`
- O `wrangler.jsonc` na raiz manda o Cloudflare usar `worker/index.js`: arquivos do app saem da pasta `prototipo` e o endereço `/api/cotacoes` busca os indicadores do CEPEA (guardados 1 hora). Tudo no plano grátis.
- Cada envio para a `main` publica sozinho. Ao mudar arquivos do app, aumente `VERSAO` em `prototipo/sw.js`.

No celular: Android/Chrome → botão **Instalar o app** no menu; iPhone/Safari → Compartilhar → **Adicionar à Tela de Início**.

## Dados compartilhados e login (Supabase)

Projeto **MeuIAgro** (São Paulo, plano grátis). O banco é criado por `supabase/schema.sql`, que pode rodar de novo sem perder dados. `prototipo/supabase-config.js` tem só o endereço e a chave publicável; nunca usar a chave secreta.

- Conta (00002): criar conta → **Criar empresa** (vira gestor) ou **Fui convidado** + código. Quem usa o código espera o gestor liberar em Usuários (81101).
- O banco confere o perfil em cada leitura e gravação, conforme 81102 e a tabela `regras`.
- Em Authentication → URL Configuration, o Site URL é o endereço do app.
- Plano grátis: pausa com uma semana de pouco uso, sem download de backup, e e-mail de confirmação só para quem é da organização no Supabase (para outras pessoas é preciso ligar um SMTP).

**Vários aparelhos ao mesmo tempo:** cada aparelho reserva faixas de números (`reservar_numeros`, tabela `numeros`) e gasta delas até sem internet, por isso a sequência pode ter buracos. Registro novo nunca passa por cima de um existente: se o código já foi usado, vale o primeiro e a tela Conta avisa. O saldo do material é a base (`saldoBase`, `reservaBase`) mais a soma dos movimentos. A aprovação de compra e de OS é conferida por gatilho no banco, que devolve o registro à situação certa.

**Cópia de segurança** (81103): arquivo JSON com os dados do aparelho do gestor. Ainda não há tela para restaurar.

Limites conhecidos: se duas pessoas mudarem o mesmo registro ao mesmo tempo, vale a última gravação. O código do material (`grupo.0001`) e os códigos de família e grupo são contados no aparelho.

## Organização do sistema (numeração de páginas)

Cada tela tem um código de 5 dígitos **G M T SS** — dá pra pular direto pelo campo "Ir para pág." no topo.

| Dígito | Significado |
|---|---|
| **G** | Gestão: 0 Geral · 1 Agrícola · 2 Automotiva · 3 Suprimentos · 4 Financeira · 5 Comercial · 6 RH · 7 Custeio · 8 Segurança |
| **M** | Módulo dentro da gestão (ex.: 11 Lavoura, 12 Tratos e Serviços, 13 Colheita, 14 Análises, 31 Estoque) |
| **T** | Tipo: 1 Manutenção/cadastro · 2 Processo · 3 Relatório |
| **SS** | Sequência |

Exemplos: `11201` Apontamento de plantio · `12202` Aprovação de OS (agrônomo) · `31201` Entrada de materiais.

### O que já existe no protótipo

- **01 Geral (Agenda e aplicativo)**
  - Manutenção: 01101 atualizações do aplicativo (versão do aparelho × publicada, botão Atualizar, novidades)
  - Processo: 01201 minha agenda (anotar escrevendo do jeito que fala — "reunião amanhã às 9h com [cliente]" —, Hoje/Amanhã/Próximos dias, marcar feito com um toque, ouvir, mandar no WhatsApp; passo a passo da automação do iPhone para receber todo dia e dos atalhos da Siri)
  - Relatório: 01301 agenda: feitos e pendentes
  - No assistente: "anotar…", "minha agenda de hoje/amanhã/da semana", "feito 2". A agenda é pessoal e fica só no aparelho (não sincroniza com a empresa)

- **11 Lavoura**
  - Manutenções: 11101 safras · 11102 culturas · 11103 variedades · 11104 fazendas (código único, tipo própria/arrendada/parceria/comodato/sede, proprietário, endereço, cidade, coordenadas) · 11105 talhões (código único dentro da fazenda, variedade predominante + outras variedades, plantio, estágio de corte e ciclo da cana, situação, viveiro) · 11106 pontos meteorológicos (pluviômetro ou estação, sempre ligados a uma fazenda) · 11107 equipes de plantio · 11108 padrões de qualidade do plantio
  - Processos (apontamentos de campo): 11201 plantio · 11202 qualidade do plantio · 11203 lançamento meteorológico (só chuva no pluviômetro; todas as medidas na estação) · 11204 transporte do plantio
  - Relatórios: 11301 precipitação · 11302 plantio (andamento, muda/ha, rendimento das equipes) · 11303 qualidade do plantio · 11304 transporte do plantio · 11305 meteorológico das estações (resumo, balanço de água, alertas de geada, calor, molhamento e vento) · 11306 histórico do clima da região (NASA POWER, pelo serviço `/api/clima`)
- **14 Controle de Análises**
  - Manutenções: 14101 espécies de pragas · 14102 recomendações praga × defensivo · 14103 responsáveis técnicos · 14104 atualização pelo Agrofit · 14105 laboratórios · 14106 faixas de interpretação do solo · 14107 faixas adequadas na folha · 14108 calagem e adubação por cultura
  - Processos: 14201 análise de pragas (com foto, recomendação e geração de OS) · 14202 análise de solo (coleta → laudo → V%/CTC, classes, calagem, gessagem, NPK e OS de calagem/gessagem) · 14203 análise foliar (coleta → laudo → deficiência/excesso e o que fazer)
  - Relatórios: 14301 análises de pragas · 14302 espécies de pragas por cultura · 14303 fertilidade do solo (corretivo por talhão) · 14304 análises foliares
  - Valores de referência de demonstração baseados no Boletim 100 do IAC; ficam editáveis nas manutenções
- **12 Tratos e Serviços** — tipos de serviço, ordens de serviço, aprovação pelo agrônomo, relatório de OS.
- **31 Estoque** — famílias, grupos e PDM, materiais, entrada, consulta, posição e movimentações.
- **32 Compras** — fornecedores, ordens de compra (normal ou imediata), aprovação pelo gestor acima de R$ 2.000 (limite ajustável), entrada de nota fiscal por XML da NF-e ou digitada, com conferência contra a ordem; ao confirmar, os itens entram no estoque e as parcelas em contas a pagar. Relatório de compras.
- **Modo app (celular)** — no celular o Início tem nove atalhos conforme o perfil, um aviso à vista e, para o gestor, o saldo; nas telas, o detalhe fica dobrado e abre ao tocar; o menu é curto. O sistema inteiro fica na web, e no celular em "Abrir o sistema completo".
- **21 Frota e máquinas** — 21101 máquinas · 21201 abastecimento (horímetro + litros, baixa do diesel) · 21202 revisões · 21301 consumo de cada máquina contra o histórico dela.
- **O motivo** — no talhão, a diferença para a média dos outros já colhidos é repartida em reais por hectare (produção, colheita, insumo, diesel, consertos…) e fecha a conta; na máquina, separa consumo e preço do diesel. Mostra também os registros que podem explicar: quebra (21203), praga, solo, idade do canavial.
- **12203 Uso de insumo no talhão** (baixa no estoque) · **13 Colheita** — 13201 lançamento · 13301 produtividade.
- **71 Custo por talhão** — 71101 preço de venda · 71102 preço de custo (média das notas ou digitado) · 71201 gasto direto · 71301 lucro por talhão (R$/ha, preço de empate, a conta aberta, CSV). Despesas gerais do contas a pagar são divididas por hectare; insumos e combustíveis não, porque já entram pelo uso.
- **32204 Cotação com fornecedores** — mesma lista para várias revendas (link do WhatsApp), comparação pelo total com frete, e a escolhida vira ordem de compra.
- **Indicadores** — 01302 painel com link próprio (`/#indicadores`) para abrir no computador · 21301 painel de máquinas · 14305 mapa de calor dos talhões (pragas pela última análise em 90 dias, ou lucro). O mapa é ilustrativo: tamanho pela área, posição não é a do terreno.
- **Termômetro dos insumos** (32302) — ureia, fosfatado e potássio: preço em reais, quantas sacas pagam 1 tonelada contra o costume, projeção do Banco Mundial, efeito do dólar na compra e o que a pessoa pagou nas notas. Dados de `/api/insumos` (`worker/insumos.js`: Comex Stat + Banco Central) ou, sem eles, da tabela do Banco Mundial em `insumos.js`.
- **Preço-alvo** (51101) — avisa no app quando a cotação chega no preço que a pessoa quer.
- **41 Financeiro** — contas (caixa e bancos), categorias, clientes, contas a pagar e a receber com parcelas e baixa com um toque, painel do módulo, fluxo de caixa por semana/mês e relatório por categoria.
- **Assistente "Ok, MeuIAgro"** (pág. 00001 e botão flutuante em todas as telas) — pedido por voz ou texto vira um painel (movimentações financeiras, contas a pagar/receber, vendas, fluxo de caixa, chuva, clima, plantio, estoque, compras, análises, resumo do dia); os números vêm do sistema e a IA só entende o pedido e responde perguntas livres. Painel pode ser salvo, ouvido e enviado no WhatsApp.
- **Hoje no agro** (letreiro girando no topo da tela inicial; tocar abre o painel com detalhes) — tempo de onde a pessoa está (Open-Meteo; a localização do celular é lida uma vez ao abrir o app e o GPS desliga em seguida; sem permissão, cidade aproximada pelo IP em `/api/local`; mostra o nome da fazenda se estiver a até 15 km de uma do cadastro), dólar e euro (AwesomeAPI, com reserva pelo Cloudflare) e as cotações acompanhadas (51101): boi, milho, soja, açúcar cristal, etanol e café vêm sozinhos dos indicadores Cepea/Esalq pelo serviço do app no Cloudflare (`/api/cotacoes`), açúcar de Nova York pela bolsa; o que não tem indicador (ATR, praça, cooperativa) é digitado. Guarda os últimos valores para quando estiver sem internet; só busca no app instalado/site, não dentro do claude.ai.
- **WhatsApp automático** (pág. 61102) — com o WhatsApp oficial da Meta configurado nos segredos do Cloudflare, o relatório do assistente chega sozinho no WhatsApp da pessoa (ou de um técnico), inclusive quando o pedido diz "me manda no WhatsApp" ou vem da Siri. Quem escreve para o número do MeuIAgro recebe um link que monta o relatório no app e devolve no WhatsApp. Fora da janela de 24 h da Meta, vai o modelo aprovado `relatorio_meuiagro` com um resumo. A chave de envio fica só no aparelho. Sem configuração, continua o botão que abre o WhatsApp.
- Perfis: **Técnico de campo**, **Agrônomo responsável** e **Gestor / proprietário** (aprova compras).

### Desenhado, mas ainda não no protótipo

- Sugestões (estoque baixo, manutenção) e "Onde comprar" (lojas da região + ofertas online).
- Assistente MeuIAGRO e lançamento rápido offline no celular.

## Base de demonstração

10 fazendas com nomes próprios (001 Boa Vista, 002 São Paulo, 003 Minas Gerais, 004 São Sebastião, 005 São Lucas, 006 Santa Helena, 007 Santa Rita, 008 Esperança, 009 Três Irmãos, 010 Recanto do Sol) mais a 900 Sede Administrativa, com ~57 talhões (cana em vários cortes, batata e amendoim em reforma). Análises de pragas e cigarrinha, OS, laudos de solo e foliar, plantio e chuva usam essas fazendas. Talhão aparece como "Fazenda · T código" (ex.: Boa Vista · T03).

## Identidade visual

- Fontes: Space Grotesk (títulos) + Inter (texto). As telas de Recomendação/Compras usam Archivo nos títulos.
- Verde principal `#2F6B3A` / escuro `#1F4D2B` / claro `#E4EDE3`, fundo `#F6F5EF`, texto `#1A1F16`.
- Linguagem simples, botões grandes (≥ 44 px), pensado para quem está no campo.
