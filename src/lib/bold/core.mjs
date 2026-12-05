const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const SKU=['pocketprint-mini-impresora','audifonos-enc-hifi'];
export const demoShipping=(sku)=>sku==='pocketprint-mini-impresora'?21000:13000;
export const cities=['Itagüí','Medellín'];
export const orderPattern=/^NX-[a-f0-9]{32}$/i;
export const amountFor=(product,shipping)=>Number.isSafeInteger(product)&&product>0&&Number.isSafeInteger(shipping)&&shipping>=0?product+shipping:null;
export async function checkoutSignature(id,amount,secret){
 return hex(await crypto.subtle.digest('SHA-256',encoder.encode(id+amount+'COP'+secret)));
}
export async function webhookSignatureIsValid(raw,signature,secret){
 if(typeof secret!=='string'||!/^[\da-f]{64}$/i.test(signature??''))return false;
 const bytes=typeof raw==='string'?encoder.encode(raw):new Uint8Array(raw);
 let binary=''; for(const b of bytes)binary+=String.fromCharCode(b);
 // HMAC with an empty key is equivalent to a one-byte zero key for SHA-256.
 const key=await crypto.subtle.importKey('raw',secret===''?new Uint8Array(1):encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),encoder.encode(btoa(binary)));
}
export function approvedEvent(event,merchant){
 const d=event?.data;
 if(event?.type!=='SALE_APPROVED'||typeof merchant!=='string'||!merchant||d?.merchant_id!==merchant||d?.amount?.currency!=='COP')return null;
 const id=d?.metadata?.reference, payment=d?.payment_id, amount=d?.amount?.total;
 if(typeof id!=='string'||!orderPattern.test(id)||typeof payment!=='string'||!/^[a-z0-9_-]{4,100}$/i.test(payment)||!Number.isSafeInteger(amount)||amount<=0)return null;
 return {id,payment,amount};
}
