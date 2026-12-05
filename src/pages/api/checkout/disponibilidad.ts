import type {APIRoute} from 'astro';
import {checkoutEnv,launchReady,orderSchemaReady,checkoutPolicy} from '@/lib/checkout/config';
import {publicSeller} from '@/lib/checkout/seller.mjs';
import {allowedPanelOrigin} from '@/lib/panel-auth.mjs';
export const prerender=false;
export const GET:APIRoute=async ({locals,url})=>{
 const env=checkoutEnv(locals);
 const ready=launchReady(env,url)&&await orderSchemaReady(env);
 const legal=allowedPanelOrigin(url)&&Boolean(checkoutPolicy(env)&&publicSeller(env.NOVIXA_LEGAL_SELLER));
 return Response.json({ready,legal},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
};
