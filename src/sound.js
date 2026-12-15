let ctx,master,score,voice,start,mixEnd
let firstNote,audibleFrom,remaining
let prelude=true
const clips=new Map()
export const globeScore={level:.72,interval:.56,lead:.12,minimum:2.5}
export function openGlobe(muted){
  ctx=new AudioContext()
  master=ctx.createGain()
  master.gain.value=muted?0:1
  master.connect(ctx.destination)
  // Queue the first notes even on a suspended context. Its clock starts on Play.
  firstNote=ctx.currentTime+globeScore.lead
  audibleFrom=muted?null:firstNote
  remaining=globeScore.minimum
  score=soundtrack(master,firstNote)
  const schedule=()=>score.schedule(ctx.currentTime)
  schedule()
  setInterval(schedule,100)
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
    prelude=false
  }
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
function sleighBell(output,t){
  // A single shake. Slightly detuned pairs shimmer as the metal rings down.
  for(const [delay,f,level,decay] of [
    [0,1174.66,.025,1.15],[.006,1181,.016,.85],
    [.017,1760,.018,.93],[.021,1752,.012,.76],
    [.009,2361,.009,.58],[.026,3025,.005,.38],[.013,3892,.003,.24]
  ])note(output,t+delay,f,decay,level,.013)
}
export function play(item,continuous,checkpoint){
  const track=item.offset===undefined?item.id:item.detour?'detour':'story'
  const buffer=clips.get(track)
  // Carry the voice and foley through adjacent shots. Music never seeks.
  const carry=continuous&&track==='story'&&voice?.buffer===buffer
  start=carry?mixEnd:ctx.currentTime
  mixEnd=start+item.duration+(item.breath??0)
  score.cue(item,start)
  if(carry)return
  voice?.stop()
  voice=ctx.createBufferSource()
  voice.buffer=buffer
  voice.connect(master)
  // Cap the source when it starts, even if rendering stalls before the checkpoint.
  if(track==='story'&&checkpoint?.offset!==undefined){
    voice.start(0,item.offset,checkpoint.offset+checkpoint.duration+(checkpoint.breath??0)-item.offset)
  }else voice.start(0,track==='story'?item.offset:0)
}
export const flips=[1.08,5.33]
export const costHold=3
// Relative to the last syllable of "yours". The score pulses every .43 s.
export const signTurn={start:.28,amount:.9,second:3.9,joke:4.6,greeting:4.6+4*.43}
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
    sleighBell(output,start+.04)
  }
  if(['globe','choices','lights','holiday'].includes(item.id))sleighBell(output,start)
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
// The globe, film and editorial renders share one conductor. A cut changes
// the orchestration and dialogue envelope, never the position in the phrase.
export function soundtrack(output,first){
  const ctx=output.context,bus=ctx.createGain(),music=ctx.createGain()
  music.connect(bus).connect(output)
  bus.gain.value=globeScore.level
  let chapter=0,next=first,beat=0,finish=Infinity,effects
  function schedule(at){
    const interval=chapter?.43:globeScore.interval
    // Keep enough music queued for a slow WebGL scene build. On the globe
    // use a shorter lead so the tempo can pick up soon after Play.
    const until=at+(chapter?5:1.4)
    // After a throttled tab, skip missed pulses rather than playing a burst.
    if(next<ctx.currentTime){
      const missed=Math.ceil((ctx.currentTime-next)/interval)
      next+=missed*interval
      beat+=missed
    }
    while(next<Math.min(until,finish)){
      scoreBeat(music,next,beat++,chapter)
      next+=interval
    }
  }
  function cue(item,start,from=0){
    chapter=item.chapter
    const now=Math.max(ctx.currentTime,start+from)
    const level=music.gain,duck=bus.gain
    duck.cancelScheduledValues(now)
    duck.setTargetAtTime(.46,now,.22)
    for(const [i,[a,b]] of item.cues.entries()){
      if(start+b<now)continue
      duck.setTargetAtTime(.155,Math.max(now,start+a-.115),.036)
      if(!item.cues[i+1]||item.cues[i+1][0]-b>.42)duck.setTargetAtTime(.46,start+b+.04,.24)
    }
    effects?.gain.setValueAtTime(0,now)
    if(item.offset===undefined&&!from){
      effects=ctx.createGain()
      effects.connect(bus)
      stageSound(effects,item,start)
    }
    finish=Infinity
    level.cancelScheduledValues(now)
    level.setTargetAtTime(item.id==='cocoa'?.28:1,now,.21)
    if(item.id==='parcel'){
      level.setTargetAtTime(.12,Math.max(now,start+item.cues[3][1]),.12)
      level.setTargetAtTime(1,Math.max(now,start+item.cues[4][1]),.19)
    }
    if(item.id==='holiday'){
      const turn=start+item.cues.at(-2)[1]
      finish=start+item.duration-3.62
      level.setTargetAtTime(0,turn-.39,.07)
      level.setValueAtTime(0,turn+.11)
      level.setTargetAtTime(1,turn+signTurn.greeting-.15,.12)
      // Leave the closing D-major chime alone, even after a long wait.
      level.setTargetAtTime(0,finish,.06)
      level.setValueAtTime(0,finish+.32)
    }
    schedule(now)
  }
  return {schedule,cue}
}

// Four eight-bar phrases in D. The second traversal answers the first
// with a lower countermelody; the bass and upper voices move independently.
const chords={
  D:[50,57,62,66],Bm:[47,54,62,66],G:[43,55,59,62],A:[45,52,61,64],
  Em:[40,55,59,64],Fsm:[42,54,57,61],D9:[50,57,64,66],A7:[45,55,61,64]
}
const phrases=[
  ['D',74,81,78,0],['Bm',76,71,78,0],['G',79,83,81,79],['A',76,0,73,0],
  ['D',78,0,81,86],['G',83,79,0,78],['Em',76,79,83,0],['A7',81,0,76,73],
  ['Bm',74,0,71,78],['Fsm',73,0,69,0],['G',71,74,79,0],['D',78,76,74,0],
  ['Em',71,0,76,79],['Bm',78,74,0,71],['G',67,71,74,76],['A',73,0,69,0],
  ['G',79,0,83,86],['D',81,78,74,0],['Em',76,0,79,83],['Bm',78,0,74,0],
  ['G',71,74,79,83],['D9',81,0,78,76],['Em',79,78,76,0],['A7',73,76,81,0],
  ['D',86,0,81,78],['A',76,73,0,69],['Bm',71,78,74,0],['Fsm',73,0,69,0],
  ['G',67,71,74,0],['Em',76,0,79,78],['A7',76,73,69,0],['D',74,0,0,0]
]
const hz=key=>440*2**((key-69)/12)
function scoreBeat(output,time,index,chapter){
  const bar=Math.floor(index/4),pulse=index%4
  const [name,...melody]=phrases[bar%phrases.length]
  const chord=chords[name],answer=bar%64>=32
  const desk=chapter===3||chapter===4,match=chapter===5||chapter===6
  const home=chapter===8
  const swell=.87+.13*Math.sin(Math.PI*(bar%8)/7)
  const reply=[
    [chord[2]+12,0,melody[0]-12,chord[3]],
    [chord[3]+12,melody[0],0,chord[2]+12],
    [melody[0]-12,chord[2]+12,chord[3]+12,0],
    [chord[2]+12,0,chord[1]+12,0]
  ]
  const key=answer?reply[bar%4][pulse]:melody[pulse]
  if(key){
    const f=hz(key),level=swell*(pulse===0?.13:.106)
    note(output,time,f,home?2.7:1.95,level)
    note(output,time,f*2.008,.73,level*.27)
    note(output,time,f*4.13,.22,level*.11)
    if(home||answer&&pulse===0)note(output,time+.035,f/2,2.8,.054,.12)
  }
  if(!pulse){
    for(const pitch of chord)note(output,time,hz(pitch),chapter?4.1:4.8,.052*swell,.31)
  }
  if(pulse%2){
    const pitch=chord[pulse===1?1:2]+12
    note(output,time,hz(pitch),desk?1.12:3.1,.044,desk?.018:.18)
  }
  if(desk||match&&pulse%2===0){
    const pick=chord[(pulse+bar)%3+1]
    note(output,time+.215,hz(pick),.75,.039,.014)
  }
  if(match&&pulse===2)note(output,time,hz(chord[0]+7),1.66,.067,.055)
}
