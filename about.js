(() => {
  const timeline=document.querySelector('#journey')
  const memories=[...timeline.querySelectorAll('.memory')]
  const frames=memories.map(m=>m.querySelector('.frame'))
  const nav=document.querySelector('nav')
  const state=new URLSearchParams(location.search)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const roomy=matchMedia('(min-width:761px) and (min-height:520px), (max-width:760px) and (min-height:650px)')
  const folio=timeline.querySelector('.folio b')
  const announcer=timeline.querySelector('.announcer')
  const controls=[...timeline.querySelectorAll('[data-step]')]
  const surface=document.createElement('div')
  surface.className='reel-surface'
  surface.setAttribute('aria-hidden','true')
  timeline.querySelector('.slides').append(surface)
  const last=memories.length-1
  const wrap=i=>((i%frames.length)+frames.length)%frames.length
  const clamp=i=>Math.max(0,Math.min(last,i))
  const markers=memories.map((m,i)=>{
    const marker=document.createElement('span')
    marker.className='marker'
    marker.style.setProperty('--at',i)
    marker.setAttribute('aria-hidden','true')
    marker.dataset.anchor=m.id
    return marker
  })
  let current=-1,position=0,tick=0,previous=0,velocity=0,width=0,height=0,step=0
  let snapTimer,snapFrom=null,touching=false
  timeline.style.setProperty('--last',last)

  // Each pair is a screen-space edge (vertical position and width).
  // Neighbouring cards always share the same gap, including during a turn.
  const slots=[]
  const mix=(a,b,t)=>a+(b-a)*t
  function measure(){
    const gap=Math.min(22,Math.max(9,height*.048))
    slots[0]={top:-height/2,bottom:height/2,upper:1,lower:1}
    for(let n=1;n<=3;n++){
      const top=slots[n-1].bottom+gap
      const lower=1-(n-1)*.09
      slots[n]={top,bottom:top+height*.41*lower,upper:lower*.84,lower}
    }
  }
  function draw(){
    const base=Math.floor(position),t=position-base
    const visible=new Set()
    const perspective=width*3.6
    for(let i=base-2;i<=base+3;i++){
      const distance=Math.abs(i-position)
      if(distance>=2.85)continue
      const frame=frames[wrap(i)]
      visible.add(frame)
      const a=slots[Math.abs(i-base)],b=slots[Math.abs(i-base-1)]
      const above=i<position
      const top=above?-mix(a.bottom,b.bottom,t):mix(a.top,b.top,t)
      const bottom=above?-mix(a.top,b.top,t):mix(a.bottom,b.bottom,t)
      const upper=above?mix(a.lower,b.lower,t):mix(a.upper,b.upper,t)
      const lower=above?mix(a.upper,b.upper,t):mix(a.lower,b.lower,t)
      // Solve the perspective tilt from the two projected edges. Neither
      // edge crosses the other or disappears behind the departing photo.
      const skew=(lower-upper)/(lower+upper)
      const dy=(bottom-top)*.5*(1-skew*skew),dz=perspective*skew
      const y=top+(bottom-top)*.5*(1-skew)
      const angle=Math.atan2(dz,dy)*180/Math.PI
      const sx=upper*(1+skew),sy=2*Math.hypot(dy,dz)/height
      const tilt=Math.min(1,distance)
      frame.hidden=false
      frame.style.transform=`translateY(${y}px) scaleX(${sx}) perspective(${perspective}px) rotateX(${angle}deg) scaleY(${sy})`
      frame.style.opacity=Math.min(1,(2.85-distance)*1.7)
      frame.style.filter=distance<.015?'none':`brightness(${1-.11*tilt}) blur(${Math.min(3,.7*distance**2)}px)`
      frame.firstElementChild.style.transform=tilt?'scaleY('+(1+.68*tilt*tilt)+')':'none'
    }
    for(const frame of frames)if(!visible.has(frame))frame.hidden=true
    // Wait for the arriving card to face the viewer before opening the strip.
    if(Math.abs(position-current)<.05)centreAlbum(memories[current])
  }
  // A damped spring can reverse immediately, without queuing full flips.
  const decayRate=11.5,frequency=12
  function animate(now){
    const dt=Math.max(0,Math.min(42,now-previous))/1000
    previous=now
    const offset=position-current
    const decay=Math.exp(-decayRate*dt),c=Math.cos(frequency*dt),s=Math.sin(frequency*dt)/frequency
    position=current+decay*(offset*c+(velocity+decayRate*offset)*s)
    velocity=decay*(velocity*c-(decayRate*velocity+(decayRate**2+frequency**2)*offset)*s)
    if(Math.abs(current-position)<.001&&Math.abs(velocity)<.04){
      position=current
      velocity=tick=0
    }else tick=requestAnimationFrame(animate)
    draw()
  }
  function move(instant){
    if(instant||reduced.matches||Math.abs(current-position)>2.5){
      cancelAnimationFrame(tick)
      velocity=tick=0
      position=current
      draw()
    }else if(!tick){
      previous=performance.now()
      tick=requestAnimationFrame(animate)
    }
  }
  // Native page scrolling outside the photographs still reaches Interests.
  function align(){
    if(touching||!roomy.matches||current<0)return
    const start=snapFrom
    snapFrom=null
    const offset=nav.offsetHeight-timeline.getBoundingClientRect().top
    if(offset<0||offset>last*step+1)return
    // A short deliberate swipe can complete one step, even on a fine wheel.
    const travel=offset-current*step
    // A new jump can land before the previous gesture's last scroll event.
    if(Math.abs(travel)>step*.5){follow();return}
    const advance=start===current&&Math.abs(travel)>=Math.min(60,step*.25)
    const stop=advance?clamp(current+Math.sign(travel)):current
    const delta=stop*step-offset
    if(Math.abs(delta)>1)scrollBy({top:delta,behavior:'instant'})
  }
  function scheduleSnap(){
    clearTimeout(snapTimer)
    if(!touching)snapTimer=setTimeout(align,105)
  }
  function follow(instant=false){
    if(!roomy.matches){
      // Short screens use an ordinary scrolling list instead of pinned cards.
      const middle=(nav.offsetHeight+innerHeight)/2
      const trip=trips.find(el=>{
        const box=el.getBoundingClientRect()
        return box.top<=middle&&box.bottom>=middle
      })
      centreAlbum(trip?.closest('.memory'))
      return
    }
    if(!step)return
    const offset=nav.offsetHeight-timeline.getBoundingClientRect().top
    surface.classList.toggle('pinned',offset>=-1&&offset<=step*(last+.38)+1)
    if(!instant&&offset>=0&&offset<=step*last+1){
      if(snapFrom===null)snapFrom=current
      scheduleSnap()
    }else snapFrom=null
    const index=clamp(Math.round(offset/step))
    if(current===index&&!instant)return
    if(current!==index)centreAlbum(null)
    const refocus=memories[current]?.contains(document.activeElement)
    if(refocus)document.activeElement.blur()
    current=index
    memories.forEach((m,i)=>{
      if(i===index)m.setAttribute('aria-current','step')
      else m.removeAttribute('aria-current')
      m.setAttribute('aria-hidden',String(i!==index))
      m.inert=i!==index
    })
    if(refocus)(memories[index].querySelector('a')||controls[1]).focus({preventScroll:true})
    folio.textContent=String(index+1).padStart(2,'0')
    announcer.textContent=['time','h2','p'].map(s=>memories[index].querySelector(s).textContent).join(' · ')
    move(instant)
  }
  function advance(direction){
    if(!roomy.matches)return
    const next=current+direction,index=wrap(next)
    // Rebase by a whole turn so last ↔ first travels exactly one slot.
    position+=index-next
    clearTimeout(snapTimer)
    snapFrom=null
    markers[index].scrollIntoView({block:'start',behavior:'instant'})
    follow()
  }

  // Keep a trackpad's inertia in the same gesture. A new detent or a
  // reversal can interrupt the spring immediately.
  let lastWheel=-Infinity,travel=0,committed=false,direction=0
  function verticalWheel(e){
    if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||!e.cancelable)return
    e.preventDefault()
    const dir=Math.sign(e.deltaY)
    const delta=Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?height:1)
    const gap=e.timeStamp-lastWheel
    if(gap>115||dir!==direction||(gap>65&&delta>=80)){
      committed=false
      travel=0
    }
    lastWheel=e.timeStamp
    direction=dir
    travel+=delta
    if(!committed&&travel>=24){
      committed=true
      advance(dir)
    }
  }
  surface.addEventListener('wheel',verticalWheel,{passive:false})

  // Open once per visit so a click or Escape can still collapse the strip.
  let closeAlbum,centred
  const albums=new Map()
  function centreAlbum(memory){
    const next=albums.get(memory)
    if(next===centred)return
    closeAlbum?.()
    centred=next
    centred?.open()
  }
  const trips=[...timeline.querySelectorAll('[data-trip]')]
  for(const trip of trips){
    const memory=trip.closest('.memory')
    const panes=[...trip.querySelectorAll('.trip-pane')]
    const zh=document.documentElement.lang.startsWith('zh')
    let at=0,drag=null,swiped=false,lastPan=-Infinity,pan=0,open=false,foldTimer
    trip.style.setProperty('--peeks',panes.length-1)
    function show(i,turn=open){
      const focused=panes.includes(document.activeElement)
      at=(i+panes.length)%panes.length
      panes.forEach((pane,j)=>{
        const distance=(j-at+panes.length)%panes.length
        const old=Number(pane.style.getPropertyValue('--distance'))
        if(turn&&Math.abs(old-distance)>1&&!reduced.matches){
          // Keep the right edge filled as the same picture wraps at the far left.
          const pass=pane.firstElementChild.cloneNode()
          pass.className='trip-pass'
          pass.setAttribute('aria-hidden','true')
          trip.append(pass)
          const timing={duration:520,easing:'cubic-bezier(.22,.76,.25,1)'}
          const exit=[{transform:'translateX(0)'},{transform:'translateX(calc(100% + var(--gap)))'}]
          const motion=pass.animate(old===0?exit:exit.reverse(),{...timing,fill:'forwards'})
          motion.onfinish=()=>pass.remove()
          const far='calc(var(--origin) - '+(panes.length-1)+' * (var(--tile) + var(--gap)))'
          const enter=[{left:'calc('+far+' - var(--tile) - var(--gap))',width:'var(--tile)'},{left:far,width:'var(--tile)'}]
          pane.animate(old===0?enter:enter.reverse(),timing)
        }
        pane.style.setProperty('--distance',distance)
        pane.style.setProperty('--index',j)
        pane.style.setProperty('--after',Number(j>at))
        pane.setAttribute('aria-pressed',String(at===j))
        pane.setAttribute('aria-expanded',String(open))
        pane.tabIndex=j===at?0:-1
        pane.title=open&&at!==j?(zh?'查看这张照片':'View this photo'):
          zh?(open?'点击收起照片':'点击展开照片'):(open?'Click to collapse photos':'Click to expand photos')
      })
      if(focused)panes[at].focus({preventScroll:true})
      if(turn)announcer.textContent=panes[at].firstElementChild.alt
    }
    function toggle(expand,index=at){
      if(expand===open)return
      if(expand)closeAlbum?.()
      open=expand
      closeAlbum=open?()=>toggle(false):null
      clearTimeout(foldTimer)
      // Keep the frame unclipped until the left panes have slid back inside.
      memory.classList.toggle('folding',!open&&!reduced.matches)
      if(!open)foldTimer=setTimeout(()=>memory.classList.remove('folding'),530)
      memory.classList.toggle('unfolded',open)
      lastPan=-Infinity
      show(index,false)
    }
    albums.set(memory,{
      open(){
        // A direct jump can unhide the frame and expand it in the same paint.
        // Resolve the folded positions first so these trips animate too.
        if(!reduced.matches)void trip.offsetWidth
        toggle(true)
      },
      step:dir=>show(at+dir)
    })
    const saved=Number(state.get(trip.dataset.trip))
    show(Number.isInteger(saved)&&saved>0&&saved<=panes.length?saved-1:0)
    trip.classList.add('ready')
    trip.addEventListener('click',e=>{
      if(swiped&&e.detail){swiped=false;return}
      const index=panes.indexOf(e.target.closest('.trip-pane'))
      if(index<0)return
      if(open&&index!==at)show(index)
      else toggle(!open,index)
    })
    trip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return
      swiped=false
      drag={id:e.pointerId,x:e.clientX,y:e.clientY}
      e.target.setPointerCapture(e.pointerId)
    })
    trip.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return
      const dx=drag.x-e.clientX,dy=drag.y-e.clientY
      if(Math.max(Math.abs(dx),Math.abs(dy))<34)return
      drag=null
      swiped=true
      if(Math.abs(dx)>Math.abs(dy))show(at+Math.sign(dx))
      else if(roomy.matches)advance(Math.sign(dy))
    })
    trip.addEventListener('lostpointercapture',()=>{drag=null})
    trip.addEventListener('wheel',e=>{
      if(e.ctrlKey)return
      if(!e.shiftKey&&Math.abs(e.deltaY)>=Math.abs(e.deltaX)){
        // The gallery also catches events over the photos peeking out to the left.
        // Only the main frame converts a normal wheel into a horizontal step.
        const box=trip.getBoundingClientRect()
        const pinned=surface.classList.contains('pinned')&&roomy.matches
        if(!open||panes.length<2||!pinned||e.clientX<box.left||e.clientX>box.right){
          if(pinned)verticalWheel(e)
          return
        }
      }
      if(!e.cancelable)return
      e.preventDefault()
      const dx=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?height:1)
      const gap=e.timeStamp-lastPan
      if(gap>125||(gap>65&&Math.abs(dx)>=80)||Math.sign(dx)!==Math.sign(pan))pan=0
      lastPan=e.timeStamp
      if(Math.abs(pan)<30){
        pan+=dx
        if(Math.abs(pan)>=30)show(at+Math.sign(pan))
      }
    },{passive:false})
  }
  let swipe
  surface.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||!e.isPrimary)return
    swipe={id:e.pointerId,y:e.clientY}
    surface.setPointerCapture(e.pointerId)
  })
  surface.addEventListener('pointermove',e=>{
    if(swipe?.id!==e.pointerId)return
    const dy=swipe.y-e.clientY
    if(Math.abs(dy)<Math.min(44,height*.18))return
    swipe=null
    advance(Math.sign(dy))
  })
  surface.addEventListener('lostpointercapture',()=>{swipe=null})
  function layout(){
    clearTimeout(snapTimer)
    cancelAnimationFrame(tick)
    tick=0
    timeline.classList.toggle('live',roomy.matches)
    memories.forEach((m,i)=>{
      const marker=markers[i]
      if(roomy.matches){
        m.removeAttribute('id')
        marker.id=marker.dataset.anchor
        timeline.append(marker)
      }else{
        marker.remove()
        m.id=marker.dataset.anchor
        m.removeAttribute('aria-hidden')
        m.inert=false
        m.removeAttribute('aria-current')
        frames[i].removeAttribute('style')
        frames[i].firstElementChild.style.transform=''
        frames[i].hidden=false
      }
    })
    if(!roomy.matches){follow();return}
    const sample=frames.find(frame=>!frame.hidden)
    width=sample.offsetWidth
    height=sample.offsetHeight
    step=markers[1].getBoundingClientRect().top-markers[0].getBoundingClientRect().top
    measure()
    follow(true)
  }

  for(const button of controls)button.addEventListener('click',()=>advance(Number(button.dataset.step)))
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&closeAlbum){closeAlbum();return}
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    if(!roomy.matches){
      const album=albums.get(e.target.closest?.('.memory'))
      if(album&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
        e.preventDefault()
        album.step(e.key==='ArrowLeft'?-1:1)
      }
      return
    }
    const bounds=timeline.getBoundingClientRect()
    if(bounds.top>nav.offsetHeight+1||bounds.bottom<innerHeight-2)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const album=albums.get(memories[current])
      if(album){e.preventDefault();album.step(e.key==='ArrowLeft'?-1:1)}
      return
    }
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
    e.preventDefault()
    advance(e.key==='ArrowDown'?1:-1)
  })
  layout()
  addEventListener('scroll',()=>follow(),{passive:true})
  timeline.addEventListener('touchstart',()=>{touching=true;clearTimeout(snapTimer)},{passive:true})
  for(const type of ['touchend','touchcancel'])addEventListener(type,()=>{
    if(touching){touching=false;scheduleSnap()}
  },{passive:true})
  addEventListener('resize',layout)
  reduced.addEventListener('change',()=>follow(true))
  addEventListener('pageshow',()=>follow(true))

  // Keep the same photos, reading section and open notes when changing language.
  const notes=[...document.querySelectorAll('.notebook details')]
  if(state.has('notes')){
    const opened=state.get('notes').split(',')
    notes.forEach(note=>note.open=opened.includes(note.id))
  }
  function openLinkedNote(){
    const target=notes.find(note=>'#'+note.id===location.hash)
    if(target)target.open=true
  }
  openLinkedNote()
  addEventListener('hashchange',openLinkedNote)
  const sections=[...document.querySelectorAll('.profile section,footer')]
  const translated=document.getElementById(state.get('at'))
  if(translated&&state.has('offset')&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    const restore=()=>scrollBy({top:translated.getBoundingClientRect().top-Number(state.get('offset')),behavior:'instant'})
    restore()
    document.fonts.ready.then(restore)
  }
  for(const link of nav.querySelectorAll('.lang a')){
    link.addEventListener('click',event=>{
      if(link.hasAttribute('aria-current')){
        event.preventDefault()
        return
      }
      const to=new URL(link.href)
      for(const trip of trips){
        const active=[...trip.querySelectorAll('.trip-pane')].findIndex(p=>p.getAttribute('aria-pressed')==='true')
        if(active>0)to.searchParams.set(trip.dataset.trip,active+1)
      }
      to.searchParams.set('notes',notes.filter(n=>n.open).map(n=>n.id).join(','))
      const at=nav.offsetHeight+Math.min(120,innerHeight*.25)
      const section=sections.findLast(el=>el.getBoundingClientRect().top<=at)
      const entry=[...document.querySelectorAll('.memory[id],.notebook details')].find(el=>{
        const rect=el.getBoundingClientRect()
        return rect.top<=at&&rect.bottom>at&&(!el.matches('details')||el.open)
      })
      if(section?.id==='interests'){
        const hobby=section.querySelector('.name:not([hidden])')
        if(hobby)to.searchParams.set('hobby',hobby.id)
      }
      if(atPageEnd()){
        to.searchParams.delete('at')
        to.searchParams.delete('offset')
        to.hash='end=1'
        link.href=to.href
        return
      }
      to.hash=section===timeline&&roomy.matches?markers[current].id:entry?.id||section?.id||''
      if(section!==timeline||!roomy.matches){
        const anchor=entry||section
        if(anchor?.id){
          to.searchParams.set('at',anchor.id)
          to.searchParams.set('offset',anchor.getBoundingClientRect().top.toFixed(2))
          to.hash=''
        }
      }
      link.href=to.href
    })
  }
})()
