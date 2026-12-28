/** Local, ephemeral motion only. The device permission dialog, when necessary,
 * is triggered only by tapping the product picture, never during navigation. */
export function enableImmersive(el: HTMLElement, status: HTMLElement | null | undefined, update:(x:number,y:number)=>void){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const touch=window.matchMedia('(pointer: coarse)');
 const Orientation=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>})|undefined;
 let connected=false,asked=false,base:{b:number,g:number}|null=null,frame=0,x=0,y=0,fx=0,fy=0;
 const clamp=(v:number)=>Math.max(-1,Math.min(1,v));
 const queue=(a:number,b:number)=>{if(reduced.matches)return;x=clamp(a);y=clamp(b);if(!frame)frame=requestAnimationFrame(()=>{update(x,y);frame=0;});};
 const reset=()=>{if(frame)cancelAnimationFrame(frame);frame=0;update(0,0);};
 const say=(text:string)=>{if(status)status.textContent=text};
 const handle=(event:DeviceOrientationEvent)=>{
   if(reduced.matches||document.hidden||event.beta===null||event.gamma===null||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return;
   if(!base){base={b:event.beta,g:event.gamma};fx=0;fy=0;connected=true;say('Inclina el celular para explorar la perspectiva de la foto.');return;}
   const diff=(a:number,b:number)=>((a-b+540)%360)-180;
   fx=.75*fx+.25*clamp(diff(event.gamma,base.g)/21);
   fy=.75*fy+.25*clamp(diff(event.beta,base.b)/21);
   queue(fx,fy);
 };
 const start=()=>{if(Orientation&&touch.matches&&!reduced.matches&&!Orientation.requestPermission)window.addEventListener('deviceorientation',handle,{passive:true});};
 const stop=()=>{window.removeEventListener('deviceorientation',handle);base=null;connected=false;reset();};
 const pointer=(e:PointerEvent)=>{
   if(connected||reduced.matches||(e.pointerType==='touch'&&e.pressure===0))return;
   const r=el.getBoundingClientRect();queue((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);
 };
 el.addEventListener('pointermove',pointer,{passive:true});
 el.addEventListener('pointerdown',pointer,{passive:true});
 for(const e of ['pointerleave','pointercancel','pointerup'])el.addEventListener(e,()=>{if(!connected)reset();},{passive:true});
 if(Orientation&&touch.matches&&Orientation.requestPermission){
   say('Perspectiva automática. Toca la foto para permitir inclinación en iPhone.');
   el.addEventListener('click',async e=>{
     if(asked||connected||reduced.matches||(e.target instanceof HTMLElement&&e.target.closest('a,button,input,label')))return;
     asked=true;
     try{if(await Orientation.requestPermission?.()==='granted'){window.addEventListener('deviceorientation',handle,{passive:true});say('Inclina suavemente el teléfono.');}else{say('Mueve el dedo sobre la imagen para explorar la perspectiva.');}}
     catch{say('Mueve el dedo sobre la imagen para explorar la perspectiva.');}
   });
 }else start();
 reduced.addEventListener('change',()=>{if(reduced.matches){stop();say('Presentación estática según tu preferencia de movimiento reducido.')}else start();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){base=null;connected=false;reset();}});
 window.addEventListener('pagehide',stop,{once:true});
}
