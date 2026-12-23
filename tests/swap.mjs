import {chromium} from 'playwright'
import {createServer} from 'vite'
import {BEHIND,MOST,measure} from '../scripts/checks/swap.mjs'
// Takes every watch off and puts it on again, and fails when a band flies up: when it
// rises faster than hands and gravity can move it, both in the room and against its case.
// It also fails when a watch gets stuck and is left behind by the hand that carries it. ONLY=rolex-day-date-40 checks one watch,
// SPEED=3 runs the animation three times as fast and CM=14 sets the wrist.
const PAGES=4
const {ONLY,SPEED=1,CM=17.145}=process.env
const server=await createServer({server:{host:'127.0.0.1',port:4174},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})

let failed=0
try{
 const open=async()=>{
  const page=await browser.newPage({viewport:{width:320,height:200}})
  page.on('pageerror',e=>{failed++;console.log(e.message)})
  await page.goto('http://127.0.0.1:4174/')
  await page.waitForFunction(()=>window.wristcheck?.viewer.watchModel,null,{timeout:120000})
  return page
 }
 const first=await open(),ids=ONLY?[ONLY]:await first.evaluate(async()=>{
  const path='/src/catalog.ts'
  return (await import(path)).WATCHES.map(w=>w.id)
 })
 const pages=[first,...await Promise.all(Array.from({length:Math.min(PAGES,ids.length)-1},open))]
 await Promise.all(pages.map(async page=>{
  for(let id=ids.shift();id;id=ids.shift()){
   const {off,on,behind}=await page.evaluate(measure,[id,+SPEED,+CM]),bad=Math.max(off,on)>MOST||behind>BEHIND
   if(bad)failed++
   console.log(bad?'FAIL':'ok  ',id.padEnd(26),`off ${off.toFixed(0)} mm/s, on ${on.toFixed(0)} mm/s, behind ${behind.toFixed(0)} mm`)
  }
 }))
}finally{await browser.close();await server.close()}
process.exitCode=failed?1:0
