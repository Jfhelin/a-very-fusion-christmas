import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {KokoroTTS} from 'kokoro-js'
import {env} from '@huggingface/transformers'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {foley} from './foley.mjs'
import {rate,heartA,pickup,tunnelBed} from './tunnel.js'

env.allowRemoteModels=false
const george=process.argv.includes('--george')
const voiceName=george?'bm_george':'af_heart'
const dir=george?'output/tunnel-george':'output/tunnel-audition'
mkdirSync(dir,{recursive:true})
const seconds=12
const reading=JSON.parse(readFileSync('output/reading.json'))
const sound='data:text/javascript;base64,'+readFileSync('src/sound.js').toString('base64')
const ff=args=>execFileSync(ffmpeg.path,['-v','error','-y',...args])
const floats=buffer=>new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4)
let bed
const browser=await chromium.launch({args:['--disable-gpu']})
try{
  const page=await browser.newPage({offline:true})
  const mix=Buffer.from(await page.evaluate(foley,{...reading,sound}),'base64')
  bed=await tunnelBed(page,sound,floats(mix))
}finally{await browser.close()}

const model=await KokoroTTS.from_pretrained(resolve('output/model'),{dtype:'fp32',device:'cpu'})
const takes=[
  george?[heartA[0],[['wˈeɪt…',.46],['kæn ju hˈɪə ðˈæt↗?',0,.84]]]:heartA,
  ['Hang on. That’s not sleigh bells.', [[george?'hˈæŋ ˈɒn.':'hˈæŋ ˈɑːn.',.27],[george?'ðæts nˈɒt slˈeɪ bˌɛlz.':'ðæts nˈɑːt slˈeɪ bˌɛlz.']]],
  ['Listen.', [['lˈɪsən.']]]
]
if(george)takes.push(
  ['I’ve only just sat down.',[['aɪv ˈəʊnli dʒˈʌst sæt dˈaʊn.']],'SANTA',4.92,.91],
  ['Santa… did you order a stadium?', [['sˈæntə…',.25],['dɪd ju ˈɔːdəɹ ə stˈeɪdiəm↗?']],'ELF',4.34,1.06],
  ['Well, that’s one way to test a football simulator.',[['wˈɛl, ðæts wˈʌn wˈeɪ tə tˈɛst ə fˈʊtbɔːl sˈɪmjʊlˌeɪtə.']],'SANTA',3.9,.95]
)
const plates=[]
for(const file of ['cocoa-4.6','tunnel-3.8','stadium-1.2']){
  plates.push(await sharp(`output/desktop/${file}.jpg`).extract({left:0,top:92,width:960,height:330}).png().toBuffer())
}
const cards=[],tracks=[]
for(const [i,take] of takes.entries()){
  const [title,,role='INTO THE TUNNEL']=take
  const letter='ABCDEF'[i],track=await pickup(model,voiceName,bed,take)
  tracks.push(Buffer.from(track.buffer))
  const card=Buffer.from(`<svg width="960" height="540" xmlns="http://www.w3.org/2000/svg">
    <rect width="960" height="540" fill="#0b1823"/>
    <path d="M0 58H960M0 390H960" stroke="#e9b467" stroke-width="2"/>
    <g text-anchor="middle" fill="#ffdc96" font-family="Arial" font-weight="bold">
      <text x="480" y="36" font-size="17" letter-spacing="4">${george?'GEORGE':'HEART'}   /   ${role}   /   ${letter}</text>
      <text x="480" y="465" font-family="Georgia" fill="#fff7e3" font-size="${title.length>40?32:36}">${title}</text>
      <text x="480" y="509" font-size="15" letter-spacing="3">A VERY FUSION CHRISTMAS</text>
    </g></svg>`)
  for(const [j,duration] of [2.5,5.5,4].entries()){
    await sharp(card).composite([{input:plates[j],top:59,left:0}]).png().toFile(`${dir}/${letter}${j}.png`)
    cards.push(`file '${letter}${j}.png'\nduration ${duration}`)
  }
}
writeFileSync(`${dir}/cards.txt`,cards.join('\n')+`\nfile '${george?'F':'C'}2.png'\n`)
writeFileSync(`${dir}/mix.f32`,Buffer.concat(tracks))
ff(['-f','concat','-i',`${dir}/cards.txt`,'-f','f32le','-ar',String(rate),'-ac','1','-i',`${dir}/mix.f32`,
  '-af','volume=0.9,alimiter=limit=0.85:level=0','-t',String(takes.length*seconds),'-r','24','-c:v','libx264','-pix_fmt','yuv420p',
  '-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart',george?'output/tunnel-george.mp4':'output/tunnel-abc.mp4'])
