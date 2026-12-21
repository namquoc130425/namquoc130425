import { readFile } from 'node:fs/promises'
import subsetFont from 'subset-font'
import * as icons from 'simple-icons'

const font = await readFile(new URL('../node_modules/@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf', import.meta.url))
const fonts = new Map()
export const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const repeat = (n, draw) => Array.from({ length:n }, (_, i) => draw(i)).join('')
export const anim = (delay, kind='pop') => ` class="${kind}" style="animation-delay:${Math.round(delay)}ms"`
export const group = (s, delay, kind) => `<g${anim(delay, kind)}>${s}</g>`
export const rect = (x,y,w,h,c,r=3,attrs='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${attrs}/>`
export const sq = (x,y,n,c,delay,kind,r=3) => rect(x,y,n,n,c,r,delay == null ? '' : anim(delay,kind))
export const path = (d,stroke,width=2) => `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
export function wrap(value, width) {
  const lines = ['']
  for (let word of value.trim().split(/\s+/)) {
    if (lines.at(-1).length + word.length + 1 > width && lines.at(-1)) lines.push('')
    while (word.length > width) {
      lines[lines.length-1] = word.slice(0,width)
      word = word.slice(width)
      lines.push('')
    }
    lines[lines.length-1] = (lines.at(-1) + ' ' + word).trim()
  }
  return lines
}

const aliases = { java:'openjdk', jwt:'jsonwebtokens', kafka:'apachekafka', maven:'apachemaven',
  junit:'junit5', 'node.js':'nodedotjs', 'next.js':'nextdotjs', 'c++':'cplusplus', 'c#':'csharp' }
const byName = new Map(Object.values(icons).map(icon => [icon.slug, icon.path]))
export function logo(name,x,y,size,ink) {
  const key = name.toLowerCase().replaceAll(' ','')
  const shape = byName.get(aliases[key] || key)
  const fallback = {
    email:'M2 4h20v16H2z M2 5l10 8 10-8',
    linkedin:'M2 2h20v20H2z M6.5 10v8m0-12v.4M11 10v8m0-4a3.3 3.3 0 0 1 6.6 0v4'
  }
  return `<g transform="translate(${x} ${y}) scale(${size/24})">` +
    (shape ? `<path fill="${ink}" d="${shape}"/>` : path(fallback[key] || 'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',ink,2)) + '</g>'
}

export function canvas(dark) {
  const [bg,border,ink,muted,...p] = dark
    ? ['#140A0B','#2E1A1C','#FBF3EC','#A98F8B','#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E']
    : ['#FBF3EC','#EAD3CC','#1E0B0C','#7A5E5A','#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10']
  const accent = dark ? p[4] : p[3]
  const chars = new Set()
  function text(x,y,value,size=24,color=ink,bold=false,anchor='start',width=Infinity) {
    const s = String(value).normalize('NFC')
    for (const ch of s) chars.add(ch)
    const fit = Math.min(size, Math.floor(width / (0.6 * s.length)))
    return `<text x="${x}" y="${y}" font-size="${fit}" fill="${color}" text-anchor="${anchor}"${bold?' font-weight="bold"':''}>${esc(s)}</text>`
  }
  function title(label, motif, x=40) {
    const pixels = motif.split('/').join('')
    return repeat(25, i => pixels[i] === '1' ? sq(x+i%5*7,35+Math.floor(i/5)*7,6,accent,i*18,'pop',1) : '') +
      text(x+52,62,label,31,ink,true)
  }
  function sample(w) {
    return rect(w-184,32,146,38,p[0],9) + text(w-111,57,'Sample data',18,muted,false,'middle')
  }
  async function svg(w,h,alt,body) {
    const alphabet = [...chars].sort().join('')
    if (!fonts.has(alphabet)) {
      const subset = await subsetFont(font, alphabet, { targetFormat:'woff2' })
      fonts.set(alphabet, subset.toString('base64'))
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" id="still" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="label">
<title id="label">${esc(alt)}</title>
<style>
@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${fonts.get(alphabet)}) format('woff2');font-weight:500}
text{font-family:'JetBrains Mono',monospace;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
.pop,.flip,.drop,.rise,.light,.run,.draw{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-out infinite both}
.flip{animation-name:flip}.drop{animation-name:drop}.rise{animation-name:rise}
.light{animation-name:light}.run{animation-name:run}.draw{animation-name:draw;transform-origin:top}
@keyframes pop{0%,99%,100%{opacity:0;transform:scale(.25)}2%{opacity:1;transform:scale(1.09)}3%,94%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,99%,100%{opacity:0;transform:perspective(450px) rotateY(90deg)}4%,95%{opacity:1;transform:perspective(450px) rotateY(0deg)}}
@keyframes drop{0%,99%,100%{opacity:0;transform:translateY(-24px)}2%{opacity:1;transform:translateY(2px)}3%,94%{opacity:1;transform:none}}
@keyframes rise{0%,99%,100%{opacity:0;transform:translateY(8px)}4%,94%{opacity:1;transform:none}}
@keyframes light{0%,98%,100%{opacity:0;transform:scale(.3)}2%,93%{opacity:1;transform:scale(1)}13%,19%{fill:${accent}}16%{fill:${dark?'#FFD4CE':'#FF8E83'}}}
@keyframes run{0%,85%,100%{opacity:0;transform:scale(.4)}1.5%{opacity:1;transform:scale(1.12);fill:${ink}}4%,81%{opacity:1;transform:scale(1);fill:${accent}}}
@keyframes draw{0%,98%,100%{transform:scaleY(0)}8%,94%{transform:scaleY(1)}}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
#still:target *{animation:none!important}
</style>
${rect(1,1,w-2,h-2,bg,24,` stroke="${border}" stroke-width="2"`)}
${body}
</svg>\n`
  }
  return {dark,bg,border,ink,muted,p,accent,text,title,sample,svg}
}
