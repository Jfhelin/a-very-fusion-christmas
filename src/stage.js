import * as T from 'three'
import {scene} from './world.js'
import {lens,reflections} from './finish.js'
import {frameCamera} from './look.js'
import {globe,dispatch} from './opening.js'
import {clockwork,routeRide,drawSelector} from './routing.js'
import {match} from './stadium.js'
import {finale} from './finale.js'
import {sipTail} from './sound.js'

const canvas=document.querySelector('#stage')
const renderer=new T.WebGLRenderer({canvas})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const camera=new T.PerspectiveCamera(43,1,.06,150)
reflections(scene)
const render=lens(renderer,camera)
const shot={eye:new T.Vector3(),at:new T.Vector3(),tags:[]}
const labels=document.querySelector('#labels')
// Project only the lettering, keeping type crisp through the miniature's depth of field.
function placeTags(){
  const {tags}=shot
  while(labels.children.length>tags.length)labels.lastChild.remove()
  tags.forEach(([text,point,style='',opacity=1,pin],i)=>{
    let el=labels.children[i]
    if(!el){
      el=document.createElement('div')
      el.append(document.createElement('span'),document.createElement('i'))
      labels.append(el)
    }
    const p=point.clone().project(camera)
    const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
    const left=pin?pin[0]*innerWidth:x,top=pin?pin[1]*innerHeight:y
    el.hidden=p.z>1||p.z< -1||opacity<=0
    el.className=style
    el.style.transform=`translate(${left}px,${top}px)`
    el.style.opacity=opacity
    if(el.firstChild.textContent!==text)el.firstChild.textContent=text
    const line=el.lastChild
    line.hidden=!pin
    if(pin){
      line.style.width=`${Math.hypot(x-left,y-top)}px`
      line.style.transform=`rotate(${Math.atan2(y-top,x-left)}rad)`
    }
  })
}
let width,height,framing
function resize(frame){
  if(width===innerWidth&&height===innerHeight&&framing===frame)return
  width=innerWidth
  height=innerHeight
  framing=frame
  // In motion mode, turn the viewport into a different crop of the
  // same shot. Keep the original camera path and focal length in pixels.
  shot.height=frame?.height??height
  shot.aspect=(frame?.width??width)/shot.height
  shot.portrait=shot.aspect<.9
  camera.aspect=width/height
  camera.fov=shot.portrait?64:43
  camera.zoom=shot.height/height
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2400000/(width*height))))
  renderer.setSize(width,height,false)
}
const stages=[null,dispatch,dispatch,clockwork,routeRide,match,match,finale,finale]
export function draw(entry,elapsed,state,hint){
  resize(state.windowFrame)
  const t=Math.min(entry.duration+(entry.breath??0),elapsed)
  shot.elapsed=elapsed
  shot.focus=0
  shot.tags.length=0
  const u=Math.min(1,t/entry.duration)
  let details
  const station=entry.id==='under'&&t<entry.marks.under+.85||entry.id==='switches'&&t<1.86||entry.id==='cocoa'
  const iris=entry.id==='under'?Math.abs(t-entry.marks.under-.85)/.39:
    entry.id==='tunnel'?(entry.duration-t)/.53:entry.id==='stadium'?t/.39:1
  const fade=T.MathUtils.smoothstep(iris,0,1)
  canvas.style.opacity=entry.id==='under'?fade:.4+.6*fade
  const sip=entry.id==='lights'&&t>=entry.duration-sipTail
  const junction=entry.id==='credits'||entry.id==='sequence'
  const drawSet=station||sip?dispatch:junction?routeRide:stages[entry.chapter]
  const world=entry.id==='globe'?globe(shot,t):drawSet(shot,entry,sip?t-entry.duration+sipTail:t,u,state,(...args)=>details=args)
  hint(...(details??['']))
  world.environment=scene.environment
  world.environmentIntensity=.38
  const focus=frameCamera(camera,shot,state)
  renderer.shadowMap.needsUpdate=world===scene&&!scene.userData.lit
  if(world===scene)scene.userData.lit=true
  render(world,focus)
  if(entry.id==='lights'&&!sip)drawSelector(renderer,document.getElementById('actions').getBoundingClientRect(),state.lightLevel)
  placeTags()
}
