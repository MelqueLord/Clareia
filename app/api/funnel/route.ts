import { env } from 'cloudflare:workers';
import { getFinanceUser } from '../../../lib/session';
import { isFunnelEvent, sanitizeAttribution } from '../../../lib/funnel-events';
import { recordFunnelEvent } from '../../../lib/funnel-server';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){
 if((req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)||!req.headers.get('content-type')?.includes('application/json'))return reply({error:'Origem inválida.'},403);
 if(!env.DB)return reply({ok:false},503);
 const raw=await req.text();if(raw.length>5000)return reply({error:'Dados inválidos.'},400);
 let body:Record<string,unknown>;try{body=JSON.parse(raw)}catch{return reply({error:'Dados inválidos.'},400)}
 if(!isFunnelEvent(body.event)||body.event==='Purchase')return reply({error:'Evento inválido.'},400);
 const user=await getFinanceUser(req).catch(()=>null);
 const anonymousId=typeof body.anonymousId==='string'?body.anonymousId.slice(0,100):null;
 const dedupeKey=typeof body.dedupeKey==='string'&&body.dedupeKey?body.dedupeKey.slice(0,300):`${body.event}:${user?.authUserId||anonymousId||crypto.randomUUID()}`;
 const space=body.space==='pf'||body.space==='mei'?body.space:user?.defaultSpace||null;
 const valueCents=Number.isInteger(body.valueCents)&&Number(body.valueCents)>0&&Number(body.valueCents)<=1000000?Number(body.valueCents):null;
 const inserted=await recordFunnelEvent({event:body.event,userId:user&&!user.isTest?user.authUserId:null,anonymousId,dedupeKey,space,valueCents,attribution:sanitizeAttribution(body.attribution)});
 return reply({ok:true,inserted,duplicate:!inserted});
}
