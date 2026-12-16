import * as T from 'three'
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js'
import {fir,mountains} from './finish.js'

export const scene = new T.Scene()
scene.background = new T.Color(0x243d77)
scene.fog = new T.FogExp2(0x365495, .025)
scene.add(new T.HemisphereLight(0x8bb3ff, 0xab6b61, .79))
const moon = new T.DirectionalLight(0x82abff, 1.46)
moon.position.set(-8, 14, -10)
scene.add(moon)
const sun = new T.DirectionalLight(0xffd39c, .87)
sun.position.set(7, 9, 4)
sun.castShadow = true
Object.assign(sun.shadow.camera, {left:-15, right:15, top:15, bottom:-15, near:.1, far:45})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias = .025
scene.add(sun)

let seed = 2412
const rand = () => (seed = seed*16807 % 2147483647) / 2147483647
const pi = Math.PI, V = T.Vector3
const wood=0x603021, trim=0xa5592e, gold=0xe7a643, red=0xac1225, pine=0x11443e
const ice=0xe3edff, iron=0x22202b, teal=0x086069, cream=0xfff2d4
const shapes = {
  box:new T.BoxGeometry(), ball:new T.SphereGeometry(1,14,10),small:new T.IcosahedronGeometry(1,0),
  bead:new T.SphereGeometry(1,7,4),
  round:new RoundedBoxGeometry(1,1,1,1,.045),
  fir:fir(rand,true),woodland:fir(rand,false),
  post:new T.CylinderGeometry(1,1,1,20), cone:new T.ConeGeometry(1,1,12),
  ring:new T.TorusGeometry(1,.12,8,28)
}
const paints = {
  matte:new T.MeshStandardMaterial({roughness:.79}),
  brass:new T.MeshStandardMaterial({metalness:.76,roughness:.23,envMapIntensity:2.4}),
  enamel:new T.MeshStandardMaterial({metalness:.24,roughness:.27,envMapIntensity:1.23}),
  needles:new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true}),
  lit:new T.MeshBasicMaterial({color:new T.Color(3.5,1.61,.76)})
}
// Slightly uneven pigment across the turned wood and snow.
paints.matte.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 grain;\n'+shader.vertexShader.replace('#include <project_vertex>',
    `#include <project_vertex>
    grain=(instanceMatrix*vec4(transformed,1.)).xyz;`)
  shader.fragmentShader=`varying vec3 grain;
    float speck(vec2 v){ return fract(52.982*fract(dot(v,vec2(.06711,.005837)))); }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 st=vec2(grain.x+grain.z*.78,grain.y+grain.z*.14);
    float v=sin(st.x*85.+3.*sin(4.*st.y+st.x*5.)+sin(12.*st.y+st.x*6.));
    float fleck=speck(floor(st*155.));
    float wood=smoothstep(.02,.16,diffuseColor.r-diffuseColor.b);
    diffuseColor.rgb*=.93+.29*(fleck-.5)+.11*v*wood;`)
}
const batches = new Map()
function group(parent,x=0,y=0,z=0,turn=0) {
  const g=new T.Group()
  g.position.set(x,y,z)
  g.rotation.y=turn
  parent.add(g)
  return g
}
// Batch repeated parts in each movable assembly's own coordinates.
function part(g,type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,finish='matte') {
  if(!batches.has(g)) batches.set(g,{})
  const batch=batches.get(g)
  const key=type+finish
  batch[key]??={type,finish,items:[]}
  const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  batch[key].items.push([new T.Matrix4().compose(new V(x,y,z),q,new V(w,h,d)),new T.Color(color)])
}
function box(g,c,x,y,z,w,h,d,rz=0,ry=0,finish) {
  part(g,g!==land && Math.min(w,h,d)>.09?'round':'box',c,x,y,z,w,h,d,0,ry,rz,finish)
}
function ball(g,c,x,y,z,r,h=r,d=r,finish) {
  part(g,r<.066?'small':'ball',c,x,y,z,r,h,d,0,0,0,finish)
}
function post(g,c,x,y,z,r,h,rx=0,rz=0) {
  part(g,'post',c,x,y,z,r,h,r,rx,0,rz,c===gold?'brass':c===red||c===iron?'enamel':'matte')
}
function ring(g,c,x,y,z,r,rx=0,ry=0) {
  part(g,'ring',c,x,y,z,r,r,r,rx,ry,0,'brass')
}
function light(g,x,y,z,intensity,range,color=0xff9036) {
  const l=new T.PointLight(color,intensity,range)
  l.position.set(x,y,z)
  g.add(l)
  return l
}
const dots=[]
function bulb(g,x,y,z,r=.045,c=0xffdf89) {
  ball(g,c,x,y,z,r,r,r,'lit')
  dots.push([g,new V(x,y,z),r*10,c])
}
function glowCloud(items) {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(items.flatMap(i=>i[1].toArray()),3))
  geo.setAttribute('size',new T.Float32BufferAttribute(items.map(i=>i[2]),1))
  geo.setAttribute('tint',new T.Float32BufferAttribute(items.flatMap(i=>new T.Color(i[3]).toArray()),3))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{pixels:{value:1}},
    vertexShader:`attribute float size; attribute vec3 tint; varying vec3 col; uniform float pixels;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(size*pixels/-p.z,1.,320.); col=tint*(1.-smoothstep(8.,44.,-p.z));}`,
    fragmentShader:`varying vec3 col; void main(){float a=max(0.,1.-2.*length(gl_PointCoord-.5));
      gl_FragColor=vec4(col,a*a*a*1.04);}`
  })
  const cloud=new T.Points(geo,mat)
  cloud.onBeforeRender=(renderer,scene,camera)=>{
    mat.uniforms.pixels.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5
  }
  return cloud
}

const land=group(scene)
box(land,0x96b1db,0,-.52,0,130,.6,130)
const dot=document.createElement('canvas')
dot.width=dot.height=128
const pen=dot.getContext('2d'),wash=pen.createRadialGradient(64,64,0,64,64,64)
wash.addColorStop(0,'white')
wash.addColorStop(1,'transparent')
pen.fillStyle=wash
pen.fillRect(0,0,128,128)
const halo=new T.CanvasTexture(dot)
const pools=[]
function pool(x,z,r,lit=false){
  pools.push({x,z,r,lit})
}
function tree(x,z,h,lit=false) {
  pool(x,z,h*.4)
  post(land,wood,x,h*.36,z,h*.028,h*.72)
  part(land,lit?'fir':'woodland',0xffffff,x,0,z,h,h,h,0,rand()*6,0,'needles')
  part(land,'cone',0x0a3029,x,h*.537,z,h*.193,h*.915,h*.193)
  if(lit) {
    for(let k=0;k<108;k++){
      const t=k/108,a=t*36,r=h*(.26-.207*t)
      const y=h*(.135+t*.777)+.06*Math.sin(3*a)
      bulb(land,x+r*Math.cos(a),y,z+r*Math.sin(a),.017+rand()*.02,k%5?0xffc45a:0xff5318)
      if(!(k%6))ball(land,k%4?red:gold,x+r*Math.cos(a),y-.103,z+r*Math.sin(a),.067,.077,.067,'enamel')
    }
    for(let j=0;j<5;j++){
      const a=j*2*pi/5
      part(land,'cone',0xffe78b,x-.12*Math.sin(a),h*1.05+.12*Math.cos(a),z,.081,.258,.081,0,0,a,'lit')
    }
    bulb(land,x,h*1.05,z,.085)
  }
}
const ridge=mountains(rand)
const peaks=ridge.geometry.attributes.position
for(let i=0;i<peaks.count;i++){
  const z=peaks.getZ(i)
  if(z>15)peaks.setZ(i,z+24*T.MathUtils.smoothstep(z,15,23))
}
ridge.geometry.computeVertexNormals()
scene.add(ridge)
for(let i=0;i<165;i++){
  const a=rand()*pi*2,r=16+rand()*18
  if(Math.cos(a)<.87 || r>24)tree(r*Math.sin(a),r*Math.cos(a),2+rand()*7)
}
for(const s of [-1,1]){
  for(let i=0;i<13;i++){
    const x=8.42*s,z=i*.82-8.6
    box(land,wood,x,.39,z,.145,.855,.159)
    ball(land,ice,x,.827,z,.143,.065,.145)
    for(const h of [.31,.621]){
      box(land,trim,x-s*.081,h,z+.41,.09,.128,.836)
      box(land,ice,x-s*.081,h+.08,z+.41,.127,.055,.84)
      ball(land,iron,x-s*.143,h,z,.027)
    }
  }
}
for(let i=-3;i<=3;i++){
  const x=i*4.6
  box(land,0x5a4b49,x,3.53,-15,4.62,.88,1.15)
  box(land,ice,x,4,-15,4.62,.19,1.27)
  box(land,0x5a4b49,x+2.3,1.59,-15,1.028,3.27,1.16)
  for(let k=0;k<17;k++){
    const a=pi*(k+.5)/17
    box(land,k%3?0x756464:0x877770,x+2*Math.cos(a),1.26+2*Math.sin(a),-15,.52,.426,1.24,a)
  }
  for(let k=0;k<6;k++){
    box(land,iron,x+k*.767-2.3,4.31,-14.58,.049,.51,.05)
    bulb(land,x+k*.767-2.3,4.57,-14.58,.057)
  }
  box(land,wood,x,4.51,-14.58,4.62,.059,.062)
}
for(const t of [[-6.8,4,5.9],[-7,0,3.2],[5,3,4.8],[5.6,2,2.8],[7,10,2.8],
  [-4,9,3.5],[-10,-8,5],[10,-7,4.6],[0,-8,4.1],[1.9,-11,3.4],[-2,-12,5.7],
  [-9,-3,3], [8,-2,3.7], [8,7,5],[-6,9,5]]) tree(...t,true)

function parcel(g,x,y,z,s,c=red) {
  box(g,c,x,y+s*.45,z,s,s*.9,s,0,0,'enamel')
  box(g,c,x,y+s*.86,z,s*1.05,s*.16,s*1.05)
  for(const a of [0,pi/2]) box(g,gold,x,y+s*.48,z,s*.14,s*.97,s*1.06,0,a,'brass')
  for(const side of [-1,1]) part(g,'ring',gold,x+side*s*.14,y+s*1.06,z,s*.155,s*.095,s*.2,0,0,side*.48,'brass')
}
export function football(g,x,y,z,r){
  const b=group(g,x,y,z)
  b.scale.setScalar(r)
  const skin=new T.Mesh(new T.SphereGeometry(1,32,20),new T.MeshStandardMaterial({color:0xfff7e2,roughness:.51}))
  b.add(skin)
  const face=new T.CircleGeometry(.305,5)
  const mat=new T.MeshStandardMaterial({color:iron})
  const dir=new T.IcosahedronGeometry(1).attributes.position
  const used=new Set()
  for(let i=0;i<dir.count;i++){
    const p=new T.Vector3().fromBufferAttribute(dir,i)
    if(used.has(p.toArray().join()))continue
    used.add(p.toArray().join())
    const patch=new T.Mesh(face,mat)
    patch.position.copy(p).multiplyScalar(1.003)
    patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),p)
    b.add(patch)
  }
  return b
}
// One hinged miniature throughout the journey. The twin stripes read even at train scale.
export function simulatorParcel(parent,x,y,z,size){
  const base=group(parent,x,y,z),lid=group(base,0,.86,-.5)
  base.scale.setScalar(size)
  const paper=0x432291,ribbon=0x00e8e1
  box(base,gold,0,.046,0,1,.09,1)
  box(lid,paper,0,0,.5,1.065,.145,1.065,0,0,'enamel')
  box(lid,cream,0,-.073,.5,.87,.016,.87)
  for(const a of [0,pi/2]){
    for(const s of [-1,1]){
      const side=group(base,0,0,0,a+(s<0?pi:0))
      box(side,paper,0,.424,.462,1,.763,.076,0,0,'enamel')
      box(side,cream,0,.44,.503,.304,.72,.012)
      box(side,ribbon,0,.44,.513,.221,.72,.014,0,0,'lit')
      box(side,gold,0,.774,.505,1,.032,.026)
    }
    box(lid,cream,0,.018,.5,.309,.151,1.08,0,a)
    box(lid,ribbon,0,.023,.5,.223,.156,1.085,0,a,'lit')
  }
  for(const s of [-1,1]){
    part(lid,'ring',ribbon,s*.188,.241,.5,.206,.112,.38,0,0,s*.44,'lit')
    part(lid,'ring',cream,s*.188,.241,.52,.222,.13,.17,0,0,s*.44)
  }
  ball(lid,gold,0,.224,.5,.116,.106,.125,'brass')
  const leather=football(base,0,.448,0,.38)
  return {box:base,lid,leather}
}
function windowPane(g,x,y,z,w,h) {
  box(g,wood,x,y,z,w+.2,h+.22,.15)
  box(g,0xffaa47,x,y,z+.09,w,h,.06,0,0,'lit')
  box(g,trim,x,y,z+.15,w,.058,.06)
  box(g,trim,x,y,z+.15,.054,h,.06)
  for(const s of [-1,1]){
    box(g,wood,x+s*w*.45,y,z+.133,.044,h,.1)
    box(g,wood,x,y+s*h*.287,z+.145,w,.037,.08)
    box(g,trim,x+s*w*.67,y,z+.039,.103,h+.213,.171)
  }
  box(g,wood,x,y-h/2-.09,z+.096,w+.374,.129,.32)
  box(g,ice,x,y+h/2+.13,z+.06,w+.33,.12,.29)
  bulb(g,x,y,z+.16,.107)
}
function chalet(g,c,w,h,d) {
  pool(g.position.x,g.position.z,w*.9)
  box(g,c,0,h/2,0,w,h,d)
  for(let x=-w/2;x<=w/2+.01;x+=.26) box(g,c,x,h/2,d/2,.215,h,.074)
  for(const s of [-1,1]){
    box(g,wood,s*(w/2-.08),h/2,d/2,.19,h,.28)
    const a=-s*.6
    box(g,wood,s*w*.26,h+w*.14,0,w*.69,.26,d+.88,a)
    box(g,ice,s*w*.26,h+w*.14+.18,0,w*.7,.22,d+.96,a)
    for(let i=0;i<16;i++){
      const x=s*w*.035*i,y=h+w*.31-Math.abs(x)*.68
      ball(g,ice,x,y+.17,d/2+.42,.227,.058+rand()*.109,.13+rand()*.105)
      if(i%2===0) part(g,'cone',ice,x,y+.004,d/2+.543,.046,.12+rand()*.29,.046,pi)
      bulb(g,x,y-.21,d/2+.46,.033)
    }
  }
  for(let j=0;j<14;j++){
    const wj=w*(1-j/14)
    box(g,c,0,h+(j+.5)*w*.023,0,wj,w*.024,d)
  }
  box(g,trim,0,h-.05,d/2+.1,w,.17,.2)
  for(const s of [-1,1]){
    box(g,wood,s*w*.254,h+w*.111,d/2+.373,w*.673,.148,.207,-s*.6)
    for(let j=1;j<8;j++){
      const x=s*w*.055*j
      box(g,trim,x,h+w*(.153-j*.018),d/2+.045,.057,w*(.31-j*.036),.083)
    }
  }
  for(let k=0;k<13;k++)box(g,k%2?0x7b3c30:0x944734,-w*.3,h+k*.134,-.4,.53,.121,.6)
  box(g,ice,-w*.3,h+1.75,-.4,.64,.16,.7)
  for(let j=0;j<41;j++){
    const x=w*(j/40-.5),y=h-.21+.143*Math.cos(j*pi/10)+(w>4.5?.7*Math.exp(-x*x*1.5):0)
    ball(g,pine,x,y,d/2+.26,.13,.128,.117)
    if(j%3===0)ball(g,red,x,y,d/2+.37,.075)
    else bulb(g,x,y,d/2+.373,.032)
  }
}
for(let i=0;i<19;i++){
  const g=group(scene,Math.cos(i*2.4)*19,0,Math.sin(i*2.4)*19,pi/2-i*2.4+pi)
  if(g.position.z>15)continue
  if(g.position.z< -14){
    g.position.y=4.1
    g.position.z=-15
    g.rotation.y=0
  }
  chalet(g,[trim,red,pine][i%3],3,2+rand(),2.5)
  for(const s of [-1,1]) windowPane(g,s*.72,1.18,1.28,.75,1.1)
}
function clock(g,x,y,z,r){
  post(g,wood,x,y,z,r*1.13,.16,pi/2)
  part(g,'post',0xffda91,x,y,z+.09,r,.04,r,pi/2,0,0,'lit')
  ring(g,gold,x,y,z+.15,r)
  for(let j=0;j<12;j++){
    const a=j*pi/6
    box(g,wood,x+Math.sin(a)*r*.77,y+Math.cos(a)*r*.77,z+.13,.035,.095,.04,-a)
  }
  box(g,iron,x,y+r*.31,z+.15,.045,r*.65,.04)
  box(g,iron,x-r*.12,y+r*.2,z+.16,.052,r*.52,.04,.55)
}
const station=group(scene,-4.24,0,3.9,.57)
chalet(station,0x932421,4.35,2.65,1.65)
box(station,wood,0,.17,1.57,4.7,.38,2.4)
for(let i=0;i<18;i++) box(station,trim,i*.253-2.15,.385,1.72,.243,.09,2)
for(const s of [-1,1]){
  windowPane(station,s*1.32,1.71,.9,.88,1.46)
  box(station,wood,s*2.09,2.67,1.49,.18,.21,1.64)
  post(station,wood,s*2.09,2.37,2.15,.022,.59)
  box(station,0xffb948,s*2.09,2.09,2.15,.22,.34,.22,0,0,'lit')
  for(const y of [1.9,2.27])post(station,gold,s*2.09,y,2.15,.18,.066)
  bulb(station,s*2.09,2.08,2.28,.124)
  for(let j=0;j<4;j++) parcel(station,s*(1.1+rand()*.71),.44,1.3+rand(),.35+rand()*.33,[teal,red,gold][j%3])
}
box(station,red,0,3.98,0,1.48,2.15,1.5)
for(const s of [-1,1]){
  box(station,wood,s*.694,4.25,.778,.11,1.41,.12)
  box(station,trim,s*1.72,2.16,1.39,.147,1.21,.155,-s*.62)
  for(let i=0;i<3;i++){
    const y=.48+i*.51
    box(station,wood,s*1.62,y,1.34,.87,.078,.51)
    for(let j=0;j<2;j++)parcel(station,s*(1.45+j*.37),y+.041,1.34,.28+rand()*.079,[red,gold,teal][(i+j)%3])
  }
}
clock(station,0,4.33,.83,.52)
for(const [y,r,h,c] of [[5.03,1.25,.22,ice],[5.68,1.25,1.3,teal],[6.38,.12,.24,gold]])
  part(station,'cone',c,0,y,0,r,h,r,0,pi/4)
light(station,0,2.9,3.25,5,5)
light(station,-1.93,1.59,2.36,2,3)
pool(-2.6,6.25,2.54,true)
const santa=group(station,-.39,.44,1.91)
export const arms=[]
for(let i=0;i<24;i++){
  const x=-2.21+i*.193
  const y=.36-.068*Math.cos(i*.54)
  ball(station,pine,x,y,2.77,.161,.11,.151)
  if(i%4===1)ball(station,red,x,y,2.91,.077)
  else bulb(station,x,y,2.924,.031)
}
ball(santa,red,0,.74,0,.66,.8,.51)
post(santa,iron,0,.55,0,.61,.16)
box(santa,gold,0,.55,.61,.25,.19,.045)
box(santa,iron,0,.55,.64,.17,.118,.021)
const neck=group(santa,0,1.32,0)
neck.name='neck'
const head=group(neck,0,-1.32,0)
const eyes=group(head)
eyes.name='eyes'
ball(head,0xffb17d,0,1.59,0,.475,.48,.44)
for(let j=-5;j<=5;j++){
  const u=j/5
  ball(head,cream,.38*u,1.11+u*u*.36,.42-.14*u*u,.138,.31,.175)
}
for(const s of [-1,1]){
  ball(eyes,iron,s*.18,1.69,.41,.043,.061,.037)
  ball(eyes,cream,s*.18+.009,1.709,.447,.012)
  ring(head,gold,s*.182,1.655,.458,.112)
  ball(head,cream,s*.194,1.8,.41,.11,.039,.046)
  ball(head,cream,s*.14,1.432,.57,.179,.083,.083)
  ball(head,0xe2725c,s*.294,1.54,.328,.088)
  const arm=group(santa,s*.581,1.15,.11)
  arms.push(arm)
  ball(arm,red,0,-.15,0,.22,.39,.24)
  ball(arm,cream,s*.029,-.24,.24,.206)
  ball(arm,0x096052,s*.039,-.22,.39,.167)
  ball(santa,iron,s*.26,.082,.158,.193,.135,.295)
  for(let i=0;i<17;i++){
    const u=rand(),v=rand()
    ball(head,cream,s*(.37*u+.024),1.006+.318*v+.15*u,.568-.124*u,.055,.104,.038)
  }
}
ball(head,0xff9561,0,1.56,.513,.117)
ball(head,red,0,1.97,0,.49,.42,.47)
ball(head,red,-.33,2.14,0,.31,.19,.23)
ball(head,cream,-.62,2.02,0,.145)
for(let i=0;i<20;i++) ball(head,cream,.45*Math.sin(i*pi/10),1.91,.416*Math.cos(i*pi/10),.105)
box(station,wood,.85,.84,2.46,1.4,.84,.56)
box(station,trim,.85,1.3,2.46,1.56,.125,.69)
box(station,gold,.85,1.42,2.48,.86,.136,.44)
for(const s of [-1,1]){
  ring(station,gold,.85+s*.44,1.01,2.75,.135)
  ball(station,s===1?0x22baff:0xffbe28,.85+s*.44,1.01,2.76,.113,.113,.058,'lit')
  for(const b of [-1,1])post(station,iron,.85+s*.351,1.504,2.48+b*.138,.044,.061)
}
post(station,gold,.85,1.52,2.52,.22,.4,pi/2)
export const lever=group(station,.85,1.52,2.53)
post(lever,gold,0,.37,0,.057,.78)
ball(lever,gold,0,.8,0,.167,.167,.167,'brass')
export const workshopLights=[]
for(const s of [-1,1]){
  const g=group(scene,s*6,0,-11.6)
  chalet(g,s<0?0xef9622:0x1765a0,5,3.48,3.5)
  const paint=s<0?0xffc127:0x2376ab
  for(let j=-9;j<=9;j++)box(g,paint,j*.249,1.63,1.805,.236,3.22,.072)
  for(const a of [-1,1]){
    for(let j=0;j<11;j++)box(g,s<0?0xd87712:0x155086,a*2.5,1.73,j*.315-1.57,.087,3.46,.297)
    const wall=group(g,a*2.5,0,0,a*pi/2)
    for(const x of [-.8,.8])windowPane(wall,x,1.73,.059,.77,1.47)
    box(g,paint,a*2.33,1.74,1.88,.188,3.33,.18)
    box(g,paint,a*1.28,3.923,2.066,3.012,.114,.139,-a*.6)
    for(let k=0;k<3;k++)box(g,wood,a*2.51,.22+k*1.53,0,.165,.122,3.62)
  }
  box(g,wood,0,1.38,1.81,2.32,2.83,.18)
  box(g,0x23141a,0,1.28,1.923,1.94,2.56,.06)
  for(const a of [-1,1]){
    box(g,trim,a*1.04,1.34,1.99,.126,2.71,.152)
    for(let j=0;j<9;j++)bulb(g,a*1.05,.24+j*.298,2.113,.043)
  }
  for(const a of [-1,1]){
    windowPane(g,a*1.75,1.61,1.82,.72,1.39)
    for(let i=0;i<4;i++){
      const x=a*(1.43+.661*(i%2)),z=2.45+Math.floor(i/2)*.76
      const size=.47+rand()*.18
      parcel(g,x,0,z,size,[red,teal,gold][i%3])
      if(i===1)parcel(g,x,size*.966,z,.39,red)
      pool(x+s*6,z-11.6,.8)
    }
  }
  const badge=group(g,0,3.53,2.18)
  post(badge,0x211623,0,0,0,.927,.2,pi/2)
  ring(badge,gold,0,0,.117,.865)
  if(s<0){
    const bolt=new T.Shape([[-.08,.68],[.38,.68],[.02,.12],[.41,.12],[-.27,-.73],[-.09,-.12],[-.44,-.12]].map(([x,y])=>new T.Vector2(x,y)))
    const flash=new T.Mesh(new T.ShapeGeometry(bolt),new T.MeshBasicMaterial({color:0xffd33e,side:T.DoubleSide}))
    flash.position.z=.14
    badge.add(flash)
  }else{
    ball(badge,0xffed91,0,.084,.15,.369,.37,.065,'lit')
    box(badge,0xffed91,0,-.212,.15,.386,.262,.064,0,0,'lit')
    for(let j=0;j<2;j++)box(badge,0xacf0ff,0,-.448-j*.135,.15,.377-j*.092,.079,.064,0,0,'lit')
    for(let j=-2;j<=2;j++){
      const a=j*.82
      box(badge,0xffe886,.585*Math.sin(a),.084+.585*Math.cos(a),.15,.073,.192,.05,-a,0,'lit')
    }
  }
  workshopLights.push(light(g,0,2.6,3.65,15,7,s<0?0xffcb59:0x7edbff))
  pool(s*6,-8.65,3.3,true)
}

// Arc length is shared by track construction, wheel rotation and both cars.
export const paths=[-1,1].map(s=>{
  const curve=new T.CurvePath()
  curve.add(new T.LineCurve3(new V(0,0,14),new V(0,0,1)))
  curve.add(new T.CubicBezierCurve3(new V(0,0,1),new V(0,0,-3),new V(6*s,0,-4),new V(6*s,0,-8)))
  curve.add(new T.LineCurve3(new V(6*s,0,-8),new V(6*s,0,-9.7)))
  return curve
})
export function pose(g,path,d) {
  const p=path.getPoint(d/path.getLength()),t=path.getTangent(d/path.getLength())
  g.position.copy(p)
  g.rotation.y=Math.atan2(-t.x,-t.z)
}
export const signals=[]
paths.forEach((path,i)=>{
  const end=path.getLength()
  const signal=group(scene)
  signals.push(signal)
  for(let d=i?13:0;d<end;d+=.19){
    const p=path.getPoint(d/end),t=path.getTangent(d/end),a=Math.atan2(-t.x,-t.z)
    if(Math.round(d/.19)%2===0) box(land,wood,p.x,.035,p.z,1.35,.105,.214,0,a)
    for(const s of [-1,1]){
      const x=p.x+s*.433*Math.cos(a),z=p.z-s*.433*Math.sin(a)
      box(land,0x6f5143,x,.137,z,.085,.11,.219,0,a,'brass')
      box(land,0xf6c988,x,.2,z,.061,.025,.219,0,a,'brass')
      if(Math.round(d/.19)%2===0)ball(land,iron,x+.085*s*Math.cos(a),.112,z-.085*s*Math.sin(a),.033)
      if(d>14 && Math.floor(d/.19)%4===0)
        ball(signal,i?0x43e4ff:0xffbb20,x,.243,z,.061,.052,.061,'lit')
    }
    if(Math.round(d/.19)%3===0)pool(p.x,p.z,1.28)
  }
})
for(const [x,z] of [[-1.12,.56],[1.12,.56],[-4.8,-2],[4.8,-2],[-7.43,-6.7],[7.43,-6.7],[2.49,6.22],[-2.33,8]]){
  pool(x,z,1.72,true)
  pool(x,z,.83)
  for(let j=0;j<8;j++){
    const a=j*pi/4
    ball(land,0xd4e1ff,x+.212*Math.cos(a),.032,z+.212*Math.sin(a),.152,.045+rand()*.065,.142)
  }
  post(land,iron,x,.74,z,.065,1.5)
  for(const [r,y,h] of [[.176,.109,.221],[.113,.29,.166],[.096,1.31,.12]])
    post(land,iron,x,y,z,r,h)
  for(const y of [.36,1.31])post(land,gold,x,y,z,.114,.044)
  post(land,gold,x,1.42,z,.2,.11)
  box(land,0xffcc60,x,1.66,z,.27,.4,.27,0,0,'lit')
  part(land,'cone',iron,x,1.98,z,.316,.276,.316)
  ball(land,ice,x,2.08,z,.165,.12,.165)
  bulb(land,x,1.65,z+.16,.115)
  for(const a of [-1,1])for(const b of [-1,1])post(land,iron,x+a*.137,1.66,z+b*.137,.022,.44)
}
// Bake lamp spill, contact shade and cuttings into one continuous snowfield.
const ground=new T.PlaneGeometry(42,42,242,242).rotateX(-pi/2)
const points=ground.attributes.position,pigment=[]
for(let i=0;i<points.count;i++){
  const x=points.getX(i),z=points.getZ(i)
  let shadow=1,glow=0,drift=1
  for(const p of pools){
    if(Math.abs(x-p.x)>p.r || Math.abs(z-p.z)>p.r)continue
    const dist=Math.hypot(p.x-x,p.z-z)/p.r
    if(dist>=1)continue
    if(p.lit)glow+=(1-dist)**2
    else {
      shadow*=1-.77*(1-dist)**2
      drift=Math.min(drift,T.MathUtils.smoothstep(dist,.49,.98))
    }
  }
  const h=.135+.08*Math.sin(2.7*x+z)*Math.sin(2*z-x)+.06*Math.sin(4*z+Math.sin(x*3))+.069*rand()
  points.setY(i,-.025+drift*h)
  const c=new T.Color(0xaecafa).multiplyScalar(shadow*(.93+rand()*.12))
  pigment.push(c.r+glow*3.9,c.g+glow*1.6,c.b+glow*.36)
}
ground.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
ground.computeVertexNormals()
const field=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,roughness:.88}))
field.receiveShadow=true
scene.add(field)
export const engine=group(scene), wagon=group(scene)
export const wheels=[]
for(const car of [engine,wagon]){
  const shade=new T.Mesh(new T.PlaneGeometry(2.5,4.6),new T.MeshBasicMaterial({
    color:0x080810,map:halo,transparent:true,opacity:.87,depthWrite:false
  }))
  shade.rotation.x=-pi/2
  shade.position.y=.116
  car.add(shade)
  box(car,iron,0,.59,0,1.19,.19,2.35)
  box(car,gold,0,.71,0,1.22,.056,2.38)
  for(const s of [-1,1]){
    for(const z of car===engine?[-.81,-.24,.33,.88]:[-.78,.78]){
      const w=group(car,s*.47,.443,z)
      wheels.push(w)
      post(w,iron,0,0,0,.242,.152,0,pi/2)
      ring(w,gold,s*.086,0,0,.212,0,pi/2)
      for(let j=0;j<4;j++) part(w,'box',red,s*.092,0,0,.034,.4,.041,j*pi/4)
      post(w,gold,s*.123,0,0,.07,.051,0,pi/2)
    }
  }
}
post(engine,red,0,1.146,-.34,.406,1.61,pi/2)
for(const z of [-1.16,-.88,-.39,.12,.434]) ring(engine,gold,0,1.146,z,.403)
post(engine,iron,0,1.146,-1.13,.405,.23,pi/2)
post(engine,gold,0,1.146,-1.29,.228,.127,pi/2)
ball(engine,0xffefac,0,1.146,-1.37,.158,.158,.09,'lit')
engine.add(glowCloud([[null,new V(0,1.146,-1.48),2,0xffb138]]))
light(engine,0,1.15,-1.72,4.6,3.6)
post(engine,iron,0,1.77,-.858,.157,.53)
post(engine,gold,0,2.04,-.858,.204,.067)
post(engine,gold,0,1.605,-.192,.172,.3)
ball(engine,gold,0,1.765,-.192,.17,.094,.17)
box(engine,red,0,1.284,.76,1.1,1.13,.856,0,0,'enamel')
box(engine,iron,0,1.91,.76,1.35,.132,1.138)
box(engine,ice,0,1.996,.76,1.28,.068,1.098)
for(const s of [-1,1]){
  post(engine,gold,s*.407,1.198,-.353,.021,1.564,pi/2)
  post(engine,iron,s*.48,.906,-.354,.074,1.57,pi/2)
  box(engine,gold,s*.625,.416,-.1,.062,.071,1.68)
  for(let i=0;i<8;i++){
    ball(engine,gold,s*.565,.819,.421+i*.091,.018)
    box(wagon,teal,s*.642,1,-.95+i*.27,.044,.484,.25,0,0,'enamel')
  }
  box(engine,0xffbf58,s*.556,1.53,.76,.021,.473,.54,0,0,'lit')
  box(engine,gold,s*.577,1.53,.76,.042,.51,.05)
  box(engine,0xffbc54,s*.245,1.5,1.197,.36,.48,.04,0,0,'lit')
  box(engine,gold,s*.572,1.11,.76,.04,.047,.83)
  box(wagon,teal,s*.578,1,0,.117,.57,2.2)
  box(wagon,gold,s*.578,1.31,0,.143,.063,2.24)
  box(wagon,teal,0,1,s*1.047,1.1,.57,.127)
  for(let j=-2;j<=2;j++){
    box(wagon,gold,s*.67,1,j*.491,.046,.54,.053)
    for(const y of [.825,1.185])ball(wagon,gold,s*.697,y,j*.491,.026)
  }
}
const freightBox=group(wagon)
freightBox.name='freight'
parcel(freightBox,0,1.06,0,1.23)
for(const s of [-1,1]){
  for(let j=-3;j<=3;j++)for(let k=0;k<4;k++){
    if(j===0 || (j+k)%2===0) continue
    const y=1.437+.173*k
    for(const a of [-.785,.785]){
      box(freightBox,gold,j*.158,y,s*.618,.013,.083,.012,a)
      part(freightBox,'box',gold,s*.618,y,j*.158,.012,.083,.013,a)
    }
  }
}
export const steam=Array.from({length:12},()=>{
  const p=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xfff8ee,transparent:true,depthWrite:false}))
  scene.add(p)
  return p
})

// Reverse angle beyond the end of the platform. Keep the entire switchback
// in one assembly so its many wagons share a handful of draw calls.
export const queue=group(scene)
export const parcels=[]
queue.visible=false
const slope=.39
const height=z=>Math.max(0,z-7.6)*slope
const hill=new T.PlaneGeometry(43,34,151,144).rotateX(-pi/2).translate(0,0,24.6)
const hp=hill.attributes.position
const stops=[[0,7.5],[.27,9.08],[2.3,10.42],[5.45,11.4],[6.91,13.4],
  [5,15.3],[-4.4,16.4],[-6.7,18.25],[-4.8,20.2],[5,21.4],[7.1,23.35],
  [4.5,25.23],[-5.8,26.12],[-7.75,28.13],[-5.3,30.18],[6.4,31.5],[9.15,33.52],
  [6,35.62],[-7,37.12],[-11.7,39.48]]
const line=new T.CatmullRomCurve3(stops.map(([x,z])=>new V(x,height(z),z)))
line.arcLengthDivisions=1500
const length=line.getLength()
const samples=line.getSpacedPoints(Math.ceil(length*3))
const hillColors=[]
for(let i=0;i<hp.count;i++){
  const x=hp.getX(i),z=hp.getZ(i)
  let gap=2
  for(const p of samples)if(Math.abs(p.z-z)<2)gap=Math.min(gap,Math.hypot(p.x-x,p.z-z))
  const edge=T.MathUtils.smoothstep(gap,.45,1.94)
  hp.setY(i,height(z)-.058+edge*(.21+.094*Math.sin(x*3+z)+rand()*.092))
  hillColors.push(...new T.Color(0xc3ddff).multiplyScalar(.34+.61*edge+.06*rand()).toArray())
}
hill.setAttribute('color',new T.Float32BufferAttribute(hillColors,3))
hill.computeVertexNormals()
queue.add(new T.Mesh(hill,new T.MeshStandardMaterial({vertexColors:true})))
const freight=group(queue)
const cargo={}
batches.set(freight,cargo)
function mount(d,build){
  const t=d/length,p=line.getPointAt(t),v=line.getTangentAt(t)
  const local=new T.Object3D()
  local.position.copy(p)
  local.rotation.set(-Math.asin(v.y),Math.atan2(v.x,v.z),0,'YXZ')
  local.updateMatrix()
  build(local)
  for(const {items,type,finish} of Object.values(batches.get(local))){
    const key=type+finish
    cargo[key]??={type,finish,items:[]}
    for(const [m,c] of items)cargo[key].items.push([m.premultiply(local.matrix),c])
  }
  batches.delete(local)
}
for(let d=0;d<length;d+=.37)mount(d,g=>{
  box(g,wood,0,.044,0,1.36,.11,.22)
  for(const s of [-1,1])box(g,gold,s*.431,.147,0,.081,.115,.418,0,0,'brass')
})
const wrapping=[0xd62b22,0x006856,0xbd102e,0xe9962c,0xad1424,0x1a6576,0xe33616]
for(let i=0;1.26+i*2.12<length;i++)mount(1.26+i*2.12,g=>{
  parcels.push(new V(0,1.95,0).applyMatrix4(g.matrix))
  box(g,iron,0,.53,0,1.1,.18,2.12)
  box(g,teal,0,.788,0,1.24,.49,1.87)
  box(g,gold,0,1.04,0,1.31,.059,1.96)
  for(const s of [-1,1]){
    for(const z of [-.81,.81])ball(g,0xffc454,s*.642,.866,z,.046,.046,.046,'lit')
    for(const z of [-.6,.6]){
      post(g,iron,s*.489,.395,z,.211,.143,0,pi/2)
      post(g,gold,s*.573,.395,z,.105,.053,0,pi/2)
    }
    for(const z of [-.84,0,.84])box(g,gold,s*.634,.8,z,.032,.445,.048)
    for(let j=-2;j<=2;j++)box(g,teal,s*.628,.78,j*.331,.029,.424,.313,0,0,'enamel')
    ball(g,0xffac39,s*.54,.828,-.957,.055,.055,.042,'lit')
  }
  const size=1.04+rand()*.222
  if(i===1){
    const car=group(queue)
    car.position.copy(g.position)
    car.quaternion.copy(g.quaternion)
    simulatorParcel(car,0,1.07,0,1.35)
    return
  }
  parcel(g,0,1.07,0,size,wrapping[i%wrapping.length])
  if(i%2===0)for(const s of [-1,1])for(const x of [-.312,.312])for(const y of [.216,.493]){
    box(g,cream,s*size*.501,1.07+y,x,.012,.078,.079,.72)
    box(g,cream,x,1.07+y,s*size*.501,.079,.078,.012,.72)
  }
  if(i%3===1)parcel(g,.045,1.07+size*.98,.02,.685,wrapping[(i+2)%wrapping.length])
})
for(const side of [-1,1])for(let i=0;i<30;i++){
  const z=10.5+i*.98,x=side*(8.48+rand()*5.8),y=height(z),h=2.6+rand()*4.2
  part(queue,'woodland',0xffffff,x,y,z,h,h,h,0,rand()*6,0,'needles')
  part(queue,'cone',pine,x,y+.54*h,z,.16*h,.94*h,.16*h)
  for(let j=0;j<25;j++){
    const r=h*(.237-j*.0071)
    ball(queue,0xffb946,x+r*Math.sin(j*2.4),y+h*(.16+j*.03),z+r*Math.cos(j*2.4),.048,.048,.048,'lit')
  }
}
light(queue,2,4,10,16,9)
light(queue,-4,6,17,19,11)
export function bake(stage){
for(const [g,batch] of batches) for(const {type,finish,items} of Object.values(batch)){
  const mesh=new T.InstancedMesh(shapes[type],paints[finish],items.length)
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  mesh.receiveShadow=finish!=='lit'
  mesh.castShadow=mesh.receiveShadow && ![engine,wagon,lever,...wheels].includes(g)
  g.add(mesh)
}
batches.clear()
stage.updateMatrixWorld()
for(const [g,p] of dots) g.localToWorld(p)
if(dots.length)stage.add(glowCloud(dots))
dots.length=0
}
bake(scene)
export {station,santa,group,part,box,ball,post,ring,parcel,windowPane,chalet,light,bulb,rand,pi,V,wood,trim,gold,red,pine,ice,iron,teal,cream,halo}
const flakes=new T.BufferGeometry()
flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2400},()=>[rand()*40-20,rand()*18,rand()*40-20]).flat(),3))
export const snow=new T.Points(flakes,new T.PointsMaterial({map:halo,color:0xfffaff,size:.094,opacity:.94,transparent:true,depthWrite:false}))
scene.add(snow)
