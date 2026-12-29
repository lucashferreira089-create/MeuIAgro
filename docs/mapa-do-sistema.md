# Mapa do MeuIAgro

Situação em 02/12/2026. Versão visual: https://claude.ai/artifact/WMp3R8z6W8PhVTi8Swo61y (privada).

## Como as peças se ligam

```mermaid
flowchart LR
  C[Você + Claude<br/>Claude Code] -- envia --> G[GitHub<br/>MeuIAgro]
  G -- publica sozinho ~1 min --> CF[Cloudflare<br/>endereço do app]
  CF -- instala e atualiza --> CEL[Celulares<br/>app instalado, funciona offline]
  C -- publica cópia --> AI[claude.ai<br/>cópia do protótipo]
  SIRI[Siri / Atalhos] -- "Meu IAgro" + pedido --> CEL
  CEL -- relatório pronto --> W[WhatsApp<br/>seu ou de um técnico]
  CEL <-. dados ao vivo .-> SB[(Supabase)]
```

## Endereços

| O quê | Onde | Situação |
|---|---|---|
| App para instalar | https://meuiagro.lucas-hferreira089.workers.dev | No ar |
| Código | https://github.com/lucashferreira089-create/MeuIAgro (privado) | Atualizado |
| Protótipo no claude.ai | https://claude.ai/artifact/SHmEyZGvTUJAb3fzc1ktL8 | Atualizado |
| Telas desenhadas | ver `docs/origem.md` | Referência |
| Banco compartilhado | Supabase, projeto MeuIAgro (São Paulo) | Criado, com regras por perfil |
| Ambiente no Claude | "MeuIAgro" (escolher ao abrir sessão nova) | Criado |

## Fluxos que já funcionam

```mermaid
flowchart LR
  OC[Ordem de compra 32201] --> AP[Aprovação 32202<br/>acima de R$ 2.000] --> NF[Nota fiscal 32203<br/>XML, confere com a ordem] --> E[Estoque 31202] & CP[Contas a pagar 41201] --> FX[Fluxo de caixa 41301]
```

```mermaid
flowchart LR
  AN[Análise de pragas 14201] --> R[Recomendação<br/>praga × defensivo] --> OS[OS 12201<br/>agrônomo aprova 12202] --> AC[Aplicação concluída<br/>baixa no estoque]
  SO[Coleta de solo 14202] --> L[Laudo: V%, CTC, classes] --> RC[Calcário, gesso, NPK] --> OC2[OS de calagem<br/>já liberada]
```

```mermaid
flowchart LR
  V[Voz, texto ou Siri] --> P[Entende o pedido<br/>IA ou palavras-chave] --> D[Painel com números do sistema] --> WA[WhatsApp: seu ou do técnico 61101]
```

- **Lavoura:** plantio (11201), qualidade do plantio (11202), lançamento meteorológico (11203), transporte de muda (11204) → relatórios 11301 a 11305.
- **Sincronização (quando o Supabase entrar):** técnico lança, até sem sinal → sobe sozinho → todos recebem ao vivo.

## Módulos e telas

Código G M T SS: gestão, módulo, tipo (1 manutenção, 2 processo, 3 relatório), sequência.

- **11 Lavoura** — 11101 Safras · 11102 Culturas · 11103 Variedades · 11104 Fazendas · 11105 Talhões · 11106 Pontos meteorológicos · 11109 Desenho dos talhões · 11107 Equipes de plantio · 11108 Padrões de qualidade · 11201 Plantio · 11202 Qualidade do plantio · 11203 Lançamento meteorológico · 11204 Transporte do plantio · 11301 Precipitação · 11302 Plantio · 11303 Qualidade · 11304 Transporte · 11305 Meteorológico
- **12 Tratos e Serviços** — 12101 Tipos de serviço · 12201 Ordens de serviço · 12202 Aprovação de OS · 12301 OS por situação
- **14 Controle de Análises** — 14101 Pragas · 14102 Recomendações · 14103 Responsáveis técnicos · 14104 Agrofit · 14105 Laboratórios · 14106 Faixas do solo · 14107 Faixas na folha · 14108 Calagem e adubação · 14201 Análise de pragas · 14202 Análise de solo · 14203 Análise foliar · 14301 a 14304 relatórios
- **31 Estoque** — 31101 Famílias · 31102 Grupos e PDM · 31103 Materiais · 31201 Entrada · 31202 Consulta · 31301 Posição · 31302 Movimentações
- **32 Compras** — 32101 Fornecedores · 32201 Ordens de compra · 32202 Aprovação · 32203 Nota fiscal · 32301 Relatório
- **41 Financeiro** — 41101 Contas · 41102 Categorias · 41103 Clientes · 41201 A pagar · 41202 A receber · 41301 Fluxo de caixa · 41302 Por categoria
- **01 Geral (Agenda e aplicativo)** — 01101 Atualizações do aplicativo · 01201 Minha agenda (Siri, WhatsApp, "feito 2") · 01301 Agenda: feitos e pendentes
- **61 Colaboradores e técnicos** — 61101 Cadastro (WhatsApp) · 61102 WhatsApp automático (envio pela API oficial da Meta via `/api/whatsapp/*` no Cloudflare)
- **Fora dos módulos** — 00001 Assistente "Ok, MeuIAgro" · 00002 Conta e sincronização
- **13 Colheita** — 13201 Colheita · 13301 Produtividade
- **21 Frota e máquinas** — 21101 Máquinas · 21201 Abastecimento · 21202 Revisões · 21203 Quebras e consertos · 21301 Consumo e revisões
- **71 Custo por talhão** — 71101 Preço de venda · 71102 Preço de custo · 71201 Gasto direto · 71301 Lucro por talhão
- **32302 Termômetro dos insumos** — mercado de adubo (Comex Stat, Banco Central, Banco Mundial)
- **Indicadores** — 01302 Painel de indicadores (`/#indicadores`) · 14305 Mapa de calor dos talhões
- **Também novos** — 12203 Uso de insumo · 32204 Cotação com fornecedores
- **Ainda não começados** — 51 Vendas e contratos (só a 51101 Cotações acompanhadas, que alimenta o "Hoje no agro" da tela inicial com os indicadores do CEPEA via `/api/cotacoes`, o serviço `worker/index.js` no Cloudflare)

## Base de demonstração

10 fazendas + sede, 57 talhões, 9 análises de pragas, 22 laudos de solo, 5 foliares, 3 OS, 5 ordens de compra, 10 parcelas.

## Próximos passos

1. **Supabase** — criar projeto, colar `supabase/schema.sql`, mandar URL e chave anon.
2. **Revisão do agrícola** — tela por tela.
3. **Módulos em breve** — Vendas e contratos.
4. **Precisa de servidor** — WhatsApp automático, Siri respondendo em voz, IA livre no app instalado.

## Custos hoje

Cloudflare, GitHub e Supabase (plano gratuito): grátis. Lojas: opcional (Google Play US$ 25 uma vez; App Store US$ 99/ano). IA livre no app e WhatsApp automático: pago por uso, quando quiser.
