import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,readdir} from 'node:fs/promises';
import {createHmac} from 'node:crypto';
import {Miniflare,Response,convertV4MiniflareOptions} from 'miniflare';
const origin='https://novixa.lat';
const path='/comprar/';
const email='owner@example.com', secret='mock-secret-only-0123456789';
const owner='local-fixtures-owner-only-401133-extra';
let voucher;
const bundle=resolve('.cloudflare/output/v1/workers/default/bundle');
const files=await readdir(bundle,{recursive:true});
const modules=['entry.mjs',...files.filter(f=>f.endsWith('.mjs')&&f!=='entry.mjs')].map(f=>({type:'ESModule',path:resolve(bundle,f)}));
const mf=new Miniflare(convertV4MiniflareOptions({
 modules,kvNamespaces:['SESSION'],modulesRoot:bundle,
 compatibilityDate:'2026-08-04',compatibilityFlags:['nodejs_compat'],
 bindings:{NOVIXA_CHECKOUT_LIVE:'yes',NOVIXA_LEGAL_SELLER:JSON.stringify({name:'Comercio de prueba',nit:'100000-1',address:'Calle de pruebas 100, Colombia',email:'owner@example.com',phone:'+57 3000000000'}),NOVIXA_CHECKOUT_POLICY_VERSION:'2026-12-05',NOVIXA_CHECKOUT_PRIVACY_PATH:'/legal/privacidad/',NOVIXA_CHECKOUT_TERMS_PATH:'/legal/condiciones/',NOVIXA_PANEL_EMAIL:email,NOVIXA_PANEL_PASSWORD:owner,NOVIXA_BOLD_LIVE_IDENTITY:'mock-identity-only',NOVIXA_BOLD_LIVE_SECRET:secret},
 d1Databases:{NOVIXA_LIVE_ORDERS:'b2e7fc1c-201b-4d03-82f7-fa4256559435'},
 serviceBindings:{ASSETS:()=>new Response('asset', {status:404})},
 outboundService:(request)=>{return new URL(request.url).hostname==='payments.api.bold.co'?new Response(JSON.stringify(voucher??{}),{headers:{'content-type':'application/json'}}):new Response('unavailable',{status:502});}
}));

const fetch=async (p, args={})=>{
 const headers={...args.headers};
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
 const db=await mf.getD1Database('NOVIXA_LIVE_ORDERS');
 for(const file of ['migrations/0001_ventas_novixa.sql','migrations/0002_checkout_consent.sql'])for(const sql of (await readFile(file,'utf8')).split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(sql).run();
 const admin=await fetch('/panel/pedidos/',{fields:{action:'login',email,password:owner}});check(admin,303);const credential=cookie(admin);assert.ok(credential);
 let res;
 assert.deepEqual(await (await fetch('/api/checkout/disponibilidad/')).json(),{ready:true,legal:true});
 const image=await fetch('/_image');check(image,404);assert.equal(image.headers.get('cache-control'),'no-store');
 const outsider=await fetch('/comprar/?panel=1');check(outsider,303);assert.equal(outsider.headers.get('x-content-type-options'),'nosniff');assert.equal(outsider.headers.get('x-frame-options'),'DENY');
 const legal=await fetch('/legal/vendedor/');check(legal,200);assert.match(await legal.text(),/Dirección para notificaciones judiciales/);
 const byPhone=path+'?producto=audifonos-enc-hifi';
 const byPrinter=path+'?producto=pocketprint-mini-impresora';
 for(const [url,sku,other,price] of [[byPhone,'audifonos-enc-hifi','pocketprint-mini-impresora',/90\.000/],[byPrinter,'pocketprint-mini-impresora','audifonos-enc-hifi',/105\.000/]]){
  const page=await fetch(url);check(page,200);const html=await page.text();
  assert.match(html,new RegExp('name="'+sku+'"[^>]*value="1"'));
  assert.doesNotMatch(html,new RegExp('name="'+other+'"'));
  assert.match(html,price);assert.match(html,/Finalizar compra/);
 }
 for(const [sku,price] of [['dron-novixa',/980\.000/],['beats-solo-4',/150\.000/]]){
  const one=await fetch(path+'?producto='+sku);check(one,200);
  const html=await one.text();
  assert.match(html,new RegExp('max="1" name="'+sku+'"'));
  assert.match(html,price);
  assert.doesNotMatch(html,/name="audifonos-enc-hifi"/);
 }
 check(await fetch(path+'?producto=lanzador-hidrogel'),404);
 const all=path+'?carrito='+encodeURIComponent('audifonos-enc-hifi:1,pocketprint-mini-impresora:1,dron-novixa:1,beats-solo-4:1');
 const allPage=await fetch(all);check(allPage,200);assert.match(await allPage.text(),/1\.378\.000/);
 const combo=path+'?carrito='+encodeURIComponent('audifonos-enc-hifi:2,pocketprint-mini-impresora:1');
 res=await fetch(combo);check(res,200);const cart=await res.text();
 assert.match(cart,/name="audifonos-enc-hifi"[^>]*value="2"/);assert.match(cart,/name="pocketprint-mini-impresora"[^>]*value="1"/);
 assert.match(cart,/285\.000/);assert.match(cart,/Comprar por transferencia/);assert.match(cart,/novixa-lockup-2026.svg/);
 for(const q of ['?producto=no-vendido','?carrito=audifonos-enc-hifi:99','?producto=audifonos-enc-hifi&carrito=audifonos-enc-hifi:1'])check(await fetch(path+q),404);
 const fields={action:'crear',privacy_consent:'2026-12-05','audifonos-enc-hifi':'2','pocketprint-mini-impresora':'1',subtotal:'1',name:'Comprador QA',phone:'3000000000',email:'demo@example.com',department:'Antioquia',city:'Itagüí',barrio:'Barrio Demo',address:'Calle de Prueba 1',detail:'Apto 101'};
 const mixed=await fetch(byPhone,{fields});check(mixed,200);assert.match(await mixed.text(),/Revisa la cantidad del producto seleccionado/);
 assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM novixa_live_orders').first()).total,0);
 res=await fetch(combo,{fields});
 const err= res.status!==303 ? (await res.clone().text()).match(/role="alert"[^>]*>[^<]*/)?.[0] : '';
 assert.equal(res.status,303,err);assert.equal((await db.prepare('SELECT policy_version FROM novixa_live_order_consent').first()).policy_version,'2026-12-05');const customer=cookie(res);assert.ok(customer);const orderPath=loc(res);
 res=await fetch(orderPath,{headers:{cookie:customer}});check(res,200);const waiting=await res.text();assert.match(waiting,/285\.000/);assert.match(waiting,/Pendiente de cotizar/);assert.doesNotMatch(waiting,/Calle de Prueba 1|demo@example.com|Guardar guía/);
 res=await fetch(orderPath);assert.match(await res.text(),/Pedido no disponible/);

 const adminOrder=orderPath.replace('?','?panel=1&');
 res=await fetch(adminOrder,{headers:{cookie:customer}});assert.doesNotMatch(await res.text(),/Calle de Prueba 1/);
 res=await fetch(adminOrder,{headers:{cookie:credential}});const details=await res.text();assert.match(details,/Calle de Prueba 1/);assert.match(details,/Barrio Demo/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'cotizar',shipping:'12000',delivery_days:'3'}});check(res,303);
 res=await fetch(orderPath,{headers:{cookie:customer}});const quote=await res.text();assert.match(quote,/297\.000/);assert.match(quote,/281\.000/);assert.match(quote,/3 días hábiles/);
 res=await fetch(orderPath,{fields:{action:'bold',amount:'1000'},headers:{cookie:customer}});check(res,200);const payment=await res.text();assert.match(payment,/297\.000/);assert.match(payment,/total(?:&quot;|&#34;):297000/);assert.doesNotMatch(payment,/mock-secret-only/);
 let {id,payment_ref}=await db.prepare('SELECT id,payment_ref FROM novixa_live_orders').first();
 assert.match(payment_ref,/^NX-/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'cotizar',shipping:'20000',delivery_days:'3'}});assert.match(await res.text(),/no se puede cambiar/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'guia',guide:'000000000000'}});assert.match(await res.text(),/solo después de verificar el pago/);
 voucher={reference_id:payment_ref,payment_status:'APPROVED',total:123,transaction_id:'MOCK123'};
 res=await fetch(orderPath,{headers:{cookie:customer},fields:{action:'verificar'}});assert.match(await res.text(),/Todavía no hay un pago verificado/);
 const web='/api/checkout/bold';
 const notify=async (amount,key=secret)=>{
  const raw=JSON.stringify({type:'SALE_APPROVED',data:{merchant_id:'fixture-merchant',amount:{currency:'COP',total:amount},metadata:{reference:payment_ref},payment_id:'MOCK123'}});
  return mf.dispatchFetch(origin+web,{method:'POST',body:raw,headers:{'content-type':'application/json','x-bold-signature':createHmac('sha256',key).update(Buffer.from(raw).toString('base64')).digest('hex')}});
 };
 check(await notify(297000),503);
 assert.equal((await db.prepare('SELECT state FROM novixa_live_orders').first()).state,'paying');
 await db.prepare('UPDATE novixa_live_orders SET checked_at=0 WHERE id=?').bind(id).run();
 voucher={...voucher,total:297000};
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'verificar'}});
 check(res,303);
 assert.equal((await db.prepare('SELECT state FROM novixa_live_orders').first()).state,'paid');
 res=await fetch(adminOrder,{headers:{cookie:credential}});
 assert.match(await res.text(),/Preparar correo de confirmación al comprador/);
 res=await fetch(adminOrder,{headers:{cookie:credential},fields:{action:'guia',guide:'000000000000'}});check(res,303);
 res=await fetch(adminOrder,{headers:{cookie:credential}});assert.match(await res.text(),/Copiar para WhatsApp/);
 res=await fetch(orderPath,{headers:{cookie:customer}});const tracking=await res.text();assert.match(tracking,/000000000000/);assert.match(tracking,/https:\/\/envia.co\/rastreo\//);
 res=await mf.dispatchFetch('https://not-production.pages.dev'+path,{redirect:'manual'});assert.equal(res.status,503);assert.doesNotMatch(await res.text(),/Nombre y apellido/);
 console.log('OK: consentimiento, datos privados, cotización, cobro simulado y verificación iniciada por titular sin webhook.');
}finally{await mf.dispose();}
