// Frozen 14 December results. Cost and active minutes average across the entire AA index.
const index=[
  {agent:'GitHub Copilot',model:'Fusion Max',label:'Fusion Max',
    score:60.1,cost:4.13,minutes:29.8,terminal:71.21,frontier:45.78,atlas:63.44},
  {agent:'Antigravity CLI',model:'Gemini 4 Neon Xhigh',label:'Neon Xhigh',
    score:58.6,cost:6.86,minutes:30.5,terminal:65.15,frontier:43.03,atlas:67.74},
  {agent:'Claude Code',model:'Fable 5.2 Xhigh (default fallback)',label:'Fable 5.2 Xhigh',
    score:58.5,cost:15.47,minutes:53.3,terminal:64.14,frontier:49.18,atlas:62.10},
  {agent:'Devin Fusion CLI',model:'Opus 5.5 Max + GPT-6 Luna High',label:'Devin Fusion CLI',short:'Opus + Luna',
    score:58.4,cost:8.75,minutes:54.9,terminal:62.63,frontier:44.30,atlas:68.28},
  {agent:'Claude Code',model:'Fable 5.2 High (default fallback)',label:'Fable 5.2 High',
    score:58.2,cost:7.51,minutes:31.3,terminal:64.14,frontier:48.74,atlas:61.83}
]
// Separate official full-run results, not AA component metrics.
const terminal=[
  {agent:'GitHub Copilot',model:'Fusion Max',score:'71.2% ±2.9',cost:1987.33},
  {agent:'Codex',model:'GPT-6.3 Astra Max',score:'68.2% ±2.1',cost:1653.02},
  {agent:'Claude Code',model:'Opus 5.5 Max',score:'65.8% ±3.1',cost:4718.65},
  {agent:'Claude Code',model:'Fable 5.2 Max',score:'65.8% ±2.8',cost:16492.76}
]
const questions={
  terminal:'Can it complete tasks in a terminal?',
  frontier:'Can it make changes across a repository?',
  atlas:'Can it answer questions about existing code?'
}
const fusion=index[0]
export const scores=[terminal[0].score.split(' ')[0],`${fusion.score} points`]
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const chart=document.getElementById('benchmark')
const maximum=Math.max(...index.map(row=>row.cost))
const bars=index.map(({score,cost,label,short})=>{
  const item=document.createElement('li')
  const name=document.createElement('span'),track=document.createElement('div')
  const fill=document.createElement('i'),price=document.createElement('strong')
  name.textContent=short??label
  price.textContent=usd.format(cost)
  fill.style.width=`${100*cost/maximum}%`
  track.append(fill)
  item.append(name,track,price)
  item.title=`${score} points`
  chart.querySelector('ol').append(item)
  return fill
})
for(const [id,rows] of [['index-scores',index],['terminal-scores',terminal]]){
  const table=document.getElementById(id).tBodies[0]
  for(const {agent,model,score,cost,minutes} of rows){
    const row=table.insertRow(),cell=row.insertCell()
    const title=document.createElement('strong')
    title.textContent=agent
    cell.append(title,' ',model)
    if(rows===index&&table.rows.length===1){
      title.prepend('★ #1 ')
      const holly=document.createElement('i')
      holly.setAttribute('aria-hidden','true')
      cell.append(holly)
    }
    row.insertCell().textContent=score
    row.insertCell().textContent=usd.format(cost)
    if(rows===index)row.insertCell().textContent=minutes.toFixed(1)
  }
}
const tabs=[...document.querySelectorAll('#results [role=tab]')]
const plot=document.getElementById('plot')
const info=document.getElementById('point-info')
const dialog=document.getElementById('results')
const x=cost=>`${(cost-3)/13*100}%`
const y=score=>`${(60.5-score)/2.5*100}%`
for(const value of [3,6,9,12,16]){
  const tick=document.createElement('span')
  tick.textContent=`$${value}`
  tick.style.left=x(value)
  tick.className='x'
  plot.append(tick)
}
for(const score of [58,58.5,59,59.5,60,60.5]){
  const tick=document.createElement('span')
  tick.textContent=score.toFixed(1)
  tick.style.top=y(score)
  tick.className='y'
  plot.append(tick)
}
const points=index.map((entry,i)=>{
  const point=document.createElement('button')
  const name=`${entry.agent} · ${entry.model}`
  const metrics=`${entry.score} points · ${usd.format(entry.cost)} · ${entry.minutes.toFixed(1)} active min/task`
  point.style.left=x(entry.cost)
  point.style.top=y(entry.score)
  point.dataset.label=entry.label
  point.setAttribute('aria-label',`${name}, ${metrics}`)
  point.textContent=i?'':'★'
  point.onclick=event=>{
    for(const other of points)other.setAttribute('aria-pressed',String(point===other))
    const title=document.createElement('strong')
    title.textContent=name
    info.replaceChildren(title,metrics)
    if(event.isTrusted&&info.getBoundingClientRect().bottom>dialog.getBoundingClientRect().bottom){
      info.scrollIntoView({block:'nearest'})
    }
  }
  point.onkeydown=event=>{
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key]
    if(!step)return
    event.preventDefault()
    const next=points[(i+step+points.length)%points.length]
    next.focus()
    next.click()
    info.scrollIntoView({block:'nearest'})
  }
  plot.append(point)
  return point
})
function select(tab){
  for(const button of tabs){
    button.tabIndex=button===tab?0:-1
    button.setAttribute('aria-selected',String(button===tab))
  }
  document.getElementById('component').setAttribute('aria-labelledby',tab.id)
  const key=tab.id
  const order=[...index].sort((a,b)=>b[key]-a[key])
  const rank=entry=>order.findIndex(other=>other[key]===entry[key])+1
  const rival=order.find(entry=>entry!==fusion)
  const gap=Math.abs(fusion[key]-rival[key]).toFixed(2)
  const position=['first','second','third','fourth','fifth'][rank(fusion)-1]
  const direction=fusion[key]>rival[key]?'ahead of':'behind'
  const question=document.createElement('strong')
  question.textContent=questions[key]
  document.getElementById('takeaway').replaceChildren(question,
    ` Fusion Max ranked ${position} at ${fusion[key].toFixed(2)}%, ${gap} percentage points ${direction} ${rival.label}.`)
  const list=document.getElementById('component-scores')
  list.replaceChildren()
  for(const entry of order){
    const row=document.createElement('li')
    row.value=rank(entry)
    if(entry===fusion)row.className='fusion'
    const label=document.createElement('span'),track=document.createElement('div')
    const bar=document.createElement('i'),score=document.createElement('strong')
    label.textContent=`${row.value}. ${entry.label}`
    label.title=`${entry.agent} · ${entry.model}`
    bar.style.width=`${entry[key]}%`
    track.append(bar)
    score.textContent=entry[key].toFixed(2)+'%'
    row.append(label,track,score)
    list.append(row)
  }
  const comparison=document.getElementById('comparison')
  const lead=document.createElement('strong')
  lead.textContent='Across the full index'
  const average=row=>`${usd.format(row.cost)} and ${row.minutes.toFixed(1)} active minutes`
  comparison.replaceChildren(lead,`, ${rival.label} averaged ${average(rival)} per task versus ${average(fusion)} for Fusion Max.`)
  points.forEach((point,i)=>point.classList.toggle('rival',index[i]===rival))
  points[0].click()
  if(dialog.open&&document.getElementById('component').getBoundingClientRect().bottom>dialog.getBoundingClientRect().bottom){
    document.getElementById('breakdown').scrollIntoView({block:'start'})
  }
}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>select(tab)
  tab.onkeydown=e=>{
    const target={ArrowRight:i+1,ArrowLeft:i+tabs.length-1,Home:0,End:tabs.length-1}[e.key]
    if(target===undefined)return
    e.preventDefault()
    const next=tabs[target%tabs.length]
    select(next)
    next.focus()
  }
})
select(tabs[0])
export function costs(t,entry){
  const hold=entry.cues[0][1]
  chart.style.opacity=Math.min(1,t/.38)
  chart.classList.toggle('highlight',t>=hold)
  const k=Math.min(1,Math.max(0,(t-.41)/1.36))
  bars.forEach(bar=>{
    bar.style.transform=`scaleX(${k*k*(3-2*k)})`
  })
}
