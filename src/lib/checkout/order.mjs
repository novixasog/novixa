// Límite por solicitud; el comercio confirma disponibilidad antes de cotizar.
export const stock = {'audifonos-enc-hifi':5,'pocketprint-mini-impresora':5,'dron-novixa':1,'beats-solo-4':1};
export const money = (v) => '$'+new Intl.NumberFormat('es-CO').format(v)+' COP';
export const tracking = 'https://envia.co/rastreo/';
export const validId = (s)=>typeof s==='string'&&/^NC-[a-f0-9]{32}$/.test(s);
export const token = ()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
export const hash = async (s)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
export function sanitizedCart(f,catalog){
 const items=[];
 for(const p of catalog){
  const raw=f.get(p.slug);
  if(typeof raw!=='string'||!/^\d{1,2}$/.test(raw))return null;
  const quantity=Number(raw), max=stock[p.slug];
  if(quantity>max||!Number.isSafeInteger(p.price)||p.price<=0)return null;
  if(!Number.isSafeInteger(p.transferPrice)||p.transferPrice<=0||p.transferPrice>p.price)return null;
  if(quantity)items.push({sku:p.slug,name:p.name,price:p.price,transferPrice:p.transferPrice,quantity});
 }
 return items.length?{items,subtotal:items.reduce((s,p)=>s+p.price*p.quantity,0)}:null;
}
const cf=(f,k,min,max)=>{
 const v=f.get(k);
 if(typeof v!=='string'||/[\x00-\x1f\x7f]/.test(v))return null;
 const s=v.trim().replace(/ {2,}/g,' ');
 return s.length>=min&&s.length<=max?s:null;
};
export function sanitizedDelivery(f){
 const name=cf(f,'name',3,90), department=cf(f,'department',3,60), city=cf(f,'city',2,60), barrio=cf(f,'barrio',2,80), address=cf(f,'address',5,140);
 const detail=cf(f,'detail',0,120), rawPhone=cf(f,'phone',9,20), email=cf(f,'email',0,100);
 const phone=rawPhone?.replace(/[\s()-]/g,'').replace(/^\+?57(?=\d{10}$)/,'');
 if(!name||!department||!city||!barrio||!address||detail===null||!/^3\d{9}$/.test(phone??'')||!email||(!/^[\w.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)))return null;

 return {name,phone,email,department,city,barrio,address,detail};
}
export const quotePrice=(s)=>typeof s==='string'&&/^\d{1,6}$/.test(s)&&Number(s)<=300000?Number(s):null;
export const quoteDays=(s)=>typeof s==='string'&&/^[1-9]\d?$/.test(s)&&Number(s)<=60?Number(s):null;
export const validGuide=(s)=>typeof s==='string'&&/^\d{12}$/.test(s);
export function paymentConfirmed(v,ref,amount){
 return v&&v.reference_id===ref&&v.payment_status==='APPROVED'&&Number.isSafeInteger(v.total)&&v.total===amount&&
 (!('currency' in v)||v.currency==='COP')&&typeof v.transaction_id==='string'&&/^[a-zA-Z0-9_-]{4,100}$/.test(v.transaction_id);
}
export const shippingMessage=(id,guide)=>'Hola, tu pedido NOVIXA '+id.slice(-8).toUpperCase()+' ya tiene guía ENVÍA: '+guide+'. Puedes rastrearla en '+tracking;
