import {names,prices,question} from './takes.js'
import {signTurn} from './sound.js'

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
  ['credits',6,'The bill for this pair',[
    ...prices.map(text=>[text,.4]),
    'That’s ninety nine fewer, or forty one point two five percent, in this comparison.'
  ]],
  ['sequence',6,'Cascade on High · Option B',[
    'Here’s Cascade in action, with Fusion set to High.',
    'G P T six point one Sol wrote the first draft.',
    ['G P T six Luna reviewed it and requested changes.',.76],
    ['Claude Opus five point five made the fixes and finished the job.',1.85],
    [question,.49],
    'This time, yes.',
    'What matters is how much work each model does, and what that work costs.'
  ],.54],
  ['season',7,'One match doesn’t make a season',[
    ['One match doesn’t make a season.',1.71],
    'Fusion Max topped both leaderboards.'
  ],2.34],
  ['benchmark',7,'Average API cost per task',[
    'And on the broader test, it cost the least per task among the top five.'
  ],3.9],
  ['lights',8,'The last lever',[
    ['One last lever.',1.24],
    'You choose the effort. GitHub Copilot Fusion chooses the workflow and the right model for each step.'
  ],3.39],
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
export const tracks=['story','detour',...ending.slice(1).map(entry=>entry.id)]
