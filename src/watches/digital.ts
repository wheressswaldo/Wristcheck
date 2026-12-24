import * as T from 'three'
import type {Reading} from '../clock.ts'
import {groupAt,put} from './geometry.ts'
import type {Pair} from './geometry.ts'
import {sharedStd} from './materials.ts'

// Liquid crystal screens. Every segment is a flat shape, so digits stay sharp at any zoom, and a change
// only picks other triangles. The panel, the glass and the print around them belong to the watch.

const {hypot,min}=Math

/** A row of digits or letters, in mm. */
export interface Field {
 name:string
 /** Bottom left corner of the first place. */
 at:Pair
 /** Size of one digit, and the width of its segments. */
 width:number
 height:number
 stroke:number
 /** Clear space between two segments. */
 gap?:number
 /** Left edge of each further place, counted from the first. */
 places?:number[]
 /** How far the top leans to the right, per mm of height. */
 slant?:number
 /** The bars meet from corner to corner and the middle one is a lens, as in newer G-Shock modules. */
 lens?:boolean
 /** Digits of three by five blocks, as in a dot matrix. `gap` lies between the blocks and `stroke` is not used. */
 blocks?:boolean
 /** Segments of its own, as named shapes in mm that bulge outward everywhere, and the segments that each character lights. `stroke` only rounds their corners. */
 cell?:{shapes:[name:string,shape:Pair[]][];lit:Record<string,string>}
 /** What it says. One character for each place, or a space for an empty one. */
 text:(now:Reading)=>string
}
/** A sign that is on or off, such as PM. Lines of `[x, y]` points in mm, drawn with a pen, or dots with a radius. */
export interface Sign {
 name:string
 lines?:Pair[][]
 pen?:number
 dots?:[number,number,number][]
 /** Solid shapes. */
 areas?:Pair[][]
 on:(now:Reading)=>boolean
}

const two=(n:number)=>String(n).padStart(2,'0'),blank=(n:number)=>String(n).padStart(2)
/** What the usual fields say. The hour and the day have no leading zero. */
export const SAYS={
 hours:({hours}:Reading)=>blank((hours+11)%12+1),
 minutes:({minutes}:Reading)=>two(minutes),
 seconds:({seconds}:Reading)=>two(seconds),
 weekday:({day}:Reading)=>['SU','MO','TU','WE','TH','FR','SA'][day.getDay()],
 date:({day}:Reading)=>blank(day.getDate()),
 month:({day}:Reading)=>blank(day.getMonth()+1),
 /** Month and day with a dash, such as 6-30. */
 monthDay:({day}:Reading)=>blank(day.getMonth()+1)+'-'+blank(day.getDate())
}
export const isPm=({hours}:Reading)=>hours>=12

// a is the top. b to f follow clockwise, g is the middle, h and i are the upper and lower half of a post in the centre.
const LIT:Record<string,string>={
 ' ':'','-':'g',
 0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg',
 A:'abcefg',E:'afged',F:'afge',H:'fgbce',M:'abcefhi',O:'abcdef',R:'abcefg',S:'afgcd',T:'ahi',U:'fbcde',W:'fbcdehi'
}

// The same for digits of blocks, row by row from the top left. The letters a to o name the blocks.
const BLOCKS:Record<string,string>={
 ' ':'',0:'abcdfgijlmno',1:'cfilo',2:'abcfghijmno',3:'abcfghilmno',4:'acdfghilo',5:'abcdghilmno',6:'abcdghijlmno',7:'abcfilo',8:'abcdfghijlmno',9:'abcdfghilmno'
}
function blocks({width:w,height:h,gap=.05}:Field):Record<string,Pair[]>{
 const x=(w+gap)/3,y=(h+gap)/5
 return Object.fromEntries([...'abcdefghijklmno'].map((name,i)=>{
  const u=i%3*x,v=h-Math.floor(i/3)*y
  return [name,[[u,v],[u,v-y+gap],[u+x-gap,v-y+gap],[u+x-gap,v]]]
 }))
}

/** The nine segments of one place. */
export function segments({width:w,height:h,stroke:s,gap=.08,lens}:Field):Record<string,Pair[]>{
 const m=h/2,u=gap/2
 // Upper left. The others are its mirror images. It meets the top in a slanted cut.
 const f:Pair[]=[[0,h-s*.4],[s*.14,h-s*.18],[s,h-s-gap*.7],[s,m+s/2+u],[0,m+u]]
 const flip=(p:Pair[],x:boolean,y:boolean)=>{
  const q=p.map(([a,b]):Pair=>[x?w-a:a,y?h-b:b])
  return x===y?q:q.reverse()
 }
 const a:Pair[]=[[s*.2+gap*.7,h],[s+gap*.6,h-s],[w-s-gap*.6,h-s],[w-s*.2-gap*.7,h]]
 const post=.5*s+gap
 if(lens){
  // Upper left and lower right. The other two uprights differ at the foot, which has a flatter cut on the left.
  const waist:Pair[]=[[s,m+s*.38+gap],[s*.6,m+s*.26+gap],[s*.22,m+gap],[s*.06,m+gap+s*.05],[0,m+gap+s*.25]]
  const top:Pair[]=[[0,h-s*.42],[s*.07,h-s*.2],[s*.19,h-s*.07],[s,h-s-gap*.4],...waist]
  const bar:Pair[]=[[s*.24,m],[s*.62,m+s*.26],[s*1.05,m+s*.38]],round:Pair[]=[...bar,...flip(bar,true,false)]
  return {
   a:[[s*.19+gap,h],[s+gap*.5,h-s*.94],[w-s-gap*.5,h-s*.94],[w-s*.4-gap,h]],
   f:top,
   b:flip([[0,h-s*.42],[s*.1,h-s*.14],[s*.4,h],[s,h-s-gap*.4],...waist],true,false),
   e:flip([[0,h-s*.62-gap],[s,h-s-gap],...waist],false,true),
   c:flip([[0,h-s*.42],[s*.1,h-s*.14],[s*.4,h-s*.02],[s,h-s-gap*.4],...waist],true,true),
   d:[[0,s*.62],[s*.02,s*.35],[s*.14,s*.12],[s*.42,0],[w-s*.4-gap,0],[w-s-gap*.5,s*.94],[s,s*.94]],
   g:[...round,...round.slice(1,-1).reverse().map(([x,y]):Pair=>[x,2*m-y])],
   h:[[(w-s)/2,m+post],[(w+s)/2,m+post],[(w+s)/2,h-s-gap],[(w-s)/2,h-s-gap]],
   i:[[(w-s)/2,s+gap],[(w+s)/2,s+gap],[(w+s)/2,m-post],[(w-s)/2,m-post]]
  }
 }
 return {
  a,d:flip(a,false,true),f,b:flip(f,true,false),e:flip(f,false,true),c:flip(f,true,true),
  g:[[s*.45+u,m],[s+u,m-s/2+u],[w-s-u,m-s/2+u],[w-s*.45-u,m],[w-s-u,m+s/2-u],[s+u,m+s/2-u]],
  h:[[(w-s)/2,m+post],[(w+s)/2,m+post],[(w+s)/2,h-s-gap],[(w-s)/2,h-s-gap]],
  i:[[(w-s)/2,s+gap],[(w+s)/2,s+gap],[(w+s)/2,m-post],[(w-s)/2,m-post]]
 }
}
/** Take the points off a shape. */
function rounded(shape:Pair[],r:number){
 return shape.flatMap(([x,y],i)=>[shape.at(i-1)!,shape[(i+1)%shape.length]].map(([u,v]):Pair=>{
  const d=hypot(u-x,v-y),t=min(r/d,.45)
  return [x+(u-x)*t,y+(v-y)*t]
 }))
}

/** Shapes that light up on their own, as one mesh. Those that are off keep their points and lose their triangles. */
function shapes(all:Pair[][],material:T.Material){
 const position:number[]=[],triangles=all.map(shape=>{
  const first=position.length/3
  for(const [x,y] of shape)position.push(x,y,0)
  const turn=shape.reduce((sum,[x,y],i)=>{const [u,v]=shape[(i+1)%shape.length];return sum+x*v-u*y},0)
  return shape.slice(2).flatMap((_,i)=>turn>0?[first,first+i+1,first+i+2]:[first,first+i+2,first+i+1])
 })
 const g=new T.BufferGeometry(),index=new T.BufferAttribute(new Uint16Array(triangles.flat().length),1)
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(position.map((_,i)=>i%3===2?1:0),3))
 index.setUsage(T.DynamicDrawUsage)
 g.setIndex(index)
 const light=(on:(i:number)=>boolean)=>{
  const array=index.array.fill(0)
  let at=0
  triangles.forEach((t,i)=>{if(on(i)){array.set(t,at);at+=t.length}})
  index.needsUpdate=true
 }
 return {geometry:g,material,light}
}

/** The dark blue-grey of a segment that is on. */
export const lcdInk=sharedStd({color:0x0d1418,roughness:.7,envMapIntensity:.3})
/** The grey-green reflector behind the segments. */
export const lcdPanel=sharedStd({color:0xa2a59e,roughness:.62,envMapIntensity:.5})

/**
 * The segments of a screen, at height `z`. The app keeps them at the time through `userData.show`.
 * `userData.write` puts any text in a field, for comparing with a photo.
 */
export function buildScreen(parent:T.Object3D,z:number,fields:Field[],signs:Sign[]=[],ink:T.Material=lcdInk){
 const screen=groupAt(parent,0,0,z)
 screen.name='screen'
 const add=(name:string,{geometry,material,light}:ReturnType<typeof shapes>,lit:(text:string)=>(i:number)=>boolean,says:(now:Reading)=>string)=>{
  const mesh=put(screen,geometry,material)
  mesh.name='screen-'+name
  mesh.castShadow=false
  let shown:string|undefined
  const write=(text:string)=>{
   if(text===shown)return false
   shown=text
   light(lit(text))
   return true
  }
  Object.assign(mesh.userData,{write,show:(now:Reading)=>write(says(now))})
 }
 for(const field of fields){
  const {at:[x,y],places=[],slant=0,stroke,text}=field,own=field.cell?.shapes??Object.entries(field.blocks?blocks(field):segments(field)),count=own.length
  const all=[0,...places].flatMap(left=>own.map(([,shape])=>rounded(shape.map(([u,v]):Pair=>[x+left+u+v*slant,y+v]),field.blocks?.02:stroke*(field.lens?.05:.16))))
  const lit=(text:string)=>(i:number)=>{
   const letter=text[Math.floor(i/count)]??' ',on=(field.cell?.lit??(field.blocks?BLOCKS:LIT))[letter]
   if(on===undefined)throw Error('No segments for '+letter)
   return on.includes(own[i%count][0])
  }
  add(field.name,shapes(all,ink),lit,text)
 }
 for(const {name,lines=[],pen=.2,dots=[],areas=[],on} of signs){
  const bars=lines.flatMap(line=>line.slice(1).map((to,i):Pair[]=>{
   const [x,y]=line[i],[u,v]=to,d=hypot(u-x,v-y),a=(u-x)/d*pen/2,b=(v-y)/d*pen/2
   return [[x-a-b,y-b+a],[x-a+b,y-b-a],[u+a+b,v+b-a],[u+a-b,v+b+a]]
  }))
  const discs=dots.map(([x,y,r])=>Array.from({length:24},(_,i):Pair=>[x+r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12)]))
  add(name,shapes([...bars,...discs,...areas],ink),text=>()=>!!text,now=>on(now)?name:'')
 }
 return screen
}
