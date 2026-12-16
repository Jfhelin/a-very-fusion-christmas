import * as T from 'three'
import {group,part,box,ball,post,bulb,light,bake,simulatorParcel,engine,wagon,wheels,snow,halo,pi,rand,red,gold,wood,ice,pine,trim,cream} from './world.js'
import {mountains} from './finish.js'
import {ease,mix,set} from './miniatures.js'
import {globe} from './opening.js'
import {scores} from './season.js'
import {costHold,flips,sipTail} from './sound.js'

function winter(rise=2.39){
  const setpiece=set(0x172f65,false)
  setpiece.fog=new T.FogExp2(0x254886,.013)
  const ridge=mountains(rand)
  ridge.scale.set(2.38,rise,2.38)
  setpiece.add(ridge)
  return setpiece
}
const valley=winter()
const frost=snow.clone()
valley.add(frost)
box(valley,0x909fc3,0,-.31,-14,122,.56,100)
const parks=[[0,6],[-14,-3],[15,-4],[-3,-11],[2,-25],[-18,-19],[17,-20],[-29,-12],[30,-12],[-31,4],[30,4],[-13,-34],[21,-35]]
for(const [x,z] of parks){
  const g=group(valley,x,0,z,rand()*.52-.26)
  const spill=new T.Mesh(new T.PlaneGeometry(19,14),new T.MeshBasicMaterial({map:halo,color:0xff9e32,transparent:true,depthWrite:false,opacity:.9}))
  spill.rotation.x=-pi/2
  g.add(spill)
  for(let j=0;j<5;j++)box(g,j%2?0x638540:0x47803a,(j-2)*1.38,.143,0,1.39,.28,4.39)
  box(g,cream,0,.302,0,.035,.033,4.07)
  for(const s of [-1,1]){
    box(g,cream,0,.302,s*1.99,6.11,.033,.038)
    box(g,cream,s*3.04,.302,0,.038,.033,4)
    for(let k=0;k<11;k++)part(g,'bead',s>0?red:0x115dcc,s*(.3+2.39*rand()),.433,3.36*rand()-1.68,.085,.15,.086)
    for(const n of [-1,1]){
      post(g,wood,s*3.49,1.34,n*2.34,.084,2.7)
      for(let j=-1;j<=1;j++)bulb(g,s*3.49+j*.18,2.69,n*2.34,.098,0xffe9ae)
    }
  }
  for(let i=0;i<96;i++){
    const a=i*pi/48,c=Math.cos(a),s=Math.sin(a)
    const px=c*4.78,pz=s*3.22,theta=Math.atan2(-s*4.78,c*3.22)
    part(g,'box',wood,px,.48,pz,.72,.98,.38,0,theta+pi/2)
    part(g,'box',ice,px,1.01,pz,.76,.1,.42,0,theta+pi/2)
    ball(g,i%3?0xff9b24:0xffd387,px*1.061,.633,pz*1.095,.106,.21,.116,'lit')
    bulb(g,px*.921,1.01,pz*.89,.048)
    for(let j=0;j<3;j++)part(g,'small',[0x1557ac,red,gold,cream][Math.floor(4*rand())],px*(.87-j*.021),.88-j*.14,pz*(.855-j*.035),.126,.129,.143)
  }
  for(let j=0;j<44;j++){
    const a=j*.1428,r=6.1+j*.055
    bulb(g,r*Math.cos(a),.051,r*.76*Math.sin(a),.056)
  }
}
for(let j=0;j<490;j++){
  const x=rand()*78-39,z=rand()*56-42
  if(parks.some(([px,pz])=>Math.hypot((x-px)*.71,z-pz)<4.6))continue
  const h=1.14+rand()*3.86
  part(valley,'woodland',ice,x,0,z,h,h,h,0,rand()*pi,0,'needles')
  if(j%3===0)bulb(valley,x,h*.63,z,.052)
}
function scoreboard(i){
  const [x,z]=parks[i]
  const stand=group(valley,x,0,z-3.45)
  const panel=group(stand,0,3.86,0)
  for(const s of [-1,1]){
    post(stand,wood,4.53*s,2,0,.102,4.12)
    post(stand,gold,4.53*s,3.86,0,.179,.73,0,pi/2)
    for(let k=-12;k<=12;k++)ball(panel,0xffb840,k*.344,s*1.92,.19,.049,.049,.049,'lit')
    box(panel,gold,s*4.31,0,.141,.067,3.89,.042)
  }
  box(panel,wood,0,0,0,8.82,4.07,.276)
  for(const back of [false,true]){
    const surface=document.createElement('canvas')
    surface.width=1536
    surface.height=648
    const c=surface.getContext('2d')
    c.fillStyle='#071e1b'
    c.fillRect(0,0,1536,648)
    c.textAlign='center'
    c.textBaseline='middle'
    function print(text,y,size,color='#ffe7b4',font='system-ui'){
      c.fillStyle=color
      c.font=`bold ${size}px ${font}`
      c.fillText(text,768,y,1450)
    }
    if(back){
      print(i?'The broader test':'One match',243,131,'#fff3ce','Georgia')
      print(i?'322 tasks':'doesn’t make a season.',411,108,'#ffb541','Georgia')
    }else{
      print('GITHUB COPILOT   /   FUSION MAX',70,64,'#ffc055')
      if(i){
        print('Artificial Analysis',175,87)
        print('Coding Agent Index v2.1',268,87)
      }else print('Terminal-Bench 4.1',227,123)
      print(`#1   ·   ${scores[i]}`,428,143,'#ffbe42')
      print('14 DEC 2026',586,62)
    }
    const map=new T.CanvasTexture(surface)
    map.colorSpace=T.SRGBColorSpace
    const face=new T.Mesh(new T.PlaneGeometry(8.51,3.58),new T.MeshBasicMaterial({map,fog:false}))
    face.position.z=back?-.153:.153
    face.rotation.x=back?pi:0
    panel.add(face)
  }
  return panel
}
const boards=[scoreboard(0),scoreboard(1)]
const pathHome=Array.from({length:32},(_,i)=>{
  const k=i/31
  const lamp=group(valley,-13+15*k+1.3*Math.sin(k*4*pi),1.26+Math.sin(pi*k)*3.53,-5+21.8*k)
  ball(lamp,0xffc765,0,0,0,.17,.17,.17,'lit')
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffcb57,blending:T.AdditiveBlending,opacity:.62,depthWrite:false}))
  glow.scale.setScalar(2.05)
  lamp.add(glow)
  return lamp
})
const hamlet=group(valley,0,0,18.4)
for(const x of [-3.91,0,3.91]){
  const cottage=group(hamlet,x,0,x===0?1.46:.24,-x*.061)
  box(cottage,x===0?red:pine,0,1.13,0,2.78,2.26,2.63)
  box(cottage,wood,0,.76,1.36,.61,1.55,.17)
  for(const s of [-1,1]){
    box(cottage,ice,s*.77,2.52,0,1.88,.22,3.15,-s*.48)
    box(cottage,0xffb852,s*.864,1.27,1.34,.63,.84,.08,0,0,'lit')
    box(cottage,wood,s*.864,1.27,1.39,.65,.056,.07)
    for(let j=0;j<7;j++)ball(cottage,0xffc365,j*.226*s,2.65-j*.124,1.61,.062,.062,.062,'lit')
  }
}
for(const s of [-1,1])part(hamlet,'fir',0xffffff,s*6.6,0,1,4.21,4.21,4.21,0,s,0,'needles')
bake(valley)

const hill=winter(1.62)
hill.fog.density=.01
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const fall=snow.clone()
hill.add(fall)
const height=(x,z)=>Math.max(0,-z-3.3)*.561*Math.exp(-x*x/1220)*(1-.7*ease(-z,13,32))-
  3.42*ease(z,3.35,5.2)+1.3*ease(z,7,14)
const ground=new T.PlaneGeometry(90,80,128,110)
ground.rotateX(-pi/2)
const p=ground.attributes.position
for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  p.setY(i,height(x,z)+(.12*Math.sin(x*2+z)+.21*rand())*ease(-z,2,7))
}
ground.computeVertexNormals()
hill.add(new T.Mesh(ground,new T.MeshStandardMaterial({color:0x91abd7})))

const panes=group(hill),roofs=[],hillside=[]
const shadowMap=new T.MeshBasicMaterial({map:halo,color:0x15182a,transparent:true,depthWrite:false,opacity:.87})
const patch=new T.PlaneGeometry(1,1)
function shadow(x,y,z,w){
  const shade=new T.Mesh(patch,shadowMap)
  shade.position.set(x,y+.026,z)
  shade.rotation.x=-pi/2
  shade.scale.set(w,w*.78,1)
  hill.add(shade)
}
function cottage(x,z,color,h){
  const y=height(x,z+1.2)
  if(!y)shadow(x,y,z+1.02,5.8)
  box(hill,color,x,y+h/2,z,2.82,h,2.42)
  box(hill,wood,x,y+.8,z+1.24,.68,1.64,.16)
  ball(hill,gold,x+.21,y+.8,z+1.36,.063)
  for(let j=0;j<9;j++)box(hill,color,x,y+h+.11*j,z,2.82-j*.306,.14,2.42)
  box(hill,trim,x-.94,y+h+.67,z-.61,.45,1.55,.51)
  box(hill,ice,x-.94,y+h+1.45,z-.61,.58,.147,.64)
  box(hill,wood,x,y+h-.04,z+1.26,2.91,.14,.16)
  box(hill,wood,x,y+h+.42,z+1.27,.11,.91,.15)
  box(hill,trim,x,y+1.69,z+1.36,.91,.126,.36)
  for(const s of [-1,1]){
    box(hill,wood,x+s*1.34,y+h*.5,z+1.2,.16,h,.22)
    box(hill,wood,x+s*.79,y+h+.43,z,2.06,.21,3.05,-s*.59)
    box(hill,ice,x+s*.79,y+h+.61,z,2.08,.22,3.14,-s*.59)
    for(let j=0;j<8;j++){
      const cx=x+s*(.1+j*.2),cy=y+h+.87-j*.134
      roofs.push([cx,cy,z+1.57,.82])
      ball(hill,ice,cx,cy+.24,z+1.55,.132,.084+.07*rand(),.107)
    }
    const cx=x+s*.9,cy=y+h*.52
    box(hill,wood,cx,cy,z+1.23,.94,1.21,.16)
    box(panes,0xffaf52,cx,cy,z+1.33,.77,1.01,.065,0,0,'lit')
    box(hill,trim,cx,cy,z+1.38,.8,.062,.064)
    box(hill,trim,cx,cy,z+1.38,.061,1.02,.064)
    box(hill,ice,cx,cy-.595,z+1.36,1.04,.113,.32)
    roofs.push([cx,cy,z+1.75,3.22,0]) // Only a halo; the glass is already luminous.
  }
}
for(const s of [-1,1]){
  cottage(3.84*s,-.14,s<0?red:pine,2.66)
  cottage(8.1*s,-1.65,s<0?pine:trim,2.32)
  cottage(2.11*s,-6.45,s<0?trim:red,2.23)
  cottage(6.24*s,-7.61,s<0?pine:trim,2.57)
  cottage(10.39*s,-6.8,s<0?trim:red,2.1)
  cottage(14.61*s,-4.8,pine,2.62)
}
function tree(x,z,h,lamps){
  const y=height(x,z)-.11*h
  if(z>0)shadow(x,height(x,z),z,h*.88)
  part(hill,h>5?'fir':'woodland',ice,x,y,z,h,h,h,0,rand()*pi,0,'needles')
  part(hill,'cone',pine,x,y+.54*h,z,.18*h,.94*h,.18*h)
  if(!lamps)return
  const count=Math.ceil(h*11)
  for(let i=0;i<count;i++){
    const k=i/count,r=h*(.255-.21*k),a=k*31
    lamps.push([x+r*Math.sin(a),y+h*(.15+.805*k),z+r*Math.cos(a),.34+h*.055])
  }
}
for(let i=0;i<220;i++){
  const x=rand()*56-28,z=-rand()*24-4
  if(Math.abs(x)<12&&z>-10)continue
  const h=1.78+rand()*3.91
  if(Math.abs(x)<13&&height(x,z)+h>9.14)continue
  tree(x,z,h,hillside)
}
for(const s of [-1,1]){
  tree(s*6.27,1.77,5.29,hillside)
  tree(s*10.57,2.27,7.71,hillside)
  tree(s*6.21,9.69,5.72)
  tree(s*4.31,12.17,3.41)
  tree(s*3.24,14.91,2.78)
  tree(s*1.88,16.29,1.76)
}
tree(0,.75,5.26,roofs)
for(let i=0;i<5;i++)box(hill,cream,0,4.79,.75,.72,.082,.11,i*pi/5,0,'lit')

const locomotive=engine.clone(),carriage=wagon.clone()
carriage.getObjectByName('freight').visible=false
simulatorParcel(carriage,0,1.06,0,1.34).box.rotation.y=pi/2
for(const car of [locomotive,carriage]){
  hill.add(car)
  car.rotation.y=-pi/2
}
const rolling=wheels.map(w=>(w.parent===engine?locomotive:carriage).children[w.parent.children.indexOf(w)])
const travel=t=>.58*Math.max(0,t-6.37)**2
const smoke=Array.from({length:8},()=>{
  const puff=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xfff8ee,transparent:true,depthWrite:false}))
  hill.add(puff)
  return puff
})
for(let i=-82;i<=82;i++){
  box(hill,wood,i*.336,.064,5.41,.189,.109,1.38)
  if(i%4===0)bulb(hill,i*.336,.225,6.14,.044)
}
for(let j=-12;j<=12;j++){
  const x=j*2.37
  if(Math.abs(j)<6)shadow(x,-3.42,5.95,3.8)
  box(hill,wood,x,-1.96,5.58,.51,3.39,1.44)
  for(let i=0;i<=12;i++){
    const a=pi*i/12
    box(hill,i%2?wood:trim,x+1.185+1.166*Math.cos(a),-1.56+1.13*Math.sin(a),5.58,.472,.331,1.42,a)
  }
  for(let i=0;i<8;i++){
    const cx=x+i*.296
    ball(hill,pine,cx,-.216,6.31,.198,.167,.171)
    ball(hill,ice,cx,-.092,6.39,.182,.087,.148)
    if(i%2===0)bulb(hill,cx,-.247,6.46,.045)
  }
}
for(const s of [-1,1]){
  box(hill,gold,0,.162,5.41+s*.427,56,.092,.086,0,0,'brass')
}
const glow=light(hill,-4,4,4,0,9)
// Sample a letter stencil into individual lamps. No text plate faces the camera.
function lettering(text,width,pixels){
  const letters=[]
  const canvas=document.createElement('canvas')
  canvas.width=pixels
  canvas.height=40
  const ctx=canvas.getContext('2d')
  ctx.font='bold 36px Arial,sans-serif'
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  ctx.scale(pixels/(ctx.measureText(text).width+3),1)
  ctx.fillText(text,(ctx.measureText(text).width+3)/2,21)
  const mask=ctx.getImageData(0,0,pixels,40).data
  const size=width/pixels
  for(let j=0;j<40;j+=2)for(let i=0;i<pixels;i+=2){
    if(mask[(j*pixels+i)*4+3]<105)continue
    letters.push([(i-pixels/2)*size,11.74+(20-j)*size,-13.3,size*1.94])
  }
  return circuit(letters,x=>.5+x/width,true)
}

// Keep each circuit reversible: no waiting timers or accumulated animation state.
function circuit(lamps,order,stencil=false){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(([x,y,z])=>[x,y,z]),3))
  geometry.setAttribute('lamp',new T.Float32BufferAttribute(lamps.flatMap(p=>[p[3],p[4]??1]),2))
  geometry.setAttribute('delay',new T.Float32BufferAttribute(lamps.map(([x,y,z])=>.53*order(x,y,z)+.12*rand()),1))
  const filaments=new T.ShaderMaterial({
    uniforms:{on:{value:0},pixels:{value:1},radius:{value:stencil?3.5:1}},
    transparent:true,depthWrite:stencil,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 lamp; attribute float delay; uniform float pixels,on; varying float power,core;
      void main(){ vec4 view=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*view; gl_PointSize=clamp(lamp.x*pixels/(-view.z),1.,220.);
        core=lamp.y;
        power=smoothstep(.0,.35,on-delay); }`,
    fragmentShader:`varying float power,core; uniform float radius; void main(){
      float r=length(gl_PointCoord-.5);
      if(r>.47||power==0.)discard;
      r/=radius;
      float beam=.48*exp(-10.*r)+core*2.3*(1.-smoothstep(.046,.093,r));
      gl_FragColor=vec4(vec3(3.2,1.08,.16)*beam*power,1.);
    }`
  })
  const cloud=new T.Points(geometry,filaments)
  cloud.onBeforeRender=(renderer,scene,camera)=>{
    filaments.uniforms.pixels.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5
  }
  hill.add(cloud)
  return power=>{
    cloud.visible=power>0
    filaments.uniforms.on.value=power
  }
}
const village=circuit(roofs,x=>Math.min(1,Math.abs(x)/14))
const forest=circuit(hillside,(x,y)=>Math.min(1,y/12))
const marquee=lettering('FUSION',19.32,138)
for(let i=0;i<220;i++){
  const x=rand()*68-34,y=rand()*20+11
  if(y>22||Math.abs(x)>16)ball(hill,ice,x,y,-34,.037,.037,.037,'lit')
}
bake(hill)
const glass=panes.children[0]
glass.material=glass.material.clone()

export function finale(shot,entry,t,u,state,hint){
  const {eye,at,portrait}=shot
  if(entry.chapter===7){
    const cost=entry.id==='benchmark'
    const time=cost?flips[1]+.49:t
    const sweep=ease(time,flips[1]-1.16,flips[1]+.49),arc=Math.sin(pi*sweep)
    const pull=cost?ease(t,0,2.14):0
    const ripple=cost?t-entry.cues[0][1]-costHold:-1
    const homeward=ease(ripple,0,1.26)
    const x=mix(0,-14,sweep),z=mix(6,-3,sweep)
    boards.forEach((panel,i)=>{
      const flip=ease(time,flips[i],flips[i]+.49)
      panel.rotation.x=pi*(1-flip)-.27
      panel.parent.position.y=-6.32*((i?1-ease(time,flips[1]-1.44,flips[1]-.35):0)+ease(pull,0,.51))
    })
    pathHome.forEach((lamp,i)=>{
      const power=ease(ripple,i*.028,i*.028+.21)
      lamp.visible=power>0
      lamp.scale.setScalar(power)
    })
    eye.set(x+mix(1.27,-.51,ease(time,0,2.77)),7.18+arc*4.71,z+(portrait?Math.max(15.3,6.1/shot.aspect):10.45)+arc*3.14)
    at.set(x,2.22,z-.74)
    eye.lerp(new T.Vector3(5.4-u*4.41,portrait?39:26.3,portrait?35:26.5),pull)
    eye.lerp(new T.Vector3(1,portrait?18:12.6,portrait?41:34),homeward)
    at.lerp(new T.Vector3(0,.61,-5+homeward*21),pull)
    shot.focus=eye.distanceTo(at)+(1-pull)*1.38
    frost.position.y=-t*.33
    return valley
  }
  if(entry.id==='holiday'){
    const flip=entry.cues.at(-2)[1]
    if(t>=entry.cues.at(-1)[0])hint('Happy holidays!','','From the workshop')
    else if(t<flip){
      if(t>=entry.cues[5][0])hint('The choice is still yours.','','GitHub Copilot')
      else if(t>=entry.cues[2][0])hint('GPT-6.3 Astra',t>=entry.cues[4][0]?'Testing 3D animation and audio production.':t>=entry.cues[3][0]?'Not Fusion.':'I picked the model myself.','Behind the scenes')
      else if(t>2.56)hint('A Christmas confession','Built in the GitHub Copilot app.','Behind the scenes')
    }
    return globe(shot,t,true,flip)
  }
  const power=ease(t,0,1),level=state.lightLevel??0
  village(power)
  forest(Math.min(1,level))
  marquee(level-1)
  glass.material.color.setRGB(3.5,1.61,.76).multiplyScalar(.014+power)
  glow.intensity=28*power

  const still=reducedMotion.matches
  const sweep=still?1:ease(t,0,entry.duration-sipTail)
  // On short phones the effort dial sits higher, over the arches of the bridge.
  const compact=portrait?1-ease(shot.height,540,740):0
  const distance=portrait?Math.max(22+compact*7,18/shot.aspect-13):Math.max(20,29/shot.aspect-9)
  eye.set((portrait?2.6:4.2)*(1-sweep),portrait?5.31:4.12,distance+1.62*sweep)
  at.set(0,portrait?1.16-3.68*compact:3.18,-4)
  shot.focus=eye.z
  fall.position.y=still?0:-t*.31
  const run=travel(t)
  locomotive.position.set(1.63+run,0,5.41)
  carriage.position.set(locomotive.position.x-2.55,0,5.41)
  for(const wheel of rolling)wheel.rotation.x=-run/.242
  smoke.forEach((puff,i)=>{
    const life=(t*.68+i/smoke.length)%1
    puff.visible=!still
    puff.position.set(2.49+travel(t-life/.68)-.92*life,2.08+2.13*life,5.41)
    puff.material.opacity=.47*(1-life)
    puff.scale.setScalar(.34+life*1.92)
  })
  return hill
}
