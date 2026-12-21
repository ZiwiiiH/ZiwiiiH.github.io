(() => {
  const rows=[...document.querySelectorAll('.directory .entry')]
  const nav=document.querySelector('nav')
  let active=null
  const record=()=>rows.find(row=>location.hash==='#record='+row.id)
  for(const link of nav.querySelectorAll('.lang a')){
    link.addEventListener('click',event=>{
      if(link.hasAttribute('aria-current'))return event.preventDefault()
      const top=nav.offsetHeight
      const visible=row=>{
        const rect=row.getBoundingClientRect()
        return rect.bottom>top&&rect.top<innerHeight
      }
      const section=location.hash?document.getElementById(location.hash.slice(1)):null
      if(section?.matches('.directory section')&&visible(section.querySelector('.column-head'))){
        link.hash=section.id
        return
      }
      const saved=record()
      const at=[saved,active].find(row=>row&&visible(row))
      const anchor=at||(scrollY>4&&rows.find(row=>row.getBoundingClientRect().top>=top-1&&visible(row)))
      link.hash=anchor?'record='+anchor.id:''
    })
  }
  // A preview never changes the row's hit area, URL or scroll position.
  function preview(row){
    if(active===row)return
    active?.classList.remove('is-open')
    active=row
    row?.classList.add('is-open')
  }
  for(const row of rows){
    row.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&active!==row)preview(row)})
    row.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='touch')preview(row)
    })
    row.addEventListener('pointerleave',e=>{
      if(e.pointerType!=='touch'&&row===active)preview(null)
    })
    row.addEventListener('focus',()=>{if(row.matches(':focus-visible'))preview(row)})
    row.addEventListener('blur',()=>{if(row===active&&!row.matches(':hover'))preview(null)})
    row.addEventListener('keydown',e=>{
      if(e.key==='Escape')preview(null)
    })
    row.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
      // Preserve a return address for browser Back as well as the detail-page link.
      try{history.replaceState(history.state,'','#record='+row.id)}catch{}
    })
  }
  function restore(){
    const row=record()
    if(!row){preview(null);return}
    preview(row)
    const place=()=>{
      if(active!==row)return
      scrollBy({top:row.getBoundingClientRect().top-nav.offsetHeight-12,behavior:'instant'})
    }
    place()
    document.fonts.ready.then(place)
    row.focus({preventScroll:true,focusVisible:false})
  }
  addEventListener('hashchange',restore)
  addEventListener('pageshow',e=>{if(e.persisted)restore()})
  restore()
})()
