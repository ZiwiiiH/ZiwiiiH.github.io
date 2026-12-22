;(() => {
  const params=new URLSearchParams(location.hash.slice(1))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const saved=(params.get('notes')||'').split(',')
  for(const note of document.querySelectorAll('details[data-note]')){
    if(saved.includes(note.id))note.open=true
  }
  for(const fold of document.querySelectorAll('[data-fold]')){
    fold.onclick=()=>{
      const note=fold.closest('[data-note]')
      const summary=note.querySelector('summary')
      const top=summary.getBoundingClientRect().top
      note.open=false
      summary.focus({preventScroll:true})
      // Keep a short quote in place. Return to a long record's own summary.
      if(top<80)summary.scrollIntoView({behavior:'instant',block:'start'})
    }
  }
  for(const control of document.querySelectorAll('[data-expand]')){
    const notes=[...document.querySelectorAll(control.dataset.expand)]
    const sync=()=>{
      const complete=notes.every(n=>n.open)
      control.textContent=complete?control.dataset.less:control.dataset.more
      control.setAttribute('aria-expanded',complete)
    }
    for(const note of notes)note.addEventListener('toggle',sync)
    control.onclick=()=>{
      const expand=!notes.every(n=>n.open)
      for(const note of notes)note.open=expand
      sync()
    }
    sync()
  }
  for(const group of document.querySelectorAll('.choices')){
    const keys=[...group.querySelectorAll('[data-choice]')]
    function show(choice){
      for(const key of keys){
        const active=key===choice
        const panel=document.getElementById(key.getAttribute('aria-controls'))
        panel.hidden=!active
        key.setAttribute('aria-pressed',active)
      }
    }
    for(const [i,key] of keys.entries()){
      key.onclick=()=>show(key)
      key.onkeydown=e=>{
        const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:keys.length-1}[e.key]
        if(!Number.isInteger(next))return
        e.preventDefault()
        const to=keys[(next+keys.length)%keys.length]
        show(to)
        to.focus({preventScroll:true})
      }
    }
    const savedKey=keys.find(key=>key.dataset.choice===params.get('pick-'+key.dataset.group))
    if(savedKey)show(savedKey)
  }
  for(const jump of document.querySelectorAll('[data-jump]')){
    jump.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return
      e.preventDefault()
      const to=document.querySelector(jump.hash)
      to.focus({preventScroll:true})
      to.scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
    }
  }
  if(!reduced.matches && 'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)if(isIntersecting){
        target.classList.add('arrived')
        observer.unobserve(target)
      }
    },{rootMargin:'0px 0px -5% 0px'})
    document.querySelectorAll('[data-reveal]').forEach(el=>observer.observe(el))
    const survey=document.querySelector('.survey-stage')
    if(survey){
      // Wait until readers can see the data before starting the timed sequence.
      survey.classList.add('waiting')
      const reveal=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting)return
        survey.classList.replace('waiting','arrived')
        reveal.disconnect()
      },{rootMargin:'0px 0px -22% 0px'})
      reveal.observe(survey.querySelector('.graphs'))
    }
  }
})()
