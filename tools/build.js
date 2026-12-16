import {copyFileSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {book, secondBill, tracks} from '../src/book.js'

const site = 'dist/a-very-fusion-christmas'
const times = JSON.parse(readFileSync('audio/times.json'))
for (const item of [...book,secondBill]) {
  const timing = times[item.id]
  if (!timing || timing.cues.length !== (item.first ? timing.lines : item.lines).length)
    throw Error(`Missing or outdated timing for ${item.id}. Run npm run voice.`)
}

rmSync(site, {recursive: true, force: true})
function stage(source, target = source) {
  const file = `${site}/${target}`
  mkdirSync(dirname(file), {recursive: true})
  copyFileSync(source, file)
}
stage('index.html')
stage('media/opening.mp4')
for (const file of globSync('src/*.{js,css}')) stage(file)
stage('audio/times.json')
for (const id of tracks) stage(`audio/${id}.wav`)
for (const app of ['a', 'b']) {
  const root = `apps/${app}`
  stage(`${root}/dist/index.html`, `${root}/index.html`)
  for (const file of globSync('assets/*.{js,css,woff2}', {cwd: `${root}/dist`}))
    stage(`${root}/dist/${file}`, `${root}/${file}`)
}
for (const file of ['three.module.js', 'three.core.js'])
  stage(`node_modules/three/build/${file}`, `vendor/${file}`)
stage('node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js', 'vendor/RoundedBoxGeometry.js')
for (const name of ['three', 'react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/dm-sans', '@fontsource-variable/manrope'])
  stage(`node_modules/${name}/LICENSE`, `licenses/${name.split('/').at(-1)}.txt`)
writeFileSync(`${site}/.nojekyll`, '')
console.log(`Static site: ${site}/`)
