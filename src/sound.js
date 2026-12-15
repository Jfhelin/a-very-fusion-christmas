let ctx,master,prelude,preludeTimer,bus,music,effects,voice,next,beat,start,cues=[],finish=Infinity
let firstNote,audibleFrom,remaining
let mixEnd=0,held=false
const clips=new Map()
export const globeScore={level:.72,interval:.56,lead:.12,minimum:2.5}
export function globeBeat(output,time,index){
  scoreBeat(output,time,index)
  // Sustain the harmony through the music-box rests, above phone bass roll-off.
  if(index%2){
    const root=[293.66,220,246.94,196][Math.floor(index/4)%4]
    note(output,time,root*(index%4===1?1.5:2),3.1,.045,.18)
  }
}
export function openGlobe(muted){
  ctx=new AudioContext()
  master=ctx.createGain()
  master.gain.value=muted?0:1
  master.connect(ctx.destination)
  prelude=ctx.createGain()
  prelude.gain.value=globeScore.level
  prelude.connect(master)
  // Queue the first notes even on a suspended context. Its clock starts on Play.
  firstNote=ctx.currentTime+globeScore.lead
  let at=firstNote,i=0
  audibleFrom=muted?null:at
  remaining=globeScore.minimum
  function schedule(){
    at=Math.max(at,ctx.currentTime)
    while(at<ctx.currentTime+1.4){
      globeBeat(prelude,at,i++)
      at+=globeScore.interval
    }
  }
  schedule()
  preludeTimer=setInterval(schedule,100)
}
export function mute(on){
  if(!master)return
  const now=ctx.currentTime,level=master.gain
  const value=level.value
  level.cancelScheduledValues(now)
  if(ctx.state==='running'){
    level.setValueAtTime(value,now)
    level.linearRampToValueAtTime(on?0:1,now+.008)
  }else level.setValueAtTime(on?0:1,now)
  if(prelude){
    if(on&&audibleFrom!==null)remaining-=Math.max(0,now-audibleFrom)
    audibleFrom=on?null:Math.max(firstNote,now)
    if(!on&&ctx.state==='suspended')ctx.resume()
  }
}
export async function prepare(tracks,onPlay){
  try{
    // Unlock audio and ask for motion in the same gesture. Keep the globe
    // playing while the viewer answers, before starting any narration.
    await Promise.all([ctx.resume(),onPlay(),...tracks.map(async id=>{
      const response=await fetch(`audio/${id}.wav`)
      if(!response.ok)throw Error(`Missing Heart audio: ${id}`)
      clips.set(id,await ctx.decodeAudioData(await response.arrayBuffer()))
    })])
    while(audibleFrom!==null&&ctx.currentTime-audibleFrom<remaining){
      await new Promise(resolve=>setTimeout(resolve,40))
    }
  }finally{
    clearInterval(preludeTimer)
    const intro=prelude
    prelude=null
    intro.gain.setTargetAtTime(0,ctx.currentTime,.018)
    setTimeout(()=>intro.disconnect(),200)
  }
  bus=ctx.createGain()
  bus.connect(master)
  music=ctx.createGain()
  music.connect(bus)
  bus.gain.value=.14
  next=ctx.currentTime+.18
  beat=0
  setInterval(score,100)
}
export function clock(){return ctx?ctx.currentTime-start:0}
export function pause(on){return on?ctx.suspend():ctx.resume()}
function note(output,start,hz,duration,level,attack=.009,end=hz,wave='sine'){
  const osc=output.context.createOscillator(),gain=output.context.createGain()
  osc.type=wave
  osc.frequency.setValueAtTime(hz,start)
  osc.frequency.linearRampToValueAtTime(end,start+duration)
  gain.gain.setValueAtTime(.00001,start)
  gain.gain.linearRampToValueAtTime(level,start+attack)
  gain.gain.exponentialRampToValueAtTime(.00001,start+duration)
  osc.connect(gain).connect(output)
  osc.start(start)
  osc.stop(start+duration)
}
function bells(output,t){
  for(const hz of [2651,3262,3993,4731,5612,6211,7460]){
    note(output,t+hz%17*.002,hz,.22,.012)
    note(output,t+.086,hz-19,.12,.007)
  }
}
export function play(item,continuous,checkpoint){
  const premixed=item.offset!==undefined
  const track=premixed?item.detour?'detour':'story':item.id
  const buffer=clips.get(track)
  // Within a run of the score, crossing a landing moves only the local clock.
  const carry=continuous&&track==='story'&&voice?.buffer===buffer
  held=checkpoint?.id===item.id
  start=carry?mixEnd:ctx.currentTime
  mixEnd=premixed?start+item.duration+(item.breath??0):0
  cues=item.cues
  finish=item.id==='holiday'?start+item.duration:Infinity
  if(carry)return
  voice?.stop()
  effects?.disconnect()
  voice=ctx.createBufferSource()
  voice.buffer=buffer
  voice.connect(master)
  // Cap the source when it starts, even if rendering stalls before the checkpoint.
  if(track==='story'&&checkpoint?.offset!==undefined){
    voice.start(0,item.offset,checkpoint.offset+checkpoint.duration+(checkpoint.breath??0)-item.offset)
  }else voice.start(0,track==='story'?item.offset:0)
  if(premixed){
    bus.gain.cancelScheduledValues(start)
    bus.gain.setTargetAtTime(0,start,.02)
    return
  }
  effects=ctx.createGain()
  effects.connect(bus)
  scoreEnvelope(music,item,start)
  stageSound(effects,item,start)
  score()
}
export const flips=[1.08,5.33]
export const costHold=3
// Relative to the last syllable of "yours". The score pulses every .43 s.
export const signTurn={start:.28,amount:.9,second:3.9,joke:4.6,greeting:4.6+4*.43}
export function scoreEnvelope(music,item,start){
  const level=music.gain
  level.cancelScheduledValues(start)
  level.setValueAtTime(1,start)
  if(item.id!=='holiday')return
  const t=start+item.cues.at(-2)[1]
  level.setValueAtTime(1,t-.39)
  level.linearRampToValueAtTime(0,t+.11)
  level.setValueAtTime(0,t+signTurn.greeting-.15)
  level.linearRampToValueAtTime(1,t+signTurn.greeting+.37)
}
export function stageSound(output,item,start){
  const ctx=output.context
  if(item.id==='season')for(const [i,t] of flips.entries()){
    note(output,start+t+.17,181,.19,.21,.003,65,'triangle')
    note(output,start+t+.43,132,.15,.23,.003,51,'triangle')
    note(output,start+t+.47,i?880:659,.93,.089)
  }
  if(item.id==='benchmark'){
    for(let i=0;i<5;i++)note(output,start+.43+i*.19,393*2**(i/12),.33,.054)
    note(output,start+item.cues[0][1],880,1.18,.083)
    for(let i=0;i<8;i++)note(output,start+item.cues[0][1]+costHold+.116*i,587.33*2**(i/12),.36,.069)
  }
  if(item.id==='dispatch'){
    for(const f of [584,740,879]){
      note(output,start,f*.91,.66,.054,.092,f*1.05)
      note(output,start+.42,f,.82,.04,.085,f*.98)
    }
    bells(output,start+.04)
  }
  if(['globe','choices','lights','holiday'].includes(item.id))bells(output,start)
  if(item.id==='under'||item.id==='lights'){
    note(output,start+.55,141,.22,.28,.006,48,'triangle')
    note(output,start+.63,1234,.12,.079,.005,814)
  }
  if(item.id==='lights'){
    for(let i=0;i<12;i++)note(output,start+2.08+i*.15,587.33*2**(i/12),.74,.067)
  }
  if(item.id==='holiday'){
    const flip=start+item.cues.at(-2)[1]
    const click=flip+signTurn.start
    note(output,click,329,.089,.27,.002,113,'triangle')
    note(output,click+.013,2155,.148,.093,.002,1943)
    for(const [i,hz] of [1318.5,2612,3890,5599,6932].entries())
      note(output,flip+signTurn.amount+.08,hz,1.87-i*.27,.116/(1+i),.003)
    note(output,flip+signTurn.joke,196,.15,.22,.006,76,'triangle')
    for(const [i,hz] of [146.83,220,293.66,369.99,440,587.33,1174.66].entries())
      note(output,start+item.duration-3.29+i*.089,hz,2.62,.127,.053)
  }
  if(['single','cascade','critique'].includes(item.id)){
    const count={single:1,cascade:2,critique:3}[item.id]
    for(let i=0;i<count;i++){
      note(output,start+.25*i,[392,493.88,587.33][i],1.85,.15)
      note(output,start+item.duration-1.4,[293.66,369.99,440][i],1.35,.115)
    }
  }
  if(['tunnel','goal','stadium'].includes(item.id)){
    const roar=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const data=roar.getChannelData(0)
    let seed=25
    for(let i=0;i<data.length;i++){
      seed=seed*16807%2147483647
      data[i]=(seed/2147483647-.5)*Math.sin(Math.PI*i/data.length)**2
    }
    const crowd=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=745
    crowd.buffer=roar
    crowd.connect(filter).connect(output)
    if(item.id==='stadium'){
      const opening=ctx.createBufferSource()
      opening.buffer=roar
      opening.connect(filter)
      opening.start(start,1.08)
    }
    crowd.start(start+({tunnel:3.12,goal:1.55,stadium:5.39})[item.id])
  }
}
// Schedule ahead on the audio clock, even if a scene render is expensive.
function score(){
  const t=ctx.currentTime
  if(mixEnd&&(!held||mixEnd>t))return
  const talking=cues.some(([a,b])=>clock()>=a-.08 && clock()<b+.15)
  bus.gain.setTargetAtTime(talking?.14:.47,t,talking?.035:.23)
  if(next<t) next=t
  while(next<t+1.4&&next<finish-3.62){
    scoreBeat(music,next,beat)
    next+=.43
    beat++
  }
}
export function scoreBeat(output,time,index){
  const key=[
    74,81,78,null,76,71,78,null,81,83,79,76,73,null,74,null,
    78,null,81,86,83,78,null,76,79,83,86,null,81,null,76,73,
    74,null,69,78,71,null,74,null,67,71,null,74,76,73,69,null,
    81,78,74,null,83,null,78,74,79,78,76,null,73,76,81,null
  ][index%64]
  if(key){
    const f=440*2**((key-69)/12)
    note(output,time,f,1.9,.12)
    note(output,time,f*2.008,.73,.033)
    note(output,time,f*4.13,.22,.014)
  }
  if(index%4===0){
    const bass=[146.83,123.47,98,110][index/4%4]
    for(const r of [1,1.5,2]) note(output,time,bass*r,3.8,.064,.4)
  }
  if(index%2)bells(output,time+.19)
}
