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
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle))
const screenAngle=()=>screen.orientation?.angle??window.orientation??0

// The browser can report its new orientation before or after it swaps
// the viewport. Change basis on the frame that actually swaps dimensions.
function screenBasis(frame,roll){
  const wide=innerWidth>innerHeight
  const reported=screenAngle()*rad
  const swapped=wide!==frame.wide
  const quarterTurn=Math.abs(Math.sin(reported-frame.angle))>.5
  if(quarterTurn===swapped)return reported
  if(!swapped)return frame.angle
  // Resize arrived first. Gravity distinguishes the two possible sides.
  return frame.angle+(Math.sin(roll-frame.angle)<0?-1:1)*Math.PI/2
}

function sliderVisibility(panel){
  const phone=matchMedia('(pointer: coarse)').matches
  let timer,ready=false,holding,keyboard=false
  function reveal(){
    if(!phone||!ready)return
    clearTimeout(timer)
    panel.classList.remove('away')
    if(holding==null&&!(keyboard&&panel.contains(document.activeElement))&&!document.hidden)
      timer=setTimeout(()=>panel.classList.add('away'),3000)
  }
  panel.onpointerdown=e=>{
    holding=e.pointerId
    panel.classList.add('sliding')
    reveal()
  }
  function release(e){
    if(e.pointerId!==holding)return
    holding=null
    panel.classList.remove('sliding')
    reveal()
  }
  addEventListener('pointerup',release)
  addEventListener('pointercancel',release)
  if(phone){
    // A touch can leave focus on a range long after the finger lifts.
    // Only keyboard navigation should keep the panel open indefinitely.
    document.addEventListener('pointerdown',()=>{keyboard=false},true)
    document.addEventListener('keydown',e=>{
      keyboard=true
      if(panel.contains(e.target))reveal()
    },true)
    panel.onfocusin=reveal
    panel.onfocusout=()=>{if(!panel.classList.contains('away'))reveal()}
    document.addEventListener('visibilitychange',reveal)
  }
  return {
    reveal,
    ready(){ready=true;reveal()},
    stop(){ready=false;clearTimeout(timer);panel.hidden=true}
  }
}

export function cameraControls(canvas,state,{windowMode,running,blocked,moved}){
  const pointers=new Map()
  let dragging=false,tap=false
  const span=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  canvas.onpointerdown=e=>{
    if(!windowMode&&!running())return
    if(!windowMode)reset()
    tap=windowMode&&!running()&&!pointers.size&&e.button===0
    if(!pointers.size)dragging=false
    pointers.set(e.pointerId,e)
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointerup=e=>{
    const down=pointers.get(e.pointerId)
    if(tap&&!dragging&&down&&e.timeStamp-down.timeStamp<500&&Math.hypot(e.x-down.x,e.y-down.y)<6)
      sliders.reveal()
    tap=false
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
  const sliders=windowMode?sliderVisibility(panel):null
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
      state.roll=wrap(roll-(state.windowFrame?.angle??0))
      syncDials(0,0,-state.roll/rad)
    }
  }
  function select(on){
    enabled=on
    toggle.setAttribute('aria-pressed',String(on))
    if(windowMode){
      state.windowFrame=null
      hint.textContent=matchMedia('(pointer: coarse)').matches?
        `${on?'Tilt to explore':toggle.hidden?'Drag to orbit':'Tap Motion to tilt'} · Tap the globe for sliders · Pinch to zoom`:
        'Drag to orbit · Pinch or scroll to zoom · Try the sliders'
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
    // Compare screen normals in the initial phone frame. Subtracting Euler
    // angles directly couples the axes and can jump as the phone passes upright.
    rotation.setFromEuler(angles.set(beta*rad,gamma*rad,(alpha??0)*rad,'ZXY'))
    if(windowMode){
      // Keep gravity and the tilt reference in the handset's native axes.
      // A browser quarter-turn changes neither of them.
      const frame=state.windowFrame??={width:innerWidth,height:innerHeight,wide:innerWidth>innerHeight,angle:screenAngle()*rad}
      const up=normal.copy(axis).applyQuaternion(screenTurn.copy(rotation).invert())
      const changed=!neutral||neutral.heading!==(alpha!=null)
      if(Math.hypot(up.x,up.y)>.3)roll=Math.atan2(up.x,up.y)
      else if(changed)roll=frame.angle
      if(changed){
        // Level the reference axes too, so an initially crooked grip does
        // not couple horizontal and vertical parallax.
        const inverse=new Quaternion().setFromAxisAngle(axis,roll).multiply(screenTurn)
        neutral={heading:alpha!=null,inverse}
      }
      normal.copy(axis).applyQuaternion(rotation).applyQuaternion(neutral.inverse)
      x=lean(normal.x)
      y=lean(-normal.y)
      return
    }
    const angle=screenAngle()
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
    sliders?.stop()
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
  document.addEventListener('visibilitychange',()=>{if(!windowMode)reset()})
  canvas.addEventListener('pointermove',e=>{
    if(windowMode||enabled||e.pointerType!=='mouse'||e.buttons||!fine.matches||reduced.matches||blocked()||pointers.size)return
    x=(e.x/innerWidth-.5)*.084
    y=(e.y/innerHeight-.5)*.046
    lastMove=lastFrame
  })
  canvas.addEventListener('pointerleave',()=>{if(!enabled&&!windowMode)reset()})
  return {center,tell,start,ready:sliders?.ready,update(now){
    const elapsed=Math.max(0,now-lastFrame)
    const damping=windowMode&&reduced.matches?1:1-Math.exp(-elapsed/(windowMode?65:155))
    lastFrame=now
    if(windowMode){
      const frame=state.windowFrame
      if(frame){
        const angle=screenBasis(frame,roll)
        // Compensate the UI rotation immediately. Damping it would make
        // the room spin 90 degrees before settling back into place.
        state.roll+=wrap(frame.angle-angle)
        frame.angle=angle
        frame.wide=innerWidth>innerHeight
        if(!running()&&neutral)syncDials(normal.x,-normal.y,wrap(angle-roll)/rad)
      }
      if(blocked())return
      const follow=frame?1-Math.exp(-elapsed/30):damping
      state.roll+=wrap(roll-(frame?.angle??0)-state.roll)*follow
    }else if(blocked()||pointers.size||reduced.matches||(!enabled&&now-lastMove>630))reset()
    state.lookX+=(x-state.lookX)*damping
    state.lookY+=(y-state.lookY)*damping
  }}
}
