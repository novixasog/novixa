/** Horizontal swipe changes one slide; vertical scrolling and small taps do not. */
export function swipeDirection(dx,dy){
  return Math.abs(dx)>=30 && Math.abs(dx)>1.18*Math.abs(dy) ? (dx<0?1:-1) : 0;
}
export const CAROUSEL_INTERVAL_MS=2000;

/** Handle native touch separately so iOS does not cancel the gesture on image links. */
export function bindCarouselGesture(stage,{signal,onStep,onActive}){
  let start=null,dragged=false,suppressUntil=0;
  const options={signal};
  const allowed=target=>{
    if(!(target instanceof Element))return false;
    if(target.closest('button,input,select,textarea,summary,[role="button"]'))return false;
    const anchor=target.closest('a');
    return !anchor || !!target.closest('[data-carousel-image],img,picture');
  };
  const reset=()=>{
    const ended=start;
    start=null;dragged=false;
    if(ended?.type==='pointer'&&stage.hasPointerCapture?.(ended.id)){
      try{stage.releasePointerCapture(ended.id)}catch{}
    }
    stage.removeAttribute('data-dragging');
    stage.style.removeProperty('--swipe-x');
    onActive(false);
  };
  const begin=(id,x,y,type,target)=>{
    if(start||!allowed(target))return;
    start={id,x,y,type};dragged=false;suppressUntil=0;onActive(true);
  };
  const move=(id,x,y,type,event)=>{
    if(!start||start.id!==id||start.type!==type)return;
    const dx=x-start.x,dy=y-start.y;
    if(!dragged&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.25){reset();return}
    if(!dragged&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*1.12){
      dragged=true;stage.setAttribute('data-dragging','');
      if(type==='pointer'){try{stage.setPointerCapture(id)}catch{}}
    }
    if(dragged){
      if(event.cancelable)event.preventDefault();
      stage.style.setProperty('--swipe-x',`${Math.max(-180,Math.min(180,dx*.72))}px`);
    }
  };
  const finish=(id,x,y,type,event)=>{
    if(!start||start.id!==id||start.type!==type)return;
    const direction=swipeDirection(x-start.x,y-start.y);
    if(dragged||direction){suppressUntil=Date.now()+450;if(type==='touch'&&event.cancelable)event.preventDefault()}
    reset();if(direction)onStep(direction);
  };
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return;
    begin(e.pointerId,e.clientX,e.clientY,'pointer',e.target);
  },options);
  stage.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY,'pointer',e),options);
  stage.addEventListener('pointerup',e=>finish(e.pointerId,e.clientX,e.clientY,'pointer',e),options);
  stage.addEventListener('pointercancel',e=>{if(start?.type==='pointer'&&start.id===e.pointerId)reset()},options);
  stage.addEventListener('lostpointercapture',e=>{if(e.target===stage&&start?.type==='pointer'&&start.id===e.pointerId)reset()},options);
  stage.addEventListener('pointerleave',e=>{if(start?.type==='pointer'&&e.pointerType==='mouse'&&!dragged)reset()},options);
  stage.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){if(start?.type==='touch')reset();return}
    const t=e.changedTouches[0];if(t)begin(t.identifier,t.clientX,t.clientY,'touch',e.target);
  },{signal,passive:true});
  stage.addEventListener('touchmove',e=>{
    if(start?.type!=='touch')return;
    if(e.touches.length!==1){reset();return}
    const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(t)move(t.identifier,t.clientX,t.clientY,'touch',e);
  },{signal,passive:false});
  stage.addEventListener('touchend',e=>{
    if(start?.type!=='touch')return;
    const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(t)finish(t.identifier,t.clientX,t.clientY,'touch',e);
  },{signal,passive:false});
  stage.addEventListener('touchcancel',()=>{if(start?.type==='touch')reset()},options);
  stage.addEventListener('dragstart',e=>{if(start)e.preventDefault()},options);
  stage.addEventListener('click',e=>{
    if(e.detail!==0&&Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();suppressUntil=0}
  },{signal,capture:true});
}
