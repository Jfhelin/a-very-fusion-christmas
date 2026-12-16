import {book,production,tracks,secondBill} from './book.js'
import {openGlobe,mute,prepare,play,pause,clock,sipTail,lightTurns,detent} from './sound.js'
import {draw} from './stage.js'
import {extendDesk} from './opening.js'
import {efforts,effortPosition,illustratedTask} from './routing.js'
import {compare,invite} from './comparison.js'
import {costs} from './season.js'
import {cameraControls} from './look.js'

const $=id=>document.getElementById(id)
const footer=document.querySelector('footer'),dialog=$('controls'),black=$('black')
const defaults={route:0,effort:1,task:null,accept:false}
const windowMode=new URLSearchParams(location.search).get('window')==='1'
const state={...defaults,angle:0,tilt:0,zoom:1,lookX:0,lookY:0}
let resumeAfterApp=false
let pendingVote=false
let index=0,running=false,ready=false,starting=false,paused=false,muted=false,end=false,presenter
let current=book[0]
const here=()=>current
const labels=['','The last parcel','Dispatch','Inside the desk','Three routes','Boxing Day','The blind trial','A season','The lights']
const startButton=$('play')
const mutedButton=$('play-muted')
const trialIndex=book.findIndex(item=>item.id==='blind')
const checkpoints={
  task:'Choose a model, or select Next to take the fast train.',
  effort:'Try another task or effort to see the route and models change. Select Next to continue.',
  blind:'Choose A or B to continue.',
  benchmark:'Compare scores, costs and times, or select Next to continue.'
}
function view(){
  look.center()
  $('reset-view')?.remove()
}
const nextIndex=()=>here().id==='stadium'?book.findIndex(b=>b.id==='blind'):index+1
const previous=()=>go(here().id==='blind'?'stadium':index-1)
function copy(text){
  return text.replaceAll('G P T six point one','GPT-6.1').replaceAll('G P T six point three','GPT-6.3')
    .replaceAll('G P T six','GPT-6').replaceAll('A I credits','AI credits')
    .replaceAll('five point five','5.5').replaceAll('Terminal Bench four point one','Terminal-Bench 4.1')
}
function hint(text,detail='',kicker=''){
  $('info').hidden=!text
  for(const [id,value] of [['title',text],['note',detail],['kicker',kicker]]){
    if($(id).textContent!==value)$(id).textContent=value
  }
}
function action(text,fn,selected=false,parent=$('actions')){
  const b=document.createElement('button')
  b.textContent=text
  if(selected)b.setAttribute('aria-pressed','true')
  b.onclick=fn
  parent.append(b)
  return b
}
function transport(){
  const {id}=here()
  $('next').hidden=id==='blind'
  $('next').classList.toggle('waiting',end&&!paused&&id!=='blind'&&index<book.length-1)
  const prompt=end?checkpoints[id]??'':''
  if($('checkpoint').textContent!==prompt)$('checkpoint').textContent=prompt
}
function syncInputs(){
  const task=illustratedTask(here(),clock(),state)
  for(const [i,b] of Array.from($('actions').children).entries()){
    const selected=String(i<2?i===task:i-2===state.effort)
    if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected)
  }
}
function openingReset(){
  if(!running)return
  if(here().chapter!==1&&!['dispatch','choices','switches','tunnel'].includes(here().id))return
  const moved=Math.abs(Math.sin(state.angle/2))>.001||Math.abs(state.tilt)>.001||Math.abs(state.zoom-1)>.001
  const button=$('reset-view')
  if(!moved)button?.remove()
  else if(!button)action('Reset view',view).id='reset-view'
}
function turnLights(effort,t,manual){
  const dial=state.lighting
  if(manual)dial.manual=true
  if(dial.effort===effort)return
  const from=paused?effort:effortPosition(t,dial)
  dial.effortMove={from,at:t,duration:.24+.25*Math.abs(effort-from)}
  dial.effort=effort
  for(const [i,b] of Array.from($('actions').children).entries())b.setAttribute('aria-pressed',String(i===effort))
  if(!paused)detent()
}
function illuminate(entry,t){
  const dial=state.lighting
  if(t>=entry.duration-sipTail){
    if($('actions').childElementCount)$('actions').replaceChildren()
    return
  }
  const [high,max]=dial.turns
  if(!dial.manual&&t>=high)turnLights(t<max?1:2,t<max?high:max,false)
  state.lightLevel=effortPosition(t,dial)
}
const actions=$('actions')
function aimDial(e){
  const {left,top,width}=actions.getBoundingClientRect()
  const x=e.clientX-left-width/2,y=top+width/2-e.clientY
  if(Math.hypot(x,y)>width*.1)turnLights(Math.abs(x)<1.73*y?1:x<0?0:2,clock(),true)
}
actions.onpointerdown=e=>{
  if(here().id!=='lights'||!e.isPrimary||e.button!==0)return
  actions.setPointerCapture(e.pointerId)
  if(e.target===actions)aimDial(e)
  else turnLights(Array.from(actions.children).indexOf(e.target),clock(),true)
}
actions.onpointermove=e=>{
  if(here().id==='lights'&&actions.hasPointerCapture(e.pointerId))aimDial(e)
}
function act(){
  $('actions').replaceChildren()
  transport()
  $('next').textContent=index===book.length-1?'Restart':'Next ›'
  $('prev').disabled=index===0
  const {id}=here()
  function select(key,value){
    if(key==='effort'&&value!==state.effort){
      const at=clock(),from=paused?value:effortPosition(at,state)
      state.effortMove={from,at,duration:.24+.25*Math.abs(value-from)}
    }
    state[key]=value
    if(id==='effort')syncInputs()
    else act()
  }
  if(id==='task'){
    for(const [i,label] of ['Fast model','Advanced model'].entries())action(label,()=>{state.route=i;go('dispatch','next')})
  }
  if(id==='gauges'||id==='effort'){
    for(const [i,label] of ['Rename','Simulator'].entries())action(label,()=>select('task',i),state.task===i)
  }
  if(id==='effort'){
    for(const [i,label] of efforts.entries())action(label,()=>select('effort',i),state.effort===i)
  }
  if(['single','cascade','critique'].includes(id)){
    for(const name of ['single','cascade','critique'])action(name[0].toUpperCase()+name.slice(1),()=>go(name),name===id)
    if(id==='cascade')action(state.accept?'Try repair':'Try accept',()=>{state.accept=!state.accept;go(id)})
  }
  if(id==='stadium'){
    action('Formations',()=>select('heat',false),state.heat===false)
    action('Heatmap',()=>select('heat',true),state.heat===true)
    action('Replay pass',()=>go('pass'))
  }
  if(id==='pass'){
    const scrub=document.createElement('input')
    Object.assign(scrub,{type:'range',min:'-2',max:'2',step:'.01',value:state.scrub??0})
    scrub.setAttribute('aria-label','Replay position relative to first contact')
    scrub.oninput=()=>state.scrub=Number(scrub.value)
    $('actions').append(scrub)
    action('First contact',()=>{view();select('scrub',0)})
    action('Play on',()=>go('goal'))
  }
  if(id==='blind'){
    for(const letter of ['A','B'])action(`Vote ${letter}`,()=>{
      if(!pendingVote||here().id!=='blind')return
      state.vote=letter
      pendingVote=false
      go('names','vote')
    })
  }
  if(here().chapter===7)action('Explore leaderboards',()=>{
    $('results').showModal()
    $('results').scrollTop=0
  }).className='primary'
  if(id==='lights'){
    state.lighting={effort:0,manual:false,turns:lightTurns(here()),effortMove:{from:0,at:0,duration:1}}
    for(const [i,label] of efforts.entries()){
      const b=action(label,()=>turnLights(i,clock(),true))
      b.setAttribute('aria-pressed',String(i===0))
      b.setAttribute('aria-label',`${label}: ${['village','add the hillside','spell FUSION'][i]}`)
    }
  }
  openingReset()
}
function go(to,reason){
  let target=typeof to==='string'?book.findIndex(item=>item.id===to):Math.max(0,Math.min(book.length-1,to))
  if(pendingVote&&target>trialIndex)return
  // Back from a later chapter must not manufacture a preference.
  if(!state.vote&&target>trialIndex&&book[target].chapter===6)target=trialIndex
  if(checkpoints[here().id]&&target>index&&reason!=='next'&&reason!=='vote')return
  if($('results').open&&book[target].chapter!==7)$('results').close()
  index=target
  end=false
  if(paused)setPause(false)
  look.center(false)
  const landing=book[index]
  current=landing.alternate&&state.route?{...landing,...landing.alternate,detour:true}:landing
  if(landing.id==='credits'&&state.vote==='B'){
    current={...landing,...secondBill,id:landing.id,track:secondBill.id}
  }
  const entry=here()
  if(entry.id==='blind')pendingVote=true
  if(entry.id==='task')state.route=0
  for(const [i,button] of Array.from($('chapters').children).entries()){
    button.disabled=(pendingVote&&i>=6)||(!!checkpoints[entry.id]&&i>=entry.chapter)
    if(i+1===entry.chapter)button.setAttribute('aria-current','step')
    else button.removeAttribute('aria-current')
  }
  if(index===0)Object.assign(state,defaults)
  if(entry.id==='gauges')state.task=null
  document.body.dataset.shot=entry.id
  $('benchmark').hidden=entry.id!=='benchmark'
  state.scrub=null
  state.heat=null
  state.effortMove=null
  $('chapter').textContent=`0${entry.chapter}  /  ${labels[entry.chapter]}`
  if(entry.id==='blind'||index===0)state.vote=null
  canvas.setAttribute('aria-label',entry.id==='credits'?
    'This run only, in AI credits. A: Claude Sonnet 5.5, 240. B: Fusion High, 141. B used 99 fewer (41.25% less).':
    entry.id==='sequence'?'B used Cascade on High. GPT-6.1 Sol drafted, GPT-6 Luna requested changes, Claude Opus 5.5 repaired.':
    stageLabel)
  compare(entry,state,expanded=>{
    footer.inert=document.querySelector('nav').inert=expanded
    if(presenter&&!presenter.closed)presenter.document.body.inert=expanded
    if(expanded)resumeAfterApp=!paused
    if(resumeAfterApp)setPause(expanded)
  })
  play(entry,reason==='auto',book.slice(index).find(item=>checkpoints[item.id]))
  act()
  updatePresenter()
}
function updatePresenter(){
  const entry=here()
  if(presenter&&!presenter.closed){
    presenter.document.querySelector('h2').textContent=entry.title
    const script=entry.lines.map(l=>l[0])
    if(entry.id==='holiday')script.splice(-1,0,`[Silent turns: ${production.asOf}. Rounded credit value so far, not an invoice or savings. Wait for Santa’s punchline.]`)
    presenter.document.querySelector('p').textContent=copy(script.join(' '))
    presenter.document.querySelector('strong').textContent=checkpoints[entry.id]??`Next: ${book[nextIndex()]?.title??'End'}`
    presenter.document.querySelector('button:last-of-type').disabled=entry.id==='blind'
  }
}
function soundControls(){
  $('mute').setAttribute('aria-pressed',String(muted))
  $('mute').title=muted?'Unmute and hide captions (M)':'Mute and show captions (M)'
  if(ready)$('loading').textContent=muted?'Muted · Captions on':'Muted playback includes captions'
  if(starting)$('loading').textContent=muted?'Starting · Captions on':'Starting the story…'
  if(presenter&&!presenter.closed)presenter.document.getElementById('sound').textContent=$('mute').title
}
function toggleMute(){
  muted=!muted
  mute(muted)
  soundControls()
  if(running)caption(here(),clock())
}
async function start(silent=muted){
  if(!ready||running)return
  ready=false
  starting=true
  startButton.disabled=mutedButton.disabled=true
  if(silent!==muted)toggleMute()
  else soundControls()
  try{
    await prepare(tracks,look.start)
  }catch(error){
    $('loading').textContent=`Audio failed: ${error.message}. Check the audio files and reload.`
    throw error
  }finally{
    starting=false
  }
  running=true
  if(windowMode)document.querySelector('h1').textContent=document.title
  $('start').hidden=true
  footer.hidden=false
  go(0)
  window.dispatchEvent(new CustomEvent('story-start',{detail:book}))
}
function setPause(on){
  paused=on
  pause(on)
  $('pause').textContent=on?'▶':'Ⅱ'
  $('pause').setAttribute('aria-label',on?'Play':'Pause')
  $('pause').title=on?'Play (P)':'Pause (P)'
  transport()
}
function next(){
  if(!running)return start()
  go(nextIndex()%book.length,'next')
}
async function present(){
  const panel=window.open('','fusion-notes','width=540,height=680')
  if(!running)await start()
  if(!running){panel?.close();return}
  presenter=panel
  if(!presenter)return look.tell('Allow pop-ups to open presenter notes.')
  presenter.document.body.innerHTML=`<style>body{font:20px/1.5 system-ui;background:#131c2b;color:#fff3dc;padding:30px}button{padding:12px;margin:5px}</style><small>Presenter</small><h2></h2><p></p><strong></strong><hr>`
  action('',toggleMute,false,presenter.document.body).id='sound'
  presenter.onkeydown=e=>{
    if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!presenter.document.body.inert)toggleMute()
  }
  for(const [label,fn] of [['Back',previous],['Replay',()=>go(index)],['Next',next]])action(label,fn,false,presenter.document.body)
  soundControls()
  updatePresenter()
}
startButton.onclick=()=>start(false)
mutedButton.onclick=()=>start(true)
$('prev').onclick=previous
$('next').onclick=next
$('pause').onclick=()=>setPause(!paused)
$('replay').onclick=()=>go(index)
$('mute').onclick=e=>{
  toggleMute()
  if(ready&&e.detail)(muted?mutedButton:startButton).focus({preventScroll:true})
}
async function fullscreen(){
  if(!document.fullscreenEnabled)return look.tell('Full screen is unavailable in this browser.')
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch(error){
    console.warn('Full screen unavailable:',error)
    look.tell('Could not switch full screen in this browser.')
  }
}
let resumeOnClose=false
function openPanel(panel){
  if(dialog.open)dialog.close()
  else{
    resumeOnClose=running&&!paused
    if(resumeOnClose)setPause(true)
    if(presenter&&!presenter.closed)presenter.document.body.inert=true
  }
  panel.showModal()
  panel.scrollTop=0
}
function dismiss(resume=resumeOnClose){
  if(black.open)black.close()
  else dialog.close()
  if(presenter&&!presenter.closed)presenter.document.body.inert=false
  if(resume&&paused)setPause(false)
}
const shortcuts=new Map()
function command(label,key,fn,parent=$('commands')){
  const button=action(label,null,false,parent)
  if(fn)button.onclick=()=>{
    dismiss()
    fn()
  }
  const shortcut=key==='→'?'ArrowRight':key==='←'?'ArrowLeft':key
  button.setAttribute('aria-keyshortcuts',shortcut)
  shortcuts.set(shortcut.toLowerCase(),button)
  const hint=document.createElement('kbd')
  hint.setAttribute('aria-hidden','true')
  hint.textContent=key
  button.append(hint)
  return button
}
function openMenu(){
  const commands=$('commands'),scene=$('scene-commands')
  shortcuts.clear()
  commands.replaceChildren()
  scene.replaceChildren()
  if(running){
    command('Previous','←',previous).disabled=$('prev').disabled
    command(index===book.length-1?'Restart':'Next','→',next).disabled=$('next').hidden
    command('Replay','R',()=>go(index))
    command(paused?'Resume':'Pause','P').onclick=()=>dismiss(!resumeOnClose)
    command('First','Home',()=>go(0))
    command('Last','End',()=>go(book.length-1)).disabled=pendingVote||!!checkpoints[here().id]
    command('Reset view','0',view)
    for(const [i,b] of $('actions').querySelectorAll('button:not(#reset-view)').entries()){
      command(b.textContent,String(i+1),()=>b.click(),scene)
    }
  }else command('Play story','→',start).disabled=!ready
  command(muted?'Unmute':'Mute + CC','M',toggleMute)
  command(document.fullscreenElement?'Exit full screen':'Full screen','F',fullscreen)
  command('Black','B').onclick=()=>openPanel(black)
  command('Presenter notes','V',present).disabled=!running&&!ready
  $('scene-options').hidden=!scene.childElementCount
  $('menu-guide').textContent=running&&checkpoints[here().id]||'Four stops: choose a model, explore the desk, vote and compare scores.'
  openPanel(dialog)
}
$('help').onclick=openMenu
$('close').onclick=black.onclick=()=>dismiss()
for(const panel of [dialog,black])panel.oncancel=e=>{
  e.preventDefault()
  dismiss()
}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const {left,right,top,bottom}=dialog.getBoundingClientRect()
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dismiss()
}
$('dismiss').onclick=()=>$('results').close()
for(let i=1;i<=book.at(-1).chapter;i++)action(`${i} · ${labels[i]}`,async()=>{
  dismiss()
  if(!running)await start()
  if(running)go(book.findIndex(item=>item.chapter===i))
},false,$('chapters'))
const canvas=$('stage')
const stageLabel=canvas.getAttribute('aria-label')
const look=cameraControls(canvas,state,{
  windowMode,running:()=>running,moved:openingReset,
  blocked:()=>paused||dialog.open||black.open||$('results').open||$('demos').classList.contains('expanded')
})
if(windowMode){
  extendDesk()
  dialog.querySelector('.privacy').textContent='Window preview · No audience counts. Motion, choices and votes stay on this device.'
  $('menu-guide').nextElementSibling.textContent='Drag to orbit. Pinch or scroll to zoom. Use Motion on a phone to keep the world level as you twist. Reset view to center your gaze.'
}else canvas.onclick=()=>{if(!running)start()}
addEventListener('keydown',async e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.key.toLowerCase()
  if(black.open){
    if(k==='b'&&!e.repeat)dismiss()
    return
  }
  if(dialog.open){
    if(k==='?'&&!e.repeat)return dismiss()
    const button=shortcuts.get(k==='n'?'v':k)
    if(button){
      e.preventDefault()
      if(!e.repeat)button.click()
    }
    return
  }
  const closeApp=$('demos').querySelector('.open .back')
  if(closeApp){
    if(k==='escape')closeApp.click()
    return
  }
  if(k==='m'&&!e.repeat)return toggleMute()
  if(e.target.tagName==='INPUT'||$('results').open)return
  if(k==='b'&&!e.repeat)return openPanel(black)
  if(k==='?'&&!e.repeat)return openMenu()
  if(k==='f'&&!e.repeat)return fullscreen()
  if((k==='enter'||k===' ')&&e.target.tagName==='BUTTON')return
  if([' ','enter','arrowright','arrowdown','pagedown'].includes(k)){
    e.preventDefault()
    return next()
  }
  if(k==='v'||k==='n')return present()
  if(windowMode&&!running&&(k==='escape'||k==='0'))return view()
  if(!running)return
  if(['arrowleft','arrowup','pageup','backspace'].includes(k))previous()
  if(k==='home')go(0)
  if(k==='end')go(book.length-1)
  if(k==='r')go(index)
  if(k==='p')setPause(!paused)
  if(k==='escape'||k==='0')view()
  if(!e.repeat&&/^[1-5]$/.test(k))$('actions').querySelectorAll('button')[Number(k)-1]?.click()
})
function caption(entry,t){
  const i=muted?entry.cues.findIndex(([a,b])=>t>=a&&t<b):-1
  const text=copy(entry.lines[i]?.[0]??'')
  if($('caption').textContent!==text)$('caption').textContent=text
}
function tick(now=0){
  look.update(now)
  const entry=here()
  const raw=running?clock():0
  const t=Math.min(entry.duration,raw)
  if(entry.id==='pass'&&state.scrub===null)$('actions').querySelector('input').value=Math.min(0,t-2)
  const duration=entry.duration+(entry.breath??0)
  if(running&&!paused&&!end&&raw>=duration){
    end=true
    window.dispatchEvent(new CustomEvent('landing-end',{detail:entry.id}))
    if(!checkpoints[entry.id]&&index<book.length-1){go(nextIndex(),'auto');requestAnimationFrame(tick);return}
    transport()
  }
  document.querySelector('h1').hidden=running&&(entry.chapter<5||entry.chapter===7||['lights','credits','sequence'].includes(entry.id))
  if(entry.id==='effort')syncInputs()
  if(entry.id==='lights')illuminate(entry,t)
  if(entry.id==='benchmark')costs(t,entry)
  if(entry.id==='blind')invite(entry.cues,t)
  caption(entry,t)
  const span=entry.id==='stadium'?nextIndex()-index:1
  $('progress').style.width=running?`${100*(index+span*t/entry.duration)/book.length}%`:'0'
  draw(entry,raw,state,hint)
  requestAnimationFrame(tick)
}
try{
  const response=await fetch('audio/times.json')
  if(!response.ok)throw Error('Missing audio/times.json. Rebuild the site with npm run build.')
  const times=await response.json()
  for(const item of [...book,secondBill]){
    const timing=times[item.id]
    if(!timing||timing.cues.length!==(item.first?timing.lines:item.lines)?.length)throw Error(`Run npm run voice to update ${item.id}.`)
    Object.assign(item,timing)
  }
  tick()
  openGlobe(muted)
  ready=true
  startButton.disabled=mutedButton.disabled=false
  if(dialog.open){
    shortcuts.get('arrowright').disabled=false
    shortcuts.get('v').disabled=false
  }
  soundControls()
  look.ready?.()
}catch(error){
  $('loading').textContent=`Unable to start: ${error.message}`
  throw error
}
