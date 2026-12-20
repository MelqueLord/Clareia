import { env } from 'cloudflare:workers';
import { funnelDedupeKey, sanitizeAttribution, type Attribution, type FunnelEventName, type FunnelSpace } from './funnel-events';
export type FunnelRecord={event:FunnelEventName;userId?:string|null;anonymousId?:string|null;dedupeKey:string;space?:FunnelSpace|null;valueCents?:number|null;attribution?:Attribution};
export async function recordFunnelEvent(input:FunnelRecord){
 if(!env.DB)return false;const a=sanitizeAttribution(input.attribution||{});
 try{const r=await env.DB.prepare(`INSERT OR IGNORE INTO funnel_events(id,event_name,user_id,anonymous_id,dedupe_key,space,value_cents,currency,utm_source,utm_medium,utm_campaign,utm_content,utm_term,fbclid,landing_path,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
 .bind(crypto.randomUUID(),input.event,input.userId||null,input.anonymousId||null,input.dedupeKey.slice(0,300),input.space||null,input.valueCents||null,'BRL',a.utmSource||null,a.utmMedium||null,a.utmCampaign||null,a.utmContent||null,a.utmTerm||null,a.fbclid||null,a.landingPath||null,Date.now()).run();return Boolean(r.meta.changes)}catch{return false}
}
export async function sendMetaPurchase(input:{paymentId:string;userId:string;space:FunnelSpace;valueCents:number;email?:string|null}){
 const pixelId=env.META_PIXEL_ID?.trim(),token=env.META_CAPI_ACCESS_TOKEN?.trim();if(!pixelId||!/^\d+$/.test(pixelId)||!token)return false;
 const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.trim().toLowerCase()))),b=>b.toString(16).padStart(2,'0')).join('');
 try{const response=await fetch(`https://graph.facebook.com/v21.0/${pixelId}/events`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({access_token:token,data:[{event_name:'Purchase',event_time:Math.floor(Date.now()/1000),event_id:funnelDedupeKey('Purchase',input.paymentId),action_source:'website',user_data:{external_id:await hash(input.userId),...(input.email?{em:await hash(input.email)}:{})},custom_data:{currency:'BRL',value:input.valueCents/100,content_name:'Clareia',content_category:input.space}}]})});return response.ok}catch{return false}
}
