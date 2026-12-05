import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {Miniflare,Response} from 'miniflare';
const origin='https://cart-qa.novixa.pages.dev';
const path='/pago/pedido-prueba/';
const preview='local-fixtures-preview-only-301133';
const owner='local-fixtures-owner-only-401133-extra';
let voucher;
const mf=new Miniflare({
 modules:true,modulesRoot:resolve('dist/_worker.js'),scriptPath:resolve('dist/_worker.js/index.js'),
 compatibilityDate:'2024-09-25',compatibilityFlags:['nodejs_compat'],
 bindings:{BOLD_MODE:'test',BOLD_TEST_ORIGIN:origin,NOVIXA_PREVIEW_PASSWORD:preview,NOVIXA_CART_OWNER_PASSWORD:owner,BOLD_IDENTITY_KEY:'mock-identity-only',BOLD_SECRET_KEY:'mock-secret-only'},
 d1Databases:{NOVIXA_ORDERS:'b2e7fc1c-201b-4d03-82f7-fa4256559435'},
 serviceBindings:{ASSETS:()=>new Response('asset', {status:404})},
 outboundService:(request)=>{return new URL(request.url).hostname==='payments.api.bold.co'?new Response(JSON.stringify(voucher??{}),{headers:{'content-type':'application/json'}}):new Response('unavailable',{status:502});}
});
const ba='Basic '+btoa('novixa:'+preview);
const fetch=async (p, args={})=>{
 const headers={authorization:ba,...args.headers};
 const opts={headers,redirect:'manual'};
 if(args.fields){
  opts.method='POST';opts.body=new URLSearchParams(args.fields).toString();
  Object.assign(headers,{'content-type':'application/x-www-form-urlencoded','content-length':String(Buffer.byteLength(opts.body)),origin});
 }
 return mf.dispatchFetch(new URL(p,origin).href,opts);
};
const loc=r=>r.headers.get('location');
const cookie=r=>r.headers.get('set-cookie')?.split(';')[0];
const check=(r,want)=>assert.equal(r.status,want);
try{
 const db=await mf.getD1Database('NOVIXA_ORDERS');
 const admin=await fetch(path+'?panel=1',{fields:{action:'entrar',password:owner}});check(admin,303);const credential=cookie(admin);assert.ok(credential);
 const init=await fetch(path+'?panel=1',{headers:{cookie:credential},fields:{action:'iniciar-piloto'}});check(init,303);
 let res=await fetch(path,{headers:{authorization:''}});check(res,200);assert.doesNotMatch(await res.text(),/Cantidad: Audífonos/);
 res=await fetch(path+'?producto=pocketprint-mini-impresora');check(res,200);const cart=await res.text();assert.match(cart,/PocketPrint/);assert.match(cart,/pocketprint-thumb.webp/);assert.match(cart,/Finalizar compra/);
 res=await fetch(path,{fields:{action:'crear','audifonos-enc-hifi':'2','pocketprint-mini-impresora':'1',subtotal:'1',name:'Comprador QA',phone:'3000000000',email:'demo@example.com',department:'Antioquia',city:'Itagüí',barrio:'Barrio Demo',address:'Calle de Prueba 1',detail:'Apto 101'}});
 const err= res.status!==303 ? (await res.clone().text()).match(/role="alert"[^>]*>[^<]*/)?.[0] : '';
 assert.equal(res.status,303,err);const customer=cookie(res);assert.ok(customer);const orderPath=loc(res);
 res=await fetch(orderPath,{headers:{cookie:customer}});check(res,200);const waiting=await res.text();assert.match(waiting,/269\.000/);assert.match(waiting,/Pendiente de cotizar/);assert.doesNotMatch(waiting,/Calle de Prueba 1|demo@example.com|Guardar guía/);
 res=await fetch(orderPath);assert.match(await res.text(),/Pedido no disponible/);

 const adminOrder=orderPath.replace('?','?panel=1&');
 res=await fetch(adminOrder,{headers:{cookie:customer}});assert.doesNotMatch(await res.text(),/Calle de Prueba 1/);
 res=await fetch(adminOrder,{headers:{cookie:credential}});const details=await res.text();assert.match(details,/Calle de Prueba 1/);assert.match(details,/Barrio Demo/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'cotizar',shipping:'12000'}});check(res,303);
 res=await fetch(orderPath,{fields:{action:'bold',amount:'1000'},headers:{cookie:customer}});check(res,200);const payment=await res.text();assert.match(payment,/281\.000/);assert.match(payment,/total(?:&quot;|&#34;):281000/);assert.doesNotMatch(payment,/mock-secret-only/);
 let {id,payment_ref}=await db.prepare('SELECT id,payment_ref FROM novixa_cart_orders').first();
 assert.match(payment_ref,/^NX-/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'cotizar',shipping:'20000'}});assert.match(await res.text(),/no se puede cambiar/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'guia',guide:'000000000000'}});assert.match(await res.text(),/solo después de verificar el pago/);
 voucher={reference_id:payment_ref,payment_status:'APPROVED',total:123,transaction_id:'MOCK123'};
 res=await fetch(orderPath,{headers:{cookie:customer},fields:{action:'verificar'}});assert.match(await res.text(),/Todavía no hay un pago verificado/);
 await db.prepare('UPDATE novixa_cart_orders SET checked_at=0 WHERE id=?').bind(id).run();
 voucher.total=281000;
 res=await fetch(orderPath,{headers:{cookie:customer},fields:{action:'verificar'}});check(res,303);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'guia',guide:'000000000000'}});check(res,303);
 res=await fetch(adminOrder,{headers:{cookie:credential}});assert.match(await res.text(),/Copiar para WhatsApp/);
 res=await fetch(orderPath,{headers:{cookie:customer}});const tracking=await res.text();assert.match(tracking,/000000000000/);assert.match(tracking,/https:\/\/envia.co\/rastreo\//);
 res=await mf.dispatchFetch('https://novixa.lat'+path,{headers:{authorization:ba},redirect:'manual'});assert.equal(res.status,404);
 console.log('OK: entrada de catálogo, pedido, privacidad, cotización, cobro, monto exacto, verificación y guía; Bold simulado localmente.');
}finally{await mf.dispose();}
