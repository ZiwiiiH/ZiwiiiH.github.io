(() => {
  const $ = query => document.querySelector(query)
  const pieces = [...document.querySelectorAll('.proof:not(.on-site)')]
  const studies = [...document.querySelectorAll('[data-study]')]
  const glyphs = [...document.querySelectorAll('.glyphs button')]
  glyphs.forEach((btn,i)=>{
    btn.onclick=()=>select(glyphs,btn.getAttribute('aria-pressed')==='true'?-1:i)
    btn.onblur=()=>select(glyphs,-1)
    btn.onkeydown=e=>{if(e.key==='Escape')select(glyphs,-1)}
  })
  const scenes = [...document.querySelectorAll('.proof.on-site')]
  const dialog = $('#press-view')
  const stage = $('.press-stage')
  const image = stage.querySelector('img')
  const compare = $('.press-info .press-switch')
  const zoom = $('[data-size]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const animate = el => {
    if (!reduced.matches) el.animate([{opacity:.4,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'})
  }
  const select = (buttons,n) => buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===n))
  const state=new URLSearchParams(location.hash.slice(1))
  // Earlier language links stored the active tab. Treat that value as a position in the flow.
  const oldGroup=state.get('materials')
  if(state.get('at')==='design'&&['posters','booklet','live'].includes(oldGroup)&&!state.has('chapter')){
    document.fonts.ready.then(()=>document.getElementById(oldGroup).scrollIntoView({behavior:'instant'}))
  }

  // The picture spread keeps every original photograph available in the main lightbox.
  const strip=$('.field-strip')
  const frames=[...strip.children]
  const compact=matchMedia('(max-width: 700px)')
  let field=0
  function feature(i,move=false){
    field=(i+frames.length)%frames.length
    frames.forEach((f,n)=>f.classList.toggle('featured',n===field))
    $('.field-arrows span').textContent=String(field+1).padStart(2,'0')+' / 04'
    if(move&&compact.matches)strip.scrollTo({left:frames[field].offsetLeft,behavior:reduced.matches?'instant':'smooth'})
  }
  feature(Number(state.get('frame'))||0,true)
  let timer
  frames.forEach((f,i)=>{
    f.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse'||compact.matches)return
      clearTimeout(timer)
      timer=setTimeout(()=>feature(i),85)
    })
    f.addEventListener('pointerleave',()=>clearTimeout(timer))
    const button=f.querySelector('button')
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))feature(i,true)})
    button.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      feature(i+(e.key==='ArrowLeft'?-1:1),true)
      frames[field].querySelector('button').focus({preventScroll:true})
    })
  })
  strip.addEventListener('scroll',()=>{
    if(compact.matches)feature(Math.round(strip.scrollLeft/frames[1].offsetLeft))
  },{passive:true})
  compact.addEventListener('change',()=>feature(field,true))
  for(const btn of document.querySelectorAll('.field-arrows button')){
    btn.onclick=()=>feature(field+Number(btn.dataset.shift),true)
  }
  for(const a of document.querySelectorAll('[data-language]')){
    a.addEventListener('click',()=>{
      if(a.hasAttribute('aria-current'))return
      const params=new URLSearchParams(a.hash.slice(1))
      params.set('frame',field)
      a.hash=params.toString()
    })
  }

  const status=$('#proof-status')
  const finalStatus=status.textContent
  let collection=pieces
  let index=0, touch=null, pointer=null
  function magnify(on,x=.5,y=.5){
    if(on && !image.naturalWidth)return
    zoom.setAttribute('aria-pressed',on)
    zoom.textContent=on?'−':'＋'
    if(on){
      const width=Math.max(image.clientWidth*2.35,Math.min(1600,image.naturalWidth))
      stage.style.setProperty('--detail-width',width+'px')
    }
    stage.classList.toggle('inspect',on)
    const left=image.offsetLeft-stage.offsetLeft
    const top=image.offsetTop-stage.offsetTop
    stage.scrollLeft=on?left+image.clientWidth*x-stage.clientWidth/2:0
    stage.scrollTop=on?top+image.clientHeight*y-stage.clientHeight/2:0
  }
  function show(n,live=false) {
    index=(n+collection.length)%collection.length
    const art=collection[index]
    const photo=scenes.find(el=>el.dataset.proof===art.dataset.proof)
    const current=live&&photo?photo:art
    magnify(false)
    const title=art.dataset.title
    status.textContent=collection===studies?status.dataset.concept:finalStatus
    status.classList.toggle('concept-note',collection===studies)
    $('#proof-title').textContent=title
    $('#proof-note').textContent=current.dataset.noteText
    $('.press-pager span').textContent=String(index+1).padStart(2,'0')+' / '+String(collection.length).padStart(2,'0')
    compare.hidden=!photo
    select([...compare.children],Number(current===photo))
    image.alt=current.getAttribute('aria-label')
    image.src=current.href
    animate(image)
  }
  for(const tile of [...pieces,...scenes,...studies]){
    tile.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      collection=tile.hasAttribute('data-study')?studies:pieces
      dialog.showModal()
      show(Number(tile.dataset.study??tile.dataset.proof),scenes.includes(tile))
    })
  }
  const step=dir=>show(index+dir)
  $('[data-prev]').onclick=()=>step(-1)
  $('[data-next]').onclick=()=>step(1)
  $('[data-exit]').onclick=()=>dialog.close()
  zoom.onclick=()=>magnify(!stage.classList.contains('inspect'))
  ;[...compare.children].forEach((btn,i)=>btn.onclick=()=>show(index,i===1))
  dialog.addEventListener('close',()=>{magnify(false);image.removeAttribute('src')})
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      step(e.key==='ArrowRight'?1:-1)
    }
    if(['+','=','-'].includes(e.key)){
      e.preventDefault()
      magnify(e.key!=='-')
    }
  })
  // Native touch panning when zoomed. Only intercept a horizontal swipe at fit size.
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary){touch=null;return}
    if(e.button!==0)return
    const start={x:e.clientX,y:e.clientY,l:stage.scrollLeft,t:stage.scrollTop}
    if(e.pointerType==='touch'){touch=start;return}
    pointer=start
    if(stage.classList.contains('inspect')){
      stage.setPointerCapture(e.pointerId)
      stage.classList.add('dragging')
    }
  })
  stage.addEventListener('pointermove',e=>{
    if(!pointer||!stage.classList.contains('dragging'))return
    stage.scrollTo(pointer.l+pointer.x-e.clientX,pointer.t+pointer.y-e.clientY)
  })
  function reset(){pointer=touch=null;stage.classList.remove('dragging')}
  stage.addEventListener('pointercancel',reset)
  stage.addEventListener('pointerup',e=>{
    const start=e.pointerType==='touch'?touch:pointer
    reset()
    if(!start||!e.isPrimary)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    const large=stage.classList.contains('inspect')
    if(!large&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))return step(dx<0?1:-1)
    if(Math.hypot(dx,dy)>8)return
    const rect=image.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
    if(x<0||x>1||y<0||y>1)dialog.close()
    else magnify(!large,x,y)
  })
})()
