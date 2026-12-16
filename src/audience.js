const project='a-very-fusion-christmas'
const production=location.origin==='https://jfhelin.github.io'&&
  [`/${project}/`,`/${project}/index.html`].includes(location.pathname)

if(production&&new URLSearchParams(location.search).get('window')!=='1'&&
  window===window.top&&window.name!=='fusion-notes'&&!navigator.webdriver){
  const sent=new Set()
  function count(event){
    const path=event?`${project}/${event}`:`/${project}`
    if(sent.has(path))return
    sent.add(path)
    const query=new URLSearchParams({p:path})
    if(event)query.set('e','1')
    fetch(`https://copilot-ledger.goatcounter.com/count?${query}`,{
      mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true
    }).catch(()=>console.debug('Story count unavailable'))
  }

  // Independent of WebGL, the player module graph and audio preparation.
  count()
  window.addEventListener('story-start',({detail:book})=>{
    count('started')
    const tour=book.filter(item=>!['pass','goal'].includes(item.id))
    const milestones=[
      ['chapter-01-finished',tour.filter(item=>item.chapter===1)],
      ['chapter-02-finished',tour.filter(item=>item.chapter===2)],
      ['finished',tour]
    ]
    const completed=new Set()
    window.addEventListener('landing-end',({detail:id})=>{
      // The optional pass replay ends with its own version of the stadium goal.
      completed.add(id==='goal'?'stadium':id)
      for(const [event,scenes] of milestones){
        if(id===scenes.at(-1).id&&scenes.every(item=>completed.has(item.id)))count(event)
      }
    })
  },{once:true})
}
