import {chromium} from 'playwright'
import {createServer} from 'vite'
// While the wrist rests, only the small rectangle around the moving hands is drawn again.
// This lets the hands of a few watches run for a while and compares the result with a picture
// drawn afresh. They have to match at any pixel ratio, or lines and old hands stay on the watch.
// The ratios come from real windows: the finer picture of a still rarely divides evenly.
// TICKS=60 lets the seconds hand go all the way around, RATIOS=1.875 tries one ratio, and
// SHOT=/tmp/still saves pictures.
const {ONLY='rolex-datejust-41,grand-seiko-snowflake,rolex-gmt-batman',RATIOS='1,1.6871,2.4495,2.7183',TICKS=12,SHOT}=process.env
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})

/** Runs in the page. Returns how many pixels are wrong and the largest error, from 0 to 255. */
async function compare([ratio,ticks]){
 const {viewer}=window.wristcheck,{renderer}=viewer,gl=renderer.getContext()
 viewer.pause()
 viewer.drive=null
 // Average as many pictures as a graphics card does.
 viewer.software=false
 viewer.ratio=ratio
 viewer.share=1
 renderer.setPixelRatio(ratio)
 viewer.passes=0
 const read=()=>{
  const {width,height}=viewer.canvas,pixels=new Uint8Array(width*height*4)
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  return pixels
 }
 const frame=()=>new Promise(requestAnimationFrame)
 let now=performance.now()+10000
 const full=()=>{while(viewer.passes<viewer.still.length)viewer.rest(now)}
 full()
 for(let i=0;i<ticks;i++){
  // The browser empties the canvas between pictures. That is part of what is tested.
  await frame()
  now+=1030
  viewer.rest(now)
 }
 const ran=read(),shot=viewer.canvas.toDataURL()
 viewer.passes=0
 full()
 const fresh=read()
 let wrong=0,most=0
 for(let i=0;i<ran.length;i+=4){
  let d=0
  for(let k=0;k<4;k++)d=Math.max(d,Math.abs(ran[i+k]-fresh[i+k]))
  most=Math.max(most,d)
  if(d>8)wrong++
 }
 return {wrong,most,shot}
}

let failed=0
try{
 await Promise.all(ONLY.split(',').map(async id=>{
  const page=await browser.newPage({viewport:{width:500,height:400}})
  page.on('pageerror',e=>{failed++;console.log(e.message)})
  await page.goto(server.resolvedUrls.local[0]+'#'+id)
  await page.waitForFunction(()=>window.wristcheck?.viewer.watchModel,null,{timeout:120000})
  await page.locator('#loader').waitFor({state:'detached',timeout:120000})
  for(const ratio of RATIOS.split(',').map(Number)){
   const {wrong,most,shot}=await page.evaluate(compare,[ratio,+TICKS])
   if(wrong)failed++
   if(SHOT)(await import('node:fs')).writeFileSync(`${SHOT}-${id}-${ratio}.png`,Buffer.from(shot.split(',')[1],'base64'))
   console.log(wrong?'FAIL':'ok  ',id.padEnd(24),`ratio ${ratio}`.padEnd(13),`${wrong} wrong pixels, largest error ${most}`)
  }
  await page.close()
 }))
}finally{await browser.close();await server.close()}
process.exitCode=failed?1:0
