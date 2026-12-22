(() => {
  // The incoming cover is rendered by its own document, even on file://.
  // Only the outgoing document draws the switch during the dissolve.
  if(window!==window.top&&window.name==='tamar-preview'){
    document.documentElement.classList.add('tamar-preview')
    return
  }
  const context=new URLSearchParams(location.hash.slice(1))
  const home=new URLSearchParams()
  for(const key of ['from','area','y'])if(context.has(key))home.set(key,context.get(key))
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const goTo=node=>node.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})
  for(const a of document.querySelectorAll('[data-tamar]')){
    const suffix=location.search+(home.size?'#'+home.toString():'')
    if(suffix)a.setAttribute('href',a.getAttribute('href')+suffix)
    if(a.hasAttribute('aria-current'))a.onclick=e=>{
      e.preventDefault()
      if(!a.closest('.moving'))goTo(document.querySelector('#top'))
    }
  }
  // V5 contours in a 400 x 56 reference box. Corresponding points follow the
  // bottom stream, the rising front at the far corner, and the trailing edge.
  const duration=320
  const poses=[
    [0, [
      -14,-8, 90,-9, 200,-10, 238,-3, 226,8, 217,17,
      221,23, 220,29, 209,33, 198,37, 190,44, 183,51,
      177,57, 168,63, 135,65, 66,65, -13,63, -30,30]],
    [30, [
      -14,-8, 88,-9, 181,-10, 226,-4, 215,10, 210,19,
      214,27, 227,32, 246,34, 261,37, 270,43, 273,51,
      266,61, 232,66, 162,67, 66,65, -13,63, -30,30]],
    [60, [
      -14,-8, 78,-10, 147,-8, 193,-4, 191,7, 199,21,
      216,31, 245,38, 283,39, 319,34, 344,32, 363,39,
      368,59, 300,66, 184,64, 66,65, -13,63, -30,30]],
    [88, [
      -14,-8, 58,-9, 108,-6, 161,5, 180,19, 196,31,
      219,40, 244,43, 283,39, 332,24, 377,11, 408,16,
      422,64, 364,70, 195,62, 68,65, -13,63, -30,30]],
    [112, [
      -14,-5, 49,-7, 100,1, 137,13, 153,23, 173,35,
      198,43, 225,45, 265,36, 315,10, 373,-10, 419,-9,
      425,64, 372,68, 208,61, 71,65, -8,63, -23,30]],
    [143, [
      -1,4, 40,0, 80,7, 114,20, 138,33, 155,41,
      179,46, 205,45, 241,31, 289,4, 351,-17, 420,-14,
      425,64, 370,67, 217,60, 90,66, -5,63, -16,29]],
    [177, [
      20,19, 47,16, 80,23, 111,35, 130,43, 152,47,
      172,47, 197,41, 224,25, 265,-3, 340,-16, 421,-14,
      425,64, 366,67, 210,60, 102,66, 19,58, 4,37]],
    [210, [
      66,40, 83,36, 107,40, 127,46, 143,49, 162,49,
      177,46, 196,37, 218,19, 250,-6, 340,-16, 421,-14,
      425,64, 366,67, 210,61, 130,64, 76,57, 61,48]],
    [248, [
      135,55, 142,53, 149,53, 155,53, 161,52, 169,50,
      182,44, 195,33, 213,16, 242,-7, 340,-16, 421,-14,
      425,64, 366,67, 225,64, 183,63, 146,61, 134,58]],
    [284, [
      166,62, 168,60, 171,59, 174,57, 178,54, 182,50,
      188,43, 199,30, 214,15, 240,-6, 340,-16, 421,-14,
      425,64, 366,67, 234,65, 198,65, 179,65, 168,65]],
    [340, [
      184,65, 184,61, 182,58, 181,56, 181,53, 185,48,
      192,41, 203,29, 218,14, 241,-6, 340,-16, 421,-14,
      425,64, 366,67, 248,66, 210,66, 195,66, 188,66]]
  ]
  const clamp=t=>Math.max(0,Math.min(1,t))
  const ease=t=>clamp(t)**2*(3-2*clamp(t))
  // Integrate a cosine velocity ramp. Pose time is distinct from wall time.
  function flowTime(ms){
    const peak=124,tail=278,initial=.1,end=.8
    const length=poses[poses.length-1][0]
    const speed=(2*length-initial*peak-end*(duration-peak))/tail
    const ramp=(t,h)=>.5*(t-h/Math.PI*Math.sin(t*Math.PI/h))
    if(ms<=peak)return initial*ms+(speed-initial)*ramp(ms,peak)
    const remaining=duration-ms
    if(ms<=tail)return length-end*(remaining-(duration-tail)/2)-(speed-end)*ramp(tail-ms,tail-peak)
    return length-end*ramp(remaining,duration-tail)
  }

  // Monotone tangents prevent the neck from snapping back between poses.
  const tangents=poses.map(([t,coords],i)=>coords.map((v,j)=>{
    if(!i||i===poses.length-1)return 0
    const [before,a]=poses[i-1], [after,b]=poses[i+1]
    const left=(v-a[j])/(t-before),right=(b[j]-v)/(after-t)
    return left*right>0?2*left*right/(left+right):0
  }))

  // Convert the closed centripetal Catmull-Rom contour to CSS cubic segments.
  function outline(points){
    const distance=(a,b)=>Math.sqrt(Math.max(.01,Math.hypot(a[0]-b[0],a[1]-b[1])))
    const control=(p,q,r,h)=>{
      const l=distance(p,q),m=distance(q,r)
      return q.map((v,i)=>v+h/3*((v-p[i])/l-(r[i]-p[i])/(l+m)+(r[i]-v)/m))
    }
    const pair=point=>point.map(n=>n.toFixed(2)).join(' ')
    const count=points.length
    let path='M'+pair(points[0])
    for(let i=0;i<count;i++){
      const a=points[(i+count-1)%count],b=points[i],c=points[(i+1)%count],d=points[(i+2)%count]
      const h=distance(b,c)
      path+=' C'+pair(control(a,b,c,h))+' '+pair(control(d,c,b,h))+' '+pair(c)
    }
    return path+' Z'
  }

  function flowPath(ms,reverse,width,height,edge,hoverEdge){
    const t=flowTime(ms)
    const k=poses.findIndex(([time])=>time>=t && time>0)
    const [t0,a]=poses[k-1], [t1,b]=poses[k], h=t1-t0, u=clamp((t-t0)/h)
    const coords=a.map((v,j)=>v+(b[j]-v)*ease(u)+
      u*(1-u)*h*((1-u)*tangents[k-1][j]-u*tangents[k][j]))
    const press=Math.sin(Math.PI*clamp(ms/75))**2
    const points=[]
    for(let j=0;j<coords.length;j+=2){
      let x=coords[j],y=coords[j+1]
      // Start with the left face widening toward the bottom, then mirror the entire flow.
      x+=((y-28)*1.95-14)*(1-ease(t/88))*ease((x-90)/80)
      const dip=press*Math.exp(-(((x-213)/33)**2)-(((y-27)/20)**2))
      x+=dip*2.3
      let px=(reverse?400-x:x)*width/400
      const py=(y+dip*4.3)*height/56
      // Meet the actual hover and rest curves, including the shallower mobile seam.
      if(ms<52&&j>=6&&j<=24)px+=(hoverEdge(py/height)-px)*(1-ease(ms/52))
      if(ms>245&&j>=8&&j<=18)px+=(edge(py/height)-px)*ease((ms-245)/75)
      points.push([px,py])
    }
    return outline(points)
  }

  setupSwitch(document.querySelector('.switch'))

  function setupSwitch(tabs){
    const other=tabs.querySelector('a:not([aria-current])')
    const previous=window.navigation?.activation?.from?.url||document.referrer
    if(previous&&new URL(previous).pathname===new URL(other.href).pathname){
      document.documentElement.classList.add('tamar-arrival')
    }
    const right=other===tabs.firstElementChild
    const side=right?1:-1
    const style=tabs.style
    let start=null,navigationTimer,hoverEdge=edge
    let preview,fadeStart,discardTimer
    let width,height,run,maxPull,frame,last=0
    let x=0,y=0,tx=0,ty=0,strength=0,hover=false
    const bell=t=>Math.exp(-t*t)

    // Keep the diagonal straight until it rounds into the bottom edge.
    function edge(t){
      return width/2+side*run*(.65-t)
    }
    function cut(at=edge){
      // Start the fillet far enough up the seam to keep a soft radius on small screens.
      const depth=height*.14
      let d='M'+at(0)+' 0'
      const end=1-depth/height
      if(at===edge){
        d+=' L'+at(end)+' '+(height-depth)
      }else{
        for(let i=1;i<=24;i++){
          const t=i/24*end
          d+=' L'+at(t).toFixed(2)+' '+(t*height).toFixed(2)
        }
      }
      // Match the incoming tangent even when the pointer bends the seam.
      const slope=side*(at(end-end/24)-at(end))/(height*end/24)
      const length=Math.hypot(1,slope)
      const radius=depth/(1+slope/length)
      const foot=at(end)+side*radius/length
      return d+' A'+radius+' '+radius+' 0 0 '+(right?0:1)+' '+foot+' '+height+' H'+(right?width:0)+' V0 Z'
    }
    function draw(now){
      frame=0
      if(start!==null){
        const ms=reduce.matches?duration:Math.min(duration,Math.max(0,now-start))
        const blend=ease((ms-40)/235)
        style.setProperty('--agent',100*(right?blend:1-blend)+'%')
        const flow=flowPath(ms,right,width,height,t=>width-edge(t),hoverEdge)
        style.setProperty('--cut','path("'+flow+'")')
        style.setProperty('--outside',`path(evenodd,"M0 0 H${width} V${height} H0 Z ${flow}")`)
        style.setProperty('--light',.18*strength*(1-ease((ms-15)/155)))
        style.setProperty('--angle',seamAngle(-side))
        style.setProperty('--shade',.11*ease((ms-235)/85))
        // V5: start as the stream leaves the seam, settle just before the cut.
        if(fadeStart!=null)preview.style.opacity=ease((ms-fadeStart)/(296-fadeStart))
        tabs.classList.toggle('filled',ms>=134)
        if(ms<duration)schedule()
        return
      }
      const dt=last?now-last:16
      last=now
      const follow=reduce.matches?1:1-Math.exp(-dt/42)
      x+=(tx-x)*follow
      y+=(ty-y)*follow
      const goal=hover?1:0
      strength+=(goal-strength)*(reduce.matches?1:1-Math.exp(-dt/(hover?48:65)))
      if(Math.abs(strength-goal)<.01)strength=goal
      const distance=x-edge(y/height)
      const near=reduce.matches||Math.abs(distance)>90?0:strength*bell(distance/41)
      const pull=(right?-1:1)*maxPull*near
      hoverEdge=Math.abs(pull)<.01?edge:t=>edge(t)+pull*bell((t*height-y)/12)
      style.setProperty('--spot',x+'px '+y+'px')
      style.setProperty('--light',strength*.18)
      style.setProperty('--soft',near*3+'px')

      style.setProperty('--angle',seamAngle(side))
      style.setProperty('--shade',.11*(1-near))
      style.setProperty('--cut','path("'+cut(hoverEdge)+'")')
      if(strength!==goal||(hover&&Math.hypot(tx-x,ty-y)>.1))schedule()
      else last=0
    }
    function schedule(){
      if(!frame)frame=requestAnimationFrame(draw)
    }
    function seamAngle(direction){
      return direction*(90+Math.atan(run/height)*180/Math.PI)+'deg'
    }
    function resize(){
      const rect=tabs.getBoundingClientRect()
      width=rect.width
      height=rect.height
      if(!width||!height)return
      run=Math.min(height*1.08,Math.max(13,(width-155)*.33))
      // Leave room for the text in narrow layouts, even with a mouse attached.
      maxPull=Math.min(14,Math.max(3,(width-176)*.14))
      // Use the resting seam for hit testing so the moving edge cannot retrigger itself.
      style.setProperty('--hit','path("'+cut()+'")')
      schedule()
    }
    function leave(){
      hover=false
      schedule()
    }
    function track(e){
      if(e.pointerType!=='mouse'||e.target!==other)return leave()
      const rect=tabs.getBoundingClientRect()
      tx=e.clientX-rect.left
      ty=e.clientY-rect.top
      if(!strength){x=tx;y=ty}
      hover=true
      schedule()
    }
    // Warm the destination on intent. Keep the real link and browser history
    // intact, and never blend an empty frame over the current page.
    function prepare(){
      clearTimeout(discardTimer)
      if(preview||reduce.matches)return
      preview=document.createElement('iframe')
      preview.name='tamar-preview'
      preview.inert=true
      preview.tabIndex=-1
      preview.setAttribute('aria-hidden','true')
      preview.onload=()=>{
        const elapsed=start===null?0:performance.now()-start
        if(elapsed<250)fadeStart=Math.max(46,elapsed)
      }
      preview.src=other.href
      tabs.before(preview)
    }
    function discard(){
      clearTimeout(discardTimer)
      preview?.remove()
      preview=fadeStart=null
    }
    function release(){
      if(start!==null||other.matches(':hover,:focus-visible'))return
      clearTimeout(discardTimer)
      discardTimer=setTimeout(discard,2000)
    }
    other.addEventListener('pointerenter',prepare)
    other.addEventListener('focus',prepare)
    other.addEventListener('pointerleave',release)
    other.addEventListener('blur',release)
    for(const a of tabs.querySelectorAll('a'))a.dataset.label=a.textContent
    other.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduce.matches)return
      e.preventDefault()
      if(start!==null)return
      prepare()
      start=performance.now()
      tabs.classList.add('moving')
      style.setProperty('--soft','0px')
      schedule()
      // Navigation must still complete when animation frames are throttled.
      navigationTimer=setTimeout(()=>location.assign(other.href),duration)
    })
    window.addEventListener('pagehide',()=>{
      clearTimeout(navigationTimer)
      discard()
      start=null
      hover=false
      strength=last=0
      tabs.classList.remove('moving','filled')
      style.removeProperty('--agent')
      style.removeProperty('--outside')
      cancelAnimationFrame(frame)
      draw(performance.now())
    })
    resize()
    new ResizeObserver(resize).observe(tabs)
    tabs.addEventListener('pointerover',track)
    tabs.addEventListener('pointermove',track)
    tabs.addEventListener('pointerleave',leave)
    tabs.addEventListener('pointercancel',leave)
    window.addEventListener('blur',leave)
    reduce.addEventListener('change',schedule)
  }
  document.querySelector('[data-top]').onclick=()=>goTo(document.querySelector('#top'))
  for(const a of document.querySelectorAll('[data-jump]')){
    a.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey)return
      e.preventDefault()
      goTo(document.querySelector(a.hash))
    }
  }
})()
