import {test} from 'node:test';
import assert from 'node:assert/strict';
import {money,sanitizedCart,sanitizedDelivery,quotePrice,paymentConfirmed,validGuide,shippingMessage} from '../src/lib/bold/pedido.mjs';
const products=[
 {slug:'audifonos-enc-hifi',name:'Audífonos',price:85000},
 {slug:'pocketprint-mini-impresora',name:'PocketPrint',price:99000},
];
const form=(v)=>{const f=new FormData();for(const [k,x] of Object.entries(v))f.set(k,x);return f;};
test('precios calculados desde catálogo, no desde el navegador',()=>{
 const result=sanitizedCart(form({'audifonos-enc-hifi':'2','pocketprint-mini-impresora':'1',subtotal:'1',price:'0'}),products);
 assert.equal(result.subtotal,269000);
 assert.equal(result.items.length,2);
 assert.equal(money(result.subtotal+12000),'$281.000 COP');
 assert.equal(sanitizedCart(form({'audifonos-enc-hifi':'21','pocketprint-mini-impresora':'0'}),products),null);
 assert.equal(sanitizedCart(form({'audifonos-enc-hifi':'0','pocketprint-mini-impresora':'0'}),products),null);
});
test('entrega completa y piloto que rechaza teléfonos o correos reales',()=>{
 const d={name:'Comprador Demo',phone:'3000000000',email:'cliente@example.com',department:'Antioquia',city:'Itagüí',barrio:'Centro de prueba',address:'Calle 1 # 1-01',detail:'Apto 101'};
 const result=sanitizedDelivery(form(d));
 assert.equal(result.barrio,d.barrio);
 assert.equal(result.city,d.city);
 assert.equal(sanitizedDelivery(form({...d,barrio:''})),null);
 assert.equal(sanitizedDelivery(form({...d,phone:'3001234567'})),null);
 assert.equal(sanitizedDelivery(form({...d,email:'cliente@novixa.lat'})),null);
});
test('el envío puede ser gratis; debe validarse aprobación, monto y referencia de Bold',()=>{
 const valid={reference_id:'NX-demo',payment_status:'APPROVED',total:281000,transaction_id:'BT-01234'};
 assert.equal(quotePrice('0'),0);
 assert.equal(quotePrice('-1000'),null);
 assert.equal(paymentConfirmed(valid,'NX-demo',281000),true);
 assert.equal(paymentConfirmed({...valid,total:269000},'NX-demo',281000),false);
 assert.equal(paymentConfirmed({...valid,currency:'USD'},'NX-demo',281000),false);
 assert.equal(paymentConfirmed({...valid,payment_status:'PENDING'},'NX-demo',281000),false);
 assert.equal(paymentConfirmed({...valid,reference_id:'NX-otro'},'NX-demo',281000),false);
});
test('guía de 12 caracteres con link oficial y sin dirección',()=>{
 assert.equal(validGuide('012345678901'),true);
 assert.equal(validGuide('javascript:x'),false);
 const message=shippingMessage('NC-abcdef123456','012345678901');
 assert.match(message,/https:\/\/envia.co\/rastreo\//);
 assert.match(message,/012345678901/);
 assert.doesNotMatch(message,/Calle|@/);
});
