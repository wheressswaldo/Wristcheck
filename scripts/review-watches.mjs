import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {WATCHES} from '../src/catalog.ts'

// Only this local server exposes the camera controls. Render the real application.
const thumbnails=process.argv.includes('--thumbnails')
const dials=process.argv.includes('--dials')
const single=process.argv[2]==='--watch'
const entry=single?WATCHES.find(w=>w.id===process.argv[3]):undefined
if(single&&(!entry||process.argv.length!==4))throw Error('Expected --watch followed by one catalogue ID')
const cm=Number(thumbnails||dials||single?17:process.argv[2]??17)
if(single)mkdirSync('reviews.local',{recursive:true})
const output=single?mkdtempSync('reviews.local/'+entry.id+'-'):''
const server=await createServer({
 server:{host:'127.0.0.1',watch:null},
 plugins:[{name:'review-camera',transform(source,id){
  if(id.endsWith('/src/main.ts'))return source+`
   window.reviewWatch=async(id,x,y,cm,span=64)=>{
    current=WATCHES.find(w=>w.id===id)
    size.value=cm
    await update()
    const watch=arm.getObjectByName('watch')
    if(${single}){
     if(current.beatRate!==null&&!watch.getObjectByName('seconds-hand'))throw Error('Missing seconds-hand for '+id)
     watch.traverse(obj=>{
      if(obj.scale.x<0||obj.scale.y<0||obj.scale.z<0)throw Error('Negative scale in '+id+': '+(obj.name||obj.type))
      const pos=obj.geometry?.attributes?.position
      if(pos)for(let i=0;i<pos.array.length;i++)if(!Number.isFinite(pos.array[i]))throw Error('Non-finite vertex in '+id+': '+(obj.name||obj.type))
     })
    }
    if(${thumbnails}){
     for(const child of watch.parent.children)child.visible=child===watch
    }
    roll=x
    tilt=y
    view.angle=0
    zoom=Math.max(view.width,view.height)/span
    draw(true)
    if(renderer.getContext().isContextLost())throw Error('Lost WebGL context for '+id)
    return canvas
   }`
 }}]
})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const size=dials||single?1080:360
 const page=await browser.newPage({viewport:{width:size,height:size}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.reviewWatch)
 if(thumbnails){
  mkdirSync('public/watches',{recursive:true})
  for(const {id} of WATCHES){
   const data=await page.evaluate(async id=>{
    const image=document.createElement('canvas')
    image.width=image.height=180
    const context=image.getContext('2d')
    context.imageSmoothingQuality='high'
    context.drawImage(await window.reviewWatch(id,0,0,17,56),0,0,180,180)
    return image.toDataURL('image/webp',.93)
   },id)
   if(errors.length)throw Error(errors.join('\n'))
   writeFileSync('public/watches/'+id+'.webp',Buffer.from(data.split(',')[1],'base64'))
  }
 }else if(dials||single){
  // 2160 / 38.4 mm gives ten times the pixels/mm of the 360 / 64 mm overview.
  for(const {id} of single?[entry]:WATCHES){
   const png=await page.evaluate(async({id,cm})=>{
    const input=document.querySelector('#Wrist input')
    if(!(cm>=+input.min&&cm<=+input.max))throw Error('Invalid wrist circumference')
    const image=document.createElement('canvas')
    image.width=image.height=2160
    const source=await window.reviewWatch(id,0,0,cm,38.4)
    if(source.width<image.width)throw Error('Insufficient render resolution for '+id)
    image.getContext('2d').drawImage(source,0,0,image.width,image.height)
    return image.toDataURL()
   },{id,cm})
   if(errors.length)throw Error(errors.join('\n'))
   const file=single?output+'/dial.png':`review-${cm}-dial-${id}.local.png`
   writeFileSync(file,Buffer.from(png.split(',')[1],'base64'))
   console.log(file)
  }
 }
 if(single){
  await page.setViewportSize({width:360,height:360})
  const sheet=await page.evaluate(async id=>{
   const input=document.querySelector('#Wrist input')
   const sizes=[Number(input.min),17,Number(input.max)]
   const views=[['Front',0,0],['Angle',-.64,.42],['Profile',.08,-1.28],['Strap end',1.25,.08]]
   const canvas=document.createElement('canvas')
   canvas.width=views.length*360
   canvas.height=sizes.length*384
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#393534'
   ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.fillStyle='white'
   ctx.font='14px sans-serif'
   for(const [row,wrist] of sizes.entries())for(const [col,[name,x,y]] of views.entries()){
    ctx.drawImage(await window.reviewWatch(id,x,y,wrist),col*360,row*384,360,360)
    ctx.fillText(name+' / '+wrist+' cm',col*360+10,row*384+377)
   }
   return canvas.toDataURL()
  },entry.id)
  if(errors.length)throw Error(errors.join('\n'))
  writeFileSync(output+'/fit.png',Buffer.from(sheet.split(',')[1],'base64'))
  const template=readFileSync('docs/WATCH-REVIEW.md','utf8')
  const title=[entry.brand,entry.label,entry.reference,entry.id].join(' / ')
  writeFileSync(output+'/review.md',template.replace('<watch>',title))
  console.log(output+'/review.md generated. Photo comparison pending.')
 }else if(!thumbnails&&!dials)for(const [name,x,y] of [['front',0,0],['angle',-.64,.42],['profile',.08,-1.28]]){
  const png=await page.evaluate(async({ids,x,y,cm})=>{
   const input=document.querySelector('#Wrist input')
   if(!(cm>=+input.min&&cm<=+input.max))throw Error('Invalid wrist circumference')
   const sheet=document.createElement('canvas')
   sheet.width=4*360
   sheet.height=Math.ceil(ids.length/4)*384
   const ctx=sheet.getContext('2d')
   ctx.fillStyle='#393534'
   ctx.fillRect(0,0,sheet.width,sheet.height)
   ctx.font='14px sans-serif'
   ctx.fillStyle='white'
   for(const [i,id] of ids.entries()){
    const left=i%4*360, top=Math.floor(i/4)*384
    ctx.drawImage(await window.reviewWatch(id,x,y,cm),left,top,360,360)
    ctx.fillText(id+'   /   '+cm+' cm',left+10,top+377)
   }
   return sheet.toDataURL()
  },{ids:WATCHES.map(w=>w.id),x,y,cm})
  if(errors.length)throw Error(errors.join('\n'))
  const file=`review-${cm}-${name}.local.png`
  writeFileSync(file,Buffer.from(png.split(',')[1],'base64'))
  console.log(file)
 }
}finally{
 await browser?.close()
 await server.close()
}
