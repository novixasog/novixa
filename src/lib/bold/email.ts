import type { BoldEnv } from './env';
export async function deliverNew(env:BoldEnv,id:string){
 const {NOVIXA_ORDERS:db,NOVIXA_ORDER_MAILER:mailer,NOVIXA_ORDER_EMAIL:email,NOVIXA_ORDER_EMAIL_FROM:from,NOVIXA_ORDER_EMAIL_TO:to}=env;
 if(!db||(!mailer&&(!email||!from||!to)))return;
 const claim=await db.prepare("UPDATE bold_email_outbox SET state='sending', claimed_at=unixepoch() WHERE order_id=? AND state='pending'").bind(id).run();
 if(!claim.meta.changes)return;
 const o=await db.prepare('SELECT sku,product_cop,shipping_cop FROM bold_orders WHERE id=?').bind(id).first<{sku:string;product_cop:number;shipping_cop:number}>();
 if(!o)return;
 // A failure leaves a recoverable outbox entry for operator review, not a second blind send.
 const subject='[PRUEBA] NOVIXA: pago aprobado '+id;
 const text='Pedido de prueba '+id+'\nProducto: '+o.sku+'\nTotal simulado: '+(o.product_cop+o.shipping_cop)+' COP\nNo despachar.';
 if(mailer){
  const result=await mailer.fetch(new Request('https://novixa-mailer.internal/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject,text})}));
  if(!result.ok)throw Error('El servicio de correo no confirmó el envío.');
 } else await email!.send({to:to!,from:from!,subject,text});
 await db.prepare("UPDATE bold_email_outbox SET state='sent', sent_at=unixepoch() WHERE order_id=? AND state='sending'").bind(id).run();
}
