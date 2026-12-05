import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash,createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { amountFor,approvedEvent,checkoutSignature,webhookSignatureIsValid } from '../src/lib/bold/core.mjs';

const id='NX-'+('12'.repeat(16));
const event={type:'SALE_APPROVED',data:{merchant_id:'test-merchant',payment_id:'transfer-1',metadata:{reference:id},amount:{currency:'COP',total:112000}}};
const raw=Buffer.from(JSON.stringify(event));
const signed=createHmac('sha256','test-secret').update(raw.toString('base64')).digest('hex');

test('computes the total and signs the order on the server',async()=>{
 assert.equal(amountFor(99000,13000),112000);
 assert.equal(amountFor(99000,-1),null);
 assert.equal(await checkoutSignature(id,112000,'test-secret'),createHash('sha256').update(id+'112000COPtest-secret').digest('hex'));
});
test('only accepts the exact signed payload; test empty key is explicitly supported',async()=>{
 assert.equal(await webhookSignatureIsValid(raw,signed,'test-secret'),true);
 assert.equal(await webhookSignatureIsValid(Buffer.concat([raw,Buffer.from(' ')]),signed,'test-secret'),false);
 assert.equal(await webhookSignatureIsValid(raw,signed,undefined),false);
 assert.equal(await webhookSignatureIsValid(raw,createHmac('sha256','').update(raw.toString('base64')).digest('hex'),''),true);
});
test('amount, currency, reference and merchant are vetted; unapproved events do not count',()=>{
 assert.equal(approvedEvent(event,'test-merchant')?.amount,112000);
 assert.equal(approvedEvent(event,'another-merchant'),null);
 assert.equal(approvedEvent({...event,type:'SALE_REJECTED'},'test-merchant'),null);
 assert.equal(approvedEvent({...event,data:{...event.data,amount:{currency:'USD',total:112000}}},'test-merchant'),null);
 assert.equal(approvedEvent({...event,data:{...event.data,metadata:{reference:'other-reference'}}},'test-merchant'),null);
});
test('wrong amount sends no alert; retries result in one outbox entry',()=>{
 const db=new DatabaseSync(':memory:');try{
  db.exec(readFileSync(new URL('../migrations/0001_bold_orders.sql',import.meta.url),'utf8'));
  const code=readFileSync(new URL('../src/pages/api/bold/notificar.ts',import.meta.url),'utf8');
  const sql=code.match(/db\.prepare\("(UPDATE bold_orders[^"]+)"\)/)[1];
  const update=db.prepare(sql);
  db.prepare('INSERT INTO bold_orders (id,sku,product_cop,shipping_cop,city) VALUES (?,?,?,?,?)').run(id,'pocketprint-mini-impresora',99000,13000,'Itagüí');
  assert.equal(update.run('transfer-1',id,99000,'transfer-1').changes,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM bold_email_outbox').get().n,0);
  assert.equal(update.run('transfer-1',id,112000,'transfer-1').changes,1);
  assert.equal(update.run('transfer-1',id,112000,'transfer-1').changes,0);
  assert.deepEqual({...db.prepare('SELECT order_id,state FROM bold_email_outbox').get()},{order_id:id,state:'pending'});
 }finally{db.close();}
});
