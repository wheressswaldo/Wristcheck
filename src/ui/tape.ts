import {$,$$,el,press} from './dom.ts'
import {save,settings,wristRange} from './settings.ts'

const CM_PER_INCH=2.54,TICK=10
// Ten ticks to a numbered mark: a centimetre, or half an inch.
const UNITS={
 cm:{step:.1,perCm:1,digits:1},
 in:{step:.05,perCm:1/CM_PER_INCH,digits:2}
}

export const measureText=(cm:number)=>{
 const {perCm,digits}=UNITS[settings.unit]
 return (cm*perCm).toFixed(digits)+' '+settings.unit
}

/** Wrist size as a tape measure that slides under a mark. */
export function setupTape(move:()=>void){
 const slider=$<HTMLInputElement>('#circumference'),scroller=$('.scroller'),scale=$('.scale'),reading=$('#reading')
 const units=$$<HTMLButtonElement>('#units button')
 let first=0,last=0,wanted=-1

 let range=wristRange(settings.female)
 const unit=()=>UNITS[settings.unit]
 const toTick=(cm:number)=>Math.min(last,Math.max(first,Math.round(cm*unit().perCm/unit().step)))-first
 const toCm=(tick:number)=>Math.min(range.max,Math.max(range.min,(first+tick)*unit().step/unit().perCm))

 function read(){
  reading.textContent=measureText(settings.cm)
  slider.value=String(toTick(settings.cm))
  slider.setAttribute('aria-valuetext',measureText(settings.cm))
 }
 function align(){
  wanted=toTick(settings.cm)*TICK
  scroller.scrollLeft=wanted
 }
 function set(tick:number){
  const cm=toCm(tick)
  if(toTick(settings.cm)===tick)return
  save({cm})
  read()
  move()
 }
 function draw(){
  range=wristRange(settings.female)
  const {step,perCm,digits}=unit()
  first=Math.ceil(range.min*perCm/step-1e-6)
  last=Math.floor(range.max*perCm/step+1e-6)
  slider.max=String(last-first)
  scale.style.setProperty('--steps',String(last-first))
  scale.replaceChildren(...Array.from({length:last-first+1},(_,i)=>{
   const n=first+i,at=`calc(50% + ${(i-(last-first)/2)*TICK}px)`
   const tick=el('i','',n%10?n%5?'':'mid':'major')
   tick.style.left=at
   if(n%10)return [tick]
   const number=el('b',(n*step).toFixed(digits-1))
   number.style.left=at
   return [tick,number]
  }).flat())
  units.forEach(b=>press(b,b.dataset.unit===settings.unit))
  read()
  align()
 }

 scroller.onscroll=()=>{
  // Ignore the scroll that align() itself causes, and any while the panel is hidden.
  if(!scroller.clientWidth||Math.abs(scroller.scrollLeft-wanted)<1)return
  wanted=-1
  set(Math.round(scroller.scrollLeft/TICK))
 }
 scroller.addEventListener('scrollend',()=>{if(scroller.clientWidth&&!dragging)align()})
 slider.oninput=()=>{
  set(+slider.value)
  align()
 }
 // Fingers scroll natively. Give the mouse the same drag.
 let dragging=false,lastX=0
 scroller.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||e.button)return
  e.preventDefault()
  dragging=true
  lastX=e.clientX
  scroller.setPointerCapture(e.pointerId)
 }
 scroller.onpointermove=e=>{
  if(!dragging)return
  scroller.scrollLeft-=e.clientX-lastX
  lastX=e.clientX
 }
 scroller.onlostpointercapture=()=>{
  if(!dragging)return
  dragging=false
  align()
 }
 scroller.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  e.preventDefault()
  scroller.scrollLeft+=Math.sign(e.deltaY)*TICK
 },{passive:false})
 units.forEach(b=>b.onclick=()=>{
  save({unit:b.dataset.unit as 'cm'|'in'})
  draw()
 })
 // The tape has no width while its panel is hidden, so line it up when it appears.
 new ResizeObserver(align).observe(scroller)
 draw()
 return draw
}
