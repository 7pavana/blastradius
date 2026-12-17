import { chromium } from 'playwright'
import axe from 'axe-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'

const uri=process.env.TEST_MONGODB_URI
if(!uri)throw new Error('Set TEST_MONGODB_URI to a local test MongoDB endpoint.')
const dbName='blastradius_browser_'+randomUUID().replaceAll('-','')
const url=new URL(uri)
if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||url.username||url.password)throw new Error('Use an isolated loopback test MongoDB endpoint.')
url.pathname='/'+dbName
const out=resolve('test-results');await mkdir(out,{recursive:true})
const port=Number(process.env.SMOKE_PORT??4179)
const host='http://127.0.0.1:'+port
const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:String(port),PUBLIC_DEMO:'false',MONGODB_URI:url.toString()},stdio:['ignore','pipe','pipe'],windowsHide:true})
let bootLog=''
server.stdout.on('data',x=>{bootLog+=x})
server.stderr.on('data',x=>{bootLog+=x})
let browser
try {
 let ready=false
 for(let i=0;i<120&&!ready;i++){
  if(server.exitCode!==null)break
  try{ready=(await fetch(host+'/api/health')).ok}catch{await sleep(100)}
 }
 assert(ready,bootLog)
 browser=await chromium.launch({headless:true,channel:process.env.SMOKE_BROWSER??'msedge'})
 const p=await browser.newPage({viewport:{width:1440,height:1024},reducedMotion:'reduce'})
 const errors=[];p.on('pageerror',err=>errors.push(err.message))
 await p.goto(host)
 await p.getByRole('button',{name:'Run simulation'}).waitFor()
 const editor=p.getByLabel('New service')
 await editor.fill('Test service')
 await editor.press('Enter')
 await p.getByLabel('Service name').fill('Billing sandbox')
 await p.getByRole('button',{name:'Apply edits'}).click()
 await p.getByLabel('Provider', {exact:true}).selectOption('db')
 await p.getByRole('button',{name:'Add dependency'}).click()
 await p.getByRole('button',{name:'Remove dependency on Orders database'}).waitFor()
 await p.getByRole('button',{name:'Remove service',exact:true}).click()
 await p.getByRole('button',{name:'Confirm service removal'}).click()
 assert.equal(await p.getByRole('option',{name:'Billing sandbox'}).count(),0)
 await p.getByLabel('Orders database',{exact:true}).check()
 await p.getByRole('button',{name:'Run simulation'}).click()
 await p.getByText('4 affected',{exact:true}).waitFor()
 await p.getByText('50%',{exact:true}).waitFor()
 await p.getByRole('button',{name:'Resilience lab',exact:true}).click()
 await p.getByRole('button',{name:'Capture current topology'}).click()
 await p.getByRole('button',{name:'Studio',exact:true}).click()
 await p.getByRole('button',{name:'Service',exact:true}).click()
 await p.getByLabel('Selected service').selectOption('gateway')
 await p.getByRole('button',{name:'Remove dependency on Orders',exact:true}).click()
 await p.getByRole('button',{name:'Resilience lab',exact:true}).click()
 await p.getByRole('button',{name:'Compare',exact:true}).click()
 await p.getByText('-25 pp',{exact:true}).waitFor()
 await p.getByRole('button',{name:'Studio',exact:true}).click()
 const graphDatabase=p.locator('.react-flow__node[data-id="db"]')
 const title=graphDatabase.locator('.node-heading')
 await title.scrollIntoViewIfNeeded()
 const originalTransform=await graphDatabase.evaluate(node=>node.style.transform)
 const box=await title.boundingBox()
 assert(box && originalTransform, 'Database node must be rendered before drag')
 const x=box.x+box.width/2, y=box.y+box.height/2
 await p.mouse.move(x,y)
 await p.mouse.down()
 await p.mouse.move(x-70,y+36,{steps:8})
 await p.mouse.up()
 await p.waitForFunction(before=>document.querySelector('.react-flow__node[data-id="db"]')?.style.transform!==before,originalTransform)
 const movedTransform=await graphDatabase.evaluate(node=>node.style.transform)
 assert.notEqual(movedTransform,originalTransform,'Drag must change graph coordinates')
 await p.getByRole('button',{name:'Save',exact:true}).click()
 await p.getByText('Workspace saved.',{exact:true}).waitFor()
 await p.reload()
 await p.getByLabel('Saved workspace').waitFor()
 await graphDatabase.waitFor()
 assert.equal(await graphDatabase.evaluate(node=>node.style.transform),movedTransform,'Database graph coordinates must persist after Save and reload')
 await p.getByRole('button',{name:'History',exact:true}).click()
 await p.getByLabel('Inspect / compare').check()
 await p.getByText('Orders database',{exact:true}).first().waitFor()
 await p.getByRole('button',{name:'Criticality',exact:true}).click()
 await p.getByRole('table').waitFor()
 await p.getByRole('button',{name:'Studio',exact:true}).click()
 await p.getByLabel('Sample',{exact:true}).selectOption('cloud')
 await p.getByRole('button',{name:'Load sample'}).click()
 await p.getByLabel('Data plane',{exact:true}).check()
 await p.getByRole('button',{name:'Run simulation'}).click()
 await p.getByText(/manual cycle/).waitFor()
 await p.getByRole('button',{name:'Recovery',exact:true}).click()
 await p.getByText(/Start only after earlier manual recovery succeeds/).first().waitFor()
 await p.getByRole('button',{name:'Studio',exact:true}).click()
 await p.getByLabel('Sample',{exact:true}).selectOption('commerce')
 await p.getByRole('button',{name:'Load sample'}).click()
 await p.getByLabel('Orders database',{exact:true}).check()
 await p.getByRole('button',{name:'Run simulation'}).click()
 await p.getByText('4 affected',{exact:true}).waitFor()
 for (const width of [1920,1440,1280,1024,768,390]){
  await p.setViewportSize({width,height:width===390?844:1024})
  await p.locator('.react-flow__node').first().waitFor()
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Horizontal overflow at '+width)
  await p.screenshot({path:resolve(out,'studio-'+width+'.png'),fullPage:width<=768,animations:'disabled'})
 }
 await p.evaluate(axe.source)
 const result=await p.evaluate(async()=>window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}))
 console.log('Accessibility findings: '+JSON.stringify(result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))))
 assert.equal(result.violations.length,0)
 assert.deepEqual(errors,[])
 console.log('Browser flow passed with real MongoDB; six viewport widths checked.')
} finally {
 await browser?.close()
 server.kill()
 try{
  const db=await mongoose.createConnection(url.toString(),{serverSelectionTimeoutMS:2500}).asPromise()
  await db.dropDatabase();await db.close()
 }catch(e){console.warn('Smoke database cleanup failed:',e.name)}
}
