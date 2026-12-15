import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {lines} from './lines.js'

const rate=24000
const frames=30
const direction=[
  ['presents','Now, imagine that every one of these presents is a software development task.',.54],
  ['elves','And every elf represents a different A I model.',1.05],
  ['rename','First up. Rename user name to user email across the repository, and update the documentation.',.67],
  ['fast','Would you choose a fast, efficient model?',.35],
  ['advanced','Or a more powerful reasoning model?',.91],
  ['send','For this one, let’s take the fast train.',2.18],
  ['sim','Now, build a complete football simulator.',.37],
  ['players','Twenty-two players. Realistic movement. Heat maps, instant replay, and accurate offside detection.',.66],
  ['same','Would you still choose the same model?',.64],
  ['alone','And would you trust a single model to do everything?',.43],
  ['second','Or would you want another model to review the implementation?',.89],
  ['scale','Now imagine making these decisions for every task, across thousands of developers,',.14],
  ['release','while new models are released all the time.',1.73],
  ['question','Until now, you’ve been pulling every lever yourself.',.33],
  ['under','Let’s look underneath.',.58],
  ['fusion','Meet GitHub Copilot Fusion.',.39],
  ['classify','Picture its lightweight task classifier as four gauges. It reads them together.',.44],
  ['reasoning','Reasoning. How much analysis is needed?',.32],
  ['code','Code generation. What needs writing or changing?',.32],
  ['debug','Debugging. Are there faults to investigate?',.32],
  ['tools','Tool use. Will we need search, files, or a terminal?',.51],
  ['find','For our rename, find every reference.',.19],
  ['edit','Make consistent edits, including the docs.',.48],
  ['rules','Now the football simulator. Think through the offside rule.',.17],
  ['generate','Write the simulation.',.19],
  ['faults','Investigate unexpected behaviour.',.19],
  ['test','And run tests in the terminal.',.45],
  ['effort','You choose the effort. Standard, High, or Max.',.47],
  ['route','Fusion uses the task analysis and your effort level to choose both the workflow,',.13],
  ['patterns','Single, Cascade, or Critique,',.14],
  ['steps','and which model and reasoning effort to use at each step.',.68],
  ['single','Single. One model takes the task all the way to the finish.',.79],
  ['cascade','Cascade. An efficient model drafts a solution. A judge checks it.',.49],
  ['accept','The judge can accept the draft,',.22],
  ['repair','or send it to a stronger model for repairs.',.81],
  ['critique','Critique. Let’s follow one reviewer.',.34],
  ['draft','One model drafts the solution.',.27],
  ['review','Another checks it independently,',.14],
  ['feedback','and sends feedback to the original model,',.17],
  ['author','which revises the work.',.95],
  ['back','Remember that queue?',1.01],
  ['right','The right models.',.48],
  ['workflow','The right workflow.',.42],
  ['each','For each task.',1.32],
  ['cocoa','And Santa finally has time for that hot chocolate.',3.42],
  ['tunnel','Is that a crowd I hear?',3.51]
]

export async function readStory(model,times){
  const track=new Float32Array(rate*300)
  const intro=1.1
  const opening=execFileSync(ffmpeg.path,['-loglevel','error','-i','output/heart.wav','-t',String(times[5][1]+.3),'-ar',String(rate),'-ac','1','-f','f32le','-'],{maxBuffer:2*1024*1024})
  track.set(new Float32Array(opening.buffer,opening.byteOffset,opening.length/4),intro*rate)
  const cues=times.slice(0,6).map(([a,b],i)=>({id:['eve','who','fastest','experienced','check','one'][i],text:lines[i][0],a:intro+a,b:intro+b}))
  let next=Math.round((intro+times[5][1]+2.49)*rate)
  for(const [id,text,gap] of direction){
    const {audio}=await model.generate(text,{voice:'af_heart',speed:.97})
    const sound=x=>Math.abs(x)>.0015
    if(!audio.some(sound))throw Error(`No audio in ${id}`)
    const take=audio.slice(Math.max(0,audio.findIndex(sound)-650),audio.findLastIndex(sound)+1200)
    // Match the original spoken RMS. Integrated loudnorm is unreliable on short pickups.
    const rms=Math.sqrt(take.reduce((sum,v)=>sum+v*v,0)/take.length)
    const samples=take.map(v=>v*10**(-19/20)/rms)
    track.set(samples,next)
    cues.push({id,text:text.replace('A I model','AI model').replace('user name to user email','userName to userEmail'),a:next/rate,b:(next+samples.length)/rate})
    next+=samples.length+Math.round(gap*rate)
  }
  const count=Math.ceil(next*frames/rate)
  return {reading:{rate,frames,count,intro,cues},original:track.subarray(0,count*rate/frames)}
}
