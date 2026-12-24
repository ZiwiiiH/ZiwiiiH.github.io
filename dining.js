;(() => {
  const stamps=document.querySelector('.receipt .choices')
  const sixth=stamps.querySelector('button:last-child')
  const reward=document.querySelector('.meal-reward')
  const ribbons=reward.querySelector('.ribbons')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  sixth.setAttribute('aria-haspopup','dialog')

  function celebrate(){
    if(reward.open)return
    reward.showModal()
    if(reduced.matches)return
    const colors=['#ffbf00','#fff8e8','#fa8296','#5ee0c5','#69baff']
    // Launch from both edges. Sample a parabola so each strip slows at its apex.
    for(let i=0;i<(innerWidth<700?64:112);i++){
      const strip=document.createElement('i')
      const side=i%2?1:-1
      const reach=12+Math.random()*82, rise=52+Math.random()*82
      const spin=360+Math.random()*720
      strip.style.background=colors[i%colors.length]
      strip.style.height=(8+Math.random()*26)+'px'
      ribbons.append(strip)
      const frames=Array.from({length:25},(_,k)=>{
        const t=k/24
        const x=50+side*(51-reach*t*(2-t))
        const y=86+26*t-4*rise*t*(1-t)
        return {
          transform:`translate(${x}vw,${y}vh) rotate(${side*spin*t}deg) rotateX(${spin*1.6*t}deg)`,
          opacity:Math.min(1,(1-t)*6)
        }
      })
      strip.animate(frames,{duration:1550+Math.random()*950,delay:Math.random()*180,fill:'both'}).onfinish=()=>strip.remove()
    }
  }
  // studies.js updates the pressed state and keyboard focus on each button first.
  sixth.addEventListener('click',celebrate)
  stamps.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','End'].includes(e.key)&&document.activeElement===sixth)celebrate()
  })
  reward.addEventListener('click',e=>{if(e.target===reward)reward.close()})
  reward.addEventListener('close',()=>ribbons.replaceChildren())
})()
