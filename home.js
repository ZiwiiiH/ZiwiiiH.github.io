(() => {
  const nav = document.querySelector('nav')
  const tabs = [...nav.querySelectorAll('.tabs a')]
  const archive = document.querySelector('#archive')
  // Preserve links shared before the directory moved off the home page.
  function oldDirectory(){
    const hash=location.hash
    if(!/^#(experience|awards|apfsd|record=[\w-]+|at=(experience|awards)(&.*)?)$/.test(hash))return false
    const anchor=hash.startsWith('#at=')?'#'+new URLSearchParams(hash.slice(1)).get('at'):hash
    location.replace(tabs[1].href+anchor)
    return true
  }
  if(oldDirectory())return
  addEventListener('hashchange',oldDirectory)
  function skillStrip(strip){
    const track=strip.querySelector('.skill-track')
    if(!track.animate)return
    const list=track.firstElementChild
    const copy=list.cloneNode(true)
    copy.setAttribute('aria-hidden','true')
    track.append(copy)
    const duration=60000
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const loop=track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],{duration,iterations:Infinity})
    let visible=false,hover=false,keyboard=false,held=false,gesture=null
    function sync(){
      if(!visible||hover||keyboard||gesture||held||motion.matches)loop.pause()
      else loop.play()
    }
    function shift(time,px){
      const target=time+px*duration/list.getBoundingClientRect().width
      loop.currentTime=(target%duration+duration)%duration
    }
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting
      sync()
    })
    observer.observe(strip)
    motion.addEventListener('change',sync)
    sync()
    for(const type of ['pointerenter','pointerleave']){
      strip.addEventListener(type,e=>{
        if(e.pointerType==='mouse'){
          hover=type==='pointerenter'
          sync()
        }
      })
    }
    // Let both a horizontal trackpad swipe and an ordinary wheel move the row.
    strip.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||gesture)return
      const unit=e.deltaMode===1?16:e.deltaMode===2?strip.clientWidth:1
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
      if(!delta)return
      e.preventDefault()
      shift(loop.currentTime,delta*unit)
    },{passive:false})
    // Tap to hold, tap again or outside to resume. Vertical touch swipes stay native.
    document.addEventListener('pointerdown',e=>{
      if(held&&!strip.contains(e.target)){held=false;sync()}
    },{passive:true})
    strip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return
      keyboard=false
      gesture={id:e.pointerId,x:e.clientX,time:loop.currentTime,drag:false}
      strip.setPointerCapture(e.pointerId)
      sync()
    })
    strip.addEventListener('pointermove',e=>{
      if(gesture?.id!==e.pointerId)return
      const dx=gesture.x-e.clientX
      if(Math.abs(dx)>6)gesture.drag=true
      if(gesture.drag)shift(gesture.time,dx)
    })
    for(const type of ['pointerup','lostpointercapture']){
      strip.addEventListener(type,e=>{
        if(gesture?.id!==e.pointerId)return
        if(type==='pointerup'&&e.pointerType!=='mouse'&&!gesture.drag)held=!held
        gesture=null
        sync()
      })
    }
    strip.addEventListener('focus',()=>{keyboard=strip.matches(':focus-visible');sync()})
    strip.addEventListener('blur',()=>{keyboard=false;sync()})
    strip.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      keyboard=true
      sync()
      // The names vary in length. Advance to the next actual item center.
      const centers=Array.from(track.querySelectorAll('li'),item=>{
        const box=item.getBoundingClientRect()
        return box.left+box.width/2-strip.clientWidth/2
      })
      const delta=e.key==='ArrowRight'?centers.find(x=>x>2):centers.reverse().find(x=>x< -2)
      if(Number.isFinite(delta))shift(loop.currentTime,delta)
    })
  }
  skillStrip(document.querySelector('.skills'))
  const interest = document.querySelector('#interest')
  const items = [...document.querySelectorAll('[data-position]')]
  const state=new URLSearchParams(location.hash.slice(1))
  const initialNavigation=performance.getEntriesByType('navigation')[0]?.type==='navigate'
  const originArea=state.get('area')||''
  // Case pages already carry "area" through prev/next and language changes.
  const [originKind,returnIndex]=originArea.split(':')
  const index=document.getElementById('featured')
  const filter=index.querySelector('.index-filter')
  const clear=index.querySelector('.index-clear')
  const options=document.getElementById('index-filters')
  const inputs=[...options.querySelectorAll('input')]
  const groups=[...index.querySelectorAll('.index-group')]
  const links=[...index.querySelectorAll('.index-project')]
  const tagsByLink=new Map(links.map(link=>[link,link.dataset.tags.split(' ')]))
  const archiveTags=archive.querySelectorAll('.archive-tags button')
  const labels=new Map(inputs.map(el=>[el.value,el.parentElement.querySelector('span').textContent]))
  const results=index.querySelector('.index-results')
  const empty=index.querySelector('.index-empty')
  const resultCount=results.querySelector(':scope > span')
  const chips=[...results.querySelectorAll('button')]
  const figure=index.querySelector('.index-preview')
  const previewTags=figure.querySelector('.preview-tags')
  const caption=figure.querySelector('figcaption')
  const saved=history.state?.directory ?? state.get('directory') ?? returnIndex
  const [mode,...selected]=(saved||'').split(',')
  const sections=groups.map(group=>group.querySelector('.index-section'))
  let filtering=mode==='filter'||mode.endsWith('-filter')
  // Older links from case studies may still refer to the former full directory.
  const legacyAll=mode.startsWith('all')||originKind==='tile'
  const rowIds=mode.match(/^(?:rows|all)-(\d+)/)?.[1]
  const expanded=new Set(sections.filter((button,i)=>rowIds?rowIds.includes(String(i+1)):legacyAll))
  // Older saved views may contain incompatible tags. Keep the valid choices in order.
  let restored=[...tagsByLink.values()]
  for(const key of selected){
    const matches=restored.filter(tags=>tags.includes(key))
    if(!matches.length)continue
    inputs.find(input=>input.value===key).checked=true
    restored=matches
  }
  function indexState(){
    const ids=sections.map((button,i)=>expanded.has(button)?i+1:'').join('')
    const view=ids?'rows-'+ids+(filtering?'-filter':''):(filtering?'filter':'compact')
    return [view,...inputs.filter(el=>el.checked).map(el=>el.value)].join(',')
  }

  function directoryImage(src,hue){
    const image=new Image()
    image.alt=''
    image.decoding='async'
    if(hue)image.style.setProperty('--index-accent','url(#index-hue-'+hue+')')
    image.src=src
    return image
  }
  // Decode each sidebar cover once, before it is needed where possible.
  const covers=new Map()
  function prepareCover(link){
    const src=link.dataset.preview
    if(!covers.has(src)){
      const image=directoryImage(src,link.dataset.hue)
      image.className='index-cover'
      covers.set(src,image.decode().then(()=>image).catch(()=>{
        covers.delete(src)
        return null
      }))
    }
    return covers.get(src)
  }
  let preview=null, activePill, departure, crossingTimer
  function endCrossing(){
    clearTimeout(crossingTimer)
    departure=null
  }
  function highlightProject(link){
    if(activePill===link)return
    endCrossing()
    activePill?.classList.remove('pill-hover')
    activePill=link
    activePill?.classList.add('pill-hover')
  }
  function dismiss(){
    highlightProject(null)
    if(!preview)return
    preview.classList.remove('current')
    figure.classList.remove('previewing')
    preview=null
  }
  async function show(link){
    if(preview===link)return
    const inline=!results.hidden
    if(!inline&&!expanded.size)return
    const sidebar=!inline&&figure.offsetWidth>0
    preview?.classList.remove('current')
    preview=link
    if(inline){
      const slot=link.querySelector('.index-thumb')
      let cover=slot.firstElementChild
      if(!cover){
        cover=directoryImage(link.dataset.cover,link.dataset.thumbHue||link.dataset.hue)
        slot.append(cover)
      }
      try{await cover.decode()}catch{return}
      if(preview===link)link.classList.add('current')
      return
    }
    link.classList.add('current')
    if(!sidebar)return
    // Keep the previous preview intact until the next image and tags can swap together.
    const image=await prepareCover(link)
    if(preview!==link)return
    if(!image){
      dismiss()
      return
    }
    image.style.objectPosition=link.dataset.focus+'% center'
    figure.querySelector('img').replaceWith(image)
    caption.textContent=link.querySelector('.index-name').textContent
    previewTags.replaceChildren(...link.dataset.tags.split(' ').map(key=>{
      const term=document.createElement('button')
      term.type='button'
      term.value=key
      term.textContent=labels.get(key)
      return term
    }))
    figure.classList.add('previewing')
  }
  // A horizontal pass always selects the next name. Only guard a diagonal
  // path whose projected line intersects the tag block below the image.
  function approachingTags(x,y){
    if(!departure||x>=departure.x||x>departure.leftmost)return false
    const dx=departure.x-x,dy=y-departure.y
    if(Math.abs(dy)<dx*.08)return false
    const tags=previewTags.getBoundingClientRect()
    if(!tags.width||x<tags.right)return false
    const progress=dx/(departure.x-tags.right)
    const far=dx/(departure.x-tags.left)
    const top=(tags.top-departure.y)*(tags.top<departure.y?progress:far)
    const bottom=(tags.bottom-departure.y)*(tags.bottom>departure.y?progress:far)
    if(dy<top-6||dy>bottom+6)return false
    departure.leftmost=x
    return true
  }
  function followDirectoryPointer(e){
    if(e.pointerType!=='mouse'||!index.classList.contains('open')||figure.contains(document.activeElement))return
    clearTimeout(crossingTimer)
    if(figure.contains(e.target)){
      departure=null
      return
    }
    const link=e.target.closest('.index-project')
    const {clientX:x,clientY:y}=e
    function settle(){
      if(link){
        highlightProject(link)
        // Measure across several pixels so small hand tremors don't steer the path.
        if(!departure||x>=departure.x||departure.x-x>48||Math.abs(y-departure.y)>24){
          departure={x,y,leftmost:x}
        }
        if(preview!==link)show(link)
      }else if(activePill)dismiss()
    }
    // Defer only while travelling left through the corridor. If the pointer
    // stops on another name, commit that name without blanking the old cover.
    if(link!==activePill&&approachingTags(x,y)){
      crossingTimer=setTimeout(settle,40)
    }else settle()
  }
  index.addEventListener('pointerover',followDirectoryPointer)
  index.addEventListener('pointermove',followDirectoryPointer)
  for(const link of links){
    link.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse'&&!results.hidden)show(link)
    })
    link.addEventListener('pointerleave',()=>{
      if(!results.hidden&&preview===link)dismiss()
    })
    link.addEventListener('focus',()=>{
      if(link.matches(':focus-visible')&&!link.hasAttribute('data-restored')){
        highlightProject(null)
        show(link)
      }
    })
    link.addEventListener('blur',e=>{
      if(preview===link&&!figure.contains(e.relatedTarget))dismiss()
    })
    link.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey&&preview===link&&figure.classList.contains('previewing')){
        e.preventDefault()
        previewTags.firstElementChild.focus()
      }
    })
  }
  // The sidebar precedes the directory in the DOM. Tab through it after its link.
  previewTags.addEventListener('keydown',e=>{
    if(e.key!=='Tab'||!preview)return
    if(e.shiftKey&&e.target===previewTags.firstElementChild){
      e.preventDefault()
      preview.focus()
    }else if(!e.shiftKey&&e.target===previewTags.lastElementChild){
      preview.focus({preventScroll:true})
    }
  })
  previewTags.addEventListener('focusout',e=>{
    if(!figure.contains(e.relatedTarget)&&e.relatedTarget!==preview)dismiss()
  })
  index.addEventListener('pointerleave',()=>{
    if(!figure.contains(document.activeElement))dismiss()
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(figure.contains(document.activeElement))preview?.focus()
    dismiss()
  })
  addEventListener('pagehide',dismiss)

  function renderIndex(){
    dismiss()
    const keys=inputs.filter(el=>el.checked).map(el=>el.value)
    const count=keys.length
    index.classList.toggle('open',expanded.size>0&&!count)
    for(const button of sections){
      button.setAttribute('aria-expanded',String(expanded.has(button)))
      document.getElementById(button.getAttribute('aria-controls')).hidden=!count&&!expanded.has(button)
    }
    index.classList.toggle('filtering',filtering)
    index.classList.toggle('filtered',count>0)
    filter.setAttribute('aria-expanded',String(filtering))
    filter.querySelector('span').textContent=count?'('+count+')':''
    clear.hidden=!count
    options.hidden=!filtering
    results.hidden=!count
    for(const chip of chips)chip.hidden=!keys.includes(chip.value)

    // Require every selected tag in the directory only. The archive stays intact.
    const available=new Set()
    let total=0
    for(const group of groups){
      let visible=0
      for(const link of group.querySelectorAll('.index-project')){
        const tags=tagsByLink.get(link)
        link.hidden=!keys.every(key=>tags.includes(key))
        if(!link.hidden){
          visible++
          for(const tag of tags)available.add(tag)
        }
      }
      group.hidden=!visible
      group.querySelector('sup').textContent=visible
      total+=visible
    }
    // Only enable tags that occur in the current intersection.
    for(const input of inputs){
      const label=input.parentElement
      input.disabled=!input.checked&&!available.has(input.value)
      if(label.hasAttribute('data-role'))label.hidden=!input.checked
    }
    for(const tag of archiveTags)tag.disabled=!available.has(tag.value)
    index.querySelector('.index-head h2 sup').textContent=count?String(total).padStart(2,'0')+' / '+links.length:links.length
    resultCount.textContent=total+' '+(total===1?resultCount.dataset.one:resultCount.dataset.many)
    empty.hidden=total>0
    if(!count&&expanded.size&&!navigator.connection?.saveData&&
       matchMedia('(any-hover:hover)').matches&&figure.offsetWidth){
      for(const link of links)if(!link.parentElement.hidden)prepareCover(link)
    }
  }
  function changeView(align){
    renderIndex()
    history.replaceState({...history.state,directory:indexState()},'')
    if(align)index.scrollIntoView({behavior:'instant',block:'start'})
  }
  for(const button of sections)button.addEventListener('click',()=>{
    if(expanded.has(button))expanded.delete(button)
    else expanded.add(button)
    changeView(false)
  })
  filter.addEventListener('click',()=>{
    filtering=!filtering
    changeView(true)
  })
  function filterByTag(event){
    const tag=event.target.closest('button')
    if(!tag)return
    const input=inputs.find(el=>el.value===tag.value)
    if(!input||input.disabled)return
    input.checked=true
    filtering=true
    changeView(true)
    filter.focus({preventScroll:true})
  }
  previewTags.addEventListener('click',filterByTag)
  for(const tags of archive.querySelectorAll('.archive-tags'))tags.addEventListener('click',filterByTag)
  options.addEventListener('change',event=>{
    changeView(false)
    if(event.target.parentElement.hidden)filter.focus({preventScroll:true})
  })
  for(const chip of chips)chip.addEventListener('click',()=>{
    inputs.find(el=>el.value===chip.value).checked=false
    changeView(false)
    ;(chips.find(el=>!el.hidden)||filter).focus()
  })
  clear.addEventListener('click',()=>{
    for(const el of inputs)el.checked=false
    changeView(false)
    filter.focus({preventScroll:true})
  })
  renderIndex()
  let queued=false, active=0
  function update(){
    queued=false
    const bar=nav.offsetHeight
    const threshold=bar+Math.min(100,innerHeight*.18)
    const current=interest.getBoundingClientRect().top<=threshold ||
      scrollY+innerHeight>=document.documentElement.scrollHeight-2 ? 2 : 0
    if(active!==current) {
      tabs[active].removeAttribute('aria-current')
      tabs[current].setAttribute('aria-current','location')
      active=current
    }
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
      const next=items[index+1]
      const boundary=next&&next.getBoundingClientRect().top<innerHeight*.5?next:el
      const y=boundary.getBoundingClientRect().top
      const hash=new URLSearchParams({at:boundary.id,ratio:boundary===el?offset/Math.max(1,range):0})
      if(atPageEnd())hash.set('end','1')
      else if(Math.abs(y)<innerHeight*.5)hash.set('offset',y.toFixed(2))
      if(indexState()!=='compact')hash.set('directory',indexState())
      location.assign(a.href+'#'+hash)
    })
  }
  // Keep a logical tab stop without painting a selection over the returned artwork.
  function restoring(link){
    link.dataset.restored=''
    link.addEventListener('blur',()=>delete link.dataset.restored,{once:true})
  }
  addEventListener('pageshow',event=>{
    const link=document.activeElement
    if((event.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward')
       && link?.matches('[data-project]'))restoring(link)
  })
  addEventListener('keydown',()=>{
    const link=document.querySelector('[data-restored]')
    // Keep Tamar's returned link quiet until blur, even on a modifier or scroll key.
    if(link && !link.closest('#lamta'))delete link.dataset.restored
  })
  // Restore the same project and vertical offset, including after a language switch.
  for (const a of document.querySelectorAll('[data-project]')) {
    a.addEventListener('click',()=>{
      const origin=a.closest('article')||a
      const view=indexState()
      const area=(origin===a?'index':'row')+(view==='compact'?'':':'+view)
      history.replaceState({...history.state,directory:view},'')
      a.hash=new URLSearchParams({from:a.dataset.project,area,
        y:(origin.getBoundingClientRect().top/innerHeight).toFixed(6)})
    })
  }
  if(initialNavigation&&state.has('from')){
    const source=originKind==='index'||originKind==='tile'?links:[...archive.querySelectorAll('.case-link')]
    const target=source.find(el=>el.dataset.project===state.get('from')&&!el.hidden)
      ||(originKind==='tile'&&state.get('from')==='lamta'?index.querySelector('[href="#lamta"]'):null)
    if(target){
      const row=target.closest('article')||target
      const place=()=>{
        const top=scrollY+row.getBoundingClientRect().top-(+state.get('y')||0)*innerHeight
        scrollTo({top,behavior:'instant'})
        if(target!==document.activeElement){
          restoring(target)
          target.focus({preventScroll:true})
        }
        update()
      }
      place()
      document.fonts.ready.then(place)
    }
  }
  if(initialNavigation&&state.has('at')&&!state.has('end')){
    const index=items.findIndex(el=>el.id===state.get('at'))
    if(index>=0){
      function restore(){
        const el=items[index]
        const range=(items[index+1]?.offsetTop||document.body.scrollHeight)-el.offsetTop
        const top=state.has('offset')?scrollY+el.getBoundingClientRect().top-Number(state.get('offset')):
          el.offsetTop-nav.offsetHeight+range*(Number(state.get('ratio'))||0)
        scrollTo({top,behavior:'instant'})
        update()
      }
      restore()
      document.fonts.ready.then(restore)
    }
  }
  update()
})()
