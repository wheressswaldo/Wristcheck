import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {WATCHES,WIDTHS,findWatches} from '../src/catalog.ts'
import {presets} from '../src/environments.ts'
// Set VIEW_URL to test a running site, SHOTS=1 to save pictures, SCENES=1 to picture every scene as well, and
// ONLY=desktop or ONLY=phone to run one half.
const server=process.env.VIEW_URL?null:await preview({preview:{host:'127.0.0.1',port:4173}})
const url=process.env.VIEW_URL||server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const errors=[]
/** Where a size stands on the line, as a share of its length. */
const place=mm=>(mm-WIDTHS[0])/(WIDTHS.at(-1)-WIDTHS[0])
const span=`${WIDTHS[0]}–${WIDTHS.at(-1)} mm`
/** A window with the app loaded, and shorthands for what the checks ask most. */
async function open(options,path=''){
 const context=await browser.newContext(options),page=await context.newPage()
 page.setDefaultTimeout(30000)
 // Without a graphics card one frame takes most of a second, and clicks wait behind it.
 // The checks only need the page, so after loading the watch is drawn for pictures alone.
 await page.addInitScript(()=>{
  window.drawing=true
  for(const name of ['drawElements','drawArrays','drawElementsInstanced']){
   const draw=WebGL2RenderingContext.prototype[name]
   WebGL2RenderingContext.prototype[name]=function(...args){if(window.drawing)draw.apply(this,args)}
  }
 })
 await page.addInitScript(()=>document.addEventListener('webglcontextlost',()=>console.error('WebGL context lost'),true))
 page.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.location(),m.text())}})
 await page.goto(url+path,{waitUntil:'commit'})
 // The loading screen comes first and covers the unfinished page
 await page.locator('#loader').waitFor()
 await ready(page)
 await page.evaluate(()=>{window.drawing=false})
 const name=()=>page.locator('#name').innerText()
 const tiles=()=>page.locator('[data-model]').count()
 const pressed=q=>page.locator(q+'[aria-pressed=true]').innerText()
 const tab=t=>page.locator('#tab-'+t).click()
 // Draws the screen as it is now, so that a fault in drawing shows. Saving it is slow without a graphics card.
 async function picture(file){
  await page.evaluate(async()=>{
   window.drawing=true
   dispatchEvent(new Event('resize'))
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  })
  if(process.env.SHOTS||process.env.SCENES)await page.screenshot({path:file+'.local.png'})
  await page.evaluate(()=>{window.drawing=false})
 }
 return {context,page,name,tiles,pressed,tab,picture}
}
const ready=async page=>{
 await page.locator('#loader').waitFor({state:'detached'})
 await page.locator('#status').waitFor({state:'hidden'})
}

/** Text that ends in dots because its box is too small. */
const cut=page=>page.locator('#name,#details,#wears,#fit-text,#models b,#models span').evaluateAll(all=>all.filter(e=>e.scrollWidth>e.clientWidth&&e.clientWidth).map(e=>e.textContent))

async function desktop(){
 const {context,page,name,tiles,pressed,tab,picture}=await open({viewport:{width:1280,height:800},acceptDownloads:true})
 await picture('desktop')
 const inList=()=>page.evaluate(()=>{const t=document.querySelector('[data-model][aria-pressed=true]').getBoundingClientRect(),l=document.querySelector('#models').getBoundingClientRect();return t.top>=l.top&&t.bottom<=l.bottom})
 assert.ok(await inList())

 for(const id of ['ap-royaloak-41','rolex-gmt-bruce-wayne','rolex-submariner-date']){
  await page.locator(`[data-model=${id}]`).click()
  assert.deepEqual(await cut(page),[],id)
 }

 // A second click on the watch being worn shows its model number, and a third puts it away
 const bubble=page.locator('.bubble.shown'),worn=page.locator('[data-model][aria-pressed=true]')
 assert.equal(await bubble.count(),0)
 await worn.click()
 assert.equal(await bubble.locator('b').innerText(),WATCHES.find(w=>w.id==='rolex-submariner-date').reference)
 await worn.click()
 assert.equal(await bubble.count(),0)

 // The price is the last caption line, below the name and the size
 const price=async id=>{
  // Tiles far from view are empty.
  await page.locator(`[data-model=${id}]`).scrollIntoViewIfNeeded()
  return page.locator(`[data-model=${id}] span`).last().innerText()
 }
 assert.deepEqual([await price('rolex-submariner-date'),await price('patek-nautilus-5711')],['$11,350','$17,000'])
 assert.deepEqual([await price('rolex-gmt-batman'),...await page.locator('[data-model=rolex-gmt-batman]').locator('b,span').allTextContents()],['$11,800','Batman','40 mm','$11,800'])

 // Search and brands
 assert.equal(await tiles(),WATCHES.length)
 const brand=page.locator('#brand'),size=page.locator('#span'),clear=page.locator('#clear')
 assert.equal(await brand.locator('option').count(),new Set(WATCHES.map(w=>w.brand)).size+1)
 assert.ok(await clear.isHidden())
 const query=page.locator('#query')
 await query.fill('mint 36')
 assert.equal(await tiles(),1)
 await query.fill('1263340002')
 assert.equal(await page.locator('[data-model]').first().getAttribute('data-model'),'rolex-datejust-41')
 await query.fill('diver')
 assert.equal(await tiles(),WATCHES.filter(w=>/diver/i.test([w.type,w.name,w.title,w.label].join())).length)
 await query.fill('no matching model')
 assert.equal(await tiles(),0)
 await page.getByRole('button',{name:'Show all watches'}).click()
 assert.equal(await tiles(),WATCHES.length)
 for(const name of ['Tissot','Patek Philippe','Rolex']){
  await brand.selectOption(name)
  assert.equal(await tiles(),WATCHES.filter(w=>w.brand===name).length,name)
 }

 // A range of sizes, together with the brand, by dragging and by key
 const settled=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
 /** Drag from one place on the line to another, as shares of its length between the ends. */
 async function slide(from,to){
  const box=await page.locator('#range').boundingBox(),at=share=>box.x+11+(box.width-22)*share,y=box.y+box.height/2
  await page.mouse.move(at(from),y)
  await page.mouse.down()
  await page.mouse.move(at(to),y,{steps:6})
  await page.mouse.up()
  await settled()
 }
 assert.equal(await size.innerText(),span)
 await slide(1,place(36))
 assert.equal(await size.innerText(),`${WIDTHS[0]}–36 mm`)
 assert.equal(await tiles(),findWatches('Rolex','',[WIDTHS[0],36]).length)
 await brand.selectOption('')
 assert.equal(await tiles(),findWatches('','',[WIDTHS[0],36]).length)
 await picture('desktop-filters')
 // The ends meet, and come apart again the way they are pulled
 await slide(0,1)
 assert.equal(await size.innerText(),'36 mm')
 await slide(place(36),place(40))
 assert.equal(await size.innerText(),'36–40 mm')
 await page.keyboard.press('ArrowLeft')
 await settled()
 assert.equal(await size.innerText(),'36–39 mm')
 // A brand without a watch of this size leaves the list empty.
 await brand.selectOption(WATCHES.find(w=>!findWatches(w.brand,'',[36,39]).length).brand)
 assert.equal(await tiles(),0)
 await clear.click()
 assert.deepEqual([await tiles(),await size.innerText(),await brand.inputValue()],[WATCHES.length,span,''])
 assert.ok(await clear.isHidden())

 // Wearing a watch and its other sizes
 await page.locator('[data-model=rolex-datejust-36]').click()
 assert.deepEqual([await name(),await pressed('#sizes button')],['Rolex Datejust','36'])
 assert.equal(await page.locator('#details').innerText(),'36 mm steel and white gold dress watch')
 assert.equal(await page.locator('[data-model][aria-pressed=true]').count(),1)
 await page.locator('#sizes').getByRole('button',{name:'41'}).click()
 assert.deepEqual([await name(),await pressed('#sizes button')],['Rolex Datejust','41'])
 assert.match(page.url(),/#rolex-datejust-41$/)

 // Each PRX size comes in one color
 await page.locator('[data-model=tissot-prx-40-white]').click()
 await page.locator('#sizes').getByRole('button',{name:'35'}).click()
 assert.match(page.url(),/#tissot-prx-35-ice-blue$/)
 assert.deepEqual(await cut(page),[])
 await picture('desktop-prx')
 await page.locator('[data-model=rolex-datejust-36]').click()

 // Wrist size, by key and by dragging the tape
 await tab('wrist')
 assert.ok(await page.locator('#tones').isVisible()&&await page.locator('#outfits').isVisible())
 assert.equal(await pressed('#arm-type button'),'Male')
 const sleeveNames=()=>page.locator('#outfits button').allTextContents()
 assert.deepEqual(await sleeveNames(),['Knit','Knit + Shirt','Dress shirt','Leather','Trench','Sweatshirt','Denim','Bare arm'])
 const swatch=id=>page.locator('#'+id+' [aria-pressed=true]').getAttribute('aria-label')
 assert.equal(await swatch('tones'),'Skin tone 3')
 assert.ok(await page.locator('#nails').isHidden())
 await page.locator('#hair').getByText('Light').click()
 const femaleAssets=['sleeve-coat.bin','cloth-wool-normal.webp','cloth-wool-shade.webp','arm-female.bin','skin-female-normal.webp','skin-female-tint.webp','skin-female-mask.webp']
 const loaded=Promise.all(femaleAssets.map(file=>page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/'+file))))
 await page.locator('#arm-type').getByText('Female').click()
 for(const response of await loaded)assert.ok(response.ok(),response.url())
 assert.ok(await page.locator('#hair').isHidden()&&await page.locator('#hair-label').isHidden())
 assert.equal(await swatch('tones'),'Skin tone 2')
 assert.equal(await swatch('nails'),'Cherry red')
 await page.getByRole('button',{name:'Skin tone 4'}).click()
 await page.getByRole('button',{name:'Natural',exact:true}).click()
 const reading=page.locator('#reading')
 assert.equal(await reading.innerText(),'6.00 in')
 assert.equal(await pressed('#outfits button'),'Wool coat')
 assert.equal(await swatch('colors'),'Cream')
 assert.deepEqual(await sleeveNames(),['Knit','Blouse','Jacket','Lace','Wool coat','Flare','Cardigan','Bare arm'])
 await page.locator('#circumference').focus()
 for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight')
 assert.equal(await reading.innerText(),'6.15 in')
 const tape=await page.locator('#tape').boundingBox(),y=tape.y+30,x=tape.x+tape.width/2
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x+50,y,{steps:5})
 await page.mouse.up()
 assert.equal(await reading.innerText(),'5.90 in')
 await page.locator('[data-unit=cm]').click()
 assert.equal(await reading.innerText(),'15.0 cm')

 assert.equal(await page.locator('#circumference').getAttribute('max'),'80')
 // Sleeves offer only the colours they come in
 async function trySleeve(label,mesh,fabric,count,colour){
  const files=[`sleeve-${mesh}.bin`,`cloth-${fabric}-normal.webp`,`cloth-${fabric}-shade.webp`]
  if(mesh==='cardigan'||mesh==='lace')files.push(`sleeve-${mesh}-cuff.bin`)
  if(mesh==='jacket')files.push('sleeve-braid.bin','cloth-braid-normal.webp','cloth-braid-shade.webp')
  const loading=Promise.all(files.map(file=>page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/'+file))))
  await page.locator('#outfits').getByText(label,{exact:true}).click()
  for(const response of await loading)assert.ok(response.ok(),response.url())
  assert.equal(await page.locator('#colors button').count(),count)
  await page.locator(`#colors [aria-label="${colour}"]`).click()
  assert.equal(await swatch('colors'),colour)
 }
 await page.locator('#colors [aria-label="Camel"]').click()
 assert.equal(await swatch('colors'),'Camel')
 await trySleeve('Blouse','blouse','dobby',5,'Rose')
 await trySleeve('Jacket','jacket','tweed',5,'Powder blue')
 await trySleeve('Lace','lace','lace',4,'Blush')
 await trySleeve('Cardigan','cardigan','cable',5,'Moss')
 await trySleeve('Flare','flare','crepe',5,'Emerald')
 await page.locator('#outfits button').last().click()
 assert.ok(await page.locator('#cloth').isHidden())
 const knitLoaded=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/sleeve-rib.bin'))
 await page.locator('#outfits button').first().click()
 assert.ok((await knitLoaded).ok())
 assert.ok(await page.locator('#cloth').isVisible())

 // A drag on the watch leaves the set view, and a double-click returns to it
 assert.equal(await pressed('#views button'),'Front')
 await page.mouse.move(400,400)
 await page.mouse.down()
 await page.mouse.move(430,300,{steps:4})
 await page.mouse.up()
 assert.equal(await page.locator('#views button[aria-pressed=true]').count(),0)
 await page.mouse.dblclick(400,400)
 assert.equal(await pressed('#views button'),'Front')

 // The side panel slides away, stays away after a reload, and comes back
 const middle=()=>page.locator('#views').evaluate(e=>{const {left,width}=e.getBoundingClientRect();return Math.round(left+width/2)})
 const handle=page.locator('#fold'),dock=page.locator('#dock')
 assert.ok(await middle()<500)
 await handle.click()
 await dock.waitFor({state:'hidden'})
 await page.waitForTimeout(300)
 assert.equal(await middle(),640)
 await page.reload()
 await ready(page)
 assert.ok(await dock.isHidden())
 assert.equal(await handle.getAttribute('aria-label'),'Show menu')
 await page.evaluate(()=>{window.drawing=false})
 await handle.click()
 await dock.waitFor()
 await tab('wrist')

 // Only the watch, and back
 await page.locator('#solo').click()
 assert.ok(await page.locator('#dock').isHidden())
 await page.locator('#solo').click()
 await page.locator('#dock').waitFor()

 // Saving
 const download=page.waitForEvent('download')
 await page.locator('#save').click()
 assert.equal((await download).suggestedFilename(),'Wristchecker Rolex Datejust 36 mm.png')

 // Choices survive a reload
 // The watch shows ten past ten until it is asked for the local time
 const time=page.locator('#time')
 assert.equal(await time.getAttribute('aria-checked'),'false')
 await time.click()
 assert.equal(await time.getAttribute('aria-checked'),'true')
 await page.locator('#motion').click()
 assert.ok(await page.locator('#speed').isDisabled())
 assert.equal(await page.locator('#motion').getAttribute('aria-checked'),'false')
 await page.reload()
 await ready(page)
 await page.evaluate(()=>{window.drawing=false})
 assert.deepEqual([await name(),await pressed('#sizes button')],['Rolex Datejust','36'])
 assert.equal(await reading.textContent(),'15.0 cm')
 await tab('wrist')
 assert.equal(await pressed('#arm-type button'),'Female')
 assert.equal(await swatch('nails'),'Natural')
 assert.equal(await swatch('tones'),'Skin tone 4')
 await page.locator('#arm-type').getByText('Male',{exact:true}).click()
 assert.equal(await swatch('tones'),'Skin tone 3')
 assert.equal(await pressed('#hair button'),'Light')
 assert.ok(await page.locator('#nails').isHidden()&&await page.locator('#nails-label').isHidden())
 assert.equal(await reading.textContent(),'17.1 cm')
 assert.equal(await pressed('#outfits button'),'Knit + Shirt')
 await trySleeve('Leather','leather','leather',4,'Cognac')
 await trySleeve('Trench','trench','twill',4,'Sand')
 await trySleeve('Denim','denim','denim',4,'Indigo')
 await trySleeve('Sweatshirt','sweatshirt','jersey',5,'Forest')
 await page.locator('#arm-type').getByText('Female').click()
 assert.equal(await swatch('tones'),'Skin tone 4')
 assert.equal(await pressed('#outfits button'),'Knit')
 for(const [key,value] of [['Home','12.0 cm'],['End','20.0 cm']]){
  await page.locator('#circumference').press(key)
  assert.equal(await reading.innerText(),value)
 }
 await page.locator('#arm-type').getByText('Male',{exact:true}).click()
 assert.equal(await reading.innerText(),'17.1 cm')
 assert.equal(await pressed('#outfits button'),'Sweatshirt')
 assert.equal(await swatch('colors'),'Forest')
 assert.equal(await page.locator('#circumference').getAttribute('max'),'90')
 assert.equal(await page.locator('#motion').getAttribute('aria-checked'),'false')
 await picture('desktop-sleeve')
 // The link of a watch that left the catalogue opens its replacement
 await page.goto('about:blank')
 await page.goto(url+'#tissot-prx-35-white')
 await ready(page)
 assert.deepEqual([await name(),await pressed('#sizes button')],['Tissot PRX','35'])
 assert.equal(await page.locator('[data-model=tissot-prx-35-ice-blue]').getAttribute('aria-pressed'),'true')
 await context.close()
}

async function phone(){
 const {context,page,name,tiles,pressed,tab,picture}=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true},'#tissot-prx-38')
 assert.equal(await name(),'Tissot PRX')
 await picture('mobile')
 // The strip changes watches without covering the one on the wrist
 await page.locator('[data-model=tissot-prx-40-white]').tap()
 assert.match(await page.locator('#details').innerText(),/40 mm/)
 assert.match(page.url(),/#tissot-prx-40-white$/)
 await picture('mobile-prx')
 // Long and short captions share a size and keep their natural proportions.
 const auto=page.locator('[data-model=hamilton-khaki-field-auto-38]')
 await auto.scrollIntoViewIfNeeded()
 await auto.locator('b').waitFor()
 assert.ok(await page.locator('#models b').evaluateAll(labels=>{
  const sizes=new Set(labels.map(b=>getComputedStyle(b).fontSize))
  return sizes.size===1&&sizes.has('11px')&&labels.every(b=>
   getComputedStyle(b).fontStretch==='100%'&&b.scrollWidth<=b.clientWidth&&
   [...b.parentElement.querySelectorAll('span')].every(s=>parseFloat(getComputedStyle(s).fontSize)<11))
 }))
 // Animation and its speed are one tap away
 const speed=page.locator('#speed')
 for(const times of ['1x','2x','3x','1x']){
  assert.equal(await speed.innerText(),times)
  await speed.tap()
 }
 await page.reload()
 await ready(page)
 await page.evaluate(()=>{window.drawing=false})
 assert.equal(await speed.innerText(),'2x')
 // The bar at the top fits, with the time switch in it
 await page.locator('#time').tap()
 assert.equal(await page.locator('#time').getAttribute('aria-checked'),'true')
 assert.ok((await page.locator('#tools').boundingBox()).x>=8)
 await page.locator('#motion').tap()
 assert.equal(await page.locator('#motion').getAttribute('aria-checked'),'false')
 // The arrow hides the menu, and brings it back
 const arrow=page.locator('#fold'),menu=page.locator('#dock')
 await arrow.tap()
 await menu.waitFor({state:'hidden'})
 assert.ok(await page.locator('#views').isVisible())
 await arrow.tap()
 await menu.waitFor()
 // The play button keeps its icon while the wrist turns
 await page.locator('#play').tap()
 assert.notEqual(...await page.locator('#play').evaluate(e=>{const {color,backgroundColor}=getComputedStyle(e);return [color,backgroundColor]}))
 await page.locator('#play').tap()
 // The full list closes once a watch is picked
 await page.locator('#browse').tap()
 assert.equal(await tiles(),WATCHES.length)
 await picture('picker')
 await page.locator('#brand').selectOption('Rolex')
 const line=await page.locator('#range').boundingBox()
 await page.touchscreen.tap(line.x+11+(line.width-22)*place(39),line.y+line.height/2)
 assert.equal(await page.locator('#span').innerText(),`${WIDTHS[0]}–39 mm`)
 await picture('picker-filters')
 await page.locator('#clear').tap()
 await page.locator('#query').fill('olive')
 await page.locator('[data-model=rolex-day-date-40]').tap()
 assert.equal(await name(),'Rolex Day-Date')
 assert.ok(await page.locator('#browse').isVisible())
 assert.equal(await tiles(),WATCHES.length)
 // Every tab fits, with nothing cut off or wider than the window
 for(const width of [390,360,320]){
  await page.setViewportSize({width,height:width===320?568:844})
  for(const t of ['wrist','skin','sleeve','scene','watches']){
   await tab(t)
   if(t==='skin'){
    await page.locator('#arm-type').getByText('Female').tap()
    assert.ok(await page.locator('#nails').isVisible()&&await page.locator('#hair').isHidden())
   }
   if(t==='sleeve'){
    const grid=await page.locator('#outfits button').evaluateAll(buttons=>{
     const rows=new Map()
     for(const b of buttons)rows.set(b.offsetTop,(rows.get(b.offsetTop)??0)+1)
     return {rows:[...rows.values()],overflow:buttons.filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.textContent)}
    })
    assert.deepEqual(grid,{rows:[4,4],overflow:[]},`sleeve picker at ${width}`)
   }
   const spill=await page.evaluate(id=>{
    const panel=document.getElementById(id)
    return [panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight,document.documentElement.scrollWidth-innerWidth]
   },t)
   assert.ok(spill.every(d=>d<=1),`${t} at ${width}: ${spill}`)
  }
  const bar=await page.locator('#tools').boundingBox()
  const views=await page.locator('#views').boundingBox()
  assert.ok(views.x>=0&&views.x+views.width<=width,`views at ${width}`)
  assert.ok(bar.x>=0&&bar.x+bar.width<=width,`top bar at ${width}`)
  // The longest names, sizes and references all fit
  for(const id of ['rolex-submariner-date','tissot-prx-38','tissot-prx-35-ice-blue','cartier-santos-large','cartier-tank-small','ap-royaloak-41','patek-calatrava-6119r','rolex-gmt-bruce-wayne','omega-speedmaster','rolex-datejust-31','rolex-datejust-36']){
   await page.locator(`[data-model=${id}]`).tap()
   assert.deepEqual(await cut(page),[],`${id} at ${width}`)
   // The arrow has its own space beside the sizes
   await page.waitForFunction(()=>{
    const [tip,sizes]=['#fold','#sizes'].map(id=>document.querySelector(id).getBoundingClientRect())
    return !sizes.width||tip.right+4<=sizes.left||tip.bottom<=sizes.top
   },null,{timeout:3000})
  }
 }
 // Search and filters fit the narrowest phone, and a phone on its side
 for(const [width,height] of [[320,568],[844,390]]){
  await page.setViewportSize({width,height})
  if(width<height)await page.locator('#browse').tap()
  await page.locator('#brand').selectOption('Patek Philippe')
  const out=await page.evaluate(()=>[...document.querySelectorAll('#watches .find *')].filter(e=>e.getBoundingClientRect().right>innerWidth).map(e=>e.id||e.tagName))
  assert.deepEqual(out,[],`filters at ${width}`)
  assert.ok((await page.locator('#range').boundingBox()).width>100,`size line at ${width}`)
  await page.locator('#clear').tap()
  if(width<height)await page.locator('#watches .done').tap()
 }
 // On a tablet the full list runs down, never sideways
 await page.setViewportSize({width:760,height:1000})
 await page.locator('#browse').tap()
 assert.ok(await page.locator('#models').evaluate(e=>e.scrollWidth<=e.clientWidth))
 await page.locator('#watches .done').tap()
 // Dark scenes bring dark controls, and the lighting filter narrows the list
 await tab('scene')
 await page.waitForFunction(()=>[...document.querySelectorAll('#scenes img')].slice(0,2).every(i=>i.complete&&i.naturalWidth===300))
 for(const key of ['day','evening','night','all']){
  await page.locator(`#scene-light [data-light=${key}]`).tap()
  const expected=key==='all'?presets.length:presets.filter(p=>p.light===key).length
  assert.equal(await page.locator('#scenes button:visible').count(),expected,`scene filter ${key}`)
  assert.equal(await page.locator('#browse-scenes span').innerText(),`All ${expected}`)
 }
 // The full list of scenes closes once one is picked
 await page.locator('#browse-scenes').tap()
 await page.locator('#scene-light [data-light=night]').tap()
 await page.locator('#scenes button:visible').filter({hasText:'Night'}).tap()
 assert.ok(await page.locator('#browse-scenes').isVisible())
 await page.locator('html[data-ui=dark]').waitFor()
 await ready(page)
 assert.match(await pressed('#scenes button'),/Night/)
 await page.locator('#scene-light [data-light=all]').tap()
 if(process.env.SCENES)for(const [i,button] of (await page.locator('#scenes button').all()).entries()){
  // A scene paints its reflections once, as it opens
  await page.evaluate(()=>{window.drawing=true})
  await button.tap()
  await page.waitForTimeout(1500)
  await ready(page)
  await picture('scene'+i)
 }
 await context.close()
}

try{
 const {ONLY}=process.env
 await Promise.all([ONLY!=='phone'&&desktop(),ONLY!=='desktop'&&phone()])
 assert.equal(errors.length,0)
}finally{await browser.close();await server?.close()}
