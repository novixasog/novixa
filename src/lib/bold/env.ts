type Prepared = {
 bind(...values:unknown[]): Prepared;
 first<T=Record<string,unknown>>():Promise<T|null>;
 all<T=Record<string,unknown>>():Promise<{results:T[]}>;
 run():Promise<{meta:{changes:number}}>;
};
type Email = {send(message:{to:string;from:string;subject:string;text:string}):Promise<unknown>};
export type BoldEnv={
 BOLD_MODE?:string;
 BOLD_TEST_ORIGIN?:string;
 NOVIXA_PREVIEW_PASSWORD?:string;
 NOVIXA_CART_OWNER_PASSWORD?:string;
 NOVIXA_ORDER_MAILER?:{fetch(request:Request):Promise<Response>};
 BOLD_IDENTITY_KEY?:string;
 BOLD_SECRET_KEY?:string;
 BOLD_MERCHANT_ID?:string;
 BOLD_WEBHOOK_SECRET?:string;
 NOVIXA_ORDERS?:{prepare(sql:string):Prepared};
 NOVIXA_ORDER_EMAIL?:Email;
 NOVIXA_ORDER_EMAIL_FROM?:string;
 NOVIXA_ORDER_EMAIL_TO?:string;
};
export const boldEnv=(locals:App.Locals)=>(locals as App.Locals & {runtime?:{env?:BoldEnv}}).runtime?.env??{};
export const isBoldTest=(env:BoldEnv,url:URL)=>env.BOLD_MODE==='test'&&url.origin===env.BOLD_TEST_ORIGIN&&url.protocol==='https:'&&url.hostname.endsWith('.pages.dev')&&Boolean(env.NOVIXA_ORDERS&&env.BOLD_IDENTITY_KEY&&env.BOLD_SECRET_KEY);
export async function hasPreviewAccess(env:BoldEnv,request:Request){
 const supplied=request.headers.get('authorization')??'';
 if(!env.NOVIXA_PREVIEW_PASSWORD||env.NOVIXA_PREVIEW_PASSWORD.length<24)return false;
 const cookie=request.headers.get('cookie')?.match(/(?:^|; *|;)novixa_bold_test=(\d+\.[a-f0-9]{64})(?:;|$)/)?.[1];
 if(cookie&&await validSession(cookie,env.NOVIXA_PREVIEW_PASSWORD))return true;
 if(!supplied.startsWith('Basic ')||supplied.length>500)return false;
 const enc=new TextEncoder();
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(supplied)));
 const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('Basic '+btoa('novixa:'+env.NOVIXA_PREVIEW_PASSWORD))));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const utf8=new TextEncoder();
async function signSession(expiry:string,secret:string){
 const key=await crypto.subtle.importKey('raw',utf8.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,utf8.encode('novixa-bold-test:'+expiry))),v=>v.toString(16).padStart(2,'0')).join('');
}
async function validSession(cookie:string,secret:string){
 const [expiry,mac]=cookie.split('.');
 if(Number(expiry)<=Math.floor(Date.now()/1000)||mac.length!==64)return false;
 const good=await signSession(expiry,secret);
 let diff=0;for(let i=0;i<64;i++)diff|=mac.charCodeAt(i)^good.charCodeAt(i);
 return diff===0;
}
export async function previewSession(password:string,secret:string){
 if(password.length<24||password.length>100||secret.length<24||secret.length>100)return null;
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(password)));
 const b=new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(secret)));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
 if(diff)return null;
 const expiry=String(Math.floor(Date.now()/1000)+1800);
 return expiry+'.'+await signSession(expiry,secret);
}
export const noCache={'Cache-Control':'no-store'};
