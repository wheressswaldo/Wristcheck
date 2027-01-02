import {chromium} from 'playwright'
import {createServer} from 'vite'
import {fault,measure} from '../scripts/checks/swap.mjs'
// Takes every watch off and puts it on again, and fails when a band flies up: when it
// rises faster than hands and gravity can move it, both in the room and against its case.
// It also fails when a watch gets stuck: when the hand that carries it leaves it behind, or slows down for it and seems to freeze.
// And it fails when the hand that changes the watch is missing from the picture, jumps, or bends its wrist further to a side than a wrist can go, or when the band passes through the wrist or stands up stiffly instead of hanging.
// And it fails when a fingertip does not touch the button, latch, link or strap end that it works on.
// And it fails when a part of a butterfly clasp comes away from the link that it hangs on, or a fingertip lies beside its button.
// And it fails when a leather strap folds more tightly than leather can, when its tail cuts into the strap under it, or when that tail stands out stiffly.
// And it fails when the folding blades of a butterfly clasp are so narrow that the open bracelet seems to have a gap.
// And it fails when the far half of a folding clasp stands up off the wrist under its blades.
// And it fails when the open clasp has a gap between its folding blades and the 6 o'clock half.
// And it fails when two links of a bracelet come so far apart that the wrist shows between them.
// And it fails when the fingers snatch a hanging band to its place instead of bringing it there.
// ONLY=rolex-day-date-40 checks one watch, or several with commas between them, SPEED=3 runs the animation three times as fast, CM=14 sets the wrist, FEMALE=1 puts it on a woman's hand and VIEW=390x844 the window. WAIT=3000 makes every watch load for three seconds.
// A narrow window turns the hands around sooner, since the watch is out of it sooner, and a large one moves a strap in its own way. So every watch is tried in a small one, on a phone and on a PC.
const PAGES=4
// FPS=144 checks high refresh displays without speeding up the motion.
const {ONLY,FEMALE,SPEED=1,CM=FEMALE?15.24:17.145,WAIT=0,FPS=60,VIEW='320x200,440x764,1280x800'}=process.env
if(!Number.isFinite(+FPS)||+FPS<=0)throw Error('FPS must be positive')
const views=VIEW.split(',').map(v=>v.split('x').map(Number))
const server=await createServer({server:{host:'127.0.0.1',port:0,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})

let failed=0
try{
 const open=async()=>{
  const page=await browser.newPage({viewport:{width:views[0][0],height:views[0][1]}})
  page.on('pageerror',e=>{failed++;console.log(e.message)})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.wristchecker?.viewer.watchModel,null,{timeout:120000})
  return page
 }
 const first=await open(),ids=ONLY?ONLY.split(','):await first.evaluate(async()=>{
  const path='/src/catalog.ts'
  return (await import(path)).WATCHES.map(w=>w.id)
 })
 const pages=[first,...await Promise.all(Array.from({length:Math.min(PAGES,ids.length)-1},open))]
 for(const [width,height] of views){
  const left=[...ids]
  await Promise.all(pages.map(async page=>{
   await page.setViewportSize({width,height})
   for(let id=left.shift();id;id=left.shift()){
    const found=await page.evaluate(measure,[id,+SPEED,+CM,+WAIT,+FPS,!!FEMALE]),{off,on,behind,slow,bent,dash,inside,high,up,gap,held,apart,beside,bend,cut,kick,snatch,blade,parted,raised,hole}=found,bad=fault(found)
    if(bad)failed++
    console.log(bad?'FAIL':'ok  ',id.padEnd(26),`${width}x${height}`.padEnd(9),`off ${off.toFixed(0)} mm/s, on ${on.toFixed(0)} mm/s, behind ${behind.toFixed(0)} mm, held up ${slow.toFixed(1)} s, wrist ${bent.toFixed(0)}°, hand ${dash.toFixed(0)} mm/s, up ${up.toFixed(2)}, ${inside.toFixed(1)} mm into the wrist, ${high.toFixed(0)} mm high, fingertips ${gap.toFixed(1)} mm off, holding ${Math.round(held*100)}%, clasp ${apart.toFixed(1)} mm apart, ${beside.toFixed(1)} mm beside the buttons, jolt ${snatch.toFixed(0)} mm/s, links ${parted.toFixed(1)} mm apart, far blade hinge ${raised.toFixed(1)} mm out, blade end ${hole.toFixed(1)} mm open${blade<1?`, blades ${Math.round(blade*100)}% wide`:''}${bend<99?`, strap radius ${bend.toFixed(0)} mm, cut ${cut.toFixed(1)} mm, tail ${(kick*57.3).toFixed(0)}° out`:''}`,bad??'')
   }
  }))
 }
}finally{await browser.close();await server.close()}
process.exitCode=failed?1:0
