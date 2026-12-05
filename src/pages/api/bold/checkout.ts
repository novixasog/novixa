import type { APIRoute } from 'astro';
import { products } from '@/data/products';
import { amountFor, cities, checkoutSignature, demoShipping, SKU } from '@/lib/bold/core.mjs';
import { boldEnv, isBoldTest, hasPreviewAccess, noCache } from '@/lib/bold/env';

export const prerender=false;
const reply=(body:unknown,status:number)=>Response.json(body,{status,headers:noCache});
export const POST:APIRoute=async ({request,locals,url})=>{
 const env=boldEnv(locals);
 if(!isBoldTest(env,url)||!await hasPreviewAccess(env,request))return reply({error:'El pago en línea todavía no está disponible.'},503);
 if(request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json')
  return reply({error:'Solicitud inválida.'},403);
 const reader=request.body?.getReader();
 if(!reader)return reply({error:'Faltan datos.'},400);
 let raw='';
 try{
  const decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;if(value.byteLength>1024)return reply({error:'Solicitud demasiado grande.'},413);raw+=decoder.decode(value,{stream:true});if(raw.length>1024)return reply({error:'Solicitud demasiado grande.'},413);}
  raw+=decoder.decode();
 }finally{void reader.cancel().catch(()=>{});}
 let json;try{json=JSON.parse(raw);}catch{return reply({error:'Solicitud inválida.'},400);}
 const {sku,city}=json??{};
 if(!SKU.includes(sku)||!cities.includes(city))return reply({error:'Selecciona un producto y municipio del piloto.'},400);
 const product=products.find(p=>p.slug===sku);
 if(!product)return reply({error:'Producto no disponible.'},404);
 const shipping=demoShipping(sku); // FIJO FICTICIO DE PRUEBA, no es una tarifa de ENVÍA.
 const amount=amountFor(product.price,shipping);
 if(amount===null)return reply({error:'No se pudo calcular el total.'},503);
 const id='NX-'+crypto.randomUUID().replaceAll('-','');
 try{
  await env.NOVIXA_ORDERS!.prepare('INSERT INTO bold_orders (id,sku,product_cop,shipping_cop,city) VALUES (?,?,?,?,?)')
    .bind(id,sku,product.price,shipping,city).run();
  return reply({id,amount,product:product.price,shipping,currency:'COP',identity:env.BOLD_IDENTITY_KEY,
   integrity:await checkoutSignature(id,amount,env.BOLD_SECRET_KEY!),redirect:new URL('/pago/bold-resultado/',url.origin).href},200);
 }catch{return reply({error:'No se pudo registrar el pedido de prueba.'},503);}
};
