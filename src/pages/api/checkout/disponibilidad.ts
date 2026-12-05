import type {APIRoute} from 'astro';
import {checkoutEnv,launchReady,orderSchemaReady} from '@/lib/checkout/config';
export const prerender=false;
export const GET:APIRoute=async ({locals,url})=>{
 const env=checkoutEnv(locals);
 const ready=launchReady(env,url)&&await orderSchemaReady(env);
 return Response.json({ready},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
};
