import {$} from './dom.ts'

/** How near a press must be to an end to pick it up where it is, in pixels. */
const REACH=22

/** Two ends on one line that keep a range of whole millimeters. Calls `change` when the range does. */
export function setupRange([min,max]:readonly [number,number],change:()=>void){
 const range=$('#range'),reading=$('#span'),inputs=[$<HTMLInputElement>('#smallest'),$<HTMLInputElement>('#largest')]
 const ends=[min,max],steps=Math.max(1,max-min)

 function show(){
  const [from,to]=ends
  range.style.setProperty('--from',String((from-min)/steps))
  range.style.setProperty('--to',String((to-min)/steps))
  reading.textContent=(from===to?from:from+'–'+to)+' mm'
  inputs.forEach((input,i)=>{
   input.value=String(ends[i])
   input.setAttribute('aria-valuetext',ends[i]+' mm')
  })
 }
 /** Move one end, no further than the other. */
 function move(end:number,mm:number){
  const to=end?Math.min(max,Math.max(ends[0],mm)):Math.max(min,Math.min(ends[1],mm)),changed=to!==ends[end]
  ends[end]=to
  show()
  if(changed)change()
 }
 inputs.forEach((input,end)=>{
  input.min=String(min)
  input.max=String(max)
  input.oninput=()=>move(end,+input.value)
 })

 // The end being dragged: none, or not known yet while both are in one place.
 let held:number|'either'|null=null,offset=0
 const line=()=>{
  const {left,width}=range.getBoundingClientRect(),thumb=range.querySelector('b')!.offsetWidth
  return {start:left+thumb/2,step:(width-thumb)/steps}
 }
 function drag(x:number){
  const {start,step}=line(),mm=Math.round(min+(x-offset-start)/step)
  if(held==='either'){
   if(mm===ends[0])return
   hold(mm<ends[0]?0:1)
  }
  if(typeof held==='number')move(held,mm)
 }
 function hold(end:number){
  held=end
  inputs[end].focus({preventScroll:true})
 }
 range.onpointerdown=e=>{
  if(e.button)return
  // Keeps the press from taking the focus off the end again.
  e.preventDefault()
  range.setPointerCapture(e.pointerId)
  const {start,step}=line(),[from,to]=ends.map(mm=>e.clientX-start-(mm-min)*step)
  const near=Math.abs(from)<=Math.abs(to)?from:to
  offset=Math.abs(near)<=REACH?near:0
  if(ends[0]!==ends[1])hold(near===from?0:1)
  else held='either'
  drag(e.clientX)
 }
 range.onpointermove=e=>{if(held!==null)drag(e.clientX)}
 range.onlostpointercapture=()=>{held=null}

 show()
 return {
  value:()=>[ends[0],ends[1]] as const,
  narrowed:()=>ends[0]>min||ends[1]<max,
  reset(){
   ends[0]=min
   ends[1]=max
   show()
  }
 }
}
