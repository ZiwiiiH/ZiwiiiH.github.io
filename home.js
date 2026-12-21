(() => {
  const nav = document.querySelector('nav')
  const tabs = [...nav.querySelectorAll('.tabs a')]
  const archive = document.querySelector('#archive')
  // Preserve links shared before the directory moved off the home page.
  function oldDirectory(){
    const hash=location.hash
    if(!/^#(experience|awards|apfsd|record=[\w-]+|at=(experience|awards)(&.*)?)$/.test(hash))return false
    const anchor=hash.startsWith('#at=')?'#'+new URLSearchParams(hash.slice(1)).get('at'):hash
    location.replace(tabs[1].href+anchor)
    return true
  }
  if(oldDirectory())return
  addEventListener('hashchange',oldDirectory)
  function skillStrip(strip){
    const track=strip.querySelector('.skill-track')
    if(!track.animate)return
    const list=track.firstElementChild
    const copy=list.cloneNode(true)
    copy.setAttribute('aria-hidden','true')
    track.append(copy)
    const duration=60000
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const loop=track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],{duration,iterations:Infinity})
    let visible=false,hover=false,keyboard=false,held=false,gesture=null
    function sync(){
      if(!visible||hover||keyboard||gesture||held||motion.matches)loop.pause()
      else loop.play()
    }
    function shift(time,px){
      const target=time+px*duration/list.getBoundingClientRect().width
      loop.currentTime=(target%duration+duration)%duration
    }
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting
      sync()
    })
    observer.observe(strip)
    motion.addEventListener('change',sync)
    sync()
    for(const type of ['pointerenter','pointerleave']){
      strip.addEventListener(type,e=>{
        if(e.pointerType==='mouse'){
          hover=type==='pointerenter'
          sync()
        }
      })
    }
    // Let both a horizontal trackpad swipe and an ordinary wheel move the row.
    strip.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||gesture)return
      const unit=e.deltaMode===1?16:e.deltaMode===2?strip.clientWidth:1
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
      if(!delta)return
      e.preventDefault()
      shift(loop.currentTime,delta*unit)
    },{passive:false})
    // Tap to hold, tap again or outside to resume. Vertical touch swipes stay native.
    document.addEventListener('pointerdown',e=>{
      if(held&&!strip.contains(e.target)){held=false;sync()}
    },{passive:true})
    strip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return
      keyboard=false
      gesture={id:e.pointerId,x:e.clientX,time:loop.currentTime,drag:false}
      strip.setPointerCapture(e.pointerId)
      sync()
    })
    strip.addEventListener('pointermove',e=>{
      if(gesture?.id!==e.pointerId)return
      const dx=gesture.x-e.clientX
      if(Math.abs(dx)>6)gesture.drag=true
      if(gesture.drag)shift(gesture.time,dx)
    })
    for(const type of ['pointerup','lostpointercapture']){
      strip.addEventListener(type,e=>{
        if(gesture?.id!==e.pointerId)return
        if(type==='pointerup'&&e.pointerType!=='mouse'&&!gesture.drag)held=!held
        gesture=null
        sync()
      })
    }
    strip.addEventListener('focus',()=>{keyboard=strip.matches(':focus-visible');sync()})
    strip.addEventListener('blur',()=>{keyboard=false;sync()})
    strip.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      keyboard=true
      sync()
      // The names vary in length. Advance to the next actual item center.
      const centers=Array.from(track.querySelectorAll('li'),item=>{
        const box=item.getBoundingClientRect()
        return box.left+box.width/2-strip.clientWidth/2
      })
      const delta=e.key==='ArrowRight'?centers.find(x=>x>2):centers.reverse().find(x=>x< -2)
      if(Number.isFinite(delta))shift(loop.currentTime,delta)
    })
  }
  skillStrip(document.querySelector('.skills'))
  const interest = document.querySelector('#interest')
  const items = [...document.querySelectorAll('[data-position]')]
  let queued=false, active=0
  function update(){
    queued=false
    const bar=nav.offsetHeight
    const threshold=bar+Math.min(100,innerHeight*.18)
    const current=interest.getBoundingClientRect().top<=threshold ||
      scrollY+innerHeight>=document.documentElement.scrollHeight-2 ? 2 : 0
    if(active!==current) {
      tabs[active].removeAttribute('aria-current')
      tabs[current].setAttribute('aria-current','location')
      active=current
    }
  }
  function schedule(){
    if(!queued) requestAnimationFrame(update)
    queued=true
  }
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  new ResizeObserver(schedule).observe(archive)

  // Carry the current section and relative reading offset across both HTTP and file URLs.
  for (const a of document.querySelectorAll('.lang a')) {
    a.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      if(a.hasAttribute('aria-current'))return
      const stage=document.querySelector('.stage')
      const length=items[0].offsetHeight-stage.clientHeight
      if(scrollY<=length){
        location.assign(a.href+'#intro='+scrollY/Math.max(length,1))
        return
      }
      const bar=nav.offsetHeight
      const index=items.findLastIndex(el=>el.getBoundingClientRect().top<=bar+1)
      const el=items[Math.max(0,index)]
      const offset=bar-el.getBoundingClientRect().top
      const range=(items[index+1]?.offsetTop || document.body.scrollHeight)-el.offsetTop
      const hash=new URLSearchParams({at:el.id,ratio:offset/Math.max(1,range)})
      location.assign(a.href+'#'+hash)
    })
  }
  const state=new URLSearchParams(location.hash.slice(1))
  // Keep a logical tab stop without painting a selection over the returned artwork.
  function restoring(link){
    link.dataset.restored=''
    link.addEventListener('blur',()=>delete link.dataset.restored,{once:true})
  }
  addEventListener('pageshow',event=>{
    const link=document.activeElement
    if((event.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward')
       && link?.matches('[data-project]'))restoring(link)
  })
  addEventListener('keydown',()=>{
    const link=document.querySelector('[data-restored]')
    if(link)delete link.dataset.restored
  })
  // Use the original tile/row, even if the visitor switched languages or visited another case.
  for (const a of document.querySelectorAll('[data-project]')) {
    a.addEventListener('click',()=>{
      const origin=a.closest('article')||a
      a.hash=new URLSearchParams({from:a.dataset.project,area:origin===a?'tile':'row',
        y:(origin.getBoundingClientRect().top/innerHeight).toFixed(6)})
    })
  }
  const initialNavigation=performance.getEntriesByType('navigation')[0]?.type==='navigate'
  if(initialNavigation&&state.has('from')){
    const target=[...document.querySelectorAll('[data-project]')].find(el=>
      el.dataset.project===state.get('from')&&el.matches(state.get('area')==='tile'?'.tile':'.case-link'))
    if(target){
      const row=target.closest('article')||target
      const place=()=>{
        const top=scrollY+row.getBoundingClientRect().top-(+state.get('y')||0)*innerHeight
        scrollTo({top,behavior:'instant'})
        if(target!==document.activeElement){
          restoring(target)
          target.focus({preventScroll:true})
        }
        update()
      }
      place()
      document.fonts.ready.then(place)
    }
  }
  if(initialNavigation&&state.has('at')){
    const index=items.findIndex(el=>el.id===state.get('at'))
    if(index>=0){
      function restore(){
        const el=items[index]
        const range=(items[index+1]?.offsetTop||document.body.scrollHeight)-el.offsetTop
        const top=el.offsetTop-nav.offsetHeight+range*(Number(state.get('ratio'))||0)
        scrollTo({top,behavior:'instant'})
        update()
      }
      restore()
      document.fonts.ready.then(restore)
    }
  }
  update()
})()
