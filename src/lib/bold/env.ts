type Prepared = {
 bind(...values:unknown[]): Prepared;
 first<T=Record<string,unknown>>():Promise<T|null>;
 run():Promise<{meta:{changes:number}}>;
};
type Email = {send(message:{to:string;from:string;subject:string;text:string}):Promise<unknown>};
export type BoldEnv={
 BOLD_MODE?:string;
 BOLD_TEST_ORIGIN?:string;
 NOVIXA_PREVIEW_PASSWORD?:string;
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
export const isBoldTest=(env:BoldEnv,url:URL)=>env.BOLD_MODE==='test'&&url.origin===env.BOLD_TEST_ORIGIN&&url.protocol==='https:'&&url.hostname.endsWith('.pages.dev')&&Boolean(env.NOVIXA_ORDERS&&env.BOLD_IDENTITY_KEY&&env.BOLD_SECRET_KEY&&env.BOLD_MERCHANT_ID&&typeof env.BOLD_WEBHOOK_SECRET==='string');
export async function hasPreviewAccess(env:BoldEnv,request:Request){
 const supplied=request.headers.get('authorization')??'';
 if(!env.NOVIXA_PREVIEW_PASSWORD||env.NOVIXA_PREVIEW_PASSWORD.length<24||!supplied.startsWith('Basic ')||supplied.length>500)return false;
 const enc=new TextEncoder();
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(supplied)));
 const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('Basic '+btoa('novixa:'+env.NOVIXA_PREVIEW_PASSWORD))));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
export const noCache={'Cache-Control':'no-store'};
