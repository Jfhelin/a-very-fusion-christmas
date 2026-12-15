import * as T from 'three'
import {group,part,box,post,ball,ring,light,rand,pi,red,ice,pine,trim,cream,gold,wood,iron,teal} from './world.js'

export const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
export const mix=T.MathUtils.lerp
export function set(bg=0x25121a,warm=true){
  const world=new T.Scene()
  world.background=new T.Color(bg)
  world.fog=new T.FogExp2(bg,.023)
  world.add(new T.HemisphereLight(warm?0xffd5b0:0x9ccaff,0x985f59,.91))
  const rim=new T.DirectionalLight(0xbfdcff,1.55)
  rim.position.set(-4,8,-5)
  world.add(rim)
  light(world,4,6,5,39,24,0xffba78)
  return world
}
export function sign(g,text,x,y,z,w,h,ink='#ffe1a0',base='#342016'){
  const c=document.createElement('canvas')
  c.width=768
  c.height=Math.round(768*h/w)
  const p=c.getContext('2d')
  if(base){
    p.fillStyle=base;p.fillRect(0,0,c.width,c.height)
    p.strokeStyle='#cc9854';p.lineWidth=6;p.strokeRect(7,7,c.width-14,c.height-14)
  }
  p.textAlign='center';p.textBaseline='middle';p.fillStyle=ink
  p.font=`bold ${c.height*.58}px Georgia,serif`
  p.fillText(text,384,c.height*.535,716)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:!base,depthWrite:!!base,side:T.DoubleSide}))
  panel.position.set(x,y,z)
  g.add(panel)
  return panel
}
export function fir(g,x,y,z,h){
  post(g,wood,x,y+h*.33,z,h*.03,h*.66)
  part(g,'fir',0xffffff,x,y,z,h,h,h,0,rand()*6,0,'needles')
  part(g,'cone',pine,x,y+.54*h,z,.184*h,.94*h,.184*h)
  for(let k=0;k<66;k++){
    const r=h*(.241-k*.00292),a=k*.53
    ball(g,k%6?0xffb13b:red,x+r*Math.sin(a),y+h*(.128+k*.012),z+r*Math.cos(a),h*.011,h*.011,h*.011,'lit')
  }
  for(let i=0;i<5;i++)box(g,0xffc24c,x,y+h,z,.051*h,.011*h,.013*h,i*pi/5,0,'lit')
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
export function elf(g,x,y,z,hat=pine){
  const e=group(g,x,y,z)
  ball(e,pine,0,.74,0,.37,.51,.31)
  ball(e,0xf9ab71,0,1.44,0,.414,.412,.37)
  post(e,red,0,1.086,0,.352,.128)
  post(e,wood,0,.61,0,.359,.107)
  box(e,gold,0,.61,.361,.161,.12,.036)
  for(const s of [-1,1]){
    ball(e,0xffad66,s*.394,1.48,0,.104,.137,.068)
    ball(e,iron,s*.149,1.491,.344,.038,.054,.026)
    ball(e,cream,s*.159,1.506,.367,.011)
    ball(e,0xef805b,s*.23,1.367,.292,.087,.067,.045)
    post(e,red,s*.174,.276,0,.084,.38)
    ball(e,wood,s*.174,.104,.081,.124,.108,.199)
    post(e,pine,s*.357,.87,.128,.129,.424,.84,s*.28)
    ball(e,0xffc38a,s*.352,.836,.331,.122)
  }
  ball(e,0xffae70,0,1.411,.382,.076)
  ball(e,wood,0,1.297,.349,.07,.027,.018)
  part(e,'cone',hat,-.127,2.016,0,.471,.91,.466,0,0,.32)
  post(e,hat===pine?0x367a53:cream,0,1.731,0,.435,.135)
  ball(e,gold,-.282,2.45,0,.107)
  return e
}
export function woodPanel(g,w,h,z){
  for(let j=-9;j<=9;j++)box(g,j%2?wood:0x502415,j*w/19,h/2,z,w/19-.016,h,.26)
  for(const s of [-1,1])for(const y of [.1,h-.1]){
    box(g,trim,0,y,z+.17,w,.2,.19)
    box(g,gold,s*(w/2-.1),h/2,z+.24,.106,h,.093)
  }
}
export function snowfall(g,count,r){
  const points=[]
  for(let i=0;i<count;i++){
    const x=rand()*2-1,y=rand()*2-1,z=rand()*2-1
    if(x*x+y*y+z*z<1)points.push(x*r,y*r,z*r)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const snow=new T.Points(geo,new T.PointsMaterial({color:ice,size:.022,transparent:true,opacity:.89}))
  g.add(snow)
  return snow
}
