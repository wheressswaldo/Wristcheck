import type {Viewer} from '../viewer.ts'

const ARROWS:Record<string,[number,number]>={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}

/** Drag to turn, pinch or scroll to zoom, double-click or double-tap to face front. */
export function setupGestures(canvas:HTMLCanvasElement,viewer:Viewer,grab:()=>void,front:()=>void){
 const pointers=new Map<number,PointerEvent>()
 let tapped=0,travel=0
 function spread(){
  const [a,b]=[...pointers.values()]
  return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 }
 canvas.onpointerdown=e=>{
  grab()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e)
  viewer.held=true
  travel=pointers.size>1?Infinity:0
 }
 canvas.onlostpointercapture=e=>{
  pointers.delete(e.pointerId)
  viewer.held=pointers.size>0
  viewer.queue()
  if(viewer.held||travel>8)return
  if(e.timeStamp-tapped<320)front()
  tapped=e.timeStamp
 }
 canvas.onpointermove=e=>{
  const previous=pointers.get(e.pointerId)
  if(!previous)return
  const before=pointers.size===2?spread():0,x=e.clientX-previous.clientX,y=e.clientY-previous.clientY
  travel+=Math.hypot(x,y)
  pointers.set(e.pointerId,e)
  if(before)viewer.scale(spread()/before)
  else viewer.turn(x*.005,y*.005)
 }
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  grab()
  viewer.scale(Math.exp(-e.deltaY*.001))
 },{passive:false})
 canvas.onkeydown=e=>{
  const step=ARROWS[e.key]
  if(!step)return
  e.preventDefault()
  grab()
  viewer.turn(...step)
 }
}
