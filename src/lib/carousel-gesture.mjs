/** A horizontal gesture changes one slide; vertical scrolling and small taps do not. */
export function swipeDirection(dx,dy){
  return Math.abs(dx)>=48 && Math.abs(dx)>1.35*Math.abs(dy) ? (dx<0?1:-1) : 0;
}

/** Pointer gestures for mouse, touch and pen. No DOM changes outside the carousel. */
export function bindCarouselGesture(stage,{signal,onStep,onActive}){
  let start=null,dragged=false,suppressUntil=0;
  const options={signal};
  const reset=()=>{
    if(start && stage.hasPointerCapture?.(start.id)){
      try{stage.releasePointerCapture(start.id)}catch{}
    }
    start=null;dragged=false;
    stage.removeAttribute('data-dragging');
    stage.style.removeProperty('--swipe-x');
    onActive(false);
  };
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||start)return;
    const target=e.target;
    if(!(target instanceof Element))return;
    // Buttons and checkout links must still respond to normal clicks.
    if(target.closest('button,input,select,textarea,summary,[role="button"]'))return;
    const anchor=target.closest('a');
    if(anchor && !target.closest('img,picture,[data-carousel-image]'))return;
    start={id:e.pointerId,x:e.clientX,y:e.clientY};
    dragged=false;suppressUntil=0;onActive(true);
  },options);
  stage.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!dragged && Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)*1.2){reset();return}
    if(!dragged && Math.abs(dx)>9 && Math.abs(dx)>Math.abs(dy)*1.2){
      dragged=true;stage.setAttribute('data-dragging','');
      try{stage.setPointerCapture(e.pointerId)}catch{}
    }
    if(dragged){
      if(e.cancelable)e.preventDefault();
      stage.style.setProperty('--swipe-x',`${Math.max(-150,Math.min(150,dx*.48))}px`);
    }
  },options);
  stage.addEventListener('pointerup',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    const direction=swipeDirection(dx,dy);
    if(dragged||direction)suppressUntil=Date.now()+500;
    reset();
    if(direction)onStep(direction);
  },options);
  stage.addEventListener('pointercancel',()=>{if(start)reset()},options);
  stage.addEventListener('lostpointercapture',()=>{if(start)reset()},options);
  stage.addEventListener('pointerleave',e=>{
    if(start&&e.pointerType==='mouse'&&!dragged)reset();
  },options);
  stage.addEventListener('dragstart',e=>{if(start)e.preventDefault()},options);
  stage.addEventListener('click',e=>{
    if(e.detail!==0 && Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();suppressUntil=0}
  },{signal,capture:true});
}
