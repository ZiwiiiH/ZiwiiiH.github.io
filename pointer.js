(() => {
  const fine=matchMedia('(any-hover:hover) and (any-pointer:fine) and (forced-colors:none)')
  // Keep the published default custom. A fresh local preview may be opened
  // through UU Remote in another browser, on another port, or from a file.
  const key='portfolio.cursor'
  const url=new URL(location.href)
  const choice=url.searchParams.get('cursor')
  const preview=url.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  const valid=value=>value==='native'||value==='custom'
  function preference(){
    for(const name of ['localStorage','sessionStorage']){
      try{
        const value=window[name].getItem(key)
        if(valid(value))return value
      }catch{ /* Storage can be restricted in embedded previews. */ }
    }
    return preview?'native':'custom'
  }
  let useNative=(valid(choice)?choice:preference())==='native'
  if(valid(choice)){
    for(const name of ['localStorage','sessionStorage']){
      try{window[name].setItem(key,choice)}catch{continue}
      url.searchParams.delete('cursor')
      try{history.replaceState(history.state,'',url)}catch{}
      break
    }
  }
  const native='video,iframe,input:not([type=range]),textarea,select,[contenteditable]:not([contenteditable=false]),:disabled,[inert]'
  const action='a[href],button:enabled,summary,[role=button],[role=link],[role=tab],input[type=range],#index-filters label:has(input:enabled),.skills,.club-strip,.trip-gallery,[data-camera],.image-stage,.viewer'
  const brightness=(r,g,b)=>.299*r+.587*g+.114*b

  // Read the nearest painted surface. For a gradient use its contrasting text.
  function background(el){
    const tab=el.closest('.case-nav .switch a')
    if(tab)return tab.hasAttribute('aria-current')?245:80
    for(let node=el;node;node=node.parentElement){
      const style=getComputedStyle(node)
      const rgb=style.backgroundColor.match(/[\d.]+/g)?.map(Number)
      if(rgb?.length>=3 && (rgb[3]??1)>.55)return brightness(...rgb)
      if(style.backgroundImage!=='none'){
        const text=style.color.match(/[\d.]+/g)?.map(Number)
        if(text?.length>=3)return 255-brightness(...text)
      }
    }
    return 255
  }

  // A small, cached colour map lets the native cursor change on photographs.
  // No screen capture or pixel readback on each mouse move.
  const maps=new WeakMap()
  const size=40
  function sample(img,x,y){
    if(!img.complete||!img.naturalWidth)return
    const box=img.getBoundingClientRect()
    if(x<box.left||x>=box.right||y<box.top||y>=box.bottom)return
    let map=maps.get(img)
    if(map?.src!==img.currentSrc){
      map={src:img.currentSrc}
      maps.set(img,map)
      try{
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=size
        const ctx=canvas.getContext('2d')
        ctx.drawImage(img,0,0,size,size)
        map.pixels=ctx.getImageData(0,0,size,size).data
      }catch{ /* File previews and cross-origin images may block reads. */ }
    }
    if(!map.pixels)return
    const style=getComputedStyle(img)
    const scale=style.objectFit==='contain'?Math.min:Math.max
    const ratio=scale(box.width/img.naturalWidth,box.height/img.naturalHeight)
    const [px,py]=style.objectPosition.split(' ').map(v=>v.endsWith('%')?parseFloat(v)/100:.5)
    const w=img.naturalWidth*ratio,h=img.naturalHeight*ratio
    const u=Math.floor(size*(x-box.left-(box.width-w)*px)/w)
    const v=Math.floor(size*(y-box.top-(box.height-h)*py)/h)
    if(u<0||u>=size||v<0||v>=size)return
    const i=(v*size+u)*4,p=map.pixels
    if(p[i+3]>128)return brightness(p[i],p[i+1],p[i+2])
  }

  let current,photo,interactive,base,dark,pointer
  function clear(){
    document.documentElement.removeAttribute('data-site-cursor')
    current=photo=null
    pointer?.remove()
  }
  function showCustom(el,x,y){
    if(!pointer){
      pointer=document.createElement('span')
      pointer.setAttribute('aria-hidden','true')
    }
    if(el!==current){
      current=el
      const container=el.closest('dialog[open]')||document.body
      if(pointer.parentNode!==container){
        container.append(pointer)
        // Keep the OS cursor hidden across hit-target changes, including links.
        document.documentElement.dataset.siteCursor='custom'
      }
      const active=el.closest(action)&&!el.closest('[aria-disabled=true]')
      const white=active?el.closest('.case-nav .switch a:not([aria-current])'):background(el)<145
      pointer.className='site-pointer'+(active?' action':'')+(white?' white':'')
    }
    pointer.style.transform='translate3d('+x+'px,'+y+'px,0)'
  }
  function update(e){
    if(!fine.matches||e.pointerType!=='mouse')return clear()
    // The transparent filter checkbox covers its label. Use the visible pill for cursor styling.
    const el=e.target.matches?.('#index-filters input[type=checkbox]')?e.target.parentElement:e.target
    if(el!==current&&(!(el instanceof Element)||el.closest(native)))return clear()
    if(!useNative)return showCustom(el,e.clientX,e.clientY)
    if(el!==current){
      current=el
      interactive=!!el.closest(action)&&!el.closest('[aria-disabled=true]')
      base=background(el)
      dark=base<145
      // Home project links span both the photograph and the text.
      photo=el.matches('img')?el:el.closest('article')?.querySelector('.photo img')
    }else if(!photo)return
    const tone=photo?sample(photo,e.clientX,e.clientY):undefined
    // Separate thresholds prevent flicker over midtones.
    dark=tone==null?base<145:tone<(dark?162:128)
    const name=interactive?(dark?'white':'ink'):(dark?'light':'grey')
    const root=document.documentElement
    if(root.dataset.siteCursor!==name)root.dataset.siteCursor=name
  }
  for(const type of ['pointerover','pointermove']){
    document.addEventListener(type,update,{capture:true,passive:true})
  }
  // A click can change the pill contrast without moving the pointer.
  document.getElementById('index-filters')?.addEventListener('change',e=>{
    if(!useNative||current!==e.target.parentElement)return
    dark=e.target.checked
    document.documentElement.dataset.siteCursor=dark?'white':'ink'
  })
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear()})
  document.addEventListener('pointercancel',clear)
  window.addEventListener('blur',clear)
  window.addEventListener('pagehide',clear)
  function syncMode(){
    const next=preference()==='native'
    if(useNative===next)return
    clear()
    useNative=next
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)syncMode()})
  window.addEventListener('pageshow',e=>{if(e.persisted)syncMode()})
  fine.addEventListener('change',clear)
})()
