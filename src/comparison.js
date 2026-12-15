const demos=document.getElementById('demos')
const identities=['Claude Sonnet 5.5','Fusion High']
const prices=[240,141]
const labels=['A','B']
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let resizing
export function invite(cues,t){
  const offset=t-cues[1][0]
  const pulse=offset>0&&offset<1.65?Math.sin(Math.PI*offset/1.65)**2:0
  demos.style.setProperty('--pulse',pulse)
}
export function highlightStep(cues,t){
  const receipts=demos.querySelector('.receipts')
  const reveal=Math.min(1,Math.max(0,(t-cues[4][0]+.29)/.54))
  const showing=reveal>0
  demos.querySelector('ol').hidden=showing
  demos.firstChild.hidden=showing
  receipts.hidden=!showing
  if(showing){
    receipts.style.transform=`translateY(${(1-reveal)**3*32}px)`
    receipts.style.opacity=1-(1-reveal)**3
    return
  }
  const active=cues.findLastIndex(([a])=>t>=a)-1
  demos.querySelectorAll('li').forEach((item,i)=>item.classList.toggle('active',i===active||t>=cues[3][1]))
}

function element(parent,name,text=''){
  const node=document.createElement(name)
  node.textContent=text
  parent.append(node)
  return node
}
export function compare(entry,state,onExpand){
  const {id}=entry
  const active=['blind','names','credits','sequence'].includes(id)
  demos.hidden=!active
  demos.className=id
  if(!active||id==='sequence'){
    resizing?.disconnect()
    demos.replaceChildren()
    if(!active)return
    element(demos,'small','Option B · Fusion High · Cascade in this run')
    const list=element(demos,'ol')
    for(const [name,role] of [['GPT-6.1 Sol','First draft'],['GPT-6 Luna','Reviewed · requested changes'],['Claude Opus 5.5','Repairs and final version']]){
      const step=element(list,'li')
      element(step,'strong',name)
      element(step,'span',role)
    }
    const receipts=element(demos,'div')
    receipts.className='receipts'
    receipts.hidden=true
    element(receipts,'small','AI credits · this comparison only')
    for(const [i,group] of ['One model','Sol · Luna · Opus'].entries()){
      const ticket=element(receipts,'div')
      element(ticket,'b',group)
      element(ticket,'h3',identities[i].replace('Claude ',''))
      element(ticket,'strong',prices[i])
      element(ticket,'span','credits')
    }
    return
  }
  if(!demos.querySelector('iframe')){
    demos.replaceChildren()
    element(demos,'small')
    const pair=element(demos,'div')
    pair.className='pair'
    function show(panel){
      const previous=pair.querySelector('.open')
      const rect=!previous&&panel.getBoundingClientRect()
      if(previous){
        previous.classList.remove('open')
        previous.querySelector('iframe').tabIndex=-1
        previous.getAnimations().forEach(a=>a.cancel())
      }
      if(!previous||!panel){
        demos.classList.toggle('expanded',!!panel)
        onExpand(!!panel)
      }
      if(!panel){
        previous.querySelector('.expand').focus()
        return
      }
      panel.classList.add('open')
      panel.querySelector('iframe').tabIndex=0
      panel.querySelector('.back').focus()
      if(rect&&!reducedMotion.matches){
        const from=`translate(${rect.left}px,${rect.top}px) scale(${rect.width/innerWidth},${rect.height/innerHeight})`
        panel.animate([{transform:from},{transform:'none'}],{duration:390,easing:'cubic-bezier(.2,.75,.24,1)'})
      }
    }
    resizing=new ResizeObserver(entries=>{
      for(const {target,contentRect:{width,height}} of entries){
        const iframe=target.querySelector('iframe')
        const scale=target.parentNode.classList.contains('open')?1:Math.min(width/1220,height/735)
        if(!scale)continue
        Object.assign(iframe.style,{width:`${width/scale}px`,height:`${height/scale}px`,transform:`scale(${scale})`})
      }
    })
    for(const letter of labels){
      const panel=element(pair,'article')
      const toggle=element(panel,'button')
      toggle.className='expand'
      const bar=element(panel,'section')
      const back=element(bar,'button','← Back to comparison')
      back.className='back'
      back.onclick=()=>show(null)
      element(bar,'strong',letter)
      const other=element(bar,'button','Try the other app')
      other.className='other'
      other.onclick=()=>show(panel.nextElementSibling??panel.previousElementSibling)
      const screen=element(panel,'div')
      const frame=element(screen,'iframe')
      frame.title=`Football simulator ${letter}`
      frame.src=`apps/${letter.toLowerCase()}/`
      frame.tabIndex=-1
      frame.onload=()=>{
        const unavailable=()=>{
          const error=element(screen,'p',`App ${letter} is unavailable. Run npm run build and reload.`)
          error.setAttribute('role','alert')
        }
        const root=frame.contentDocument.querySelector('#root')
        if(!root)return unavailable()
        frame.contentDocument.addEventListener('keydown',event=>{
          if(event.key==='Escape'&&!event.defaultPrevented&&panel.classList.contains('open'))show(null)
        })
        // React's first commit can follow the document load event.
        setTimeout(()=>{if(frame.isConnected&&!root.childElementCount)unavailable()},6000)
      }
      resizing.observe(screen)
      toggle.onclick=()=>show(panel)
      screen.onclick=()=>{if(!panel.classList.contains('open'))show(panel)}
    }
    element(demos,'strong')
  }
  const choice=state.vote?`You picked ${state.vote}. `:''
  demos.firstChild.textContent=id==='blind'?'Same prompt · two working simulators':id==='names'?`${choice}The two builds`:'AI credits · this comparison only'
  demos.lastChild.textContent=id==='credits'?'B used 99 fewer AI credits (41.25% less).':id==='names'&&state.vote?'Your choice stands.':''
  demos.querySelectorAll('article').forEach((panel,i)=>{
    panel.className=state.vote===labels[i]?'picked':''
    const button=panel.querySelector('button')
    button.textContent=id==='blind'?`Try ${labels[i]} full size`:`${labels[i]}   /   ${identities[i]}`+(id==='credits'?` · ${prices[i]}`:'')
    panel.querySelector('iframe').tabIndex=-1
  })
}
