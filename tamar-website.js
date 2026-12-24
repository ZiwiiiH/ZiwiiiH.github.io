(() => {
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const stage=$('.showcase'),modal=$('#design')
const zh=document.documentElement.lang.startsWith('zh')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const lines=["I’M LAMTA, YOUR AI ASSISTANT FOR MANAGING AMAZON PPC ADS.","I’M SELINA, YOUR MARKET RESEARCH COPILOT.","YOU CAN ALSO CREATE YOUR OWN AGENT!"]
let active=0
function pose(role,slot){
 const x=[-35,0,34][slot]
 const scale=slot===1?[1.33,1,1.22][role]:[1,.79,1][role]
 return {transform:'translate(-50%, -50%) translateX('+x+'cqw) scale('+scale+')',opacity:slot===1?1:.76}
}
function paint(reel,animate){
 const label=reel.querySelector('.badge')
 const selection=active; const refresh=()=>{if(active!==selection)return;label.textContent=lines[active]
 label.classList.toggle('short',active!==0)}; if(animate)setTimeout(refresh,230);else refresh()
 reel.querySelectorAll('img').forEach((im,i)=>{
   const slot=(i+3-active)%3, before=(slot+1)%3
   const from=pose(i,before),to=pose(i,slot)
   Object.assign(im.style,to)
   if(animate){
    const frames=slot===2?[from,{transform:'translate(-50%, -50%) translateX(-53cqw) scale(.7)',opacity:0,offset:.35},{transform:'translate(-50%, -50%) translateX(53cqw) scale(.7)',opacity:0,offset:.51},to]:[from,to]
    const transition=im.animate(frames,{duration:690,easing:'cubic-bezier(.36,.06,.18,1)'}); setTimeout(()=>transition.cancel(),720)
   }
 })
}
$$('.live').forEach(reel=>paint(reel,false))
// Keep the preview on the same opening pose as the incoming document.
if(document.documentElement.classList.contains('tamar-preview'))return
function advance(){
 if(document.hidden||reduce.matches)return
 active=(active+1)%3
 $$('.live').forEach(node=>paint(node,modal.open?modal.contains(node):true))
}
setInterval(advance,3400)
const anchors=[[1039,910],[865,1130],[1039,1371]],questions=$$('.questions button')
const answers=zh?['Lamta 可一键诊断广告，省去逐项检查。',$('.answer').textContent,'Lamta 根据广告表现调整关键词和出价。']
:['Lamta diagnoses campaigns in one click.',$('.answer').textContent,'Lamta uses ad performance to adjust keywords and bids.']
const replies=answers.map(text=>{
 const span=document.createElement('span')
 span.textContent=text
 return span
})
$('.answer').replaceChildren(...replies)
function explain(idx){
 const [x,y]=anchors[idx]
 questions.forEach((q,i)=>{q.classList.toggle('active',idx===i);q.setAttribute('aria-pressed',String(idx===i))})
 replies.forEach((reply,i)=>reply.setAttribute('aria-hidden',String(i!==idx)))
 $('.spot').style.left=x+'px'
 $('.spot').style.top=y+'px'
 const startY=1112.5, elbowX=840.5, radius=6
 const endX=idx===1?850:x-14
 const endY=idx===1?startY:y-9.5
 const down=endY>startY?1:-1
 const route=['M250',startY]
 if(endY!==startY)route.push('H',elbowX-radius,'A6 6 0 0',down===1?1:0,elbowX,startY+down*radius,'V',endY-down*radius,'A6 6 0 0',down===1?0:1,elbowX+radius,endY)
 route.push('H',endX)
 $('#featureLine').setAttribute('d',route.join(' '))
 $('#featurePin').setAttribute('cx',endX)
 $('#featurePin').setAttribute('cy',endY)
}
questions.forEach((q,i)=>q.onclick=()=>{stage.classList.add('pin');explain(i)})
const saved=new URLSearchParams(location.hash.slice(1))
const question=Number(saved.get('question')??1)
if(saved.has('question'))stage.classList.add('pin')
explain(questions[question]?question:1)
const quote=$('.quoteText')
const original=document.createElement('span'),translation=document.createElement('span')
original.textContent=quote.textContent
translation.lang='zh'
translation.textContent='“我在亚马逊上卖瑜伽用品。竞争对手频繁调价，我一直很难跟上。幸运的是，一款 AI 工具改变了我投放广告的方式……我很推荐想改进广告策略、提高回报的卖家试试它。”'
quote.replaceChildren(original,translation)
function translate(cn){
 original.setAttribute('aria-hidden',String(cn))
 translation.setAttribute('aria-hidden',String(!cn))
 $('#translate').textContent=zh?(cn?'查看原文':'查看译文'):(cn?'English':'中文')
}
translate(saved.has('translated'))
$('#translate').onclick=()=>translate(original.getAttribute('aria-hidden')!=='true')
$('#hide').onclick=()=>{
 let clean=stage.classList.toggle('clean')
 $('#hide').textContent=zh?(clean?'显示讲解':'隐藏讲解'):(clean?'Show notes':'Hide notes')
 $('#hide').setAttribute('aria-pressed',String(clean))
}
if(saved.has('clean'))$('#hide').click()
for(const link of document.querySelectorAll('[data-language]'))link.addEventListener('click',()=>{
 const state=new URLSearchParams(link.hash.slice(1))
 if(stage.classList.contains('pin'))state.set('question',questions.findIndex(q=>q.classList.contains('active')))
 if(stage.classList.contains('clean'))state.set('clean','1')
 if(original.getAttribute('aria-hidden')==='true')state.set('translated','1')
 link.hash=state.toString()
})
$('#design button').onclick=()=>modal.close()

const comparison=$('.compare')
comparison.onclick=()=>{
 const detail=$('#design .detail')
 const grid=document.createElement('div')
 grid.className='pair'
 comparison.querySelectorAll('img').forEach(im=>grid.append(im.cloneNode()))
 detail.append(grid)
 $('#design span').textContent='Simplify your operations with Tap'
 modal.setAttribute('data-pair','')
 modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('close',()=>{
 modal.removeAttribute('data-pair')
 $('#design .pair')?.remove()
})
})()
// Both the text menu and thumbnails control the same walkthrough.
;(() => {
  if(document.documentElement.classList.contains('tamar-preview'))return
  const profiles=[...document.querySelectorAll('[data-profile]')]
  const choices=[...document.querySelectorAll('[data-choice]')]
  const params=new URLSearchParams(location.hash.slice(1))
  function select(index){
    profiles.forEach((p,i)=>p.hidden=i!==index)
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  }
  choices.forEach((b,i)=>b.onclick=()=>select(i))
  if(choices[params.get('pick-agent')])select(Number(params.get('pick-agent')))
  const spec=document.querySelector('.spec')
  new IntersectionObserver(([entry])=>spec.classList.toggle('in-view',entry.intersectionRatio>=.2),
    {threshold:.2}).observe(spec)

  const steps=[...document.querySelectorAll('[data-step]')]
  const current=document.querySelector('.current')
  const scene=current.querySelector('.scene')
  const buttons=current.querySelector('.segments')
  const toggle=current.querySelector('.play-toggle')
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const zh=document.documentElement.lang.startsWith('zh')
  // Figma variant IDs in prototype order, grouped by the buttons under the demo.
  const frames=JSON.parse(document.querySelector('#journey-frames').textContent)
  const chapters=[
    [['Introduction',[84240,84289,84359,84429]],['Connect Account',[84514,84525,84536,84500]]],
    [['Get Your Assessment',[84556,84570,84667,84765,84863,84960,85057,85154]],['KYC',[69271,69284,69332,69380,69428]]],
    [['Assessment',[85259,85373,85658,85943,86228,86514]],['Start Your Service',[86801,86870,87008,87076,87124,86939]]],
    [['Execution Report',[82442,82526,82665,82804,82943,83082,83221]],['Human feedback',[83360,83444]],['Interactive tips',[83528]]],
    [['Proactive Updates',[87182]],['Interactive Collaboration',[87283]],['In-depth Analysis',[87328]]]
  ]
  const poses={
    'assets/tamar-pose-68049.webp':12,
    'assets/tamar-pose-66386.webp':24,
    'assets/tamar-pose-69727.webp':64
  }
  function layer(src){
    const img=new Image()
    img.alt=''
    img.src=src
    if(!poses[src])return img
    const pose=document.createElement('span')
    pose.className='pose'
    pose.style.setProperty('--count',poses[src])
    pose.style.setProperty('--period',poses[src]*50+'ms')
    pose.style.setProperty('--strip',poses[src]*100+'%')
    pose.append(img)
    return pose
  }
  // Match persistent layers by their Figma keys. Only replaced artwork
  // dissolves, so scrolling a conversation never stretches its lettering.
  let active=new Map()
  function display(id,duration){
    const next=new Map()
    for(const el of scene.querySelectorAll('[data-leaving]'))el.remove()
    for(const [key,src,x,y,w,h] of frames[id].layers){
      const old=active.get(key)
      const reuse=old?.src===src
      const el=reuse?old.el:layer(src)
      const left=x/826*100+'%',top=y/608*100+'%'
      Object.assign(el.style,{left,top,width:w/826*100+'%',height:h/608*100+'%'})
      el.style.zIndex=key==='mouse'?'3':key==='confirm'?'2':'1'
      if(!reuse)scene.append(el)
      else active.delete(key)
      const move=old&&old.w===w&&Math.abs(old.h-h)<100
      if(duration&&(!reuse||left!==old.left||top!==old.top)){
        el.animate([
          {left:move?old.left:left,top:move?old.top:top,opacity:reuse?1:0},
          {left,top,opacity:1}
        ],{duration,easing:'linear'})
      }
      next.set(key,{el,src,left,top,w,h})
    }
    for(const {el} of active.values()){
      if(!duration)el.remove()
      else{
        el.dataset.leaving=''
        el.animate([{opacity:getComputedStyle(el).opacity},{opacity:0}],{duration,fill:'forwards'}).onfinish=()=>el.remove()
      }
    }
    active=next
    scene.dataset.frame=id
  }
  let step=-1,clip=0,elapsed=0,total=0,sequence,raf,last,visible=false,paused=reduce.matches
  function choose(index,part=0){
    if(step!==index){
      step=index
      steps.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===index)))
      buttons.replaceChildren(...chapters[index].map(([label],i)=>{
        const button=document.createElement('button')
        button.type='button'
        button.textContent=label
        button.onclick=()=>choose(index,i)
        return button
      }))
    }
    clip=part
    elapsed=total=0
    last=null
    const [title,ids]=chapters[index][part]
    scene.setAttribute('aria-label',steps[index].textContent+' · '+title)
    ;[...buttons.children].forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===part))
      b.style.removeProperty('--played')
    })
    // Allow time to read formerly click-only states before advancing.
    sequence=ids.map((id,i)=>{
      const {wait,transition}=frames[id]
      const start=total
      total+=transition+(wait||650)
      if(i===ids.length-1)total+=ids.length===1?2700:850
      return {id,start}
    })
    const initial=paused?sequence.at(-1):sequence[0]
    elapsed=initial.start
    display(initial.id,paused||reduce.matches||!active.size?0:250)
    progress()
  }
  function progress(){
    buttons.children[clip].style.setProperty('--played',elapsed/total)
  }
  function tick(now){
    if(last!==null)elapsed+=now-last
    last=now
    if(elapsed>=total){
      if(clip+1<chapters[step].length)choose(step,clip+1)
      else choose((step+1)%chapters.length)
    }else{
      const frame=sequence.findLast(f=>elapsed>=f.start)
      const before=Number(scene.dataset.frame)
      if(frame.id!==before)display(frame.id,reduce.matches?0:frames[before].transition)
      progress()
    }
    raf=requestAnimationFrame(tick)
  }
  function sync(){
    const playing=visible&&!document.hidden&&!paused
    current.classList.toggle('playing',playing)
    toggle.toggleAttribute('data-paused',paused)
    toggle.setAttribute('aria-label',zh?(paused?'播放演示':'暂停演示'):(paused?'Play demo':'Pause demo'))
    cancelAnimationFrame(raf)
    last=null
    if(playing)raf=requestAnimationFrame(tick)
  }
  steps.forEach(b=>b.onclick=()=>choose(+b.dataset.step))
  toggle.onclick=()=>{paused=!paused;sync()}
  reduce.addEventListener('change',()=>{paused=reduce.matches;sync()})
  document.addEventListener('visibilitychange',sync)
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.25
    sync()
  },{threshold:.25}).observe(current)
  new IntersectionObserver(([entry],observer)=>{
    if(!entry.isIntersecting)return
    observer.disconnect()
    for(const src of new Set(Object.values(frames).flatMap(f=>f.layers.map(l=>l[1]))))new Image().src=src
  },{rootMargin:'500px'}).observe(current)
  const requested=Number(params.get('step'))
  const segment=Number(params.get('segment'))
  choose(chapters[requested]?requested:0,chapters[requested]?.[segment]?segment:0)
  sync()
  for(const link of document.querySelectorAll('[data-language]'))link.addEventListener('click',()=>{
    const state=new URLSearchParams(link.hash.slice(1))
    state.set('step',step)
    state.set('segment',clip)
    link.hash=state.toString()
  })
})()
