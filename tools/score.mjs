// The production score runs once, uninterrupted, against the new reading.
export async function score({cues,count,frames,rate,sound}){
  const {stageSound,scoreBeat}=await import(sound)
  const byId=Object.fromEntries(cues.map(c=>[c.id,c]))
  const at=id=>byId[id].a
  const end=id=>byId[id].b
  const ctx=new OfflineAudioContext(1,count*rate/frames,rate)
  function channel(output,level){
    const bus=ctx.createGain()
    bus.gain.value=level
    bus.connect(output)
    return bus
  }
  const music=channel(ctx.destination,.5),fx=channel(ctx.destination,.67)
  for(const [bus,speech,open] of [[music,.155,.5],[fx,.24,.67]]){
    for(const [i,{a,b}] of cues.entries()){
      bus.gain.setTargetAtTime(speech,a-.115,.036)
      // A short breath can end after the next duck has already begun.
      if(!cues[i+1]||cues[i+1].a-b>.25)bus.gain.setTargetAtTime(open,b+.015,.18)
    }
  }
  const box=channel(music,1)
  for(let n=0;n*.43<end('each');n++)scoreBeat(box,.1+n*.43,n)
  for(const [t,volume] of [[end('check'),.12],[end('one'),1],[at('release'),.52],[at('fusion'),1],[at('back'),.68],[end('each'),0]]){
    box.gain.setTargetAtTime(volume,t,.19)
  }
  function soundCue(id,t,duration=0){stageSound(fx,{id,duration},t)}
  soundCue('globe',.08)
  soundCue('globe',end('one')-.26)
  soundCue('dispatch',end('send')+.06)
  soundCue('under',at('under')-.66)
  for(const [id,next] of [['single','cascade'],['cascade','critique'],['critique','back']])
    soundCue(id,at(id)-.11,at(next)-at(id))
  soundCue('tunnel',at('tunnel')-1.42)
  function tone(t,f,level,seconds,finish=f,attack=.007,type='sine'){
    const osc=ctx.createOscillator(),g=channel(fx,0)
    osc.type=type
    osc.frequency.setValueAtTime(f,t)
    osc.frequency.exponentialRampToValueAtTime(finish,t+seconds)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(level,t+attack)
    g.gain.exponentialRampToValueAtTime(.00001,t+seconds)
    osc.connect(g)
    osc.start(t)
    osc.stop(t+seconds)
  }
  function clunk(t){
    tone(t,182,.16,.132,59,.003,'triangle')
    tone(t+.029,1107,.048,.076,401)
  }
  let seed=816
  function noise(t,length,lo,hi,volume,q){
    const buffer=ctx.createBuffer(1,Math.round(length*rate),rate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++){
      seed=seed*16807%2147483647
      samples[i]=(seed/1073741824-1)*Math.sin(i*Math.PI/samples.length)**1.4
    }
    const filter=ctx.createBiquadFilter(),source=ctx.createBufferSource()
    filter.type='bandpass'
    filter.Q.value=q
    filter.frequency.setValueAtTime(lo,t)
    filter.frequency.linearRampToValueAtTime(hi,t+length)
    source.buffer=buffer
    source.connect(filter).connect(channel(fx,volume))
    source.start(t)
  }
  for(const [time,n] of [[2.48,6],[end('send')-.38,11],[at('back')+.84,19],[at('tunnel')-.53,14]]){
    noise(time,.89,890,2950,.115,.91)
    for(let i=0;i<n;i++){
      const t=time+.22*i+.04*(i%2)
      clunk(t)
      if(i%2===0)noise(t,.15,387,190,.15,1.1)
    }
  }
  // Single, bright porcelain note, after the release line rather than under it.
  const ding=end('release')+.13
  for(const [f,g] of [[1174.66,.21],[2356,.072],[3114,.034],[4670,.022]])tone(ding,f,g,1.98)
  for(const id of ['fast','advanced','accept','repair','author','right','workflow','each'])clunk(at(id)-.13)
  for(const [i,id] of ['reasoning','code','debug','tools'].entries())
    tone(at(id)-.1,[587.33,739.99,880,1174.66][i],.082,.69)
  for(const id of ['find','rules','patterns','feedback'])clunk(at(id)-.12)
  clunk(at('steps')+.35)
  for(const [i,hz] of [146.83,220,293.66,369.99,440,587.33,1174.66].entries())
    tone(end('each')+.09*i,hz,.123,3.62,hz,.058)
  const sip=end('cocoa')+.73
  for(const t of [sip-.53,sip+1.69]){
    tone(t,1030,.105,.51)
    tone(t+.012,1913,.054,.29)
  }
  noise(sip,.74,1380,2660,.27,2.4)
  noise(sip+.43,.35,3070,790,.196,2.1)
  for(let i=0;i<10;i++)tone(sip+.12+.056*i,460+89*(i%3),.032,.079,916+i*37)
  tone(sip+.89,282,.115,.21,102,.045)
  tone(sip+1.33,587.33,.114,1.64)
  tone(sip+1.54,880,.088,1.43)
  const ball=at('tunnel')-.57
  for(const dt of [0,.32,.53])tone(ball+dt,154,.24,.18,50,.004,'triangle')
  fx.gain.setTargetAtTime(0,count/frames-.48,.105)
  const bed=(await ctx.startRendering()).getChannelData(0)
  const bytes=new Uint8Array(bed.buffer),chunks=[]
  for(let i=0;i<bytes.length;i+=32766)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+32766))))
  return chunks.join('')
}
