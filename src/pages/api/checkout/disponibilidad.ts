import type {APIRoute} from 'astro';
import {checkoutEnv,launchReady} from '@/lib/checkout/config';
export const prerender=false;
export const GET:APIRoute=async ({locals,url})=>{
 const env=checkoutEnv(locals);
 let ready=false;
 if(launchReady(env,url)){
  try{ready=Boolean(await env.NOVIXA_LIVE_ORDERS!.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='novixa_live_orders'").first());}catch{}
 }
 return Response.json({ready},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
};
