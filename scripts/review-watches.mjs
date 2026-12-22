import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {WATCHES} from '../src/catalog.ts'

// Only this local server exposes the camera controls. Render the real application.
const server=await createServer({
 server:{host:'127.0.0.1',watch:null},
 plugins:[{name:'review-camera',transform(source,id){
  if(id.endsWith('/src/main.ts'))return source+`
   window.reviewWatch=(id,x,y,cm)=>{
    current=WATCHES.find(w=>w.id===id)
    size.value=cm
    update()
    roll=x
    tilt=y
    view.angle=0
    zoom=Math.max(view.width,view.height)/64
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
 const page=await browser.newPage({viewport:{width:360,height:360}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.reviewWatch)
 for(const [name,x,y] of [['front',0,0],['angle',-.64,.42],['profile',.08,-1.28]]){
  const cm=Number(process.argv[2]??17)
  const png=await page.evaluate(({ids,x,y,cm})=>{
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
   ids.forEach((id,i)=>{
    const left=i%4*360, top=Math.floor(i/4)*384
    ctx.drawImage(window.reviewWatch(id,x,y,cm),left,top,360,360)
    ctx.fillText(id+'   /   '+cm+' cm',left+10,top+377)
   })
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
