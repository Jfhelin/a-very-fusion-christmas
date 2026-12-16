import {Euler,MathUtils,Quaternion,Spherical,Vector3} from 'three'

export function frameCamera(camera,{eye,at,focus},state){
  const orbit=new Spherical().setFromVector3(eye.clone().sub(at))
  orbit.theta+=state.angle+state.lookX
  orbit.phi=MathUtils.clamp(orbit.phi-state.tilt-state.lookY,.1,Math.PI*.56)
  orbit.radius*=state.zoom
  camera.position.setFromSpherical(orbit).add(at)
  camera.lookAt(at)
  // Roll the lens, not the canvas: fill the viewport and keep controls upright.
  if(state.roll)camera.rotateZ(state.roll)
  return focus?focus*state.zoom:orbit.radius
}

const rad=Math.PI/180
const axis=new Vector3(0,0,1)
const lean=d=>.135*Math.tanh(4.6*d)

export function cameraControls(canvas,state,{windowMode,running,blocked,moved}){
  const pointers=new Map()
  let dragging=false
  const span=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  canvas.onpointerdown=e=>{
    if(!windowMode&&!running())return
    if(!windowMode)reset()
    if(!pointers.size)dragging=false
    pointers.set(e.pointerId,e)
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old||old.x===e.x&&old.y===e.y)return
    if(!dragging&&Math.hypot(e.x-old.x,e.y-old.y)<4)return
    dragging=true
    const pinch=pointers.size===2?span():0
    pointers.set(e.pointerId,e)
    if(pinch)state.zoom=MathUtils.clamp(state.zoom*pinch/span(),.5,2)
    else{
      state.angle-=(e.x-old.x)*.006
      state.tilt=MathUtils.clamp(state.tilt+(e.y-old.y)*.005,-.38,.88)
      if(windowMode&&!running()){
        // The opening is a tabletop set, not a room behind the back wall.
        state.angle=MathUtils.clamp(state.angle,-.95,.95)
        state.tilt=MathUtils.clamp(state.tilt,-.04,.68)
      }
    }
    moved()
  }
  canvas.onwheel=e=>{
    if((!windowMode&&!running())||!e.deltaY)return
    state.zoom=MathUtils.clamp(state.zoom*Math.exp(e.deltaY*.001),.5,2)
    moved()
  }
  const toggle=document.getElementById('tilt')
  const hint=document.getElementById('tilt-hint')
  const status=document.getElementById('camera-status')
  const panel=document.getElementById('window-controls')
  const [side,rise,twist]=panel.querySelectorAll('input')
  const degrees=panel.querySelector('span')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fine=matchMedia('(any-pointer: fine) and (any-hover: hover)')
  const supported=()=>window.isSecureContext&&window.DeviceOrientationEvent
  const rotation=new Quaternion(),angles=new Euler(),normal=new Vector3(),screenTurn=new Quaternion()
  let x=0,y=0,roll=0,lastMove=-Infinity,lastFrame=0
  let enabled=false,started=false,neutral,timeout,notice
  let needsPermission=!!window.DeviceOrientationEvent?.requestPermission
  function tell(message){
    status.textContent=message
    clearTimeout(notice)
    notice=setTimeout(()=>{status.textContent=''},3200)
  }
  function reset(){
    x=y=roll=0
    neutral=null
  }
  function center(recalibrate=true){
    Object.assign(state,{angle:0,tilt:0,zoom:1})
    if(windowMode&&!recalibrate&&enabled)return
    if(!windowMode||!enabled)reset()
    else{
      neutral=null
      x=y=0
    }
    state.lookX=state.lookY=0
    if(windowMode){
      state.roll=roll
      syncDials(0,0,-roll/rad)
    }
  }
  function select(on){
    enabled=on
    toggle.setAttribute('aria-pressed',String(on))
    if(windowMode){
      hint.textContent=on?'Tilt to explore · Twist your phone to see the scene stay level':
        toggle.hidden?'Drag to orbit · Pinch or scroll to zoom · Try the sliders':'Tap Motion or try the sliders · Drag to orbit · Pinch to zoom'
    }else if(!on)hint.textContent='Tilt off · Drag to look around'
    else hint.textContent=needsPermission?'Play may ask for motion access. Tap Tilt to opt out.':'Tilt to look around. Tap Tilt to turn it off.'
    reset()
  }
  function stop(message,manual=false){
    select(false)
    if(windowMode&&!manual)syncDials(0,0,0)
    clearTimeout(timeout)
    removeEventListener('deviceorientation',sample)
    tell(message)
  }
  function syncDials(horizontal,vertical,clockwise){
    const tilt=d=>Math.round(Math.asin(MathUtils.clamp(d,-1,1))/rad)
    side.value=tilt(horizontal)
    rise.value=tilt(vertical)
    twist.value=Math.round(clockwise)
    const text=`${Math.round(clockwise)}°`
    if(degrees.textContent!==text)degrees.textContent=text
  }
  function sample({alpha,beta,gamma}){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma)||(alpha!=null&&!Number.isFinite(alpha)))return
    clearTimeout(timeout)
    if(document.hidden||(!windowMode&&(blocked()||pointers.size)))return
    const angle=screen.orientation?.angle??window.orientation??0
    // Compare screen normals in the initial phone frame. Subtracting Euler
    // angles directly couples the axes and can jump as the phone passes upright.
    rotation.setFromEuler(angles.set(beta*rad,gamma*rad,(alpha??0)*rad,'ZXY'))
    if(windowMode){
      // Express room up in screen coordinates. Gravity sets roll even on
      // the first sample; near flat its projection is too short to trust.
      rotation.multiply(screenTurn.setFromAxisAngle(axis,-angle*rad))
      const up=normal.copy(axis).applyQuaternion(screenTurn.copy(rotation).invert())
      const changed=!neutral||neutral.angle!==angle||neutral.heading!==(alpha!=null)
      if(Math.hypot(up.x,up.y)>.3)roll=Math.atan2(up.x,up.y)
      else if(changed)roll=0
      if(changed){
        // Level the reference axes too, so an initially crooked grip does
        // not couple horizontal and vertical parallax.
        const inverse=new Quaternion().setFromAxisAngle(axis,roll).multiply(screenTurn)
        neutral={angle,heading:alpha!=null,inverse}
      }
      normal.copy(axis).applyQuaternion(rotation).applyQuaternion(neutral.inverse)
      x=lean(normal.x)
      y=lean(-normal.y)
      if(!running())syncDials(normal.x,-normal.y,-roll/rad)
      return
    }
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
      if(!started&&!windowMode)return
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
    if(!windowMode&&enabled&&needsPermission)return listen()
  }
  toggle.hidden=hint.hidden=!navigator.maxTouchPoints||!supported()
  if(windowMode){
    document.body.classList.add('window-mode')
    document.querySelector('h1').textContent='Window into the globe'
    const button=document.getElementById('recenter')
    panel.hidden=button.hidden=hint.hidden=false
    toggle.textContent='Motion'
    toggle.setAttribute('aria-label','Motion')
    select(false)
    center()
    button.onclick=()=>center()
    panel.oninput=()=>{
      if(enabled)stop('Manual view · Tap Motion to reconnect',true)
      x=lean(Math.sin(side.valueAsNumber*rad))
      y=lean(Math.sin(rise.valueAsNumber*rad))
      roll=-twist.valueAsNumber*rad
      degrees.textContent=`${twist.value}°`
    }
  }else if(!toggle.hidden){
    select(!reduced.matches&&matchMedia('(pointer: coarse)').matches)
    if(enabled)listen()
  }
  toggle.onclick=()=>{
    if(enabled)return stop('Tilt off · Drag to orbit')
    if(reduced.matches)return tell('Reduced motion is on · Drag to orbit')
    if(!supported())return tell('Tilt unavailable here · Drag to orbit')
    if(windowMode)center()
    select(true)
    tell('Hold your phone comfortably to set the view')
    listen()
  }
  reduced.onchange=()=>{if(reduced.matches&&enabled)stop('Reduced motion is on · Drag to orbit')}
  document.addEventListener('visibilitychange',()=>{if(enabled||!windowMode)reset()})
  canvas.addEventListener('pointermove',e=>{
    if(windowMode||enabled||e.pointerType!=='mouse'||e.buttons||!fine.matches||reduced.matches||blocked()||pointers.size)return
    x=(e.x/innerWidth-.5)*.084
    y=(e.y/innerHeight-.5)*.046
    lastMove=lastFrame
  })
  canvas.addEventListener('pointerleave',()=>{if(!enabled&&!windowMode)reset()})
  return {center,tell,start,update(now){
    const damping=windowMode&&reduced.matches?1:1-Math.exp(-Math.max(0,now-lastFrame)/(windowMode?65:155))
    lastFrame=now
    if(windowMode){
      if(blocked())return
      const delta=roll-state.roll
      state.roll+=Math.atan2(Math.sin(delta),Math.cos(delta))*damping
    }else if(blocked()||pointers.size||reduced.matches||(!enabled&&now-lastMove>630))reset()
    state.lookX+=(x-state.lookX)*damping
    state.lookY+=(y-state.lookY)*damping
  }}
}
