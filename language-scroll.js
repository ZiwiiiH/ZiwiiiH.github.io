// A section offset cannot represent the end of two translations of different lengths.
function atPageEnd(){
  const root=document.scrollingElement
  return root.scrollTop>0 && root.scrollHeight-root.clientHeight-root.scrollTop<=1
}

;(()=>{
  if(new URLSearchParams(location.hash.slice(1)).get('end')!=='1' ||
     performance.getEntriesByType('navigation')[0]?.type!=='navigate')return

  // Late fonts, images and restored panels can all change the document height.
  const root=document.scrollingElement
  const controller=new AbortController()
  const {signal}=controller
  function align(){
    if(!signal.aborted)scrollTo({top:root.scrollHeight,behavior:'instant'})
  }
  const layout=new ResizeObserver(align)
  const release=()=>{
    controller.abort()
    layout.disconnect()
  }
  for(const type of ['wheel','touchstart','pointerdown','keydown','hashchange','pagehide']){
    addEventListener(type,release,{signal,passive:true,capture:true})
  }
  // Do not let browser scroll anchoring move a different element into place.
  root.style.overflowAnchor='none'
  signal.addEventListener('abort',()=>root.style.removeProperty('overflow-anchor'))
  layout.observe(document.body,{box:'border-box'})
  addEventListener('DOMContentLoaded',align,{signal,once:true})
  addEventListener('load',align,{signal,once:true})
  align()
  document.fonts.ready.then(align)
})()
