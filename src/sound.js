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
  score=soundtrack(master)
  firstNote=score.first
  audibleFrom=muted?null:firstNote
  remaining=globeScore.minimum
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
export function play(item,continuous,checkpoint){
  const track=item.track??(item.offset===undefined?item.id:item.detour?'detour':'story')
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
export const sipTail=4.4
export function lightTurns(entry){
  const high=entry.cues[1][0]-.52
  return [high,high+3]
}
export function detent(output=master,at=output.context.currentTime){
  note(output,at,165,.145,.13,.003,59,'triangle')
  note(output,at+.026,997,.085,.034,.003,348)
}
function cocoa(output,at){
  const ctx=output.context
  const sound=ctx.createBuffer(1,ctx.sampleRate*.81,ctx.sampleRate)
  const samples=sound.getChannelData(0)
  let seed=816
  for(let i=0;i<samples.length;i++){
    seed=seed*16807%2147483647
    samples[i]=(seed/1073741824-1)*Math.sin(Math.PI*i/samples.length)**1.4*.46
  }
  const breath=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  breath.buffer=sound
  filter.type='bandpass'
  filter.Q.value=2
  filter.frequency.setValueAtTime(1150,at)
  filter.frequency.linearRampToValueAtTime(2670,at+.47)
  filter.frequency.linearRampToValueAtTime(720,at+.81)
  breath.connect(filter).connect(output)
  breath.start(at)
  for(let i=0;i<10;i++)note(output,at+.12+.056*i,460+89*(i%3),.079,.046,.007,916+i*37)
  note(output,at+.89,282,.25,.18,.045,102)
  note(output,at+1.93,1030,.53,.12)
  note(output,at+1.94,1913,.29,.055)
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
  }
  if(item.id==='under'){
    note(output,start+.55,141,.22,.28,.006,48,'triangle')
    note(output,start+.63,1234,.12,.079,.005,814)
  }
  if(item.id==='credits'){
    for(const [a] of item.cues.slice(1)){
      for(let i=0;i<9;i++)note(output,start+a+.077*i,178+i%2*49,.081,.25,.003,63,'triangle')
      note(output,start+a+.73,940,.17,.12,.004,486)
    }
  }
  if(item.id==='lights')cocoa(output,start+item.duration-sipTail+1.36)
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
// Silver Cling, audition 01. Render the D6 shell once at the audition rate,
// including its split resonances, clapper and short stereo room.
function silverCling(ctx){
  const rate=48000,samples=t=>Math.round(rate*t)
  const dry=new Float32Array(samples(3.65))
  let seed=7103
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const strength=.92*Math.SQRT1_2,hardness=.86
  for(const [ratio,level,decay] of [
    [.501,.24,1.6],[1,.87,2.32],[1.0032,.33,1.98],[1.498,.18,1.4],
    [2.011,.34,1.31],[2.664,.135,.78],[3.035,.081,.62],[4.19,.04,.3],[5.62,.016,.19]
  ]){
    const frequency=hz(86)*ratio*(1+(random()-.5)*.0008),phase=random()*2*Math.PI
    const length=decay*(.95+.1*random()),attack=(.003+.002*random())/hardness
    const gain=strength*level*(ratio>1.7?hardness:1)
    const count=samples(length*1.22)
    for(let i=0;i<count;i++){
      const t=i/rate
      const env=(1-Math.exp(-t/attack))*Math.exp(-6.91*t/length)
      const angle=phase+2*Math.PI*frequency*(t+.000038*(1-Math.exp(-t/.019)))
      dry[i]+=gain*env*Math.sin(angle)
    }
  }
  let fast=0,slow=0
  for(let i=0;i<samples(.052);i++){
    const t=i/rate,x=2*random()-1
    fast+=.51*(x-fast)
    slow+=.12*(x-slow)
    dry[i]+=strength*hardness*(fast-slow)*.27*(1-Math.exp(-t/.001))*Math.exp(-t/.008)
  }
  const bell=ctx.createBuffer(2,dry.length,rate)
  for(const channel of [0,1]){
    const side=bell.getChannelData(channel)
    side.set(dry)
    for(const [ms,level] of [[19,.086],[31,.069],[47,.053],[68,.039],[89,.032],[111,.025],[136,.016]]){
      const delay=samples((ms+random()*6)/1000)
      let low=0
      for(let i=0;i<dry.length-delay;i++){
        low+=.31*(dry[i]-low)
        side[i+delay]+=low*level
      }
    }
    for(const ms of [53.5,61,79,90.5,103.1,119.2]){
      const line=new Float32Array(samples((ms+random()*3)/1000))
      let low=0
      for(let i=0;i<dry.length;i++){
        const j=i%line.length
        low+=.25*(line[j]-low)
        line[j]=dry[i]+.58*low
        side[i]+=.036*low
      }
    }
  }
  return bell
}

// The globe, film and editorial renders share one conductor. A cut changes
// the orchestration and dialogue envelope, never the position in the phrase.
export function soundtrack(output,first){
  const ctx=output.context,bus=ctx.createGain(),music=ctx.createGain()
  const bell=silverCling(ctx)
  first??=ctx.currentTime+globeScore.lead
  music.connect(bus).connect(output)
  bus.gain.value=globeScore.level
  let chapter=0,next=first,beat=0,finish=Infinity,effects
  let pending,lastStrike=first
  function strike(time,key,level){
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=bell
    source.playbackRate.value=hz(key)/hz(86)
    gain.gain.value=level
    source.connect(gain).connect(music)
    source.start(time)
    return source
  }
  function schedule(at){
    const interval=chapter?pulseSeconds:globeScore.interval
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
      if(!beat&&!chapter)strike(next,86,.105)
      scoreBeat(music,next,beat++,chapter)
      next+=interval
    }
  }
  function reply(item,start,now){
    // The accompaniment may already be five seconds ahead. Read its grid
    // backwards as well as forwards, and cancel only an unplayed answer.
    if(pending){
      if(pending.time>now)pending.source.stop(now)
      else lastStrike=pending.time
      pending=null
    }
    const level=answers[item.id]
    if(!level||!item.cues.length)return
    const reveal=item.id==='parcel'
    const after=reveal?item.cues[4][1]:item.cues.at(-1)[1]
    const before=reveal?item.cues[5][0]:item.duration+(item.breath??0)
    const earliest=Math.max(now+.05,start+after+.32,lastStrike+18)
    const latest=start+before-.78
    const choice=bellOpening(beat,next,earliest,latest)
    if(choice)pending={time:choice.time,source:strike(choice.time,choice.key,level)}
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
    reply(item,start,now)
    schedule(now)
  }
  return {schedule,cue,first}
}

const answers={parcel:.14,dispatch:.14,effort:.12,blind:.105,sequence:.11,lights:.155}
const pulseSeconds=.43
function bellOpening(beat,next,earliest,latest){
  let best
  for(let i=Math.ceil((earliest-next)/pulseSeconds);next+i*pulseSeconds<=latest;i++){
    const index=beat+i,bar=Math.floor(index/4),pulse=index%4
    const [name]=phrases[bar%phrases.length]
    const [following]=phrases[(bar+1)%phrases.length]
    // Prefer high D on a downbeat or in a melodic rest. For a late entrance,
    // carry a common tone into the next chord instead of cutting the decay.
    for(const key of [86,81,83,78,79]){
      const fits=chord=>chords[chord].some(n=>(key-n)%12===0)
      if(!fits(name)||pulse>=2&&!fits(following))continue
      const melody=melodyKey(bar,pulse)
      if(melody&&Math.abs(melody-key)<=2)continue
      const rank=(key===86?4:0)+(!pulse?3:0)+(!melody?2:0)+(fits(following)?1:0)
      if(!best||rank>best.rank)best={rank,key,time:next+i*pulseSeconds}
    }
  }
  return best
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
function melodyKey(bar,pulse){
  const [name,...melody]=phrases[bar%phrases.length]
  if(bar%64<32)return melody[pulse]
  const chord=chords[name]
  const reply=[
    [chord[2]+12,0,melody[0]-12,chord[3]],
    [chord[3]+12,melody[0],0,chord[2]+12],
    [melody[0]-12,chord[2]+12,chord[3]+12,0],
    [chord[2]+12,0,chord[1]+12,0]
  ]
  return reply[bar%4][pulse]
}
function scoreBeat(output,time,index,chapter){
  const bar=Math.floor(index/4),pulse=index%4
  const chord=chords[phrases[bar%phrases.length][0]],answer=bar%64>=32
  const desk=chapter===3||chapter===4,match=chapter===5||chapter===6
  const home=chapter===8
  const swell=.87+.13*Math.sin(Math.PI*(bar%8)/7)
  const key=melodyKey(bar,pulse)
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
