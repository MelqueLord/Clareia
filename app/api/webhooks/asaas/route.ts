import { env } from 'cloudflare:workers';
import { asaasPriceCents, webhookTokenIsValid, type AsaasWebhookPayload } from '../../../../lib/asaas';
import { recordFunnelEvent, sendMetaPurchase } from '../../../../lib/funnel-server';
import { funnelDedupeKey } from '../../../../lib/funnel-events';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function paidUntil(now: number) {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(date.getUTCDate() + 2);
  return date.getTime();
}

function userIdFromReference(value: string | null | undefined) {
  return value?.startsWith('clareia:') ? value.slice('clareia:'.length) : null;
}

export async function POST(req: Request) {
  if (!env.DB) return reply({ error: 'Banco indisponível.' }, 503);
  if (!req.headers.get('content-type')?.includes('application/json')) return reply({ error: 'Conteúdo inválido.' }, 415);
  if (!await webhookTokenIsValid(req.headers.get('asaas-access-token'))) return reply({ error: 'Token inválido.' }, 401);

  const payload = await req.json().catch(() => null) as AsaasWebhookPayload | null;
  if (!payload?.id || !payload.event) return reply({ error: 'Evento inválido.' }, 400);

  const now = Date.now();
  const subscriptionId = payload.payment?.subscription || payload.subscription?.id || null;
  const paymentId = payload.payment?.id || null;
  await env.DB.prepare(`
    INSERT OR IGNORE INTO billing_events(id,event_type,provider_payment_id,provider_subscription_id,received_at)
    VALUES(?,?,?,?,?)
  `).bind(payload.id, payload.event, paymentId, subscriptionId, now).run();

  const event = await env.DB.prepare('SELECT processed_at FROM billing_events WHERE id=?')
    .bind(payload.id).first<{ processed_at: number | null }>();
  if (event?.processed_at) return reply({ ok: true, duplicate: true });

  const referenceUserId = userIdFromReference(payload.payment?.externalReference || payload.subscription?.externalReference);
  const account = subscriptionId
    ? await env.DB.prepare('SELECT a.user_id,a.billing_period_ends_at,u.space,u.email FROM account_access a JOIN user u ON u.id=a.user_id WHERE a.provider_subscription_id=?')
      .bind(subscriptionId).first<{ user_id: string; billing_period_ends_at: number | null; space: 'pf'|'mei'; email: string }>()
    : referenceUserId
      ? await env.DB.prepare('SELECT a.user_id,a.billing_period_ends_at,u.space,u.email FROM account_access a JOIN user u ON u.id=a.user_id WHERE a.user_id=?')
        .bind(referenceUserId).first<{ user_id: string; billing_period_ends_at: number | null; space: 'pf'|'mei'; email: string }>()
      : null;

  if (!account) return reply({ ok: true, matched: false });

  const overdueEvents = new Set(['PAYMENT_OVERDUE']);
  const canceledEvents = new Set(['PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CHARGEBACK_DISPUTE', 'PAYMENT_DELETED']);
  const subscriptionCanceledEvents = new Set(['SUBSCRIPTION_DELETED', 'SUBSCRIPTION_INACTIVATED']);

  // A card payment may emit PAYMENT_CONFIRMED and PAYMENT_RECEIVED as separate
  // events. A PIX confirmation can be provisional, so activate PIX only when
  // Asaas reports it as received. Keep the payment ID as the last grant to
  // avoid extending one billing cycle twice for those two card events.
  const paymentIsPaid = Boolean(paymentId) && (
    payload.event === 'PAYMENT_RECEIVED' ||
    (payload.event === 'PAYMENT_CONFIRMED' && payload.payment?.billingType !== 'PIX')
  );
  if (paymentIsPaid) {
    await env.DB.prepare(`
      UPDATE account_access
      SET status='active',billing_period_ends_at=MAX(COALESCE(billing_period_ends_at,0),?),provider_payment_id=?,subscription_requested_at=NULL,updated_at=?
      WHERE user_id=? AND (provider_payment_id IS NULL OR provider_payment_id<>?)
    `).bind(paidUntil(now), paymentId, now, account.user_id, paymentId).run();
    const valueCents = payload.payment?.value && payload.payment.value > 0 ? Math.round(payload.payment.value * 100) : asaasPriceCents(account.space);
    const inserted = await recordFunnelEvent({ event: 'Purchase', userId: account.user_id, dedupeKey: funnelDedupeKey('Purchase', paymentId!), space: account.space, valueCents });
    if (inserted) await sendMetaPurchase({ paymentId: paymentId!, userId: account.user_id, space: account.space, valueCents, email: account.email });
  } else if (overdueEvents.has(payload.event)) {
    await env.DB.prepare(`
      UPDATE account_access SET status='past_due',updated_at=?
      WHERE user_id=? AND (billing_period_ends_at IS NULL OR billing_period_ends_at<=?)
    `).bind(now, account.user_id, now).run();
  } else if (canceledEvents.has(payload.event) || subscriptionCanceledEvents.has(payload.event)) {
    await env.DB.prepare("UPDATE account_access SET status='canceled',updated_at=? WHERE user_id=?")
      .bind(now, account.user_id).run();
  }

  await env.DB.prepare('UPDATE billing_events SET processed_at=? WHERE id=?').bind(now, payload.id).run();
  return reply({ ok: true, matched: true });
}
