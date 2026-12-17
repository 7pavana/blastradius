import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'
const port=4189, url='http://127.0.0.1:'+port+'/docs/type-specimen.html'
const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'ignore',windowsHide:true})
let browser
try {
 let ready=false
 for(let i=0;i<100&&!ready;i++){if(vite.exitCode!==null)break;try{ready=(await fetch(url)).ok}catch{await sleep(120)}}
 if(!ready)throw new Error('Specimen server unavailable.')
 browser=await chromium.launch({headless:true,channel:process.env.SMOKE_BROWSER??'msedge'})
 const page=await browser.newPage({viewport:{width:900,height:920}})
 await page.goto(url)
 await page.getByText('JetBrains Mono Variable · loaded',{exact:true}).waitFor()
 const labels=await page.locator('section > b').allTextContents()
 if(labels.length!==5||labels.some(label=>!label.endsWith('· loaded')))throw new Error(labels.join(', '))
 await mkdir('test-results',{recursive:true})
 await page.screenshot({path:resolve('test-results','font-specimen.png'),fullPage:true})
 console.log(labels.join('\n'))
} finally {await browser?.close();vite.kill()}
