(() => {
  const area = document.querySelector('#intro')
  const stage = area.querySelector('.stage')
  const words = [...area.querySelectorAll('.term')]
  const terms = area.querySelector('.terms')
  const title = area.querySelector('h1')
  const canvas = stage.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = x => Math.min(1, Math.max(0, x))
  function smooth(a,b,x) {
    x = clamp((x-a)/(b-a))
    return x*x*(3-2*x)
  }
  let w, h, duration, particles=[], size, frame, last=-1, ready=false, resizeFrame
  let pointer=[0,0], savedProgress=null
  const sample = document.createElement('canvas')
  const ink = sample.getContext('2d',{willReadFrequently:true})

  // Measure the browser's actual baseline on each line, including after reflow.
  function pixels(el, step) {
    const rect = el.getBoundingClientRect()
    const origin = stage.getBoundingClientRect()
    const x = rect.left - origin.left - 12
    const y = rect.top - origin.top - 12
    const baseline = el.querySelector('i').getBoundingClientRect().top-origin.top-y
    const font = getComputedStyle(el)
    const text = font.textTransform==='uppercase' ? el.textContent.toUpperCase() : el.textContent
    sample.width = Math.ceil(rect.width+24)
    sample.height = Math.ceil(rect.height+24)
    ink.font = [font.fontStyle,font.fontWeight,font.fontSize,font.fontFamily].join(' ')
    ink.letterSpacing = font.letterSpacing==='normal'?'0px':font.letterSpacing
    ink.textAlign = 'center'
    ink.fillText(text,12+rect.width/2,baseline)
    const data = ink.getImageData(0,0,sample.width,sample.height).data
    const points=[]
    for(let j=0;j<sample.height;j+=step) {
      for(let i=0;i<sample.width;i+=step) {
        if(data[(j*sample.width+i)*4+3]>78) points.push([x+i,y+j])
      }
    }
    return points
  }

  function measure() {
    const previous = savedProgress ?? (duration && scrollY<=duration ? clamp(scrollY/duration) : null)
    savedProgress = null
    w = stage.clientWidth
    h = stage.clientHeight
    duration = area.offsetHeight-h
    const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches
    title.style.fontSize = '100px'
    const widthRatio = portrait ? .91 : .856
    const maxSize = h * (portrait ? .23 : .4)
    const scale = widthRatio * w/title.getBoundingClientRect().width
    title.style.fontSize = Math.min(scale*100,maxSize)+'px'
    // A redundant scroll during font loading interrupts native fragment navigation.
    if (previous!==null && duration && Math.abs(duration*previous-scrollY)>.5) {
      scrollTo({top:duration*previous,behavior:'instant'})
    }
    ready=true
    last=-1
    if (reduce.matches || !ctx || !ink) return paint()
    const dpr = Math.min(2,devicePixelRatio)
    canvas.width = Math.round(w*dpr)
    canvas.height = Math.round(h*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    const low = (navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=4
    const budget = (low ? .58 : 1)*(w<640?5000:13500)
    const targets = [...title.children].flatMap(el=>pixels(el,1))
    const sources = words.map(el=>pixels(el,1)).filter(group=>group.length)
    const stride = Math.max(1,targets.length/budget)
    size = Math.max(1.05,Math.sqrt(stride)*1.14)
    let seed=2057
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    particles=[]
    if(sources.length) {
      for(let index=0;index<targets.length;index+=stride) {
        const [tx,ty]=targets[Math.floor(index)]
        const group=Math.floor(rand()*sources.length)
        const from=sources[group]
        const [sx,sy]=from[Math.floor(rand()*from.length)]
        // Each word travels in its own stream. Neighbouring grains share a
        // control point, then fan out toward different parts of the lettering.
        const side=sy>h/2?-1:1
        const lane=(group%5-2)*.058
        const midX=w*(.5+lane)+.24*(sx-w*.5)+.09*(tx-w*.5)
        const midY=h*(.5+side*lane)+.12*(sy-h*.5)+.09*(ty-h*.5)
        const spread=rand()**3+.13
        particles.push({sx,sy,tx,ty,
          arcX:midX-(sx+tx)/2+(rand()-.5)*w*.085*spread,
          arcY:midY-(sy+ty)/2+(rand()-.5)*h*.14*spread,
          delay:rand()*.13+group*.006, radius:.64+rand()*.48})
      }
    }
    paint()
  }

  function paint() {
    frame=0
    if(!ready) return
    const p = reduce.matches || !particles.length ? 1 : clamp(scrollY/Math.max(1,duration))
    if(p===last) return
    last=p
    const fade = smooth(0,.88,p)
    stage.style.setProperty('--soft',(Math.min(h,w*1.45)*(.014+.024*fade))+'px')
    stage.style.setProperty('--density',.99-.52*fade)
    stage.classList.toggle('paused',p>.03 || scrollY>=area.offsetHeight)
    terms.style.opacity=1-smooth(.035,.19,p)
    const handoff=smooth(.84,.968,p)
    title.style.opacity=handoff
    title.classList.toggle('readable',handoff>.5)
    if(!ctx) return
    ctx.clearRect(0,0,w,h)
    if(p<.028 || handoff===1) return
    ctx.fillStyle='#060606'
    ctx.globalAlpha=smooth(.028,.16,p)*(.54+.46*smooth(.48,.85,p))*(1-handoff)
    const scale=.6+(size-.6)*smooth(.06,.78,p)
    for(const dot of particles) {
      const t=smooth(.035+dot.delay,.694+dot.delay*.74,p)
      const arc=4*t*(1-t)
      const x=dot.sx+(dot.tx-dot.sx)*t+arc*dot.arcX
      const y=dot.sy+(dot.ty-dot.sy)*t+arc*dot.arcY
      const s=scale*dot.radius
      ctx.fillRect(x-s/2,y-s/2,s,s)
    }
  }
  function tick(){if(!frame) frame=requestAnimationFrame(paint)}
  function layout() {
    if(resizeFrame) cancelAnimationFrame(resizeFrame)
    resizeFrame=requestAnimationFrame(measure)
  }

  // Advance the real scroll position so the first gesture picks up at this frame.
  function playIntroOnce(measured) {
    if(reduce.matches || location.hash || scrollY ||
       performance.getEntriesByType('navigation')[0]?.type==='back_forward') return
    const holdMs=800, playMs=3200
    const controller=new AbortController()
    const {signal}=controller
    const stop=()=>controller.abort()
    const options={signal,passive:true}
    for(const type of ['wheel','touchmove','pagehide','hashchange']){
      addEventListener(type,stop,options)
    }
    addEventListener('keydown',e=>{
      if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Tab','Escape'].includes(e.key)) stop()
    },options)
    area.addEventListener('click',e=>{
      if(e.target.closest('a')) stop()
    },options)
    reduce.addEventListener('change',stop,options)

    let elapsed=0, previousTime=null, progress=0
    document.addEventListener('visibilitychange',()=>{previousTime=null},options)
    function advance(now) {
      if(signal.aborted) return
      // Also yield to scrollbar dragging, history restoration and other scrolls.
      if(!particles.length || duration<=0 || Math.abs(scrollY-progress*duration)>1) return stop()
      if(!document.hidden){
        if(previousTime!==null) elapsed+=now-previousTime
        previousTime=now
        if(elapsed>holdMs){
          progress=clamp((elapsed-holdMs)/playMs)
          scrollTo({top:progress*duration,behavior:'instant'})
          if(progress===1) return stop()
        }
      }
      requestAnimationFrame(advance)
    }
    measured.then(()=>requestAnimationFrame(advance))
  }
  stage.addEventListener('pointermove',e=>{
    if(last>.03 || reduce.matches || e.pointerType!=='mouse')return
    pointer=[e.clientX/w-.5,e.clientY/h-.5]
    words.forEach((word,i)=>{
      const f=(1+i%3)*5
      word.style.translate=pointer.map(v=>v*f+'px').join(' ')
    })
  })
  addEventListener('scroll',tick,{passive:true})
  addEventListener('resize',layout)
  reduce.addEventListener('change',layout)
  if(!reduce.matches && location.hash.startsWith('#intro=')) {
    savedProgress=clamp(Number(location.hash.slice(7))||0)
  }
  const measured=Promise.all([
    document.fonts.load('300 100px Fraunces'),
    document.fonts.load('italic 300 100px Fraunces'),
    document.fonts.load('300 14px Poppins'),
    document.fonts.load('400 14px Poppins'),
    document.fonts.ready
  ]).then(measure,measure)
  playIntroOnce(measured)
  document.fonts.addEventListener('loadingdone',layout)
})()

