import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {WATCHES} from '../src/catalog.ts'

// Render the real application through the window.wristchecker hook, which the
// development server exposes. Usage:
//  --watch <id>         review pack for one watch
//  --sheet <id> [photo x=… y=… scale=…]
//                       full token-efficient review pack in 2 sharp composite sheets
//                       (dial pair + daylight/night; studio views + caseback + 13/22 cm fit)
//  --check [id …]       faults in the models of those watches, or of all
//  --thumbnails [id …]  picker images for those watches, or for all
//  --look <id> [cm=17] [span=50] [px=900] [scene=0] [lens=] [bare] [head] <view …>
//                       close-ups for comparing with photos. A view is a name from
//                       VIEWS or roll:tilt:span:down:right, in radians and mm. The camera
//                       stands half a metre away. lens=1 gives the camera of the app,
//                       bare hides the arm, and head the arm and the band, to see the caseback
//  --calendar [id …]    the date and weekday of those watches, or of all, as in the photo and on other days
//  --pair <id> <photo> x=… y=… scale=… [span=20] [down=0] [right=0]
//                       a straight-on photo beside the model at the same scale. x and y
//                       are the pinion in photo pixels, scale is pixels per mm
//  [cm]                 contact sheets of every watch at that wrist size
const [mode='17',...rest]=process.argv.slice(2),closeUp=['--look','--pair','--sheet'].includes(mode)
const ids=closeUp?rest.slice(0,1):rest,[id]=ids
const entry=WATCHES.find(w=>w.id===id)
if((mode==='--watch'||closeUp)&&!entry)throw Error('Expected '+mode+' followed by one catalogue ID')
const unknown=ids.filter(id=>!WATCHES.some(w=>w.id===id))
if(unknown.length)throw Error('Not in the catalogue: '+unknown.join(', '))
const sheetSize=Number(mode)
if(!closeUp&&!['--watch','--thumbnails','--check','--calendar'].includes(mode)&&!(sheetSize>=13&&sheetSize<=22))throw Error('Expected a wrist size from 13 to 22 cm')

// Name, roll, tilt, visible height in mm and how far to move the view down.
const FRONT=['Front',0,0,64],ANGLE=['Angle',-.64,.42,64],PROFILE=['Profile',.08,-1.28,64]
const PACK=[FRONT,ANGLE,PROFILE,['Lugs',.95,.35,50],['Strap end',1.35,.08,70],['Clasp',2.85,0,90,-12]]
const VIEWS={front:[0,0],wear:[-.16,.08],angle:[-.64,.42],profile:[.08,-1.28],left:[.08,1.28],links:[.85,.35],inside:[2.5,.5],back:[3.14,.5],clasp:[-3.14,0]}
const option=(name,value)=>{
 const text=rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)??value
 if(!Number.isFinite(+text))throw Error('Expected a number for '+name)
 return +text
}

/** Runs in the page. */
function install({lens,bare,head}){
 const {viewer,show}=window.wristchecker
 viewer.pause()
 viewer.queue=()=>{}
 // Ignore the controls, which cover part of the window.
 viewer.inset={top:0,right:0,bottom:0,left:0}
 const canvas=viewer.renderer.domElement,{camera}=viewer,offset=camera.setViewOffset.bind(camera)
 let shown='',down=0,right=0
 camera.setViewOffset=(w,h,x,y,fullW,fullH)=>offset(w,h,x+right*w,y+down*h,fullW,fullH)
 const wide=Math.tan(camera.fov*Math.PI/360)
 let factor=1
 if(lens!==1){
  // Product photos are taken from far away. Step back and zoom in by the same factor.
  let z=camera.position.z
  Object.defineProperty(camera.position,'z',{get:()=>z*factor,set(value){z=value}})
  camera.near=20
 }
 window.shot=async(id,cm,px,[,roll,tilt,span,shift=0,across=0],opts={})=>{
  const targetScene=opts.scene??window._defaultScene??0
  if(window._scene!==targetScene){await viewer.setScene(targetScene);window._scene=targetScene}
  if(shown!==id+cm)await show(id,cm)
  shown=id+cm
  const {width,height}=viewer.preset
  Object.assign(viewer,{roll,tilt,preset:{...viewer.preset,angle:0},zoom:Math.max(width,height)/span})
  down=shift/span
  right=across/span
  // Closer up, the lens has to grow, or the lower parts of the watch shrink.
  factor=lens||Math.max(1,250/span)
  camera.fov=2*Math.atan(wide/factor)*180/Math.PI
  const hideArm=opts.bare??bare,hideBand=opts.head??head
  viewer.armModel.visible=!(hideArm||hideBand)
  const band=viewer.scene.getObjectByName('band')
  if(band)band.visible=!hideBand
  viewer.renderer.setPixelRatio(1)
  viewer.renderer.setSize(px,px,false)
  const reading={turn:opts.day?opts.turn??1:0,today:new Date(2026,10,opts.day??1)}
  viewer.turnWheels(reading)
  const pointer=viewer.watchModel.getObjectByName('date-hand')
  if(pointer){
   const {pointerAngle}=await import('/src/clock.ts')
   pointer.rotation.z=pointerAngle(pointer.userData.baseAngle,reading)
  }
  viewer.draw(true)
  if(viewer.renderer.getContext().isContextLost())throw Error('Lost WebGL context for '+id)
  return canvas
 }
 /** Middle of the date and weekday wheels in the watch's own mm, and how wide a picture shows them. */
 window.wheels=async id=>{
  const {hasWheels}=await import('/src/watches/calendar.ts')
  await show(id,17);shown=id+17
  const watch=viewer.watchModel,places=[]
  if(watch.getObjectByName('date-hand'))places.push([0,0,36])
  watch.updateMatrixWorld(true)
  const back=watch.matrixWorld.clone().invert()
  watch.traverse(o=>{
   const map=o.material?.map??o.material?.uniforms?.print?.value
   if(!map||!hasWheels(map))return
   o.geometry.computeBoundingBox()
   const box=o.geometry.boundingBox.clone().applyMatrix4(back.clone().multiply(o.matrixWorld))
   places.push([(box.min.x+box.max.x)/2,(box.min.y+box.max.y)/2,Math.max(5,(box.max.x-box.min.x)*1.15)])
  })
  return places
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
  for(const [i,{id,cm,view,label,opts}] of cells.entries()){
   const x=i%columns*px,y=Math.floor(i/columns)*row
   c.drawImage(await window.shot(id,cm,px,view,opts),x,y)
   c.fillText(label,x+10,y+px+17)
  }
  return sheet.toDataURL()
 }
 /** Combined dial sheet: optional photo pair on top + Daylight front/angle + Night lume on bottom. */
 window.dialSheet=async(id,photo,at,span)=>{
  const topPx=900,botPx=600,w=1804,topH=topPx+24,botH=botPx+24
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d')
  sheet.width=w;sheet.height=topH+botH
  c.fillStyle='#4a4644';c.fillRect(0,0,w,sheet.height)
  c.fillStyle='white';c.font='14px sans-serif'
  if(photo&&at){
   const image=new Image();image.src=photo;await image.decode()
   const half=at.span*at.scale/2
   c.drawImage(image,at.x+at.right*at.scale-half,at.y+at.down*at.scale-half,2*half,2*half,0,0,topPx,topPx)
   c.fillText(`Photo (${at.span} mm)`,10,topPx+17)
   c.drawImage(await window.shot(id,17,topPx,['',0,0,at.span,at.down,at.right],{scene:0}),topPx+4,0)
   c.fillText(`Model (${at.span} mm / Studio)`,topPx+14,topPx+17)
  }else{
   c.drawImage(await window.shot(id,17,topPx,['',0,0,span],{scene:0}),0,0)
   c.fillText(`Front (${span} mm / Studio)`,10,topPx+17)
   c.drawImage(await window.shot(id,17,topPx,['',-.64,.42,span+12],{scene:0}),topPx+4,0)
   c.fillText('Angle (Studio)',topPx+14,topPx+17)
  }
  const {presets}=await import('/src/environments.ts')
  const daylight=presets.findIndex(p=>p.title==='Bright daylight')
  const night=presets.findIndex(p=>p.title==='Night (Lume)')
  const bottom=[
   ['Bright daylight / front',0,0,50,daylight],
   ['Bright daylight / angle',-.64,.42,50,daylight],
   ['Night lume / front',0,0,46,night]
  ]
  for(const [i,[label,roll,tilt,sp,sc]] of bottom.entries()){
   const x=i*botPx+(i*2)
   c.drawImage(await window.shot(id,17,botPx,['',roll,tilt,sp],{scene:sc}),x,topH)
   c.fillText(label,x+10,topH+botPx+17)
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
  const url=(await window.shot(id,17,px,['',0,0,span],{bare:true})).toDataURL('image/webp',.9)
  hidden.forEach(o=>{o.visible=true})
  return url
 }
 /** The photo on the left and the model on the right, at one scale. */
 window.pair=async(id,px,photo,{x,y,scale,span,down,right})=>{
  const image=new Image()
  image.src=photo
  await image.decode()
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),half=span*scale/2
  sheet.width=2*px+4
  sheet.height=px
  c.drawImage(image,x+right*scale-half,y+down*scale-half,2*half,2*half,0,0,px,px)
  c.drawImage(await window.shot(id,17,px,['',0,0,span,down,right]),px+4,0)
  return sheet.toDataURL()
 }
 /** Faults that a picture can hide. */
 window.check=async(id,ticking)=>{
  const {radii}=await import('/src/fit.ts')
  await window.shot(id,17,64,['',0,0,64])
  const watch=viewer.scene.getObjectByName('watch')
  if(ticking&&!watch.getObjectByName('seconds-hand')&&!watch.getObjectByName('screen-seconds'))throw Error('Missing seconds-hand or a screen with seconds for '+id)
  const required=watch.getObjectByName('band-coil')?['band-coil']:['band-12','band-6','clasp']
  for(const name of required)if(!watch.getObjectByName(name))throw Error('Missing '+name+' for '+id)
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
 await page.waitForFunction(()=>window.wristchecker)
 await page.evaluate(install,{lens:closeUp||mode==='--calendar'?option('lens',0):1,bare:rest.includes('bare'),head:rest.includes('head')})
 const initScene=option('scene',0)
 await page.evaluate(async i=>{window._defaultScene=i;window._scene=i;if(i)await window.wristchecker.viewer.setScene(i)},initScene)
 const check=({id,beatRate})=>page.evaluate(a=>window.check(...a),[id,beatRate!==null])
 const sheet=(...args)=>page.evaluate(a=>window.sheet(...a),args)

 if(mode==='--thumbnails'){
  mkdirSync('public/watches',{recursive:true})
  for(const {id} of WATCHES)if(!ids.length||ids.includes(id))save('public/watches/'+id+'.webp',await page.evaluate(id=>window.cutout(id,320,68),id))
 }else if(mode==='--check'){
  for(const watch of WATCHES)if(!ids.length||ids.includes(watch.id)){
   await check(watch)
   console.log(watch.id+' passed')
  }
 }else if(mode==='--sheet'){
  await check(entry)
  mkdirSync('reviews.local',{recursive:true})
  // Auto-load facts/<id>.json and reviews.local/photos/<id>.{png,jpg,webp} unless overridden on CLI.
  let photo=null,at=null
  const factPath=`facts/${id}.json`
  const facts=existsSync(factPath)?JSON.parse(readFileSync(factPath,'utf8')):null
  const cliPhoto=rest[1]&&!rest[1].includes('=')?rest[1]:null
  const photoFile=cliPhoto??['png','jpg','webp'].map(e=>`reviews.local/photos/${id}.${e}`).find(existsSync)??null
  const dialSpan=Math.round(Math.max(30,(entry.case[0]??40)*.86))
  if(photoFile){
   const x=rest.some(a=>a.startsWith('x='))?option('x',0):facts?.front?.x
   const y=rest.some(a=>a.startsWith('y='))?option('y',0):facts?.front?.y
   const scale=rest.some(a=>a.startsWith('scale='))?option('scale',0):facts?.front?.scale
   if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(scale)&&scale>0){
    const kind=photoFile.endsWith('.png')?'png':photoFile.endsWith('.webp')?'webp':'jpeg'
    photo=`data:image/${kind};base64,`+readFileSync(photoFile).toString('base64')
    at={x,y,scale,span:option('span',dialSpan),down:option('down',0),right:option('right',0)}
   }
  }
  save(`reviews.local/sheet-${id}-dial.png`,await page.evaluate(a=>window.dialSheet(...a),[id,photo,at,dialSpan]))
  const backSpan=Math.round(Math.max(46,(entry.case[1]??48)+4))
  const cells=[
   {id,cm:17,view:['front',0,0,50],label:'front / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['angle',-.64,.42,50],label:'angle / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['profile',.08,-1.28,50],label:'profile / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['left',.08,1.28,50],label:'left / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['clasp',-3.14,0,50],label:'clasp / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['links',.85,.35,50],label:'links / 17 cm',opts:{scene:0}},
   {id,cm:17,view:['caseback',0,3.1416,backSpan],label:'caseback (head)',opts:{scene:0,head:true}},
   {id,cm:17,view:['back 3/4',3.14,.5,backSpan],label:'back 3/4 (head)',opts:{scene:0,head:true}},
   {id,cm:13,view:FRONT,label:'Front / 13 cm',opts:{scene:0}},
   {id,cm:13,view:PROFILE,label:'Profile / 13 cm',opts:{scene:0}},
   {id,cm:22,view:FRONT,label:'Front / 22 cm',opts:{scene:0}},
   {id,cm:22,view:PACK[5],label:'Clasp / 22 cm',opts:{scene:0}}
  ]
  save(`reviews.local/sheet-${id}-views.png`,await sheet(cells,4,option('px',600)))
 }else if(mode==='--calendar'){
  // Every digit and every weekday, and one picture on the way. November 2026 starts on a Sunday.
  const days=[[],[1],[4],[7],[12],[16],[23],[27],[30],[20,.13]],cells=[]
  for(const {id} of WATCHES)if(!ids.length||ids.includes(id))for(const [x,y,span] of await page.evaluate(id=>window.wheels(id),id))
   for(const [day,turn] of days)cells.push({id,cm:17,view:['date',0,0,span,-y,x],label:day?turn?'turning':'day '+day:id,opts:{scene:0,bare:true,day,turn}})
  mkdirSync('reviews.local',{recursive:true})
  for(let i=0;i<cells.length;i+=130)save(`reviews.local/calendar-${i/130+1}.png`,await sheet(cells.slice(i,i+130),days.length,200))
 }else if(mode==='--look'){
  const cm=option('cm',17),span=option('span',50)
  const views=rest.slice(1).filter(a=>VIEWS[a]||a.includes(':')).map(name=>{
   const [roll,tilt,size=span,down=0,right=0]=VIEWS[name]??name.split(':').map(Number)
   return [name,roll,tilt,size,down,right]
  })
  if(!views.length||views.flat().some(v=>Number.isNaN(v)))throw Error('Expected at least one view, such as front or -.6:-1.2:20:0:6')
  mkdirSync('reviews.local',{recursive:true})
  save(`reviews.local/look-${id}-${Date.now()}.png`,await sheet(views.map(view=>({id,cm,view,label:view[0]+' / '+cm+' cm'})),Math.min(3,views.length),option('px',900)))
 }else if(mode==='--pair'){
  const file=rest[1],kind=file.endsWith('.png')?'png':file.endsWith('.webp')?'webp':'jpeg'
  const photo=`data:image/${kind};base64,`+readFileSync(file).toString('base64')
  const at=Object.fromEntries(Object.entries({x:'',y:'',scale:'',span:20,down:0,right:0}).map(([name,value])=>{
   if(value===''&&!rest.some(a=>a.startsWith(name+'=')))throw Error('Expected '+name+'=')
   return [name,option(name,value)]
  }))
  mkdirSync('reviews.local',{recursive:true})
  save(`reviews.local/pair-${id}-${Date.now()}.png`,await page.evaluate(a=>window.pair(...a),[id,1000,photo,at]))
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
