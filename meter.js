(() => {
  const nav = document.querySelector('nav')
  const meter = document.querySelector('.meter')
  const track = meter.querySelector('[role=progressbar]')
  const stops = [...meter.querySelectorAll('.meter-stop')]
  const headings = stops.map(a=>document.getElementById(a.hash.slice(1)))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const archive = document.querySelector('#archive')
  const detail=meter.classList.contains('case-meter')
  const chapters=document.querySelector('main')
  const list=meter.querySelector('.meter-stoplist')
  const back=meter.querySelector('.meter-back')
  // The cap and the moving crest can straddle differently coloured panels.
  function darkPanel(x,y){
    for(const el of document.elementsFromPoint(x,y)){
      if(meter.contains(el))continue
      const style=getComputedStyle(el)
      const surface=style.getPropertyValue('--meter-surface').trim()
      if(surface)return surface==='dark'
      const rgb=style.backgroundColor.match(/^rgba?\(([^)]+)\)$/)
      if(!rgb)continue
      const [r,g,b,a=1]=rgb[1].split(',').map(Number)
      if(a>.65)return .213*r+.715*g+.072*b<112
    }
    return false
  }
  // Distances are measured in chapter intervals, independent of pixel density.
  const compact=matchMedia('(max-width:700px)')
  const ink=track.querySelector('.meter-ink')
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
  const mix=(a,b,dt,tau)=>a+(b-a)*(1-Math.exp(-dt/tau))
  const smooth=t=>t*t*(3-2*t)
  let goal=0,position=0,reading=-1
  let frame=0,lastTime=0,dirty=false
  let width=0,height=0,lastY=0,lastMove=-Infinity,drive=0
  // The broad wash and the chapter marks depend only on reading position.
  const wash=.85
  track.style.setProperty('--wash',wash)
  let pigment=0,diffusion=0,heldPigment=0,heldDiffusion=0

  let press=null,wing=0,suppressClick=false
  // Mirror the left curve only while dragging.
  function outline(y){
    const x=width/2
    const cap=Math.min(x,height/stops.length*.25)
    const root=Math.min(width*.38,height/stops.length*.5-cap)
    const tip=width*.025
    const right=3*x+(x-tip)*wing
    const mirror=wing ?
      `V${y+root} C${3*x} ${y+root*.35} ${right} ${y+root*.33} ${right} ${y} `+
      `C${right} ${y-root*.33} ${3*x} ${y-root*.35} ${3*x} ${y-root} ` : ''
    ink.style.clipPath=`path("M${x} ${cap} V${y-root} `+
      `C${x} ${y-root*.35} ${tip} ${y-root*.33} ${tip} ${y} `+
      `C${tip} ${y+root*.33} ${x} ${y+root*.35} ${x} ${y+root} `+
      `V${height-cap} A${x} ${cap} 0 0 0 ${3*x} ${height-cap} `+
      mirror+`V${cap} A${x} ${cap} 0 0 0 ${x} ${cap} Z")`
  }

  // Spread only the labels on short rails. The ticks and their hit areas stay put.
  function placeLabels(){
    const step=height/stops.length
    const pitch=press.labelHeight+8
    const limited=step<pitch
    list.classList.toggle('limited',limited)
    if(!limited)return
    const current=Math.round(position)
    const first=Math.max(0,current-1),last=Math.min(stops.length-1,current+1)
    const half=press.labelHeight/2
    const preferredTop=(current+.5)*step-(current-first)*pitch-half
    // On very short screens use the space above the rail as well.
    const maxTop=height-press.labelHeight-(last-first)*pitch
    const top=Math.min(maxTop,Math.max(0,preferredTop))
    stops.forEach((stop,i)=>{
      const visible=i>=first&&i<=last
      stop.classList.toggle('near-label',visible)
      if(visible){
        const offset=top+half+(i-first)*pitch-(i+.5)*step
        stop.style.setProperty('--label-offset',offset+'px')
      }
    })
  }

  function draw(){
    const at=(position+.5)/stops.length
    if(press?.dragging)placeLabels()
    track.style.setProperty('--at',at*100+'%')
    outline(at*height)
    stops.forEach((stop,i)=>{
      const delta=position-i
      const distance=Math.abs(delta)
      const near=smooth(clamp((.56-distance)/.5))
      // Pull only the visible tick. The link itself stays still under the finger.
      const shade=smooth(clamp(distance/(stops.length*wash*.5)))
      stop.style.setProperty('--near',near)
      stop.style.setProperty('--pull',delta*near*(compact.matches ? 1 : 1.4))
      stop.style.setProperty('--fade',shade*(1-near*.85)*100+'%')
      stop.classList.toggle('close',distance<.18)
      stop.classList.toggle('nearest',i===Math.round(position))
    })
  }

  function aim(next,instant,now,dt){
    const distance=Math.abs(scrollY-lastY)
    lastY=scrollY
    goal=next
    if(instant||reduced.matches){
      position=goal
      lastMove=-Infinity
      drive=pigment=diffusion=heldPigment=heldDiffusion=0
    }else if(distance){
      // Use actual page speed, including inside a long first or last chapter.
      const speed=distance/(dt*Math.max(innerHeight,500))
      drive=.8+.2*Math.sqrt(clamp(speed/2))
      lastMove=now
    }
  }

  function tint(now,dt){
    // Bridge wheel events. Resume from the current tint if a new scroll
    // interrupts the release, so neither its radius nor its opacity jumps.
    const idle=now-lastMove-65
    if(idle<=0){
      heldPigment=pigment=mix(pigment,drive,dt,.09)
      heldDiffusion=diffusion=mix(diffusion,0,dt,.11)
    }else if(pigment){
      // Let the tint spread before it fades, without darkening the tip further.
      diffusion=heldDiffusion+(1-heldDiffusion)*smooth(clamp(idle/820))
      pigment=heldPigment*(1-smooth(clamp((idle-180)/1620)))
      if(!pigment)diffusion=0
    }
    // Half-tone ink at 18% opacity darkens the crest by at most 9%.
    ink.style.setProperty('--ink-alpha',pigment*.18)
    ink.style.setProperty('--diffusion',diffusion)
  }

  function animate(now){
    frame=0
    const dt=lastTime?clamp((now-lastTime)/1000,.001,.05):1/60
    const target=press?.dragging?1:0
    const redraw=dirty||position!==goal||wing!==target
    wing=reduced.matches?target:mix(wing,target,dt,.05)
    if(Math.abs(wing-target)<.002)wing=target
    if(dirty){
      dirty=false
      update(now,dt)
    }
    if(meter.inert){lastTime=0;return}
    // A shared centre keeps the colour on the pointer, even during reversals.
    position=mix(position,goal,dt,.023)
    if(Math.abs(position-goal)<.0003)position=goal

    if(redraw)draw()
    tint(now,dt)
    if(dirty||position!==goal||pigment||wing!==target){
      lastTime=now
      frame=requestAnimationFrame(animate)
    }else lastTime=0
  }
  stops.forEach((stop,i)=>stop.addEventListener('keydown',event=>{
    const next={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:stops.length-1}[event.key]
    if(!Number.isInteger(next))return
    event.preventDefault()
    stops[clamp(next,0,stops.length-1)].focus({preventScroll:true})
  }))

  // Keep each short closing section reachable, even when several fit in the final viewport.
  function destinations(){
    const top=detail?Math.max(60,Math.min(78,innerWidth*.05)):nav.offsetHeight
    const offsets=headings.map(h=>h.getBoundingClientRect().top-top)
    if(detail){
      let limit=document.documentElement.scrollHeight-innerHeight-scrollY
      for(let i=offsets.length-1;i>=0;i--){
        offsets[i]=Math.min(limit,offsets[i])
        limit=offsets[i]-Math.min(96,innerHeight*.14)
      }
    }
    return offsets
  }
  list.addEventListener('dragstart',event=>event.preventDefault())
  list.addEventListener('pointerdown',event=>{
    if(press||!event.isPrimary||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    suppressClick=false
    list.classList.remove('released')
    const rect=track.getBoundingClientRect()
    const step=rect.height/stops.length
    const offset=event.clientY-rect.top-(position+.5)*step
    press={id:event.pointerId,y:event.clientY,offset:Math.abs(offset)<=rect.width?offset:0,dragging:false}
    event.target.setPointerCapture(event.pointerId)
  })
  list.addEventListener('pointermove',event=>{
    if(!press){
      list.classList.remove('released')
      return
    }
    if(press?.id!==event.pointerId)return
    if(!press.dragging){
      if(Math.abs(event.clientY-press.y)<4)return
      press.dragging=true
      press.labelHeight=stops[0].querySelector('span').offsetHeight
      list.classList.add('dragging')
    }
    // Invert the same chapter interpolation used by update(), including short final chapters.
    const rect=track.getBoundingClientRect()
    const at=clamp((event.clientY-press.offset-rect.top)*stops.length/rect.height-.5,0,stops.length-1)
    const i=Math.floor(at),offsets=destinations()
    const delta=offsets[i]+(at-i)*((offsets[i+1]??offsets[i])-offsets[i])
    scrollTo({top:scrollY+delta,behavior:'instant'})
    schedule()
  })
  function release(event){
    if(!press||event.pointerId!==undefined&&press.id!==event.pointerId)return
    suppressClick=press.dragging
    // Pointer capture can leave a link hovered under the stationary cursor.
    list.classList.toggle('released',press.dragging)
    press=null
    list.classList.remove('dragging')
    schedule()
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])list.addEventListener(type,release)
  addEventListener('blur',release)
  list.addEventListener('click',event=>{
    if(!suppressClick||!event.detail)return
    suppressClick=false
    event.preventDefault()
    event.stopImmediatePropagation()
  },true)
  function update(now,dt){
    const offsets=destinations()
    const bounds=archive?.getBoundingClientRect()
    const bar=detail?0:nav.offsetHeight
    const show=detail?scrollY>Math.max(24,Math.min(innerHeight*.38,scrollY+offsets[0]-2)):
      bounds.top<=bar+1 && bounds.bottom>bar+1
    const entering=meter.inert
    if(!show){
      if(!entering)meter.inert=true
      return
    }
    // Headings are equally spaced on the rail even when their sections differ in height.
    const index=Math.max(0,offsets.findLastIndex(y=>y<=1))
    const fraction=index===stops.length-1||offsets[index]>=-1?0:
      clamp(-offsets[index]/(offsets[index+1]-offsets[index]))
    const rect=track.getBoundingClientRect()
    width=rect.width
    height=rect.height
    if(detail){
      const cap=back.getBoundingClientRect()
      const x=rect.x+rect.width/2
      const darkCap=darkPanel(x,cap.y+cap.height/2)
      const darkCrest=darkPanel(x,rect.y+rect.height*(index+fraction+.5)/stops.length)
      back.classList.toggle('over-dark',darkCap)
      list.classList.toggle('over-dark',darkCrest)
    }
    if(detail&&Math.abs(offsets[index])<=1)nav.classList.add('reading')
    if(entering)meter.inert=false
    if(index!==reading){
      stops[reading]?.removeAttribute('aria-current')
      stops[index].setAttribute('aria-current','location')
      track.setAttribute('aria-valuetext',stops[index].getAttribute('aria-label'))
      reading=index
    }

    const value=detail?(index+fraction)/(stops.length-1):
      clamp((bar-bounds.top)/Math.max(1,bounds.height-innerHeight+bar))
    track.setAttribute('aria-valuenow',Math.round(value*100))
    aim(index+fraction,entering,now,dt)
  }
  if(detail){
    // Do not replace the project's return-to-home fragment when moving between chapters.
    const go=top=>scrollTo({top,behavior:reduced.matches?'instant':'smooth'})
    const standard=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey
    stops.forEach((link,i)=>link.addEventListener('click',event=>{
      if(!standard(event))return
      event.preventDefault()
      go(scrollY+destinations()[i])
    }))
    back.addEventListener('click',event=>{
      if(!standard(event))return
      event.preventDefault()
      // Only keyboard activation needs a new focus target when the rail disappears.
      if(event.detail===0)nav.querySelector('[data-return]')?.focus({preventScroll:true})
      go(0)
    })
    // A translated chapter can be much longer or shorter than its counterpart.
    for(const a of nav.querySelectorAll('[data-language]')){
      a.addEventListener('click',()=>{
        if(!atPageEnd()&&!meter.inert&&reading>=0&&Math.abs(destinations()[reading])<2){
          const params=new URLSearchParams(a.hash.slice(1))
          params.set('chapter',headings[reading].id)
          a.hash=params.toString()
        }
      })
    }
    const initial=performance.getEntriesByType('navigation')[0]?.type==='navigate'
    const saved=new URLSearchParams(location.hash.slice(1)).get('chapter')
    const target=headings.findIndex(el=>el.id===(saved||location.hash.slice(1)))
    if(initial&&target>=0){
      const restore=()=>scrollTo({top:scrollY+destinations()[target],behavior:'instant'})
      restore()
      document.fonts.ready.then(restore)
    }
  }
  function schedule(){
    dirty=true
    if(!frame)frame=requestAnimationFrame(animate)
  }
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  reduced.addEventListener('change',schedule)
  const observer=new ResizeObserver(schedule)
  observer.observe(track)
  observer.observe(archive||chapters)
  for(const heading of headings)observer.observe(heading)
  addEventListener('pageshow',schedule)
  schedule()
})()
