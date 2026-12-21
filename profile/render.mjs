import { mkdir, writeFile } from 'node:fs/promises'
import cfg from './config.json' with { type:'json' }
import { metrics } from './metrics.mjs'
import { portrait } from './portrait.mjs'
import { canvas, esc, wrap } from './svg.mjs'
import * as cards from './cards.mjs'
import { preview } from './page.mjs'

const here = path => new URL(path,import.meta.url)
const data = await metrics(cfg.username)
const face = await portrait(cfg.photo)
if (cfg.stack.length>16 || cfg.projects.length!==4 || Object.keys(cfg.links).length!==4)
  throw new Error('Provide up to 16 tools, four projects and four links in profile/config.json')
await mkdir(here('./cards/'),{recursive:true})

async function draw(id,build,width='100%',url='') {
  let alt
  for (const mode of ['dark','light']) {
    const c = canvas(mode==='dark')
    const card = build(c)
    alt = card.alt
    const svg = await c.svg(card.width,card.height,alt,card.body)
    await writeFile(here(`./cards/${id}-${mode}.svg`),svg)
  }
  const prefix=`profile/cards/${id}`
  const sources=['dark','light'].map(mode=>{
    const theme=`(prefers-color-scheme: ${mode})`
    const src=`${prefix}-${mode}.svg`
    return `<source media="${theme} and (prefers-reduced-motion: reduce)" srcset="${src}#still"><source media="${theme}" srcset="${src}">`
  }).join('')
  const image=`<picture>${sources}<img src="${prefix}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`
  if (!url) return image
  if (!['https:','mailto:'].includes(new URL(url).protocol)) throw new Error('Expected HTTPS or mailto link')
  return `<a href="${esc(url)}">${image}</a>`
}

const rows=[
  [await draw('header',c=>cards.header(c,cfg,face))],
  [await draw('about',c=>cards.about(c,cfg))],
  [await draw('stack',c=>cards.stack(c,cfg))],
  [await draw('stats',c=>cards.stats(c,data),'49%'),await draw('languages',c=>cards.languages(c,data),'49%')],
  [await draw('streak',c=>cards.streak(c,data))],
  [await draw('projects',cards.heading)]
]
for(let i=0;i<4;i+=2) {
  const pair=cfg.projects.slice(i,i+2)
  const height=197+33*Math.max(2,...pair.map(p=>wrap(p.description,41).length))
  rows.push(await Promise.all(pair.map((p,j)=>draw('project-'+(i+j+1),c=>cards.project(c,p,height),'49%',p.url))))
}
rows.push(await Promise.all(Object.entries(cfg.links).map(([name,url],i)=>draw('link-'+(i+1),c=>cards.button(c,name),'23%',url))))
rows.push([await draw('footer',cards.footer)])
const readme=rows.map(row=>`<p align="center">\n${row.join(' ')}\n</p>`).join('\n\n')+'\n'
await writeFile(here('../README.md'),readme)
await writeFile(here('../preview.html'),preview(readme,cfg.username))
console.log('Rendered 16 cards in light and dark mode, README.md and preview.html.')
