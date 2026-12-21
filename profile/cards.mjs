import { createHash } from 'node:crypto'
import { repeat, rect, sq, path, group, logo, wrap } from './svg.mjs'
import { pixelName } from './portrait.mjs'
import { proportions, streaks } from './metrics.mjs'

const count = n => n.toLocaleString('en-US')
const end = 'end', mid = 'middle'
const dim = (width,height,alt,body) => ({ width,height,alt,body })

export function header(c, cfg, face) {
  const {dark,ink,muted,accent,p,text} = c
  const tones = dark
    ? ['#FFAD9F','#FF817A','#FF5A5E','#E1141A','#AF161E','#7A1118','#490D12'].reverse()
    : ['#600910','#880B11','#B61017','#E1141A','#F06560','#F39388','#F9BEB2']
  const columns = pixelName(cfg.name)
  const pitch = Math.min(19, Math.floor(800 / columns.length))
  const n = Math.floor(800 / pitch)
  let body = repeat(1600,i => {
    const x=i%40, y=Math.floor(i/40)
    return sq(49+x*8,51+y*8,7,face[i] < 0 ? p[0] : tones[face[i]], (x+y)*17,'pop',1.4)
  })
  body += path('M38 65V40H63 M354 40H379V65 M38 355V380H63 M354 380H379V355',accent,4)
  body += group(logo('GitHub',433,43,31,accent)+text(480,67,'@'+cfg.username,24,muted,false,'start',550),60,'rise')
  body += repeat(5,i=>sq(1116+24*i,50,18,p[i],i*120))
  const top = 180 - Math.floor(7*pitch/2)
  body += repeat(n*9,i => {
    const col=i%n, row=Math.floor(i/n)-1
    const x=433+col*pitch, y=top+row*pitch
    const noise = Math.abs(Math.sin(i*173.51)*32741)%1
    const base = sq(x,y,pitch-3,p[noise>.94?2:noise>.72?1:0],null,null,3)
    const active = columns[col]?.[row]
    return `<g opacity="${noise>.72?.45:.8}">${base}</g>` +
      (active ? sq(x,y,pitch-3,accent,300+col*31+row*11,'light') : '')
  })
  body += group(text(432,321,cfg.role,36,ink,true,'start',800),980,'rise')
  body += group(path('M447 371q-12-13-12-20a12 12 0 1 1 24 0q0 7-12 20z M447 347a4 4 0 1 1 0 8a4 4 0 1 1 0-8',accent,2.6)
    +text(476,365,cfg.location,25,muted,false,'start',750),1190,'rise')
  return dim(1280,420,`${cfg.name} · @${cfg.username} · ${cfg.role} · ${cfg.location}`,body)
}

export function about(c,cfg) {
  const {title,text,accent,muted,p,ink} = c
  let body=title('About me','01000/00100/00010/00100/01011')+text(1236,60,'git log --graph',21,muted,false,end)
  const lines=cfg.about.map(({message},i)=>wrap(message, i===0?47:60))
  const height=120+lines.reduce((s,l)=>s+60+(l.length-1)*33,0)
  let y=126
  for (const [i,entry] of cfg.about.entries()) {
    const hash=createHash('sha256').update(entry.message).digest('hex').slice(0,7)
    const row=lines[i], next=60+(row.length-1)*33
    if(i<cfg.about.length-1) body+=group(rect(55,y-9,4,next,p[2],0),i*340,'draw')
    body+=group(sq(47,y-19,20,i?p[2]:accent)+sq(52,y-14,10,i?c.bg:p[4]),i*340)
    let line=text(94,y,hash,23,accent,true)
    if(!i) line+=text(222,y,'(HEAD -> main)',22,accent,true)
    line+=row.map((s,j)=>text(i?222:427,y+j*33,s,23,ink)).join('')
    line+=text(1236,y,entry.date,21,muted,false,end,150)
    body+=group(line,i*340+110,'rise')
    y+=next
  }
  return dim(1280,height,'About me · '+cfg.about.map(e=>e.message+' ('+e.date+')').join(' · '),body)
}

export function stack(c,cfg) {
  const {title,text,p,ink,accent} = c
  let body=title('Tech stack','00100/01110/11011/10001/11111')
  body+=cfg.stack.map((tool,i)=>{
    const x=40+i%8*152, y=98+Math.floor(i/8)*152
    return group(rect(x,y,136,136,p[0],13)+logo(tool,x+41,y+23,54,accent)+
      text(x+68,y+112,tool,20,ink,true,mid,123),i*92,'flip')
  }).join('')
  return dim(1280,122+Math.ceil(cfg.stack.length/8)*152,'Tech stack · '+cfg.stack.join(', '),body)
}

export function stats(c,data) {
  const {title,text,muted,p,ink,sample,accent} = c
  const labels=['Commits','PRs','Issues','Stars','Repos']
  const values=[data.commits,data.prs,data.issues,data.stars,data.repos]
  const max=Math.max(...values,1)
  let body=title('GitHub stats','00001/00101/00101/10101/10101')+(data.sample?sample(630):'')
  values.forEach((value,i)=>{
    const x=91+i*112
    const height=value>0 ? Math.max(1,Math.round(Math.log1p(value)/Math.log1p(max)*9)) : 0
    body+=repeat(height*4,k=>{
      const level=Math.floor(k/4)
      return sq(x-37+19*(k%4),296-level*19,16,level===height-1?accent:p[level<height/2?2:3],i*129+level*86+k%4*25,'drop')
    })
    body+=group(text(x,299-height*19,count(value),26,ink,true,mid,102),i*129+height*86,'rise')
    body+=text(x,354,labels[i],21,muted,false,mid)
  })
  return dim(630,396,(data.sample?'Sample data · ':'')+labels.map((l,i)=>l+' '+count(values[i])).join(' · '),body)
}

export function languages(c,data) {
  const {title,text,muted,p,ink,sample,dark} = c
  const shares=proportions(data.languages)
  const tones=dark?[p[4],p[3],p[2],'#FFABA0',p[1]]:[p[4],p[3],p[2],'#C34C43',p[1]]
  const fill=shares.flatMap((s,i)=>Array(s.percent).fill(tones[i]))
  let body=title('Languages','00100/01010/10101/01010/00100')+(data.sample?sample(630):'')
  body+=repeat(100,i=>sq(42+i%10*26,100+Math.floor(i/10)*26,22,fill[i]??p[0],i*16))
  shares.forEach(({name,percent},i)=>{
    const y=236+(i-(shares.length-1)/2)*51
    body+=group(sq(334,y-17,18,tones[i])+text(366,y,name,22,ink,false,'start',155)+
      text(590,y,percent+'%',22,muted,true,end),i*180,'rise')
  })
  if (!shares.length) body+=text(337,232,'No language data',21,muted)
  return dim(630,396,(data.sample?'Sample data · ':'')+'Languages · '+(shares.map(d=>d.name+' '+d.percent+'%').join(', ')||'No language data'),body)
}

const dateLabel = date => new Date(date).toLocaleDateString('en-US',{ month:'short',day:'numeric',timeZone:'UTC' })
const range = days => days.length ? dateLabel(days[0]) + ' – ' + dateLabel(days.at(-1)) : 'No active days'
export function streak(c,data) {
  const {title,text,p,ink,muted,accent,sample,border} = c
  const {days}=data, {longest,current}=streaks(days)
  const first = new Date(days[0].date)
  const last = new Date(days.at(-1).date)
  const period = [first,last].map(d=>d.toLocaleDateString('en-US',{month:'short', year:'numeric', timeZone:'UTC'})).join(' – ')
  let body=title('Contributions','01110/11011/10001/11011/01110')+(data.sample?sample(1280):'')
  const levels=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE']
  const offset=first.getUTCDay()
  let labelX=-50
  days.forEach((day,i)=>{
    const col=Math.floor((offset+i)/7), row=(offset+i)%7, x=42+col*16
    if ((day.date.endsWith('-01') || i===0) && x>labelX+54 && x<841) {
      body+=text(x,119,dateLabel(day.date).split(' ')[0],17,muted)
      labelX=x
    }
    const index=longest.indexOf(day.date)
    const level=levels.indexOf(day.contributionLevel)
    const shade=level<0?Math.min(4, Math.ceil(Math.sqrt(day.contributionCount))):level
    body+=sq(x,135+row*16,13,p[shade],i*3)
    if(index>=0) body+=sq(x,135+row*16,13,accent,1480+index*Math.min(64,1750/longest.length),'run')
  })
  body+=text(42,298,period,19,muted)
  body+=text(661,298,'Less',18,muted)+repeat(5,i=>sq(720+i*20,284,16,p[i]))+text(832,298,'More',18,muted)
  body+=rect(928,95,2,205,border)
  const rows=[[count(data.total),'contributions',period],[current.length,'current streak',range(current)],[longest.length,'longest streak',range(longest)]]
  rows.forEach(([n,label,dates],i)=>{
    const y=118+i*78
    body+=group(text(965,y,n,28,i===2?accent:ink,true,'start',87)+text(1238,y,label,20,ink,false,end)+text(966,y+28,dates,17,muted),240+i*370,'rise')
  })
  const alt=rows.map(([n,label,dates])=>n+' '+label+' ('+dates+')').join(' · ')
  return dim(1280,340,(data.sample?'Sample data · ':'')+alt,body)
}

export function heading(c) {
  return dim(1280,100,'Selected projects',c.title('Selected projects','11000/11111/10001/10001/11111'))
}
export function project(c,item,height) {
  const {accent,muted,ink,text,p,border} = c
  let body=group(path('M37 36h24v31H37q-5 0-5-5V41q0-5 5-5z M32 60q0-4 5-4h24 M40 43h12 M41 63v10l5-3 5 3V63',accent,2.7)
    +text(82,62,item.name,28,ink,true,'start',461)+path('M566 63l25-25m-23 0h23v23',accent,3.5),90,'rise')
  const lines=wrap(item.description,41)
  body+=lines.map((s,i)=>group(text(34,119+33*i,s,22,muted),310+160*i,'rise')).join('')
  const y=height-42
  body+=rect(34,y-48,562,1.5,border)
  const size=Math.min(20,Math.floor((514-item.tags.length*32)/(.6*(item.tags.join('').length+item.language.length))))
  let x=594
  item.tags.slice().reverse().forEach((tag,i)=>{
    const w=Math.ceil(size*.6*tag.length)+23
    x-=w
    body+=group(rect(x,y-25,w,35,p[0],7)+text(x+w/2,y,tag,size,muted,false,mid),880-i*130)
    x-=9
  })
  body+=group(`<circle cx="44" cy="${y-7}" r="9" fill="${accent}"/>`+text(67,y,item.language,size,ink,true),580,'rise')
  return dim(630,height,[item.name,item.description,item.language,...item.tags].join(' · '),body)
}

export function button(c,name) {
  const {ink,accent,text}=c
  const left=Math.round((296-57-name.length*15)/2)
  return dim(296,98,name,group(logo(name,left,30,38,accent),80,'flip')+
    group(text(left+57,58,name,25,ink,true,'start',172),300,'rise'))
}

export function footer(c) {
  const {text,ink,accent,p,muted} = c
  const body=group(path('M41 45l12 12-12 12m21 0h15',accent,4)+text(96,65,'git push origin main',24,ink,true),0,'rise')
    +repeat(24,i=>sq(422+i*20,49,16,p[i<3?2:i<10?3:4],300+i*69))
    +group(text(1235,65,'Everything up-to-date',22,muted,false,end),2070,'rise')
  return dim(1280,114,'git push origin main · Everything up-to-date',body)
}
