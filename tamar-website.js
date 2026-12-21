(() => {
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const stage=$('.showcase'),modal=$('#design')
const zh=document.documentElement.lang.startsWith('zh')
const live=$('.sheet.a .live')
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
function showDesign(){
 const frame=$('#design .detail')
 frame.querySelector('.live')?.remove()
 const big=frame.querySelector('img')
 big.src=$('.graph').src
 big.width=2638;big.height=1730
 big.alt=$('#design span').textContent=zh?'Tap 平台首页　 /　技术支持':'Tap homepage　 /　Technology'
 modal.setAttribute('data-photo','')
 modal.showModal()
 modal.scrollTop=0
}
$('.diagram').onclick=showDesign


const anchors=[[1039,910],[865,1130],[1039,1371]],questions=$$('.questions button')
const answers=zh?['Lamta 可一键诊断广告，省去逐项检查。',$('.answer').textContent,'Lamta 根据广告表现调整关键词和出价。']
:['Lamta diagnoses campaigns in one click.',$('.answer').textContent,'Lamta uses ad performance to adjust keywords and bids.']
function explain(idx){
 const [x,y]=anchors[idx]
 questions.forEach((q,i)=>{q.classList.toggle('active',idx===i);q.setAttribute('aria-pressed',String(idx===i))})
 $('.answer').textContent=answers[idx]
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
document.fonts.ready.then(()=>explain(1))
const english=$('.quoteText').textContent
$('#translate').onclick=()=>{
 const cn=$('.quoteText').textContent===english
 $('.quoteText').lang=cn?'zh-CN':'en'; $('.quoteText').textContent=cn?'“我在亚马逊上卖瑜伽用品。竞争对手频繁调价，我一直很难跟上。幸运的是，一款 AI 工具改变了我投放广告的方式……我很推荐想改进广告策略、提高回报的卖家试试它。”':english
 $('#translate').textContent=zh?(cn?'查看原文　↗':'查看译文　↗'):(cn?'English　↗':'中文　↗')
}
$('#hide').onclick=()=>{
 let clean=stage.classList.toggle('clean')
 $('#hide').textContent=zh?(clean?'显示讲解':'隐藏讲解'):(clean?'Show notes':'Hide notes')
 $('#hide').setAttribute('aria-pressed',String(clean))
}
function enlarge(sheet){
 modal.removeAttribute('data-photo')
 const detail=$('#design .detail')
 detail.querySelector('.live')?.remove()
 if(sheet.matches('.a')){
  const copy=live.cloneNode(true)
  detail.append(copy);paint(copy,false)
 }
 let original=sheet.querySelector('img')
 let r=original.getBoundingClientRect(),frac=Math.max(0,(innerHeight/2-r.top)/r.height)
 let big=$('#design img')
 big.src=original.src;big.alt=$('#design span').textContent=original.alt
 big.width=original.naturalWidth||original.getAttribute("width")
 big.height=original.naturalHeight||original.getAttribute("height")
 modal.showModal()
 modal.scrollTop=frac*big.clientHeight-innerHeight/2
}
$$('.sheet').forEach((s,i)=>{
 s.onclick=()=>enlarge(s)
 s.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();enlarge(s)}}
 $$('.open')[i].onclick=()=>{enlarge(s);modal.scrollTop=0}
})
$('#design button').onclick=()=>modal.close()


const comparison=$('.compare')
comparison.onclick=()=>{
 const detail=$('#design .detail')
 detail.querySelector('.live')?.remove()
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
  const profiles=[...document.querySelectorAll('[data-profile]')]
  const choices=[...document.querySelectorAll('[data-choice]')]
  const params=new URLSearchParams(location.hash.slice(1))
  function select(index){
    profiles.forEach((p,i)=>p.hidden=i!==index)
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  }
  choices.forEach((b,i)=>b.onclick=()=>select(i))
  if(choices[params.get('pick-agent')])select(Number(params.get('pick-agent')))
  const steps=[...document.querySelectorAll('[data-step]')]
  const thumbs=[...document.querySelectorAll('.previews button')]
  const current=document.querySelector('.current img')
  function step(index){
    steps.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===index)))
    current.src=thumbs[index].querySelector('img').src
    current.alt=thumbs[index].textContent
  }
  steps.forEach(b=>b.onclick=()=>step(+b.dataset.step))
  if(thumbs[params.get('step')])step(Number(params.get('step')))
  for(const link of document.querySelectorAll('[data-language]'))link.addEventListener('click',()=>{
    const state=new URLSearchParams(link.hash.slice(1))
    state.set('step',document.querySelector('.steps [aria-pressed=true]').dataset.step)
    link.hash=state.toString()
  })
})()
