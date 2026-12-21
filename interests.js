(() => {
  const section=document.querySelector('#interests')
  const stage=section.querySelector('.hobby-stage')
  const counter=section.querySelector('.counter')
  const names=[...counter.querySelectorAll('.name')]
  const details=[...section.querySelectorAll('.hobby-detail')]
  const [prev,play,next]=section.querySelectorAll('.actions button')
  const zh=document.documentElement.lang.startsWith('zh')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const total=names.length
  const mod=(value,n=total)=>((value%n)+n)%n
  let current=-1,phase=0,frame,timer,paused=reduced.matches,over=false,visible=false
  counter.style.setProperty('--total',total)
  for(const heading of section.querySelectorAll('.display')){
    heading.classList.toggle('long-title',heading.textContent.length>10)
  }

  // A second run fills the clipped edges when the strip wraps.
  const originals=[...stage.children]
  const tiles=originals.concat(originals.map(button=>stage.appendChild(button.cloneNode(true))))
  function draw(){
    tiles.forEach((tile,i)=>{
      const x=mod(i-phase+total,tiles.length)-total
      const lift=Math.max(0,1-Math.abs(x))
      const offset=x*1.12+Math.sign(x)*.07*(1-lift)
      tile.style.transform='translate('+(-50+offset*100)+'%,-50%) scale('+(1+.14*lift)+')'
      tile.classList.toggle('previous',x<-.5)
      tile.setAttribute('aria-hidden',String(x < -total/2 || x >= total/2))
    })
  }
  function choose(index,instant=false){
    const target=mod(index,tiles.length)
    if(target===current&&!instant)return
    current=target
    const i=current%total
    const start=phase,delta=mod(target-start+total,tiles.length)-total
    if(stage.contains(document.activeElement)&&document.activeElement!==stage)stage.focus({preventScroll:true})
    tiles.forEach((tile,j)=>tile.setAttribute('aria-pressed',String(j===target)))
    counter.style.setProperty('--current',i)
    counter.querySelector('b').textContent=tiles[target].dataset.id
    names.forEach((name,j)=>{name.hidden=details[j].hidden=j!==i})
    cancelAnimationFrame(frame)
    if(instant||reduced.matches){phase=target;draw();return}
    const begin=performance.now(),duration=620+Math.max(0,Math.abs(delta)-1)*95
    function step(now){
      const t=Math.min(1,Math.max(0,(now-begin)/duration))
      phase=start+delta*t*t*(3-2*t)
      draw()
      if(t<1)frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }
  function schedule(){
    clearTimeout(timer)
    const stop=!visible||paused||over||document.hidden||stage.matches(':focus-visible')||counter.matches(':focus-within')
    section.querySelector('.caption').setAttribute('aria-live',stop?'polite':'off')
    if(!stop)timer=setTimeout(()=>{choose(current+1);schedule()},4000)
  }
  function setPaused(value){
    paused=value
    const label=paused?(zh?'播放轮播':'Play slideshow'):(zh?'暂停轮播':'Pause slideshow')
    play.setAttribute('aria-label',label)
    play.querySelector('path').setAttribute('d',paused?'M7 4L20 12 7 20Z':'M6 4h4v16H6zM14 4h4v16h-4z')
    schedule()
  }
  function move(by){choose(current+by);schedule()}
  prev.onclick=()=>move(-1)
  next.onclick=()=>move(1)
  play.onclick=()=>setPaused(!paused)
  // Hover holds the current photograph still. Selection requires a click or tap.
  stage.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'){over=true;schedule()}
  })
  stage.addEventListener('pointerleave',()=>{over=false;schedule()})
  let down=null,swiped=false
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    swiped=false
    down=e.clientX
    e.target.closest('.tilebox')?.setPointerCapture(e.pointerId)
  })
  stage.addEventListener('pointercancel',()=>{down=null})
  stage.addEventListener('pointerup',e=>{
    if(down===null||!e.isPrimary)return
    const distance=down-e.clientX
    down=null
    swiped=Math.abs(distance)>34
    if(swiped)move(Math.sign(distance))
  })
  stage.addEventListener('click',e=>{
    const tile=e.target.closest('.tilebox')
    if(!tile||(swiped&&e.detail))return
    choose(tiles.indexOf(tile))
    schedule()
  })
  stage.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    e.stopPropagation()
    move(e.key==='ArrowLeft'?-1:1)
  })
  section.addEventListener('focusin',schedule)
  section.addEventListener('focusout',()=>queueMicrotask(schedule))
  document.addEventListener('visibilitychange',schedule)
  reduced.addEventListener('change',()=>{choose(current,true);setPaused(reduced.matches)})
  function linkedInterest(){
    const hash=location.hash.slice(1)
    const key=hash.startsWith('hobby-')?hash:new URLSearchParams(location.search).get('hobby')
    const index=names.findIndex(name=>name.id===key)
    if(index<0)return false
    choose(index,true)
    if(hash===key)section.scrollIntoView({behavior:'instant'})
    schedule()
    return true
  }
  if(!linkedInterest())choose(0,true)
  addEventListener('hashchange',linkedInterest)
  setPaused(paused)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
  }).observe(stage)
})()
