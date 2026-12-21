import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { SaxesParser } from 'saxes'
import { proportions, streaks } from './metrics.mjs'
import config from './config.json' with { type:'json' }

const root = new URL('../',import.meta.url)
const files = (await readdir(new URL('profile/cards/',root))).filter(n=>n.endsWith('.svg'))
const md = await readFile(new URL('README.md',root),'utf8')
assert.equal(files.length,32)
assert.equal(md.match(/<picture>/g)?.length,16)
assert.equal(md.match(/<img [^>]* alt="[^"]+">/g)?.length,16)
assert.equal(md.match(/width="100%"/g)?.length,6)
assert.equal(md.match(/width="49%"/g)?.length,6)
assert.equal(md.match(/width="23%"/g)?.length,4)
assert.equal(md.match(/<a href=/g)?.length,8)
assert.equal(md.match(/prefers-reduced-motion: reduce/g)?.length,32)
for(const url of [...config.projects.map(p=>p.url),...Object.values(config.links)])
  assert.ok(md.includes('href="'+url.replaceAll('&','&amp;')+'"'))

let samples=0
for (const file of files) {
  const svg=await readFile(new URL('profile/cards/'+file,root),'utf8')
  assert.ok(md.includes('profile/cards/'+file+'"'),file)
  const parser=new SaxesParser({xmlns:true})
  parser.on('error',e=>{throw new Error(file+': '+e.message)})
  parser.on('opentag',node=>{
    assert.ok(['svg','title','style','g','rect','path','text','circle'].includes(node.local),file)
    for(const name of Object.keys(node.attributes)) assert.doesNotMatch(name,/^(on|href|xlink:href)/i)
  })
  parser.write(svg).close()
  assert.match(svg,/data:font\/woff2;base64,d09GMg/)
  assert.match(svg,/@keyframes/)
  assert.match(svg,/prefers-reduced-motion:reduce/)
  assert.doesNotMatch(svg,/NaN|undefined|@import|url\((?!data:)/)
  if(svg.includes('Sample data')) {
    assert.match(file,/^(stats|languages|streak)-/)
    samples++
  }
}
// Offline previews may use the fixture. Automated refreshes must never publish it.
if (process.env.GITHUB_ACTIONS === 'true') {
  assert.equal(samples, 0, 'Refusing to publish sample metrics. Check the GitHub fetch step.')
} else {
  assert.ok([0,6].includes(samples), 'Sample metrics must cover all three cards in both themes.')
}
const sampleAlts = md.match(/<img [^>]*alt="Sample data · /g) ?? []
assert.equal(sampleAlts.length, samples / 2, 'README and SVG sample labels disagree.')
assert.deepEqual(proportions({}),[])
for(const languages of [{a:1,b:1,c:1},{a:30,b:1,c:7,d:9,e:5,f:4,g:2}]){
  const shares=proportions(languages)
  assert.ok(shares.length<=5)
  assert.equal(shares.reduce((s,d)=>s+d.percent,0),100)
}
const days=[1,1,0,1].map((contributionCount,i)=>({date:'2025-01-0'+(i+1),contributionCount}))
assert.deepEqual(streaks(days),{longest:['2025-01-01','2025-01-02'],current:['2025-01-04']})
assert.equal(streaks(days.slice(0,3)).current.length,0)
console.log(`OK: ${files.length} valid SVGs, ${samples} labelled samples, 16 pictures, 8 links, language and streak checks.`)
