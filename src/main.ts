import './style.css'
import {buildArm,loadArm} from './arm/index.ts'
import {HAIR,OUTFITS,TONES} from './arm/outfits.ts'
import type {Outfit} from './arm/index.ts'
import type {WatchEntry} from './catalog.ts'
import {HANDS,POSED_READING} from './clock.ts'
import {loadPhoto,presets} from './environments.ts'
import {radii} from './fit.ts'
import {choices} from './ui/choices.ts'
import {$,drawIcons,painted,wheelSideways} from './ui/dom.ts'
import {drawFit} from './ui/fit.ts'
import {setupGestures} from './ui/gestures.ts'
import {setupLayout} from './ui/layout.ts'
import {sharePhoto} from './ui/photo.ts'
import {setupScenes} from './ui/scenes.ts'
import {save,settings,SPEEDS} from './ui/settings.ts'
import {setupTape} from './ui/tape.ts'
import {setupViews} from './ui/views.ts'
import {currentWatch,describe,fitName,neighbour,setupWatches} from './ui/watches.ts'
import {Viewer} from './viewer.ts'
import {setSwapSpeed,skipSwap,swapWatch} from './swap.ts'
import {findOffset} from './time.ts'
import {buildWatch,fetchWatch,refit} from './watches/index.ts'

// The largest downloads start before anything is built.
const dress=()=>loadArm({hair:settings.hair,outfit:outfit()})
const arriving=Promise.all([dress(),loadWatch()])
// Handled where the first picture waits for it.
arriving.catch(()=>{})

drawIcons()
const canvas=$<HTMLCanvasElement>('#view'),status=$('#status')
let quiet=0
/** Say what is happening over the watch, for good or for a few seconds. */
function say(text:string,seconds=0){
 clearTimeout(quiet)
 status.textContent=text
 status.hidden=!text
 if(seconds)quiet=window.setTimeout(()=>say(''),seconds*1000)
}

const loader=$('#loader')

let viewer:Viewer
try{
 viewer=new Viewer(canvas)
}catch(error){
 loader.remove()
 say('This browser can’t show 3D. Turn on hardware acceleration, or try another browser.')
 throw error
}

// What is on the wrist
let ready=false
function outfit():Outfit{
 const {kind,cloth}=OUTFITS[settings.outfit]
 return kind&&{kind,color:cloth[settings.color].color}
}
const armKey=()=>[settings.tone,settings.hair,settings.outfit,settings.color,viewer.preset.pose].join()
type Built=Awaited<ReturnType<typeof buildWatch>>
let shownArm='',armCm=0,worn:{id:string;cm:number;watch:Built}|null=null,request=0
async function loadWatch(){
 const entry=currentWatch(),{cm}=settings,{a,b}=radii(cm)
 const watch=await buildWatch(entry.id,a,b)
 return {entry,watch,cm}
}
function showArm(){
 const key=armKey(),{cm,tone,hair}=settings
 if(key===shownArm){
  if(cm!==armCm)viewer.resizeArm(armCm=cm)
  return
 }
 viewer.show({arm:buildArm({cm,tone:TONES[tone].color,hair,outfit:outfit(),pose:viewer.preset.pose})})
 shownArm=key
 armCm=cm
}
/** Rebuild only what changed. The last call wins when several overlap. */
async function update(){
 if(!ready)return
 const id=++request
 if(worn?.id!==settings.watch){
  const {watch,entry,cm}=await loadWatch()
  if(id!==request)return
  viewer.show({watch,entry})
  worn={id:entry.id,cm,watch}
 }
 await dress()
 if(id!==request)return
 resize()
 showArm()
}
/** Fit the bracelet to the wrist. Quick enough to follow the tape. */
function resize(){
 const {cm}=settings
 if(!worn||worn.cm===cm)return
 const {a,b}=radii(cm)
 refit(worn.watch,a,b)
 worn.cm=cm
 viewer.queue()
}

/** Finish or stop whatever moves the watch, before something else changes it. */
async function settle(){
 viewer.clearFade()
 await skipSwap()
}

function describeWatch(){
 describe(wear)
 drawFit(currentWatch(),settings.cm)
 document.title=currentWatch().title+' on the wrist, Wristcheck'
}
/** Put a watch on. The controls answer at once, and the model follows. */
async function wear(watch:WatchEntry){
 const changed=watch.id!==settings.watch
 save({watch:watch.id})
 describeWatch()
 list.mark()
 layout.picked()
 list.reveal(true)
 if(!changed||!ready)return
 await painted()
 if(watch.id!==settings.watch)return
 const rollback=()=>{
  if(watch.id!==settings.watch||!worn)return
  say('Couldn’t load the watch. Check your connection and try again.',5)
  save({watch:worn.id})
  describeWatch()
  list.mark()
 }
 if(!settings.animateSwap){
  await settle()
  if(watch.id!==settings.watch)return
  try{
   await viewer.crossfade(update)
  }catch{
   rollback()
  }
  return
 }
 // It downloads while the old one comes off.
 fetchWatch(watch.id)
 const {tone,hair,cm}=settings
 try{
  await swapWatch(viewer,async()=>{
   const next=await loadWatch()
   worn={id:next.entry.id,cm:next.cm,watch:next.watch}
   return next
  },{tone:TONES[tone].color,hair,outfit:outfit(),cm})
 }catch{
  rollback()
  return
 }
 // The wrist may have changed on the way.
 try{
  await update()
 }catch{
  rollback()
 }
}
let armRequest=0,lastArm={tone:settings.tone,hair:settings.hair,outfit:settings.outfit,color:settings.color}
/** Change the arm behind a crossfade. */
async function redraw(changes:Parameters<typeof save>[0]){
 const id=++armRequest
 save(changes)
 await settle()
 await painted()
 if(id!==armRequest)return
 try{
  await dress()
 }catch{
  if(id!==armRequest)return
  save(lastArm)
  showTone(lastArm.tone)
  showHair(lastArm.hair)
  showOutfit(lastArm.outfit)
  showCloth()
  say('Couldn’t load the sleeve. Check your connection and try again.',5)
  return
 }
 if(id!==armRequest)return
 lastArm={tone:settings.tone,hair:settings.hair,outfit:settings.outfit,color:settings.color}
 await viewer.crossfade(update)
}

const list=setupWatches(watch=>void wear(watch))
const layout=setupLayout(viewer,()=>list.reveal(),()=>scenes.reveal(),()=>list.clear())
const views=setupViews(viewer,settle)
setupGestures(canvas,viewer,()=>{void settle();views.release()},()=>void views.show('front'))
let measuring=0
setupTape(()=>{
 describeWatch()
 // One refit a frame, however fast the tape runs.
 measuring||=requestAnimationFrame(async()=>{
  measuring=0
  await settle()
  await update()
 })
})
const showTone=choices('#tones',TONES.map(({name,color})=>({name,swatch:color})),settings.tone,tone=>void redraw({tone}))
const showHair=choices('#hair',HAIR.map(name=>({name})),settings.hair,hair=>void redraw({hair}))
function showCloth(){
 const {cloth}=OUTFITS[settings.outfit]
 $('#cloth').hidden=!cloth.length
 choices('#colors',cloth.map(({name,color,swatch=color})=>({name,swatch})),settings.color,color=>void redraw({color}))
}
const showOutfit=choices('#outfits',OUTFITS,settings.outfit,index=>{
 // Keep the colour when the new sleeve comes in it too.
 const name=OUTFITS[settings.outfit].cloth[settings.color]?.name
 const color=Math.max(0,OUTFITS[index].cloth.findIndex(c=>c.name===name))
 void redraw({outfit:index,color})
 showCloth()
})
showCloth()

// Scenes
const themeColor=document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
/** Dark places get dark controls, so they don't glare beside a dim watch. */
function matchScene(index:number){
 const ui=presets[index].power<2?'dark':'light'
 document.documentElement.dataset.ui=ui
 if(themeColor)themeColor.content=ui==='dark'?'#1b1c1f':'#c3c5c8'
 // The loading screen of the next visit starts in the same colors.
 try{localStorage.setItem('wristcheck-ui',ui)}catch{/* Private windows may refuse. */}
}
let wanted=settings.scene
async function visit(index:number){
 wanted=index
 const next=presets[index]
 await settle()
 const slow=setTimeout(()=>say('Loading '+next.title),250)
 try{
  await loadPhoto(next)
  if(wanted!==index)return
  views.release()
  await viewer.crossfade(async()=>{
   if(!await viewer.setScene(index))return
   matchScene(index)
   await update()
  })
  if(wanted!==index)return
  save({scene:index})
  views.mark('front')
  say('')
 }catch{
  if(wanted!==index)return
  wanted=settings.scene
  scenes.mark(settings.scene)
  say(`Couldn’t load ${next.title}. Check your connection and try again.`,5)
 }finally{
  clearTimeout(slow)
 }
}
const scenes=setupScenes(settings.scene,index=>{
 layout.picked()
 void visit(index)
})

wheelSideways($('#models'))
wheelSideways($('#scenes'))

// Saving, animation and keys
$('#save').onclick=async()=>{
 await settle()
 const picture=await viewer.capture()
 try{
  if(!picture)throw new Error('No picture')
  await sharePhoto(picture,'Wristcheck '+currentWatch().title+' '+currentWatch().size)
 }catch{
  say('Couldn’t save the photo. Try again.',5)
 }
}
const time=$('#time')
/** Ten past ten, or the viewer's own time. The hands wind to it, unless animation is off. */
function setLocalTime(on:boolean,wind:boolean){
 save({localTime:on})
 time.setAttribute('aria-checked',String(on))
 time.setAttribute('aria-label','Show local time')
 viewer.showLocalTime(on,wind)
 if(on)void checkTime()
}
let checked=-Infinity
/** Correct the device's clock, at most once in ten minutes. Without a connection it has to do as it is. */
async function checkTime(){
 if(performance.now()-checked<6e5)return
 checked=performance.now()
 try{
  await findOffset(offset=>{viewer.clock.offset=offset})
 }catch{
  checked=-Infinity
 }
}
setLocalTime(settings.localTime,false)
time.onclick=()=>setLocalTime(!settings.localTime,settings.animateSwap)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&settings.localTime)void checkTime()})
const motion=$('#motion'),speed=$<HTMLButtonElement>('#speed')
function setAnimation(on:boolean){
 save({animateSwap:on})
 motion.setAttribute('aria-checked',String(on))
 speed.disabled=!on
 motion.setAttribute('aria-label','Animation for watch changes')
 motion.title=on?'Watch changes are animated':'Watch changes are not animated'
}
setAnimation(settings.animateSwap)
motion.onclick=()=>setAnimation(!settings.animateSwap)
/** A change already under way picks the new speed up as well. */
function setSpeed(times:number){
 save({swapSpeed:times})
 setSwapSpeed(times)
 speed.textContent=times+'x'
 speed.title='Animation speed'
 speed.setAttribute('aria-label',`Animation speed ${times}x`)
}
setSpeed(settings.swapSpeed)
speed.onclick=()=>setSpeed(SPEEDS[(SPEEDS.indexOf(settings.swapSpeed)+1)%SPEEDS.length])
const zoomBy=(factor:number)=>{void settle();views.release();viewer.scale(factor)}
const KEYS:Record<string,()=>void>={
 '[':()=>void wear(neighbour(-1)),
 ']':()=>void wear(neighbour(1)),
 '+':()=>zoomBy(1.15),
 '=':()=>zoomBy(1.15),
 '-':()=>zoomBy(1/1.15),
 h:()=>void layout.toggleControls(),
 Escape:layout.back
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 // Letters in the brand menu jump to a brand.
 const typing=e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement&&e.target.type==='search'
 if(!typing||e.key==='Escape')KEYS[e.key.length===1?e.key.toLowerCase():e.key]?.()
})

// First picture
describeWatch()
addEventListener('resize',fitName)
void document.fonts.ready.then(()=>{
 fitName()
 list.reveal()
})
matchScene(settings.scene)
try{
 // Without the photo of the last scene, start in the studio.
 const placed=settings.scene?viewer.setScene(settings.scene).catch(()=>{
  save({scene:0})
  matchScene(0)
  scenes.mark(0)
 }):null
 const [[,{watch,entry,cm}]]=await Promise.all([arriving,placed])
 viewer.show({watch,entry})
 worn={id:entry.id,cm,watch}
 ready=true
 await update()
 viewer.draw()
 loader.classList.add('done')
 setTimeout(()=>loader.remove(),400)
}catch(error){
 loader.remove()
 say('Couldn’t load the watch. Check your connection and reload the page.')
 throw error
}

// Frame rates on this device, for an address that ends in ?fps.
if(new URLSearchParams(location.search).has('fps')){
 const {showRate}=await import('./ui/rate.ts'),wait=(ms:number)=>new Promise(done=>setTimeout(done,ms))
 showRate(viewer,{
  async Turning(){
   viewer.play(true)
   await wait(5000)
   viewer.play(false)
  },
  async Views(){
   for(const name of ['close','side','clasp','front']){
    await views.show(name)
    await wait(720)
   }
  },
  'Watch change':()=>wear(neighbour(1))
 })
}

// The review script drives the real application through this handle.
if(import.meta.env.DEV)Object.assign(window,{wristcheck:{
 viewer,
 async show(id:string,cm:number){
  save({watch:id,cm})
  describeWatch()
  await update()
  // The checks compare it with photos.
  for(const name of HANDS){
   const hand=worn!.watch.getObjectByName(name)
   if(hand)hand.rotation.z=hand.userData.baseAngle
  }
  for(const field of worn!.watch.getObjectByName('screen')?.children??[])field.userData.show(POSED_READING)
 }
}})
