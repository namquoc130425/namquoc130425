import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { preview } from './page.mjs'
import config from './config.json' with { type:'json' }

const port=Number(process.env.PORT || 4173)
createServer(async (req,res)=>{
  try {
    const path = new URL(req.url,'http://127.0.0.1').pathname
    const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
    if(path==='/' || path==='/preview.html'){
      const md=await readFile(new URL('../README.md',import.meta.url),'utf8')
      res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8'})
      res.end(preview(md,config.username))
    } else if(/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(path)){
      const file=await readFile(new URL('..'+path,import.meta.url))
      res.writeHead(200,{...headers,'Content-Type':'image/svg+xml'})
      res.end(file)
    } else res.writeHead(404).end()
  }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log(`Preview at http://127.0.0.1:${port}/`))
