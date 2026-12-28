import * as T from 'three'
import type {Reading} from '../clock.ts'
import type {Pair} from './geometry.ts'
import {canvasTex,repaint} from './materials.ts'

// Date and weekday wheels. A watch paints what stands in its window with `calendarTex` instead of `canvasTex`,
// and the app turns the wheels to today together with the hands. In photos they show what the maker's picture shows.

const {floor,min,max,round}=Math
const mod=(a:number,b:number)=>((a%b)+b)%b

export type Wheel='date'|'weekday'
const PLACES:Record<Wheel,number>={date:31,weekday:7}
/** What the maker's picture shows: the date from 1 to 31, and the weekday from 0 for Sunday. */
export type Posed=Partial<Record<Wheel,number>>
/** Left, top, width and height of the opening, in the units of the canvas. */
export type Opening=[number,number,number,number]
/** Where the numeral goes as the next one takes its place: down at 3 o'clock, left at 6. A function moves the canvas by a share of a step. */
export type Way='down'|'left'|((share:number)=>void)
/** Draws one place of a wheel. `posed` says that it is the one in the maker's picture. */
type Draw=(value:number,posed:boolean)=>void
/** Draws what the opening shows of a wheel, which is two numerals while it turns. */
export type Roll=(wheel:Wheel,opening:Opening,draw:Draw,way?:Way)=>void

export const WEEKDAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']

/**
 * Where a wheel stands, counted from 0. It takes the short way round, as the hands do, and
 * rests at each place like one held by its jumper: the numerals click past, they don't glide.
 */
export function wheelAt(wheel:Wheel,posed:number,{turn,today}:Pick<Reading,'turn'|'today'>){
 const places=PLACES[wheel],from=wheel==='date'?posed-1:posed,to=wheel==='date'?today.getDate()-1:today.getDay()
 const way=mod(to-from+places/2,places)-places/2,at=from+turn*way,place=floor(at+1e-6)
 const t=max(0,min(1,(at-place-.2)/.6))
 return mod(place+round(t*t*(3-2*t)*200)/200,places)
}

const turners=new WeakMap<T.Texture,(now:Reading)=>boolean>()

/** A painted texture with a date, a weekday or both. */
export function calendarTex(w:number,h:number,posed:Posed,paint:(c:CanvasRenderingContext2D,roll:Roll)=>void){
 const wheels=Object.keys(posed) as Wheel[],shown:Posed={}
 for(const wheel of wheels)shown[wheel]=wheelAt(wheel,posed[wheel]!,{turn:0,today:new Date(0)})
 const tex=canvasTex(w,h,c=>paint(c,(wheel,[x,y,width,height],draw,way='down')=>{
  if(posed[wheel]===undefined)return
  const at=shown[wheel]!,place=floor(at),share=at-place
  const one=(index:number,moved:number)=>{
   const value=mod(index,PLACES[wheel])+(wheel==='date'?1:0)
   c.save()
   if(moved){
    if(typeof way==='function')way(moved)
    else if(way==='down')c.translate(0,moved*height)
    else c.translate(-moved*width,0)
   }
   draw(value,value===posed[wheel])
   c.restore()
  }
  c.save()
  if(share||place!==(posed[wheel]!-(wheel==='date'?1:0))){c.beginPath();c.rect(x,y,width,height);c.clip()}
  one(place,share)
  if(share)one(place+1,share-1)
  c.restore()
 }))
 if(wheels.length)turners.set(tex,now=>{
  let turned=false
  for(const wheel of wheels){
   const at=wheelAt(wheel,posed[wheel]!,now)
   if(at===shown[wheel])continue
   shown[wheel]=at
   turned=true
  }
  if(turned)repaint(tex)
  return turned
 })
 return tex
}
/** The same in mm around the middle of a window, for one that lies over a painted dial. */
export function windowTex(w:number,h:number,posed:Posed,paint:(c:CanvasRenderingContext2D,roll:Roll)=>void,fine=160){
 return calendarTex(round(w*fine),round(h*fine),posed,(c,roll)=>{
  c.scale(fine,fine);c.translate(w/2,h/2)
  paint(c,roll)
 })
}
export const hasWheels=(tex:T.Texture)=>turners.has(tex)
/** What sets the wheels of a watch to the time, from its painted textures. Each says whether anything changed. */
export const wheelsOf=(textures:Iterable<T.Texture>)=>[...textures].flatMap(tex=>turners.get(tex)??[])

// Skeletons of the grotesque numerals on most date wheels, inside a square of 1. The 9 is the 6 turned round.
const SIX='M.95 .17C.86 .05 .72 0 .53 0C.17 0 0 .22 0 .54C0 .84 .18 1 .51 1C.82 1 1 .87 1 .68C1 .49 .82 .37 .53 .37C.25 .37 .04 .5 0 .66'
const DIGITS=[
 'M.5 0C.14 0 0 .2 0 .5C0 .8 .14 1 .5 1C.86 1 1 .8 1 .5C1 .2 .86 0 .5 0Z',
 'M0 .25C.5 .2 .85 .11 1 0V1',
 'M.03 .28C.05 .08 .22 0 .5 0C.8 0 .97 .1 .97 .28C.97 .5 .62 .57 .31 .72C.12 .81 .02 .89 0 1H1',
 'M.05 .2C.11 .06 .26 0 .49 0C.78 0 .94 .09 .94 .245C.94 .4 .76 .48 .4 .48C.8 .48 1 .58 1 .74C1 .91 .8 1 .5 1C.2 1 .03 .92 0 .78',
 'M.76 1V0L0 .71H1',
 'M.92 0H.2L.09 .47C.2 .39 .35 .355 .53 .355C.83 .355 1 .47 1 .67C1 .88 .81 1 .5 1C.2 1 .04 .92 0 .78',
 SIX,
 'M0 0H1C.68 .26 .43 .6 .37 1',
 'M.5 .47C.22 .47 .09 .37 .09 .235C.09 .1 .22 0 .5 0C.78 0 .91 .1 .91 .235C.91 .37 .78 .47 .5 .47C.18 .47 0 .58 0 .735C0 .89 .18 1 .5 1C.82 1 1 .89 1 .735C1 .58 .82 .47 .5 .47Z',
 SIX
]
export interface Figures {
 /** Middle of the number. */
 x:number;y:number
 /** Height of the numerals and width of the pen. */
 height:number;pen:number
 /** Width of a single numeral, and of 20 with its gap, as wheels have wider numerals up to 9. */
 one:number;two:number
 gap?:number
}
/** Numerals drawn with an even pen, in the colour of `strokeStyle`. */
export function figures(c:CanvasRenderingContext2D,value:number,{x,y,height,pen,one,two,gap=pen*1.1}:Figures){
 const text=String(value),wide=text.length>1?(two-gap)/2:one
 const widths=[...text].map(d=>d==='1'?max(pen*1.7,wide*.44):wide)
 let left=x-(widths.reduce((a,b)=>a+b,0)+gap*(text.length-1))/2
 const line=new Path2D()
 for(const [i,digit] of [...text].entries()){
  const w=widths[i]-pen,h=height-pen,x0=left+pen/2,y0=y-h/2
  // The stem of a 1 has no pen beyond its flag.
  line.addPath(new Path2D(DIGITS[+digit]),digit==='9'?new DOMMatrix([-w,0,0,-h,x0+w,y0+h]):new DOMMatrix([w,0,0,h,x0,y0]))
  left+=widths[i]+gap
 }
 c.save();c.lineWidth=pen;c.lineCap='butt';c.lineJoin='miter';c.miterLimit=2.2
 c.stroke(line)
 c.restore()
}

export interface Type {
 font:string
 /** Middle of the number and its baseline. */
 x:number;y:number
 /** How far one numeral and two are stretched. */
 one?:number;two?:number;tall?:number
}
/** The same from a font, in the colour of `fillStyle`. */
export function typed(c:CanvasRenderingContext2D,value:number|string,{font,x,y,one=1,two=one,tall=1}:Type){
 const text=String(value)
 c.save();c.translate(x,y);c.scale(text.length>1?two:one,tall)
 c.font=font;c.textAlign='center';c.textBaseline='alphabetic';c.fillText(text,0,0)
 c.restore()
}
/** Text at the scale that puts `like` between two edges, or narrower where it needs to be, with capitals of the given height above the baseline. */
export function fitted(c:CanvasRenderingContext2D,text:string,[from,to]:Pair,baseline:number,height:number,font:string,like=text,pen=0){
 c.save();c.font=font;c.textAlign='left';c.textBaseline='alphabetic'
 const ink=(s:string)=>{const m=c.measureText(s);return {left:m.actualBoundingBoxLeft,wide:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,high:m.actualBoundingBoxAscent}}
 const own=ink(text),model=ink(like),k=(to-from)/max(own.wide,model.wide)
 c.translate((from+to-own.wide*k)/2,baseline);c.scale(k,height/model.high)
 c.fillText(text,own.left,0)
 if(pen){c.lineWidth=pen;c.strokeText(text,own.left,0)}
 c.restore()
}
