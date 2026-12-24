(() => {
  const rows=[...document.querySelectorAll('.directory .entry')]
  const nav=document.querySelector('nav')
  let active=null
  const record=()=>{
    const id=new URLSearchParams(location.hash.slice(1)).get('record')
    return rows.find(row=>row.id===id)
  }
  for(const link of nav.querySelectorAll('.lang a')){
    link.addEventListener('click',event=>{
      if(link.hasAttribute('aria-current'))return event.preventDefault()
      if(atPageEnd()){
        link.hash='end=1'
        return
      }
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
      const at=saved&&visible(saved)?saved:null
      const first=rows.filter(row=>visible(row)&&row.getBoundingClientRect().top>=top-1)
        .sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0]
      const anchor=scrollY>4&&(at||first||rows.find(visible))
      link.hash=anchor?'record='+anchor.id+'&offset='+anchor.getBoundingClientRect().top.toFixed(2):''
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
      const params=new URLSearchParams(location.hash.slice(1))
      const offset=params.has('offset')?Number(params.get('offset')):nav.offsetHeight+12
      scrollBy({top:row.getBoundingClientRect().top-offset,behavior:'instant'})
    }
    place()
    document.fonts.ready.then(place)
    row.focus({preventScroll:true,focusVisible:false})
  }
  addEventListener('hashchange',restore)
  addEventListener('pageshow',e=>{if(e.persisted)restore()})
  restore()
})()
