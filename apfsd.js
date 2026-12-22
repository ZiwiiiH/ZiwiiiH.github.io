(() => {
  const $ = query => document.querySelector(query)
  const glyphs = [...document.querySelectorAll('.glyphs button')]
  glyphs.forEach((btn,i)=>{
    btn.onclick=()=>select(glyphs,btn.getAttribute('aria-pressed')==='true'?-1:i)
    btn.onblur=()=>select(glyphs,-1)
    btn.onkeydown=e=>{if(e.key==='Escape')select(glyphs,-1)}
  })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const select = (buttons,n) => buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===n))
  const state=new URLSearchParams(location.hash.slice(1))
  // Earlier language links stored the active tab. Treat that value as a position in the flow.
  const oldGroup=state.get('materials')
  if(state.get('at')==='design'&&['posters','booklet','live'].includes(oldGroup)&&!state.has('chapter')){
    document.fonts.ready.then(()=>document.getElementById(oldGroup).scrollIntoView({behavior:'instant'}))
  }

  // The strip supports keyboard and hover navigation without opening a viewer.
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
    f.tabIndex=0
    f.addEventListener('focus',()=>{if(f.matches(':focus-visible'))feature(i,true)})
    f.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      feature(i+(e.key==='ArrowLeft'?-1:1),true)
      frames[field].focus({preventScroll:true})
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
})()
