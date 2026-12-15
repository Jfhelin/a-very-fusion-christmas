import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {KokoroTTS} from 'kokoro-js'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {take,elves,crowd,names,prices} from '../src/takes.js'

const model=await KokoroTTS.from_pretrained(resolve('output/model'),{dtype:'fp32',device:'cpu'})
const sections=[
  ['01   /   Spaced text: A I',[elves.replace('AI','A I')],['And every elf represents','a different A I model.']],
  ['02   /   Stressed letter names',[elves],['And every elf represents','a different AI model.']],
  ['03   /   In the tunnel',[crowd],[crowd]],
  ['04   /   The two builds',names,['Claude Sonnet 5.5 built option A.','Copilot Fusion, on High, built option B.']],
  ['05   /   The bill',prices,['Option A: 240 AI credits.','Option B: 141.']]
]
const dir='output/audition'
mkdirSync(dir,{recursive:true})
const plate=await sharp('docs/parcel.jpg').resize(960,540).blur(3).modulate({brightness:.45}).png().toBuffer()
const pieces=[],frames=[]
let samples=0
function append(pcm){
  samples+=pcm.length
  pieces.push(Buffer.from(pcm.buffer,pcm.byteOffset,pcm.byteLength))
}
for(const [i,[label,lines,display]] of sections.entries()){
  const start=samples
  append(new Float32Array(8400))
  for(const text of lines){
    const pcm=await take(model,text)
    console.log(text,(samples/24000).toFixed(3),((samples+pcm.length)/24000).toFixed(3))
    append(pcm)
    append(new Float32Array(9600))
  }
  append(new Float32Array(6000+(1000-samples%1000)%1000))
  const svg=`<svg width="960" height="540" xmlns="http://www.w3.org/2000/svg">
    <rect x="70" y="134" width="820" height="272" rx="20" fill="#081620" fill-opacity=".90" stroke="#dfa44e" stroke-width="2"/>
    <g font-family="Arial" text-anchor="middle" font-weight="bold">
      <text x="480" y="195" font-size="24" fill="#ffd58a">${label}</text>
      ${display.map((s,j)=>`<text x="480" y="${290+(j-(display.length-1)/2)*46}" font-size="36" fill="#fffbeb" font-family="Georgia">${s}</text>`).join('')}
      <text x="480" y="372" font-size="15" letter-spacing="3" fill="#ffd58a">HEART   /   VOICE STUDY</text>
    </g></svg>`
  await sharp(plate).composite([{input:Buffer.from(svg)}]).png().toFile(`${dir}/${i}.png`)
  frames.push(`file '${i}.png'\nduration ${(samples-start)/24000}`)
}
writeFileSync(`${dir}/cards.txt`,frames.join('\n')+`\nfile '${sections.length-1}.png'\n`)
execFileSync(ffmpeg.path,['-v','error','-y','-f','concat','-i',`${dir}/cards.txt`,'-f','f32le','-ar','24000','-ac','1','-i','-',
  '-af','loudnorm=I=-18:TP=-2:LRA=9','-t',String(samples/24000),'-r','24','-c:v','libx264','-pix_fmt','yuv420p',
  '-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart','output/heart-review.mp4'],{input:Buffer.concat(pieces)})
