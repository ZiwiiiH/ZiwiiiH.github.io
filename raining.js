;(() => {
  const cover=document.querySelector('#top .cover')
  const keyboard=cover.querySelector('.keys')
  const keys=[...keyboard.children]
  const sound=cover.querySelector('.sound')
  const field=cover.querySelector('.star-field')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const pick=items=>items[Math.floor(Math.random()*items.length)]
  const random=(low,high)=>low+Math.random()*(high-low)
  const saved=new URLSearchParams(location.hash.slice(1)).get('poses')||''
  const cats=[...document.querySelectorAll('.cat-poses')].map((cat,index)=>{
    const drawings=[...cat.querySelectorAll('img')]
    const button=cat.closest('button')
    const hero=cover.querySelector('[data-pet="'+index+'"]')
    const image=hero.querySelector('img')
    function pose(n){
      cat.dataset.pose=String(n)
      image.src=drawings[n].src
      image.alt=drawings[n].alt
      drawings.forEach((im,i)=>im.setAttribute('aria-hidden',String(i!==n)))
    }
    pose(/^[0-3]$/.test(saved[index])?Number(saved[index]):0)
    button.addEventListener('click',()=>{
      const n=(Number(cat.dataset.pose)+1)%drawings.length
      pose(n)
      if(!reduced.matches){
        drawings[n].animate([{transform:'translateY(4%) scale(.9)'},{transform:'translateY(-3%) scale(1.035)',offset:.55},{transform:'none'}],{duration:285,easing:'ease-out'})
        cat.querySelector('b').animate([{opacity:0,transform:'scale(.3)'},{opacity:1,offset:.32},{opacity:0,transform:'translateY(-55%) rotate(38deg)'}],420)
      }
    })
    let wobble
    hero.onclick=()=>{
      if(reduced.matches)return
      wobble?.cancel()
      wobble=hero.animate([0,-8,6,-4,2,0].map(angle=>({
        transform:'rotate('+angle+'deg)'
      })),{duration:350,easing:'ease-in-out'})
    }
    return {hero,image,next:()=>pose((Number(cat.dataset.pose)+1)%drawings.length),shuffle(){
      const variants=drawings.map((_,i)=>i).filter(i=>String(i)!==cat.dataset.pose)
      pose(pick(variants))
    }}
  })

  // Start audio on a user gesture only. Partial envelopes give the hammer a
  // bright attack and let the fundamental ring after the upper tones fade.
  let ctx,master,points=0
  const pointsPerPet=[1,2,3]
  const pitchSteps=[[50,12],[30,9],[20,7],[10,4],[5,2],[0,0]]
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio||sound.getAttribute('aria-pressed')==='false')return false
    if(!ctx){
      ctx=new Audio()
      master=ctx.createGain()
      master.gain.value=.65
      const limiter=ctx.createDynamicsCompressor()
      master.connect(limiter).connect(ctx.destination)
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    return true
  }
  sound.onclick=()=>{
    const on=sound.getAttribute('aria-pressed')!=='true'
    sound.setAttribute('aria-pressed',String(on))
    if(master)master.gain.setTargetAtTime(on ? .65 : 0,ctx.currentTime,.01)
  }
  function tone(hz,volume,decay,delay=0,sustain=0){
    const wave=ctx.createOscillator(),gain=ctx.createGain()
    const start=ctx.currentTime+delay
    wave.frequency.value=hz
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(volume,start+.006)
    wave.connect(gain).connect(master)
    wave.start(start)
    if(sustain){
      gain.gain.setTargetAtTime(sustain,start+.006,decay)
      return ()=>{
        const end=Math.max(ctx.currentTime,start+.065)
        gain.gain.setTargetAtTime(0,end,.032)
        wave.stop(end+.25)
      }
    }
    gain.gain.exponentialRampToValueAtTime(.0001,start+decay)
    wave.stop(start+decay+.01)
  }
  function piano(key){
    const [,lift]=pitchSteps.find(([threshold])=>points>=threshold)
    const hz=440*2**((48+Number(key.dataset.note)+lift-69)/12) // C3 = MIDI 48
    if(!unlock())return {hz}
    // Each pressed key owns its sustain, so releasing one note preserves a chord.
    const base=tone(hz,.31,.23,0,.115)
    const octave=tone(hz*2.003,.145,.13,0,.035)
    tone(hz*1.002,.075,1.42)
    tone(hz*3.009,.068,.62)
    tone(hz*4.02,.035,.26)
    tone(hz*6.05,.022,.1)
    return {hz,stop(){base();octave()}}
  }
  const heart='<svg class="pet-heart" viewBox="0 0 44 35" aria-hidden="true"><path d="M22 33C16 29 2 20 1.7 12Q1.2 5 7 2.5C12 1 18 4 22.5 8Q30 -1 36 2.5C42 5 44 11 40 17Q35 25 22 33Z" fill="#ff8d00" stroke="#51432b" stroke-width="1.35" stroke-linejoin="round"/></svg>'
  function hearts(hero,total){
    // Each strike replaces the previous burst, including during fast repeats.
    cover.querySelectorAll('.pet-heart').forEach(pop=>pop.remove())
    // Place hearts in cover coordinates so the cat's own tilt never changes theirs.
    const box=hero.getBoundingClientRect(),area=cover.getBoundingClientRect()
    const cx=box.left-area.left+box.width/2,cy=box.top-area.top+box.height/2
    const scale=Math.min(1,area.width/650)
    const safeTop=Math.max(0,document.querySelector('.case-nav').getBoundingClientRect().bottom-area.top)
    const slots=Array.from({length:12},(_,i)=>{
      const angle=(i+random(-.24,.24))*Math.PI/6
      const x=cx+hero.offsetWidth*random(.57,.66)*Math.cos(angle)
      const y=cy+hero.offsetHeight*random(.53,.6)*Math.sin(angle)
      return {x,y}
    }).filter(({x,y})=>x>25*scale&&x<area.width-25*scale&&y<height-26*scale&&y>safeTop+56*scale)
    const used=[]
    for(let i=0;i<total&&slots.length;i++){
      const spaced=slots.filter(p=>used.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>hero.offsetWidth*.4))
      const pos=pick(spaced.length?spaced:slots)
      used.push(pos)
      slots.splice(slots.indexOf(pos),1)
      const width=random(18,42)*scale
      cover.insertAdjacentHTML('beforeend',heart)
      const pop=cover.lastElementChild
      Object.assign(pop.style,{left:pos.x+'px',top:pos.y+'px',width:width+'px',rotate:random(-25,25)+'deg'})
      if(reduced.matches){setTimeout(()=>pop.remove(),340);continue}
      pop.animate([
        {transform:'scale(.55)'},
        {transform:'scale(1.12)',offset:.22},
        {transform:'scale(1)',offset:.38},
        {transform:'scale(1)',offset:.82},
        {transform:'scale(0)'}
      ],{duration:340,fill:'forwards',easing:'ease-in-out'}).onfinish=()=>pop.remove()
    }
  }
  function reward(index,hz){
    const {hero,image}=cats[index]
    const earned=pointsPerPet[index]
    points+=earned
    hearts(hero,earned)
    if(unlock()){
      const chime=hz*(hz<340?3:1.5)
      tone(chime,.105,.38,.02)
      tone(chime*4/3,.09,.48,.105)
      if(index===2)tone(chime*5/3,.085,.56,.195)
    }
    if(reduced.matches)return
    const jump=index===2?22:9
    image.animate([{transform:'scale(.94)'},{transform:'translateY(-'+jump+'%) rotate(-5deg)',offset:.4},{transform:'none'}],{duration:360,easing:'ease-out'})
  }

  // Four hand-drawn exposures at 8 fps. Only the strokes change on this clock.
  const tailFrames=[
    ['M-4 -13Q11 -41 18 -52L27 -68M30 -74L33 -79M5 -8Q24 -44 51 -88L66 -115M69 -119l3 -6M13 -9L29 -35 39 -54',
     'M4 -16Q19 -45 42 -79M12 -17L35 -57M-6 -14L8 -38',
     'M-2 -20L4 -31M23 -44L41 -74M32 -35l7 -12'],
    ['M-5 -12Q6 -33 18 -54L30 -73M33 -78l4 -7M6 -10Q24 -46 47 -82L60 -106M64 -112l4 -6M13 -8Q30 -32 42 -57',
     'M3 -15Q15 -40 36 -71M14 -18L38 -61M-4 -17L11 -44',
     'M4 -30L10 -41M31 -58L48 -85M36 -42l8 -12'],
    ['M-4 -12L10 -36Q17 -47 25 -65M29 -71l2 -4M6 -9Q27 -48 49 -87L62 -108M66 -115l5 -9M13 -9L27 -33 37 -50',
     'M4 -15Q23 -48 40 -74M12 -16L31 -48M-5 -13L5 -32',
     'M9 -39L15 -50M38 -71L54 -98M19 -17l7 -11'],
    ['M-3 -13Q9 -39 21 -57M24 -62l3 -6M5 -9L30 -54Q48 -86 68 -118M72 -125l3 -5M14 -10Q25 -28 41 -52',
     'M4 -16Q20 -43 45 -85M12 -16L33 -55M-6 -14L7 -34',
     'M-3 -16L0 -22M46 -85L58 -108M24 -25l8 -13']
  ]
  const star='<svg viewBox="-25 -25 50 50" aria-hidden="true">'+
    '<g class="tail" stroke="#775134" stroke-width="1.05">'+
    '<path/><path stroke="#f1aa04" stroke-width="2.3"/><path opacity=".58"/></g>'+
    '<path class="star-body" stroke="#523621" stroke-linejoin="round" stroke-width="1.6" d="M-5 -6L1 -24 2 -7Q15 -19 17 -17L7 -3 24 -8 8 3 15 14 4 8 1 23 -4 8 -13 16 -9 4Q-21 10 -24 8Z"/>'+
    '<path fill="none" stroke="#8d5926" stroke-width=".8" d="M-22 9L-7 3 -12 15M2 -21L3 -9 15 -17M12 12L5 7 1 21"/></svg>'
  const falling=new Set()
  let next=0,frame,visible=false,targets=[],height,previous
  function removeStar(s){
    s.el.remove()
    s.key.classList.remove('cue')
    falling.delete(s)
  }
  function measure(){
    falling.forEach(removeStar)
    // Reserve the rightmost key's width for the incoming diagonal.
    targets=keys.filter(k=>k.classList.contains('natural')&&k.offsetWidth).slice(0,-1)
    height=keyboard.offsetTop
    next=0
    if(!keys.some(k=>k.tabIndex===0&&k.offsetWidth))focusKey(keys[0],false)
  }
  function launch(now){
    const key=pick(targets.filter(k=>k!==previous&&![...falling].some(s=>s.key===k)))
    if(!key)return
    previous=key
    const el=document.createElement('div')
    el.className='comet'
    el.innerHTML=star
    el.querySelector('.star-body').setAttribute('fill',Math.random()<.72?'#ffca10':'#fffdf6')
    field.append(el)
    const x=key.offsetLeft+key.offsetWidth/2
    const dx=Math.min(height*.57,(keyboard.clientWidth-x)*1.42)
    const tail=el.querySelector('.tail')
    tail.style.transform='rotate('+(Math.atan2(dx,height*1.06)-.49)+'rad)'
    const duration=reduced.matches?0:random(1800,3600)
    const first=next===0
    const landing=now+duration*(first ? .61 : 1)
    falling.add({el,key,x,dx,y:height+5,landing,duration,tail,launched:now})
    next=now+(reduced.matches?1900:first?510:1110+Math.random()*380)
  }
  const early=250
  const late=()=>reduced.matches?1300:400
  function tick(now){
    if(now>=next)launch(now)
    for(const s of falling){
      const left=s.landing-now
      const grace=late()
      if(left < -grace){removeStar(s);continue}
      if(left>0){
        const drawing=tailFrames[Math.floor((now-s.launched)/125)%tailFrames.length]
        if(s.drawing!==drawing){
          drawing.forEach((d,i)=>s.tail.children[i].setAttribute('d',d))
          s.drawing=drawing
        }
      }
      const t=s.duration?Math.min(1,1-left/s.duration):1
      const x=s.x+(1-t)*s.dx
      const y=s.y-(1-t)*height*1.06
      s.el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
      s.el.classList.toggle('landed',left<=0)
      s.key.classList.toggle('cue',left<=early)
      s.el.style.opacity=String(Math.min(1,(grace+left)/140))
    }
    frame=requestAnimationFrame(tick)
  }

  const playing=new Map()
  const holdMs=400
  function longPress(state){
    state.done=true
    cats[1].next()
    reward(1,state.hz)
  }
  function press(id,key){
    if(playing.has(id)||!key.offsetWidth)return
    const start=performance.now()
    const state={key,start,...piano(key),done:false}
    playing.set(id,state)
    key.classList.add('down')
    const hit=[...falling].find(s=>s.key===key&&start>=s.landing-early&&start<=s.landing+late())
    if(hit){
      removeStar(hit)
      state.done=true
      cats[2].shuffle()
      reward(2,state.hz)
    }else{
      state.hold=setTimeout(()=>longPress(state),holdMs)
    }
  }
  function release(id,cancel=false){
    const state=playing.get(id)
    if(!state)return
    clearTimeout(state.hold)
    state.stop?.()
    if(!cancel&&!state.done){
      if(performance.now()-state.start>=holdMs)longPress(state)
      else{
        cats[0].shuffle()
        reward(0,state.hz)
      }
    }
    playing.delete(id)
    if(![...playing.values()].some(s=>s.key===state.key))state.key.classList.remove('down')
  }
  function cancelAll(){
    for(const id of playing.keys())release(id,true)
  }
  function focusKey(key,focus=true){
    for(const k of keys)k.tabIndex=k===key?0:-1
    if(focus)key.focus({preventScroll:true})
  }
  keyboard.onpointerdown=e=>{
    const key=e.target.closest('button')
    if(!key||e.button!==0)return
    key.setPointerCapture(e.pointerId)
    focusKey(key,false)
    press(e.pointerId,key)
  }
  keyboard.onpointerup=e=>release(e.pointerId)
  keyboard.onlostpointercapture=keyboard.onpointercancel=e=>release(e.pointerId,true)
  keyboard.onclick=e=>{
    if(e.detail===0&&e.target.matches('button')){
      press('assist',e.target)
      release('assist')
    }
  }
  document.addEventListener('keydown',e=>{
    if(!visible||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||document.querySelector('dialog[open]')||
       e.target.closest('input,select,textarea,[contenteditable],video'))return
    const focused=keyboard.contains(e.target)
    if(focused&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault()
      const to=keys[keys.indexOf(e.target)+(e.code==='ArrowRight'?1:-1)]
      if(to?.offsetWidth)focusKey(to)
      return
    }
    const key=focused&&['Space','Enter'].includes(e.code)?e.target:keys.find(k=>k.dataset.key===e.code.replace(/^(Key|Digit)/,''))
    if(!key||!key.offsetWidth)return
    e.preventDefault()
    if(!e.repeat)press(e.code,key)
  })
  document.addEventListener('keyup',e=>release(e.code))
  window.addEventListener('blur',cancelAll)
  // A restored history entry can retain the original script and its score.
  function resetScore(){
    cancelAll()
    points=0
    cover.querySelectorAll('.pet-heart').forEach(pop=>pop.remove())
  }
  window.addEventListener('pagehide',resetScore)
  function update(){
    cancelAnimationFrame(frame)
    cancelAll()
    measure()
    if(visible&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    update()
  }).observe(keyboard)
  new ResizeObserver(measure).observe(keyboard)
  new ResizeObserver(measure).observe(cover)
  reduced.addEventListener('change',update)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)resetScore()
    update()
  })
})()
