import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import sharp from 'sharp'
import {book} from '../src/book.js'
import {reactions} from '../src/takes.js'

const times=JSON.parse(readFileSync('audio/times.json'))
for(const dir of ['desktop','portrait'])mkdirSync(`output/${dir}`,{recursive:true})
const ending=process.argv.includes('--ending')
const finale=process.argv.includes('--finale')
const receipts=process.argv.includes('--receipts')
const desk=process.argv.includes('--desk')
const sip=process.argv.includes('--sip')
const bridge=sip||process.argv.includes('--bridge')
const trial=process.argv.includes('--trial')
const lights=process.argv.includes('--lights')
const controls=process.argv.includes('--controls')
const soundDemo=process.argv.includes('--mute')
const spacing=process.argv.includes('--spacing')
const opening=process.argv.includes('--opening')
const later=process.argv.includes('--later')
const decision=process.argv.includes('--decision')
const captions=process.argv.includes('--captions')
const season=process.argv.includes('--season')
const highlights=process.argv.includes('--highlights')
const silver=process.argv.includes('--silver')
const directorsCut=process.argv.includes('--cut')
const music=process.argv.includes('--music')
const clip=directorsCut||silver||music||soundDemo||captions||opening||later||decision||spacing||controls||lights||trial||bridge||desk||receipts||finale||ending||season||highlights||process.argv.includes('--clip')
const tour=book.filter(b=>!['pass','goal'].includes(b.id))
const url=process.env.PREVIEW_URL??'http://127.0.0.1:8250/a-very-fusion-christmas/'
const soundCheck=process.argv.includes('--sound-check')
const browser=await chromium.launch(soundCheck?{args:['--autoplay-policy=no-user-gesture-required']}:
  directorsCut?{args:['--enable-gpu']}:{})
const turn=times.holiday.cues.at(-2)[1]
async function sheets(dir,mobile){
  const first=['globe-0.0','parcel-3.5','parcel-6.8','parcel-9.6','parcel-12.6','parcel-15.4','parcel-20.9','models',
    'elf-5.6','choices-8.6','under-2.2','under-6.3','gauges-9.0','gauges-18.9','gauges-29.2','effort-1.9',
    'effort-5.8','diagram','single-3.5','cascade-9.3','critique-7.9','switches-6.7','cocoa-4.6','tunnel-3.8']
  const last=['stadium-1.2','stadium-5.6','stadium-8.5','orbit','vote','names','credits-12.8','sequence-9.1',
    'season-2.5','season-7.1','leaderboards','sources','lights-6.2','holiday-12.3',`holiday-${(turn+2).toFixed(1)}`,`holiday-${(times.holiday.duration-.1).toFixed(1)}`]
  for(const [name,frames] of [['first',first],['second',last]]){
    const width=mobile?211:360,height=mobile?457:203,cols=mobile&&name==='first'?6:4
    const tiles=[]
    for(const [i,key] of frames.entries()){
      const shot=times[key]?`${key}-${(times[key].duration*.71).toFixed(1)}`:key
      const input=await sharp(`output/${dir}/${shot}.jpg`).resize(width,height).jpeg({quality:92}).toBuffer()
      tiles.push({input,left:i%cols*width,top:Math.floor(i/cols)*height})
    }
    await sharp({create:{width:cols*width,height:height*frames.length/cols,channels:3,background:'black'}})
      .composite(tiles).jpeg({quality:87}).toFile(`output/${name}-four${mobile?'-mobile':''}.jpg`)
  }
  const width=mobile?390:960,height=mobile?844:540,cols=mobile?4:2
  const views=['sources','terminal','frontier','atlas']
  await sharp({create:{width:cols*width,height:height*views.length/cols,channels:3,background:'black'}})
    .composite(views.map((key,i)=>({input:`output/${dir}/${key}.jpg`,left:i%cols*width,top:Math.floor(i/cols)*height})))
    .jpeg({quality:92}).toFile(`output/scores-${dir}.jpg`)
}
function monitor(page){
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text(),e.location().url)}})
  page.on('request',r=>{if(!r.url().startsWith(url))errors.push(`Non-local resource: ${r.url()}`)})
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()}: ${r.url()}`)})
  return errors
}
const fps=24
const shots={
  globe:[0,3.72,5.6],parcel:[.1,.6,1.4,2.1,2.6,3.5,5.1,6.8,8.2,8.5,8.8,9.6,10.8,11.1,11.6,12.6,13.8,15.4,18.2,20.9,22.2,24.6],task:[2,8.5,11],dispatch:[2.5,4.1,4.9],
  elf:[5.6,16.7],choices:[5.2,8.6],under:[2.2,4.2,4.6,6.3],gauges:[4.2,6,9,13,15,18.9,21,24.3,27.2,29.2,31],
  effort:[1.9,5.8,12.9],single:[1.1,3.5],cascade:[.6,2.8,3.7,4.1,5.2,5.9,7.3,9.3,11.8],critique:[1,3.9,6.2,7.9,10.5],
  switches:[1,3.4,5,6.7],cocoa:[0,.3,1.4,2.2,3.2,3.5,3.9,4.6,5.2,6.28],tunnel:[.4,1.6,3.8,5.4],stadium:[.32,1.2,2.9,4.6,5.6,6.6,7.2,8.5],
  credits:[1,5.9,7.8,9.7,12.8],sequence:[1,4.8,9.1,14.1,16.5,18.9,21.7]
}
const durationOf=id=>times[id].duration+(times[id].breath??0)
const storyEnd=times.stadium.offset+durationOf('stadium')
const throughStadium=id=>[id,0,storyEnd-(times[id]?.offset??0)]
const whole=id=>[id,0,durationOf(id)]
const league=[whole('season'),['benchmark',0,durationOf('benchmark')+1.5]]
const traceStart=times.sequence.cues[3][0]-.26
const trialHold=6
const tail=(id,start)=>[id,start,durationOf(id)-start]
const one=times.parcel.marks.one-.52
const excerpts=directorsCut?[
  ['parcel',one,22.44-one],tail('effort',times.effort.marks.steps-.06),whole('cascade'),
  ['cocoa',0,times.stadium.offset-times.cocoa.offset+3.35],['blind',9.91,4.21],whole('names'),
  ['credits',0,times.credits.cues[0][1]+.48],whole('credits-b'),['sequence',0,times.sequence.cues[3][1]+.54],
  whole('lights'),whole('holiday')]:
  silver?[whole('globe'),['parcel',one,times.parcel.marks.presents-.14-one],whole('dispatch'),whole('lights')]:
  music?[tail('effort',times.effort.marks.steps-.1),['exploreDesk',0,5],whole('single'),
  throughStadium('cocoa'),['blind',0,times.blind.cues[0][1]+.18],tail('names',times.names.cues[1][0]-.2),['credits',0,times.credits.cues[0][1]+.28]]:
  captions?[whole('task'),['chooseModel',0,2]]:opening?[whole('globe'),whole('parcel')]:decision?[tail('effort',times.effort.marks.steps-.2),['exploreDesk',0,6],whole('single')]:
  later?[tail('task',times.task.marks.advanced-.25),whole('dispatch'),tail('gauges',times.gauges.marks.test-.13),['effort',0,times.effort.marks.route-.16],
    tail('cascade',times.cascade.marks.accept-.31),tail('critique',times.critique.marks.feedback-.09),
    tail('names',times.names.cues[1][0]-.2),['credits',0,times.credits.cues[0][1]+.28],
    ['sequence',times.sequence.cues[1][0]-.18,times.sequence.cues[4][0]-times.sequence.cues[1][0]-.16],whole('season'),['benchmark',0,times.benchmark.cues[0][1]+.35]]:
  spacing?[throughStadium('cocoa'),['blind',0,times.blind.cues[0][1]+.18]]:
  controls||soundDemo?[whole('globe'),['parcel',0,4.02]]:
  lights?[whole('lights'),['holiday',0,times.holiday.cues[0][1]+.32]]:
  trial?[['blind',0,times.blind.duration+trialHold+2]]:bridge?[throughStadium('cocoa')]:desk?[whole('gauges'),whole('effort'),['exploreDesk',0,1.5]]:
  receipts?[['sequence',traceStart,durationOf('sequence')-traceStart],whole('season')]:
  finale?[whole('holiday')]:highlights?[whole('parcel'),['effort',0,3.32],throughStadium('cocoa'),['blind',0,times.blind.duration+1.5],
  ...['names','credits','sequence'].map(whole),...league,whole('lights'),whole('holiday')]:season?[...league,whole('lights')]:ending?
  [whole('stadium'),['blind',0,times.blind.cues[0][1]+.18],...league,whole('lights'),whole('holiday')]:
  [throughStadium('story')]
Object.assign(shots,{season:[.79,1.33,2.55,3.8,4.4,5.61,7.1,8.4],benchmark:[.84,3.1,5.8,7.22,8.25],
  lights:[0,1.5,2.3,3,3.9,4.5,5.4,6.2,7.5,9,10.4,12.6,13.1,14.2,14.9,16.7],holiday:[.1,4,7,10,12.3,...[-2.2,-1.5,-1,-.3,.6,1.3,1.6,2,2.8,3.6,4.4,4.95,5.4,6.9,7.6].map(delta=>turn+delta),times.holiday.duration-.1]})
async function controlledClock(page,permission='granted'){
  await page.addInitScript(permission=>{
    if(window.top!==window)return
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(when,offset,duration){
      if(this.buffer?.duration>120)window.mixLimit=offset+duration
      if(this.buffer?.duration>10)window.lastVoice=this.buffer.duration
      return start.apply(this,arguments)
    }
    let time=0,wall=0,stopped=false,frames=[]
    window.prompts=0
    if(permission==='free')window.DeviceOrientationEvent=class extends Event{}
    else if(navigator.maxTouchPoints){
      window.DeviceOrientationEvent=class extends Event{
        static async requestPermission(){
          prompts++
          if(permission==='error')throw Error('Permission unavailable')
          return permission
        }
      }
      if(permission==='granted')addEventListener('story-start',()=>{
        dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:50,gamma:0}))
      })
    }
    window.AudioContext=class extends AudioContext{
      constructor(){super();window.context=this}
      get currentTime(){return time}
      suspend(){stopped=true;return super.suspend()}
      resume(){
        // Skip the prelude only in frame-stepped reviews. Sound checks use real time.
        if(!time)time=3
        stopped=false
        return super.resume()
      }
    }
    window.requestAnimationFrame=fn=>frames.push(fn)
    window.advance=(dt,wallStep=dt)=>{
      if(!stopped)time+=dt
      wall+=wallStep
      const tasks=frames
      frames=[]
      tasks.forEach(fn=>fn(wall*1000))
    }
  },permission)
}
async function setup(mobile,viewport=mobile?{width:390,height:844}:{width:960,height:540}){
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  const errors=monitor(page)
  await controlledClock(page)
  await page.goto(url)
  await page.waitForSelector('#play:enabled',{state:'attached',timeout:90000})
  assert.equal(await page.getAttribute('#mute','aria-pressed'),'false')
  const buttons=page.locator('#start button')
  assert.deepEqual(await buttons.allInnerTexts(),['Play muted','Play with sound'])
  assert(await buttons.evaluateAll(([left,right])=>{
    const a=left.getBoundingClientRect(),b=right.getBoundingClientRect()
    return a.top===b.top&&a.right<b.left&&Math.abs(a.left+b.right-innerWidth)<1&&
      [left,right].every(el=>!el.disabled&&el.offsetHeight>=44&&el.scrollWidth<=el.clientWidth)
  }))
  assert(await page.isVisible('header h1'))
  assert(await page.locator('#start p').evaluate(p=>p.getBoundingClientRect().bottom<document.getElementById('play').getBoundingClientRect().top))
  const launch=await page.screenshot({quality:94,type:'jpeg'})
  const press=async selector=>{
    if(selector.startsWith('#chapters'))await page.locator(selector).evaluate(b=>b.scrollIntoView({block:'nearest'}))
    const b=await page.locator(selector).boundingBox()
    assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,selector)
    await (mobile?page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2):page.mouse.click(b.x+b.width/2,b.y+b.height/2))
  }
  const step=dt=>page.evaluate(dt=>advance(dt),dt)
  let quietLaunch
  if(soundDemo){
    await press('#mute')
    await page.mouse.move(628,464)
    quietLaunch=await page.screenshot({quality:94,type:'jpeg'})
  }
  if(soundDemo)await press('#play-muted')
  else if(mobile||controls)await press('#play')
  else await page.keyboard.press('Space')
  await page.waitForFunction(()=>!document.querySelector('footer').hidden||document.querySelector('#loading').textContent.includes('failed'),null,{polling:100})
  assert.equal(await page.isVisible('footer'),true,await page.textContent('#loading'))
  await step(0)
  assert(!await page.isVisible('header h1'))
  assert(!await page.isVisible('#start'))
  assert.deepEqual(await page.locator('#transport button').evaluateAll(nodes=>nodes.map(b=>b.id)),['prev','replay','pause','next'])
  return {page,press,step,errors,launch,quietLaunch}
}
async function preplayMenuReview(){
  const page=await browser.newPage()
  const errors=monitor(page)
  const timings=Promise.withResolvers()
  await page.route('**/audio/times.json',route=>timings.resolve(route))
  await page.goto(url,{waitUntil:'commit'})
  const request=await timings.promise
  await page.keyboard.press('?')
  const play=page.getByRole('button',{name:'Play story',exact:true})
  assert(await play.isDisabled())
  assert.equal(await play.getAttribute('aria-keyshortcuts'),'ArrowRight')
  assert.equal(await play.locator('kbd').textContent(),'→')
  await request.continue()
  await page.waitForSelector('#play:enabled',{state:'attached'})
  assert(await play.isEnabled())
  assert(await page.getByRole('button',{name:'Presenter notes'}).isEnabled())
  for(const key of ['Space','Enter']){
    assert.equal(await page.evaluate(()=>document.activeElement.id),'close')
    await page.keyboard.press(key)
    assert(!await page.isVisible('#controls'))
    assert(await page.isVisible('#play'))
    await page.keyboard.press('?')
  }
  await page.keyboard.press('m')
  await page.keyboard.press('?')
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('body[data-shot=globe]',{state:'attached'})
  assert.equal(await page.getAttribute('#mute','aria-pressed'),'true')
  assert(!await page.isVisible('#controls'))
  assert.deepEqual(errors,[])
  await page.close()
}
async function menuReview(mobile,viewport){
  const {page,press,step,errors}=await setup(mobile,viewport)
  const key=k=>page.keyboard.press(k)
  const open=()=>press('#help')
  const choose=async label=>{
    await press(`#controls button:text-is("${label}")`)
    assert(!await page.isVisible('#controls'))
  }
  const shot=()=>page.getAttribute('body','data-shot')
  const paused=async()=>assert.equal(await page.getAttribute('#pause','aria-label'),'Play')
  const playing=async()=>assert.equal(await page.getAttribute('#pause','aria-label'),'Pause')
  await key('PageDown')
  await step(5)
  await open()
  await paused()
  await step(100)
  assert.equal(await shot(),'parcel')
  assert(await page.locator('#controls').evaluate(el=>el.scrollWidth<=el.clientWidth&&
    [...el.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth)&&
    [...el.querySelectorAll('#commands button')].every(b=>b.querySelectorAll('kbd').length===1)))
  await page.screenshot({path:`output/menu-${viewport.width}.jpg`,quality:90})
  const box=await page.locator('#controls').boundingBox()
  const x=box.x/2,y=box.y+90
  await (mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y))
  assert(!await page.isVisible('#controls'))
  await playing()
  await open()
  await choose('Pause')
  await paused()
  await page.locator('#pause').focus()
  await key('?')
  await key('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'pause')
  await paused()
  await open()
  await choose('Mute + CC')
  assert.equal(await page.getAttribute('#mute','aria-pressed'),'true')
  await paused()
  await open()
  await choose('Black')
  await key('ArrowRight')
  await step(100)
  assert.equal(await shot(),'parcel')
  await press('#black button')
  assert(!await page.isVisible('#black'))
  await paused()
  await open()
  await choose('Resume')
  await playing()
  await key('b')
  assert(await page.isVisible('#black'))
  assert.deepEqual(await page.locator('#black button').boundingBox(),{x:0,y:0,...viewport})
  await key('b')
  await playing()
  await key('b')
  await key('Escape')
  await playing()
  assert.equal(await shot(),'parcel')
  if(mobile)await page.evaluate(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}))
  await open()
  await choose('Full screen')
  if(mobile)assert.match(await page.textContent('#camera-status'),/unavailable/)
  else{
    await page.waitForFunction(()=>!!document.fullscreenElement,null,{polling:50})
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement,null,{polling:50})
  }
  await playing()
  if(!mobile){
    await open()
    const popup=page.waitForEvent('popup')
    await choose('Presenter notes')
    const notes=await popup
    await open()
    assert(await notes.locator('body').evaluate(b=>b.inert))
    await key('Escape')
    assert(!await notes.locator('body').evaluate(b=>b.inert))
    await notes.close()
  }
  await key('Backspace')
  assert.equal(await shot(),'globe')
  await open()
  await choose('Next')
  assert.equal(await shot(),'parcel')
  await key('ArrowDown')
  await open()
  assert(await page.isDisabled('#commands button:has-text("Last")'))
  await choose('Advanced model')
  assert.equal(await shot(),'dispatch')
  await open()
  await press('#chapters button:nth-child(6)')
  await open()
  assert(await page.isDisabled('#commands button:has-text("Next")'))
  assert(await page.isDisabled('#commands button:has-text("Last")'))
  await key('End')
  assert.equal(await shot(),'blind')
  await choose('Vote B')
  assert.equal(await shot(),'names')
  assert.deepEqual(errors,[])
  await page.close()
}
async function transportReview(mobile,viewport){
  const {page,press,step,errors,launch}=await setup(mobile,viewport)
  const dir=viewport?'narrow':mobile?'portrait':'desktop'
  mkdirSync(`output/${dir}`,{recursive:true})
  writeFileSync(`output/${dir}/launch.jpg`,launch)
  const capture=name=>page.screenshot({path:`output/${dir}/advance-${name}.jpg`,quality:94})
  const waiting=()=>page.locator('#next').evaluate(e=>e.classList.contains('waiting'))
  if(mobile){
    await page.touchscreen.tap(165,244)
    assert.equal(await page.getAttribute('#tilt','aria-pressed'),'true')
    await page.evaluate(()=>{
      for(const gamma of [0,14])dispatchEvent(Object.assign(new DeviceOrientationEvent('deviceorientation'),{beta:50,gamma}))
    })
    await step(.2)
    await press('#tilt')
    await page.locator('#camera-status').filter({hasText:/./}).waitFor({state:'hidden'})
  }else{
    await page.mouse.move(867,249)
    await page.mouse.down()
    await page.mouse.move(865,250)
    await page.mouse.up()
  }
  await step(1.58)
  await capture('on')
  await press('#mute')
  if(mobile){
    const touch=await page.context().newCDPSession(page)
    for(const [type,x] of [['touchStart',153],['touchMove',198],['touchEnd',null]])
      await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:265}]:[]})
  }else{
    await page.mouse.move(520,215)
    await page.mouse.wheel(0,-116)
  }
  await page.waitForSelector('#reset-view',{state:'attached'})
  await step(.42)
  assert.equal(await waiting(),false)
  await capture('orbit')
  await press('#pause')
  await step(7)
  assert.equal(await waiting(),false)
  assert.equal(await page.getAttribute('#pause','aria-label'),'Play')
  await capture('paused')
  assert.equal(await page.getAttribute('body','data-shot'),'globe')
  await press('#pause')
  await step(.32)
  assert.match(await page.textContent('#caption'),/Christmas Eve/)
  await step(3.5)
  assert.equal(await waiting(),false)
  assert.equal(await page.getAttribute('body','data-shot'),'parcel')
  await step(1)
  await capture('resumed')
  await press('#next')
  await step(times.task.duration+.1)
  assert.equal(await waiting(),true)
  assert.equal(await page.locator('#next').evaluate(e=>getComputedStyle(e).animationName),'attention')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('next')).animationName==='none',null,{polling:100})
  await press('#actions button:first-child')
  assert.equal(await page.getAttribute('body','data-shot'),'dispatch')
  await step(times.dispatch.duration+.3)
  assert.equal(await page.getAttribute('body','data-shot'),'elf')
  assert.equal(await waiting(),false)
  await press('#help')
  await press('#chapters button:nth-child(8)')
  await step(5)
  await capture('reduced-lights')
  assert.deepEqual(errors,[])
  await page.close()
}
async function windowTurns(page){
  const size=async angle=>{
    const [width,height]=angle%180?[844,390]:[390,844]
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>innerWidth===w&&document.getElementById('stage').clientWidth===w,width,{polling:15})
  }
  for(const [start,direction,order] of [[0,1,'resize'],[90,-1,'resize'],[180,-1,'angle'],[270,1,'angle'],[0,1,'locked'],[90,-1,'locked']]){
    await size(start)
    const frame=async(degrees,reported,seconds=1/30)=>{
      return page.evaluate(({degrees,reported,seconds})=>{
        orient(reported,degrees+reported,8,6)
        advance(0,seconds)
        return window.actual
      },{degrees,reported,seconds})
    }
    // Begin in a crooked grip. Keep a non-zero lean throughout the turn
    // so accidentally recalibrating at a screen change is observable.
    await page.evaluate(({start,order})=>{
      window.legacy=order==='angle'
      orient(start,12)
      document.querySelector('#tilt').click()
      orient(start,12)
      document.getElementById('camera-status').textContent=''
      advance(0,1)
    },{start,order})
    const baseline=await frame(-start,start,1)
    let screen=start,last=0,peak=0
    for(let step=0;step<=120;step++){
      const degrees=direction*step*3-start
      const swap=order!=='locked'&&step%30===20
      const next=swap?screen-direction*90:screen
      const reported=order==='angle'?next:screen
      if(swap&&order==='resize'){
        screen=next
        await size(screen)
      }
      const actual=await frame(degrees,reported)
      // Convert the projected station and tabletop from CSS pixels back
      // to the room, with the physical handset pose and current viewport.
      const physical=(degrees+screen)*Math.PI/180
      const c=Math.cos(physical),s=Math.sin(physical)
      const residual=Math.atan2(Math.sin(physical+actual.roll*Math.PI/180),Math.cos(physical+actual.roll*Math.PI/180))*180/Math.PI
      const motion=Math.abs(residual-last)
      peak=Math.max(peak,motion)
      const context=`${start} ${order} ${degrees}°: room roll ${residual.toFixed(2)}°, focal ${actual.focal.toFixed(1)} vs ${baseline.focal.toFixed(1)}`
      assert.ok(motion<2&&Math.abs(residual)<2,context)
      assert.ok(Math.abs(actual.focal-baseline.focal)<.01,context)
      assert.ok(Math.hypot(...actual.eye.map((v,i)=>v-baseline.eye[i]))<.001,context)
      for(const [i,[x,y]] of actual.points.entries()){
        const [a,b]=baseline.points[i],r=residual*Math.PI/180
        assert.ok(Math.hypot(c*x-s*y-a*Math.cos(r)+b*Math.sin(r),s*x+c*y-a*Math.sin(r)-b*Math.cos(r))<.05,context)
      }
      last=residual
      if([0,19,20,21].includes(step%30))await page.screenshot({path:`output/turn-${order}-${start}-${step}.jpg`,quality:91})
      if(swap&&order==='angle'){
        screen=next
        await size(screen)
      }
    }
    console.log(`Turn: ${start}°, ${direction>0?'CW':'CCW'}, ${order}; largest room step ${peak.toFixed(2)}°`)
    await page.evaluate(()=>document.querySelector('#tilt').click())
  }
}
async function sliderReview(page,mobile){
  const panel=page.locator('#window-controls')
  const play=await page.locator('#play').boundingBox()
  const shot=name=>page.screenshot({path:`output/sliders-${name}.jpg`,quality:94})
  const wait=async opacity=>page.waitForFunction(value=>{
    const panel=document.querySelector('#window-controls')
    return Number(getComputedStyle(panel).opacity)*Number(getComputedStyle(panel.firstElementChild).opacity)===value
  },opacity,{polling:30,timeout:5000})
  const {x,y,width,height}=await page.locator('#side').boundingBox()
  const at={x:x+width*.5,y:y+height*.5}
  if(!mobile){
    await wait(.36)
    await shot('idle')
    await page.mouse.move(at.x,at.y)
    await wait(1)
    await shot('active')
    await page.mouse.down()
    await page.mouse.move(at.x+width,at.y-100)
    await page.waitForTimeout(350)
    await wait(1)
    await page.mouse.up()
    await page.click('#recenter')
    await wait(.36)
    await page.keyboard.press('Tab')
    await page.locator('#side').focus()
    await wait(1)
    const original=page.viewportSize()
    for(const viewport of [original,{width:960,height:540},{width:800,height:800},{width:620,height:360},{width:320,height:450}]){
      await page.setViewportSize(viewport)
      const box=await panel.boundingBox()
      const choices=await page.locator('#play-choices').boundingBox()
      assert.ok(box.x>=0&&box.x<20&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height)
      assert.ok(box.y>viewport.height/2-box.height&&box.y>56,'sliders too close to Recenter')
      assert.ok(box.x+box.width<choices.x||box.y+box.height<choices.y,'sliders overlap Play')
    }
    await page.setViewportSize(original)
    return
  }
  await wait(1)
  await shot('phone-on')
  await wait(0)
  const delay=await page.evaluate(()=>window.fadeAt-window.readyAt)
  assert.ok(delay>=2950&&delay<3800,`slider fade started at ${delay} ms`)
  await shot('phone-off')
  assert.deepEqual(await page.locator('#play').boundingBox(),play)
  assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y).id,at),'stage')
  const session=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const a={x:140,y:400},b={x:225,y:400}
  await touch('touchStart',a)
  await touch('touchMove',b)
  await touch('touchEnd')
  await touch('touchStart',a,b)
  await touch('touchMove',a,{x:265,y:400})
  await touch('touchEnd')
  await page.waitForTimeout(350)
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).opacity),'0')
  await page.tap('#recenter')
  await page.touchscreen.tap(at.x,at.y)
  await wait(1)
  await touch('touchStart',at)
  await touch('touchMove',{x:at.x+width*.32,y:at.y})
  await page.waitForTimeout(3300)
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).opacity),'1')
  assert.ok(Number(await page.inputValue('#side'))>0)
  await touch('touchEnd')
  await wait(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.touchscreen.tap(a.x,a.y)
  await wait(1)
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
  await page.keyboard.press('Tab')
  await page.locator('#side').focus()
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(3300)
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).opacity),'1')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.tap('#recenter')
}
async function windowReview(){
  const trial=new URL('?window=1',url).href
  const portrait={width:390,height:844}
  for(const mode of ['granted','denied','desktop']){
    const mobile=mode!=='desktop'
    const page=await browser.newPage({viewport:mobile?portrait:{width:1280,height:800},hasTouch:mobile,isMobile:mobile})
    const errors=monitor(page)
    await controlledClock(page,mode)
    if(mode==='denied')await page.addInitScript(()=>{
      new MutationObserver(changes=>{
        for(const {target,attributeName} of changes){
          if(target.id==='play'&&attributeName==='disabled')window.readyAt=performance.now()
          if(target.id==='window-controls'&&target.classList.contains('away'))window.fadeAt=performance.now()
        }
      }).observe(document,{attributes:true,subtree:true,attributeFilter:['disabled','class']})
    })
    await page.goto(trial)
    await page.waitForSelector('#play:enabled',{state:'attached',timeout:90000})
    const frame=async(name,pose)=>{
      const actual=await page.evaluate(pose=>{
        if(pose)orient(...pose)
        advance(0,1)
        return window.actual
      },pose)
      if(name)await page.screenshot({path:`output/window-${name}.jpg`,quality:94})
      return actual
    }
    await page.evaluate(async()=>{
      const {PerspectiveCamera,Euler,Quaternion,Vector3}=await import('three')
      const update=PerspectiveCamera.prototype.updateMatrixWorld
      PerspectiveCamera.prototype.updateMatrixWorld=function(){
        update.apply(this,arguments)
        const up=new Vector3(0,1,0).applyQuaternion(this.quaternion.clone().invert())
        const points=[[0,2.65,0],[.9,.48,1.89],[.13,1.26,1.04]].map(p=>{
          const v=new Vector3(...p).project(this)
          return [v.x*innerWidth/2,-v.y*innerHeight/2]
        })
        window.actual={roll:Math.atan2(up.x,up.y)*180/Math.PI,eye:this.position.toArray(),focal:this.projectionMatrix.elements[5]*innerHeight/2,points}
      }
      // Rotate an upright screen in the room, then express that pose in
      // the device's native axes, independent of the player's conversion.
      window.orient=(screenAngle,twist,horizontal=0,vertical=0)=>{
        const angle=(screenAngle%360+360)%360
        Object.defineProperty(screen.orientation,'angle',{configurable:true,value:window.legacy?undefined:angle})
        Object.defineProperty(window,'orientation',{configurable:true,value:angle===270?-90:angle})
        const rad=Math.PI/180
        const q=new Quaternion().setFromEuler(new Euler((90+vertical)*rad,0,horizontal*rad,'ZXY'))
        q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),(screenAngle-twist)*rad))
        const {x,y,z}=new Euler().setFromQuaternion(q,'ZXY')
        const flip=Math.abs(y)>Math.PI/2
        const alpha=(z/rad+(flip?540:360))%360
        const beta=flip?(x<0?-180:180)-x/rad:x/rad
        const gamma=y/rad-(flip?Math.sign(y)*180:0)
        dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha,beta,gamma}))
      }
    })
    const neutral=await frame(mobile?'phone':'desktop')
    assert.equal(await page.evaluate(()=>prompts),0)
    if(mode!=='granted')await sliderReview(page,mobile)
    if(mobile){
      await page.tap('#tilt')
      assert.equal(await page.evaluate(()=>prompts),1)
      await page.evaluate(()=>document.querySelector('#camera-status').textContent='')
    }
    if(mode==='granted'){
      for(const angle of [0,90,270]){
        if(angle===90){
          await page.setViewportSize({width:844,height:390})
          await page.waitForFunction(()=>document.querySelector('#stage').clientWidth===844,null,{polling:25})
        }
        const first=await frame(`${angle}-clockwise`,[angle,20])
        assert.ok(Math.abs(first.roll+20)<.01)
        await page.tap('#recenter')
        assert.ok(Math.abs((await frame(null,[angle,20])).roll+20)<.01)
        const level=await frame(`${angle}-level`,[angle,0])
        const reverse=await frame(`${angle}-reverse`,[angle,-20])
        assert.ok(Math.abs(reverse.roll-20)<.01)
        assert.ok(Math.hypot(...reverse.eye.map((v,i)=>v-first.eye[i]))<.001,'twist introduced orbit')
        const right=await frame(null,[angle,0,10])
        const up=await frame(null,[angle,0,0,10])
        const diagonal=await frame(`${angle}-lean`,[angle,0,10,10])
        assert.ok(right.eye[0]-level.eye[0]>.6&&Math.abs(right.eye[1]-level.eye[1])<.01)
        assert.ok(up.eye[1]-level.eye[1]>.6&&Math.abs(up.eye[0]-level.eye[0])<.05)
        assert.ok(diagonal.eye[0]-level.eye[0]>.6&&diagonal.eye[1]-level.eye[1]>.6)
        await frame(null,[angle,20])
        assert.ok(Math.abs((await frame(null,[angle,-75,0,-88])).roll+20)<.01,'nearly flat roll')
      }
      await page.tap('#tilt')
      assert.ok(Math.abs((await frame(null,[270,20])).roll)<.01)
      await windowTurns(page)
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.tap('#tilt')
      assert.equal(await page.getAttribute('#tilt','aria-pressed'),'false')
    }else{
      assert.equal(await page.getAttribute('#tilt','aria-pressed'),'false')
      await page.locator('#twist').fill('20')
      const manual=await frame('manual-'+mode)
      assert.ok(Math.abs(manual.roll+20)<.01)
      await page.locator('#side').fill('10')
      await page.locator('#rise').fill('10')
      const {eye}=await frame()
      assert.ok(eye[0]-neutral.eye[0]>.6&&eye[1]-neutral.eye[1]>.6)
      await page.mouse.move(190,330)
      await page.mouse.down()
      await page.mouse.move(260,360)
      await page.mouse.up()
      assert.notDeepEqual((await frame()).eye,eye)
      await page.click('#recenter')
      assert.deepEqual(await frame(),neutral)
    }
    assert.equal(await page.getAttribute('body','data-shot'),null)
    await page.click('#play-muted')
    await page.waitForSelector('body[data-shot=globe]',{state:'attached'})
    assert.equal(await page.isVisible('#window-controls'),false)
    assert.equal(await page.evaluate(()=>prompts),Number(mobile))
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Window:',mode,'passed')
  }
}
async function tiltReview(){
  const viewport={width:390,height:844}
  for(const mode of ['off','reduce','denied','error','free']){
    const page=await browser.newPage({viewport,hasTouch:true,isMobile:true})
    const errors=monitor(page)
    await controlledClock(page,mode)
    if(mode==='reduce')await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(url)
    await page.waitForSelector('#play:enabled',{state:'attached',timeout:90000})
    const on=()=>page.getAttribute('#tilt','aria-pressed')
    const prompts=()=>page.evaluate(()=>window.prompts)
    assert.equal(await prompts(),0)
    assert.equal(await on(),String(mode!=='reduce'))
    if(mode==='off'){
      assert.match(await page.textContent('#tilt-hint'),/motion access/)
      await page.tap('#tilt')
      assert.equal(await on(),'false')
    }
    if(mode==='free')await page.evaluate(()=>{
      dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:65,gamma:0}))
    })
    await page.tap('#play')
    await page.waitForSelector('body[data-shot=globe]',{state:'attached'})
    const expected=Number(mode==='denied'||mode==='error')
    assert.equal(await prompts(),expected)
    assert.equal(await on(),String(mode==='free'))
    if(expected)assert.match(await page.textContent('#camera-status'),/not allowed|unavailable/)
    await page.keyboard.press('r')
    await page.keyboard.press('Home')
    assert.equal(await prompts(),expected)
    if(mode==='free')await tiltFrames(page)
    assert.deepEqual(errors,[])
    console.log('Tilt',mode,'prompts:',await prompts())
    await page.close()
  }
}
async function tiltFrames(page){
  // Observe the orbit used by the real WebGL camera, not the sensor targets.
  await page.evaluate(async()=>{
    const {PerspectiveCamera,Spherical}=await import('three')
    const lookAt=PerspectiveCamera.prototype.lookAt
    PerspectiveCamera.prototype.lookAt=function(target){
      const {theta,phi}=new Spherical().setFromVector3(this.position.clone().sub(target))
      window.orbit=[theta,phi]
      return lookAt.apply(this,arguments)
    }
    advance(0)
  })
  await page.tap('#next')
  await page.evaluate(()=>advance(2.6))
  for(const angle of [0,90,270]){
    if(angle===90){
      await page.setViewportSize({width:844,height:390})
      await page.waitForFunction(()=>document.querySelector('#stage').clientWidth===844,null,{polling:25})
    }
    const frame=async(name,alpha,beta,gamma)=>{
      const orbit=await page.evaluate(({angle,alpha,beta,gamma})=>{
        Object.defineProperty(screen.orientation,'angle',{configurable:true,value:angle})
        dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha,beta,gamma}))
        advance(0,2)
        return window.orbit
      },{angle,alpha,beta,gamma})
      await page.screenshot({path:`output/tilt-${angle}-${name}.jpg`,quality:94})
      return orbit
    }
    // Nearly upright. In landscape the heading controls horizontal motion,
    // and the vertical tilt crosses the +/-90 degree gamma boundary.
    const sign=angle===90?-1:1
    const pose=(name,x,y)=>angle===0?frame(name,0,88+y,x):
      y>1?frame(name,180+x,-180,sign*(y-91)):frame(name,(360+x)%360,0,sign*(89+y))
    const [theta,phi]=await pose('centre',0,0)
    for(const [name,x,y] of [['right',12,0],['up',0,12],['diagonal',12,12],['reverse',-12,-12]]){
      const [a,b]=await pose(name,x,y)
      for(const [offset,input] of [[a-theta,x],[phi-b,y]]){
        const delta=offset*Math.sign(input)
        assert(input?delta>.10&&delta<.17:Math.abs(offset)<.005,`${angle} ${name}: ${offset} for ${input}`)
      }
    }
  }
}
async function cameraReview(page,press,advance,mobile){
  const dir=mobile?'portrait':'desktop'
  const centre=async()=>(await page.locator('#labels .gold span').boundingBox()).x
  const position=()=>page.locator('#labels div').first().evaluate(e=>e.style.transform)
  await advance(12.9)
  const left=await centre()
  await page.screenshot({path:`output/${dir}/desk-left.jpg`})
  await page.keyboard.press('p')
  await advance(4)
  assert.equal(await centre(),left,'explicit pause freezes the desk pan')
  await page.keyboard.press('p')
  await advance(16)
  const travel=Math.abs(await centre()-left)/page.viewportSize().width
  assert.equal(travel,0,'the desk camera settles before the stop')
  await page.screenshot({path:`output/${dir}/desk-right.jpg`})
  // Isolate pointer and tilt damping at a fixed point in the moving shot.
  const step=dt=>page.evaluate(dt=>advance(0,dt),dt)
  const home=await position()
  if(!mobile){
    await page.mouse.move(876,270)
    await step(.16)
    assert.notEqual(await position(),home)
    await page.screenshot({path:`output/${dir}/desk-hover.jpg`})
    await step(3)
    assert.equal(await position(),home)
    await page.emulateMedia({reducedMotion:'reduce'})
    await advance(.1)
    const fixed=await position()
    await page.mouse.move(48,270)
    await advance(.28)
    assert.equal(await position(),fixed)
    await advance(8)
    assert.equal(await position(),fixed,'reduced motion suppresses the desk pan')
    await page.emulateMedia({reducedMotion:'no-preference'})
    return
  }
  const tilt=async(beta,gamma,angle=0)=>{
    await page.evaluate(({beta,gamma,angle})=>{
      Object.defineProperty(screen.orientation,'angle',{configurable:true,value:angle})
      dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}))
    },{beta,gamma,angle})
    await step(.32)
  }
  const on=()=>page.getAttribute('#tilt','aria-pressed')
  const before=await page.evaluate(()=>prompts)
  await press('#tilt')
  assert.equal(await on(),'true')
  await tilt(63,-12)
  await tilt(63.6,-11.7)
  assert.equal(await position(),home)
  await tilt(63,8)
  assert.notEqual(await position(),home)
  await tilt(63,8,90)
  await step(3)
  assert.equal(await position(),home)
  await tilt(43,8,90)
  assert.notEqual(await position(),home)
  await press('#help')
  await tilt(50,24,90)
  await step(3)
  assert.equal(await position(),home)
  await press('#close')
  await tilt(40,20)
  assert.equal(await position(),home)
  const touch=await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:176,y:378}]})
  await tilt(62,6)
  assert.equal(await position(),home)
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await tilt(82,33)
  assert.equal(await position(),home)
  await tilt(70,12)
  assert.notEqual(await position(),home)
  await page.screenshot({path:'output/portrait/tilt.jpg'})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForSelector('#tilt[aria-pressed=false]',{state:'attached'})
  await press('#tilt')
  assert.equal(await page.evaluate(()=>prompts),before)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await press('#tilt')
  await tilt(null,null)
  await page.waitForSelector('#tilt[aria-pressed=false]',{state:'attached',timeout:6000})
  assert.match(await page.textContent('#camera-status'),/No tilt signal/)
  await page.evaluate(()=>window.DeviceOrientationEvent=undefined)
  await press('#tilt')
  assert.match(await page.textContent('#camera-status'),/unavailable/)
}
async function openingReview(page,press,step,mobile){
  const dir=mobile?'portrait':'desktop'
  const capture=name=>page.screenshot({path:`output/${dir}/opening-${name}.jpg`,quality:93})
  const check=async moved=>assert.equal(await page.textContent('#actions'),moved?'Reset view':'')
  await step(2.6)
  await check(false)
  await capture('default')
  if(mobile){
    await page.touchscreen.tap(180,409)
    assert.equal(await page.evaluate(()=>prompts),1)
    assert.equal(await page.getAttribute('#tilt','aria-pressed'),'true')
    await page.evaluate(()=>{
      for(const gamma of [0,14])dispatchEvent(Object.assign(new DeviceOrientationEvent('deviceorientation'),{beta:50,gamma}))
    })
    await step(.25)
    await check(false)
    await press('#tilt')
    await page.locator('#camera-status').filter({hasText:/./}).waitFor({state:'hidden'})
  }else{
    await page.mouse.move(824,260)
    await step(.25)
    await page.mouse.click(480,260)
  }
  await check(false)
  await press('#replay')
  await step(2.6)
  const touch=mobile&&await page.context().newCDPSession(page)
  const drag=async(from,to)=>{
    if(mobile){
      for(const [type,x] of [['touchStart',from],['touchMove',to],['touchEnd',null]]){
        await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:409}]:[]})
      }
    }else{
      await page.mouse.move(from,260)
      await page.mouse.down()
      await page.mouse.move(to,260,{steps:5})
      await page.mouse.up()
    }
    await step(0)
  }
  const x=mobile?159:449
  await drag(x,x+63)
  await check(true)
  await capture('orbit')
  await drag(x+63,x)
  await check(false)
  if(mobile){
    for(const [type,x] of [['touchStart',225],['touchMove',246],['touchEnd',null]]){
      await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:144,y:409},{x,y:409}]:[]})
    }
  }else await page.mouse.wheel(0,-180)
  await page.waitForSelector('#reset-view',{state:'attached'})
  await step(0)
  await capture('zoom')
  await press('#reset-view')
  await step(0)
  await check(false)
  await capture('reset')
  await drag(x,x+63)
  await check(true)
  await press('#next')
  assert.equal(await page.locator('#reset-view').count(),0)
  assert.deepEqual(await page.locator('#actions button').allTextContents(),['Fast model','Advanced model'])
  await press('#prev')
  await check(false)
}
async function workshopStop(page,press,step,dir,id){
  const limit=await page.evaluate(()=>window.mixLimit)
  assert(Math.abs(limit-(times[id].offset+durationOf(id)))<1/48000,`mix overran ${id}`)
  const models=id==='task'
  const cue=models?'Choose a model, or select Next to take the fast train.':
    'Try another task or effort to see the route and models change. Select Next to continue.'
  assert.equal(await page.textContent('#checkpoint'),cue)
  await page.keyboard.press('End')
  await press('#pause')
  await step(15)
  await press('#pause')
  await step(32)
  assert.equal(await page.getAttribute('body','data-shot'),id)
  assert.equal(await page.textContent('#caption'),'')
  assert.equal(await page.locator('#next.waiting').count(),1)
  await page.screenshot({path:`output/${dir}/${models?'models':'diagram'}.jpg`,quality:94})
  const visible=await page.locator('#labels span').evaluateAll(nodes=>nodes.every(n=>{
    const r=n.getBoundingClientRect(),prompt=document.getElementById('checkpoint').getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.bottom<document.getElementById('actions').getBoundingClientRect().top&&
      (r.bottom<prompt.top||r.top>prompt.bottom)
  }))
  assert(visible,`${dir} ${id}: prompt or controls cover labels`)
  if(models)return
  assert.deepEqual(await page.locator('#actions [aria-pressed=true]').allTextContents(),['Simulator','High'])
  for(const [button,task,level] of [[1,'Rename','High'],[5,'Rename','Max'],[2,'Simulator','Max'],[3,'Simulator','Standard'],[4,'Simulator','High']]){
    await press(`#actions button:nth-child(${button})`)
    await step(1)
    const labels=await page.locator('#labels span').allTextContents()
    assert.equal(labels[0],task==='Simulator'?'Football simulator':'Rename + docs')
    assert.equal(labels[1],`Effort: ${level}`)
    assert.deepEqual(await page.locator('#actions [aria-pressed=true]').allTextContents(),[task,level])
    if(button===1)assert.match(labels[3],/Single/)
    if(button===4)assert.equal(labels[3],'In this run\nCascade')
    assert.equal(await page.textContent('#checkpoint'),cue)
    if(button===1)await page.screenshot({path:`output/${dir}/diagram-rename.jpg`,quality:94})
  }
}
async function stopped(page,press,step,dir,id){
  const ballot=id==='blind'
  const shot=()=>page.getAttribute('body','data-shot')
  const cue=ballot?'Choose A or B to continue.':'Compare scores, costs and times, or select Next to continue.'
  await step(40)
  assert.equal(await shot(),id)
  assert.equal(await page.textContent('#checkpoint'),cue)
  assert.equal(await page.isVisible('#next'),!ballot)
  assert.equal(await page.locator('#next.waiting').count(),Number(!ballot))
  assert.deepEqual(await page.locator('#actions button').allTextContents(),ballot?['Vote A','Vote B']:['Explore leaderboards'])
  const row=await page.locator('#actions button').evaluateAll(list=>list.map(b=>b.getBoundingClientRect().toJSON()))
  assert(row.every(rect=>rect.width===row[0].width&&rect.top===row[0].top&&rect.height>=44))
  const board=await page.locator(ballot?'#demos':'#benchmark').boundingBox()
  const prompt=await page.locator('#checkpoint').boundingBox()
  await page.screenshot({path:`output/${dir}/${ballot?'vote':'leaderboards'}.jpg`,quality:94})
  assert(board.y+board.height<=prompt.y||board.x+board.width<prompt.x,`${dir} ${id}: prompt covers content`)
  await page.keyboard.press('End')
  await press('#help')
  assert(await page.locator('#chapters button:nth-child(8)').isDisabled())
  if(ballot)assert(await page.locator('#chapters button:nth-child(7)').isDisabled())
  await press('#close')
  await page.waitForFunction(()=>context.state==='running',null,{polling:50})
  if(ballot){
    await page.evaluate(()=>document.activeElement.blur())
    for(const key of ['Space','Enter','ArrowRight','ArrowDown','PageDown'])await page.keyboard.press(key)
    await press('article:first-child .expand')
    await page.locator('.open').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    await press('.open .other')
    await press('.open .back')
    assert.equal(await page.locator('.open').count(),0)
    assert.doesNotMatch(await page.textContent('#demos'),/Sonnet|Fusion|credit|picked/i)
  }else{
    await press('#actions button')
    assert(await page.isVisible('#results'))
    await step(12)
    assert.equal(await page.evaluate(()=>context.state),'running')
    await press('#dismiss')
  }
  await press('#pause')
  await step(8)
  await press('#pause')
  await step(8)
  assert.equal(await shot(),id)
  assert.equal(await page.textContent('#checkpoint'),cue)
}
async function stops(mobile,viewport){
  const {page,press,step,errors}=await setup(mobile,viewport)
  const dir=viewport?'narrow':mobile?'portrait':'desktop'
  mkdirSync(`output/${dir}`,{recursive:true})
  await press('#mute')
  await press('#help')
  await press('#chapters button:nth-child(2)')
  for(const pick of [2,0,1]){
    await step(times.task.duration+.01)
    await workshopStop(page,press,step,dir,'task')
    if(!pick)await press('#next')
    else if(mobile)await press(`#actions button:nth-child(${pick})`)
    else await page.keyboard.press(String(pick))
    await step(.65)
    assert.equal(await page.getAttribute('body','data-shot'),'dispatch')
    assert.match(await page.textContent('#caption'),pick===2?/advanced model/:/fast train/)
    if(pick!==1)await press('#prev')
  }
  await step(times.dispatch.duration)
  assert.equal(await page.getAttribute('body','data-shot'),'elf')
  await press('#help')
  await press('#chapters button:nth-child(3)')
  await press('#next')
  await press('#next')
  await step(durationOf('effort')+.01)
  await workshopStop(page,press,step,dir,'effort')
  await press('#next')
  await step(durationOf('single')+.02)
  assert.equal(await page.getAttribute('body','data-shot'),'cascade')
  await press('#help')
  await press('#chapters button:nth-child(6)')
  for(const letter of ['A','B'])await page.frameLocator(`iframe[title$="${letter}"]`).locator('canvas').first().waitFor()
  await step(times.blind.duration+.1)
  await stopped(page,press,step,dir,'blind')
  await press('#prev')
  assert.equal(await page.getAttribute('body','data-shot'),'stadium',`${dir} Back from vote`)
  await page.keyboard.press('End')
  assert.equal(await page.getAttribute('body','data-shot'),'stadium')
  await press('#next')
  await press('#replay')
  await step(times.blind.duration+1)
  if(mobile)await press('#actions button:last-child')
  else await page.keyboard.press('1')
  assert.match(await page.textContent('#demos'),mobile?/You picked B/:/You picked A/)
  for(const id of ['names','credits','sequence','season']) {
    assert.equal(await page.getAttribute('body','data-shot'),id)
    const duration=durationOf(id==='credits'&&mobile?'credits-b':id)
    if(id==='credits'){
      await step(.55)
      assert.equal(await page.textContent('#caption'),mobile?reactions.B:reactions.A)
      assert.ok(Math.abs(await page.evaluate(()=>lastVoice)-(duration-2))<.002)
      await press('#replay')
      await step(duration-.02)
      assert.equal(await page.getAttribute('body','data-shot'),id)
      await step(.03)
    }else await step(duration+.001)
  }
  await step(3)
  assert.equal(await page.getAttribute('body','data-shot'),'benchmark')
  await page.screenshot({path:`output/${dir}/scores-cc.jpg`})
  await step(durationOf('benchmark')-3+.01)
  await stopped(page,press,step,dir,'benchmark')
  if(mobile)await press('#next')
  else await page.keyboard.press('ArrowRight')
  assert.equal(await page.getAttribute('body','data-shot'),'lights')
  await press('#prev')
  await step(durationOf('benchmark')+.01)
  assert.equal(await page.textContent('#checkpoint'),'Compare scores, costs and times, or select Next to continue.')
  await press('#actions button')
  await press('#dismiss')
  await press('#next')
  assert.equal(await page.getAttribute('body','data-shot'),'lights')
  assert.deepEqual(errors,[])
  await page.close()
}
async function review(mobile){
  const {page,press,step,errors}=await setup(mobile)
  const dir=mobile?'portrait':'desktop'
  mkdirSync(`output/${dir}`,{recursive:true})
  const tiles=[]
  const width=mobile?176:400,cols=mobile?6:3,height=mobile?381:225
  for(const {id,chapter} of tour){
    const duration=times[id].duration
    let last=0
    assert.match(await page.textContent('#chapter'),new RegExp('^0'+chapter))
    assert.equal(await page.getAttribute('body','data-shot'),id)
    if(id==='blind'){
      for(const letter of ['A','B'])await page.frameLocator(`iframe[title$="${letter}"]`).locator('canvas').first().waitFor({state:'attached'})
      assert.doesNotMatch(await page.textContent('#demos'),/Sonnet|Fusion|credit|picked/i)
      assert.deepEqual(await page.locator('.expand').allTextContents(),['Try A full size','Try B full size'])
    }
    if(id==='names'){
      const text=await page.textContent('#demos')
      assert.match(text,/Claude Sonnet 5\.5.*Fusion High/)
      assert.match(text,/You picked A/)
      assert.doesNotMatch(text,/credit/i)
    }
    if(id==='credits')assert.match(await page.getAttribute('#stage','aria-label'),/240.*141.*99.*41\.25%/)
    if(id==='stadium')assert(duration>=8&&duration<=10)
    if(id==='sequence')assert.match(await page.getAttribute('#stage','aria-label'),/Cascade.*GPT-6.1 Sol.*GPT-6 Luna.*requested changes.*Claude Opus 5.5/)
    if(chapter===7)assert.equal(await page.textContent('#actions'),'Explore leaderboards')
    for(const t of shots[id]??[duration*.71]){
      await step(t-last)
      last=t
      if(id==='sequence'||id==='credits')assert(!await page.isVisible('#demos'))
      if(id==='benchmark'&&t>2){
        const data=await page.locator('#benchmark i').evaluateAll(bars=>bars.map(el=>el.getBoundingClientRect().width))
        const prices=[4.13,6.86,15.47,8.75,7.51]
        assert.equal(data.length,prices.length)
        prices.forEach((p,i)=>assert(Math.abs(data[i]-data[2]*p/15.47)<.1))
        assert.equal(await page.locator('#benchmark').evaluate(el=>el.classList.contains('highlight')),t>=times.benchmark.cues[0][1])
        assert.equal(await page.locator('#benchmark').evaluate(el=>el.style.opacity),'1')
      }
      const clipped=await page.locator('#labels span').evaluateAll(els=>els.filter(el=>{
        const box=el.getBoundingClientRect()
        return box.left<0||box.right>innerWidth||box.bottom>document.querySelector('footer').getBoundingClientRect().top
      }).map(el=>el.textContent))
      assert.deepEqual(clipped,[],`${id} ${t} clipped: ${clipped}`)
      const image=await page.screenshot({path:`output/${dir}/${id}-${t.toFixed(1)}.jpg`,quality:93})
      tiles.push({input:await sharp(image).resize(width,height).png().toBuffer(),left:tiles.length%cols*width,top:Math.floor(tiles.length/cols)*height})
    }
    if(id==='blind'){
      await press('.pair article:last-child .expand')
      await step(duration+1)
      assert.equal(await page.getAttribute('body','data-shot'),'blind')
      await page.keyboard.press('Escape')
    }
    if(times[id].breath){
      const before=duration+1.2-.08
      await step(before-last)
      last=before
      assert.equal(await page.getAttribute('body','data-shot'),id)
      assert.equal(await page.textContent('#checkpoint'),'')
    }
    await step(durationOf(id)-last+.002)
    if(id==='task'||id==='effort'){
      await workshopStop(page,press,step,dir,id)
      await press('#next')
    }else if(id==='blind'||id==='benchmark'){
      await stopped(page,press,step,dir,id)
      await press(id==='blind'?'#actions button:first-child':'#next')
    }
    await step(0)
  }
  await sharp({create:{width:width*cols,height:height*Math.ceil(tiles.length/cols),channels:3,background:'black'}})
    .composite(tiles).jpeg({quality:91}).toFile(`output/${dir}.jpg`)
  assert.equal(await page.textContent('#title'),'Happy holidays!')
  assert.equal(await page.textContent('#caption'),'')
  await press('#mute')
  await press('#replay')
  const explanation=times.holiday.cues[4][0]+1
  await step(explanation)
  assert.equal(await page.textContent('#caption'),'I wanted to see how Astra handled 3D animation and audio production.')
  assert.match(await page.textContent('#note'),/3D animation and audio production/)
  await page.screenshot({path:`output/${dir}/astra-cc.jpg`,quality:94})
  await step(turn-.4-explanation)
  assert.match(await page.textContent('#caption'),/choice is still yours/)
  let phase=-.4
  for(const moment of [1,2.3,5.1,6.2]){
    await step(moment-phase)
    phase=moment
    assert.equal(await page.textContent('#caption'),'')
    assert.equal(await page.textContent('#title'),'')
  }
  await step(.6)
  assert.equal(await page.textContent('#caption'),'Happy holidays!')
  await page.screenshot({path:`output/${dir}/greeting-cc.jpg`})
  await press('#mute')
  await page.keyboard.press('Home')
  await press('#next')
  await openingReview(page,press,step,mobile)
  await press('#mute')
  await step(times.parcel.marks.one+.47)
  assert.match(await page.textContent('#caption'),/Did I say one/)
  await step(7)
  assert.equal(await page.locator('#labels span').count(),6)
  await page.keyboard.press('r')
  await step(times.parcel.marks.one+.47)
  assert.match(await page.textContent('#caption'),/Did I say one/)
  assert.equal(await page.locator('#labels span').count(),0)
  await step(7)
  assert.equal(await page.locator('#labels span').count(),6)
  await press('#next')
  await press('#actions button:nth-child(2)')
  await step(.7)
  assert.match(await page.textContent('#caption'),/advanced model/)
  await step(4)
  assert.match(await page.textContent('#kicker'),/Advanced model/)
  await page.keyboard.press('r')
  await step(1)
  assert.equal(await page.textContent('#title'),'')
  const chapter=async n=>{await press('#help');await press(`#chapters button:nth-child(${n})`);await step(.1)}
  await chapter(3)
  await press('#next')
  const spread=selector=>page.locator(selector).evaluateAll(nodes=>{
    const xs=nodes.map(node=>node.getBoundingClientRect().x)
    return Math.max(...xs)-Math.min(...xs)
  })
  await step(0)
  const wide=await spread('#labels .meter')
  const gaugeNames=['Reasoning','Code generation','Debugging','Tool use']
  let last=0
  for(const [i,name] of ['reasoning','code','debug','tools','find','edit','rules','generate','faults','test'].entries()){
    const t=times.gauges.marks[name]+.35
    await step(t-last)
    last=t
    assert.deepEqual(await page.locator('#labels span').allTextContents(),gaugeNames)
    assert.equal(await page.textContent('#labels .active span'),gaugeNames[[0,1,2,3,3,1,0,1,2,3][i]])
    const rows=await page.locator('#labels span').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top))
    assert(Math.abs(rows[0]-rows[1])<32&&Math.abs(rows[2]-rows[3])<32)
    assert.equal(rows[2]-rows[0]>100,mobile)
    if(i===1)await page.screenshot({path:`output/${dir}/cc-gauges.jpg`})
    if(name==='debug'){
      const push=await spread('#labels .meter')/wide-1
      console.log(dir,'gauge push',push)
      assert(push>.09&&push<.25,`gauge push: ${push}`)
      await page.keyboard.press('p')
      const still=await spread('#labels .meter')
      await step(4)
      assert.equal(await spread('#labels .meter'),still)
      await page.keyboard.press('p')
    }
  }
  assert.match(await page.textContent('#title'),/Football/)
  await press('#actions button:first-child')
  await step(.1)
  assert.match(await page.textContent('#title'),/userName/)
  await press('#next')
  await step(times.effort.marks.route)
  await page.screenshot({path:`output/${dir}/desk-linked.jpg`})
  const midway=(times.effort.marks.route+times.effort.marks.steps)/2
  await step(midway-times.effort.marks.route)
  const close=await spread('#labels div')
  await step(times.effort.duration-midway)
  const pull=1-await spread('#labels div')/close
  console.log(dir,'junction pullback',pull)
  assert(pull>.06&&pull<.19,`junction pullback: ${pull}`)
  const compareRoutes=async(task,workflow,model)=>{
    await press(`#actions button:nth-child(${task})`)
    await step(.05)
    assert.equal(await page.textContent('#actions button:nth-child(4)[aria-pressed=true]'),'High')
    const outputs=await page.locator('#labels .choice span').allTextContents()
    assert.equal(outputs[0],`${task===2?'In this run':'Workflow'}\n${workflow}`)
    assert.match(outputs[1],model)
    await page.screenshot({path:`output/${dir}/cc-${workflow}.jpg`})
  }
  await compareRoutes(1,'Single',/A · medium/)
  await compareRoutes(2,'Cascade',/Draft.*Judge.*Repair/s)
  await cameraReview(page,press,step,mobile)
  await press('#actions button:last-child')
  assert.equal(await page.textContent('#actions button:last-child[aria-pressed=true]'),'Max')
  await press('#next')
  await press('#actions button:nth-child(2)')
  await press('#actions button:last-child')
  await step(9.4)
  assert.match(await page.textContent('#note'),/Accepted/)
  await press('#actions button:last-child')
  await step(9.4)
  assert.match(await page.textContent('#note'),/repair/i)
  await step(times.cascade.duration-9.4+.01)
  await step(.1)
  assert.equal(await page.textContent('#title'),'Critique')
  await step(7.5)
  assert.deepEqual(await page.locator('#labels span').allTextContents(),['Original author','Reviewer'])
  assert.match(await page.textContent('#note'),/Feedback returns/)
  await step(2.3)
  assert.match(await page.textContent('#note'),/original author revises/)
  await chapter(5)
  await press('#actions button:nth-child(2)')
  await step(.01)
  assert.equal(await page.textContent('#title'),'Heatmap')
  await press('#actions button:first-child')
  await step(.01)
  assert.equal(await page.textContent('#title'),'Formations')
  await press('#actions button:last-child')
  await step(4)
  assert.match(await page.textContent('#title'),/Level/)
  await page.locator('#camera-status').filter({hasText:/./}).waitFor({state:'hidden'})
  const {width:w,height:h}=page.viewportSize()
  if(mobile){
    const touch=await page.context().newCDPSession(page)
    for(const [type,touchPoints] of [['touchStart',[{x:141,y:417}]],['touchMove',[{x:202,y:360}]],
      ['touchStart',[{x:202,y:360},{x:278,y:468}]],['touchMove',[{x:175,y:335},{x:291,y:491}]],['touchEnd',[]]]){
      await touch.send('Input.dispatchTouchEvent',{type,touchPoints})
    }
  }else{
    await page.mouse.move(w*.46,h*.5)
    await page.mouse.down()
    await page.mouse.move(w*.71,h*.43,{steps:5})
    await page.mouse.up()
  }
  await step(.1)
  await page.screenshot({path:`output/${dir}/orbit.jpg`})
  const scrub=page.getByRole('slider',{name:'Replay position relative to first contact'})
  await scrub.focus()
  await page.keyboard.press('End')
  await step(.1)
  assert.match(await page.textContent('#title'),/^After/)
  await press('#actions button:first-of-type')
  await step(.1)
  assert.equal(await scrub.inputValue(),'0')
  await press('#actions button:last-of-type')
  await step(3.7)
  assert.equal(await page.textContent('#title'),'Goal!')
  await chapter(5)
  await press('#prev')
  await step(1.4)
  assert.equal(await page.textContent('#caption'),'Wait… can you hear that?')
  await page.keyboard.press('p')
  assert.equal(await page.getAttribute('#pause','aria-label'),'Play')
  await step(7)
  assert.equal(await page.getAttribute('body','data-shot'),'tunnel')
  assert.equal(await page.textContent('#caption'),'Wait… can you hear that?')
  await press('#pause')
  await step(times.tunnel.duration-1.41)
  assert(Number(await page.locator('#stage').evaluate(el=>el.style.opacity))>=.4)
  await step(.02)
  await step(.45)
  assert.equal(await page.getAttribute('body','data-shot'),'stadium')
  assert.equal(await page.textContent('#caption'),'Boxing Day. One pass. One chance.')
  await chapter(6)
  for(const letter of ['A','B'])await page.frameLocator(`iframe[title$="${letter}"]`).locator('canvas').first().waitFor()
  await page.locator('#camera-status').filter({hasText:/./}).waitFor({state:'hidden'})
  const invitation=times.blind.cues[1][0]+.8
  const tops=()=>page.locator('.pair article').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top))
  const resting=await tops()
  await step(invitation-.1)
  assert.equal(await page.textContent('#caption'),'Select either one to open it full size and try it yourself.')
  const raised=await tops()
  assert(raised.every((top,i)=>resting[i]-top>4.8))
  assert(await page.locator('#demos').evaluate(e=>e.getBoundingClientRect().bottom<document.getElementById('caption').getBoundingClientRect().top))
  await page.screenshot({path:`output/${dir}/invitation.jpg`})
  const formations=[]
  const progress=()=>page.locator('#progress').evaluate(e=>e.style.width)
  const heldAt=await progress()
  if(mobile)await press('.pair article:first-child>div')
  else{
    await page.locator('.expand').first().focus()
    await page.keyboard.press('Space')
  }
  await page.waitForTimeout(430)
  for(const [i,letter] of ['A','B'].entries()){
    const panel=`article:nth-child(${letter==='A'?1:2})`
    const app=page.frameLocator(`${panel} iframe`)
    await app.locator('canvas').first().waitFor()
    assert.equal(await page.locator('.open').count(),1)
    assert.equal(await page.textContent('.open section strong'),letter)
    assert.equal(await page.textContent('.open .back'),'← Back to comparison')
    assert.equal(await page.textContent('.open .other'),'Try the other app')
    await step(20)
    assert.equal(await progress(),heldAt)
    assert.equal(await page.locator('#demos [role=alert]').count(),0)
    const formation=app.locator('select').first()
    const value=await formation.evaluate(el=>el.options[el.selectedIndex===1?2:1].value)
    await formation.selectOption(value)
    formations.push([formation,value])
    await formation.locator('option:checked').filter({hasText:value}).waitFor({state:'attached'})
    assert.equal(await formation.inputValue(),value)
    await app.getByRole('button',{name:/pause/i}).first().click()
    await app.getByRole('button',{name:/^(▶ )?play( simulation)?$/i}).first().waitFor()
    await page.screenshot({path:`output/${dir}/app-${letter}.jpg`})
    await press('.open .other')
    assert.equal(await page.textContent('.open section strong'),i?'A':'B')
  }
  await press('.open .back')
  for(const [formation,value] of formations)assert.equal(await formation.inputValue(),value)
  assert.equal(await page.getAttribute('body','data-shot'),'blind')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.keyboard.press('p')
  await press('article:last-child .expand')
  assert.equal(await page.locator('.open').evaluate(e=>e.getAnimations().length),0)
  await press('.open .back')
  assert.equal(await page.getAttribute('#pause','aria-label'),'Play')
  await page.keyboard.press('p')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const pick=mobile?'B':'A'
  await press(`#actions button:nth-child(${mobile?2:1})`)
  await step(1)
  assert.match(await page.textContent('#demos'),new RegExp(`You picked ${pick}`))
  assert.doesNotMatch(await page.textContent('#demos'),/credits/)
  await page.keyboard.press('p')
  await page.waitForFunction(()=>context.state==='suspended',null,{polling:50})
  await step(times.names.duration+1)
  assert.equal(await page.getAttribute('body','data-shot'),'names')
  await page.keyboard.press('p')
  await page.waitForFunction(()=>context.state==='running',null,{polling:50})
  await step(times.names.duration-.99)
  await step(.55)
  assert.equal(await page.textContent('#caption'),reactions[pick])
  assert.match(await page.getAttribute('#stage','aria-label'),/240.*141/)
  await press('#next')
  await step(times.sequence.cues[4][0]+.47)
  assert.match(await page.textContent('#caption'),/how much work each one does/)
  await page.screenshot({path:`output/${dir}/receipts-cc.jpg`})
  await chapter(7)
  await step(5.3)
  await page.screenshot({path:`output/${dir}/board-explore.jpg`})
  await press('#actions button')
  assert.equal(await page.isVisible('#results'),true)
  assert.equal(await page.locator('#results tbody tr').count(),9)
  assert.equal(await page.textContent('.snapshot + p'),'How do you compare coding agents fairly? Give them the same tasks, run each setup several times, then compare the quality of the work and the cost.')
  assert.equal(await page.textContent('.attribution'),'Published by Artificial Analysis and Terminal-Bench.')
  assert.deepEqual(await page.locator('.attribution a').evaluateAll(els=>els.map(a=>a.href)),['https://artificialanalysis.ai/agents/coding-agents','https://www.tbench.ai/'])
  assert.equal(await page.locator('#results a').count(),5)
  assert.deepEqual(await page.locator('#index-scores tbody tr').evaluateAll(rows=>rows.map(row=>[...row.cells].slice(1).map(c=>c.textContent))),[
    ['60.1','$4.13','29.8'],['58.6','$6.86','30.5'],['58.5','$15.47','53.3'],['58.4','$8.75','54.9'],['58.2','$7.51','31.3']
  ])
  assert.match(await page.textContent('#terminal-scores'),/71\.2% ±2\.9.*1,987\.33.*68\.2% ±2\.1.*1,653\.02.*65\.8% ±3\.1.*4,718\.65.*65\.8% ±2\.8.*16,492\.76/s)
  assert(await page.locator('#results').evaluate(el=>el.scrollWidth<=el.clientWidth))
  const fits=selector=>page.locator(selector).evaluate(el=>el.getBoundingClientRect().bottom<=document.getElementById('results').getBoundingClientRect().bottom)
  assert(await fits('#index-scores'),'all five configurations visible on opening')
  if(mobile)await page.waitForTimeout(350)
  await page.screenshot({path:`output/${dir}/sources.jpg`})
  const scrollTo=selector=>page.locator(selector).evaluate(e=>e.scrollIntoView({block:'start'}))
  await scrollTo('#overall')
  await page.screenshot({path:`output/${dir}/standings.jpg`})
  if(mobile){
    await press('#frontier')
    assert(await fits('#comparison'),'tapping a low tab brings the comparison into view')
  }
  const standings=await page.textContent('#index-scores')
  const coords=()=>page.locator('#plot').evaluate(plot=>{
    const rect=plot.getBoundingClientRect()
    return [...plot.querySelectorAll('button')].map(button=>{
      const dot=button.getBoundingClientRect()
      return [
        (3+13*(dot.left+dot.width/2-rect.left-plot.clientLeft)/(rect.width-plot.clientLeft)).toFixed(2),
        (60.5-2.5*(dot.top+dot.height/2-rect.top)/(rect.height-parseFloat(getComputedStyle(plot).borderBottomWidth))).toFixed(1)
      ]
    })
  })
  const leaders=await page.locator('#index-scores tbody tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(c=>c.textContent)))
  for(const [tab,values,rank,gap,rival,metrics] of [
    ['terminal',[71.21,65.15,64.14,64.14,62.63],1,'6.06 percentage points ahead of','Neon Xhigh','$6.86 · 30.5 min'],
    ['frontier',[49.18,48.74,45.78,44.30,43.03],3,'3.40 percentage points behind','Fable 5.2 Xhigh','$15.47 · 53.3 min'],
    ['atlas',[68.28,67.74,63.44,62.10,61.83],3,'4.84 percentage points behind','Devin Fusion CLI','$8.75 · 54.9 min']
  ]){
    await scrollTo('#breakdown')
    const tabTop=(await page.locator('#'+tab).boundingBox()).y
    await press('#'+tab)
    assert.equal(await page.getAttribute('#'+tab,'aria-selected'),'true')
    assert.equal(await page.textContent('#index-scores'),standings)
    assert.equal(await page.getAttribute('#component','aria-labelledby'),tab)
    assert.deepEqual(await page.locator('#component-scores strong').allTextContents(),values.map(x=>x.toFixed(2)+'%'))
    assert.deepEqual(await page.locator('#component-scores li').evaluateAll(els=>els.map(e=>e.value)),values.map(x=>values.indexOf(x)+1))
    assert.equal(await page.textContent('#component-scores .fusion span'),`${rank}. Fusion Max`)
    assert.deepEqual(await page.locator('#component-scores i').evaluateAll(els=>els.map(e=>parseFloat(e.style.width))),values)
    assert.equal((await page.locator('#'+tab).boundingBox()).y,tabTop)
    assert.equal(await page.isVisible('#official'),true)
    assert.doesNotMatch(await page.textContent('#component-scores'),/USD|cost|\$| min/)
    assert((await page.textContent('#takeaway')).includes(`${values[rank-1].toFixed(2)}%, ${gap} ${rival}.`))
    const [price,minutes]=metrics.split(' · ')
    assert.equal(await page.textContent('#comparison'),`Across the full index, ${rival} averaged ${price} and ${parseFloat(minutes)} active minutes per task versus $4.13 and 29.8 active minutes for Fusion Max.`)
    assert.equal(await page.getAttribute('#plot .rival','data-label'),rival)
    assert.deepEqual(await coords(),leaders.map(([,score,cost])=>[cost.slice(1),score]))
    assert(await fits('#point-info'),`index plot and point data visible with ${tab}`)
    assert(await fits('#comparison'),`whole-index comparison visible alongside ${tab}`)
    assert.equal(await page.evaluate(()=>context.state),'running')
    if(mobile)await page.waitForTimeout(350)
    await page.screenshot({path:`output/${dir}/${tab}.jpg`})
    if(tab==='terminal'){
      for(const [i,[name,score,cost,time]] of leaders.entries()){
        await press(`#plot button:nth-of-type(${i+1})`)
        const text=await page.textContent('#point-info')
        assert(text.includes(name.replace('★ #1 ','').split(' ').slice(0,2).join(' ')))
        assert(text.includes(`${score} points · ${cost} · ${time} active min/task`))
        assert(await fits('#point-info'))
      }
      await page.screenshot({path:`output/${dir}/point.jpg`})
      await page.locator('#plot button:last-of-type').focus()
      await page.keyboard.press('ArrowRight')
      assert.match(await page.textContent('#point-info'),/Fusion Max/)
      await page.locator('#plot button:nth-of-type(4)').focus()
      await page.keyboard.press('Enter')
      assert.match(await page.textContent('#point-info'),/Devin Fusion CLI/)
      await scrollTo('#official')
      await page.screenshot({path:`output/${dir}/official.jpg`})
    }
  }
  await page.locator('#atlas').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getAttribute('#terminal','aria-selected'),'true')
  await step(10)
  assert.equal(await page.getAttribute('body','data-shot'),'benchmark')
  await press('#dismiss')
  await page.keyboard.press('p')
  await press('#actions button')
  await press('#dismiss')
  assert.equal(await page.evaluate(()=>context.state),'suspended')
  await page.keyboard.press('p')
  await press('#replay')
  await step(3.1)
  assert.equal(await page.isVisible('#benchmark'),true)
  assert.match(await page.textContent('#caption'),/least per task among the top five/)
  await page.screenshot({path:`output/${dir}/cost-explore.jpg`})
  if(!mobile){
    const popup=page.waitForEvent('popup')
    await page.keyboard.press('v')
    const presenter=await popup
    assert.match(await presenter.textContent('#sound'),/^Unmute/)
    await presenter.click('#sound')
    assert.equal(await page.textContent('#caption'),'')
    assert.equal(await page.getAttribute('#mute','aria-pressed'),'false')
    await presenter.keyboard.press('m')
    assert.match(await page.textContent('#caption'),/least per task/)
    await step(35)
    assert.equal(await page.isVisible('#benchmark'),true)
    await presenter.getByText('Next',{exact:true}).click()
    await step(.1)
    assert.equal(await presenter.textContent('h2'),'One last turn')
    await chapter(6)
    assert.equal(await presenter.textContent('p'),book.find(e=>e.id==='blind').lines.map(l=>l[0]).join(' '))
    await press('article:first-child .expand')
    await step(30)
    assert(await presenter.locator('body').evaluate(e=>e.inert))
    await press('.open .other')
    await press('.open .back')
    assert.equal(await page.getAttribute('body','data-shot'),'blind')
    await step(times.blind.duration+8)
    assert(await presenter.getByText('Next',{exact:true}).isDisabled())
    assert.equal(await presenter.textContent('strong'),'Choose A or B to continue.')
    await press('#actions button:last-child')
    await step(times.names.duration+1)
    assert.equal(await page.getAttribute('body','data-shot'),'credits')
    assert.ok((await presenter.textContent('p')).startsWith(reactions.B))
    await presenter.getByText('Next',{exact:true}).click()
    await step(times.sequence.duration-.5)
    assert.match(await presenter.textContent('p'),/ribbon.*Sol.*Luna.*Opus.*what that work costs/)
    assert.equal(await page.isVisible('#demos'),false)
    await presenter.close()
    await page.keyboard.press('b')
    assert.equal(await page.isVisible('#black'),true)
    await page.keyboard.press('b')
    assert.equal(await page.isVisible('#black'),false)
  }
  assert.deepEqual(errors,[])
  if(process.argv.includes('--sheets'))await sheets(dir,mobile)
  console.log(dir,'passed')
  await page.close()
}
async function checkScore(){
  const page=await browser.newPage()
  const errors=monitor(page)
  await page.goto(url)
  const result=await page.evaluate(async({book,times})=>{
    const {soundtrack}=await import('./src/sound.js')
    const rate=24000
    const entry=id=>({...book.find(e=>e.id===id),...times[id]})
    function rms(data,a,b){
      const samples=data.subarray(Math.round(a*rate),Math.round(b*rate))
      return Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length)
    }
    async function render(cuts,seconds,isolateBell=false){
      const ctx=new OfflineAudioContext(isolateBell?2:1,seconds*rate,rate)
      const score=soundtrack(ctx.destination,.12)
      for(const [at,item] of cuts){
        score.schedule(at)
        score.cue(item,at)
      }
      score.schedule(seconds)
      const recorded=await ctx.startRendering()
      const left=recorded.getChannelData(0)
      if(!isolateBell)return left
      // The room on Silver Cling is stereo. Subtract the mono accompaniment
      // so a missed or stale strike can't hide behind other sounding notes.
      const right=recorded.getChannelData(1)
      return left.map((v,i)=>v-right[i])
    }
    // With dialogue ducking removed, navigation inside an arrangement must
    // null against the same uninterrupted performance, including note tails.
    const changes=[[0,'task'],[47.11,'dispatch'],[52.21,'elf'],[54.6,'dispatch'],[56.31,'dispatch'],
      [61,'effort'],[80.5,'single'],[85.12,'cascade'],[88,'tunnel'],[93.46,'stadium'],
      [103.81,'pass'],[107,'blind'],[127.29,'names'],[135.3,'credits']]
    const cuts=changes.map(([at,id])=>[at,{...entry(id),cues:[]}])
    const straight=await render(cuts.filter(([,{id}])=>['task','effort','stadium'].includes(id)),140)
    const navigated=await render(cuts,140)
    const difference=navigated.map((v,i)=>v-straight[i])
    const levels=changes.slice(1).map(([at])=>rms(navigated,at-.25,at+.25))
    const finale=await render([[0,entry('holiday')]],34)
    const turn=times.holiday.cues.at(-2)[1]
    const replay=await render([[0,entry('holiday')],[32,entry('globe')]],35)
    const train=entry('dispatch')
    const bells=await render([[3.7,entry('task')],[20,train],[21,entry('elf')],
      [25,train],[31,entry('task')],[60,{...train,...train.alternate}],[65.1,entry('elf')]],69,true)
    return {error:rms(difference,0,140),minimum:Math.min(...levels),wait:rms(navigated,17,47),
      opening:rms(bells,0,2),skipped:rms(bells,4,27.44),fast:rms(bells,27.44,30.09),
      held:rms(bells,35,61.9),advanced:rms(bells,61.9,65.09),
      sign:rms(finale,turn+3.2,turn+4.55),chord:rms(finale,28,29),end:rms(finale,31,34),restart:rms(replay,33,34)}
  },{book,times})
  console.log('Rendered score RMS',result)
  assert(result.error<.000001,'navigation changed the musical phase')
  assert(result.minimum>.001&&result.wait>.001,'missing music at a cut or wait')
  assert(result.opening>.0001&&result.fast>.0001&&result.advanced>.0001,'missing bell at the globe or after dispatch')
  assert(result.skipped===0&&result.held===0,'stale, repeated or early bell')
  assert(result.sign===0&&result.chord>.001&&result.end===0&&result.restart>.001,'finale silence or cadence')
  assert.deepEqual(errors,[])
  await page.close()
}
async function checkSound(engine,autoplay,mobile,modes){
  const dir=mobile?'portrait':'desktop'
  const viewport=mobile?{width:390,height:844}:{width:960,height:540}
  for(const mode of modes){
    const muted=['muted','before','during'].includes(mode)
    const page=await engine.newPage({viewport,isMobile:mobile,hasTouch:mobile})
    const errors=monitor(page)
    // Meter the real destination, not the intended button or gain value.
    await page.addInitScript(({autoplay,mode})=>{
      const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
      const probe=window.probe={outputs:0,readings:0,starts:0,prompts:0}
      window.addEventListener('story-start',()=>probe.starts++)
      if(!autoplay&&mode==='quick'){
        DeviceOrientationEvent.requestPermission=async()=>{
          probe.gesture=navigator.userActivation.isActive
          await new Promise(resolve=>setTimeout(resolve,3300))
          probe.promptEnd=[probe.ctx.currentTime,probe.readings,probe.starts,document.getElementById('start').hidden]
          return 'granted'
        }
      }else if(!autoplay)DeviceOrientationEvent.requestPermission=async()=>{probe.prompts++;return 'denied'}
      if(mode==='quick'||mode==='during'){
        // Sample inside the page so browser round trips cannot miss the intro.
        document.addEventListener('click',e=>{
          if(!e.target.closest('#play'))return
          probe.pressed=probe.ctx.currentTime
          setTimeout(()=>{
            probe.intro=probe.rms()
            probe.before=[probe.starts,probe.readings,document.getElementById('start').hidden]
            if(mode==='during'){
              probe.mutedAt=probe.ctx.currentTime
              document.getElementById('mute').click()
            }
          },850)
        },true)
      }
      if(autoplay&&(mode==='quick'||mode==='during')){
        const observer=new MutationObserver(()=>{
          const play=document.querySelector('#play:enabled')
          if(!play)return
          observer.disconnect()
          play.click()
        })
        observer.observe(document,{subtree:true,attributes:true,attributeFilter:['disabled']})
      }
      const decode=AudioContext.prototype.decodeAudioData
      AudioContext.prototype.decodeAudioData=async function(...args){
        const buffer=await decode.apply(this,args)
        probe.loaded=this.currentTime
        return buffer
      }
      AudioNode.prototype.connect=function(target,...rest){
        if(target===this.context.destination){
          probe.outputs++
          probe.master=this
          probe.ctx=this.context
          const meter=this.context.createAnalyser()
          meter.fftSize=32768
          connect.call(this,meter)
          const pcm=new Float32Array(meter.fftSize)
          probe.rms=()=>{
            meter.getFloatTimeDomainData(pcm)
            return Math.sqrt(pcm.reduce((sum,v)=>sum+v*v,0)/pcm.length)
          }
        }
        return connect.call(this,target,...rest)
      }
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.duration>120){
          probe.readings++
          probe.firstGain=probe.master.gain.value
          probe.origin=this.context.currentTime
        }
        return start.apply(this,args)
      }
    },{autoplay,mode})
    await page.goto(url)
    await page.waitForFunction(()=>window.probe.pressed!==undefined||document.querySelector('#play:enabled'),null,{polling:25,timeout:90000})
    const press=selector=>mobile?page.tap(selector):page.click(selector)
    const meter=()=>page.evaluate(()=>probe.rms())
    const capture=key=>page.screenshot({path:`output/${dir}/sound-${key}.jpg`,quality:94})
    if(['before','waited','muted','restore'].includes(mode)){
      await page.waitForTimeout(mode==='waited'?3000:1200)
      const intro=await meter()
      assert.equal(await page.evaluate(()=>probe.ctx.state),autoplay?'running':'suspended')
      assert(autoplay?intro>.0001&&intro<.055:intro===0,`globe level ${intro}`)
      assert.deepEqual(await page.evaluate(()=>[probe.readings,probe.starts,probe.prompts]),[0,0,0])
      await capture('globe')
    }
    if(mode==='before'||mode==='restore'){
      const box=await page.locator('#play').boundingBox()
      await page.keyboard.press('m')
      await page.waitForTimeout(850)
      assert.equal(await meter(),0)
      assert.deepEqual(await page.locator('#play').boundingBox(),box)
      assert.match(await page.textContent('#loading'),/Muted · Captions on/)
      await capture('muted')
    }
    if(!autoplay||!['quick','during'].includes(mode)){
      assert.equal(await page.evaluate(()=>probe.readings),0)
      await page.evaluate(()=>probe.pressed=probe.ctx.currentTime)
      if(mode==='before')await page.keyboard.press('Space')
      else await press(mode==='muted'?'#play-muted':'#play')
    }
    await page.waitForFunction(()=>probe.ctx.currentTime-probe.origin>2.3,null,{polling:40,timeout:20000})
    const {pressed,intro,before,mutedAt,origin,loaded,starts,promptEnd,gesture}=await page.evaluate(()=>{
      const {pressed,intro,before,mutedAt,origin,loaded,starts,promptEnd,gesture}=probe
      return {pressed,intro,before,mutedAt,origin,loaded,starts,promptEnd,gesture}
    })
    if(!autoplay&&mode==='quick'){
      assert(gesture&&promptEnd[0]>2.5&&origin>=promptEnd[0])
      assert.deepEqual(promptEnd.slice(1),[0,0,false])
    }
    if(mode==='quick'||mode==='during'){
      assert(intro>.0001&&intro<.055,`music after Play: ${intro}`)
      assert.deepEqual(before,[0,0,false])
    }
    assert.equal(starts,1)
    assert.equal(await page.evaluate(()=>probe.firstGain),muted?0:1)
    assert.equal(await page.getAttribute('#mute','aria-pressed'),String(muted))
    if(mobile&&mode==='muted')assert.equal(await page.evaluate(()=>probe.prompts),1)
    if(!muted)assert(origin>=2.5,`short intro: ${origin}`)
    if(mode==='during')assert(origin>=mutedAt&&origin<Math.max(2.5,loaded+.1),`mute did not shorten intro: ${mutedAt} / ${origin}`)
    const deadline=Math.max(loaded,mutedAt??pressed,muted?0:2.62,promptEnd?.[0]??0)
    assert(origin<deadline+.55,`unnecessary wait: ${origin} vs ${deadline}`)
    const during=await meter()
    assert(muted?during===0:during>.01,`first line level ${during}`)
    if(['waited','during','restore','before'].includes(mode)){
      assert.equal(await page.textContent('#caption'),muted?times.globe.lines[0][0]:'')
      await page.keyboard.press('r')
      assert.deepEqual(await page.evaluate(()=>[probe.readings,probe.starts]),[2,1])
      assert.deepEqual(errors,[])
      console.log(dir,{mode,pressed,intro,mutedAt,loaded,origin,during})
      await page.close()
      continue
    }
    await page.keyboard.press('p')
    await page.waitForFunction(()=>probe.ctx.state==='suspended',null,{polling:40})
    await page.keyboard.press('c')
    assert.equal(await page.textContent('#caption'),muted?times.globe.lines[0][0]:'')
    if(muted)await capture('line')
    await page.keyboard.press('m')
    assert.equal(await page.textContent('#caption'),muted?'':times.globe.lines[0][0])
    assert.equal(await page.evaluate(()=>probe.ctx.state),'suspended')
    await page.keyboard.press('p')
    await page.waitForTimeout(980)
    const after=await meter()
    assert(muted?after>.001:after===0,`resumed level ${after}`)
    await page.waitForSelector('body[data-shot=parcel]',{state:'attached',timeout:8000})
    assert.deepEqual(await page.evaluate(()=>[probe.outputs,probe.readings]),[1,1])
    if(muted){
      await press('#help')
      await press('#chapters button:nth-child(7)')
      await press('#next')
      await page.waitForSelector('body[data-shot=benchmark] #checkpoint:not(:empty)',{timeout:18000})
      assert(await meter()>.0001,'live score should continue at the stop')
      await press('#mute')
      await page.waitForTimeout(850)
      assert.equal(await meter(),0)
      await page.keyboard.press('m')
      await page.waitForTimeout(900)
      assert(await meter()>.0001,'unmute should restore live music')
      assert.equal(await page.getAttribute('body','data-shot'),'benchmark')
    }
    assert.deepEqual(errors,[])
    console.log(dir,{mode,pressed,intro,loaded,origin,during,after})
    await page.close()
  }
}
async function captionReview(width,height){
  const {page,step,errors}=await setup(width<900,{width,height})
  const dir=`output/cc-${width}`
  mkdirSync(dir,{recursive:true})
  const geometry=()=>page.evaluate(()=>{
    const c=document.getElementById('caption').getBoundingClientRect()
    const boxes=[...document.querySelectorAll('footer button,footer input')].filter(b=>!b.hidden)
      .map(b=>b.getBoundingClientRect())
    const intersects=r=>c.height&&r.top<c.bottom&&r.bottom>c.top&&r.left<c.right&&r.right>c.left
    const content=[...document.querySelectorAll('#labels span,#demos .pair,#benchmark')].filter(el=>el.offsetWidth&&intersects(el.getBoundingClientRect()))
    return {bounds:boxes.map(b=>[b.x,b.y,b.width,b.height]),overlap:boxes.some(intersects),
      covered:content.map(n=>n.id||n.className||n.textContent),caption:c.height}
  })
  let checked=0
  const collisions=[]
  for(const {id} of tour){
    assert.equal(await page.getAttribute('body','data-shot'),id)
    await step(0)
    const base=await geometry()
    assert.equal(base.caption,0)
    let last=0
    const inspect=async key=>{
      const sample=await geometry()
      assert.deepEqual(sample.bounds,base.bounds,`${width} ${id} ${key}: controls moved`)
      assert(!sample.overlap,`${width} ${id}: captions cover controls`)
      assert(sample.bounds.every(([x,y,w,h])=>x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1),`${width} ${id}: controls outside viewport`)
      if(sample.covered.length)collisions.push(`${id} ${key}: ${sample.covered.join(', ')}`)
      if((['task','effort','blind','benchmark'].includes(id)&&['1','3','end'].includes(key))||sample.covered.length)
        await page.screenshot({path:`${dir}/${id}-${key}.jpg`,quality:92})
      checked++
    }
    await page.keyboard.press('m')
    for(const [i,[a,b]] of times[id].cues.entries()){
      const middle=(a+b)/2
      await step(middle-last)
      assert(await page.textContent('#caption'),`${id} missing muted caption`)
      await inspect(String(i+1))
      if(!i){
        await page.keyboard.press('m')
        await step(0)
        assert.equal(await page.textContent('#caption'),'')
        await inspect('off')
        await page.keyboard.press('m')
      }
      last=b+.01
      await step(last-middle)
      await inspect(`gap${i}`)
    }
    await page.keyboard.press('m')
    if(['task','effort','blind','benchmark'].includes(id)){
      await step(durationOf(id)-last+.05)
      await inspect('end')
    }
    if(id!=='holiday')await page.keyboard.press(id==='blind'?'1':'ArrowRight')
  }
  console.log(width,height,checked,'samples, 0px button movement')
  assert.deepEqual(collisions,[])
  assert.deepEqual(errors,[])
  await page.close()
}
// Render one continuous performance over the edit, not a fresh score per shot.
async function renderAudio(page,cuts,intro=0){
  // Cut the listening reel after scoring the whole journey, so the harmony
  // and space between strikes are exactly those of a first, no-wait play.
  const performance=silver?[throughStadium('story'),...tour.slice(tour.findIndex(e=>e.id==='blind')).map(e=>whole(e.id))]:cuts
  const result=await page.evaluate(async({cuts,performance,tour,times,intro,soundDemo,trial,trialHold,silver,directorsCut})=>{
    const {soundtrack,globeScore,lightTurns,detent}=await import('./src/sound.js')
    const rate=24000,lead=intro||globeScore.minimum+globeScore.lead
    const duration=lead+performance.reduce((sum,[,,seconds])=>sum+seconds,0)
    const ctx=new OfflineAudioContext(silver||directorsCut?2:1,Math.round(duration*rate),rate)
    const master=ctx.createGain()
    master.connect(ctx.destination)
    if(soundDemo){
      master.gain.setValueAtTime(1,lead-1.008)
      master.gain.linearRampToValueAtTime(0,lead-1)
      master.gain.setValueAtTime(0,lead+5)
      master.gain.linearRampToValueAtTime(1,lead+5.008)
    }
    const score=soundtrack(master,globeScore.lead)
    score.schedule(lead)
    const buffers=new Map()
    let at=lead
    const starts=new Map()
    for(const [id,from,seconds] of performance){
      const item=times[id]
      if(item||id==='story'){
        const track=id==='story'||item.offset!==undefined?'story':id
        if(!buffers.has(track)){
          const res=await fetch(`audio/${track}.wav`)
          if(!res.ok)throw Error(`Missing ${track} reading`)
          buffers.set(track,await ctx.decodeAudioData(await res.arrayBuffer()))
        }
        const voice=ctx.createBufferSource()
        voice.buffer=buffers.get(track)
        voice.connect(master)
        const offset=(item?.offset??0)+from
        voice.start(at,offset,seconds)
        const sequence=id==='story'||id==='cocoa'?tour.filter(e=>times[e.id].offset!==undefined):tour.filter(e=>e.id===(id==='credits-b'?'credits':id))
        for(const entry of sequence){
          const timing=id==='credits-b'?item:times[entry.id]
          const delta=track==='story'?timing.offset-offset:-from
          if(delta+timing.duration+(timing.breath??0)<=0||delta>=seconds)continue
          starts.set(entry.id,at+delta)
          score.schedule(at+delta)
          score.cue({...entry,...timing},at+delta,Math.max(0,-delta))
          if(entry.id==='lights')for(const time of lightTurns(timing)){
            if(time>=from&&time<from+seconds)detent(master,at+delta+time)
          }
        }
      }
      at+=seconds
      score.schedule(at)
    }
    const rendered=await ctx.startRendering()
    let data=rendered.getChannelData(0).subarray(intro?0:Math.round(lead*rate))
    if(silver||directorsCut){
      const right=rendered.getChannelData(1).subarray(intro?0:Math.round(lead*rate))
      const reel=new Float32Array(2*Math.round((intro+cuts.reduce((sum,[,,s])=>sum+s,0))*rate))
      let cursor=0
      for(const [id,from,seconds] of cuts){
        const start=silver&&cursor?Math.round((starts.get(id)+from)*rate):cursor/2
        const count=Math.round((seconds+(cursor?0:intro))*rate)
        for(let i=0;i<count;i++){
          const fade=silver?Math.min(1,i/(rate*.085),(count-i)/(rate*.22)):1
          reel[cursor++]=data[start+i]*fade
          reel[cursor++]=right[start+i]*fade
        }
      }
      data=reel
    }
    if(trial){
      const cut=13*rate,back=cut+trialHold*rate
      data.copyWithin(back,cut)
      data.fill(0,cut,back)
      for(let i=0;i<480;i++){
        data[cut-1-i]*=i/480
        data[back+i]*=i/480
      }
    }
    const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),chunks=[]
    for(let i=0;i<bytes.length;i+=32766)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+32766))))
    return chunks.join('')
  },{cuts,performance,tour,times,intro,soundDemo,trial,trialHold,silver,directorsCut})
  return Buffer.from(result,'base64')
}
async function readmePreview(){
  const {page,step,errors}=await setup(false,{width:1280,height:720})
  await page.addStyleTag({content:'main > :not(#stage){display:none!important}'})
  const {offset,cues}=times.parcel
  // End in the pause after "Who should handle this one?", before the first answer.
  const frames=2*Math.round((offset+cues[0][1]+.54)*fps/2)
  const end=frames/fps
  assert(end<offset+cues[1][0])
  const dir='output/readme'
  mkdirSync(dir,{recursive:true})
  const width=608,pageHeight=342,images=[],delay=[]
  for(let i=0;i<frames;i++){
    await step(i===0?0:1/fps)
    const frame=await page.screenshot({path:`${dir}/${i}.jpg`,quality:96,timeout:90000})
    if(i%2===0){
      images.push(await sharp(frame).resize(width,pageHeight).raw().toBuffer())
      delay.push(Math.round((i+2)*1000/fps)-Math.round(i*1000/fps))
    }
  }
  assert.equal(await page.getAttribute('body','data-shot'),'parcel')
  assert.deepEqual(errors,[])
  const audio=await renderAudio(page,[['story',0,end]])
  execFileSync(ffmpeg.path,['-v','error','-y','-framerate',String(fps),'-i',`${dir}/%d.jpg`,
    '-f','f32le','-ar','24000','-ac','1','-i','-','-t',String(end),'-af',`afade=t=out:st=${end-.36}:d=0.36`,
    '-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-pix_fmt','yuv420p',
    '-c:v','libx264','-preset','slow','-crf','21','-maxrate','2800k','-bufsize','4000k','-c:a','aac','-b:a','128k',
    '-movflags','+faststart',`${dir}/opening.mp4`],{input:audio})
  const raw={width,pageHeight,height:pageHeight*images.length,channels:3}
  await sharp(Buffer.concat(images),{raw}).webp({quality:47,effort:6,loop:0,delay}).toFile(`${dir}/opening.webp`)
  for(let i=0;i<frames;i++)unlinkSync(`${dir}/${i}.jpg`)
  console.log(`README preview: ${frames} frames, ${end}s`)
}
async function film(){
  const {page,step,press,errors,launch,quietLaunch}=await setup(false)
  const name=directorsCut?'directors-cut':silver?'silver':music?'music':soundDemo?'mute':captions?'captions':opening?'opening':later?'later':decision?'decision':spacing?'spacing':controls?'controls':lights?'lights':trial?'trial':sip?'sip':bridge?'bridge':desk?'desk':receipts?'receipts':finale?'finale':highlights?'highlights':season?'season':ending?'ending':'journey'
  const dir=`output/${name}-frames`
  mkdirSync(dir,{recursive:true})
  let n=0
  const cuts=[]
  if(captions)await page.keyboard.press('m')
  const unmuteFrame=5*fps
  if(controls||soundDemo||silver){
    const audible=soundDemo?3.5:2.625
    while(n<fps*audible)writeFileSync(`${dir}/${n++}.jpg`,launch)
    if(soundDemo)while(n<fps*(audible+1))writeFileSync(`${dir}/${n++}.jpg`,quietLaunch)
  }
  const intro=n/fps
  for(const [track,start,seconds] of excerpts){
    const id=track==='credits-b'?'credits':track
    const frames=Math.round(fps*seconds)
    console.log(`Rendering ${track}: ${frames} frames from ${n}`)
    if(track==='credits-b'){
      await press('#prev')
      await press('#prev')
      await press('#actions button:last-child')
    }
    if(id==='exploreDesk'||id==='chooseModel'){
      await step(.07)
      assert.equal(await page.locator('#next.waiting').count(),1)
    }else if(id!=='story'){
      const index=tour.findIndex(e=>e.id===id)
      const current=await page.getAttribute('body','data-shot')
      let from=tour.findIndex(e=>e.id===current)
      if(id==='holiday')await page.keyboard.press('End')
      else{
        if(from>index){await page.keyboard.press('Home');from=0}
        for(let j=from;j<index;j++){
          if(tour[j].id==='blind')await press('#actions button:first-child')
          else await page.keyboard.press('ArrowRight')
        }
      }
      assert.equal(await page.getAttribute('body','data-shot'),id)
    }
    if(['blind','names'].includes(id)){
      for(const letter of ['A','B'])await page.frameLocator(`iframe[title$="${letter}"]`).locator('canvas').first().waitFor()
    }
    if(directorsCut&&id==='credits')await page.evaluate(letter=>{
      const label=document.createElement('strong')
      label.textContent=`VOTE ${letter}`
      label.style.cssText='position:fixed;top:18px;left:50%;transform:translateX(-50%);padding:6px 18px;background:#ffdf99;color:#361610;border-radius:6px;letter-spacing:2px;z-index:10'
      label.id='review-vote'
      document.body.append(label)
    },track==='credits'?'A':'B')
    const continuous=id==='story'||id==='cocoa'
    let landing=id==='story'?0:tour.findIndex(e=>e.id===id)
    const offset=times[id]?.offset??0
    for(let i=0;i<frames;i++){
      if(soundDemo&&id==='globe'&&i===unmuteFrame)await press('#mute')
      if(controls&&id==='globe'){
        if(i===36){await page.mouse.move(485,243);await page.mouse.down()}
        if(i>=37&&i<=61)await page.mouse.move(485+30*(1-Math.cos((i-36)*Math.PI/25)),243)
        if(i===61)await page.mouse.up()
      }
      if(id==='exploreDesk'){
        if(i===fps*2)await press('#actions button:first-child')
        if(i===fps*4)await press('#actions button:last-child')
      }
      if(id==='exploreDesk'||id==='chooseModel'||id==='benchmark')await page.locator('#next').evaluate((el,i)=>{
        for(const pulse of el.getAnimations()){pulse.pause();pulse.currentTime=i*1000/24}
      },i)
      if(trial){
        const frame=i-13*fps
        if(frame===0)await press('article:first-child .expand')
        if(frame>=0&&frame<=10)await page.locator('.open').evaluate((el,frame)=>{
          for(const motion of el.getAnimations()){
            motion.pause()
            motion.currentTime=frame*1000/24
          }
        },frame)
        if(frame===3*fps)await press('.open .other')
        if(frame===trialHold*fps)await press('.open .back')
      }
      await step(i===0?start:1/fps)
      if(continuous&&i/fps+offset>=times[tour[landing+1].id].offset){
        if(['task','effort'].includes(tour[landing].id)){
          const at=times[tour[landing+1].id].offset
          await press('#next')
          await step(i/fps+offset-at)
        }
        landing++
        await step(0)
        assert.equal(await page.getAttribute('body','data-shot'),tour[landing].id)
        console.log(`Frame ${n}: ${tour[landing].id}`)
      }
      await page.screenshot({path:`${dir}/${n}.jpg`,quality:94,timeout:90000})
      n++
    }
    if(continuous)assert.equal(tour[landing].id,'stadium')
    if(directorsCut&&id==='credits')await page.locator('#review-vote').evaluate(el=>el.remove())
    cuts.push([track,start,frames/fps])
  }
  const audio=captions?Buffer.alloc(n*24000/fps*4):await renderAudio(page,cuts,intro)
  const channels=silver||directorsCut?2:1
  assert.equal(audio.length,n*24000/fps*4*channels)
  assert.deepEqual(errors,[])
  writeFileSync(`${dir}/audio.f32`,audio)
  execFileSync(ffmpeg.path,['-v','error','-y','-framerate',String(fps),'-i',`${dir}/%d.jpg`,'-f','f32le','-ar','24000','-ac',String(channels),'-i',`${dir}/audio.f32`,
    ...music?['-af',`afade=t=in:d=0.04,afade=t=out:st=${n/fps-.24}:d=0.24`]:[],
    '-t',String(n/fps),'-c:v','libx264','-crf',ending?'17':'21',...ending?[]:['-maxrate','2350k','-bufsize','3600k'],
    '-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart',`output/${name}.mp4`])
  const sound=execFileSync(ffmpeg.path,['-v','error','-i',`output/${name}.mp4`,'-vn','-f','s16le','-ar','24000','-ac','1','-'],{maxBuffer:12*1024*1024})
  assert(Math.abs(sound.length/48000-n/fps)<.05,'AAC and picture must finish together')
  for(let i=0;i<n;i++)unlinkSync(`${dir}/${i}.jpg`)
  unlinkSync(`${dir}/audio.f32`)
  console.log('encoded',n,'frames')
}
async function audienceReview(){
  const project='a-very-fusion-christmas'
  const site=`https://jfhelin.github.io/${project}/`
  const counter='https://copilot-ledger.goatcounter.com/count'
  const expected=[{p:`/${project}`},...['started','chapter-01-finished','chapter-02-finished','finished']
    .map(event=>({p:`${project}/${event}`,e:'1'}))]
  const context=await browser.newContext({viewport:{width:640,height:480},serviceWorkers:'block'})
  const hits=[],errors=[]
  let fail,blocked=false
  // Serve only the built files, even when pretending to be the official site.
  await context.route('**/*',async route=>{
    const request=route.request()
    const target=new URL(request.url())
    if(target.origin+target.pathname===counter){
      const headers=await request.allHeaders()
      if(headers.referer||headers.cookie||request.method()!=='GET')errors.push('Unexpected count headers or method')
      hits.push(Object.fromEntries(target.searchParams))
      return blocked?route.abort():route.fulfill({status:204})
    }
    const file=target.pathname.split('/').slice(2).join('/')+(target.pathname.endsWith('/')?'index.html':'')
    if(file===fail)return route.abort()
    return route.fulfill({path:`dist/${project}/${file}`})
  })
  const page=await context.newPage()
  await controlledClock(page)
  await page.addInitScript(counter=>{
    const send=window.fetch
    window.counts=[]
    window.fetch=(target,options)=>{
      const result=send(target,options)
      if(String(target).startsWith(counter))counts.push(result)
      return result
    }
  },counter)
  const check=async n=>{
    await page.evaluate(async()=>{await Promise.allSettled(counts)})
    assert.deepEqual(hits,expected.slice(0,n))
  }
  fail='src/player.js'
  await page.goto(site)
  await check(0) // WebDriver, including normal reviews of the live site.
  await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{value:false}))
  for(const base of [`http://localhost:8250/${project}/`,site.replace('jfhelin','fork'),site.replace(project,'other'),site+'?window=1']){
    await page.goto(base)
    await check(0)
  }
  await page.evaluate(site=>new Promise(resolve=>{
    const frame=document.createElement('iframe')
    frame.onload=resolve
    frame.src=site
    document.body.append(frame)
  }),site)
  await page.frames()[1].evaluate(async()=>{await Promise.allSettled(counts)})
  await check(0)
  await page.evaluate(()=>window.name='fusion-notes')
  await page.goto(site)
  await check(0)
  await page.evaluate(()=>window.name='')
  await page.goto(`${site}index.html?private=1#ignored`)
  await check(1)
  fail='audio/story.wav'
  hits.length=0
  await page.goto(site)
  await page.waitForSelector('#play:enabled',{state:'attached'})
  await page.keyboard.press('Space')
  await page.waitForSelector('#loading:text-matches("Audio failed")',{state:'attached'})
  await check(1)
  fail=null
  page.on('pageerror',e=>errors.push(e.message))
  const key=k=>page.keyboard.press(k)
  const finish=async (id,before,track=id)=>{
    assert.equal(await page.getAttribute('body','data-shot'),id)
    await page.evaluate(async duration=>{
      const {clock}=await import('./src/sound.js')
      advance(duration-clock()-.01)
    },durationOf(track))
    assert.equal(await page.getAttribute('body','data-shot'),id)
    if(before)await check(before)
    await page.evaluate(()=>advance(.02))
  }
  for(const mode of ['normal','advanced','skips']){
    const advanced=mode==='advanced'
    blocked=advanced
    hits.length=0
    await page.goto(`${site}${advanced?'index.html':''}?campaign=ignored#private`)
    await page.waitForSelector('#play:enabled',{state:'attached'})
    await check(1)
    if(mode==='skips')await key('Space')
    else await page.click(advanced?'#play-muted':'#play')
    await page.waitForSelector('body[data-shot=globe]',{state:'attached'})
    await check(2)
    if(mode==='skips'){
      await key('ArrowRight') // Skip globe, then skip dispatch on the fast train.
      await finish('parcel')
      await finish('task')
      await key('ArrowRight')
      await key('ArrowRight')
      await finish('elf')
      await finish('choices')
      await key('End')
      await finish('holiday')
      await check(2)
      await key('Home')
    }
    await key('p')
    await page.evaluate(()=>advance(100))
    await key('p')
    for(const {id} of tour){
      if(mode==='skips'&&id==='lights'){
        await key('End')
        await finish('holiday')
        await check(4)
        await key('ArrowLeft')
      }
      if(advanced&&id==='stadium'){
        await key('3')
        await finish('pass')
        await finish('goal')
      }else await finish(id,{parcel:2,choices:3,holiday:4}[id],advanced&&id==='credits'?'credits-b':id)
      if(id==='parcel')await check(3)
      if(id==='task')await key(advanced?'2':'1')
      if(id==='choices')await check(4)
      if(id==='effort'||id==='benchmark')await key('ArrowRight')
      if(id==='blind')await key(advanced?'2':'1')
      if(id==='lights')await check(4)
    }
    await check(5)
    await key('r')
    await finish('holiday')
    await key('Home')
    await finish('globe')
    await finish('parcel')
    await check(5)
  }
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Audience: production only, failed loads, skips, both trains, replay, blocked counts and full playback passed')
}
async function watch(){
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=monitor(page)
  await page.goto(url)
  await page.waitForSelector('#play:enabled',{timeout:90000})
  await page.keyboard.press('Space')
  await page.waitForSelector('footer:not([hidden])')
  await page.evaluate(()=>{
    window.landings=[]
    const label=document.querySelector('#chapter')
    new MutationObserver(()=>landings.push(label.textContent)).observe(label,{childList:true})
  })
  for(const [id,button] of [['task','#next'],['effort','#next'],['blind','#actions button:first-child'],['benchmark','#next']]){
    await page.waitForSelector(`body[data-shot=${id}] #checkpoint:not(:empty)`,{timeout:250000})
    await page.waitForTimeout(1800)
    assert.equal(await page.getAttribute('body','data-shot'),id)
    await page.click(button)
  }
  await page.waitForFunction(()=>document.querySelector('#progress').style.width==='100%',null,{timeout:60000,polling:500})
  assert.deepEqual(errors,[])
  assert.equal(await page.textContent('#title'),'Happy holidays!')
  const chapters=await page.evaluate(()=>landings.map(label=>Number(label.slice(0,2))))
  assert.deepEqual(chapters,tour.slice(1).map(item=>item.chapter))
  await page.screenshot({path:'output/real-end.jpg'})
  console.log(`Automatic playback: ${chapters.length+1} landings, four explicit decisions, local resources only`)
}
async function crossing(mobile){
  const dir=mobile?'portrait':'desktop'
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:960,height:540},hasTouch:mobile,isMobile:mobile})
  const errors=monitor(page)
  await page.addInitScript(()=>{
    window.readings=0
    window.copy=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.duration>5)window.readings++
      return start.apply(this,args)
    }
  })
  await page.goto(url)
  await page.locator('#play').click({timeout:90000})
  await page.waitForSelector('footer:not([hidden])')
  await page.click('#mute')
  await page.evaluate(()=>{
    const caption=document.querySelector('#caption')
    new MutationObserver(()=>{if(caption.textContent)window.copy.push(caption.textContent)}).observe(caption,{childList:true})
  })
  for(const mode of ['automatic','presenter']){
    await page.click('#help')
    await page.click('#chapters button:nth-child(5)')
    let panel
    if(mode==='presenter'){
      const popup=page.waitForEvent('popup')
      await page.keyboard.press('v')
      panel=await popup
    }
    await page.evaluate(()=>{
      window.readings=0
      window.copy=[]
      document.querySelector('#prev').click()
    })
    assert.equal(await page.getAttribute('body','data-shot'),'tunnel')
    const notes=panel&&await panel.textContent('p')
    await page.waitForTimeout(7100)
    await page.screenshot({path:`output/${dir}/crossing-${mode}.jpg`})
    const result=await page.evaluate(()=>[document.body.dataset.shot,document.querySelector('#stage').style.opacity,readings,copy])
    console.log(dir,mode,result)
    assert.deepEqual(result,['stadium','1',1,['Wait… can you hear that?','Boxing Day. One pass. One chance.']])
    if(panel){
      assert.equal(notes,'Wait… can you hear that?')
      assert.match(await panel.textContent('p'),/^Boxing Day/)
    }
    await page.waitForSelector('body[data-shot=blind]',{state:'attached',timeout:18000})
    await panel?.close()
  }
  assert.deepEqual(errors,[])
  await page.close()
}
async function dial(mobile,viewport){
  const {page,step,press,errors}=await setup(mobile,viewport)
  const dir=viewport?'narrow':mobile?'portrait':'desktop'
  mkdirSync(`output/${dir}`,{recursive:true})
  await press('#help')
  await press('#chapters button:nth-child(3)')
  await press('#next')
  await press('#next')
  await step(1.9)
  await page.screenshot({path:`output/${dir}/dial-after.jpg`,quality:95})
  await press('#mute')
  const width=mobile?234:400,height=mobile?506:225,cols=3
  const tiles=[]
  for(const [i,name] of ['Standard','High','Max'].entries()){
    await press(`#actions button:nth-child(${i+3})`)
    await press('#replay')
    let last=0
    for(const t of [.35,1.9,3.27]){
      await step(t-last)
      last=t
      if(t===1.9)await page.screenshot({path:`output/${dir}/dial-${name}.jpg`,quality:95})
      const input=await sharp(await page.screenshot()).resize(width,height).toBuffer()
      tiles.push({input,left:tiles.length%cols*width,top:i*height})
    }
    await step(durationOf('effort')-last+.1)
    assert.match(await page.textContent('#labels'),new RegExp(`Effort: ${name}`))
    await page.screenshot({path:`output/${dir}/junction-${name}.jpg`,quality:95})
  }
  // Track the red grip in the hero close-up, including a full throw each way.
  if(!viewport){
    await press('#replay')
    await step(1.9)
    const grip=async()=>{
      const clip=mobile?{x:94,y:301,width:200,height:180}:{x:470,y:114,width:210,height:180}
      const pixels=await sharp(await page.screenshot({clip})).removeAlpha().raw().toBuffer()
      let x=0,y=0,n=0
      for(let i=0;i<pixels.length;i+=3){
        if(pixels[i]<140||pixels[i+1]>45||pixels[i+2]>60)continue
        x+=i/3%clip.width
        y+=Math.floor(i/3/clip.width)
        n++
      }
      assert(n>200,'red grip is visible')
      return [x/n,y/n]
    }
    const [right,low]=await grip()
    await press('#actions button:nth-child(3)')
    await step(.37)
    const [middle,high]=await grip()
    await step(.4)
    const [left,settled]=await grip()
    assert(left+40<middle&&middle+40<right&&high+70<low&&Math.abs(settled-low)<10,
      `grip should travel over High: ${right},${low} → ${middle},${high} → ${left},${settled}`)
    await press('#actions button:nth-child(5)')
    await step(.37)
    assert(Math.abs((await grip())[1]-high)<8)
    await step(.4)
    assert(Math.abs((await grip())[0]-right)<8)
  }
  await sharp({create:{width:cols*width,height:height*3,channels:3,background:'black'}})
    .composite(tiles).jpeg({quality:94}).toFile(`output/dial-${dir}.jpg`)
  assert.deepEqual(errors,[])
  await page.close()
}
async function cameraSheet(mobile,id){
  const {page,step,press,errors}=await setup(mobile)
  const dir=mobile?'portrait':'desktop'
  await press('#help')
  if(id==='cocoa'){
    await press('#chapters button:nth-child(5)')
    await press('#prev')
    await press('#prev')
  }else{
    await press('#chapters button:nth-child(8)')
    await press('#mute')
  }
  assert.equal(await page.getAttribute('body','data-shot'),id)
  const width=mobile?230:360,height=mobile?498:203,cols=id==='cocoa'?5:4
  const tiles=[]
  const selected=()=>page.locator('#actions button[aria-pressed=true]').textContent()
  let last=0
  for(const t of shots[id]){
    await step(t-last)
    last=t
    if(id==='lights'&&[1.5,4.5,7.5].includes(t))
      assert.equal(await selected(),t===1.5?'Standard':t===4.5?'High':'Max')
    const input=await sharp(await page.screenshot()).resize(width,height).toBuffer()
    tiles.push({input,left:tiles.length%cols*width,top:Math.floor(tiles.length/cols)*height})
  }
  await sharp({create:{width:cols*width,height:height*Math.ceil(tiles.length/cols),channels:3,background:'black'}})
    .composite(tiles).jpeg({quality:94}).toFile(`output/${id==='cocoa'?'sip':'lights'}-${dir}.jpg`)
  if(id==='lights'){
    assert.equal(await page.locator('#actions button').count(),0)
    await press('#replay')
    await step(.45)
    assert.equal(await page.textContent('#caption'),'One last turn of the dial.')
    assert.equal(await selected(),'Standard')
    await press('#actions button:last-child')
    await step(3.5)
    assert.equal(await selected(),'Max','manual selection must survive the automatic High cue')
    await page.keyboard.press('2')
    await step(3)
    assert.equal(await selected(),'High','automatic Max must not override keyboard input')
    if(!mobile){
      const {x,y,width}=await page.locator('#actions').boundingBox()
      await page.mouse.move(x+width*.5,y+width*.31)
      await page.mouse.down()
      await page.mouse.move(x+width*.29,y+width*.61,{steps:4})
      await page.mouse.up()
      assert.equal(await selected(),'Standard')
    }
    await page.keyboard.press('p')
    const still=await page.locator('#progress').getAttribute('style')
    await step(12)
    assert.equal(await page.locator('#progress').getAttribute('style'),still)
    await page.keyboard.press('p')
    await step(6)
    assert.equal(await page.locator('#actions button').count(),0,'remove the dial for the sip')
    await step(4.2)
    assert.equal(await page.getAttribute('body','data-shot'),'holiday')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  if(process.argv.includes('--audience'))await audienceReview()
  else if(process.argv.includes('--score-check'))await checkScore()
  else if(process.argv.includes('--window'))await windowReview()
  else if(process.argv.includes('--tilt'))await tiltReview()
  else if(soundCheck){
    await checkSound(browser,true,false,['muted','restore','quick','during','waited'])
    const blocked=await chromium.launch({args:['--autoplay-policy=document-user-activation-required']})
    try{
      await checkSound(blocked,false,true,['muted','restore','quick','before','during'])
    }finally{await blocked.close()}
  }else if(process.argv.includes('--cc-layout')){
    for(const [w,h] of [[960,540],[390,844],[320,568],[812,375]])await captionReview(w,h)
  }
  else if(process.argv.includes('--stops')){
    await stops(false)
    await stops(true)
    await stops(true,{width:320,height:568})
  }
  else if(process.argv.includes('--menu')){
    await preplayMenuReview()
    await menuReview(false,{width:1080,height:660})
    await menuReview(true,{width:390,height:844})
    await menuReview(true,{width:320,height:568})
  }
  else if(process.argv.includes('--transport')){
    await transportReview(false)
    await transportReview(true)
    await transportReview(true,{width:320,height:568})
  }
  else if(process.argv.includes('--dial')){await dial(false);await dial(true);await dial(true,{width:320,height:568})}
  else if(process.argv.includes('--cocoa')||process.argv.includes('--sweep')){
    for(const mobile of [false,true])await cameraSheet(mobile,process.argv.includes('--cocoa')?'cocoa':'lights')
  }
  else if(process.argv.includes('--crossing')){await crossing(false);await crossing(true)}
  else if(process.argv.includes('--watch'))await watch()
  else if(process.argv.includes('--readme'))await readmePreview()
  else if(clip)await film()
  else {await review(false);await review(true)}
}finally{await browser.close()}
