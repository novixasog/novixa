import type { APIRoute } from 'astro';
import { approvedEvent, webhookSignatureIsValid } from '@/lib/bold/core.mjs';
import { boldEnv, isBoldTest, noCache } from '@/lib/bold/env';

export const prerender=false;
const out=(status=200)=>new Response(null,{status,headers:noCache});
export const POST:APIRoute=async ({request,locals,url})=>{
 const env=boldEnv(locals),db=env.NOVIXA_ORDERS;
 if(!isBoldTest(env,url)||!db||!env.BOLD_MERCHANT_ID||typeof env.BOLD_WEBHOOK_SECRET!=='string')return out(503);
 try{
  const reader=request.body?.getReader();
  if(!reader)return out(400);
  const chunks:Uint8Array[]=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768)return out(413);chunks.push(value);}}
  finally{void reader.cancel().catch(()=>{});}
  const raw=new Uint8Array(size);let off=0;for(const chunk of chunks){raw.set(chunk,off);off+=chunk.byteLength;}
  if(!await webhookSignatureIsValid(raw,request.headers.get('x-bold-signature'),env.BOLD_WEBHOOK_SECRET))return out(401);
  let body;try{body=JSON.parse(new TextDecoder().decode(raw));}catch{return out(400);}
  const e=approvedEvent(body,env.BOLD_MERCHANT_ID);
  if(!e)return out();
  await db.prepare("UPDATE bold_orders SET state='paid', bold_payment_id=? WHERE id=? AND state='pending' AND product_cop+shipping_cop=? AND NOT EXISTS (SELECT 1 FROM bold_orders WHERE bold_payment_id=?)").bind(e.payment,e.id,e.amount,e.payment).run();
  // Persist the notification before acknowledging it. The mail sender uses a separate task.
  const ctx=(locals as App.Locals & {runtime?:{ctx?:{waitUntil(p:Promise<void>):void}}}).runtime?.ctx;
  if(ctx&&(env.NOVIXA_ORDER_MAILER||(env.NOVIXA_ORDER_EMAIL&&env.NOVIXA_ORDER_EMAIL_FROM&&env.NOVIXA_ORDER_EMAIL_TO))){
   const {deliverNew}=await import('@/lib/bold/email');
   ctx.waitUntil(deliverNew(env,e.id).catch(()=>{}));
  }
  return out();
 }catch{return out(503);}
};
