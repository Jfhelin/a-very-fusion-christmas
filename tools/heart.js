import {execFileSync} from 'node:child_process'
import {writeFileSync,copyFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {env} from '@huggingface/transformers'
import {KokoroTTS} from 'kokoro-js'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {ending,story,tracks} from '../src/book.js'
import {lines as opening} from './lines.js'
import {take,elves} from '../src/takes.js'
import {heartA,pickup,reveal,tunnelBed} from './tunnel.js'
import {chromium} from 'playwright'
import {score} from './score.mjs'
import {readStory} from './reading.mjs'

env.allowRemoteModels=false
const model=await KokoroTTS.from_pretrained(resolve('output/model'),{dtype:'fp32',device:'cpu'})
const rate=24000
const timings={}
const alternate='Let’s try the advanced model.'
for(const {id,lines,tail} of [{id:'heart',lines:opening,tail:1.1},{id:'advanced',lines:[[alternate,.3]],tail:0},...ending]){
  const original=['heart','advanced','pass','goal','blind','season','benchmark'].includes(id)
  const timing=await generate(`output/${id}.wav`,lines,original)
  timings[id]={duration:timing.duration+tail,cues:timing.cues}
  console.log(id,timings[id].duration.toFixed(2))
}
const {reading,original}=await readStory(model,timings.heart.cues)
// The approved tunnel pickup used the earlier story cut's music, before the editorial rests.
const audition=structuredClone(reading)
writeFileSync('output/reading.json',JSON.stringify(audition))
const {cues,frames}=reading
const pcm=b=>new Float32Array(b.buffer,b.byteOffset,b.length/4)
// Replace only these lines in memory. Keep the signed-off score and "one?" on their original beats.
for(const [id,text] of [['experienced','Or his most experienced?'],['check','And should a second elf check the work?'],['elves',elves]]){
  const i=cues.findIndex(c=>c.id===id),cue=cues[i]
  const audio=await take(model,text)
  const a=id==='check'?cues[i-1].b+.23:cue.a
  const b=a+audio.length/rate
  // The two workshop questions share one slot before the fixed "Sorry" cue.
  if(id==='experienced')original.fill(0,Math.round(cue.a*rate),Math.round(cues[i+1].b*rate))
  else if(id!=='check')original.fill(0,Math.round(cue.a*rate),Math.round(cue.b*rate))
  original.set(audio,Math.round(a*rate))
  Object.assign(cue,{text,a,b})
}
// Add space before individual readings, then rescore against the moved cues.
// No syllable is stretched, including the pause inside "Sorry. Did I say one?"
const rests={
  who:.6,fastest:.6,experienced:1.3,check:.9,one:.9,elves:1.8,
  advanced:.5,send:.7,sim:.8,alone:.5,second:.5,
  classify:.9,rules:.8,effort:.8,route:1.1,
  cascade:.7,accept:.4,repair:.6,critique:.8,author:.4,back:1.1
}
const voice=new Float32Array(original.length+Math.round(Object.values(rests).reduce((a,b)=>a+b,0)*rate))
let cursor=0,added=0
for(const cue of cues){
  if(rests[cue.id]){
    const cut=Math.round(cue.a*rate)
    voice.set(original.subarray(cursor,cut),cursor+added)
    cursor=cut
    added+=Math.round(rests[cue.id]*rate)
  }
  cue.a+=added/rate
  cue.b+=added/rate
}
if(original.length+added!==voice.length)throw Error('Unmatched editorial cue')
voice.set(original.subarray(cursor),cursor+added)
const count=Math.round(voice.length*frames/rate)
for(const [i,cue] of cues.entries()){
  if(cue.b>(cues[i+1]?.a??count/frames))throw Error(`Pickup overrun: ${cue.id}`)
}
const starts=story.map(({first,lead})=>cues.find(c=>c.id===first).a-lead)
for(const [i,{id}] of story.entries()){
  const offset=starts[i],end=starts[i+1]??count/frames
  const group=cues.filter(c=>c.a>=offset&&c.a<end)
  if(!group.length||group.at(-1).b>end)throw Error(`Bad landing: ${id}`)
  timings[id]={offset,duration:end-offset,cues:group.map(c=>[c.a-offset,c.b-offset]),
    lines:group.map(c=>[c.text]),marks:Object.fromEntries(group.map(c=>[c.id,c.a-offset]))}
}
const browser=await chromium.launch({args:['--disable-gpu']})
try{
  const page=await browser.newPage({offline:true})
  const sound='data:text/javascript;base64,'+readFileSync('src/sound.js').toString('base64')
  const bed=Buffer.from(await page.evaluate(score,{...reading,count,sound}),'base64')
  if(voice.byteLength!==bed.length)throw Error('Mismatched soundtrack stems')
  const mix=pcm(bed)
  const {offset,duration}=timings.dispatch
  const variant=mix.slice(Math.round(offset*rate),Math.round((offset+duration)*rate))
  const advanced=pcm(execFileSync(ffmpeg.path,['-v','error','-i','output/advanced.wav','-f','f32le','-']))
  const [[a,b]]=timings.advanced.cues
  if(b>=duration)throw Error('Alternate dispatch exceeds the landing')
  timings.dispatch.alternate={lines:[[alternate]],cues:[[a,b]]}
  for(let i=0;i<advanced.length;i++)variant[i]+=advanced[i]
  const passage=await tunnelBed(page,sound,mix,timings.stadium)
  const intro=mix.length-reveal*rate
  const full=new Float32Array(intro+passage.length)
  for(let i=0;i<intro;i++)full[i]=mix[i]+voice[i]
  full.set(passage,intro)
  // Use the original A master through "one chance", before its audition-only fade.
  const firstScore=pcm(Buffer.from(await page.evaluate(score,{...audition,sound}),'base64'))
  const selected=await pickup(model,'af_heart',await tunnelBed(page,sound,firstScore),heartA)
  if(selected.length<11*rate)throw Error('Incomplete tunnel audition')
  full.set(selected.subarray(0,11*rate),intro)
  timings.stadium.offset=mix.length/rate
  const tunnelStart=reveal-timings.tunnel.duration
  timings.tunnel.cues=[[3.2-tunnelStart,5.8023-tunnelStart]]
  timings.tunnel.marks.tunnel=timings.tunnel.cues[0][0]
  timings.tunnel.lines=[[heartA[0]]]
  // Do not let loudness normalization ride up the cup sound or compress "Wait".
  const normalize='loudnorm=I=-18:TP=-2:LRA=10'
  const master=`asplit[body][end];[body]${normalize},aresample=48000,atrim=end_sample=${intro*2}[a];`+
    `[end]atrim=start_sample=${intro},asetpts=PTS-STARTPTS,volume=.9,aresample=48000[b];[a][b]concat=n=2:v=0:a=1`
  const input=['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','1','-i','-']
  execFileSync(ffmpeg.path,[...input,'-af',normalize,'-ar','48000','output/detour.wav'],{input:Buffer.from(variant.buffer)})
  const mastered=pcm(execFileSync(ffmpeg.path,[...input,'-af',master,'-ar','48000','-f','f32le','-'],
    {input:Buffer.from(full.buffer),maxBuffer:40*1024*1024}))
  await spaceChapters(page,sound,mastered)
}finally{await browser.close()}
writeFileSync('output/times.json',JSON.stringify(timings))
const files=[...tracks.map(id=>`${id}.wav`),'times.json']
const checking=process.argv.includes('--check')
if(checking){
  for(const file of files){
    const approved=readFileSync(`audio/${file}`),fresh=readFileSync(`output/${file}`)
    if(approved.equals(fresh)){console.log(file,'identical');continue}
    if(['story.wav','detour.wav'].includes(file)&&sameMix(approved,fresh,file))continue
    console.error(`${file} differs from the approved version.`)
    process.exitCode=1
  }
}else{
  for(const file of files)copyFileSync(`output/${file}`,`audio/${file}`)
  console.log('Updated audio/ and timing. Run npm run build to refresh the player.')
}

// Offline Web Audio can round a synthesized sample either way at a 16-bit boundary.
function sameMix(a,b,file){
  const start=a.indexOf('data')+8
  if(start<8||a.length!==b.length||!a.subarray(0,start).equals(b.subarray(0,start)))return false
  let changed=0
  for(let i=start;i<a.length;i+=2){
    const delta=Math.abs(a.readInt16LE(i)-b.readInt16LE(i))
    if(delta>1)return false
    if(delta)changed++
  }
  console.log(`${file}: ${changed} of ${(a.length-start)/2} samples differ by one 16-bit step`)
  return true
}

async function spaceChapters(page,sound,mastered){
  // Land the fourth breath on the lowered cup, never on the tunnel iris.
  const breath=1.2,rate=48000,extra=Math.round(rate*breath)
  const seams={parcel:60,choices:36,effort:32,cocoa:12,stadium:0}
  const spaced=new Float32Array(mastered.length+Object.keys(seams).length*extra)
  let from=0,padding=0
  for(const {id} of [...story,ending[0]]){
    const item=timings[id]
    const cut=Math.round((item.offset+item.duration)*rate)
    item.offset+=padding/rate
    if(!(id in seams))continue
    item.breath=breath
    const bed=await page.evaluate(async({sound,rate,extra,first})=>{
      const {scoreBeat}=await import(sound)
      const ctx=new OfflineAudioContext(1,extra,rate)
      const box=ctx.createGain()
      box.connect(ctx.destination)
      box.gain.value=.39
      for(let i=0;i<3;i++)scoreBeat(box,.015+i*.43,first+i)
      return Array.from((await ctx.startRendering()).getChannelData(0))
    },{sound,rate,extra,first:seams[id]})
    spaced.set(mastered.subarray(from,cut),from+padding)
    // Carry the existing room tone into the phrase and back out of it. Neither
    // adjacent line is stretched or ducked; the tunnel take rides at its original gain.
    const fade=.065*rate
    for(let i=0;i<extra;i++){
      const left=Math.max(0,1-i/fade),right=Math.max(0,1-(extra-1-i)/fade)
      spaced[cut+padding+i]=bed[i]*Math.min(1,(extra-i)/(.24*rate))+
        left*(mastered[cut+i]??0)+right*mastered[cut-extra+i]
    }
    padding+=extra
    from=cut
  }
  spaced.set(mastered.subarray(from),from+padding)
  for(const id of ['goal','sequence','benchmark'])timings[id].breath=breath
  execFileSync(ffmpeg.path,['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','1','-i','-','output/story.wav'],
    {input:Buffer.from(spaced.buffer)})
}

async function generate(file,lines,original){
const track=new Float32Array(rate*60),cues=[]
let cursor=.32*rate
for(const [text,gap] of lines){
  const samples=await take(model,text,original)
  track.set(samples,cursor)
  cues.push([cursor/rate,(cursor+samples.length)/rate])
  cursor+=samples.length+Math.round(gap*rate)
}
execFileSync(ffmpeg.path,['-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-',
  '-af','loudnorm=I=-19:TP=-3:LRA=9','-ar','24000',file],
  {input:Buffer.from(track.buffer,0,cursor*4)})
return {duration:cursor/rate,cues}
}
