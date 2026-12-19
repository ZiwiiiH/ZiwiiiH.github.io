(() => {
  const nav = document.querySelector('nav')
  const tabs = [...nav.querySelectorAll('.tabs a')]
  const meter = document.querySelector('.meter')
  const track = meter.querySelector('[role=progressbar]')
  const archive = document.querySelector('#archive')
  const experience = document.querySelector('#experience')
  const interest = document.querySelector('#interest')
  const items = [...document.querySelectorAll('[data-position]')]
  let queued=false, active=0
  function update(){
    queued=false
    const bar=nav.offsetHeight
    const bounds=archive.getBoundingClientRect()
    const end=experience.getBoundingClientRect().top
    const threshold=bar+Math.min(100,innerHeight*.18)
    const current=interest.getBoundingClientRect().top<=threshold ||
      scrollY+innerHeight>=document.documentElement.scrollHeight-2 ? 2 : end<=threshold?1:0
    if(active!==current) {
      tabs[active].removeAttribute('aria-current')
      tabs[current].setAttribute('aria-current','location')
      active=current
    }
    // The track spans the first category at the sticky bar through the last row at the viewport foot.
    const distance=Math.max(1,bounds.height-innerHeight+bar)
    const value=Math.max(0,Math.min(1,(bar-bounds.top)/distance))
    const show=bounds.top<=bar+1 && bounds.bottom>bar
    if(meter.inert===show) meter.inert=!show
    track.style.setProperty('--progress',value*100+'%')
    track.setAttribute('aria-valuenow',Math.round(value*100))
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
  if(state.has('at')){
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
