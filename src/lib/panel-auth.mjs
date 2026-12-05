const utf8=new TextEncoder();
const hex=(bytes)=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const unhex=(s)=>Uint8Array.from(s.match(/../g),x=>Number.parseInt(x,16));
const normalize=(s)=>typeof s==='string'?s.trim().toLowerCase():'';
export const ttl=900;
export const allowedPanelOrigin=(url)=>url.origin==='https://novixa.lat';
export function panelAccount(env){
 const email=normalize(env.NOVIXA_PANEL_EMAIL),password=env.NOVIXA_PANEL_PASSWORD;
 return /^(?=.{6,254}$)[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(email)&&typeof password==='string'&&password.length>=24&&password.length<=128&&!/[\x00-\x1f\x7f]/.test(password)?{email,password}:null;
}
export const validLoginPost=(request,url)=>request.method==='POST'&&request.headers.get('origin')===url.origin&&
 /^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type')??'');
export async function readLoginForm(request){
 const data=request.body?.getReader();
 if(!data)return null;
 const decoder=new TextDecoder();
 let text='';
 let size=0;
 try{
  while(true){const {done,value}=await data.read();if(done)break;size+=value.byteLength;if(size>2048)return null;text+=decoder.decode(value,{stream:true});}
 }finally{void data.cancel().catch(()=>{});}
 return new URLSearchParams(text+decoder.decode());
}
const macKey=(value)=>crypto.subtle.importKey('raw',utf8.encode(value),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
export async function credentialsMatch(account,email,password){
 if(!account||typeof password!=='string'||password.length<1||password.length>128||typeof email!=='string'||email.length>254)return false;
 const seed=await crypto.subtle.digest('SHA-256',utf8.encode(account.password));
 const key=await crypto.subtle.importKey('raw',seed,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 const context='novixa-admin-login\0';
 const sig=await crypto.subtle.sign('HMAC',key,utf8.encode(context+JSON.stringify([account.email,account.password])));
 return crypto.subtle.verify('HMAC',key,sig,utf8.encode(context+JSON.stringify([normalize(email),password])));
}
const sessionText=(account,payload)=>utf8.encode('novixa-orders-session:v1\0'+account.email+'\0'+payload);
export async function mintSession(account,now=Math.floor(Date.now()/1000)){
 const payload=(now+ttl)+'.'+hex(crypto.getRandomValues(new Uint8Array(16)));
 const sig=await crypto.subtle.sign('HMAC',await macKey(account.password),sessionText(account,payload));
 return payload+'.'+hex(sig);
}
export async function validSession(account,value,now=Math.floor(Date.now()/1000)){
 if(!account||typeof value!=='string'||!/^\d{10}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value))return false;
 const [until,nonce,signature]=value.split('.');
 if(Number(until)<=now||Number(until)>now+ttl)return false;
 return crypto.subtle.verify('HMAC',await macKey(account.password),unhex(signature),sessionText(account,until+'.'+nonce));
}
