#!/usr/bin/env node
/**
 * One sheet of pictures of the watch change, to look at the clasp and the hands.
 *
 *   node scripts/swap-frames.mjs <id> [cm=17] [part=off|on|all] [frames=12]
 *        [from=0] [to=1]          share of that part to show
 *        [zoom=1] [at=x,y]        enlarge around the clasp, or around a place given as shares of the picture
 *        [window=900x700] [female]
 *
 * The pictures are numbered with the seconds of animation since the start of the part.
 */
import {mkdirSync,writeFileSync} from 'node:fs'
import {openStudio} from './studio.mjs'
import {WATCHES} from '../src/catalog.ts'

const [id,...rest]=process.argv.slice(2)
const option=(name,value)=>rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)??value
if(!WATCHES.some(w=>w.id===id)){console.error('Usage: node scripts/swap-frames.mjs <id> [cm=17] [part=off|on|all] [frames=12] [from= to=] [zoom= at=x,y] [window=WxH] [female]');process.exit(1)}
const female=rest.includes('female'),part=option('part','all')
// Without at=, a zoom follows the clasp.
const [width,height]=option('window','900x700').split('x').map(Number),[ax,ay]=option('at',',').split(',').map(a=>a?+a:null)
const settings={id,cm:+option('cm',female?15.24:17.145),part,female,count:+option('frames',12),from:+option('from',0),to:+option('to',1),zoom:+option('zoom',1),ax,ay}

const studio=await openStudio({viewport:{width,height},proxy:false})
try{
 const page=await studio.open()
 const url=await page.evaluate(async({id,cm,part,female,count,from,to,zoom,ax,ay})=>{
  const load=f=>import(`/src/${f}.ts`),[{buildWatch},{radii},{WATCHES},swap,arms]=await Promise.all(['watches/index','fit','catalog','swap','arm/index'].map(load))
  const {viewer,show}=window.wristchecker,{a,b}=radii(cm),look={tone:'#d6a07e',hair:0,outfit:null,cm,female}
  const next=async()=>({watch:await buildWatch(id,a,b),entry:WATCHES.find(w=>w.id===id)})
  await show(id,cm)
  if(female){await arms.loadArm(look);viewer.show({arm:arms.buildArm({...look,pose:0}),...await next()})}
  viewer.pause()
  viewer.queue=()=>{}
  swap.setSwapSpeed(1)
  let now=performance.now(),over=false
  performance.now=()=>now
  const done=swap.swapWatch(viewer,next,look).then(()=>{over=true})
  while(!viewer.drive&&!over)await new Promise(r=>setTimeout(r,10))
  // A first pass times both parts without drawing, a second one draws the chosen moments.
  const run=async(visit)=>{
   let frame=0
   while(!over&&viewer.drive){
    now+=1000/30
    viewer.arrange()
    const drive=viewer.drive
    if(!drive||drive.loading){await new Promise(r=>setTimeout(r,drive?.loading?20:0));continue}
    visit(frame++,drive.direction>0?'off':'on')
    await null
   }
  }
  const lengths={off:0,on:0}
  await run((_,way)=>lengths[way]++)
  await done
  over=false
  const again=swap.swapWatch(viewer,next,look).then(()=>{over=true})
  while(!viewer.drive&&!over)await new Promise(r=>setTimeout(r,10))
  const wanted=part==='all'?lengths.off+lengths.on:lengths[part],picks=new Set(Array.from({length:count},(_,i)=>Math.round((from+(to-from)*(count>1?i/(count-1):0))*(wanted-1))))
  const tile=Math.min(500,Math.floor(1500/Math.min(3,count))),high=Math.round(tile*innerHeight/innerWidth),columns=Math.min(3,count)
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d')
  sheet.width=columns*tile
  sheet.height=Math.ceil(picks.size/columns)*high
  c.font='14px sans-serif'
  let n=0,seen={off:0,on:0}
  await run((_,way)=>{
   const k=seen[way]++,index=part==='all'?(way==='off'?k:lengths.off+k):way===part?k:-1
   if(!picks.has(index))return
   viewer.renderer.render(viewer.scene,viewer.camera)
   const source=viewer.renderer.domElement,w=source.width/zoom,h=source.height/zoom
   let cx=ax,cy=ay
   const clasp=cx===null&&zoom>1?viewer.watchModel.getObjectByName('clasp'):null
   if(clasp){
    const sum=viewer.camera.position.clone().set(0,0,0)
    let meshes=0
    clasp.traverse(o=>{
     if(!o.isMesh)return
     o.geometry.computeBoundingBox()
     sum.add(o.geometry.boundingBox.getCenter(sum.clone()).applyMatrix4(o.matrixWorld))
     meshes++
    })
    if(meshes){sum.divideScalar(meshes).project(viewer.camera);cx=(sum.x+1)/2;cy=(1-sum.y)/2}
   }
   cx??=.5
   cy??=.5
   const x=n%columns*tile,y=Math.floor(n/columns)*high
   c.drawImage(source,Math.max(0,Math.min(source.width-w,cx*source.width-w/2)),Math.max(0,Math.min(source.height-h,cy*source.height-h/2)),w,h,x,y,tile,high)
   c.fillStyle='black';c.fillRect(x,y,86,20)
   c.fillStyle='white';c.fillText(`${way} ${(k/30).toFixed(1)} s`,x+6,y+15)
   n++
  })
  await again
  return sheet.toDataURL('image/jpeg',.9)
 },settings)
 mkdirSync('reviews.local',{recursive:true})
 const file=`reviews.local/swap-${id}-${part}${female?'-female':''}${settings.zoom>1?'-zoom':''}.jpg`
 writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
 console.log(file)
 if(studio.errors.length)throw Error(studio.errors.join('\n'))
}finally{
 await studio.close()
}
