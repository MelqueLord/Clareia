# Medição do funil do Clareia

Eventos registrados sem duplicidade em `funnel_events` e enviados ao Meta Pixel quando configurado:

- `ViewContent` — visita à página de oferta/cadastro (uma vez por visitante, caminho e dia).
- `CompleteRegistration` — cadastro concluído (uma vez por usuário).
- `AtivacaoClareia` — primeiro lançamento/importação salvo no servidor (uma vez por usuário).
- `ViewPaywall` — tela de assinatura exibida (uma vez por usuário e vencimento do teste).
- `InitiateCheckout` — cobrança preparada no servidor (uma vez por pedido).
- `Purchase` — pagamento confirmado pelo webhook Asaas (uma vez por pagamento; o navegador não pode forjar este evento).

UTMs, `fbclid` e caminho de entrada são guardados no navegador e anexados aos eventos, permitindo consultar o funil por usuário e campanha.

## Configuração para publicar

1. Aplicar a migração `drizzle/0009_little_spyke.sql` no D1 de produção antes ou junto do deploy.
2. Definir `META_PIXEL_ID` com o ID do pixel/dataset do Clareia.
3. Opcional, recomendado para `Purchase` server-side: definir `META_CAPI_ACCESS_TOKEN` como segredo. Sem ele, a compra continua registrada internamente, mas não é enviada pela Conversions API.
4. Conferir no Gerenciador de Eventos: PageView, ViewContent, CompleteRegistration, AtivacaoClareia, ViewPaywall, InitiateCheckout e Purchase.
5. Consulta interna (admin): `GET /api/admin/funnel?days=30`.

Não otimizar campanha para cadastro gratuito isolado. Usar ativação como evento intermediário e Purchase como evento final quando houver volume.
