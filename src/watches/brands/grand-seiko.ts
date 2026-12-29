import * as T from 'three'
import {pathRecess} from '../engraving.ts'
import {groupAt,put} from '../geometry.ts'
import type {Pair} from '../geometry.ts'

// Broad-nib cuts, pointed joins and diamond terminals of the maker's lettering.
const letters:Record<string,string>={
  G:'M83 7L69 22L42 9L31 18V79L46 88L54 84V45L42 46L53 33H87L76 44V86L42 100L9 85V30L44 0ZM27 26L18 34V71L27 77Z',
  S:'M78 2L62 20L37 11L25 22V33L75 54V78L43 100L8 91L0 97L14 78L48 90L57 80V68L7 47V24L37 0L67 9Z',
  r:'M1 42L16 30L27 40L39 29L54 39L42 53L28 45V85L36 91L22 100L7 91V48Z',
  a:'M3 49L30 29L58 40V85L65 90L52 100L40 92L25 100L3 90ZM23 43V83L37 90V49Z',
  n:'M0 42L14 30L26 39L43 29L61 41V85L69 90L55 100L41 90V48L27 42V86L33 90L20 100L7 91V49Z',
  d:'M12 5L28 0L63 37V85L67 89L39 100L5 89V50L34 31L45 36ZM25 41V83L43 92V50Z',
  e:'M5 47L35 29L61 51L26 72V83L44 90L57 80L60 84L40 100L5 89ZM26 41V65L43 55Z',
  i:'M7 12L20 1L34 12L20 24ZM0 43L17 30L29 40V83L37 89L21 100L8 91V50Z',
  k:'M6 9L28 0V64L49 29L67 40L40 60L61 86L68 85L56 100L44 94L28 69V86L34 90L19 100L6 91Z',
  o:'M5 46L34 29L62 40V85L34 100L5 89ZM26 40V82L42 91V49Z'
}
const advance=(ch:string)=>ch==='G'?88:ch==='S'?79:ch==='i'||ch===' '?38:ch==='r'?55:68
export function drawSignature(c:CanvasRenderingContext2D,text:string,y:number,w:number,h:number){
 const span=[...text].reduce((sum,ch)=>sum+advance(ch),0)
 c.save(); c.translate(-w/2,y-h/2); c.scale(w/span,h/100)
 for(const ch of text){
  if(ch!==' ')c.fill(new Path2D(letters[ch]),'evenodd')
  c.translate(advance(ch),0)
 }
 c.restore()
}
/** The two capitals as a raised emblem, centred on its group. */
export function emblem(parent:T.Object3D,w:number,h:number,depth:number,material:T.Material){
 const g=groupAt(parent)
 for(const [ch,x] of [['G',-83.5],['S',4.5]] as const)for(const {outline,islands} of pathRecess(letters[ch],1)){
  const at=(points:Pair[])=>points.map(([px,py])=>new T.Vector2((px+x)*w/167,(py+50)*h/100))
  const shape=new T.Shape(at(outline))
  shape.holes=islands.map(points=>new T.Path(at(points)))
  put(g,new T.ExtrudeGeometry(shape,{depth:depth-.04,bevelThickness:.04,bevelSize:.03,bevelOffset:-.03,bevelSegments:1}),material)
 }
 return g
}
