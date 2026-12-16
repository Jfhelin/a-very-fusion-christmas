export const elves='And every elf represents a different AI model.'
export const crowd='Is that a crowd I hear?'
export const reactions={
  A:'You preferred the single-model build. Would you pay 99 more credits for it?',
  B:'You picked the one that cost less. Now let’s see how three models did that.'
}
export const names=[
  'Claude Sonnet five point five built option A.',
  'Copilot Fusion, on High, built option B.'
]
export const prices=[
  'Option A: two hundred and forty AI credits.',
  'Option B: one hundred and forty-one.'
]
// Kokoro's English phonemizer reduces the first letter of "A I" to the article.
const phonemes=new Map([
  [elves,'ænd ˈɛvɹi ˈɛlf ɹˌɛpɹᵻzˈɛnts ɐ dˈɪfɹənt ˈeɪ ˈaɪ mˈɑːdəl.'],
  [crowd,'ɪz ðˌæɾə kɹˈaʊd aɪ hˈɪɹ…?'],
  [names[0],'klˈɔːd sˈɑːnɪt fˈaɪv pˈɔɪnt fˈaɪv bˈɪlt ˈɑːpʃən ˈeɪ.'],
  [names[1],'kˈoʊpaɪlət fjˈuːʒən, ɑːn hˈaɪ, bˈɪlt ˈɑːpʃən bˈiː.'],
  [prices[0],'ˈɑːpʃən ˈeɪ: tˈuː hˈʌndɹɪd ænd fˈɔːɹɾi ˈeɪ ˈaɪ kɹˈɛdɪts.'],
  [prices[1],'ˈɑːpʃən bˈiː: wˈʌn hˈʌndɹɪd ænd fˈɔːɹɾi wˈʌn.']
])
export async function take(model,text,original=false){
  const ipa=phonemes.get(text)
  const opts={voice:'af_heart',speed:ipa?.94:.97}
  const {audio}=ipa?await model.generate_from_ids(model.tokenizer(ipa).input_ids,opts):await model.generate(text.replace('3D','three dee').replace('99','ninety-nine'),opts)
  const heard=x=>Math.abs(x)>(original?.0015:.0005)
  if(!audio.some(heard))throw Error(`No voice: ${text}`)
  if(original)return audio.slice(Math.max(0,audio.findIndex(heard)-600),audio.findLastIndex(heard)+1200)
  const clip=audio.slice(Math.max(0,audio.findIndex(heard)-1680),audio.findLastIndex(heard)+2400)
  const rms=Math.sqrt(clip.reduce((sum,v)=>sum+v*v,0)/clip.length)
  return clip.map(x=>x*.112/rms)
}
