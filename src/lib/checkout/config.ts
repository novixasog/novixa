import { env as cloudflareEnv } from 'cloudflare:workers';
import {allowedPanelOrigin,panelAccount,validSession} from '@/lib/panel-auth.mjs';
import {publicSeller} from './seller.mjs';
type Statement={
 bind(...args:unknown[]):Statement;
 first<T=Record<string,unknown>>():Promise<T|null>;
 all<T=Record<string,unknown>>():Promise<{results:T[]}>;
 run():Promise<{meta:{changes:number}}>;
};
type LiveEnv={
 NOVIXA_CHECKOUT_LIVE?:string;
 NOVIXA_LEGAL_SELLER?:string;
 NOVIXA_CHECKOUT_POLICY_VERSION?:string;
 NOVIXA_CHECKOUT_PRIVACY_PATH?:string;
 NOVIXA_CHECKOUT_TERMS_PATH?:string;
 NOVIXA_BOLD_LIVE_IDENTITY?:string;
 NOVIXA_BOLD_LIVE_SECRET?:string;
 NOVIXA_BOLD_LIVE_MERCHANT?:string;
 NOVIXA_LIVE_ORDERS?:{prepare(sql:string):Statement;batch(queries:Statement[]):Promise<unknown[]>};
 NOVIXA_PANEL_EMAIL?:string;
 NOVIXA_PANEL_PASSWORD?:string;
};
export const checkoutEnv=(locals:App.Locals)=>(cloudflareEnv as unknown as LiveEnv);
const legalPath=(s:string|undefined)=>typeof s==='string'&&/^\/legal\/[a-z0-9-]{2,60}\/$/.test(s);
export function checkoutPolicy(env:LiveEnv){
 const version=env.NOVIXA_CHECKOUT_POLICY_VERSION,privacy=env.NOVIXA_CHECKOUT_PRIVACY_PATH,terms=env.NOVIXA_CHECKOUT_TERMS_PATH;
 return typeof version==='string'&&/^\d{4}-\d{2}-\d{2}[a-z0-9-]{0,16}$/.test(version)&&legalPath(privacy)&&legalPath(terms)&&privacy!==terms?
 {version,privacy:privacy!,terms:terms!}:null;
}
export const launchReady=(env:LiveEnv,url:URL)=>Boolean(allowedPanelOrigin(url)&&env.NOVIXA_CHECKOUT_LIVE==='yes'&&env.NOVIXA_LIVE_ORDERS&&
 env.NOVIXA_BOLD_LIVE_IDENTITY&&env.NOVIXA_BOLD_LIVE_SECRET&&env.NOVIXA_BOLD_LIVE_SECRET.length>=16&&panelAccount(env)&&checkoutPolicy(env)&&publicSeller(env.NOVIXA_LEGAL_SELLER));
export async function orderSchemaReady(env:LiveEnv){
 if(!env.NOVIXA_LIVE_ORDERS)return false;
 try{
  const result=await env.NOVIXA_LIVE_ORDERS.prepare("SELECT COUNT(*) AS total FROM sqlite_master WHERE type='table' AND name IN ('novixa_live_orders','novixa_live_order_consent')").first<{total:number}>();
  return result?.total===2;
 }catch{return false;}
}
export const ownerActive=(env:LiveEnv,cookie:string|undefined)=>validSession(panelAccount(env),cookie);
export async function readBounded(request:Request,max:number){
 const reader=request.body?.getReader();
 if(!reader)return null;
 const bytes=new Uint8Array(max);let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(size+value.length>max)return null;bytes.set(value,size);size+=value.length;}}
 finally{void reader.cancel().catch(()=>{});}
 return bytes.slice(0,size);
}
export async function readForm(request:Request,url:URL){
 if(request.headers.get('origin')!==url.origin||!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type')??''))return null;
 const data=await readBounded(request,8192);
 return data?new URLSearchParams(new TextDecoder().decode(data)):null;
}
