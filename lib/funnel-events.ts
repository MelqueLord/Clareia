export const FUNNEL_EVENTS = ['ViewContent','CompleteRegistration','AtivacaoClareia','ViewPaywall','InitiateCheckout','Purchase'] as const;
export type FunnelEventName = typeof FUNNEL_EVENTS[number];
export type FunnelSpace = 'pf' | 'mei';
export type Attribution = { utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string; utmTerm?: string; fbclid?: string; landingPath?: string };
const clean = (v: unknown, max = 200) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
export function sanitizeAttribution(input: unknown): Attribution {
  const x = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return { utmSource: clean(x.utmSource), utmMedium: clean(x.utmMedium), utmCampaign: clean(x.utmCampaign), utmContent: clean(x.utmContent), utmTerm: clean(x.utmTerm), fbclid: clean(x.fbclid, 500), landingPath: clean(x.landingPath, 300) };
}
export function attributionFromSearch(search: string, landingPath = '/'): Attribution {
  const p = new URLSearchParams(search);
  return sanitizeAttribution({ utmSource: p.get('utm_source'), utmMedium: p.get('utm_medium'), utmCampaign: p.get('utm_campaign'), utmContent: p.get('utm_content'), utmTerm: p.get('utm_term'), fbclid: p.get('fbclid'), landingPath });
}
export function isFunnelEvent(v: unknown): v is FunnelEventName { return typeof v === 'string' && (FUNNEL_EVENTS as readonly string[]).includes(v); }
export function planPriceCents(space: FunnelSpace) { return space === 'mei' ? 2990 : 1990; }
export function funnelDedupeKey(event: FunnelEventName, subject: string) { return `${event}:${subject}`.slice(0, 300); }
