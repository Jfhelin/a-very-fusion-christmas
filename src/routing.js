import * as T from 'three'
import {group,box,post,ball,ring,parcel,simulatorParcel,light,bulb,bake,pi,red,pine,teal,ice,trim,gold,wood,cream,iron,halo} from './world.js'
import {ease,mix,set,sign,elf,fir,woodPanel} from './miniatures.js'
import {buildJunction} from './junction.js'

const works=set(0x27171b)
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
woodPanel(works,21,9,-2.55)
box(works,wood,0,-.18,0,23,.36,21)
for(const s of [-1,1]){
  fir(works,s*6.5,0,-1.1,6.7)
  light(works,s*4.05,3.79,1.54,13,8)
  for(let j=0;j<4;j++)parcel(works,s*(5.1+j*.55),.03,1.32+j%2,.51+j*.132,j%2?red:teal)
}
for(let j=0;j<60;j++){
  const x=j*.22-6.5,y=6.1+.241*Math.sin(j*.33)
  ball(works,pine,x,y,-2.11,.264)
  bulb(works,x,y-.062,-1.85,.059)
}
const machine=group(works),meter=group(works),dial=group(works)
const gears=[]
for(let i=0;i<7;i++){
  const g=group(machine,(i-3)*1.17,1.56+(i%2)*.65,0)
  gears.push(g)
  ring(g,gold,0,0,0,.616)
  post(g,gold,0,0,0,.183,.46,pi/2)
  for(let k=0;k<20;k++){
    const a=k*pi/10
    box(g,gold,.689*Math.cos(a),.689*Math.sin(a),0,.16,.092,.159,a,0,'brass')
    if(k%5===0)box(g,trim,0,0,0,1.207,.121,.142,a+.58)
  }
}
const stick=group(machine,-1.27,2.05,.773)
post(stick,gold,0,1.27,0,.156,2.54)
ball(stick,gold,0,2.61,0,.458,.458,.458,'brass')
post(machine,iron,-1.27,2.05,.59,.458,.47,pi/2)
ring(machine,gold,-1.27,2.05,.87,.44)
const V=T.Vector3
const names=['Reasoning','Code generation','Debugging','Tool use']
const tasks=['userName → userEmail + docs','Football simulator']
const profiles=[[.23,.62,.14,.75],[.93,.91,.78,.86]]
const readings=[
  ['classify',-1,'Four signals, read together'],
  ['reasoning',0,'Analyse the problem'],
  ['code',1,'Write or modify code'],
  ['debug',2,'Investigate faults'],
  ['tools',3,'Use search, files or a terminal'],
  ['find',3,'Find every reference'],['edit',1,'Update code and docs consistently'],
  ['rules',0,'Reason about the offside rule'],['generate',1,'Write the simulation'],
  ['faults',2,'Investigate unexpected behaviour'],['test',3,'Run tests in the terminal']
]
const cylinders=names.map((name,i)=>{
  const casing=group(meter),fill=group(casing,0,-1.52,.31),lamp=group(casing)
  post(casing,iron,0,0,0,.652,3.35)
  for(const y of [-1.73,-1.56,1.56,1.73])post(casing,gold,0,y,0,.786,.124)
  for(const s of [-1,1]){
    post(casing,gold,s*.749,0,0,.056,3.44)
    for(let j=-5;j<=5;j++)box(casing,cream,s*.664,j*.257,.57,j%2?.074:.14,.019,.037)
  }
  for(let j=0;j<16;j++)post(fill,[0xffad19,0x28acff,0x22ed98,0xed465f][i],0,j*.184+.08,0,.58,.16,0,0,'lit')
  post(fill,cream,0,2.94,0,.594,.038)
  box(lamp,0xffcc63,0,-1.91,.28,1.58,.073,.116,0,0,'lit')
  ball(lamp,0xffc651,0,1.85,0,.122,.113,.112,'lit')
  return {casing,fill,lamp,name}
})
export const efforts=['Standard','High','Max']
const stopAngle=2*pi/3
post(dial,wood,0,0,0,3.5,.66,pi/2)
post(dial,cream,0,0,.34,3.2,.138,pi/2)
ring(dial,gold,0,0,.41,3.34)
function arc(radius,width,z,color,sweep=stopAngle){
  const rim=new T.Mesh(new T.TorusGeometry(radius,width,8,96,2*sweep),new T.MeshStandardMaterial({color}))
  rim.rotation.z=pi/2-sweep
  rim.position.z=z
  dial.add(rim)
}
arc(2.85,.024,.42,wood,pi)
arc(1.39,.12,.41,trim)
arc(1.39,.078,.47,iron)
arc(1.83,.018,.42,wood)
const dialLabels=group(dial)
for(let i=-20;i<=20;i++){
  const a=i*stopAngle/20
  const major=i%5===0
  const length=i%20===0?.34:major?.24:.13
  const r=1.83+length/2
  box(dial,major?iron:wood,Math.sin(a)*r,Math.cos(a)*r,.44,major?.067:.035,length,.04,-a)
}
for(const [i,label] of efforts.entries()){
  const a=(i-1)*stopAngle
  const x=Math.sin(a),y=Math.cos(a)
  post(dial,iron,x*1.39,y*1.39,.51,.19,.066,pi/2)
  post(dial,gold,x*1.39,y*1.39,.56,.12,.058,pi/2)
  sign(dialLabels,label,(i-1)*1.38,i===1?2.47:-1.53,.46,1.54,.64,'#37140b',null)
}
sign(dial,'FUSION',0,-2.17,.49,1.97,.56)
for(const s of [-1,1]){
  for(const y of [-.3,1.34]){
    const x=s*(y<0?2.65:2.24)
    post(dial,gold,x,y,.46,.083,.08,pi/2)
    box(dial,iron,x,y,.505,.112,.023,.016,s*.51)
  }
}
const needle=group(dial,0,0,.66)
post(needle,gold,0,.67,0,.135,1.34)
for(const y of [.39,1.02])post(needle,gold,0,y,0,.186,.095)
ball(needle,0xd51b24,0,1.39,.057,.26,.388,.26,'enamel')
post(needle,gold,0,1.69,.057,.177,.068)
ball(needle,0xffc264,0,1.73,.057,.125,.062,.125,'brass')
post(dial,iron,0,0,.66,.339,.32,pi/2)
ring(dial,gold,0,0,.826,.296)
ball(dial,gold,0,0,.836,.226,.226,.105,'brass')
box(dial,iron,0,0,.94,.24,.038,.017,.53)
const decision=group(works)
const specimen=simulatorParcel(decision,0,0,0,1.42)
const hub=group(decision)
for(const r of [.87,1.01])ring(hub,gold,0,0,0,r)
post(hub,teal,0,0,-.08,.89,.21,pi/2)
for(let i=0;i<16;i++){
  const a=i*pi/8
  ball(hub,0xffcc76,Math.cos(a)*.914,Math.sin(a)*.914,.129,.051,.051,.051,'lit')
}
const wires=Array.from({length:4},()=>{
  const lead=group(decision),spark=group(decision)
  post(lead,gold,0,0,0,.061,1)
  ball(spark,0xffe8a3,0,0,0,.101,.101,.101,'lit')
  return {lead,spark}
})
bake(works)

// Use the desk instrument again, screen-aligned so the three stops remain
// touchable even if the viewer is orbiting the village or rolling the phone.
const consoleScene=set()
consoleScene.background=consoleScene.fog=null
const readingLight=new T.DirectionalLight(0xfff1dc,2.7)
readingLight.position.set(-2,3,6)
consoleScene.add(readingLight)
const selector=dial.clone()
consoleScene.add(selector)
selector.children[dial.children.indexOf(dialLabels)].visible=false
const hand=selector.children[dial.children.indexOf(needle)]
const face=new T.OrthographicCamera(-3.6,3.6,3.6,-3.6,.1,16)
face.position.z=8
export function drawSelector(renderer,rect,position){
  hand.rotation.z=(1-position)*stopAngle
  renderer.autoClear=false
  renderer.clearDepth()
  renderer.setViewport(rect.left,innerHeight-rect.bottom,rect.width,rect.height)
  renderer.render(consoleScene,face)
  renderer.setViewport(0,0,innerWidth,innerHeight)
  renderer.autoClear=true
}

// Only the simulator on High is the observed run. Keep identities blind.
const examples=[
  [['Single','A · light'],['Single','C · medium']],
  [['Single','A · medium'],['Cascade','Draft → Judge\n→ Repair']],
  [['Cascade','A · light draft\nB · high judge\nC · deep if needed'],['Critique','C · deep draft\nA · deep review\nC · deep revision']]
]
export const illustratedTask=(entry,t,state)=>state.task??Number(t>=entry.marks.steps-.47)
// Interpolate the numbered stops, not the shortest arc between their angles.
export function effortPosition(elapsed,state){
  if(reducedMotion.matches)return state.effort
  const {from,at,duration}=state.effortMove??{from:state.effort===0?1:0,at:.2,duration:1.54}
  return mix(from,state.effort,ease(elapsed,at,at+duration))
}
function junction(shot,t,entry,state,hint){
  const {portrait,eye,at,tags}=shot
  const task=illustratedTask(entry,t,state)
  const observed=task===1&&state.effort===1
  const [workflow,models]=examples[state.effort][task]
  const compact=portrait&&shot.height<690
  const centre=new V(0,3.15,0)
  const top=compact?5.04:5.76,bottom=compact?1.62:.96
  const ports=portrait?
    [new V(-1.94,top,0),new V(1.94,top,0),new V(-1.95,bottom,0),new V(1.95,bottom,0)]:
    [new V(-5.09,4.67,0),new V(-5.09,1.82,0),new V(5.09,4.63,0),new V(5.09,1.91,0)]
  eye.set(0,compact?2.14:3.04,portrait?Math.max(13.7,6.3/shot.aspect):Math.max(16.3,24/shot.aspect))
  at.set(0,eye.y,0)
  hub.position.copy(centre)
  specimen.box.visible=task===1
  specimen.box.position.set(0,centre.y+.39,.12)
  specimen.box.rotation.y=.36
  const motion=reducedMotion.matches?t:shot.elapsed
  hub.rotation.z=motion*.32
  wires.forEach(({lead,spark},i)=>{
    const a=i<2?ports[i]:centre,b=i<2?centre:ports[i]
    lead.position.lerpVectors(a,b,.5)
    lead.scale.y=a.distanceTo(b)
    lead.rotation.z=Math.atan2(a.x-b.x,b.y-a.y)
    spark.position.lerpVectors(a,b,(motion*.85+i%2*.12)%1)
    spark.position.z=.12
  })
  meter.position.copy(ports[0])
  meter.scale.setScalar(.32)
  dial.position.copy(ports[1])
  dial.position.y-=.27
  dial.scale.setScalar(.294)
  const above=new V(0,1.02,.2)
  tags.push([task?'Football simulator':'Rename + docs',ports[0].clone().add(above),task?'small ribbon':'small'])
  tags.push([`Effort: ${efforts[state.effort]}`,ports[1].clone().add(new V(0,1.16,.2)),'small'])
  tags.push(['Fusion',centre,'gold'])
  tags.push([`${observed?'In this run':'Workflow'}\n${workflow}`,ports[2],'choice'])
  tags.push([`${observed?'Model roles':'Model & reasoning'}\n${models}`,ports[3],'choice'])
  hint(observed?'Football simulator + High → Cascade':'Task analysis + effort guide both choices',
    observed?'In this run · Other runs can take a different route.':'Illustrative routes · A, B and C are example models.')
}
// Move the lens around a travelling aim point. The framing follows the reading,
// not the selected example, so clicking a different input never steers the camera.
function trackDesk({eye,at,portrait,height},entry,t,linked){
  const m=entry.marks
  let angle,scale
  if(linked){
    const cross=ease(t,m.route-.12,m.steps+.15)
    const settle=ease(t,m.patterns,entry.duration-.18)
    const direction=(2*cross-1)*(1-settle)
    at.x=direction*(portrait?.16:1.08)
    if(portrait)at.y-=direction*(height<690?.22:.72)
    angle=direction*(portrait?.17:.235)
    scale=1-(portrait?.095:.115)*(1-settle)
  }else{
    const cross=ease(t,m.reasoning-1.2,m.tools+2.3)
    const pull=ease(t,m.find,m.rules+.5)
    const direction=mix(-1,1,cross)*(1-pull)
    at.x=direction*(portrait?.4:1.35)
    if(portrait)at.y-=direction*.48
    angle=direction*(portrait?.21:.29)
    scale=1+.085*(1-ease(t,0,m.debug))+.085*pull
  }
  const radius=eye.z*scale
  eye.set(at.x+radius*Math.sin(angle),at.y,radius*Math.cos(angle))
}
export function clockwork(shot,entry,t,u,state,hint){
  const {eye,at,portrait,tags}=shot
  machine.visible=entry.id==='under'
  decision.visible=entry.id==='effort'&&t>=entry.marks.route-.12
  meter.visible=entry.id==='gauges'||decision.visible
  dial.visible=entry.id==='effort'
  dial.position.set(0,0,0)
  dial.scale.setScalar(1)
  meter.position.set(0,0,0)
  meter.scale.setScalar(1)
  if(dial.visible){
    dialLabels.visible=!decision.visible
    needle.scale.x=decision.visible?1.33:1
    needle.rotation.z=(1-effortPosition(shot.elapsed,state))*stopAngle
  }
  if(machine.visible){
    const dive=ease(t,entry.marks.under+.79,entry.duration)
    stick.rotation.z=mix(-.48,.27,dive)
    gears.forEach((g,i)=>g.rotation.z=(i%2?-1:1)*(t*1.03+.14))
    eye.set(1.83*(1-dive),mix(4.28,1.71,dive),mix(portrait?8.76:7.22,4.17,dive))
    at.set(-.34,2.48-dive*.75,0)
    if(t>=entry.marks.fusion-.1)hint('GitHub Copilot Fusion','A router and orchestrator, not a new foundation model.','In the model picker')
  }else if(meter.visible){
    const linked=decision.visible
    const change=linked?illustratedTask(entry,t,state):state.task??ease(t,entry.marks.rules-.14,entry.marks.rules+.81)
    const neutral=!linked&&state.task===null?1-ease(t,entry.marks.find-.18,entry.marks.find+.61):0
    const [,active,description]=readings.findLast(([id])=>t>=entry.marks[id]-.13)??readings[0]
    const grid=portrait&&!linked
    for(const [i,{casing,fill,lamp,name}] of cylinders.entries()){
      const hot=state.task===null&&active===i
      const level=mix(mix(profiles[0][i],profiles[1][i],change),[.46,.37,.28,.51][i],neutral)
      fill.scale.y=Math.max(.035,level*(linked?1:ease(t,.12*i,1.38+i*.12)))
      lamp.visible=hot
      casing.position.set(linked?(i-1.5)*2.05:grid?(i%2-.5)*3.59:(i-1.5)*3.62,linked?0:grid?(i<2?6.65:1.93):3.23,0)
      casing.scale.setScalar(grid?.87:1)
      if(!linked)tags.push([name,casing.position.clone().add(new V(0,grid?2.03:2.38,.3)),`meter${hot?' active':''}`])
    }
    if(linked)junction(shot,t,entry,state,hint)
    else{
      const title=neutral>.6?'Lightweight task classifier':tasks[Number(change>.5)]
      const detail=state.task===null?description:state.task?'Rules, simulation, faults and tests':'Find references and edit code and docs'
      eye.set(0,grid?4.56:3.58,grid?Math.max(13.5,6.15/shot.aspect):Math.max(14.9,22.2/shot.aspect))
      at.set(0,eye.y,0)
      hint(title,detail,'Illustration · not measured data')
    }
  }else{
    // Lift the instrument out of the desk, leaving room for the lower plate and CC.
    const compact=portrait&&shot.height<690
    dial.position.y=portrait?3.68:3.03
    dial.scale.setScalar(portrait?1:.79)
    eye.set(.68*(1-u),4.13,portrait?Math.max(compact?14.5:13.51,6.4/shot.aspect):10.8)
    at.set(portrait?0:-1.72,portrait?(compact?2.57:3.42):2.1,0)
    hint('You choose the effort','Standard, High or Max.','GitHub Copilot Fusion')
  }
  if(!reducedMotion.matches&&meter.visible)trackDesk(shot,entry,t,decision.visible)
  else if(!reducedMotion.matches){
    const elapsed=t-(machine.visible?entry.duration-1.4:0)
    const sweep=Math.sin(elapsed*pi/16)*ease(elapsed,0,1.8)*eye.z
    eye.x+=sweep*(portrait?.052:.068)
    at.x+=sweep*(portrait?.008:.018)
  }
  return works
}

const yard=set(0x22385e,false)
box(yard,ice,0,-.213,0,100,.42,100)
for(let j=-6;j<=6;j++)fir(yard,j*1.91,0,-9.36-Math.cos(j),4.6+Math.sin(j*3.34))
for(const s of [-1,1])for(let j=-3;j<=3;j++)fir(yard,s*(8.91+.63*Math.sin(j)),0,j*2.8,5.46)
const modes=['single','cascade','critique','switches','tunnel']
const yards=modes.map(()=>group(yard))
function pool(g,x,z,r,color=0x392032){
  const patch=new T.Mesh(new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({map:halo,color,transparent:true,depthWrite:false,opacity:.72}))
  patch.rotation.x=-pi/2
  patch.position.set(x,.019,z)
  g.add(patch)
}
function lodge(g,x,z,turn,c){
  const house=group(g,x,0,z,turn)
  pool(house,0,0,6.9)
  box(house,c,0,1.22,0,3.04,2.45,2.29)
  for(const s of [-1,1]){
    const dx=s*.934
    box(house,wood,dx,2.87,0,2.39,.29,3.07,-s*.55)
    box(house,ice,dx,3.05,0,2.37,.215,3.23,-s*.55)
    for(let j=0;j<8;j++){
      ball(house,0xffb945,s*j*.25,3.18-j*.154,1.57,.049,.049,.049,'lit')
      ball(house,ice,s*j*.25,3.61-j*.154,1.61,.189,.128,.123)
    }
    box(house,wood,dx,1.26,1.164,1,1.49,.144)
    box(house,0xff9938,dx,1.26,1.244,.823,1.31,.083,0,0,'lit')
    box(house,wood,dx,1.26,1.29,.074,1.34,.04)
    for(const h of [.96,1.52])box(house,wood,dx,h,1.29,.91,.078,.04)
    box(house,ice,dx,.583,1.29,.99,.102,.25)
  }
  box(house,trim,0,1,1.21,.802,1.97,.177)
  ball(house,gold,.27,.91,1.323,.072)
  pool(house,0,1.56,5.33,0xffad42)
}
function rail(g,x,z,endX,endZ){
  const span=Math.hypot(endX-x,endZ-z),turn=Math.atan2(endX-x,endZ-z)
  const track=group(g,x,0,z,turn)
  for(let j=0;j<span;j+=.368)box(track,wood,0,.044,j,1.11,.091,.218)
  for(const s of [-1,1])box(track,gold,s*.373,.125,span/2,.081,.087,span,0,0,'brass')
}
function bench(g,x,z,label,c=teal){
  pool(g,x,z,4.76)
  box(g,wood,x,.611,z,2.54,1.23,1.64)
  box(g,c,x,1.261,z,2.66,.14,1.71)
  if(g===solo){
    sign(g,label,x,3.31,z+.27,3.04,.67)
    for(const s of [-1,1])post(g,gold,x+s*1.31,2.38,z+.22,.054,2.29)
  }
  for(const s of [-1,1]){
    post(g,gold,x+s*1.21,1.64,z+.49,.041,.73)
    ball(g,0xffb742,x+s*1.21,2.37,z+.49,.079,.079,.079,'lit')
  }
  const figure=elf(g,x,1.34,z-.15,c===red?red:pine)
  figure.scale.setScalar(.68)
  for(let j=-3;j<=3;j++)ball(g,0xffc84b,x+j*.33,1.31,z+.881,.042,.042,.042,'lit')
  return figure
}
function flatbed(g){
  const car=group(g)
  box(car,teal,0,.54,0,1.13,.327,1.36)
  box(car,gold,0,.739,0,1.16,.072,1.46)
  for(const s of [-1,1])for(const end of [-1,1])post(car,iron,s*.394,.299,end*.429,.166,.14,0,pi/2)
  return car
}
function cart(g,c=red){
  const car=flatbed(g)
  parcel(car,0,.776,0,.817,c)
  return car
}
function simulatorCart(g){
  const car=flatbed(g)
  return {car,...simulatorParcel(car,0,.776,0,1.04)}
}
function lantern(g,x,z){
  post(g,iron,x,.631,z,.06,1.26)
  post(g,gold,x,1.07,z,.16,.131)
  ball(g,0xffb84e,x,1.32,z,.141,.198,.141,'lit')
  ball(g,ice,x,1.57,z,.203,.097,.203)
  pool(g,x,z,3.44,0xffb345)
}
const [solo,cascade,critique,switches,tunnel]=yards
for(const g of [solo,cascade,critique])for(const s of [-1,1]){
  lodge(g,s*3.9,-7.88,-s*.19,s<0?red:pine)
  for(let j=0;j<3;j++)lodge(g,s*(g===solo?4.29:7.58),j*4.3-4.11,-s*1.22,j%2?teal:red)
  if(g===solo)for(let j=0;j<6;j++)lantern(g,s*(j<4?2.61:4.66),5.38-j*1.67)
  if(g===cascade){
    lantern(g,s*3.48,5.14)
    lantern(g,s*5.02,8.33)
  }
}
for(const g of [solo,cascade,critique]){
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const x=s*(6.71+.41*Math.cos(j)),z=j*2.79-5.58
    parcel(g,x,0,z,.61+.16*(j%3),j%2?teal:red)
    if(j%2===0)fir(g,x+s*.19,0,z+.86,2.45)
  }
}
post(critique,wood,0,-.153,0,8.74,.327)
for(let i=0;i<72;i++){
  const a=i*pi/36
  box(critique,i%2?trim:wood,6.96*Math.sin(a),.04,6.96*Math.cos(a),.538,.076,2.24,0,a)
  ball(critique,0xffc24c,7.56*Math.sin(a),.116,7.56*Math.cos(a),.089,.089,.089,'lit')
}
for(let i=1;i<6;i++){
  const inlay=new T.Mesh(new T.TorusGeometry(1.12*i,.014,6,88),new T.MeshStandardMaterial({color:gold}))
  inlay.rotation.x=pi/2
  inlay.position.y=.021
  critique.add(inlay)
}
rail(solo,0,7,0,-6)
bench(solo,0,-6,'One model',trim)
const singleCart=cart(solo)
const atJunction=buildJunction(cascade,simulatorCart(cascade),rail,pool)
const author=bench(critique,-3.08,0,'Original author',red)
const reviewer=bench(critique,3.08,0,'Independent reviewer')
rail(critique,-3.53,1.84,3.53,1.84)
const copy=cart(critique)
const feedback=group(critique)
box(feedback,cream,0,0,0,1.26,.78,.071)
for(const s of [-1,1])box(feedback,gold,.31*s,.186,.043,.73,.039,.016,s*.52)
post(feedback,red,0,0,.06,.142,.045,pi/2)
const revision=cart(critique,gold)
const routes=['Direct','Inspection','Review & revise']
const changeover=group(switches,0,.185,2.44)
box(changeover,gold,0,0,-.88,.17,.091,1.76,0,0,'brass')
post(changeover,iron,0,.05,0,.243,.17)
post(changeover,gold,0,.161,0,.148,.071)
rail(switches,0,29,0,2.44)
for(const side of [-1,1])for(let i=0;i<6;i++){
  const x=side*2.42,z=2.64+i*2.6
  post(switches,iron,x,.613,z,.068,1.22)
  ball(switches,0xffbd5b,x,1.24,z,.15,.228,.15,'lit')
  ball(switches,ice,x,1.46,z,.19,.081,.19)
  pool(switches,x,z,3.65,0xffa43a)
  if(i%2)fir(switches,side*5.54,0,z,3.81)
}
const traffic=routes.map((label,i)=>{
  const x=(i-1)*5.49,turn=Math.atan2(-x,7.2),color=[red,pine,teal][i]
  lodge(switches,x,-4.85,turn*.34,color)
  rail(switches,0,2.44,x,-4.76)
  const car=i===1?simulatorCart(switches).car:cart(switches,color)
  const lights=group(switches)
  for(let j=2;j<24;j++){
    const f=j/26
    for(const s of [-1,1])ball(lights,x===0?0x8bff8c:i===0?0xff6020:0x51dfff,x*f+s*.52,.249,2.44-7.2*f,.054,.054,.054,'lit')
  }
  return {x,label,car,lights,turn}
})
for(const s of [-1,1])for(let j=0;j<3;j++){
  fir(switches,s*(7.18+.49*j),0,j*2.85-1.8,3.84)
  parcel(switches,s*(6.18+.49*j),0,j*2.85-1.8,1.03,j%2?teal:red)
}
rail(tunnel,0,7,0,-8)
const carrier=group(tunnel)
const cargo=simulatorParcel(carrier,0,.86,0,1.28)
box(carrier,teal,0,.521,0,1.431,.51,1.6)
box(carrier,gold,0,.812,0,1.46,.095,1.62)
for(let k=0;k<23;k++){
  const a=pi*k/22
  box(tunnel,k%2?wood:trim,2.39*Math.cos(a),1.26+2.39*Math.sin(a),-4.7,.75,.348,3.5,a)
  ball(tunnel,0xffbe47,2.117*Math.cos(a),1.26+2.117*Math.sin(a),-2.913,.048,.048,.048,'lit')
}
for(const s of [-1,1])box(tunnel,wood,s*2.39,.61,-4.7,.75,1.4,3.5)
box(tunnel,iron,0,1.41,-6.58,5,4,.12)
light(yard,-3,5,1,21,12)
bake(yard)
export function routeRide(shot,entry,t,u,state,hint){
  const {eye,at,portrait}=shot
  const id=entry.id==='credits'||entry.id==='sequence'?'cascade':entry.id
  yards.forEach((g,i)=>g.visible=id===modes[i])
  const dx=portrait?0:-1.74
  if(solo.visible){
    const z=mix(5,-4.46,ease(t,.31,entry.cues[0][1]+.15))
    singleCart.position.z=z
    eye.set(2.31*(1-u),3.41,z+(portrait?7.17:6.66))
    at.set(dx*.61,1.97,z-1.25)
    hint('Single','One model completes the work.','Illustrative route · 1 of 3')
  }else if(cascade.visible){
    atJunction(shot,entry,t,state.accept,reducedMotion.matches,hint)
  }else if(critique.visible){
    const m=entry.marks,send=ease(t,m.draft+.21,m.review+.23),back=ease(t,m.feedback-.09,m.author-.23)
    author.rotation.set(t>=m.author?.14+.1*Math.sin(t*14):.04,.34,0)
    reviewer.rotation.set(t>m.review&&t<m.feedback?.22+.11*Math.sin(t*7):0,-.34,0)
    copy.position.set(mix(-3.08,3.08,send),0,1.84)
    copy.rotation.y=-pi/2
    copy.visible=t<m.feedback
    feedback.visible=t>=m.feedback&&t<m.author
    feedback.position.set(mix(3.08,-3.08,back),1.45+Math.sin(back*pi)*1.25,1.36)
    feedback.rotation.z=.18*Math.sin(back*pi*2)
    revision.visible=t>=m.author
    revision.position.set(-3.08+ease(t,m.author+.21,entry.cues.at(-1)[1]+.1)*2.84,0,1.84)
    revision.rotation.y=-pi/2
    eye.set(1.03*Math.sin(t*.41),portrait?10.3:6.57,portrait?Math.max(15.91,7.71/shot.aspect):12.29)
    at.set(0,1.29,.28)
    shot.tags.push(['Original author',new V(-3.08,3.53,0),`small${t>=m.author?' active':''}`],
      ['Reviewer',new V(3.08,3.53,0),`small${t>=m.review&&t<m.feedback?' active':''}`])
    const detail=t<m.draft?'Follow one independent reviewer.':t<m.review?'The original model drafts.':t<m.feedback?'Another model checks the draft.':t<m.author?'Feedback returns to the original model.':'The original author revises.'
    hint('Critique',detail)
  }else if(switches.visible){
    const starts=[entry.marks.right,entry.marks.workflow,entry.marks.each]
    changeover.rotation.y=0
    for(const [i,{x,label,car,lights,turn}] of traffic.entries()){
      const dt=t-starts[i],move=ease(dt,0,1.59)
      car.visible=dt>-.64
      car.position.set(x*.79*move,0,2.44+3.39*(1-ease(dt,-.64,0))-5.69*move)
      car.rotation.y=turn*ease(dt,-.16,.24)
      lights.visible=dt>=-.16
      if(dt>-.38)changeover.rotation.y=mix(i?traffic[i-1].turn:0,turn,ease(dt,-.38,-.08))
      shot.tags.push([label,new V(x,4.09,-4.76),`small${dt>-.17&&dt<1.5?' active':''}`])
    }
    eye.set(.41*Math.sin(t*.73),portrait?15.66:12.71,portrait?Math.max(24.1,12.63/shot.aspect):16.8)
    at.set(0,1.29,0)
    hint('Automatic switches','Different parcels, different routes.')
  }else{
    const z=3.42-8.11*ease(u,.23,1)
    carrier.position.z=z
    const close=ease(t,.77,1.46)
    cargo.lid.rotation.x=-1.81*(1-close)
    cargo.leather.position.y=.448+.84*(1-ease(t,.2,.86))+.3*Math.sin(pi*ease(t,.3,.71))
    cargo.leather.rotation.z=-3*ease(t,0,.86)
    eye.set(.67,2.33,z+4.28-2.41*ease(u,.75,1))
    at.set(0,1.65+.43*(1-close),z-.81)
  }
  return yard
}
