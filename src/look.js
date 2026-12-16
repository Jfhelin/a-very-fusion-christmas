import {Euler,Quaternion,Vector3} from 'three'

// This offset is independent of the viewer's orbit and zoom.
export function cameraLook(canvas,blocked){
  const toggle=document.getElementById('tilt')
  const hint=document.getElementById('tilt-hint')
  const status=document.getElementById('camera-status')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fine=matchMedia('(any-pointer: fine) and (any-hover: hover)')
  const supported=()=>window.isSecureContext&&window.DeviceOrientationEvent
  const rotation=new Quaternion(),angles=new Euler(),normal=new Vector3()
  const rad=Math.PI/180
  let x=0,y=0,lastMove=-Infinity,lastFrame=0
  let enabled=false,started=false,neutral,timeout,notice
  let needsPermission=!!window.DeviceOrientationEvent?.requestPermission
  function tell(message){
    status.textContent=message
    clearTimeout(notice)
    notice=setTimeout(()=>{status.textContent=''},3200)
  }
  function reset(){
    x=y=0
    neutral=null
  }
  function select(on){
    enabled=on
    toggle.setAttribute('aria-pressed',String(on))
    if(!on)hint.textContent='Tilt off · Drag to look around'
    else hint.textContent=needsPermission?'Play may ask for motion access. Tap Tilt to opt out.':'Tilt to look around. Tap Tilt to turn it off.'
    reset()
  }
  function stop(message){
    select(false)
    clearTimeout(timeout)
    removeEventListener('deviceorientation',sample)
    tell(message)
  }
  function sample({alpha,beta,gamma}){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma)||(alpha!=null&&!Number.isFinite(alpha)))return
    clearTimeout(timeout)
    if(blocked()||document.hidden)return
    const angle=screen.orientation?.angle??window.orientation??0
    // Compare screen normals in the initial phone frame. Subtracting Euler
    // angles directly couples the axes and can jump as the phone passes upright.
    rotation.setFromEuler(angles.set(beta*rad,gamma*rad,(alpha??0)*rad,'ZXY'))
    if(!neutral||neutral.angle!==angle||neutral.heading!==(alpha!=null)){
      x=y=0
      const inverse=new Quaternion().setFromAxisAngle(normal.set(0,0,1),angle*rad).multiply(rotation.invert())
      neutral={angle,heading:alpha!=null,inverse}
      return
    }
    normal.set(0,0,1).applyQuaternion(rotation).applyQuaternion(neutral.inverse)
    const limit=d=>.16*Math.sign(d)*Math.tanh(5*Math.max(0,Math.abs(d)-.016))
    x=limit(normal.x)
    y=limit(-normal.y)
  }
  async function listen(){
    if(needsPermission){
      if(!started)return
      toggle.disabled=true
      try{
        if(await DeviceOrientationEvent.requestPermission()!=='granted')
          return stop('Tilt not allowed · Drag to orbit')
        needsPermission=false
      }catch(error){
        console.warn('Orientation permission unavailable:',error)
        return stop('Tilt unavailable · Drag to orbit')
      }finally{toggle.disabled=false}
      if(!enabled||reduced.matches)return
    }
    addEventListener('deviceorientation',sample)
    timeout=setTimeout(()=>stop('No tilt signal · Drag to orbit'),3500)
  }
  function start(){
    started=true
    if(enabled&&needsPermission)return listen()
  }
  toggle.hidden=hint.hidden=!navigator.maxTouchPoints||!supported()
  if(!toggle.hidden){
    select(!reduced.matches&&matchMedia('(pointer: coarse)').matches)
    if(enabled)listen()
  }
  toggle.onclick=()=>{
    if(enabled)return stop('Tilt off · Drag to orbit')
    if(reduced.matches)return tell('Reduced motion is on · Drag to orbit')
    if(!supported())return tell('Tilt unavailable here · Drag to orbit')
    select(true)
    tell('Hold your phone comfortably to set the view')
    listen()
  }
  reduced.onchange=()=>{if(reduced.matches&&enabled)stop('Reduced motion is on · Drag to orbit')}
  document.addEventListener('visibilitychange',reset)
  canvas.addEventListener('pointermove',e=>{
    if(enabled||e.pointerType!=='mouse'||e.buttons||!fine.matches||reduced.matches||blocked())return
    x=(e.x/innerWidth-.5)*.084
    y=(e.y/innerHeight-.5)*.046
    lastMove=lastFrame
  })
  canvas.addEventListener('pointerleave',()=>{if(!enabled)reset()})
  return {reset,tell,start,update(state,now){
    const damping=1-Math.exp(-Math.max(0,now-lastFrame)/155)
    lastFrame=now
    if(blocked()||reduced.matches||(!enabled&&now-lastMove>630))reset()
    state.lookX+=(x-state.lookX)*damping
    state.lookY+=(y-state.lookY)*damping
  }}
}
