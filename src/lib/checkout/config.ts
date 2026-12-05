import {allowedPanelOrigin,panelAccount,validSession} from '@/lib/panel-auth.mjs';
type Statement={
 bind(...args:unknown[]):Statement;
 first<T=Record<string,unknown>>():Promise<T|null>;
 all<T=Record<string,unknown>>():Promise<{results:T[]}>;
 run():Promise<{meta:{changes:number}}>;
};
type LiveEnv={
 NOVIXA_CHECKOUT_LIVE?:string;
 NOVIXA_BOLD_LIVE_IDENTITY?:string;
 NOVIXA_BOLD_LIVE_SECRET?:string;
 NOVIXA_BOLD_LIVE_MERCHANT?:string;
 NOVIXA_LIVE_ORDERS?:{prepare(sql:string):Statement};
 NOVIXA_PANEL_EMAIL?:string;
 NOVIXA_PANEL_PASSWORD?:string;
};
export const checkoutEnv=(locals:App.Locals)=>(locals as App.Locals & {runtime?:{env?:LiveEnv}}).runtime?.env??{};
export const launchReady=(env:LiveEnv,url:URL)=>Boolean(allowedPanelOrigin(url)&&env.NOVIXA_CHECKOUT_LIVE==='yes'&&env.NOVIXA_LIVE_ORDERS&&
 env.NOVIXA_BOLD_LIVE_IDENTITY&&env.NOVIXA_BOLD_LIVE_SECRET&&env.NOVIXA_BOLD_LIVE_SECRET.length>=16&&env.NOVIXA_BOLD_LIVE_MERCHANT&&panelAccount(env));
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
