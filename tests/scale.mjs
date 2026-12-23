import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {chromium} from 'playwright'
import {build,preview} from 'vite'
import {WATCHES} from '../src/catalog.ts'
// Builds the app twice, with the real catalogue and with thousands of stand-ins added to it,
// and fails when the large one loads much more at the start or its controls get slow.
// COUNT sets the number of stand-ins.
const COUNT=Number(process.env.COUNT??3000)
/** Most the larger catalogue may add to the first load, per watch and compressed. */
const BYTES=100
/** Most time that one key in the search box, a step of the size range, or opening the full list, may block the page, in ms. */
const BLOCK=150

let seed=1
const random=n=>(seed=seed*16807%2147483647)%n
const PARTS='al bel cor dan er fos gra hel is jun kel lun mar nor or pel quin ros sel tor ul ven wes yor zen'.split(' ')
const word=()=>{const w=Array.from({length:2+random(2)},()=>PARTS[random(PARTS.length)]).join('');return w[0].toUpperCase()+w.slice(1)}
/** Made-up watches with names, sizes and references as varied as real ones, built by the files of real ones. */
function standIns(count){
 const makers=Array.from({length:60},word)
 return Array.from({length:count},(_,i)=>{
  const like=WATCHES[i%WATCHES.length],size=28+random(18),name=word(),detail=word(),brand=makers[Math.floor(i/count*makers.length)]
  return {...like,id:`${brand}-${name}-${i}`.toLowerCase(),brand,name:`${name} ${detail}`,label:`${name} · ${size} mm · ${detail}`,title:`${brand} ${name}`,
   caption:[name,detail],price:500+random(90000),reference:String(1e5+random(9e5))+'-'+random(99),size:size+' mm',
   case:[size+random(9)/10,size+8+random(9)/10,8+random(60)/10],pinionHeight:7+random(50)/10,...(like.family&&{family:`${brand} ${name}`})}
 })
}
const enlarge=entries=>({
 name:'stand-ins',enforce:'pre',
 transform(code,id){
  if(id.endsWith('/src/catalog.ts'))return code.replace(/(export const WATCHES.*)\]/,(_,list)=>`${list}, ...${JSON.stringify(entries)}]`)
 }
})

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})
async function measure(entries){
 const outDir=mkdtempSync(join(tmpdir(),'wristcheck-')),total=WATCHES.length+entries.length
 let server
 try{
  await build({base:'./',logLevel:'error',plugins:[enlarge(entries)],build:{outDir,emptyOutDir:true}})
  server=await preview({logLevel:'error',build:{outDir},preview:{host:'127.0.0.1',port:4175+Math.min(1,entries.length)}})
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],sizes=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Stand-ins have no pictures of their own.
  await page.route('**/watches/*.webp',route=>WATCHES.some(w=>route.request().url().includes(`/${w.id}.webp`))?route.continue():route.fulfill({path:`public/watches/${WATCHES[0].id}.webp`}))
  page.on('response',r=>sizes.push(r.body().then(b=>/javascript|css|html|json/.test(r.headers()['content-type'])?gzipSync(b).length:b.length,()=>0)))
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#loader').waitFor({state:'detached',timeout:60000})
  const loaded=(await Promise.all(sizes)).reduce((a,b)=>a+b,0),ready=await page.evaluate(()=>performance.getEntriesByName('ready')[0]?.startTime??performance.now())
  // Drawing without a graphics card would hide what the controls cost.
  await page.evaluate(()=>{for(const name of ['drawElements','drawArrays','drawElementsInstanced'])WebGL2RenderingContext.prototype[name]=()=>{}})
  await page.waitForTimeout(300)
  assert.equal(await page.locator('[data-model]').count(),total)
  const found=await page.evaluate(async()=>{
   const list=document.querySelector('#models'),query=document.querySelector('#query'),frame=()=>new Promise(done=>requestAnimationFrame(()=>setTimeout(done)))
   const filled=()=>document.querySelectorAll('[data-model]>img').length
   /** Time to run a change and lay the page out, in ms. */
   const cost=change=>{const from=performance.now();change();void list.scrollHeight;return performance.now()-from}
   const type=text=>cost(()=>{query.value=text;query.dispatchEvent(new Event('input'))})
   const keys=[]
   for(const text of ['s','su','sub','','m','ma','']){keys.push(type(text));await frame()}
   const largest=document.querySelector('#largest')
   for(const mm of [40,38,34,45]){
    // The list follows in the next frame.
    largest.value=mm
    largest.dispatchEvent(new Event('input'))
    const next=await new Promise(done=>requestAnimationFrame(done))
    void list.scrollHeight
    keys.push(performance.now()-next)
    await frame()
   }
   let most=filled(),scroll=0
   for(let i=1;i<=20;i++){
    scroll=Math.max(scroll,cost(()=>{list.scrollTop=list.scrollHeight*i/20}))
    await frame();await frame()
    most=Math.max(most,filled())
   }
   const last=[...document.querySelectorAll('[data-model]')].at(-1),height=last.offsetHeight
   last.replaceChildren()
   return {share:list.clientHeight/innerHeight,keys:Math.max(...keys),scroll,most,filledHeight:height,emptyHeight:last.offsetHeight}
  })
  assert.deepEqual(errors,[])
  return {total,loaded,ready,...found}
 }finally{
  await server?.close()
  rmSync(outDir,{recursive:true})
 }
}
try{
 const [small,large]=[await measure([]),await measure(standIns(COUNT))]
 for(const {total,loaded,ready,keys,scroll,most} of [small,large])
  console.log(`${total} watches: first load ${(loaded/1e6).toFixed(2)} MB, on screen after ${Math.round(ready)} ms, slowest key ${Math.round(keys)} ms, slowest scroll ${Math.round(scroll)} ms, at most ${most} tiles filled`)
 assert.ok(large.loaded-small.loaded<COUNT*BYTES,'The catalogue adds too much to the first load')
 assert.ok(large.keys<BLOCK,'Search is slow')
 assert.ok(large.share>.4,'The filters leave too little room for the watches')
 assert.ok(large.most<200,'Too many tiles are filled at once')
 assert.ok(Math.abs(large.filledHeight-large.emptyHeight)<1,'Empty tiles have another height than filled ones')
}finally{await browser.close()}
