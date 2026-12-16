import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

export const rate=24000,reveal=8
export const heartA=['Wait… can you hear that?', [['wˈeɪt…',.46],['kæn ju hˈɪɹ ðˈæt↗?',0,.84]]]

export async function pickup(model,voiceName,bed,[title,phrases,,start=3.2,speed=.94]){
  const track=bed.slice()
  let cursor=Math.round(start*rate)
  for(const [ipa,gap=0,gain=1] of phrases){
    const {audio}=await model.generate_from_ids(model.tokenizer(ipa).input_ids,{voice:voiceName,speed})
    const heard=x=>Math.abs(x)>.0005
    const voice=audio.slice(Math.max(0,audio.findIndex(heard)-1680),audio.findLastIndex(heard)+2400)
    const rms=Math.sqrt(voice.reduce((s,v)=>s+v*v,0)/voice.length)
    if(!(rms>.001)||cursor+voice.length>rate*(reveal-.4))throw Error(`Bad pickup: ${title}`)
    for(const v of voice)track[cursor++]+=v*.112*gain/rms
    cursor+=Math.round(gap*rate)
  }
  return track
}

// The first distant cheer interrupts Santa before the cup reaches his lips.
export async function tunnelBed(page,sound,effects,stadium){
  const seconds=stadium?reveal+stadium.duration:12
  const bridge=await page.evaluate(async({rate,seconds,reveal,sound,stadium})=>{
    const {stageSound}=await import(sound)
    const ctx=new OfflineAudioContext(1,Math.round(rate*seconds),rate)
    const stands=ctx.createGain()
    stands.connect(ctx.destination)
    stands.gain.value=.15
    stands.gain.linearRampToValueAtTime(.26,5.7)
    stands.gain.linearRampToValueAtTime(.72,reveal-.05)
    stands.gain.setTargetAtTime(.15,reveal+.13,.06)
    if(stadium){
      const [[,end],[goal,finish]]=stadium.cues
      stands.gain.setTargetAtTime(.47,reveal+end+.2,.23)
      stands.gain.setTargetAtTime(.14,reveal+goal-.12,.035)
      stands.gain.setTargetAtTime(.47,reveal+finish+.15,.23)
    }
    for(const t of [-3.04,.52,3.53])stageSound(stands,{id:'tunnel'},t)
    stageSound(stands,{id:'stadium'},reveal)
    return Array.from((await ctx.startRendering()).getChannelData(0))
  },{rate,seconds,reveal,sound,stadium})
  const wav=execFileSync(ffmpeg.path,['-v','error','-i','output/stadium.wav','-f','f32le','-'])
  const speech=new Float32Array(wav.buffer,wav.byteOffset,wav.byteLength/4)
  const bed=new Float32Array(bridge.length)
  bed.set(effects.subarray(-rate*reveal))
  const end=stadium?seconds:11.48
  for(let i=0;i<bed.length;i++){
    const t=i/rate
    bed[i]=(bed[i]+bridge[i]+(speech[i-reveal*rate]??0))*Math.max(0,Math.min(1,t/.14,(end-t)/.42))
  }
  return bed
}
