(() => {
  const album=document.querySelector('.club-album')
  const strip=album.querySelector('.club-strip')
  const keys=[...strip.children].map(card=>card.dataset.clubKey)
  const panels=[...album.querySelectorAll('.club-chapter')]
  const label=album.querySelector('.club-controls b')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const count=keys.length
  const wrap=i=>(i+count)%count
  const margin=3

  // Extend both edges of the native scroll area so the first photograph is centred too.
  const originals=[...strip.children]
  function copy(card){
    const clone=card.cloneNode(true)
    clone.setAttribute('aria-hidden','true')
    clone.tabIndex=-1
    return clone
  }
  strip.prepend(...originals.slice(-margin).map(copy))
  strip.append(...originals.slice(0,margin).map(copy))
  const cards=[...strip.children]
  const middle=i=>cards[i].offsetLeft+(cards[i].offsetWidth-strip.clientWidth)/2
  const nearest=()=>Math.max(0,Math.min(cards.length-1,Math.round((strip.scrollLeft-middle(0))/(middle(1)-middle(0)))))
  const selected=()=>wrap(nearest()-margin)
  const saved=new URLSearchParams(location.hash.slice(1)).get('panel')
  let current=-1,drag=null,settleTimer,wheelTime=-Infinity,cancelClick=false
  function display(index,dir){
    if(index===current)return
    current=index
    document.body.dataset.panel=keys[current]
    album.style.setProperty('--shift',dir<0?'-16px':'16px')
    panels.forEach((panel,i)=>panel.hidden=i!==current)
    cards.forEach((card,i)=>{
      const on=wrap(i-margin)===current
      if(on)card.setAttribute('aria-current','step')
      else card.removeAttribute('aria-current')
      card.tabIndex=i===current+margin?0:-1
    })
    label.textContent=String(current+1).padStart(2,'0')
    if(strip.contains(document.activeElement))originals[current].focus({preventScroll:true})
  }
  function center(i,smooth){
    strip.scrollTo({left:middle(i),behavior:smooth&&!reduce.matches?'smooth':'instant'})
  }
  function step(dir){
    const next=nearest()+dir
    center(next<0||next>=cards.length?margin+wrap(current+dir):next,true)
  }
  function settle(){
    if(drag)return
    const i=nearest()
    display(selected(),i-(margin+current))
    if(i<margin||i>=margin+count)center(margin+current,false)
  }
  album.classList.add('enhanced')
  display(Math.max(0,keys.indexOf(saved||document.body.dataset.panel)),1)
  center(margin+current,false)
  strip.addEventListener('scroll',()=>{
    const index=selected()
    display(index,wrap(index-current)===count-1?-1:1)
    clearTimeout(settleTimer)
    settleTimer=setTimeout(settle,160)
  },{passive:true})
  addEventListener('resize',()=>center(margin+current,false))
  for(const btn of album.querySelectorAll('[data-dir]'))btn.onclick=()=>step(+btn.dataset.dir)
  for(const [i,card] of cards.entries()){
    card.addEventListener('click',()=>{
      if(cancelClick)return
      if(wrap(i-margin)!==current)return center(i,true)
      panels[current].querySelector('.club-copy :is(button,a)').click()
    })
  }
  addEventListener('keydown',event=>{
    if(event.altKey||event.metaKey||event.ctrlKey||document.querySelector('dialog[open]'))return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      step(event.key==='ArrowLeft'?-1:1)
    }
  })
  // Horizontal touch/trackpad scrolling stays native. Release a vertical wheel at either end.
  album.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.shiftKey||event.deltaY===0||Math.abs(event.deltaX)>=Math.abs(event.deltaY))return
    const dir=Math.sign(event.deltaY)
    if(current+dir<0||current+dir>=count||album.getBoundingClientRect().top<-12)return
    event.preventDefault()
    if(event.timeStamp-wheelTime<350||Math.abs(event.deltaY)<2)return
    wheelTime=event.timeStamp
    step(dir)
  },{passive:false})
  strip.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='mouse'||event.button!==0)return
    drag={x:event.clientX,start:strip.scrollLeft,id:event.pointerId}
    cancelClick=false
  })
  strip.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return
    const dx=drag.x-event.clientX
    if(!cancelClick&&Math.abs(dx)<6)return
    if(!cancelClick){
      cancelClick=true
      strip.setPointerCapture(drag.id)
      strip.classList.add('dragging')
    }
    strip.scrollLeft=drag.start+dx
  })
  function release(event){
    if(!drag||drag.id!==event.pointerId)return
    drag=null
    if(cancelClick){
      const i=nearest()
      strip.classList.remove('dragging')
      center(i,true)
      setTimeout(()=>cancelClick=false,0)
    }
  }
  for(const type of ['pointerup','pointercancel'])addEventListener(type,release)
})()
