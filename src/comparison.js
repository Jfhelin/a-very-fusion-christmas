const demos=document.getElementById('demos')
const identities=['Claude Sonnet 5.5','Fusion High']
const labels=['A','B']
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let resizing
export function invite(cues,t){
  const offset=t-cues[1][0]
  const pulse=offset>0&&offset<1.65?Math.sin(Math.PI*offset/1.65)**2:0
  demos.style.setProperty('--pulse',pulse)
}

function element(parent,name,text=''){
  const node=document.createElement(name)
  node.textContent=text
  parent.append(node)
  return node
}
export function compare(entry,state,onExpand){
  const {id}=entry
  const active=id==='blind'||id==='names'
  demos.hidden=!active
  demos.className=id
  if(!active){
    resizing?.disconnect()
    demos.replaceChildren()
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
  demos.firstChild.textContent=id==='blind'?'Same prompt · two working simulators':`${choice}The two builds`
  demos.lastChild.textContent=id==='names'&&state.vote?'Your choice stands.':''
  demos.querySelectorAll('article').forEach((panel,i)=>{
    panel.className=state.vote===labels[i]?'picked':''
    const button=panel.querySelector('button')
    button.textContent=id==='blind'?`Try ${labels[i]} full size`:`${labels[i]}   /   ${identities[i]}`
    panel.querySelector('iframe').tabIndex=-1
  })
}
