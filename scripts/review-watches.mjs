import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {WATCHES} from '../src/catalog.ts'

// Render the real application through the window.wristcheck hook, which the
// development server exposes. Usage:
//  --watch <id>         review pack for one watch
//  --check [id …]       faults in the models of those watches, or of all
//  --thumbnails [id …]  picker images for those watches, or for all
//  [cm]                 contact sheets of every watch at that wrist size
const [mode='17',...ids]=process.argv.slice(2),[id]=ids
const entry=WATCHES.find(w=>w.id===id)
if(mode==='--watch'&&!entry)throw Error('Expected --watch followed by one catalogue ID')
const unknown=ids.filter(id=>!WATCHES.some(w=>w.id===id))
if(unknown.length)throw Error('Not in the catalogue: '+unknown.join(', '))
const sheetSize=Number(mode)
if(!['--watch','--thumbnails','--check'].includes(mode)&&!(sheetSize>=13&&sheetSize<=22))throw Error('Expected a wrist size from 13 to 22 cm')

// Name, roll, tilt, visible height in mm and how far to move the view down.
const FRONT=['Front',0,0,64],ANGLE=['Angle',-.64,.42,64],PROFILE=['Profile',.08,-1.28,64]
const PACK=[FRONT,ANGLE,PROFILE,['Lugs',.95,.35,50],['Strap end',1.35,.08,70],['Clasp',2.85,0,90,-12]]

/** Runs in the page. */
function install(){
 const {viewer,show}=window.wristcheck
 viewer.pause()
 viewer.queue=()=>{}
 // Ignore the controls, which cover part of the window.
 viewer.inset={top:0,right:0,bottom:0,left:0}
 const canvas=viewer.renderer.domElement,{camera}=viewer,offset=camera.setViewOffset.bind(camera)
 let shown='',down=0
 camera.setViewOffset=(w,h,x,y,fullW,fullH)=>offset(w,h,x,y+down*h,fullW,fullH)
 window.shot=async(id,cm,px,[,roll,tilt,span,shift=0])=>{
  if(shown!==id+cm)await show(id,cm)
  shown=id+cm
  const {width,height}=viewer.preset
  Object.assign(viewer,{roll,tilt,preset:{...viewer.preset,angle:0},zoom:Math.max(width,height)/span})
  down=shift/span
  viewer.renderer.setPixelRatio(1)
  viewer.renderer.setSize(px,px,false)
  viewer.draw(true)
  if(viewer.renderer.getContext().isContextLost())throw Error('Lost WebGL context for '+id)
  return canvas
 }
 window.sheet=async(cells,columns,px)=>{
  const sheet=document.createElement('canvas'),row=px+24
  sheet.width=columns*px
  sheet.height=Math.ceil(cells.length/columns)*row
  const c=sheet.getContext('2d')
  c.fillStyle='#4a4644'
  c.fillRect(0,0,sheet.width,sheet.height)
  c.fillStyle='white'
  c.font='14px sans-serif'
  for(const [i,{id,cm,view,label}] of cells.entries()){
   const x=i%columns*px,y=Math.floor(i/columns)*row
   c.drawImage(await window.shot(id,cm,px,view),x,y)
   c.fillText(label,x+10,y+px+17)
  }
  return sheet.toDataURL()
 }
 /** Only the watch, on a transparent background. */
 window.cutout=async(id,px,span)=>{
  await show(id,17)
  shown=id+17
  const hidden=[]
  for(let part=viewer.scene.getObjectByName('watch');part.parent;part=part.parent)
   for(const other of part.parent.children)if(other!==part&&!other.isLight&&other.visible)hidden.push(other)
  hidden.forEach(o=>{o.visible=false})
  const url=(await window.shot(id,17,px,['',0,0,span])).toDataURL('image/webp',.9)
  hidden.forEach(o=>{o.visible=true})
  return url
 }
 /** Faults that a picture can hide. */
 window.check=async(id,ticking)=>{
  const {radii}=await import('/src/fit.ts')
  await window.shot(id,17,64,['',0,0,64])
  const watch=viewer.scene.getObjectByName('watch')
  if(ticking&&!watch.getObjectByName('seconds-hand'))throw Error('Missing seconds-hand for '+id)
  for(const name of ['band-12','band-6','clasp'])if(!watch.getObjectByName(name))throw Error('Missing '+name+' for '+id)
  watch.traverse(o=>{
   const at=' in '+id+': '+(o.name||o.type),position=o.geometry?.attributes.position
   if(Math.min(...o.scale.toArray())<0)throw Error('Negative scale'+at)
   if(position&&!position.array.every(Number.isFinite))throw Error('Vertex is not finite'+at)
  })
  // Nothing may sink into the wrist. Its top lies in the plane of the caseback.
  for(const cm of [13,17,22]){
   const {a,b}=radii(cm)
   watch.userData.refit(a,b)
   watch.position.set(0,0,0)
   watch.parent.updateWorldMatrix(true,true)
   const local=watch.matrixWorld.clone().invert()
   let depth=0
   watch.traverse(o=>{
    const position=o.geometry?.attributes.position
    if(!position)return
    const e=local.clone().multiply(o.matrixWorld).elements
    for(let i=0;i<position.count;i++){
     const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
     const across=e[1]*x+e[5]*y+e[9]*z+e[13],up=e[2]*x+e[6]*y+e[10]*z+e[14]
     depth=Math.max(depth,(1-Math.hypot(across/a,(up+b)/b))*Math.min(a,b))
    }
   })
   if(depth>.1)throw Error(id+' sinks '+depth.toFixed(2)+' mm into a '+cm+' cm wrist')
  }
 }
}

const save=(file,url)=>{
 writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
 console.log(file)
}
const server=await createServer({server:{host:'127.0.0.1',watch:null}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:400,height:400}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.wristcheck)
 await page.evaluate(install)
 const check=({id,beatRate})=>page.evaluate(a=>window.check(...a),[id,beatRate!==null])
 const sheet=(...args)=>page.evaluate(a=>window.sheet(...a),args)

 if(mode==='--thumbnails'){
  mkdirSync('public/watches',{recursive:true})
  for(const {id} of WATCHES)if(!ids.length||ids.includes(id))save('public/watches/'+id+'.webp',await page.evaluate(id=>window.cutout(id,480,68),id))
 }else if(mode==='--check'){
  for(const watch of WATCHES)if(!ids.length||ids.includes(watch.id)){
   await check(watch)
   console.log(watch.id+' passed')
  }
 }else if(mode==='--watch'){
  await check(entry)
  mkdirSync('reviews.local',{recursive:true})
  const folder=mkdtempSync('reviews.local/'+id+'-')
  // 2160 / 38.4 mm gives ten times the pixels per mm of the overview.
  save(folder+'/dial.png',await page.evaluate(async id=>(await window.shot(id,17,2160,['',0,0,38.4])).toDataURL(),id))
  const cells=[13,17,22].flatMap(cm=>PACK.map(view=>({id,cm,view,label:view[0]+' / '+cm+' cm'})))
  save(folder+'/fit.png',await sheet(cells,PACK.length,360))
  const title=[entry.brand,entry.label,entry.reference,id].join(' / ')
  writeFileSync(folder+'/review.md',readFileSync('docs/WATCH-REVIEW.md','utf8').replace('<watch>',title))
  console.log(folder+'/review.md generated. Photo comparison pending.')
 }else for(const view of [FRONT,ANGLE,PROFILE]){
  const cells=WATCHES.map(({id})=>({id,cm:sheetSize,view,label:id+' / '+sheetSize+' cm'}))
  save(`review-${sheetSize}-${view[0].toLowerCase()}.local.png`,await sheet(cells,4,360))
 }
 if(errors.length)throw Error(errors.join('\n'))
}finally{
 await browser?.close()
 await server.close()
}
