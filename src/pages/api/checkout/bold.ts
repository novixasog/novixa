import type {APIRoute} from 'astro';
import {checkoutEnv, launchReady, readBounded} from '@/lib/checkout/config';
import {approvedEvent, webhookSignatureIsValid} from '@/lib/checkout/core.mjs';

export const prerender=false;
const out=(status=200)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export const POST:APIRoute=async ({request,locals,url})=>{
 const env=checkoutEnv(locals);
 if(!launchReady(env,url)||!env.NOVIXA_BOLD_LIVE_MERCHANT)return out(503);
 try{
  const body=await readBounded(request,32768);
  if(!body)return out(413);
  if(!await webhookSignatureIsValid(body,request.headers.get('x-bold-signature'),env.NOVIXA_BOLD_LIVE_SECRET))return out(401);
  let json;try{json=JSON.parse(new TextDecoder().decode(body));}catch{return out(400);}
  const e=approvedEvent(json,env.NOVIXA_BOLD_LIVE_MERCHANT);
  if(!e)return out();
  await env.NOVIXA_LIVE_ORDERS!.prepare("UPDATE novixa_live_orders SET state='paid',bold_transaction=? WHERE state='paying' AND payment_ref=? AND shipping IS NOT NULL AND subtotal+shipping=? AND NOT EXISTS (SELECT 1 FROM novixa_live_orders WHERE bold_transaction=?)").bind(e.payment,e.id,e.amount,e.payment).run();
  return out();
 }catch{return out(503);}
};
