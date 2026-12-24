(() => {
  const $ = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const zh = document.documentElement.lang.startsWith('zh')
  const moveTo = top => scrollTo({top,behavior:reduce.matches?'instant':'smooth'})
  function animate(el,keyframes,duration=520){
    if(!reduce.matches)el.animate(keyframes,{duration,easing:'cubic-bezier(.22,.7,.28,1)'})
  }

  // The return point belongs to the original home link, even after a project change.
  const params = new URLSearchParams(location.hash.slice(1))
  const home = new URLSearchParams()
  for(const key of ['from','area','y'])if(params.has(key))home.set(key,params.get(key))
  // The header names the main section. The footer keeps the specific return label.
  const experience=zh?'经历':'Experience'
  if(home.get('from')==='club'){
    for(const a of all('[data-return]')){
      a.href=(zh?'record-acg-zh.html':'record-acg.html')+'#panel=animation'
      a.lastChild.textContent=a.closest('footer')?'←　'+(zh?'返回兴趣团队':'Back to the club'):' '+experience
    }
  }else if(home.has('from'))for(const a of all('[data-return],[data-go]'))a.hash=home.toString()
  if(home.get('from')==='about'){
    for(const a of all('[data-return]')){
      a.href=zh?'about-zh.html':'about.html'
      a.hash=home.get('area')||''
      a.lastChild.textContent=(a.closest('footer')?'←　':' ')+(zh?'关于我':'About me')
    }
  }
  // The URL selects only the introduction and the route back. The case body is shared.
  const routes=JSON.parse($('#origins')?.textContent||'{}')
  const via=new URLSearchParams(location.search).get('via')
  if(Object.hasOwn(routes,via)){
    const origin=routes[via]
    if(origin.intro && $('#top p')){
      const intro=$('#top p')
      intro.textContent=origin.intro
      intro.dataset.record=origin.id
      if(origin.photos.length){
        const button=document.createElement('button')
        button.className='origin-photos link-out'
        button.dataset.album=JSON.stringify(origin.photos)
        button.setAttribute('aria-haspopup','dialog')
        const label=origin.award?(zh?'查看获奖记录':'Award record'):(zh?'查看照片':'View photos')
        button.textContent=label
        intro.append(' ',button)
      }
    }
    if(origin.panel)document.body.dataset.panel=origin.panel
    for(const a of all('[data-language]'))a.search='?via='+via
    if(home.get('from')!=='about'){
      const directory=origin.award?(zh?'奖项与荣誉':'Awards'):
        origin.education?(zh?'教育经历':'Education'):(zh?'经历目录':'Experience')
      for(const a of all('[data-return]')){
        a.href=(zh?'experience-zh.html':'experience.html')+'#record='+origin.id
        a.lastChild.textContent=a.closest('footer')?'←　'+directory:' '+experience
      }
      for(const a of all('footer [data-go],footer .next-record')){
        const prev=a.classList.contains('prev')
        const item=prev?origin.prev:origin.next
        a.href=item.url
        a.querySelector('small').textContent=origin.award?
          (prev?(zh?'上一个奖项':'Previous award'):(zh?'下一个奖项':'Next award')):
          origin.education?(prev?(zh?'上一段学习经历':'Previous programme'):(zh?'下一段学习经历':'Next programme')):
          (prev?(zh?'上一条经历':'Previous experience'):(zh?'下一条经历':'Next experience'))
        const title=a.querySelector('span')
        title.firstChild.textContent=item.title+' '
        title.dataset.alternate=item.alternateTitle
      }
    }
  }
  // Both languages occupy the same footer row, including the arrow when it wraps.
  for(const title of all('footer span[data-alternate]')){
    const other=title.cloneNode(true)
    other.removeAttribute('data-alternate')
    other.lang=zh?'en':'zh'
    other.setAttribute('aria-hidden','true')
    other.firstChild.textContent=title.dataset.alternate+(other.querySelector('b')?' ':'')
    title.after(other)
  }
  const parts=all('main section,main > .project-credits,footer')
  // Adjacent work items can share a scroll position. Keep the selected one across languages.
  const workLinks=all('main [data-jump]').filter(a=>document.getElementById(a.hash.slice(1))?.hasAttribute('data-work'))
  function selectWork(link){
    for(const item of workLinks){
      document.getElementById(item.hash.slice(1)).classList.toggle('chosen',item===link)
      if(item===link)item.setAttribute('aria-current','location')
      else item.removeAttribute('aria-current')
    }
  }
  for(const link of workLinks)link.addEventListener('click',event=>{
    if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey)selectWork(link)
  })
  for(const a of all('[data-language]')){
    a.addEventListener('click',event=>{
      if(a.hasAttribute('aria-current'))return event.preventDefault()
      // Prefer a visible section boundary over the trailing lines of the previous translation.
      const visible=parts.filter(el=>el.getClientRects().length)
      const anchor=visible.find(el=>{
        const top=el.getBoundingClientRect().top
        return top>=-nav.offsetHeight && top<innerHeight*.55
      }) || visible.find(el=>el.getBoundingClientRect().bottom>nav.offsetHeight) || parts.at(-1)
      const rect=anchor.getBoundingClientRect()
      const state=new URLSearchParams(home)
      if(document.body.dataset.panel)state.set('panel',document.body.dataset.panel)
      state.set('at',anchor.id||'footer')
      if(scrollY===0)state.set('start','1')
      else if(atPageEnd())state.set('end','1')
      else if(Math.abs(rect.top)<innerHeight)state.set('offset',rect.top.toFixed(2))
      if(nav.classList.contains('reading'))state.set('reading','1')
      state.set('ratio',Math.max(0,-rect.top/rect.height).toFixed(6))
      const selected=$('main [data-work].chosen')
      if(selected && Math.abs(selected.getBoundingClientRect().top-parseFloat(getComputedStyle(selected).scrollMarginTop))<100){
        state.set('work',selected.id)
      }
      if($('.split')&&!$('.compare').hidden)state.set('split',$('.split input').value)
      for(const range of all('[data-wipe]'))state.set(range.id,range.value)
      if($('.profiles')){
        state.set('profile',$('[data-profile][aria-pressed=true]').dataset.profile)
        if($('.middle').open)state.set('study','open')
        if($('.workspace').dataset.zone)state.set('zone',$('.workspace').dataset.zone)
      }
      if($('.samples'))state.set('sample',$('[data-sample][aria-pressed=true]').dataset.sample)
      for(const group of ['cast','drawing']){
        const item=$('[data-'+group+'][aria-pressed=true]')
        if(item)state.set(group,item.dataset[group])
      }
      if($('.cat-poses'))state.set('poses',all('.cat-poses').map(el=>el.dataset.pose).join(''))
      const notes=all('details[data-note][open]').map(el=>el.id)
      if(notes.length)state.set('notes',notes.join(','))
      for(const choice of all('[data-choice][aria-pressed=true]')){
        state.set('pick-'+choice.dataset.group,choice.dataset.choice)
      }
      a.hash=state.toString()
    })
  }

  // LAMTA. Expose the comparison as a native, keyboard-operable slider.
  if($('.split')){
    const profiles=all('[data-profile]')
    const chooseProfile=btn=>{
      for(const b of profiles){
        b.setAttribute('aria-pressed',b===btn)
        document.getElementById(b.getAttribute('aria-controls')).hidden=b!==btn
      }
      animate(document.getElementById(btn.getAttribute('aria-controls')),[{opacity:.35},{opacity:1}],320)
    }
    for(const btn of profiles)btn.onclick=()=>chooseProfile(btn)
    const saved=profiles.find(b=>b.dataset.profile===params.get('profile'))
    if(saved)chooseProfile(saved)
    $('.middle').open=params.get('study')==='open'
    const zones=all('[data-zone]')
    const workspace=$('.workspace')
    const highlight=key=>{
      for(const btn of zones)btn.setAttribute('aria-pressed',key===btn.dataset.zone)
      if(key)workspace.dataset.zone=key
      else delete workspace.dataset.zone
    }
    for(const btn of zones)btn.onclick=()=>highlight(workspace.dataset.zone===btn.dataset.zone?null:btn.dataset.zone)
    if(zones.some(b=>b.dataset.zone===params.get('zone')))highlight(params.get('zone'))
    const slider=$('.split input')
    function updateSlider(){
      $('.split').style.setProperty('--pos',slider.value+'%')
      slider.setAttribute('aria-valuetext',slider.value+'% '+(zh?'早期方案':'early design'))
    }
    slider.addEventListener('input',updateSlider)
    const setMode=mode=>{
      for(const btn of all('[data-mode]'))btn.setAttribute('aria-pressed',btn.dataset.mode===mode)
      $('.variants').hidden=mode==='split'
      $('.compare').hidden=mode!=='split'
      animate(mode==='split'?$('.compare'):$('.variants'),[{opacity:.32},{opacity:1}],300)
    }
    for(const btn of all('[data-mode]'))btn.onclick=()=>setMode(btn.dataset.mode)
    if(params.has('split')){
      slider.value=params.get('split')
      setMode('split')
    }
    updateSlider()
  }

  // ACODE. A sample previews an actual exported motif, separate from the installation photo.
  if($('.samples')){
    const strip=$('.strip')
    const initial={...strip.dataset}
    const buttons=all('[data-sample]')
    function select(btn,preview){
      const original=btn===buttons[0]
      const sample=btn.querySelector('img')
      for(const b of buttons)b.setAttribute('aria-pressed',b===btn)
      $('.samples output').textContent=sample.alt
      strip.dataset.full=original?initial.full:sample.src
      strip.dataset.caption=original?initial.caption:sample.alt
      strip.setAttribute('aria-label',(zh?'放大 · ':'Enlarge · ')+strip.dataset.caption)
      strip.style.backgroundImage=original?'none':'url("'+sample.src+'")'
      $('.weaving').hidden=!original
      $('.weft small:last-child').textContent='02　/　'+(original?'':zh?'纹样预览 · ':'Preview · ')+strip.dataset.caption
      // Reserve the preview row with the selected motif from the first paint.
      const detail=$('.sample-detail')
      detail.hidden=false
      detail.style.backgroundImage='url("'+sample.src+'")'
      if(preview)animate(detail,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],580)
    }
    for(const btn of buttons)btn.onclick=()=>select(btn,true)
    const saved=buttons.find(btn=>btn.dataset.sample===params.get('sample'))
    select(saved||buttons[0],false)
  }
  const part=parts.find(el=>(el.id||'footer')===params.get('at'))
  if(part&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    const link=workLinks.find(a=>a.hash.slice(1)===params.get('work'))
    if(link)selectWork(link)
    const restore=()=>{
      if(params.has('start'))return scrollTo({top:0,behavior:'instant'})
      if(params.has('end'))return
      if(link)return document.getElementById(link.hash.slice(1)).scrollIntoView({behavior:'instant'})
      if(params.has('offset'))return scrollTo({top:scrollY+part.getBoundingClientRect().top-Number(params.get('offset')),behavior:'instant'})
      scrollTo({top:scrollY+part.getBoundingClientRect().top+
        part.getBoundingClientRect().height*(Number(params.get('ratio'))||0),behavior:'instant'})
    }
    restore()
    document.fonts.ready.then(restore)
  }

  // Only transform elements in view. Scrolling up reverses the same movement.
  const planes=all('[data-parallax],.animal,.wind,.trail')
  const cloth=$('.strip')
  const thread=$('.bloom svg')
  const progress=value=>Math.max(0,Math.min(1,value))
  const nav=$('.case-nav')
  const hasProjectSwitch=!!nav?.querySelector('[data-tamar]')
  if(part&&params.has('reading')){
    nav.classList.add('reading','restored')
  }
  let lastY=scrollY
  let frame=0
  function paint(){
    frame=0
    const clothTop=cloth?.getBoundingClientRect().top
    const threadRect=thread?.getBoundingClientRect()
    if(cloth && clothTop<innerHeight*1.1){
      const shown=reduce.matches?1:progress((innerHeight-clothTop)/(.82*innerHeight))
      const inset=(100-Math.floor(shown*100))
      cloth.style.clipPath='inset('+inset+'% 0 0)'
    }
    if(thread && threadRect.bottom>0){
      const angle=reduce.matches?360:300+60*progress(scrollY/(.45*threadRect.height))
      thread.style.maskImage='conic-gradient(from 62deg,black '+angle+'deg,transparent 0)'
    }
    const pastHero=scrollY>innerHeight*.65
    if(hasProjectSwitch){
      nav.classList.toggle('reading',pastHero)
    }else if(!pastHero||scrollY>lastY+5){
      nav.classList.remove('reading','restored')
    }else if(scrollY<lastY-5){
      nav.classList.add('reading')
    }
    if(Math.abs(lastY-scrollY)>5)lastY=scrollY
    const values=planes.map(el=>{
      const r=el.getBoundingClientRect()
      if(reduce.matches)return ''
      if(r.bottom<0||r.top>innerHeight)return null
      const ratio=1-2*r.bottom/(r.height+innerHeight)
      const amount=el.classList.contains('animal')?scrollY*.055:ratio*(+el.dataset.parallax||22)
      return 'translate3d(0,'+amount.toFixed(2)+'px,0)'
    })
    planes.forEach((el,i)=>{if(values[i]!==null)el.style.transform=values[i]})
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
  addEventListener('resize',schedule)
  addEventListener('scroll',schedule,{passive:true})
  reduce.addEventListener('change',schedule)
  paint()
  const hero=$('#top')
  const gaze=$('.eyes,.gaze')
  if(gaze){
    const follow=(x,y)=>{
      gaze.style.setProperty('--x',x+'px')
      gaze.style.setProperty('--y',y+'px')
    }
    hero.onpointermove=e=>{
      if(reduce.matches||e.pointerType==='touch')return
      const rect=hero.getBoundingClientRect()
      const range=gaze.classList.contains('eyes')?Math.min(14,innerWidth*.008):6
      follow(((e.clientX-rect.left)/rect.width-.5)*2*range,((e.clientY-rect.top)/rect.height-.5)*range)
    }
    hero.onpointerleave=()=>follow(0,0)
    new IntersectionObserver(([entry])=>hero.classList.toggle('seen',entry.isIntersecting)).observe(hero)
  }
  const enter=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries){
      if(!isIntersecting)continue
      enter.unobserve(target)
      if(target.getBoundingClientRect().top<60)continue
      if(target.matches('.expressions,.assembly,.deck')){
        ;[...target.querySelectorAll('.image-frame')].forEach((btn,i)=>animate(btn,
          [{translate:'0 20px',opacity:.42},{translate:'0 0',opacity:1}],480+i*135))
      }else animate(target,[{translate:'0 14px',opacity:.6},{translate:'0 0',opacity:1}])
    }
  },{threshold:.07})
  all('.expressions,.deck,.assembly,.dashboard,.receipt,.wind-copy,.survey,.count,.fans').forEach(el=>enter.observe(el))

  const dialog=$('dialog'),stage=$('.image-stage'),image=stage.querySelector('img')
  const video=dialog.querySelector('video'),magnify=$('[data-magnify]')
  let gallery=[],index=0,start=null,zoomed=false
  function setZoom(on,x=.5,y=.5){
    zoomed=on
    stage.classList.toggle('large',on)
    magnify.setAttribute('aria-pressed',on)
    magnify.textContent=on?'−':'＋'
    if(on){
      const poster=image.src.endsWith('acode-poster.webp')
      stage.classList.toggle('portrait-zoom',poster)
      stage.style.setProperty('--width',poster?Math.min(image.naturalWidth,Math.max(1040,stage.clientWidth))+'px':Math.min(4500,(image.naturalWidth||1)/(image.naturalHeight||1)*stage.clientHeight*1.5)+'px')
      stage.scrollLeft=x*stage.scrollWidth-stage.clientWidth*.5
      stage.scrollTop=y*stage.scrollHeight-stage.clientHeight*.5
    }else{
      stage.classList.remove('portrait-zoom')
      stage.scrollTo(0,0)
    }
  }
  function show(n){
    index=(n+gallery.length)%gallery.length
    const {full,caption}=gallery[index]
    setZoom(false)
    image.src=full
    image.alt=caption
    $('.tools div').textContent=gallery.length===1?caption:(index+1)+' / '+gallery.length+'　'+caption
    animate(image,[{opacity:.45},{opacity:1}],245)
  }
  function openGallery(items,first=0){
    gallery=items
    $('[data-back]').hidden=$('[data-forward]').hidden=items.length<2
    dialog.showModal()
    show(first)
  }
  for(const btn of all('[data-full]'))btn.onclick=()=>{
    const items=all('[data-full]').filter(el=>el.getClientRects().length)
    openGallery(items.map(item=>item.dataset),items.indexOf(btn))
  }
  for(const btn of all('[data-album]'))btn.onclick=()=>openGallery(JSON.parse(btn.dataset.album))
  $('[data-back]').onclick=()=>show(index-1)
  $('[data-forward]').onclick=()=>show(index+1)
  $('[data-close]').onclick=()=>dialog.close()
  magnify.onclick=()=>setZoom(!zoomed,.5,image.src.endsWith('acode-poster.webp')?0:.5)
  dialog.onkeydown=e=>{
    if(gallery.length<2||dialog.classList.contains('playing')||e.metaKey||e.ctrlKey)return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      show(index+(e.key==='ArrowRight'?1:-1))
    }
  }
  dialog.onclick=e=>{if(e.target.matches('dialog,.viewer'))dialog.close()}
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    start={x:e.clientX,y:e.clientY,l:stage.scrollLeft,t:stage.scrollTop}
    if(zoomed&&e.pointerType!=='touch'){
      stage.setPointerCapture(e.pointerId)
      stage.classList.add('drag')
    }
  }
  stage.onpointermove=e=>{
    if(!start||!zoomed||e.pointerType==='touch')return
    stage.scrollTo(start.l+start.x-e.clientX,start.t+start.y-e.clientY)
  }
  stage.onpointercancel=()=>{start=null;stage.classList.remove('drag')}
  stage.onpointerup=e=>{
    if(!start||!e.isPrimary)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    stage.onpointercancel()
    if(gallery.length>1&&!zoomed&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))return show(index+(dx<0?1:-1))
    if(Math.hypot(dx,dy)>8)return
    if(zoomed)return setZoom(false)
    const r=image.getBoundingClientRect()
    const scale=Math.min(r.width/image.naturalWidth,r.height/image.naturalHeight)
    const x=(e.clientX-r.left-r.width/2)/(image.naturalWidth*scale)+.5
    const y=(e.clientY-r.top-r.height/2)/(image.naturalHeight*scale)+.5
    if(x<0||y<0||x>1||y>1)dialog.close()
    else setZoom(true,x,y)
  }
  if(video){
    const films=JSON.parse($('#films').textContent)
    const tracks=new Map()
    function setCaptions(cues){
      for(const [lang,label,n] of [['zh','中文',2],['en','English',3]]){
        if(!tracks.has(lang)&&!cues)continue
        if(!tracks.has(lang))tracks.set(lang,video.addTextTrack('captions',label,lang))
        const track=tracks.get(lang)
        track.mode='hidden'
        for(const cue of Array.from(track.cues))track.removeCue(cue)
        for(const cue of cues||[]){
          if(!cue[n])continue // Some passages already have English subtitles in the film.
          const line=new VTTCue(cue[0],cue[1],cue[n])
          line.snapToLines=false
          line.line=5
          track.addCue(line)
        }
        track.mode=cues&&lang===(zh?'zh':'en')?'showing':'disabled'
      }
    }
    for(const btn of all('[data-play]'))btn.onclick=()=>{
      const film=films[btn.dataset.play||'main']
      dialog.classList.add('playing')
      dialog.showModal()
      video.setAttribute('aria-label',film.label)
      video.muted=btn.hasAttribute('data-muted')
      video.src=film.file
      setCaptions(film.cues)
      if(btn.dataset.start)video.currentTime=Number(btn.dataset.start)
      video.play().catch(()=>{ /* native controls remain available */ })
    }
  }
  dialog.onclose=()=>{
    if(dialog.classList.contains('playing')){
      video.pause()
      video.removeAttribute('src')
      video.load()
      dialog.classList.remove('playing')
    }
    image.removeAttribute('src')
    setZoom(false)
  }
})()
