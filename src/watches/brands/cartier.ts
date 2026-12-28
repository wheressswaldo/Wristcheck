import {sharedStd} from '../materials.ts'

/** Silvered frame between the crystal and the dial. */
export const seat=sharedStd({color:0xbfc0be,roughness:.42,metalness:.3,envMapIntensity:.6})

// Cartier draws its numerals to fit the place, not from a typeface. Strokes
// run between two lines beside the railway and lean toward the pinion, so
// each dial stores where every stroke starts and ends. Everything is in mm.

type Span=[from:number,to:number]
/** Broad stroke: its two edges on the inner line, then on the outer line. */
type Bar=[number,number,number,number]
interface Numeral {
 bars?:Bar[]
 /** Thin strokes, from the inner to the outer line. */
 hairs?:Span[]
 /** V: apex on the inner line, end of the thin stroke, edges of the broad one and the share of the thin stroke that is drawn. */
 wedge?:[apex:number,hair:number,near:number,far:number,drawn?:number]
 /** Serifs along each line. */
 inner:Span[]
 outer:Span[]
}
export interface CartierDial {
 /** Distance of the two lines from the pinion on the sides at 12, 3, 6 and 9 o'clock. */
 lines:[Span,Span,Span,Span]
 /** Numerals by side. Places count along X at 12 and 6 o'clock and along Y at 3 and 9. */
 numerals:[Numeral[],Numeral[],Numeral[],Numeral[]]
 serif:number
 hair:number
 railway:{outer:Span;inner:Span;corner:number;line:number;five:number}
}

export function cartierDial(c:CanvasRenderingContext2D,{lines,numerals,serif,hair,railway}:CartierDial){
 c.save()
 // Y points up, as on the watch.
 c.scale(1,-1)
 c.fillStyle=c.strokeStyle='#121317'
 c.lineCap='butt'
 lines.forEach(([near,far],side)=>{
  const at=(u:number,v:number):[number,number]=>side===0?[u,v]:side===1?[v,u]:side===2?[u,-v]:[-v,u]
  const area=(...points:Span[])=>{
   c.beginPath()
   for(const p of points)c.lineTo(...at(...p))
   c.fill()
  }
  const line=(a:Span,b:Span,width:number)=>{
   c.lineWidth=width
   c.beginPath();c.moveTo(...at(...a));c.lineTo(...at(...b));c.stroke()
  }
  for(const {bars=[],hairs=[],wedge,inner,outer} of numerals[side]){
   for(const [a,b,d,e] of bars)area([a,near],[b,near],[e,far],[d,far])
   for(const [a,b] of hairs)line([a,near],[b,far],hair)
   if(wedge){
    const [apex,end,broad,edge,drawn=1]=wedge
    // The broad stroke leaves the thin one where their near edges meet.
    const width=Math.abs(edge-broad),t=width/Math.abs(edge-end)
    const fork:Span=[apex+(end-apex)*t,near+(far-near)*t]
    area([apex,near],[edge,far],[broad,far],fork)
    line([apex,near],[apex+(end-apex)*drawn,near+(far-near)*drawn],hair)
   }
   for(const [a,b] of inner)line([a,near],[b,near],serif)
   for(const [a,b] of outer)line([a,far],[b,far],serif)
  }
 })

 const {outer,inner,corner,line,five}=railway
 c.lineWidth=line
 for(const [x,y] of [outer,inner]){
  c.beginPath();c.roundRect(-x,-y,2*x,2*y,corner);c.stroke()
 }
 // Every division points at the pinion and ends on both rails.
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30,dx=Math.sin(a),dy=Math.cos(a)
  const reach=([x,y]:Span)=>Math.min(x/Math.max(1e-6,Math.abs(dx)),y/Math.max(1e-6,Math.abs(dy)))
  const from=reach(inner),to=reach(outer)
  const flat=outer[0]/Math.max(1e-6,Math.abs(dx))>outer[1]/Math.max(1e-6,Math.abs(dy))
  const w=(i%5?line*.85:five)/(flat?Math.abs(dy):Math.abs(dx))/2
  const [ox,oy]=flat?[w,0]:[0,w]
  c.beginPath()
  c.moveTo(dx*from-ox,dy*from-oy);c.lineTo(dx*from+ox,dy*from+oy)
  c.lineTo(dx*to+ox,dy*to+oy);c.lineTo(dx*to-ox,dy*to-oy)
  c.fill()
 }
 c.restore()
}
