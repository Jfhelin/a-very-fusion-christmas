import {names,prices,reactions} from './takes.js'
import {signTurn,sipTail} from './sound.js'

export const production={asOf:'14 Dec 2026 · 21:05 CET',usd:'$99',credits:'9,900 AI credits'}

// First spoken cue and lead-in for each landing in the continuous approved mix.
export const story=[
  ['globe',1,'Christmas Eve','eve',1.42],
  ['parcel',1,'One last decision','who',.27],
  ['task',2,'Rename userName to userEmail','rename',.42],
  ['dispatch',2,'Update the docs','send',.34],
  ['elf',2,'Build a football simulator','sim',.33],
  ['choices',2,'Another model just arrived','scale',.38],
  ['under',3,'Inside the dispatch desk','question',.43],
  ['gauges',3,'Four signals, read together','classify',.17],
  ['effort',3,'Choosing a workflow and models','effort',.21],
  ['single',4,'Single','single',.22],
  ['cascade',4,'Cascade','cascade',.39],
  ['critique',4,'Critique','critique',.38],
  ['switches',4,'Back to the queue','back',.45],
  ['cocoa',4,'Hot chocolate','cocoa',.52],
  ['tunnel',4,'Next stop: Boxing Day','tunnel',.66]
].map(([id,chapter,title,first,lead])=>({id,chapter,title,first,lead}))

const bill=vote=>[[reactions[vote],.64],...prices.map(text=>[text,.4])]
export const secondBill={id:'credits-b',lines:bill('B'),tail:2}
export const ending=[
  ['stadium',5,'Boxing Day',[
    ['Boxing Day. One pass. One chance.',3.86],
    'And it’s in!'
  ],.96],
  ['pass',5,'Freeze the pass',[
    'Freeze it there. At first contact, the red striker is level with the second last defender.',
    'A moment later, he looks offside. But that’s not when the pass was made.'
  ],2.35],
  ['goal',5,'Play on',[
    'Play on. And there it is! One nil.'
  ],2.36],
  ['blind',6,'The blind trial',[
    'Same prompt. Two working football simulators.',
    'Select either one to open it full size and try it yourself.',
    'Change the formation. Replay a goal.',
    'Then come back and tell me which one you’d keep.'
  ],3.6],
  ['names',6,'Who built each one?',[[names[0],.4],[names[1],.18]],1.2],
  ['credits',6,'The bill for this pair',bill('A'),secondBill.tail],
  ['sequence',6,'Cascade on High · Option B',[
    'Remember that ribbon? Here’s where it went.',
    'G P T six point one Sol wrote the first draft.',
    ['G P T six Luna reviewed it and requested changes.',.76],
    ['Claude Opus five point five made the fixes and finished the job.',.75],
    'It’s not how many models you use. It’s how much work each one does, and what that work costs.'
  ],.54],
  ['season',7,'One match doesn’t make a season',[
    ['One match doesn’t make a season.',1.71],
    'Fusion Max topped both leaderboards.'
  ],2.34],
  ['benchmark',7,'Average API cost per task',[
    'And on the broader test, it cost the least per task among the top five.'
  ],3.9],
  ['lights',8,'One last turn',[
    ['One last turn of the dial.',1.22],
    ['You choose the effort. GitHub Copilot Fusion chooses the workflow and the models.',1.08],
    ['And the last parcel is on its way.',1.22]
  ],sipTail],
  ['holiday',8,'A Christmas confession',[
    ['And now, a Christmas confession.',.6],
    'I built this in the GitHub Copilot app.',
    'I picked G P T six point three Astra myself.',
    ['Not Fusion.',.59],
    'I wanted to see how Astra handled 3D animation and audio production.',
    ['With GitHub Copilot, the choice is still yours.',signTurn.greeting],
    ['Happy holidays!',.34]
  ],3.57]
].map(([id,chapter,title,words,tail=1.1])=>({
  id,chapter,title,lines:words.map(line=>typeof line==='string'?[line,.36]:line),tail
}))
export const book=[...story,...ending]
// The stadium is part of the continuous story master; the remaining clips play individually.
export const tracks=['story','detour',...ending.slice(1).map(entry=>entry.id),secondBill.id]
