import {Vector3 as V} from 'three'
import {group,part,box,post,ball,ring,light,pi,red,pine,teal,ice,trim,gold,wood,cream,iron} from './world.js'
import {ease,mix,sign,elf} from './miniatures.js'

const ribbon=0x00e8e1
const fork=3.36,run=4.65
const draftZ=8.42,judgeZ=.86

// The two faces share a real spindle. Keep the reverse out of the scene even
// when someone orbits all the way behind a station during the blind story.
function station(g,pool,x,z,color,role,name,action,rig){
  pool(g,x,z+.28,4.06)
  const base=group(g,x,0,z)
  post(base,wood,0,.144,0,.73,.24)
  post(base,gold,0,.27,0,.75,.061)
  post(base,teal,0,.315,0,.723,.07)
  const worker=elf(base,0,.35,0,color,rig)
  const badge=group(base,0,.696,.762)
  const twin=group(badge)
  twin.rotation.x=pi
  box(badge,gold,0,0,0,1.89,.715,.112,0,0,'brass')
  const front=sign(badge,role,0,0,.061,1.835,.664)
  box(twin,pine,0,0,.06,1.82,.663,.016)
  sign(twin,name,0,.117,.075,1.796,.453,'#fff9e4',null)
  sign(twin,action,0,-.183,.077,1.69,.321,'#ffc55c',null)
  for(const s of [-1,1]){
    post(base,wood,s*.99,.406,.762,.066,.81)
    ball(base,gold,s*.99,.696,.762,.093,.093,.093,'brass')
    post(base,gold,s*.99,.815,.762,.095,.05)
    ball(base,0xffbe57,s*.99,.894,.762,.066,.076,.066,'lit')
  }
  return {worker,front,turn(reveal){
    twin.visible=reveal>0
    badge.rotation.x=-.19+pi*reveal
  }}
}

function signal(g,pool){
  pool(g,0,-2.51,2.3)
  post(g,wood,0,.068,-2.51,.406,.136)
  post(g,gold,0,.141,-2.51,.351,.037)
  post(g,iron,0,1,-2.51,.105,1.99)
  for(const y of [.16,.29,1.21,1.33])post(g,gold,0,y,-2.51,.169,.082)
  const axle=group(g,0,1.88,-2.51)
  post(axle,wood,0,0,0,.632,.25,pi/2)
  post(axle,pine,0,0,.14,.566,.05,pi/2)
  ring(axle,gold,0,0,.165,.581)
  const arrow=group(axle,0,0,.22)
  box(arrow,gold,0,.24,0,.183,1.37,.128,0,0,'brass')
  part(arrow,'cone',gold,0,1,0,.394,.56,.138,0,0,0,'brass')
  const lit=group(arrow,0,0,.076)
  box(lit,0xffb836,0,.31,0,.121,1.218,.043,0,0,'lit')
  part(lit,'cone',0xffb836,0,.966,0,.322,.489,.062,0,0,0,'lit')
  ball(axle,red,0,0,.358,.169,.169,.093,'enamel')
  const points=group(g,0,.209,0)
  post(points,iron,0,0,0,.403,.072)
  post(points,gold,0,.058,0,.207,.084)
  box(points,gold,0,0,-.76,.18,.085,1.52,0,0,'brass')
  const branches=[-1,1].map(side=>{
    const bulbs=group(g,0,0,0,-side*Math.atan2(fork,run))
    pool(bulbs,0,-4.95,3.55,0xffa132)
    for(let n=4;n<26;n++){
      const z=-n*.222
      for(const s of [-1,1])ball(bulbs,0xffb339,s*.54,.221,z,.065,.063,.065,'lit')
    }
    return {side,bulbs}
  })
  return angle=>{
    arrow.rotation.z=-angle*pi/2
    lit.visible=Math.abs(angle)>.81
    points.rotation.y=-angle*Math.atan2(fork,run)
    for(const {side,bulbs} of branches)bulbs.visible=side*angle>.81
  }
}

function inspector(g,pool){
  const rig={}
  const judge=station(g,pool,1.68,judgeZ,red,'Judge','GPT-6 Luna','Requested changes',rig)
  judge.worker.rotation.y=-1.29
  for(const s of [-1,1]){
    ring(rig.head,gold,s*.156,.374,.393,.122)
    box(rig.head,gold,s*.318,.393,.185,.024,.026,.395,0,-s*.31)
  }
  box(rig.head,gold,0,.389,.398,.105,.023,.022)
  const lever=group(g,1.126,.72,1.326)
  post(g,iron,1.126,.367,1.326,.198,.736)
  post(g,gold,1.126,.584,1.326,.215,.076)
  post(g,iron,1.126,.72,1.326,.219,.433,pi/2)
  ring(g,gold,1.126,.72,1.55,.183)
  post(lever,gold,0,.325,0,.062,.65)
  post(lever,cream,0,.534,0,.088,.042)
  ball(lever,red,0,.69,0,.173,.173,.173,'enamel')
  const handle=new V()
  return {judge,perform(turn,accept,look,shake){
    lever.rotation.z=-.519*turn
    handle.set(0,.69,0).applyQuaternion(lever.quaternion).add(lever.position)
    rig.arm.parent.worldToLocal(handle)
    handle.sub(rig.arm.position)
    rig.arm.scale.z=handle.length()/.54
    rig.arm.quaternion.setFromUnitVectors(new V(0,0,1),handle.normalize())
    const beat=Math.sin(shake*pi*3)*Math.sin(shake*pi)
    rig.head.rotation.set(.31*look+(accept?.428*beat:0),.19*look+(accept?0:.867*beat),.054*turn)
  }}
}

function till(g,pool){
  const printer=group(g,-2.56,0,draftZ)
  pool(printer,0,0,5)
  box(printer,wood,0,.737,0,3.46,1.41,1.32)
  box(printer,pine,0,.775,.633,3.3,1.164,.177,0,0,'enamel')
  for(const y of [.186,1.39])box(printer,gold,0,y,0,3.56,.097,1.44,0,0,'brass')
  for(const s of [-1,1]){
    post(printer,gold,s*1.625,.785,.684,.059,1.14)
    for(const y of [.39,.794,1.172])ball(printer,0xffbb56,s*1.625,y,.737,.048,.048,.048,'lit')
  }
  sign(printer,'THIS RUN   ·   AI CREDITS',0,1.124,.746,2.961,.419,'#ffdb8b',null)
  const counter=group(printer,0,.606,.738)
  box(counter,iron,0,0,0,2.99,.559,.06)
  for(const s of [-1,1])for(let i=0;i<7;i++){
    const x=s*(.384+.144*i)
    box(counter,gold,x,0,.038,.033,.273-.021*i,.019,s*.36)
  }
  for(let i=0;i<4;i++)box(counter,gold,0,0,.047,.377,.029,.038,i*pi/4)
  const savings=sign(counter,'B · 99 fewer  (41.25%)',0,0,-.037,2.96,.55,'#2e1511','#ffda94')
  savings.rotation.x=pi
  const slips=[['A','Claude','Sonnet 5.5','240'],['B','Fusion','High','141']].map(([letter,model,version,total],i)=>{
    const x=i?.82:-.82
    box(printer,iron,x,1.455,0,1.589,.06,.299)
    for(const s of [-1,1])post(printer,gold,x,1.498,s*.148,.075,1.536,0,pi/2)
    const slip=group(printer,x,1.47,0)
    box(slip,cream,0,.841,0,1.394,1.678,.039,0,0,'enamel')
    const ink=i?'#0a4b48':'#5a1822'
    sign(slip,letter,0,1.465,.029,1.38,.41,ink,null)
    for(const s of [-1,1])box(slip,trim,s*.387,1.465,.031,.393,.012,.011)
    sign(slip,model,0,1.206,.03,1.354,.347,ink,null)
    sign(slip,version,0,.985,.03,1.354,.354,ink,null)
    sign(slip,total,0,.491,.029,1.365,.939,ink,null)
    for(let n=-7;n<=7;n++)box(slip,trim,n*.087,.817,.031,.046,.012,.011)
    return slip
  })
  return (a,b,delta)=>{
    for(const [i,progress] of [a,b].entries()){
      slips[i].visible=progress>0
      slips[i].position.y=1.47-1.527*(1-progress)
    }
    savings.visible=delta>0
    counter.rotation.x=pi*delta
  }
}

// A continuous stripe unspools on the sleepers behind this particular parcel.
function trail(g){
  function strip(x,z,yaw){
    const band=group(g,x,.214,z,yaw)
    box(band,cream,0,0,-.5,.345,.019,1)
    box(band,ribbon,0,.015,-.5,.241,.018,1,0,0,'lit')
    return band
  }
  const stem=strip(0,draftZ+.29,0)
  const arm=strip(0,0,-Math.atan2(fork,run))
  return (shown,x,z)=>{
    stem.visible=shown
    arm.visible=shown&&x>0
    stem.scale.z=draftZ+.29-Math.max(0,z)
    arm.scale.z=Math.hypot(x,Math.min(0,z))
  }
}

// Frame by the usable width *and* height; portrait uses a wider lens.
function frame(shot,x,y,z,w,h,yaw,pitch,bias){
  const height=Math.max(h,w/shot.aspect)
  const radius=height/(shot.portrait?1.25:.788)
  shot.at.set(x,y-bias*height,z)
  shot.eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(radius).add(shot.at)
  return height
}

function cascade(shot,entry,t,accept,reduced,hint,destinations){
  const {portrait,height}=shot
  const clunk=entry.marks.cascade+4.66
  const crane=reduced?Number(t>=6.33):ease(t,5.67,8.69)
  const profile=reduced?1:ease(t,1.46,3.38)
  const clear=portrait&&height<690?.094:.058
  frame(shot,mix(.871,.59,crane),mix(1.76,1.56,crane),mix(.84,-1.9,crane),
    mix(mix(3.49,4.37,profile),12.92,crane),mix(3.19,10.63,crane),mix(.91,-.075,profile)*(1-crane),
    mix(.177+.249*profile,.855,crane),clear)
  hint('Cascade',t>=entry.marks.accept&&accept?'Accepted. No repair needed.':
    t>=entry.marks.repair?'Sent to a stronger model for repairs.':'')
  // Swap the enamel labels for projected lettering only once they get small.
  if(crane>.79)for(const [i,plate] of destinations.entries()){
    const reveal=ease(crane,.79,.93)
    plate.visible=reveal<.87
    const selected=accept?i===0:i===1
    shot.tags.push([i?'Repair':'Accept',plate.getWorldPosition(new V()),selected?'gold':'small',reveal])
  }
  return {
    approach:ease(t,-1.29,1.78),open:ease(t,1.93,2.95)-ease(t,4.48,clunk),
    look:ease(t,1.72,2.86)-ease(t,4.43,4.84),shake:ease(t,3.49,4.57),
    throwLever:ease(t,clunk-.32,clunk),
    depart:ease(t,6.79,entry.duration-1.09)
  }
}

function bill(shot,entry,t,reduced,print){
  const [,a,b]=entry.cues
  const pan=reduced?Number(t>=a[0]-.22):ease(t,.71,a[0]+.24)
  frame(shot,mix(-1.35,-2.56,pan),mix(1.67,1.73,pan),draftZ+.13,
    mix(6.55,4.28,pan),mix(6.6,4.98,pan),mix(.407,0,pan),mix(.352,.046,pan),.067)
  // Nine ratchet teeth, then the bell in sound.js.
  function feed(start){
    const step=Math.max(0,(t-start)/.077)
    return Math.min(1,(Math.floor(step)+ease(step%1,0,.72))/9)
  }
  print(feed(a[0]),feed(b[0]),ease(t,b[1]-.61,b[1]+.07))
}

function retrace(shot,entry,t,reduced,cast){
  const [,draft,judge,repair,closing]=entry.cues
  const move=(a,b)=>reduced?Number(t>=(a+b)/2):ease(t,a,b)
  const first=move(.15,draft[0]-.41)
  const middle=move(draft[1]-1.245,judge[0]+.57)
  const last=move(judge[1]-.34,repair[0]+.69)
  const end=move(closing[0]-.28,closing[1]-1.31)
  const x=mix(mix(-2.56,1.036,first),fork+1.07,last)
  const z=mix(mix(draftZ,judgeZ,middle),-run,last)
  const swing=Math.sin(pi*middle)+Math.sin(pi*last)
  const h=frame(shot,mix(x,.73,end),mix(mix(1.73,1.581,first),.81,end),mix(z+.13,2.55,end),
    mix(4.28+.365*first,13.03,end)+1.32*swing,mix(4.98,22.18,end)+1.71*swing,
    -.183*swing,mix(mix(.046,.159,first),.83,end)+.481*swing,mix(.067,.035,end))
  // Keep the chapter caption above the hats through both tracking moves.
  const axis=shot.eye.clone().sub(shot.at)
  const up=axis.clone().cross(new V(axis.z,0,-axis.x)).normalize()
  shot.tags.push(['B  ·  Cascade on High',shot.at.clone().addScaledVector(up,h*(shot.portrait?.325:.423)),'gold small'])
  for(const [i,c] of cast.entries()){
    const beat=entry.cues[i+1][0]+(i?.265:0)
    c.turn(ease(t,beat-.07,beat+.77))
  }
  return {
    approach:ease(t,draft[1]-1.36,judge[0]+.41),
    open:ease(t,judge[0]-.01,judge[0]+.68)-ease(t,judge[1]-.82,judge[1]-.23),
    look:ease(t,judge[0],judge[0]+.62)-ease(t,judge[1]-1.1,judge[1]-.53),
    shake:ease(t,judge[1]-1.91,judge[1]-.86),
    throwLever:ease(t,judge[1]-.58,judge[1]-.27),
    depart:ease(t,judge[1]-.411,repair[0]+.64)
  }
}

export function buildJunction(g,{car,lid,leather},rail,pool){
  rail(g,0,22,0,0)
  for(const s of [-1,1])rail(g,0,0,s*fork,-run)
  const draft=station(g,pool,1.68,draftZ,teal,'Draft','GPT-6.1 Sol','Drafted')
  const {judge,perform}=inspector(g,pool)
  const repair=station(g,pool,fork+1.73,-run,pine,'Repair','Claude Opus 5.5','Repaired')
  repair.worker.rotation.y=-.53
  const cast=[draft,judge,repair]
  pool(car,0,0,3.18)
  const turnout=signal(g,pool)
  const print=till(g,pool)
  const trace=trail(g)
  light(g,.307,3.29,2.55,6.18,6.8,0xffd69d)
  light(g,-.81,4.25,draftZ+2.23,19.5,7.3,0xffe5ba)
  light(g,3.27,3.66,-3.43,7.38,5.2,0xffdc92)
  for(const s of [-1,1]){
    post(g,wood,-fork+s*.96,1.313,-5.62,.083,2.65)
    ball(g,0xffc94a,-fork+s*.96,2.55,-5.62,.128,.157,.128,'lit')
    ball(g,ice,-fork+s*.96,2.739,-5.62,.168,.085,.168)
  }
  box(g,pine,-fork,2.15,-5.67,2.09,.65,.08)
  const gate=sign(g,'Accept',-fork,2.15,-5.62,2.09,.65,'#ffde92','#12392d')
  const destinations=[gate,repair.front]
  return (shot,entry,t,alternate,reduced,hint)=>{
    const accept=entry.id==='cascade'&&alternate
    const side=accept?-1:1
    for(const plate of destinations)plate.visible=true
    let beat={}
    if(entry.id==='sequence'){
      print(1,1,1)
      beat=retrace(shot,entry,t,reduced,cast)
    }else{
      cast.forEach(c=>c.turn(0))
      if(entry.id==='credits')bill(shot,entry,t,reduced,print)
      else{
        print(0,0,0)
        beat=cascade(shot,entry,t,accept,reduced,hint,destinations)
      }
    }
    const {approach=0,open=0,look=0,shake=0,throwLever=0,depart=0}=beat
    perform(side*throwLever,accept,look,shake)
    turnout(side*throwLever)
    draft.worker.rotation.y=-.44-.71*approach
    repair.worker.rotation.x=accept?0:.136*depart
    const along=Math.max(0,(depart-.135)/.865)
    car.position.set(side*fork*along,0,mix(draftZ,judgeZ,approach)-Math.min(1,depart/.135)*judgeZ-run*along)
    car.rotation.y=-side*Math.atan2(fork,run)*ease(depart,.066,.205)
    trace(entry.id==='sequence',car.position.x,car.position.z)
    lid.rotation.x=-1.99*open
    leather.position.y=.448+.415*open
  }
}
