import * as T from 'three'
import {group,part,box,ball,post,bulb,light,bake,station,lever,engine,wagon,snow,halo,pi,rand,red,gold,wood,ice,pine,trim,cream} from './world.js'
import {mountains} from './finish.js'
import {ease,mix,set,fir} from './miniatures.js'
import {globe} from './opening.js'
import {scores} from './season.js'
import {costHold,flips} from './sound.js'

function winter(){
  const setpiece=set(0x172f65,false)
  setpiece.fog=new T.FogExp2(0x254886,.013)
  const ridge=mountains(rand)
  ridge.scale.set(2.38,2.39,2.38)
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

const hill=winter()
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const fall=snow.clone()
hill.add(fall)
const height=(x,z)=>.01+Math.max(0,-z-3.3)*.704*Math.exp(-x*x/880)-1.78*ease(z,6.09,6.64)
const ground=new T.PlaneGeometry(90,80,128,110)
ground.rotateX(-pi/2)
const p=ground.attributes.position
for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  p.setY(i,height(x,z)+(.12*Math.sin(x*2+z)+.21*rand())*ease(-z,2,7))
}
ground.computeVertexNormals()
hill.add(new T.Mesh(ground,new T.MeshStandardMaterial({color:0xb9cfeb})))
for(let i=0;i<245;i++){
  const x=rand()*50-25,z=-rand()*30
  if(Math.abs(x)<11&&z>-12.8&&z<-5)continue
  const h=1.17+rand()*3.42,y=height(x,z)-.34
  part(hill,'woodland',ice,x,y,z,h,h,h,0,rand()*pi,0,'needles')
  for(let j=0;j<11;j++){
    const r=h*(.228-j*.013)
    ball(hill,0xffb636,x+r*Math.sin(j*1.96),y+h*(.16+j*.061),z+r*Math.cos(j*1.96),.042,.042,.042,'lit')
  }
}
const home=station.clone()
home.position.set(-4.76,0,.99)
home.rotation.y=.26
hill.add(home)
const handle=home.children[station.children.indexOf(lever)]
const locomotive=engine.clone(),carriage=wagon.clone()
for(const car of [locomotive,carriage]){
  hill.add(car)
  car.rotation.y=pi/2
}
for(let i=-48;i<=48;i++){
  box(hill,wood,i*.336,.064,5.41,.189,.109,1.38)
  if(i%4===0)bulb(hill,i*.336,.225,6.14,.044)
}
for(let j=-7;j<=7;j++){
  const x=j*2.37
  box(hill,wood,x,-1.19,5.58,.51,1.77,1.44)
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
  box(hill,gold,0,.162,5.41+s*.427,33,.092,.086,0,0,'brass')
  fir(hill,s*8.69,0,4.27,s<0?5.72:7.64)
  fir(hill,s*10.34,0,-1.42,6.43)
  for(let i=0;i<3;i++){
    const x=s*(2.84+3.11*i),z=-4.51-1.14*i,y=height(x,z)
    box(hill,trim,x,y+1,z,2.69,2.2,2)
    for(const n of [-1,1]){
      box(hill,ice,x+n*.77,y+2.44,z,2.02,.28,2.54,-n*.52)
      box(hill,0xffaa44,x+n*.689,y+1.19,z+1.03,.604,.884,.079,0,0,'lit')
      box(hill,wood,x+n*.689,y+1.19,z+1.09,.644,.053,.032)
      for(let j=0;j<7;j++)bulb(hill,x+n*j*.22,y+2.62-j*.124,z+1.301,.04)
    }
  }
}
light(hill,-4,4,4,24,9)
const marquee=group(hill,0,9.58,-10.2)
const bulbs=[]
// Sample a letter stencil into individual lamps. No text plate faces the camera.
function lettering(text,width,y,pixels){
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
    bulbs.push([(i-pixels/2)*size,y+(20-j)*size,rand()])
  }
}
lettering('GitHub Copilot',20.9,1.97,253)
lettering('Fusion',15.71,-1.41,136)
const lamps=new T.BufferGeometry()
lamps.setAttribute('position',new T.Float32BufferAttribute(bulbs.flatMap(([x,y])=>[x,y,-.46*y]),3))
lamps.setAttribute('seed',new T.Float32BufferAttribute(bulbs.map(b=>b[2]),1))
const filaments=new T.ShaderMaterial({
  uniforms:{on:{value:0},size:{value:1}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float seed; uniform float size,on; varying float power;
    void main(){ vec4 view=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*view; gl_PointSize=clamp(size/(-view.z),2.,130.);
      power=smoothstep(.0,.07,on-.03*seed-(position.x+10.6)*.042); }`,
  fragmentShader:`varying float power; void main(){
    float r=length(gl_PointCoord-.5);
    float beam=.6*exp(-12.*r)+1.6*(1.-smoothstep(.095,.16,r));
    gl_FragColor=vec4(vec3(2.47,.91,.12)*beam*power,1.);
  }`
})
const letters=new T.Points(lamps,filaments)
letters.onBeforeRender=(renderer,scene,camera)=>{
  filaments.uniforms.size.value=renderer.getDrawingBufferSize(new T.Vector2()).y*camera.projectionMatrix.elements[5]*.247
}
marquee.add(letters)
for(let j=-10;j<=10;j++){
  const y=height(j,-12.83)
  const h=3.8+rand()*2.79
  part(hill,'woodland',ice,j,y-.51,-12.83,h,h,h,0,rand()*pi,0,'needles')
  for(let k=0;k<13;k++)ball(hill,0xffb146,j+Math.cos(k)*.68,y+k*.24,-12.33,.034,.034,.034,'lit')
}
bake(hill)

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
  const pull=ease(t,.64,3.9)
  handle.rotation.z=mix(.66,-.69,ease(t,.17,.78))
  filaments.uniforms.on.value=ease(t,1.97,4.41)
  fall.position.y=-t*.31
  locomotive.position.set(10.34-u*13.15,0,5.41)
  carriage.position.set(locomotive.position.x+2.55,0,5.41)
  const sweep=reducedMotion.matches?1:ease(t,2.58,entry.duration-1.38)
  const angle=(portrait?-.39:-.52)*(1-sweep)
  const radius=portrait?Math.max(41.5,18.9/shot.aspect):Math.max(30,36/shot.aspect)
  const distance=radius*(1+.19*(1-sweep))
  const aim=mix(5.63,portrait?6.17:5.12,sweep)
  eye.set(mix(-2.81,distance*Math.sin(angle),pull),mix(2.56,7.96-3.65*sweep,pull),
    mix(portrait?6.9:5.92,-10.2+distance*Math.cos(angle),pull))
  at.set(mix(portrait?-3.93:-3.54,0,pull),mix(1.91,aim,pull),mix(3.43,-10.2,pull))
  shot.focus=eye.distanceTo(at)*(1-.151*pull)
  return hill
}
