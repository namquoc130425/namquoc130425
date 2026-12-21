import { esc } from './svg.mjs'
export function preview(readme,username) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(username)} · README preview</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}
html{color-scheme:dark;--page:#0d1117;--line:#30363d;--ink:#f0f6fc;--muted:#9198a1;--active:#30363d}
html.light{color-scheme:light;--page:white;--line:#d1d9e0;--ink:#1f2328;--muted:#59636e;--active:#e9edf1}
body{background:var(--page);color:var(--ink);margin:0;font:14px system-ui,sans-serif}
header{position:sticky;top:0;background:var(--page);border-bottom:1px solid var(--line);z-index:1}
nav,main{max-width:896px;margin:auto}
nav,aside,nav span{display:flex;align-items:center;gap:10px}
nav{justify-content:space-between;height:68px}
nav span{font:13px ui-monospace,monospace;color:var(--muted)}
strong{color:var(--ink)}
aside{gap:2px;border:1px solid var(--line);border-radius:9px;padding:3px}
aside a{padding:5px 14px;text-decoration:none;color:var(--muted);font-weight:600;font-size:13px;border-radius:6px}
html.light a[href="#light"],html:not(.light) a[href="#dark"]{background:var(--active);color:var(--ink)}
main{padding:24px 0 56px}
p{margin:0 0 15px;display:flex;align-items:center;justify-content:space-between}
p>*{display:block;width:100%}
p:has(>:nth-child(2))>*{width:49%}
p:has(>:nth-child(4))>*{width:23%}
img{width:100%;height:auto;display:block}
@media(max-width:944px){main,nav{margin:0 14px}p{margin-bottom:1.6vw}}
@media(max-width:520px){nav span{font-size:0;gap:0}strong{font-size:13px}nav{height:52px}}
</style></head><body>
<header><nav><span><strong>${esc(username)}</strong> / README.md</span>
<aside aria-label="Color scheme"><a href="#light">Light</a><a href="#dark">Dark</a></aside></nav></header>
<main>${readme}</main>
<script>
function update(){
  const light=location.hash==='#light'
  document.documentElement.classList.toggle('light',light)
  for(const source of document.querySelectorAll('source')){
    const selected=source.srcset.includes(light?'-light.svg':'-dark.svg')
    source.media=!selected?'not all':source.srcset.endsWith('#still')?'(prefers-reduced-motion: reduce)':'all'
  }
}
addEventListener('hashchange',update)
update()
</script></body></html>`
}
