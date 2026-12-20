import { attributionFromSearch, funnelDedupeKey, planPriceCents, sanitizeAttribution, type Attribution, type FunnelEventName, type FunnelSpace } from './funnel-events';
declare global { interface Window { fbq?: (...args: unknown[]) => void } }
const ANON_KEY='clareia:funnel-anonymous-id', ATTR_KEY='clareia:funnel-attribution', SENT_PREFIX='clareia:funnel-sent:';
function storage(){try{return window.localStorage}catch{return null}}
export function anonymousId(){const s=storage();let id=s?.getItem(ANON_KEY)||'';if(!id){id=crypto.randomUUID();s?.setItem(ANON_KEY,id)}return id}
export function captureAttribution():Attribution{const current=attributionFromSearch(window.location.search,window.location.pathname);const s=storage();let saved:Attribution={};try{saved=sanitizeAttribution(JSON.parse(s?.getItem(ATTR_KEY)||'{}'))}catch{}const merged={...saved,...Object.fromEntries(Object.entries(current).filter(([,v])=>v))};s?.setItem(ATTR_KEY,JSON.stringify(merged));return merged}
export function trackFunnel(event:FunnelEventName,opts:{subject?:string;space?:FunnelSpace;valueCents?:number}={}){
 if(typeof window==='undefined')return;
 const attribution=captureAttribution();const subject=opts.subject||anonymousId();const dedupeKey=funnelDedupeKey(event,subject);const sentKey=SENT_PREFIX+dedupeKey;const s=storage();
 if(s?.getItem(sentKey))return;s?.setItem(sentKey,new Date().toISOString());
 const valueCents=opts.valueCents??(opts.space?planPriceCents(opts.space):undefined);
 const params={content_name:'Clareia',content_category:opts.space||'landing',currency:'BRL',...(valueCents?{value:valueCents/100}:{})};
 try{window.fbq?.(event==='AtivacaoClareia'||event==='ViewPaywall'?'trackCustom':'track',event,params,{eventID:dedupeKey})}catch{}
 const body=JSON.stringify({event,anonymousId:anonymousId(),dedupeKey,space:opts.space,valueCents,attribution});
 try{if(navigator.sendBeacon?.('/api/funnel',new Blob([body],{type:'application/json'})))return}catch{}
 void fetch('/api/funnel',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>undefined);
}
