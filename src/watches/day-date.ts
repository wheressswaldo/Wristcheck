import * as T from 'three'
import {calendarTex} from './calendar.ts'
import {inscription} from './dial-print.ts'
import {box,facets,grid,groupAt,put,tau} from './geometry.ts'
import type {Pair,Point} from './geometry.ts'
import {sharedStd} from './materials.ts'
import {metal} from './metal.ts'

const {sin,cos,min,PI:pi}=Math

/** Radii of the day window at the dial surface and of the text on the wheel, in mm. */
export interface DayWindow {inner:number;outer:number;text:number;width:number}
const HALF=.44,DEEP=.32,SLANT=.36
/** Room for the longest day, as an angle. */
const LONGEST=.8

// In the maker's pictures it is Monday the 28th. The letters follow the arc of the wheel.
const NAMES=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const wheelCache=new Map<string,T.MeshStandardMaterial>()
const WHEEL={width:12,height:4.5,px:110}
function getWheel({text,width}:DayWindow){
 const key=`${text},${width}`
 let wheel=wheelCache.get(key)
 if(!wheel){
  wheel=sharedStd({map:calendarTex(WHEEL.width*WHEEL.px,WHEEL.height*WHEEL.px,{weekday:1},(c,roll)=>{
   c.fillStyle='#f4f4f3';c.fillRect(0,0,c.canvas.width,c.canvas.height)
   c.scale(WHEEL.px,WHEEL.px);c.translate(WHEEL.width/2,WHEEL.height/2+text)
   c.fillStyle='#121114'
   roll('weekday',[-WHEEL.width/2,-text-WHEEL.height/2,WHEEL.width,WHEEL.height],value=>{
    const name=NAMES[value],step=min(width/5.75,LONGEST*text/(name.length-.2))/text,narrow=step*text*5.75/width
    for(const [i,ch] of [...name].entries()){
     c.save();c.rotate((i-(name.length-1)/2)*step)
     inscription(c,ch,-text,('MW'.includes(ch)?1.24:ch==='I'?.16:1.06)*narrow,.86,15)
     c.restore()
    }
   // The wheel turns about the pinion, and the next day comes from the left.
   },share=>c.rotate(share*2.1*HALF))
  }),metalness:0,roughness:.8,side:T.DoubleSide})
  wheelCache.set(key,wheel)
 }
 return wheel
}

/** The dial with its arched day window. Sloped lips lead down to the wheel. */
export function calendar(p:T.Group,radius:number,window:DayWindow,material:T.Material,lip:T.Material){
 const dial=new T.Shape()
 dial.absarc(0,0,radius,0,tau,false)
 const cut=new T.Path()
 cut.absarc(0,0,window.outer,pi/2-HALF,pi/2+HALF,false)
 cut.absarc(0,0,window.inner,pi/2+HALF,pi/2-HALF,true)
 cut.closePath()
 dial.holes.push(cut)
 const g=new T.ShapeGeometry(dial,192)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getY(i)/(2*radius))
 put(p,g,material).receiveShadow=true
 const middle=(window.inner+window.outer)/2
 const at=(a:number,r:number,v:number):Point=>{
  const angle=a*(HALF-SLANT*v/middle),d=r+(r<middle?1:-1)*SLANT*v
  return [d*sin(angle),d*cos(angle),-DEEP*v]
 }
 for(const r of [window.inner,window.outer])put(p,grid(64,1,(u,v)=>at(2*u-1,r,v)),lip)
 for(const side of [-1,1])put(p,grid(1,1,(u,v)=>at(side,u?window.outer:window.inner,v)),lip)
 put(p,new T.PlaneGeometry(WHEEL.width,WHEEL.height),getWheel(window),0,window.text,-DEEP)
}

/** Applied strokes and hands: a raised ridge along the middle and two polished planes. */
export function ridged(p:T.Object3D,m:T.Material,[a,b,c,d]:[Pair,Pair,Pair,Pair],edge:number,crest:number,z=0){
 const mid=([x0,y0]:Pair,[x1,y1]:Pair):Point=>[(x0+x1)/2,(y0+y1)/2,z+crest]
 const at=([x,y]:Pair,h:number):Point=>[x,y,z+h]
 const near=[at(a,0),at(a,edge),mid(a,b),at(b,edge),at(b,0)],far=[at(d,0),at(d,edge),mid(d,c),at(c,edge),at(c,0)]
 return facets(p,[near,far,...[0,1,2,3].map(i=>[near[i],near[i+1],far[i+1],far[i]])],m)
}

// Roman numerals of the Day-Date 40. Every stroke ends on the same two lines, so
// slanted strokes have slanted ends. X runs clockwise, Y points outward.
const LOW=10.62,HIGH=13.9,STROKE=.75
function roman(holder:T.Group,hour:number,m:T.Material){
 const bar=(low:number,high:number,w=STROKE)=>ridged(holder,m,[[low-w/2,LOW],[low+w/2,LOW],[high+w/2,HIGH],[high-w/2,HIGH]],.24,.42)
 if(hour===10){
  bar(.78,-1.1,.82)
  // The two short polished strokes end at the sides of the horizontal bar.
  ridged(holder,m,[[-1.44,LOW],[-.8,LOW],[-.33,11.35],[-.67,11.94]],.24,.3)
  ridged(holder,m,[[.02,13.04],[.38,12.43],[1.13,HIGH],[.46,HIGH]],.24,.3)
 }else if(hour===6){
  bar(1.07,1.24)
  bar(-.53,-1.66)
  ridged(holder,m,[[-.47,11.86],[-.1,10.81],[.58,HIGH],[-.07,HIGH]],.24,.31)
 }else if(hour===8){
  for(const x of [.02,1.08,2.14])bar(x,x)
  bar(-1.34,-2.61)
  ridged(holder,m,[[-1.38,11.99],[-.88,10.88],[-.47,HIGH],[-1.09,HIGH]],.24,.31)
 }else{
  const count=hour===2||hour===4?hour:1
  for(let j=0;j<count;j++)bar((j-(count-1)/2)*1.07,(j-(count-1)/2)*1.07)
 }
}

const gem=metal('diamond','polish')
gem.uniforms.alloy.value.setScalar(1.45)
/** Outline of a rectangle with cut corners, and the same outline further in. */
const octagon=(w:number,h:number,cut:number,z:number):Point[]=>
 [[w/2-cut,h/2],[w/2,h/2-cut],[w/2,cut-h/2],[w/2-cut,-h/2],[cut-w/2,-h/2],[-w/2,cut-h/2],[-w/2,h/2-cut],[cut-w/2,h/2]].map(([x,y])=>[x,y,z])
const band=(a:Point[],b:Point[])=>a.map((p,i)=>[p,a[(i+1)%a.length],b[(i+1)%a.length],b[i]])

function diamond(holder:T.Group,baguette:boolean,radius:number,m:T.Material){
 const seat=groupAt(holder,0,radius)
 const [w,h,cut]=baguette?[2.08,4.11,.52]:[2.38,2.38,.5]
 const rings=[octagon(w,h,cut,0),octagon(w,h,cut,.34),octagon(w-.42,h-.42,cut-.1,.56),octagon(w-.62,h-.62,cut-.16,.52),octagon(w-.66,h-.66,cut-.17,.2)]
 facets(seat,rings.slice(1).flatMap((ring,i)=>band(rings[i],ring)),m)
 if(!baguette)facets(seat,[octagon(w-.62,h-.62,cut-.16,.44)],m)
 const faces:Point[][]=[]
 if(baguette){
  // Emerald cut: parallel steps around a long table, with the pavilion seen through it.
  const steps=[octagon(1.5,3.46,.3,.4),octagon(1.24,3.2,.25,.55),octagon(1.02,2.98,.21,.63)]
  faces.push(...band(steps[0],steps[1]),...band(steps[1],steps[2]))
  const x=.51,y=1.49,end=.3
  const heights=[.61,.56,.63,.57,.62,.55,.61]
  for(let i=0;i<6;i++){
   const at=(k:number)=>-x+k*x/3
   faces.push([[at(i),-y+end,heights[i]],[at(i+1),-y+end,heights[i+1]],[at(i+1),y-end,heights[i+1]],[at(i),y-end,heights[i]]])
  }
  for(const s of [-1,1])faces.push([[-x,s*(y-end),.61],[x,s*(y-end),.61],[x*.6,s*y,.52],[-x*.6,s*y,.52]],[[-x,s*(y-end),.61],[-x*.6,s*y,.52],[-x,s*y,.6]],[[x,s*(y-end),.61],[x*.6,s*y,.52],[x,s*y,.6]])
 }else{
  const ring=(n:number,r:number,z:number,turn=0):Point[]=>Array.from({length:n},(_,i)=>[r*sin((i+turn)*tau/n),r*cos((i+turn)*tau/n),z])
  const girdle=ring(16,.76,.42),star=ring(8,.6,.57,.5),table=ring(8,.42,.64),pavilion=ring(8,.24,.55,.5)
  const next=(points:Point[],i:number)=>points[(i+points.length)%points.length]
  for(let i=0;i<8;i++){
   // Kites, upper girdle and star facets of the crown.
   faces.push([next(girdle,2*i),next(girdle,2*i+1),star[i]],[next(girdle,2*i+1),next(girdle,2*i+2),star[i]])
   faces.push([next(girdle,2*i),star[i],table[i],next(star,i-1)],[star[i],next(table,i+1),table[i]])
   // What shows through the table: eight broad arrows with darker gaps.
   faces.push([table[i],next(table,i+1),pavilion[i]],[pavilion[i],next(table,i+1),next(pavilion,i+1)],[pavilion[i],next(pavilion,i+1),[0,0,.6]])
  }
 }
 facets(seat,faces,gem)
 const reach=baguette?[.62,1.6]:[.6,.6]
 for(const sx of [-1,1])for(const sy of [-1,1])
  box(seat,m,sx*reach[0],sy*reach[1],.5,.26,.44,.26,.1).rotation.z=-sx*sy*(baguette?.7:pi/4)
}

/** The round stones beside the day window sit a little lower than their hour. */
export function dayDateMarker(p:T.Object3D,hour:number,m:T.Material,diamonds:boolean){
 const aside=diamonds?({1:.576,11:-.576} as Record<number,number>)[hour]:undefined
 const holder=groupAt(p,0,0,0,-(aside??hour*pi/6))
 if(!diamonds)roman(holder,hour,m)
 else if(hour===6||hour===9)diamond(holder,true,10.56,m)
 else diamond(holder,false,11.42,m)
}
