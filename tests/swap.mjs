import {chromium} from 'playwright'
import {createServer} from 'vite'
// Takes every watch off and puts it on again, and fails when a band flies up: when it
// rises faster than hands and gravity can move it, both in the room and against its case.
// It also fails when a watch gets stuck and is left behind by the hand that carries it. ONLY=rolex-day-date-40 checks one watch,
// SPEED=3 runs the animation three times as fast, CM=14 sets the wrist and VIEW=390x844 the window.
// A narrow window turns the hands around sooner, since the watch is out of it sooner.
const MOST=700,BEHIND=40,PAGES=4
const {ONLY,SPEED=1,CM=17.145,VIEW='320x200'}=process.env
const [width,height]=VIEW.split('x').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})

/** The fastest rise of a link in mm/s, off and on, and how far in mm the watch falls behind. Steps the clock itself and draws nothing. */
async function measure([id,speed,cm]){
 const {viewer}=window.wristcheck,frame=1000/60,real=performance.now
 const load=path=>import(path),[{buildWatch},{radii},{WATCHES},swap]=await Promise.all(['watches/index','fit','catalog','swap'].map(f=>load(`/src/${f}.ts`)))
 const {a,b}=radii(cm),next=async()=>({watch:await buildWatch(id,a,b),entry:WATCHES.find(w=>w.id===id)})
 await window.wristcheck.show(id,cm)
 viewer.pause()
 swap.setSwapSpeed(speed)
 const done=swap.swapWatch(viewer,next,{tone:'#d6a07e',hair:0,outfit:null,cm})
 while(!viewer.drive)await new Promise(r=>setTimeout(r,10))
 const drive=viewer.drive,most={off:0,on:0,behind:0}
 let now=performance.now(),before=null,over=false
 performance.now=()=>now
 void done.then(()=>{over=true})
 try{
  while(!over){
   now+=frame
   const {roll,tilt,pinion}=drive.pose(now)
   if(viewer.drive){
    viewer.place(roll,tilt,pinion)
    viewer.scene.updateMatrixWorld()
    drive.settle()
   }
   if(!viewer.drive||drive.loading){
    before=null
    await new Promise(r=>setTimeout(r))
    continue
   }
   const {rig,score}=drive.wearing,space=rig.watch.parent.matrixWorld,middle=rig.watch.position.clone().applyMatrix4(space)
   const heights=[middle.y,...rig.plates.slice(rig.case.length).map(p=>p.middle.clone().applyMatrix4(space).y)],way=drive.direction>0?'off':'on'
   if(before){
    const [own,...rises]=heights.map((y,i)=>(y-before[i])*1000/frame/speed)
    for(const rise of rises)most[way]=Math.max(most[way],Math.min(rise,rise-own))
   }
   before=heights
   if(drive.time>score.slide[0])most.behind=Math.max(most.behind,drive.wearing.aim(drive.time,drive.direction<0).position.distanceTo(rig.watch.position))
  }
 }finally{performance.now=real}
 return most
}

let failed=0
try{
 const open=async()=>{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>{failed++;console.log(e.message)})
  await page.goto(server.resolvedUrls.local[0])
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
