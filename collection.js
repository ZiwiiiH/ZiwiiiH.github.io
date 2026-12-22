;(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const diagram=document.querySelector('.architecture')
  if(diagram){
    const area=diagram.querySelector('.architecture-hit')
    const fine=matchMedia('(hover:hover) and (pointer:fine)')
    const levels=[...diagram.querySelectorAll('.leader')].map(line=>({
      line,plane:diagram.querySelector('.plane[data-level="'+line.dataset.level+'"]'),
      y:Number(line.dataset.y),shift:Number(line.dataset.shift),length:890-Number(line.dataset.x)
    }))
    let active=-1
    function expand(e){
      if(reduced.matches||!fine.matches||e.pointerType==='touch')return
      const rect=area.getBoundingClientRect()
      const y=(e.clientY-rect.top)/rect.height*1104
      const nearest=levels.reduce((best,l,i)=>Math.abs(l.y-y)<Math.abs(levels[best].y-y)?i:best,0)
      if(nearest===active)return
      active=nearest
      levels.forEach(({plane,line,shift,length},i)=>{
        const delay=Math.abs(i-nearest)*32+'ms'
        const dy=shift+(i===nearest?Math.sign(shift)*6:0)
        plane.style.transitionDelay=line.style.transitionDelay=delay
        plane.style.transform='translateY('+dy+'px)'
        line.style.transform='skewY('+Math.atan(-dy/length)+'rad)'
      })
    }
    function reset(){
      if(active<0)return
      levels.forEach(({plane,line},i)=>{
        plane.style.transitionDelay=line.style.transitionDelay=Math.abs(i-active)*16+'ms'
        plane.style.transform=line.style.transform=''
      })
      active=-1
    }
    area.addEventListener('pointerenter',expand)
    area.addEventListener('pointermove',expand)
    area.addEventListener('pointerleave',reset)
    area.addEventListener('pointercancel',reset)
    reduced.addEventListener('change',reset)
    fine.addEventListener('change',reset)
  }
  for(const lesson of document.querySelectorAll('[data-lesson]')){
    const play=lesson.querySelector('button'),film=lesson.querySelector('video')
    const captions=lesson.querySelector('[data-subtitles]')
    const fallback=lesson.querySelector('a')
    film.onerror=()=>{fallback.hidden=false}
    play.onclick=()=>{
      const compact=matchMedia('(max-width: 740px)').matches || navigator.connection?.saveData
      film.src=compact?film.dataset.mobile:film.dataset.desktop
      film.hidden=false
      play.hidden=true
      lesson.querySelector('figcaption span').textContent=film.getAttribute('aria-label')
      film.focus({preventScroll:true})
      film.play().catch(()=>{if(film.error)fallback.hidden=false})
      if(captions && window.VTTCue){
        const track=film.addTextTrack('subtitles','English','en')
        for(const cue of JSON.parse(captions.textContent)){
          const line=new VTTCue(...cue)
          line.snapToLines=false
          line.line=5
          track.addCue(line)
        }
        track.mode='showing'
      }
    }
  }
  for(const range of document.querySelectorAll('[data-wipe]')){
    const proof=range.closest('.proof')
    const stops=[...proof.querySelectorAll('[data-share]')]
    const saved=new URLSearchParams(location.hash.slice(1)).get(range.id)
    if(saved!==null)range.value=saved
    function draw(smooth=false){
      const x=range.valueAsNumber
      proof.classList.toggle('settle',smooth&&!reduced.matches)
      proof.classList.toggle('at-edge',x===0||x===100)
      proof.style.setProperty('--share',x+'%')
      range.setAttribute('aria-valuetext',document.documentElement.lang.startsWith('zh')
        ?`迭代稿 ${x}%，定稿 ${100-x}%`:`Draft ${x}%, final ${100-x}%`)
      for(const stop of stops)stop.setAttribute('aria-pressed',String(+stop.dataset.share===x))
    }
    for(const button of stops)button.onclick=()=>{range.value=button.dataset.share;draw(true)}
    range.oninput=()=>draw()
    // Show the entire new draft, including the sample on its right.
    const tabs=proof.closest('.revisions').querySelector('.choices')
    const active=()=>tabs.querySelector('[aria-pressed=true]')
    let last=active()
    new MutationObserver(()=>{
      if(active()===last)return
      last=active()
      range.value=100
      draw(true)
    }).observe(tabs,{attributes:true,subtree:true,attributeFilter:['aria-pressed']})
    draw()
  }
  for(const view of document.querySelectorAll('[data-camera]')){
    view.addEventListener('pointermove',e=>{
      if(reduced.matches)return
      const r=view.getBoundingClientRect()
      view.style.setProperty('--x',(e.clientX-r.left-r.width/2)*.09+'px')
      view.style.setProperty('--y',(e.clientY-r.top-r.height/2)*.09+'px')
    })
    view.addEventListener('pointerleave',()=>{
      view.style.removeProperty('--x')
      view.style.removeProperty('--y')
    })
  }
  for(const group of ['cast','drawing']){
    const buttons=[...document.querySelectorAll('[data-'+group+']')]
    const selected=new URLSearchParams(location.hash.slice(1)).get(group)
    const select=button=>{
      for(const member of buttons){
        member.setAttribute('aria-pressed',String(button===member))
        document.getElementById(member.getAttribute('aria-controls')).hidden=member!==button
      }
    }
    buttons.forEach((button,i)=>{
      button.onclick=()=>select(button)
      button.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return
        e.preventDefault()
        const next=buttons[(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]
        select(next)
        next.focus({preventScroll:true})
      }
      if(button.dataset[group]===selected)select(button)
    })
  }
  const remembered=new URLSearchParams(location.hash.slice(1)).get('poses')||''
  for(const [index,cat] of [...document.querySelectorAll('.cat-poses')].entries()){
    const drawings=[...cat.querySelectorAll('img')]
    const button=cat.closest('button')
    const hero=document.querySelector('[data-pet="'+index+'"]')
    if(hero)hero.onclick=()=>button.click()
    const pose=n=>{
      cat.dataset.pose=String(n)
      if(hero){
        const im=hero.querySelector('img')
        im.src=drawings[n].src
        im.alt=drawings[n].alt
      }
      drawings.forEach((im,i)=>im.setAttribute('aria-hidden',String(i!==n)))
    }
    if(/^[0-3]$/.test(remembered[index]))pose(Number(remembered[index]))
    else pose(0)
    button.addEventListener('click',()=>{
      const n=(Number(cat.dataset.pose)+1)%drawings.length
      pose(n)
      if(!reduced.matches){
        drawings[n].animate([{transform:'translateY(4%) scale(.9)'},{transform:'translateY(-3%) scale(1.035)',offset:.55},{transform:'none'}],{duration:285,easing:'ease-out'})
        cat.querySelector('b').animate([{opacity:0,transform:'scale(.3)'},{opacity:1,offset:.32},{opacity:0,transform:'translateY(-55%) rotate(38deg)'}],420)
      }
    })
  }
  const dial=document.querySelector('.aperture')
  if(dial){
    let pending=false
    const paint=()=>{
      pending=false
      const progress=reduced.matches?0:Math.min(1,Math.max(0,scrollY/dial.offsetHeight))
      document.querySelector('main').style.setProperty('--iris',1+progress*.17)
      document.querySelector('main').style.setProperty('--angle',progress*58+'deg')
    }
    const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(paint)}}
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    reduced.addEventListener('change',schedule)
    paint()
  }
  // Keep a swipe through the contact sheet and its keyboard controls in sync.
  for(const seq of document.querySelectorAll('[data-sequence]')){
    const row=seq.querySelector('.frames')
    const buttons=[...seq.querySelectorAll('[data-choice]')]
    const select=()=>{
      const selected=buttons.findIndex(key=>key.getAttribute('aria-pressed')==='true')
      if(row.scrollWidth<=row.clientWidth+1)return
      const el=row.children[selected]
      row.scrollTo({left:row.scrollLeft+el.getBoundingClientRect().left-row.getBoundingClientRect().left+(el.offsetWidth-row.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
    }
    const observer=new MutationObserver(select)
    for(const key of buttons)observer.observe(key,{attributes:true,attributeFilter:['aria-pressed']})
    row.addEventListener('scrollend',()=>{
      const middle=row.getBoundingClientRect().left+row.clientWidth/2
      const index=[...row.children].findIndex(el=>{
        const r=el.getBoundingClientRect()
        return r.left<=middle&&r.right>=middle
      })
      if(index>=0&&buttons[index].getAttribute('aria-pressed')!=='true')buttons[index].click()
    })
    requestAnimationFrame(select)
  }
})()
