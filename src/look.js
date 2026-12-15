// This small offset is independent of the viewer's orbit and zoom.
export function cameraLook(canvas,blocked){
  const toggle=document.getElementById('tilt')
  const status=document.getElementById('camera-status')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fine=matchMedia('(any-pointer: fine) and (any-hover: hover)')
  let x=0,y=0,lastMove=-Infinity,lastFrame=0
  let active=false,neutral,timeout,notice
  function tell(message){
    status.textContent=message
    clearTimeout(notice)
    notice=setTimeout(()=>{status.textContent=''},3200)
  }
  function reset(){
    x=y=0
    neutral=null
  }
  function stop(message){
    active=false
    clearTimeout(timeout)
    timeout=null
    removeEventListener('deviceorientation',sample)
    toggle.setAttribute('aria-pressed','false')
    reset()
    tell(message)
  }
  function sample({beta,gamma}){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma)||blocked()||document.hidden)return
    const angle=screen.orientation?.angle??window.orientation??0
    if(!neutral||neutral.angle!==angle){
      reset()
      neutral={beta,gamma,angle}
      if(timeout){
        clearTimeout(timeout)
        timeout=null
        tell('Tilt on · Tap Tilt again to turn off')
      }
      return
    }
    const rad=angle*Math.PI/180
    const dx=gamma-neutral.gamma,dy=(beta-neutral.beta+540)%360-180
    const limit=d=>Math.sign(d)*Math.min(1,Math.max(0,Math.abs(d)-1.2)/14)
    x=.049*limit(dx*Math.cos(rad)+dy*Math.sin(rad))
    y=.032*limit(dy*Math.cos(rad)-dx*Math.sin(rad))
  }
  toggle.hidden=!navigator.maxTouchPoints
  toggle.onclick=async()=>{
    if(active)return stop('Tilt off · Drag to orbit')
    if(reduced.matches)return tell('Reduced motion is on · Drag to orbit')
    if(!window.isSecureContext||!window.DeviceOrientationEvent)return tell('Tilt unavailable here · Drag to orbit')
    toggle.disabled=true
    try{
      if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')
        return tell('Tilt not allowed · Drag to orbit')
    }catch(error){
      console.warn('Orientation permission unavailable:',error)
      return tell('Tilt unavailable · Drag to orbit')
    }finally{toggle.disabled=false}
    if(reduced.matches)return
    active=true
    reset()
    toggle.setAttribute('aria-pressed','true')
    tell('Hold your phone comfortably to set the view')
    addEventListener('deviceorientation',sample)
    timeout=setTimeout(()=>stop('No tilt signal · Drag to orbit'),3500)
  }
  reduced.onchange=()=>{if(reduced.matches&&active)stop('Reduced motion is on · Drag to orbit')}
  document.addEventListener('visibilitychange',reset)
  canvas.addEventListener('pointermove',e=>{
    if(active||e.pointerType!=='mouse'||e.buttons||!fine.matches||reduced.matches||blocked())return
    x=(e.x/innerWidth-.5)*.084
    y=(e.y/innerHeight-.5)*.046
    lastMove=lastFrame
  })
  canvas.addEventListener('pointerleave',()=>{if(!active)reset()})
  return {reset,tell,update(state,now){
    const damping=1-Math.exp(-Math.max(0,now-lastFrame)/155)
    lastFrame=now
    if(blocked()||reduced.matches||(!active&&now-lastMove>630))reset()
    state.lookX+=(x-state.lookX)*damping
    state.lookY+=(y-state.lookY)*damping
  }}
}
