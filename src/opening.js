import * as T from 'three'
import {scene,station,santa,arms,wagon,engine,paths,pose,signals,workshopLights,lever,queue,parcels,steam,wheels,snow,group,box,post,ring,parcel,simulatorParcel,ball,light,bulb,bake,rand,pi,red,pine,teal,ice,trim,gold,wood,cream,halo} from './world.js'
import {ease,set,fir,sign,elf,snowfall,woodPanel} from './miniatures.js'
import {production} from './book.js'
import {signTurn} from './sound.js'

export const desk=set()
woodPanel(desk,25,14,-6)
for(let i=-8;i<=8;i++)box(desk,i%2?0x814025:0x6a2c1a,i*1.33,-.207,0,1.322,.4,14)
for(let i=-2;i<=2;i++){
  box(desk,0x354a83,i*1.85,4.5,-5.73,1.72,8,.061,0,0,'lit')
  for(let j=0;j<29;j++)bulb(desk,i*1.85+rand()*1.6-.8,rand()*6,-5.5,.015+rand()*.038,rand()>.5?0xffbd67:ice)
}
for(let i=0;i<3;i++)box(desk,wood,0,1.2+i*2.51,-5.32,10,.21,.31)
for(let i=-2.5;i<=2.5;i++)box(desk,wood,i*1.85,4.45,-5.36,.137,8.2,.19)
// Outside the window: behind the mullions and in front of the blue backing.
const outside=new T.BufferGeometry()
const field=new T.BufferAttribute(new Float32Array(228*3),3)
const heights=Array.from({length:field.count},(_,i)=>7.18*((Math.sin((i+1)*73.47)*4238.719%1+1)%1))
outside.setAttribute('position',field)
const flakes=new T.Points(outside,new T.PointsMaterial({map:halo,size:.234,transparent:true,depthWrite:false,color:0xe7f6ff}))
flakes.frustumCulled=false
desk.add(flakes)
for(const s of [-1,1]){
  fir(desk,4.75*s,0,-2.2,6.75)
  for(let i=0;i<3;i++){
    const x=s*(2.77+i*.56),y=1.1+i*.47
    post(desk,i===1?red:cream,x,y*.5,-1.46,.202,y)
    ball(desk,0xffc060,x,y+.13,-1.46,.071,.183,.079,'lit')
    bulb(desk,x,y+.144,-1.393,.119)
  }
  light(desk,s*3.31,1.77,-1.33,10,6)
  parcel(desk,s*4.05,0,.34,1.3,s<0?teal:red)
}
const pedestal=group(desk)
for(const [y,r,h,c] of [[.09,2.04,.17,wood],[.209,1.955,.097,gold],[.48,1.87,.51,wood],[.764,1.946,.091,gold],[.85,1.9,.112,trim]])
  post(pedestal,c,0,y,0,r,h)
const plaques=['The Fusion Express','GitHub Copilot Fusion'].map((text,i)=>sign(pedestal,text,0,.478,1.891,i?1.713:2.1,.381,'#35170f','#d6a45c'))
const glassCentre=group(pedestal,0,2.65,0)
ball(pedestal,ice,0,1.06,0,1.64,.218,1.64)
const village=station.clone()
village.scale.setScalar(.391)
village.position.set(-.253,1.23,-.356)
village.rotation.y=.1
village.traverse(o=>{if(o.isLight)o.intensity*=.14})
pedestal.add(village)
fir(pedestal,-1.033,1.17,.562,1.99)
fir(pedestal,1.08,1.16,.013,1.63)
const tiny=engine.clone()
tiny.position.set(.126,1.26,1.042)
tiny.rotation.set(0,-1.09,0)
tiny.scale.setScalar(.326)
tiny.traverse(o=>{if(o.isLight)o.intensity*=.04})
pedestal.add(tiny)
const flurry=snowfall(glassCentre,1460,2.13)
const glass=new T.Mesh(new T.SphereGeometry(2.262,80,64),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 n,v; void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;
    gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 n,v;void main(){
    vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
    float f=pow(1.-max(0.,dot(N,V)),3.);
    float w=pow(max(0.,dot(R,normalize(vec3(-.87,.61,-.17)))),70.);
    float strip=exp(-85.*abs(R.x-.91))*smoothstep(-.6,.45,R.y);
    gl_FragColor=vec4(vec3(.36,.58,.92)*(.052+f*.94)+vec3(1.,.81,.61)*(w+.52*strip),.89);}`
}))
glassCentre.add(glass)
const cameo=santa.clone()
desk.add(cameo)
cameo.scale.setScalar(1.63)
cameo.position.set(2.24,.06,1.1)
const neck=cameo.getObjectByName('neck'),eyes=cameo.getObjectByName('eyes')
const card=group(cameo,0,.754,.98)
box(card,wood,0,0,0,2.73,1.056,.099)
const amount=group(card)
sign(amount,'This Christmas production so far…',0,.329,.061,2.58,.251,'#fff1ca',null)
sign(amount,production.usd,0,.02,.061,1.54,.643,'#ffbf38',null)
sign(amount,production.credits,0,-.317,.061,2.21,.291,'#ffedc2',null)
const punchline=group(card)
punchline.rotation.x=pi
sign(punchline,'Should have',0,.194,.061,2.43,.54,'#ffe5ac',null)
sign(punchline,'used Fusion.',0,-.19,.061,2.43,.54,'#ffe5ac',null)
for(const s of [-1,1]){
  for(const face of [card,punchline]){
    box(face,gold,0,s*.482,.052,2.64,.017,.018)
    box(face,gold,s*1.313,0,.052,.017,.97,.018)
    ball(face,gold,s*1.224,-.346,.058,.033)
  }
  const sleeve=cameo.children[santa.children.indexOf(arms[s>0?1:0])]
  sleeve.position.set(.65*s,.961,.37)
  post(cameo,gold,s*1.34,.754,.98,.042,.111,0,pi/2)
}
bake(desk)

// The window trial can see beyond the original tabletop when zoomed out.
export function extendDesk(){
  woodPanel(desk,90,44,-6.3)
  for(const side of [-1,1])box(desk,wood,side*42,22,17,.08,44,48)
  for(let i=-32;i<=32;i++){
    const outer=Math.abs(i)>8
    box(desk,i%2?0x814025:0x6a2c1a,i*1.33,-.047,outer?17:24,1.322,.08,outer?48:34)
  }
  bake(desk)
}

export function globe(shot,t,done=false,flip=0){
  const {eye,at,portrait}=shot
  const beat=t-flip
  const move=done?1-ease(beat,-3.09,.16):ease(t,.61,5.66)
  plaques[0].visible=!done
  plaques[1].visible=done
  const offset=done?(portrait?1.15:2):0
  pedestal.position.x=-offset
  cameo.visible=done
  cameo.position.x=portrait?1.22:2.14
  const turn=ease(beat,signTurn.start,signTurn.amount)
  const joke=ease(beat,signTurn.second,signTurn.joke)
  const tip=ease(beat,1.14,1.87)-ease(beat,2.66,3.27)
  const glance=ease(beat,1.3,1.89)-ease(beat,2.41,2.93)
  amount.visible=turn>0
  punchline.visible=joke>0
  neck.rotation.x=-.07+.49*glance
  neck.rotation.z=.078*glance-.04*joke
  eyes.position.y=-.045*(ease(beat,1.18,1.46)-ease(beat,2.33,2.55))
  flurry.rotation.set(.018*t,move*3.4+t*.23,.57*move)
  flurry.material.opacity=.16+.79*ease(t,0,.82)
  flakes.visible=done
  if(done){
    for(let i=0;i<field.count;i++){
      const x=9*((i*.618034)%1)-4.5+.082*Math.sin(1.34*t+i)
      const y=8.41-(heights[i]+t*(.74+.117*(i%7)))%7.18
      field.setXYZ(i,x,y,-5.63)
    }
    field.needsUpdate=true
  }
  const far=done?(portrait?15.38:11):portrait?10.7:9.47
  eye.set(1.13*(1-move)-offset*move,3.37-1.28*move,far-(far-1.83)*move)
  at.set(-offset*move,2.31-.45*move,0)
  if(!done&&!portrait){
    // Leave room above the play button, then ease into the original camera move.
    const room=1-ease(t,0,2)
    eye.z+=T.MathUtils.clamp(1900/shot.height-.6,.7,5.8)*room
    at.y-=.52*room
  }
  shot.focus=Math.max(.58,eye.z-.74)
  if(done){
    const drift=ease(t,0,flip-2.95)
    const width=portrait?Math.max(10.95,2.86+3.93/shot.aspect):Math.max(9.42,2.86+10.48/shot.aspect)
    const framed=portrait?1.22:1.16
    eye.set(1.83,2.51,width).lerp(new T.Vector3(-offset-.51+.58*drift,2.38-.19*drift,2.057),move)
    at.set(framed,1.74,1.31).lerp(new T.Vector3(-offset-.28,1.91,.41),move)
    // Keep the hinge edge-on even as the camera clears the glass in portrait.
    const hinge=card.position.clone().multiplyScalar(cameo.scale.x).add(cameo.position)
    const edge=-pi/2-Math.atan2(eye.y-hinge.y,Math.max(.7,eye.z-hinge.z))
    card.rotation.x=T.MathUtils.lerp(edge,-.12,turn)-.24*tip-pi*joke
    shot.focus=eye.distanceTo(at)-1.18*(1-move)-.14*move
  }
  return desk
}

const courier=elf(scene,1.52,0,4.6)
const delivery=simulatorParcel(courier,0,.334,.642,.644)
delivery.box.rotation.y=pi/2
const helpers=[elf(scene,-1.27,0,3.87,red),elf(scene,1.28,0,3.87,teal)]
const inspection=group(scene)
ring(inspection,gold,0,0,0,.378)
post(inspection,wood,.47,-.47,0,.083,.67,0,pi/4)
post(inspection,gold,.317,-.317,0,.091,.134,0,pi/4)
const lens=new T.Mesh(new T.CircleGeometry(.362,48),new T.MeshBasicMaterial({color:0x9cdfff,transparent:true,opacity:.095}))
inspection.add(lens)
for(const figure of [...helpers,courier]){
  const shade=new T.Mesh(new T.PlaneGeometry(1.58,1.22),new T.MeshBasicMaterial({color:0x080b20,map:halo,transparent:true,opacity:.81,depthWrite:false}))
  shade.rotation.x=-pi/2
  shade.position.y=.085
  figure.add(shade)
}
const taskNames=['Rename variable','Fix failing test','Review pull request','Refactor payment service','Investigate production issue','Build football simulator']
const mug=group(santa)
mug.visible=false
post(mug,teal,0,0,0,.243,.382)
post(mug,wood,0,.194,0,.227,.012)
ring(mug,gold,0,.192,0,.239,pi/2)
ring(mug,teal,-.238,.015,0,.131)
for(let j=0;j<3;j++)box(mug,ice,0,.014,.245,.017,.206,.012,j*pi/3)
const wisps=Array.from({length:9},()=>{
  const w=steam[0].clone()
  w.material=w.material.clone()
  mug.add(w)
  return w
})
const extra=group(scene)
let newShop
for(let i=0;i<12;i++){
  const x=(i%6-2.5)*4.3,z=-17.8-4.7*Math.floor(i/6)
  const shop=group(extra,x,4.03,z)
  if(i===3)newShop=shop
  box(shop,[pine,red,teal,trim][i%4],0,1.38,0,3.34,2.79,2.74)
  for(const s of [-1,1]){
    box(shop,ice,s*.916,3.26,0,2.39,.26,3.12,-s*.57)
    box(shop,0xffa039,s*.75,1.59,1.41,.854,.99,.074,0,0,'lit')
    for(let k=0;k<7;k++)ball(shop,0xffbb46,s*k*.291,3.72-k*.18,1.56,.055,.055,.055,'lit')
  }
  sign(shop,i===3?'NEW':String(i+1).padStart(2,'0'),0,2.61,1.59,1.41,.57)
}
const highlight=light(newShop,0,3.4,2.22,24,6,0xffb54b)
bake(scene)
const V=T.Vector3
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const santaNeck=santa.getObjectByName('neck')
function relax(shot,t,end,home){
  const step=home?1:ease(t,.28,2.2)
  const surprise=home?0:ease(t,end+.82,end+1.23)
  const raise=home?ease(t,.19,1.36)-ease(t,2.44,3.48):.74*ease(t,end-.78,end+.81)-.58*surprise
  const sip=home?ease(t,1.27,1.98)-ease(t,2.34,2.95):0
  santa.position.x-=.44*step
  santa.position.y+=.052*Math.abs(Math.sin(step*2*pi))
  santa.rotation.y=.28*step
  santa.rotation.x=-.064*raise
  santaNeck.rotation.set(-.18*sip-.13*surprise,-.81*surprise,.08*surprise)
  mug.position.set(-.39+raise*.32,.827+raise*.405+.09*sip,.817-.035*raise)
  mug.rotation.x=-.14*raise-.53*sip
  for(const [i,arm] of arms.entries()){
    arm.rotation.x=-.04-.91*raise
    arm.rotation.y=i?-.28-.67*raise:-.19+.78*raise
    arm.position.z=i?.27+.13*raise:.37
  }
  wisps.forEach((w,i)=>{
    const a=(t*.79+i/wisps.length)%1
    w.position.set(Math.sin(6*a+t)*.082,.22+a*.59,0)
    w.scale.setScalar(.14+a*.149)
    w.material.opacity=.57*(1-a)
  })
  const arc=reducedMotion.matches?.81:home?.65+.35*ease(t,0,4.4):ease(t,0,end+2.75)
  const angle=.89-.44*arc
  const distance=(shot.portrait?4.34:3.78)-(home?.53:0)
  const target=new V(-.53-.31*step,1.68,2.13)
  const lens=target.clone().add(new V(Math.sin(angle)*distance,.91-.25*arc,Math.cos(angle)*distance))
  shot.at.copy(station.localToWorld(target))
  shot.eye.copy(station.localToWorld(lens))
  shot.focus=shot.eye.distanceTo(shot.at)-.48
}
export function dispatch(shot,entry,t,u,state,hint){
  const {id,marks}=entry,{portrait,eye,at,tags}=shot
  const beat=id==='parcel'?t-entry.cues[4][1]+.4:100
  const checking=id==='parcel'&&t>=marks.check-.12&&t<marks.one-.24
  const choosing=id==='parcel'&&t>=marks.fastest-.26&&t<marks.check-.12
  inspection.visible=checking
  const introduction=id==='parcel'&&t>=marks.elves-.2
  queue.visible=id==='switches'||(id==='parcel'&&t>=marks.one-.24&&!introduction)
  courier.visible=id==='elf'
  extra.visible=id==='choices'
  helpers.forEach((e,i)=>{
    e.visible=introduction||(id==='elf'&&t>=marks.same-.22)
    if(!e.visible)return
    const arrival=introduction?t-marks.elves:t-marks.same
    const f=ease(arrival,i*.28,i*.28+1.19)
    e.position.set((i?1:-1)*(1.24+(1-f)*3.3),.05+.093*Math.abs(Math.sin(f*pi*3)),4.08)
    e.rotation.y=(i?-.41:.41)+.08*Math.sin(3*t+i)
    e.rotation.z=.067*Math.sin(4*t+i)
  })
  mug.visible=id==='cocoa'||id==='lights'
  santaNeck.rotation.set(0,0,0)
  santa.position.set(-.39,.44,1.91)
  santa.rotation.set(0,0,0)
  for(const arm of arms){arm.rotation.set(0,0,0);arm.position.z=.11}
  const wide=id==='parcel'?ease(t,.21,5.1):1
  eye.set(...(portrait?[4.3,5.5,14.3]:[4.4,4.42,12.5])).lerp(new T.Vector3(...(portrait?[.2,9,18.7]:[.84,7.69,17.6])),wide)
  at.set(...(portrait?[-1.48,1.1,4.6]:[-1.37,1.61,4.6])).lerp(new T.Vector3(...(portrait?[0,.38,2.1]:[0,1.32,1.9])),wide)
  const path=paths[state.route],side=state.route?1:-1
  const delivered=introduction||['under','elf','choices','cocoa','lights'].includes(id)
  const d=10.35+(path.getLength()-11.92)*(delivered?1:id==='dispatch'?ease(t,.47,3.93):0)
  pose(engine,path,d)
  pose(wagon,path,d-2.58)
  for(const w of wheels)w.rotation.x=-d/.242
  const lit=choosing?Number(t>=marks.experienced-.12):id==='dispatch'?state.route:
    id==='task'&&t>=marks.fast-.2?Number(t>=marks.advanced-.18):-1
  signals.forEach((s,i)=>{
    s.visible=i===lit||id==='task'&&t>=entry.cues.at(-1)[1]
    workshopLights[i].intensity=s.visible?61:lit<0?15:4
  })
  lever.rotation.z=id==='dispatch'?-side*.72*ease(t,0,.38):0
  steam.forEach((p,i)=>{
    const age=(shot.elapsed*.61+i/steam.length)%1
    pose(p,path,d-age*(id==='dispatch'?3.5:.38))
    p.translateZ(-.86)
    p.position.y=2.07+age*1.88
    p.position.x+=Math.sin(age*5+i)*age*.31
    p.scale.setScalar(.33+age*.98)
    p.material.opacity=.69*(1-age)
  })
  snow.position.set(Math.sin(shot.elapsed*.57)*.64,-t*.32,0)
  const workshopEye=new V(0,portrait?10.62:5.98,portrait?19.5:4.72)
  const workshopAim=new V(0,2.36,-9.4)
  const inspectEye=new V(1.43,2.62,portrait?10.83:10.27)
  const inspectAim=new V(.11,1.79,6.37)
  if(queue.visible){
    const pull=ease(beat,0,1.48),drift=ease(beat,1,4.27)
    eye.set(portrait?3.1:2.14,2.59,6.76).lerp(portrait?new T.Vector3(1.17,9.1,-11.6):new T.Vector3(3.1,6.82,-4.66),pull)
    eye.x-=drift*.52
    eye.y+=drift*.39
    at.set(0,1.793,6.15).lerp(portrait?new T.Vector3(0,4.01,14.1):new T.Vector3(.29,4.43,12.2),pull)
    shot.focus=T.MathUtils.lerp(portrait?3.25:2.36,portrait?28:19,ease(beat,.23,1.57))
    if(id==='parcel'&&t>marks.presents-.28){
      const detail=ease(t,entry.cues[5][1]-.19,marks.elves-1.03)
      const target=parcels[1]
      if(!reducedMotion.matches){
        eye.lerp(target.clone().add(new V(2.74,1.74,-3.97)),detail)
        at.lerp(target,detail)
        shot.focus=eye.distanceTo(at)
      }
      taskNames.forEach((text,i)=>{
        const right=i%2,row=right?2-Math.floor(i/2):Math.floor(i/2)
        const narrow=innerWidth/innerHeight<.9
        const x=narrow?.423:Math.max(.31,226/innerWidth)
        const show=ease(t-marks.presents,i*.32-.28,i*.32+.21)
        const featured=i===5
        tags.push([text,parcels[[2,27,7,14,17,1][i]],`paper ${right?'right':'left'}${featured?' ribbon':''}`,featured?show:show*(1-detail),
          [right?1-x:x,(narrow?.692:.68)-row*(narrow?.208:.213)+.025*(1-show)]])
      })
    }
  }else if(choosing){
    eye.copy(workshopEye)
    at.copy(workshopAim)
    shot.focus=eye.distanceTo(at)
    tags.push([lit?'Most experienced':'Fastest elf',new V(lit?6:-6,5.93,-9.4),lit?'blue':'gold',1,
      portrait?[lit?.715:.247,.315]:null])
  }else if(checking){
    const enter=ease(t,marks.check-.12,marks.check+.68)
    const leave=ease(t,marks.one-1.01,marks.one-.24)
    const k=ease(t,marks.check+.51,marks.check+1.89)
    const visible=enter*(1-leave)
    inspection.position.set(-.18+.78*k+.62*(1-visible),1.91-.22*k,7.09)
    inspection.rotation.set(-.22,.31,.09-.21*k)
    inspection.scale.setScalar(visible)
    eye.lerpVectors(workshopEye,inspectEye,enter).lerp(new V(portrait?3.1:2.14,2.59,6.76),leave)
    at.lerpVectors(workshopAim,inspectAim,enter).lerp(new V(0,1.793,6.15),leave)
    shot.focus=T.MathUtils.lerp(eye.distanceTo(at)-.73*enter,portrait?3.25:2.36,leave)
    if(portrait){
      if(visible>.5)hint('A second check?','','The parcel')
    }else if(visible>.86)tags.push(['A second check?',new V(1.74,1.94,6.31),'',ease(visible,.86,1)])
  }else if(id==='parcel'&&!introduction){
    const enter=ease(t,.47,marks.fastest-.26)
    eye.lerp(workshopEye,enter)
    at.lerp(workshopAim,enter)
    shot.focus=eye.distanceTo(at)
  }else if(introduction){
    eye.set(.03,2.38,portrait?12.7:10.66)
    at.set(0,1.23,4.29)
    hint('Every elf is a different AI model.','','The North Pole team')
  }else if(id==='task'){
    const lift=ease(t,marks.fast-2.1,marks.fast+.25)
    eye.lerp(new V(2.14,2.59,6.76),1-lift)
    at.lerp(new V(0,1.793,6.15),1-lift)
    if(t<marks.fast-.5)hint('userName → userEmail','Across the repository + update the docs.','Parcel 01 · Rename variable')
    else for(const [i,label] of ['Fast model','Advanced model'].entries()){
      tags.push([label,new V(i?6:-6,5.45,-9.4),i?'blue':'gold',lift,portrait?[i?.736:.25,.179]:null])
    }
    shot.focus=eye.distanceTo(at)+lift*7
  }else if(id==='dispatch'){
    const end=ease(d,19,24.45),bend=Math.sin(pi*ease(d,12,24)),pos=engine.position
    const angle=T.MathUtils.lerp(1,-side,ease(d,13,19))
    eye.lerp(new T.Vector3(pos.x+angle*(portrait?3.8:6.2)*(1-bend),(portrait?5.2:4.6)+bend*3.6,pos.z+(portrait?8.7:7)-bend*2.4+end*3.9),ease(t,0,2.25))
    at.lerp(new T.Vector3(pos.x,.58+end*2.14,pos.z+.65-end*.72),ease(t,0,2.25))
    if(end>.85)hint('Rename delivered','Documentation updated.',state.route?'Advanced model':'Fast model')
  }else if(id==='elf'){
    const compare=ease(t,marks.same-1.2,marks.same+1.2)
    delivery.lid.rotation.x=-1.84*(ease(t,1.75,2.56)-ease(t,marks.same-1.5,marks.same-.84))
    delivery.leather.position.y=.448-.274*delivery.lid.rotation.x
    courier.position.x=1.55+2.6*(1-ease(t,0,2.36))-1.55*compare
    courier.position.z=4.6+2.99*compare
    courier.position.y=.14*Math.abs(Math.sin(t*7))*(1-ease(t,1.94,2.5))+.035*Math.sin(t*3)
    courier.rotation.y=-.41+.39*compare+.12*Math.sin(t*1.26)
    eye.set(1.06+.3*Math.sin(t*.61),2.35,portrait?10.61:9.17).lerp(new V(-.28,3.59,portrait?15.22:12.96),compare)
    at.set(1.21,1.27,4.61).lerp(new V(0,1.26,6.56),compare)
    if(t>1.21&&t<marks.same)hint('Football simulator','22 players · Realistic movement · Heatmaps · Instant replay · Accurate offside detection','Parcel 02')
    else if(t>=marks.same)hint(t<marks.alone?'The same model?':t<marks.second?'One model for everything?':'Another model to review it?','','Parcel 02 · Football simulator')
  }else if(id==='choices'){
    eye.set(.38,7.9,15.7).lerp(new T.Vector3(1.43,19.61,portrait?24:12),ease(t,0,4.7))
    at.set(0,1,0).lerp(new T.Vector3(0,3,-12),ease(t,0,4.7))
    const ding=t-entry.cues[1][1]-.13
    newShop.visible=ding>-.24
    newShop.scale.setScalar(.2+.8*ease(ding,-.24,.25))
    highlight.intensity=100+64*Math.cos(5*ding)
    if(ding>0)tags.push(['New model',new V(2.15,8.39,-17.8),'gold'])
    else hint('Still choosing by hand?','Every task. Thousands of developers.','A growing village')
  }else if(mug.visible)relax(shot,t,entry.cues[0][1],id==='lights')
  else if(id==='under'){
    const dive=ease(t,marks.under-.71,marks.under+.89)
    lever.rotation.z=.5-.96*ease(t,marks.under-.69,marks.under-.26)
    eye.copy(station.localToWorld(new V(1.98-.97*dive,2.56-.99*dive,5.42-2.51*dive)))
    at.copy(station.localToWorld(new V(.73,1.87-dive*.37,2.53)))
    shot.focus=eye.distanceTo(at)
  }else shot.focus=eye.distanceTo(at)*(1+wide*.15)
  return scene
}
