import { hasPreviewAccess,previewSession,type BoldEnv } from './env';
export async function hasCartOwner(env:BoldEnv,request:Request){
 const key=env.NOVIXA_CART_OWNER_PASSWORD;
 if(!key||key.length<32||key===env.NOVIXA_PREVIEW_PASSWORD)return false;
 const val=request.headers.get('cookie')?.match(/(?:^|;\s*)novixa_cart_owner=(\d+\.[a-f0-9]{64})(?:;|$)/)?.[1];
 return Boolean(val&&await hasPreviewAccess({NOVIXA_PREVIEW_PASSWORD:key},new Request(request.url,{headers:{cookie:'novixa_bold_test='+val}})));
}
export async function cartOwnerSession(env:BoldEnv,pass:string){
 const key=env.NOVIXA_CART_OWNER_PASSWORD;
 return key&&key!==env.NOVIXA_PREVIEW_PASSWORD&&key.length>=32?previewSession(pass,key):null;
}
