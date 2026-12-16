import * as T from 'three'
import {group,part,box,ball,post,bulb,light,bake,rand,pi,wood,trim,teal,red,gold,pine,ice,cream,iron,engine,wagon,snow,halo,simulatorParcel} from './world.js'
import {mix,ease,set,football,sign} from './miniatures.js'
import {mountains} from './finish.js'

const arena=set(0x203c73,false),blue=0x1554c1
arena.fog.density=.014
const peaks=mountains(rand)
peaks.scale.set(1.86,1.66,1.86)
arena.add(peaks)
const flakes=snow.clone()
arena.add(flakes)
box(arena,ice,0,-.37,0,130,.6,130)
for(let i=0;i<152;i++){
  const a=i*2.4,r=19+rand()*21,x=r*Math.sin(a),z=r*Math.cos(a)
  if(z>8&&Math.abs(x)<19)continue
  const h=2+rand()*6
  part(arena,'woodland',ice,x,0,z,h,h,h,0,a,0,'needles')
  for(let j=0;j<15;j++){
    const d=h*(.22-j*.01)
    ball(arena,0xffbc45,x+d*Math.sin(j*2.4),h*(.17+j*.053),z+d*Math.cos(j*2.4),.045,.045,.045,'lit')
  }
}
const pitch=group(arena)
for(let i=0;i<14;i++)box(pitch,i%2?0x42804a:0x377445,1.5*i-9.75,-.029,0,1.505,.09,13.9)
function stripe(x,z,w,d){box(pitch,cream,x,.025,z,w,.014,d)}
stripe(0,0,.053,13)
const circle=new T.Mesh(new T.RingGeometry(1.73,1.79,72),new T.MeshBasicMaterial({color:cream}))
circle.rotation.x=-pi/2
circle.position.y=.035
pitch.add(circle)
for(const s of [-1,1]){
  stripe(0,s*6.47,20,.061)
  stripe(s*10,0,.061,13)
  for(const [depth,width] of [[3.14,7.84],[1.16,3.8]]){
    stripe(s*(10-depth),0,.05,width)
    for(const n of [-1,1])stripe(s*(10-depth/2),n*width/2,depth,.051)
  }
  for(const z of [-1.3,1.3])post(pitch,cream,10*s,.565,z,.043,1.13)
  post(pitch,cream,10*s,1.136,0,.043,2.69,pi/2)
  for(let i=0;i<17;i++){
    const z=i*.1625-1.3
    post(pitch,ice,10.73*s,.57,z,.009,1.14)
    box(pitch,ice,10.365*s,1.135,z,.73,.018,.019)
  }
  for(let i=0;i<8;i++){
    post(pitch,ice,10.73*s,i*.16,0,.009,2.6,pi/2)
    for(const z of [-1.3,1.3])box(pitch,ice,s*10.365,i*.16,z,.73,.016,.015)
  }
}
const matchLight=new T.DirectionalLight(0xfff1cf,1.57)
matchLight.position.set(1,10,2)
arena.add(matchLight)
const colors=[red,0xcd271a,0x224ed3,0xffbd57,cream,teal,blue,red]
// Every tier has a different radius, sharing the same superellipse.
function rim(a,d){
  const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),.59)
  return [(11.5+d)*curve(Math.cos(a)),(7.2+d)*curve(Math.sin(a))]
}
for(let row=0;row<6;row++){
  const d=row*.49,y=.22+row*.35
  for(let j=0;j<224;j++){
    const a=j*pi/112,[x,z]=rim(a,d),[nx,nz]=rim(a+pi/112,d)
    const span=Math.hypot(nx-x,nz-z),turn=Math.atan2(x-nx,z-nz)
    part(arena,'box',row===5?trim:wood,(x+nx)/2,y*.5,(z+nz)/2,.54,y,span+.06,0,turn)
    if(row===5||row===0){
      box(arena,row?ice:teal,(x+nx)/2,y+.065,(z+nz)/2,.56,.116,span+.062,0,turn)
      if(j%3===0)bulb(arena,x,y+.211,z,.039)
    }else for(let k=0;k<span;k+=.305){
      const px=mix(x,nx,k/span),pz=mix(z,nz,k/span)
      part(arena,'small',colors[Math.floor(rand()*8)],px,y+.159,pz,.156,.182,.143)
      part(arena,'bead',rand()<.5?0xefad74:0xbb754b,px,y+.368,pz,.125,.13,.123)
      if(rand()<.64)part(arena,'bead',colors[Math.floor(rand()*8)],px,y+.454,pz,.147,.081,.137)
    }
  }
}
for(let j=0;j<260;j++){
  const a=j*pi/130,[x,z]=rim(a,2.86)
  const [nx,nz]=rim(a+pi/130,2.86)
  const span=Math.hypot(nx-x,nz-z),turn=Math.atan2(x-nx,z-nz)
  for(let k=0;k<span;k+=.54){
    const cx=mix(x,nx,k/span),cz=mix(z,nz,k/span)
    part(arena,'box',trim,cx,.93,cz,.22,1.9,.57,0,turn)
    part(arena,'box',0xff9828,cx,1.07,cz,.244,.793,.312,0,turn,0,'lit')
    box(arena,wood,cx,1.07,cz,.253,.062,.371,0,turn)
    part(arena,'bead',pine,cx,1.83+.1*Math.sin(29*a),cz,.34,.19,.34)
    if(j%6===0)part(arena,'bead',red,cx,1.8,cz,.374,.25,.36,0,0,0,'enamel')
    part(arena,'bead',ice,cx,2.06,cz,.387,.133,.421)
  }
}
for(const s of [-1,1]){
  for(let j=0;j<3;j++){
    const x=s*(4.17+j*3.44),z=-9.53+j*.72
    box(arena,wood,x,2.36,z,3.4,2.92,1.87)
    for(let k=-2;k<=2;k++){
      box(arena,0xff9c36,x+.57*k,3.08,z+1,.4,.81,.08,0,0,'lit')
      box(arena,wood,x+.57*k,3.08,z+1.06,.42,.051,.054)
    }
    for(const n of [-1,1]){
      box(arena,ice,x+n*.916,4.21,z,2.28,.28,2.56,-n*.51)
      for(let k=0;k<8;k++)bulb(arena,x+n*.247*k,4.48-k*.135,z+1.32,.038)
    }
  }
  for(const n of [-1,1]){
    const x=12*s,z=n*6.81
    post(arena,iron,x,3.21,z,.092,6.42)
    box(arena,wood,x,6.4,z,1.92,1.29,.21)
    for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)bulb(arena,x+.339*j,6.4+k*.32,z-n*.152,.117,0xffedad)
    if(n===1)for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)ball(arena,0xffca65,x+.339*j,6.4+k*.32,z+.152,.086,.086,.052,'lit')
    light(arena,x,5.89,z-n*1.05,38,13,0xffd798)
  }
}
const score=group(arena,0,4.64,-8.41)
box(score,wood,0,0,0,9.34,3.28,.471)
for(const s of [-1,1]){
  box(score,gold,0,1.54*s,.251,9.31,.126,.15)
  for(let i=-12;i<=12;i++)bulb(score,.36*i,1.54*s,.36,.048)
}
const game=sign(score,'BOXING DAY',0,0,.252,8.97,2.88,'#fff4cb','#103932')
const scored=sign(score,'GOAL!    1 – 0',0,0,.26,8.97,2.88,'#ffdf95','#871224')
const bridge=group(arena,0,2.41,14.1,-.078)
box(bridge,wood,0,-.412,0,45,.75,1.76)
for(let i=-9;i<=9;i++)box(bridge,trim,2.39*i,-1.62,0,.56,2.62,1.58)
for(const s of [-1,1]){
  box(bridge,ice,0,-.071,s*.78,45,.174,.236)
  box(bridge,gold,0,.072,s*.334,45,.061,.078)
}
const coaches=[engine.clone(),wagon.clone(),wagon.clone(),wagon.clone()]
coaches[1].getObjectByName('freight').visible=false
simulatorParcel(coaches[1],0,1.06,0,1.33)
coaches.forEach(car=>{
  bridge.add(car)
  car.scale.setScalar(.79)
  car.rotation.y=-pi/2
})
const teams=[
  [[-9.31,0],[-5,-4.1],[-5,-1.34],[-5,1.34],[-5,4.1],[-1.4,-3],[-.98,0],[.38,3.67],[2,-4.2],[4.2,-.96],[2.25,3.62]],
  [[9.31,0],[3.53,-4.58],[4.2,1.02],[3.87,2.93],[3.79,5.09],[.63,-3.08],[1.79,.86],[1.1,4.26],[-1.7,-4.3],[-2.66,.61],[-2.1,3.52]]
]
const players=[]
for(const [side,team] of teams.entries())for(const [i,[x,z]] of team.entries()){
  const p=group(pitch,x,0,z,side?-pi/2:pi/2)
  const jersey=i===0?0xeeb21e:side?blue:0xe20e22
  const skin=[0xf5b27f,0x955d44,0x693728,0xd58453][(i+side)%4]
  const limbs=[]
  ball(p,jersey,0,.523,0,.192,.237,.134)
  post(p,cream,0,.359,0,.169,.134)
  ball(p,skin,0,.86,0,.191,.199,.181)
  ball(p,i%2?wood:iron,0,.969,-.037,.198,.133,.182)
  for(const s of [-1,1]){
    ball(p,iron,s*.073,.879,.168,.018,.026,.018)
    post(p,jersey,s*.189,.543,0,.062,.266,0,.29*s)
    ball(p,skin,s*.224,.394,0,.064)
    const leg=group(p,s*.081,.342,0)
    post(leg,jersey,0,-.154,0,.064,.26)
    ball(leg,iron,0,-.249,.048,.077,.057,.119)
    limbs.push(leg)
  }
  const shade=new T.Mesh(new T.PlaneGeometry(1,.71),new T.MeshBasicMaterial({map:halo,color:0x091609,transparent:true,opacity:.87,depthWrite:false}))
  shade.rotation.x=-pi/2
  shade.position.y=.049
  p.add(shade)
  players.push({p,x,z,side,i,limbs})
}
const ball3d=football(pitch,0,.174,0,.158)
const line=group(pitch)
box(line,0xffd752,0,.056,0,.065,.029,12.87,0,0,'lit')
const markers=[]
for(const z of [-.96,1.02]){
  const marker=new T.Mesh(new T.RingGeometry(.341,.398,40),new T.MeshBasicMaterial({color:0xffe870}))
  marker.rotation.x=-pi/2
  marker.position.set(0,.078,z)
  line.add(marker)
  markers.push(marker)
}
const heat=group(pitch)
for(const [i,[x,z]] of teams[0].entries()){
  if(i===0)continue
  for(const [r,c] of [[3.8,0xffab00],[2.25,0xff3709]]){
    const splash=new T.Mesh(new T.PlaneGeometry(r*1.5,r),new T.MeshBasicMaterial({map:halo,color:c,transparent:true,opacity:.94,depthWrite:false}))
    splash.position.set(x,.043,z)
    splash.rotation.x=-pi/2
    heat.add(splash)
  }
}
bake(arena)

export function match(shot,entry,t,u,state,hint){
  const {eye,at,portrait}=shot
  const replay=entry.id==='pass',goal=entry.id==='goal'
  const bridge=entry.id==='stadium'&&state.heat===null
  const phase=replay?state.scrub??Math.min(0,t-2):goal?ease(t,.25,3.15)*2:
    bridge?4*ease(t,1.6,7.72)-2:-2+u*.18
  const chase=ease(phase,0,1.13),kick=ease(phase,1.13,1.74)
  for(const {p,x,z,i,side,limbs} of players){
    const striker=side===0&&i===9,defender=side===1&&i===2
    const run=striker?phase<0?phase*.82:3.46*chase+.61*kick:defender?phase*.329:i===0?0:.215*Math.sin(phase*2+i)
    p.position.set(x+run,.059,z+(striker?.41*chase:side&&i===0?.773*kick:0))
    const swing=.49*Math.sin(phase*11+i)
    limbs[0].rotation.x=swing
    limbs[1].rotation.x=-swing
  }
  // A common time coordinate puts both front edges at x=4.2 + the same body radius.
  const from=players[6].p.position
  ball3d.position.set(mix(from.x+.33,7.97,chase)+kick*2.54,.218+.521*Math.sin(chase*pi)+kick*.612,mix(0,-.55,chase)-kick*.39)
  ball3d.rotation.z=-phase*24
  line.visible=replay
  line.position.x=players[13].p.position.x
  markers[0].position.x=players[9].p.position.x-line.position.x
  markers[0].position.z=players[9].p.position.z
  heat.visible=entry.id==='stadium'&&state.heat===true
  flakes.position.y=-t*.27
  game.visible=phase<1.72&&entry.chapter===5
  scored.visible=phase>=1.72
  coaches.forEach((car,i)=>car.position.set(-7.3+u*17-i*2.043,0,0))
  if(entry.chapter===6){
    eye.set(Math.sin(t*.17)*2.19,1.68,5.85-u*2.73)
    at.set(0,3.63,-8.45)
  }else if(replay){
    const slide=ease(t,0,3)
    eye.set(8.5-4.3*slide,portrait?8.81:6.51,portrait?11.69:8.93)
    at.set(portrait?2.19:1.49,.69,-.54)
    const delta=phase===0?'Level at first contact':phase<0?'Before the pass':'After the pass'
    hint(delta,'Compare the striker in red with the second-last defender in blue.','Replay · illustrative miniature')
  }else if(bridge&&t>=3.62){
    const move=ease(t,3.62,8.22)
    eye.set(-1.69+10.13*move,portrait?6.5-2.64*move:4.19-1.46*move,portrait?9.81-5.66*move:8.04-4.59*move)
    at.set(ball3d.position.x+.5,.6,-.53)
    if(phase>=1.74)hint('Goal!','','Boxing Day · 1–0')
  }else if(goal){
    eye.set(2.19+4.58*chase,1.21+ease(u,.26,.73)*4.47,4.62-2.31*kick)
    at.set(4.47+5.09*chase,.63,-.56)
    if(phase>=1.74)hint('Goal!','The run came after the pass.','Boxing Day · 1–0')
  }else{
    const rise=bridge?ease(t,0,3.7):1,dive=bridge?0:1
    eye.set(mix(-7.9,3.21,rise),mix(5.3,15.44,rise)+9*dive,portrait?45-14*dive:30.1-13.52*dive)
    at.set(0,2.24-2*dive,0)
    if(bridge){
      const arrival=1-ease(t,.32,2.88)
      const car=coaches[1].getWorldPosition(new T.Vector3())
      at.lerp(car.clone().add(new T.Vector3(0,1.28,0)),arrival)
      eye.lerp(car.add(new T.Vector3(1.34,2.49,portrait?6.9:5.88)),arrival)
    }
    if(bridge&&t>1.67)hint('One pass. One chance.','','Boxing Day · illustrative miniature')
    if(!bridge)hint(heat.visible?'Heatmap':'Formations',heat.visible?'Where the red team plays most often.':'Red and blue · eleven a side.','Boxing Day · illustrative miniature')
  }
  return arena
}
