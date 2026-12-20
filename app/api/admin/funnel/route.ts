import { env } from 'cloudflare:workers';
import { getFinanceUser } from '../../../../lib/session';
import { isTrialAdmin } from '../../../../lib/trial-admin';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Origem inválida.'},403);
 if(!env.DB)return reply({error:'Banco indisponível.'},503);
 const user=await getFinanceUser(req);if(!user||user.isTest||user.mustChangePassword||!isTrialAdmin(user))return reply({error:'Acesso restrito.'},403);
 const days=Math.min(365,Math.max(1,Number(new URL(req.url).searchParams.get('days'))||30));const since=Date.now()-days*86400000;
 const summary=await env.DB.prepare(`SELECT event_name AS event,COUNT(*) AS events,COUNT(DISTINCT COALESCE(user_id,anonymous_id)) AS people FROM funnel_events WHERE created_at>=? GROUP BY event_name ORDER BY MIN(created_at)`).bind(since).all();
 const byCampaign=await env.DB.prepare(`SELECT COALESCE(utm_campaign,'(sem campanha)') AS campaign,event_name AS event,COUNT(DISTINCT COALESCE(user_id,anonymous_id)) AS people FROM funnel_events WHERE created_at>=? GROUP BY campaign,event_name ORDER BY campaign,event_name`).bind(since).all();
 const recent=await env.DB.prepare(`SELECT event_name AS event,user_id AS userId,anonymous_id AS anonymousId,space,value_cents AS valueCents,utm_source AS utmSource,utm_campaign AS utmCampaign,created_at AS createdAt FROM funnel_events WHERE created_at>=? ORDER BY created_at DESC LIMIT 200`).bind(since).all();
 return reply({days,summary:summary.results,byCampaign:byCampaign.results,recent:recent.results});
}
