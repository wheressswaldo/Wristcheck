import * as T from 'three'
import type {Reading} from '../clock.ts'
import {groupAt,put} from './geometry.ts'
import type {Pair} from './geometry.ts'
import {MAT,canvasTex} from './materials.ts'

// Screens that shine by themselves, as on smartwatches. The dial is one painted picture, every text that changes has a
// picture of its own, and hands are flat shapes that the app turns like any others. Everything on a screen is measured
// in the pixels of the real one, from its top left corner, so that a screenshot gives every number.

/** A colour that a screen shows, the same in every scene. */
const colors=new Map<number,T.MeshBasicMaterial>()
export function lit(color:number){
 let m=colors.get(color)
 if(!m){
  m=new T.MeshBasicMaterial({color})
  m.userData.shared=m.userData.noShadow=true
  colors.set(color,m)
 }
 return m
}

/** Pixels painted for each pixel of the real screen, enough for the closest view. */
const FINE=4
type Paint=(c:CanvasRenderingContext2D,text:string)=>void
/** A text that changes. `box` is its place: left, top, width and height. */
export interface LitField {name:string;box:[number,number,number,number];text:(now:Reading)=>string;paint:Paint}
export interface LitSpec {
 /** Size of the picture in pixels. */
 pixels:Pair
 /** Size of one pixel in mm. */
 pitch:number
 /** Height of the picture above the wrist. */
 z:number
 dial:(c:CanvasRenderingContext2D)=>void
 fields?:LitField[]
}

const picture=(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void)=>canvasTex(w*FINE,h*FINE,c=>{
 c.fillStyle='#000'
 c.fillRect(0,0,w*FINE,h*FINE)
 c.scale(FINE,FINE)
 paint(c)
})
/** Pictures of dials, by the painter. The app frees them and paints them again. */
const dials=new Map<LitSpec['dial'],T.MeshBasicMaterial>()
const shining=(map:T.Texture,shared=true)=>{
 const m=new T.MeshBasicMaterial({map})
 m.userData.noShadow=true
 if(shared)m.userData.shared=true
 return m
}

/** A lit screen around the pinion. The app keeps its fields at the time through `userData.show`, as on a liquid crystal one. */
export function buildLit(parent:T.Object3D,{pixels:[w,h],pitch,z,dial,fields=[]}:LitSpec){
 let face=dials.get(dial)
 if(!face)dials.set(dial,face=shining(picture(w,h,dial)))
 put(parent,new T.PlaneGeometry(w*pitch,h*pitch),face,0,0,z)
 const screen=groupAt(parent,0,0,z+.03)
 screen.name='screen'
 for(const {name,box:[x,y,width,height],text,paint} of fields){
  let shown=''
  const map=picture(width,height,c=>{
   c.translate(-x,-y)
   paint(c,shown)
  }),mesh=put(screen,new T.PlaneGeometry(width*pitch,height*pitch),shining(map,false),(x+width/2-w/2)*pitch,(h/2-y-height/2)*pitch)
  mesh.name='screen-'+name
  const write=(next:string)=>{
   if(next===shown)return false
   shown=next
   const c=(map.image as HTMLCanvasElement).getContext('2d')!
   c.setTransform(1,0,0,1,0,0)
   c.fillStyle='#000'
   c.fillRect(0,0,width*FINE,height*FINE)
   c.scale(FINE,FINE)
   c.translate(-x,-y)
   paint(c,shown)
   map.needsUpdate=true
   return true
  }
  Object.assign(mesh.userData,{write,show:(now:Reading)=>write(text(now))})
 }
 return screen
}

/** A hand drawn on a screen, from half its width at each distance from the pinion, in pixels. The far end is round. */
export function litHand(hand:T.Object3D,rows:Pair[],pitch:number,color:number){
 const s=new T.Shape(),[tip,end]=rows.at(-1)!
 rows.forEach(([r,w],i)=>i?s.lineTo(-w*pitch,r*pitch):s.moveTo(-w*pitch,r*pitch))
 s.absarc(0,tip*pitch,end*pitch,Math.PI,0,true)
 for(const [r,w] of [...rows].reverse())s.lineTo(w*pitch,r*pitch)
 return put(hand,new T.ShapeGeometry(s,16),lit(color))
}

/** The black glass of a display that is laminated to its crystal, as a dome over an outline, with the crystal on top. */
export function glassDome(parent:T.Object3D,outline:(inset:number)=>Pair[],profile:Pair[],sink:number,black:T.Material){
 for(const [drop,material] of [[sink,black],[0,MAT.crystal]] as const){
  const position:number[]=[],normal:number[]=[],index:number[]=[],n=outline(0).length
  profile.forEach(([inset,z],j)=>{
   const [a,b]=[profile[Math.max(0,j-1)],profile[Math.min(profile.length-1,j+1)]],slope=j===profile.length-1?0:(b[1]-a[1])/Math.hypot(b[0]-a[0],b[1]-a[1])
   const ring=outline(inset+drop*slope)
   ring.forEach(([x,y],i)=>{
    const [u,v]=ring[(i+1)%n],[p,q]=ring[(i+n-1)%n],d=Math.hypot(u-p,v-q),level=Math.sqrt(1-slope*slope)
    position.push(x,y,z-drop*level)
    normal.push((q-v)/d*slope,(u-p)/d*slope,level)
    if(!j)return
    const k=j*n+i,m=j*n+(i+1)%n
    index.push(k-n,m,m-n,k-n,k,m)
   })
  })
  const top=profile.length-1,middle=position.length/3
  position.push(0,0,profile[top][1]-drop);normal.push(0,0,1)
  for(let i=0;i<n;i++)index.push(top*n+(i+1)%n,top*n+i,middle)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setIndex(index)
  const mesh=put(parent,g,material)
  if(!drop)mesh.renderOrder=1
 }
}
