;(() => {
  const section = document.getElementById('mount')
  const stage = section.querySelector('.mount-stage')
  const rig = stage.querySelector('.mount-rig')
  const views = [...rig.querySelectorAll('.mount-layer')]
  const toggle = stage.querySelector('button')
  const note = stage.querySelector('.catch-note')
  const track = JSON.parse(document.getElementById('mount-track').textContent)
  const motion = matchMedia('screen and (prefers-reduced-motion:no-preference)')
  const portrait = matchMedia('(max-aspect-ratio: 4/5)')
  // The five silhouettes have clear gutters in both Blender passes. Reuse
  // the same decoded WebP and composite from the handset towards the camera.
  const edges = [0,37.8,46.45,61,76.5,100]
  function parts(view) {
    const source = view.firstElementChild
    return edges.slice(1).map((right,i) => {
      const piece = i ? source.cloneNode(true) : source
      if (i) {
        piece.querySelector('img').alt = ''
        view.appendChild(piece)
      }
      piece.style.setProperty('--crop','inset(0 ' + (100-right) + '% 0 ' + edges[i] + '%)')
      return piece
    })
  }
  const clamp = x => Math.min(1,Math.max(0,x))
  const layers = new Map()
  let active = views[0], top = 0, travel = 0, last = -1, frame = 0
  function paint() {
    frame = 0
    if (!motion.matches || !travel) return
    const progress = clamp((top - section.getBoundingClientRect().top) / travel)
    if (progress === last) return
    last = progress
    const f = progress * (track.length - 1)
    const i = Math.min(Math.floor(f),track.length - 2)
    const pose = track[i].map((n,k) => n + (track[i+1][k] - n)*(f-i))
    const scale = pose[0]
    rig.style.transform = 'scale(' + scale + ')'
    const tall = portrait.matches
    layers.get(active).forEach((piece,j) => {
      piece.style.transform = 'translate3d(' + (pose[2*j+1]*100) + '%,' + (pose[2*j+2]*100/(tall?2.25:1)) + '%,0)'
    })
    // Anchor the callout to the lower quadrant of the moving magnetic seat.
    const x=(.716 + pose[7] - .5)*scale
    const y=(.571 + pose[8] - .5)*scale/2.25
    note.style.setProperty('--x', (tall? 58 + 140*(x*.6691 + y*.7431) : 57.88 + x*100) + '%')
    note.style.setProperty('--y', (tall? 57 + 112*(y*.6691 - x*.7431) : 63.85 + y*225) + '%')
    note.style.opacity = clamp((.43-progress)/.1)
    stage.style.setProperty('--progress',progress)
    stage.style.setProperty('--hint',clamp(1-progress/.16))
    stage.style.setProperty('--labels',clamp((progress-.88)/.07))
  }
  function schedule() {
    if (!frame && motion.matches) frame = requestAnimationFrame(paint)
  }
  function measure() {
    section.classList.toggle('motion',motion.matches)
    last = -1
    if (!motion.matches) {
      rig.style.removeProperty('transform')
      for (const pieces of layers.values()) for (const piece of pieces) piece.style.removeProperty('transform')
      return
    }
    if (!layers.has(active)) layers.set(active,parts(active))
    const h = stage.getBoundingClientRect().height
    const nav = document.querySelector('.case-nav').getBoundingClientRect().height
    top = Math.max(0, (innerHeight + Math.min(nav,68) - h)/2)
    travel = section.getBoundingClientRect().height - h
    section.style.setProperty('--pin',top+'px')
    paint()
  }
  toggle.hidden = false
  toggle.addEventListener('click',() => {
    active = active === views[0] ? views[1] : views[0]
    toggle.setAttribute('aria-pressed',String(active===views[1]))
    for (const view of views) view.hidden = view !== active
    measure()
  })
  motion.addEventListener('change',measure)
  portrait.addEventListener('change',measure)
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',measure)
  window.addEventListener('pageshow',measure)
  new ResizeObserver(measure).observe(stage)
  measure()
})()
