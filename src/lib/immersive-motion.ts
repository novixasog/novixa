/** Shared, local-only orientation (no location, microphone, or network requests). */
type Sample={alpha:number|null,beta:number,gamma:number};
type Vector={x:number,y:number,z:number};
type Quaternion=[number,number,number,number];
const rad=Math.PI/180;
const clamp=(v:number)=>Math.max(-1,Math.min(1,v));
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const multiply=(a:Quaternion,b:Quaternion):Quaternion=>[
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
];
const quaternion=(s:Sample):Quaternion=>{
  const a=(s.alpha??0)*rad/2,b=s.beta*rad/2,g=s.gamma*rad/2;
  return multiply(multiply([0,0,Math.sin(a),Math.cos(a)],[Math.sin(b),0,0,Math.cos(b)]),[0,Math.sin(g),0,Math.cos(g)]);
};
/** Relative three-axis rotation, mapped into the current screen orientation. */
export function orientationOffset(base:Sample,current:Sample,angle=0):Vector{
  const a=quaternion(base), b=quaternion({...current,alpha:current.alpha??base.alpha});
  let [rx,ry,rz,w]=multiply([-a[0],-a[1],-a[2],a[3]],b);
  if(w<0){rx=-rx;ry=-ry;rz=-rz;w=-w;}
  const n=Math.hypot(rx,ry,rz),s=n>1e-8?2*Math.atan2(n,w)/(n*rad*23):0;
  const x=ry*s,y=rx*s,theta=angle*rad;
  return {x:clamp(x*Math.cos(theta)+y*Math.sin(theta)),y:clamp(y*Math.cos(theta)-x*Math.sin(theta)),z:clamp(rz*s)};
}
let shared:ReturnType<typeof makeMotion>|undefined;
const ZERO:Vector={x:0,y:0,z:0};
function makeMotion(){
  const root=document.documentElement;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const touch=window.matchMedia('(any-pointer: coarse)');
  const mobile=()=>touch.matches||navigator.maxTouchPoints>0;
  const Orientation=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>})|undefined;
  const subscribers=new Set<(v:Vector,active:boolean)=>void>();
  let base:Sample|null=null,prevAngle=0,active=false,pending=false,asked=false,denied=false,frame=0;
  let latest={...ZERO},smooth={...ZERO};
  const angle=()=>window.screen.orientation?.angle??(typeof window.orientation==='number'?window.orientation:0);
  function hint(){const el=document.querySelector<HTMLElement>('[data-nova-motion-hint]');if(el)el.hidden=!(mobile()&&Orientation?.requestPermission&&!reduced.matches&&!active&&!denied&&!asked);}
  function publish(v:Vector){
    latest=v;const amount=Math.hypot(v.x,v.y,v.z*.45),axis=amount||1;
    root.style.setProperty('--nova-tilt-x',v.x.toFixed(3));root.style.setProperty('--nova-tilt-y',v.y.toFixed(3));root.style.setProperty('--nova-tilt-z',v.z.toFixed(3));
    root.style.setProperty('--nova-tilt-axis-x',(-v.y/axis).toFixed(4));root.style.setProperty('--nova-tilt-axis-y',(v.x/axis).toFixed(4));root.style.setProperty('--nova-tilt-axis-z',(v.z*.45/axis).toFixed(4));
    root.style.setProperty('--nova-tilt-angle',(Math.min(1,amount)*12).toFixed(2)+'deg');
    for(const fn of subscribers)fn(v,active);
  }
  function reset(){if(frame)cancelAnimationFrame(frame);frame=0;base=null;active=false;root.removeAttribute('data-nova-tilt');smooth={...ZERO};publish(ZERO);hint();}
  function handle(e:DeviceOrientationEvent){
    if(!mobile()||reduced.matches||document.hidden||!finite(e.beta)||!finite(e.gamma))return;
    const next:Sample={alpha:finite(e.alpha)?e.alpha:null,beta:e.beta,gamma:e.gamma};const a=angle();
    if(!base||a!==prevAngle){base=next;prevAngle=a;smooth={...ZERO};active=true;root.dataset.novaTilt='active';hint();publish(ZERO);return;}
    const value=orientationOffset(base,next,a);smooth={x:smooth.x*.55+value.x*.45,y:smooth.y*.55+value.y*.45,z:smooth.z*.55+value.z*.45};
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;publish(smooth);});
  }
  // Listen immediately: Android and iOS with previously granted consent can start automatically.
  window.addEventListener('deviceorientation',handle,{passive:true});
  // Safari requires a genuine gesture for the first permission request. Never intercept links or purchases.
  const consent=async(e:MouseEvent)=>{
    if(!e.isTrusted||!mobile()||active||asked||pending||denied||reduced.matches||!Orientation?.requestPermission)return;
    if(!(e.target instanceof Element)||e.target.closest('a,button,input,select,textarea,label,summary,[role="button"],[contenteditable="true"]'))return;
    pending=true;asked=true;hint();
    try{const result=await Orientation.requestPermission();if(result!=='granted')denied=true;}
    catch{asked=false;}
    finally{pending=false;hint();}
  };
  document.addEventListener('click',consent,{capture:true,passive:true});
  reduced.addEventListener('change',()=>{if(reduced.matches)reset();else hint();});
  touch.addEventListener('change',()=>{if(!mobile())reset();else hint();});
  window.addEventListener('orientationchange',reset,{passive:true});
  window.screen.orientation?.addEventListener('change',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else hint();});
  window.addEventListener('pageshow',()=>{reset();hint();});
  window.addEventListener('pagehide',reset);
  hint();
  return {reduced,subscribe(fn:(v:Vector,active:boolean)=>void){subscribers.add(fn);fn(latest,active);},isActive:()=>active};
}
export function startSiteMotion(){return shared??=makeMotion();}

/** Per-view cursor fallback and shared orientation for every showroom/detail. */
export function enableImmersive(el:HTMLElement,status:HTMLElement|null|undefined,update:(x:number,y:number,z?:number)=>void){
  const motion=startSiteMotion();let frame=0,x=0,y=0;
  const queue=(a:number,b:number)=>{if(motion.reduced.matches)return;x=clamp(a);y=clamp(b);if(!frame)frame=requestAnimationFrame(()=>{frame=0;update(x,y,0);});};
  const reset=()=>{if(frame)cancelAnimationFrame(frame);frame=0;update(0,0,0);};
  const say=(text:string)=>{if(status&&status.textContent!==text)status.textContent=text;};
  motion.subscribe((v,active)=>{if(active){if(frame)cancelAnimationFrame(frame);frame=0;update(v.x,v.y,v.z);say('Inclina el celular para explorar la perspectiva.');}else{reset();say(motion.reduced.matches?'Presentación estática según tu preferencia de movimiento reducido.':'Perspectiva automática · mueve el cursor o inclina tu celular.');}});
  const pointer=(e:PointerEvent)=>{if(motion.isActive()||motion.reduced.matches||(e.pointerType==='touch'&&e.pressure===0))return;const r=el.getBoundingClientRect();if(r.width&&r.height)queue((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);};
  el.addEventListener('pointermove',pointer,{passive:true});el.addEventListener('pointerdown',pointer,{passive:true});
  for(const name of ['pointerleave','pointercancel','pointerup'])el.addEventListener(name,()=>{if(!motion.isActive())reset();},{passive:true});
}
