import * as T from 'three'
import {radii} from '../../src/fit.ts'
import {HANDS,type HandName} from '../../src/clock.ts'
import type {Report} from './report.ts'

// Checks that need no photo. They read the geometry in the watch's own frame: X toward the crown,
// Y toward 12 o'clock, Z away from the wrist, in millimetres.

const {abs,min,max,hypot,sqrt,floor,ceil,round,cos,sin,PI:pi}=Math
const SIZES=[13,17,22]

interface Part {
 mesh:T.Mesh
 name:string
 line:string[]
 zone:'case'|'band'|'clasp'|'seconds'|'glass'|'screen'
 position:Float32Array
 normal:Float32Array
 index:ArrayLike<number>
}
/** Every mesh of the watch, moved into its frame. */
function read(watch:T.Object3D){
 watch.updateWorldMatrix(true,true)
 const home=watch.matrixWorld.clone().invert(),parts:Part[]=[],v=new T.Vector3()
 watch.traverse(o=>{
  if(!(o instanceof T.Mesh)||!o.visible)return
  const line:string[]=[]
  for(let p:T.Object3D|null=o;p&&p!==watch;p=p.parent)if(p.name)line.push(p.name)
  const {position:p,normal:n}=o.geometry.attributes,matrix=home.clone().multiply(o.matrixWorld),turn=new T.Matrix3().getNormalMatrix(matrix)
  const position=new Float32Array(p.count*3),normal=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix).toArray(position,i*3)
   if(n)v.fromBufferAttribute(n,i).applyMatrix3(turn).normalize().toArray(normal,i*3)
  }
  const glass=[o.material].flat().every(m=>m.transparent)
  parts.push({
   mesh:o,position,normal,line,name:line[0]??'part of the case',
   index:o.geometry.index?.array??Uint32Array.from({length:p.count},(_,i)=>i),
   zone:line.includes('clasp')?'clasp':line.includes('band')?'band':line.includes('seconds-hand')?'seconds':line.includes('screen')?'screen':glass?'glass':'case'
  })
 })
 return parts
}

/** What a view sees: for every cell the height of the nearest surface, its part and how much it faces the viewer. */
class Relief {
 readonly step:number
 readonly half:number
 readonly n:number
 readonly height:Float32Array
 readonly part:Int16Array
 readonly facing:Float32Array
 private axes:[T.Vector3,T.Vector3,T.Vector3]
 constructor(axes:[T.Vector3,T.Vector3,T.Vector3],half=36,step=.12){
  this.axes=axes
  this.half=half
  this.step=step
  this.n=ceil(2*half/step)
  this.height=new Float32Array(this.n**2).fill(-Infinity)
  this.part=new Int16Array(this.n**2).fill(-1)
  this.facing=new Float32Array(this.n**2)
 }
 draw(part:Part,id:number,at?:(cell:number,height:number,facing:number)=>void){
  const {n,step,half,height,axes:[a,b,c]}=this,{position:p,normal:m,index}=part
  const visit=at??((cell,z,facing)=>{
   if(z<=height[cell])return
   height[cell]=z; this.part[cell]=id; this.facing[cell]=facing
  })
  const x=[0,0,0],y=[0,0,0],z=[0,0,0],f=[0,0,0]
  for(let i=0;i<index.length;i+=3){
   for(let k=0;k<3;k++){
    const j=index[i+k]*3,px=p[j],py=p[j+1],pz=p[j+2]
    x[k]=(px*a.x+py*a.y+pz*a.z+half)/step-.5
    y[k]=(px*b.x+py*b.y+pz*b.z+half)/step-.5
    z[k]=px*c.x+py*c.y+pz*c.z
    f[k]=m[j]*c.x+m[j+1]*c.y+m[j+2]*c.z
   }
   const area=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
   if(abs(area)<1e-9)continue
   // Three.js turns the normals of a triangle that is seen from behind.
   if(area<0)for(let k=0;k<3;k++)f[k]=-f[k]
   const x0=max(0,ceil(min(...x))),x1=min(n-1,floor(max(...x))),y0=max(0,ceil(min(...y))),y1=min(n-1,floor(max(...y)))
   for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
    const w1=((u-x[0])*(y[2]-y[0])-(x[2]-x[0])*(v-y[0]))/area,w2=((x[1]-x[0])*(v-y[0])-(u-x[0])*(y[1]-y[0]))/area,w0=1-w1-w2
    if(w0<-1e-6||w1<-1e-6||w2<-1e-6)continue
    visit(v*n+u,w0*z[0]+w1*z[1]+w2*z[2],w0*f[0]+w1*f[1]+w2*f[2])
   }
  }
 }
 /** Middle of a cell, across and up. */
 at(cell:number):[number,number]{
  return [(cell%this.n+.5)*this.step-this.half,(floor(cell/this.n)+.5)*this.step-this.half]
 }
 /** Cells of a kind that touch, largest first. */
 patches(wanted:(cell:number)=>boolean){
  const {n}=this,seen=new Uint8Array(n*n),found:{cells:number[];area:number;x:number;y:number;edge:boolean}[]=[]
  for(let start=0;start<n*n;start++){
   if(seen[start]||!wanted(start))continue
   const cells=[start]
   seen[start]=1
   let edge=false,sx=0,sy=0
   for(let i=0;i<cells.length;i++){
    const cell=cells[i],u=cell%n,v=floor(cell/n)
    sx+=u; sy+=v
    if(!u||!v||u===n-1||v===n-1)edge=true
    for(const [next,ok] of [[cell-1,u>0],[cell+1,u<n-1],[cell-n,v>0],[cell+n,v<n-1]] as const)
     if(ok&&!seen[next]&&wanted(next)){seen[next]=1;cells.push(next)}
   }
   const [x,y]=[sx,sy].map(s=>(s/cells.length+.5)*this.step-this.half)
   found.push({cells,edge,x,y,area:cells.length*this.step**2})
  }
  return found.sort((a,b)=>b.area-a.area)
 }
}
/** A view turned about X by `tilt`: 0 looks at the dial, positive values from the 6 o'clock side. */
const above=(tilt=0)=>[new T.Vector3(1,0,0),new T.Vector3(0,cos(tilt),sin(tilt)),new T.Vector3(0,-sin(tilt),cos(tilt))] as [T.Vector3,T.Vector3,T.Vector3]
const beside=(side:number)=>[new T.Vector3(0,side,0),new T.Vector3(0,0,1),new T.Vector3(side,0,0)] as [T.Vector3,T.Vector3,T.Vector3]

const place=(x:number,y:number)=>`x ${x.toFixed(1)}, y ${y.toFixed(1)}`
export const clock=(x:number,y:number)=>((round(Math.atan2(x,y)/pi*6)+11)%12+1)+" o'clock"

/** Whether the band is a strap: one with a pin, or one that sticks to itself behind a ring. */
const strapped=(o:T.Object3D)=>['buckle-pin','clasp-ring'].some(name=>o.getObjectByName(name))

/** What the animation and the wrist size slider need from every watch. */
function structure(watch:T.Object3D,ticking:boolean,report:Report){
 const coil=watch.getObjectByName('band-coil')
 const bands=coil?['band-coil']:['band-12','band-6']
 const missing=[...bands,...coil?[]:['clasp'],...ticking&&!watch.getObjectByName('screen-seconds')?['seconds-hand']:[]].filter(name=>!watch.getObjectByName(name))
 if(missing.length)report.fail('structure','Missing '+missing.join(', '))
 if(typeof watch.userData.refit!=='function')report.fail('structure','The band cannot be fitted to another wrist')
 for(const name of bands){
  const band=watch.getObjectByName(name)
  if(!band)continue
  if(!band.userData.path)report.fail('structure',name+' has no path')
  band.traverse(o=>{if(o instanceof T.Mesh&&!o.geometry.attributes.station)report.fail('structure',name+' has a part without stations')})
 }
 const clasp=watch.getObjectByName('clasp')
 if(clasp){
  const hinged=clasp.children.filter(o=>/^(clasp-(cover|lock|link|base|blade|ring)|buckle-pin)$/.test(o.name))
  if(!hinged.length)report.fail('structure','The clasp has no hinged part')
  for(const part of hinged)if(part.name!=='clasp-base'&&typeof part.userData.open!=='number')report.fail('structure',part.name+' has no open angle')
  if(!strapped(clasp)&&!clasp.userData.bangle&&!(clasp.userData.fold?.length>1))report.fail('structure','The folding clasp has no pins')
  if(clasp.getObjectByName('buckle-pin')&&clasp.userData.fold&&!clasp.getObjectByName('clasp-blade'))report.fail('structure','The deployant has pins but no blades')
 }
 watch.traverse(o=>{
  const p=o instanceof T.Mesh?o.geometry.attributes.position:null
  if(min(...o.scale.toArray())<=0)report.fail('structure',(o.name||'A part')+' is mirrored with a negative scale')
  if(p&&!p.array.every(Number.isFinite))report.fail('structure',(o.name||'A part')+' has points that are not numbers')
 })
}

/** Case and band against the sizes of the real watch. */
function sizes(parts:Part[],{size,under=0,band,tolerance={},estimated=[]}:Facts,report:Report){
 const judge=(name:string,check:string,value:number,target:number,tolerance:number,text:string)=>{
  if(!estimated.includes(name))report.measure(check,value,target,tolerance,text)
  else report.above(check,abs(value-target),[2*tolerance,Infinity],text+', which is an estimate')
 }
 const box=new T.Box3(),v=new T.Vector3()
 let left=0
 let top=0
 for(const {zone,line,position:p} of parts)if(zone==='case'||zone==='glass')for(let i=0;i<p.length;i+=3){
  box.expandByPoint(v.fromArray(p,i))
  // The crystal near the middle, so that a date lens does not count.
  if(hypot(p[i],p[i+1])<6)top=max(top,p[i+2])
  // The crown is on the other side. Buttons do not count either.
  if(!line.includes('buttons'))left=max(left,-p[i])
 }
 const found={width:2*left,length:box.max.y-box.min.y,height:max(top,...parts.filter(p=>p.zone==='case').map(({position:p})=>{
  let z=0
  for(let i=2;i<p.length;i+=3)z=max(z,p[i])
  return z
 }))-under}
 for(const name of ['width','length','height'] as const){
  const target=size[name]
  if(target===undefined)continue
  const off=found[name]-target
  judge(name,'case '+name,found[name],target,tolerance[name]??(name==='height'?.35:.4),`${name[0].toUpperCase()+name.slice(1)} of the case is ${found[name].toFixed(2)} mm, ${abs(off).toFixed(2)} ${off>0?'more':'less'} than the real watch (${target})`)
 }
 if(!band)return
 // Width by distance along the band, without the clasp.
 const widths=new Map<number,number>()
 let root:T.Object3D=parts[0].mesh
 while(root.parent)root=root.parent
 // A pin and tuck lies on a round end that goes on past the pin.
 const last=root.getObjectByName('clasp')?.userData.tuck?(root.getObjectByName('band-12')!.userData.path as {length:number}).length:Infinity
 for(const {zone,line,mesh,position:p} of parts){
  const station=mesh.geometry.attributes.station
  // The other half of a strap ends in its pointed tail.
  if(zone!=='band'||!station||!line.includes('band-12'))continue
  for(let i=0;i<station.count;i++){
   const s=round(station.getX(i))
   if(s>0&&s<last)widths.set(s,max(widths.get(s)??0,2*abs(p[i*3])))
  }
 }
 const coil=parts.filter(p=>p.line.includes('band-coil'))
 if(coil.length){
  // A spiral moves sideways as it winds. Measure across each rib.
  const spans=new Map<number,[number,number]>()
  for(const {position:p,mesh} of coil){
   const station=mesh.geometry.attributes.station
   for(let i=0;i<station.count;i++){
    const s=station.getX(i),x=p[i*3],[lo,hi]=spans.get(s)??[Infinity,-Infinity]
    spans.set(s,[min(lo,x),max(hi,x)])
   }
  }
  for(const [s,[lo,hi]] of spans)widths.set(s,hi-lo)
 }
 const along=[...widths].sort((a,b)=>a[0]-b[0]).map(([,w])=>w)
 if(!along.length)return
 // Rows may be staggered, so that the last station holds the inner links alone.
 const start=max(...along.slice(0,3)),end=max(...along.slice(-3))
 for(const [name,value,target] of [['start',start,band[0]],['end',end,band[1]]] as const)
  judge('band '+name,'band '+name,value,target,tolerance.band??1,`The band is ${value.toFixed(1)} mm wide at its ${name}, the real one ${target}`)
}

/** Where the normals disagree with the side that a triangle shows, light falls on the wrong side and the part goes dark. */
function litSide(parts:Part[],report:Report){
 const reach=parts.filter(p=>p.zone!=='glass'),views=[above(),beside(1),beside(-1),above(.9),above(-.9)]
 const worst=new Map<string,{area:number;x:number;y:number}>()
 for(const [i,view] of views.entries()){
  const relief=new Relief(view,32,.15)
  reach.forEach((part,id)=>relief.draw(part,id))
  // The metal shader finds the lit side by itself.
  const fixed=reach.map(p=>[p.mesh.material].flat().every(m=>!(m instanceof T.ShaderMaterial)))
  for(const patch of relief.patches(cell=>fixed[relief.part[cell]]&&relief.facing[cell]<-.25)){
   if(patch.area<.5)break
   const key=reach[relief.part[patch.cells[0]]].name+i,old=worst.get(key)
   if(!old||old.area<patch.area)worst.set(key,patch)
  }
 }
 const names=['the front','the crown side','the 9 o\'clock side','the 6 o\'clock end','the 12 o\'clock end']
 for(const [key,{area,x,y}] of worst)report.above('lit side',area,[.8,4],`${key.slice(0,-1)}: ${area.toFixed(1)} mm² is lit from the wrong side, seen from ${names[+key.at(-1)!]} at ${place(x,y)}`)
}

/** Anything above the crystal, and two surfaces of different material in the same place, which flicker. */
function layers(parts:Part[],report:Report){
 // A clear plate with engraving on the caseback is no crystal.
 const highest=(list:Part[])=>list.reduce((top,{position:p})=>{for(let i=2;i<p.length;i+=3)top=max(top,p[i]);return top},-Infinity)
 const solid=parts.filter(p=>p.zone!=='glass'&&p.zone!=='band'&&p.zone!=='clasp'),middle=highest(solid)/2,glass=parts.filter(p=>p.zone==='glass'&&highest([p])>middle)
 const top=new Relief(above(),24,.08),cover=new Relief(above(),24,.08)
 solid.forEach((part,id)=>top.draw(part,id))
 glass.forEach((part,id)=>cover.draw(part,id))
 if(!glass.length)report.doubt('crystal','No transparent part found, so the watch may have no crystal')
 // The bezel may cover the edge of the crystal, so only islands inside it count.
 const {n}=top,inside=(cell:number)=>[-2,2,-2*n,2*n].every(d=>cover.part[cell+d]>=0)
 const through=top.patches(cell=>cover.part[cell]>=0&&cover.facing[cell]>.9&&top.height[cell]>cover.height[cell]+.005).find(p=>p.cells.every(inside))
 if(through)report.above('crystal',through.area,[.05,.2],`${through.area.toFixed(2)} mm² pokes through the crystal at ${place(through.x,through.y)}`)
 const doubled=new Uint8Array(top.n**2)
 solid.forEach((part,id)=>top.draw(part,id,(cell,z,facing)=>{
  if(top.part[cell]!==id&&solid[top.part[cell]]?.mesh.material!==part.mesh.material&&facing>.5&&top.facing[cell]>.5&&top.height[cell]-z<.003)doubled[cell]=1
 }))
 const [flicker]=top.patches(cell=>!!doubled[cell])
 if(flicker)report.above('flicker',flicker.area,[.3,1],`Two surfaces share one height over ${flicker.area.toFixed(2)} mm² at ${place(flicker.x,flicker.y)}, which flickers`)
}

/** Two markings of an insert that run into each other cut into one another. */
function markings(watch:T.Object3D,report:Report){
 watch.traverse(part=>{
  const at=part.userData.clash as [number,number]|undefined
  if(at)report.fail('markings',`Two markings of an insert overlap at ${clock(...at)}`)
 })
}

/** Turn a hand all the way round and look for something in its way. */
function sweep(watch:T.Object3D,parts:Part[],name:HandName,report:Report){
 const hand=watch.getObjectByName(name)
 if(!hand)return
 const label=name.replace('gmt','24-hour').replace(/-hand$/,' hand')
 const centre=hand.getWorldPosition(new T.Vector3()).applyMatrix4(watch.matrixWorld.clone().invert()),STEP=.1
 const low:number[]=[],high:number[]=[]
 for(const {line,position:p} of parts)if(line.includes(name))for(let i=0;i<p.length;i+=3){
  const r=round(hypot(p[i]-centre.x,p[i+1]-centre.y)/STEP)
  low[r]=min(low[r]??Infinity,p[i+2]); high[r]=max(high[r]??-Infinity,p[i+2])
 }
 const reach=low.length,lowest=min(...low.filter(v=>v!==undefined))
 // The long parts have points only at their ends.
 for(let r=1,from=0;r<reach;r++)if(low[r]!==undefined){
  for(let k=from+1;k<r;k++){low[k]=min(low[from]??low[r],low[r]);high[k]=max(high[from]??high[r],high[r])}
  from=r
 }
 let worst={depth:0,x:0,y:0,what:''}
 for(const {zone,line,position:p,index} of parts)if((zone==='case'||zone==='glass')&&!line.includes(name))for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>index[i+k]*3)
  // Nothing below the hand can touch it.
  if(max(p[a+2],p[b+2],p[c+2])<lowest)continue
  // A flat hand is a few large triangles, so its points alone miss most of it.
  const size=max(hypot(p[a]-p[b],p[a+1]-p[b+1]),hypot(p[a]-p[c],p[a+1]-p[c+1]),hypot(p[b]-p[c],p[b+1]-p[c+1])),n=ceil(size/.3)||1
  for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
   const w=n-u-v,[x,y,z]=[0,1,2].map(k=>(p[a+k]*u+p[b+k]*v+p[c+k]*w)/n),r=round(hypot(x-centre.x,y-centre.y)/STEP)
   // The hub holds the hands together.
   if(r<1.6/STEP||r>=reach)continue
   const depth=min(z-low[r],high[r]-z)
   if(depth>worst.depth)worst={depth,x,y,what:zone==='glass'?'the crystal':'a part of the dial or another hand'}
  }
 }
 if(worst.depth)report.above(label,worst.depth,[.02,.06],`The ${label} runs ${worst.depth.toFixed(2)} mm into ${worst.what} at ${place(worst.x,worst.y)}`)
}

/** Every segment of a screen has to be free to see, on its panel and clear of the other fields. */
function screen(watch:T.Object3D,report:Report){
 const fields=watch.getObjectByName('screen')?.children??[]
 if(!fields.length)return
 for(const field of fields)(field.userData.write as (text:string)=>void)('8'.repeat(12))
 const parts=read(watch),all=new Relief(above(),24,.06),cover=new Relief(above(),24,.06),owner=new Int16Array(all.n**2).fill(-1)
 const names:string[]=[],shared=new Uint8Array(all.n**2)
 parts.forEach((part,id)=>{
  if(part.zone==='case')cover.draw(part,id)
  if(part.zone!=='screen')return
  names[id]=part.name.replace('screen-','')
  all.draw(part,id,(cell,z)=>{
   if(owner[cell]>=0&&owner[cell]!==id)shared[cell]=1
   owner[cell]=id;all.height[cell]=z
  })
 })
 const hidden=all.patches(cell=>owner[cell]>=0&&cover.height[cell]>all.height[cell])[0]
 if(hidden)report.above('screen',hidden.area,[.03,.15],`A part of the watch covers ${hidden.area.toFixed(2)} mm² of the ${names[owner[hidden.cells[0]]]} on the screen`)
 const loose=all.patches(cell=>owner[cell]>=0&&all.height[cell]-cover.height[cell]>.6)[0]
 if(loose)report.above('screen',loose.area,[.03,.15],`The ${names[owner[loose.cells[0]]]} on the screen have no panel behind them`)
 const twice=all.patches(cell=>!!shared[cell])[0]
 if(twice)report.above('screen',twice.area,[.03,.15],`Two fields of the screen overlap at ${place(twice.x,twice.y)}`)
}

/** Still parts are joined into few meshes. This takes them apart again, by the points that they share. */
function pieces(p:Float32Array,index:ArrayLike<number>){
 const ids=new Map<string,number>(),parent:number[]=[],root=(i:number):number=>parent[i]===i?i:parent[i]=root(parent[i])
 const id=Array.from({length:p.length/3},(_,i)=>{
  const key=[0,1,2].map(k=>round(p[i*3+k]*500)).join()
  if(!ids.has(key)){ids.set(key,parent.length);parent.push(parent.length)}
  return ids.get(key)!
 })
 for(let i=0;i<index.length;i+=3){parent[root(id[index[i]])]=root(id[index[i+1]]);parent[root(id[index[i+1]])]=root(id[index[i+2]])}
 const found=new Map<number,number[]>()
 for(let i=0;i<id.length;i++){
  const r=root(id[i]),piece=found.get(r)
  if(piece)piece.push(i);else found.set(r,[i])
 }
 return [...found.values()]
}
/** Lume that metal covers, as a badly filled frame does. */
function lume(parts:Part[],report:Report){
 let worst={share:0,x:0,y:0}
 const glows=(p:Part)=>[p.mesh.material].flat().some(m=>m.name==='lume'),flat=()=>new Relief(above(),21,.06),cover=parts.filter(p=>p.zone==='case'&&!glows(p))
 for(const part of parts.filter(p=>(p.zone==='case'||p.zone==='seconds')&&glows(p))){
  const relief=flat(),owner=new Int32Array(part.position.length/3)
  pieces(part.position,part.index).forEach((own,k)=>{for(const i of own)owner[i]=k})
  const total:number[]=[],hidden:number[]=[],spot:[number,number][]=[]
  relief.draw(part,0)
  const over=new Uint8Array(relief.n**2)
  // A hand passes well above a marker, but a frame lies right on it.
  for(const other of cover)relief.draw(other,1,(cell,z)=>{const d=z-relief.height[cell];if(relief.part[cell]===0&&d>.002&&d<.25)over[cell]=1})
  const done=new Uint8Array(relief.n**2)
  for(let i=0;i<part.index.length;i+=3)relief.draw({...part,index:[part.index[i],part.index[i+1],part.index[i+2]]},0,(cell,z)=>{
   if(done[cell]||z<relief.height[cell]-.001)return
   done[cell]=1
   const k=owner[part.index[i]]
   total[k]=(total[k]??0)+1; hidden[k]=(hidden[k]??0)+over[cell]; spot[k]??=relief.at(cell)
  })
  total.forEach((n,k)=>{if(n>100&&hidden[k]/n>worst.share)worst={share:hidden[k]/n,x:spot[k][0],y:spot[k][1]}})
 }
 if(worst.share)report.above('lume',worst.share,[.3,.5],`Metal covers ${round(worst.share*100)}% of the lume at ${place(worst.x,worst.y)}`)
}

export interface SmallHand {x:number;y:number;length:number;/** Degrees clockwise from 12. */angle:number;/** Points of the hand in its mesh. */mesh:T.Mesh;own:number[]}
/** Hands with a pivot of their own, such as a power reserve or a chronograph counter. */
export function smallHands(watch:T.Object3D){return findSmallHands(read(watch))}
function findSmallHands(parts:Part[]){
 // Still parts are joined into few meshes, so the pieces are found by the points they share.
 const long:{points:number[];own:number[];mesh:T.Mesh}[]=[],hubs:{x:number;y:number;r:number}[]=[]
 for(const {zone,line,position:p,index,mesh} of parts){
  // The hour hand may end right on the pivot of a register.
  if(zone!=='case'&&zone!=='seconds'||/hour-hand|minute-hand/.test(line.join()))continue
  for(const own of pieces(p,index)){
   const points=own.flatMap(i=>[p[i*3],p[i*3+1]])
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
   for(let i=0;i<points.length;i+=2){x0=min(x0,points[i]);x1=max(x1,points[i]);y0=min(y0,points[i+1]);y1=max(y1,points[i+1])}
   const w=x1-x0,h=y1-y0,x=(x0+x1)/2,y=(y0+y1)/2,size=max(w,h)
   if(hypot(x,y)>14||size>9)continue
   if(size<1.5&&size>.3&&abs(w-h)<.05*size&&points.length>40)hubs.push({x,y,r:size/2})
   else if(size>1.5)long.push({points,own,mesh})
  }
 }
 const found=new Map<string,SmallHand>()
 for(const {x,y,r} of hubs){
  if(hypot(x,y)<2.5)continue
  for(const {points,own,mesh} of long){
   let length=0,back=Infinity,far=[0,0],side=0
   for(let i=0;i<points.length;i+=2){
    const d=hypot(points[i]-x,points[i+1]-y)
    if(d>length){length=d;far=[points[i]-x,points[i+1]-y]}
   }
   for(let i=0;i<points.length;i+=2){
    const u=points[i]-x,v=points[i+1]-y,along=(u*far[0]+v*far[1])/length
    back=min(back,along); side=max(side,abs(u*far[1]-v*far[0])/length)
   }
   // It starts at the pivot, is slender, and reaches well past the hub.
   if(length<1.8||length<2.2*r||side>.2*length||back>r)continue
   const key=[x,y].map(v=>round(v*2)).join(),old=found.get(key)
   if(!old||old.length<length)found.set(key,{x,y,length,mesh,own,angle:(Math.atan2(far[0],far[1])*180/pi+360)%360})
  }
 }
 return [...found.values()]
}
/** Turn a small hand to another direction for a photo, and return the way back. */
export function turnHand(watch:T.Object3D,{x,y,angle,mesh,own}:SmallHand,to:number){
 const {position}=mesh.geometry.attributes,v=new T.Vector3(),before=own.map(i=>v.fromBufferAttribute(position,i).toArray())
 const home=watch.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
 const turn=home.clone().invert().multiply(new T.Matrix4().makeTranslation(x,y,0)).multiply(new T.Matrix4().makeRotationZ((angle-to)*pi/180)).multiply(new T.Matrix4().makeTranslation(-x,-y,0)).multiply(home)
 for(const i of own)position.setXYZ(i,...v.fromBufferAttribute(position,i).applyMatrix4(turn).toArray())
 position.needsUpdate=true
 return ()=>{own.forEach((i,k)=>position.setXYZ(i,...before[k]));position.needsUpdate=true}
}
/** Each must point into its own scale. */
function dials(parts:Part[],known:Facts['dials'],report:Report){
 const left=[...known??[]]
 for(const {x,y,angle} of findSmallHands(parts)){
  const i=left.findIndex(({at})=>hypot(at[0]-x,at[1]-y)<.8)
  if(i<0){report.doubt('small hand',`The small hand at ${place(x,y)} has no entry under "dials" in the facts, so nobody knows whether it points into its scale`);continue}
  const [{from,to}]=left.splice(i,1),past=to-from>=360?0:min(...[-360,0,360].map(turn=>max(from-angle-turn,angle+turn-to,0)))
  report.above('small hand',past,[2,5],`The small hand at ${place(x,y)} points ${past.toFixed(0)}° outside its scale (at ${angle.toFixed(0)}°, the scale runs from ${from}° to ${to}°)`)
 }
 for(const {at} of left)report.fail('small hand',`There is no small hand at ${place(...at)}`)
}

/** Parts that touch nothing. */
function floating(parts:Part[],report:Report){
 const CELL=.2,cells=new Map<number,number>(),parent:number[]=[]
 const root=(i:number):number=>parent[i]===i?i:parent[i]=root(parent[i])
 const key=(x:number,y:number,z:number)=>(x+400)*640000+(y+400)*800+z+400
 for(const {position:p,index} of parts)for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>index[i+k]*3)
  const size=max(hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]),hypot(p[a]-p[c],p[a+1]-p[c+1],p[a+2]-p[c+2]),hypot(p[b]-p[c],p[b+1]-p[c+1],p[b+2]-p[c+2]))
  const n=ceil(size/(CELL*.8))||1
  let last=-1
  for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
   const w=n-u-v,[x,y,z]=[0,1,2].map(k=>floor((p[a+k]*u+p[b+k]*v+p[c+k]*w)/n/CELL)),k=key(x,y,z)
   let id=cells.get(k)
   if(id===undefined){id=parent.length;parent.push(id);cells.set(k,id)}
   if(last>=0)parent[root(id)]=root(last)
   last=id
  }
 }
 for(const [k,id] of cells)for(const dx of [-1,0,1])for(const dy of [-1,0,1])for(const dz of [-1,0,1]){
  const other=cells.get(k+dx*640000+dy*800+dz)
  if(other!==undefined)parent[root(other)]=root(id)
 }
 const groups=new Map<number,{count:number;x:number;y:number;z:number}>()
 // The hands sit on a post that the hub hides.
 const post=[...cells].filter(([k])=>hypot(floor(k/640000)-400,floor(k%640000/800)-400)*CELL<1).map(([,id])=>id)
 for(const id of post)parent[root(id)]=root(post[0])
 for(const [k,id] of cells){
  const r=root(id),g=groups.get(r)??{count:0,x:0,y:0,z:0}
  g.count++; g.x+=floor(k/640000)-400; g.y+=floor(k%640000/800)-400; g.z+=k%800-400
  groups.set(r,g)
 }
 const [,...loose]=[...groups.values()].sort((a,b)=>b.count-a.count)
 for(const {count,x,y,z} of loose.slice(0,3))report.above('floating',count,[2,15],`A part floats free at ${place(x/count*CELL,y/count*CELL)}, height ${(z/count*CELL).toFixed(1)}`)
}

/** Skin that shows through the watch, links that come through the lugs, and parts that sink into the wrist. */
function wrists(watch:T.Object3D,report:Report){
 const deepest={depth:0,cm:0},gap={area:0,text:''},joint={area:0,text:''},poke={area:0,text:''}
 let strip=4
 for(const cm of SIZES){
  const {a,b}=radii(cm)
  watch.userData.refit(a,b)
  const parts=read(watch)
  // Keep the middle gap search inside narrow jewelry bands (e.g. 6 mm bangles) so skin beside the band isn't misread as a joint gap.
  const widths=new Map<number,number>()
  for(const {zone,line,mesh,position:p} of parts){
   const station=mesh.geometry.attributes.station
   if(zone!=='band'||!station||!line.includes('band-12'))continue
   for(let i=0;i<station.count;i++){
    const s=round(station.getX(i))
    if(s>2)widths.set(s,max(widths.get(s)??0,abs(p[i*3])))
   }
  }
  if(widths.size)strip=min(strip,max(1.5,min(...widths.values())-.4))
  for(const {position:p} of parts)for(let i=0;i<p.length;i+=3){
   const depth=(1-hypot(p[i+1]/a,(p[i+2]+b)/b))*min(a,b)
   if(depth>deepest.depth)Object.assign(deepest,{depth,cm})
  }
  for(const tilt of [0,.5,-.5,.95,-.95]){
   const relief=new Relief(above(tilt),44,.12)
   parts.forEach((part,id)=>relief.draw(part,id))
   // Skin is wherever the wrist lies in front of everything. The far side of the band may be behind it.
   const c=cos(tilt),q=sin(tilt),skin=(cell:number)=>{
    const [,v]=relief.at(cell),y0=v*c,z0=v*q+b
    // The point v up and h toward the viewer lies at y = y0 - q·h and z = z0 - b + c·h.
    const A=(q/a)**2+(c/b)**2,B=-q*y0/a**2+c*z0/b**2,D=B*B-A*((y0/a)**2+(z0/b)**2-1)
    return D>0&&relief.height[cell]<(-B+sqrt(D))/A-.05
   }
   // Further out, a tilted view looks through the open buckle.
   const closed=relief.patches(skin).find(p=>!p.edge&&abs(p.y)<27)
   // A band that is too far away leaves a gap that is open to the sides, so the middle is searched on its own.
   // The open end of a coil sits beside the case. Only the six o'clock
   // side has an attachment across the middle of the wrist.
   const coil=watch.getObjectByName('band-coil')
   const open=relief.patches(cell=>abs(relief.at(cell)[0])<strip&&skin(cell)).find(p=>abs(p.y)<27&&(!coil||p.y<0))
   for(const [worst,hole] of [[gap,closed],[joint,open]] as const)
    if(hole&&hole.area>worst.area)Object.assign(worst,{area:hole.area,text:`at ${place(hole.x,hole.y)} on a ${cm} cm wrist${tilt?`, seen ${round(abs(tilt)*180/pi)}° from the ${tilt>0?6:12} o'clock side`:''}`})
  }
  for(const side of [1,-1]){
   const body=new Relief(beside(side),32,.1),band=new Relief(beside(side),32,.1)
   parts.forEach((part,id)=>{if(part.zone==='case')body.draw(part,id);else if(part.zone==='band')band.draw(part,id)})
   // A link that lies just proud of a lug came through it. One that is much wider than the case belongs outside.
   const [through]=band.patches(cell=>body.part[cell]>=0&&body.facing[cell]>.3&&band.height[cell]-body.height[cell]>.01&&band.height[cell]-body.height[cell]<.8)
   if(through&&through.area>poke.area)Object.assign(poke,{area:through.area,text:`on the ${side>0?'crown':"9 o'clock"} side at y ${(side*through.x).toFixed(1)}, height ${through.y.toFixed(1)}, on a ${cm} cm wrist`})
  }
 }
 report.above('wrist',deepest.depth,[.1,.3],`The watch sinks ${deepest.depth.toFixed(2)} mm into a ${deepest.cm} cm wrist`)
 if(gap.area)report.above('gap',gap.area,[1,3],`Skin shows through a gap of ${gap.area.toFixed(2)} mm² ${gap.text}`)
 // The search is 2*strip wide (8 mm on standard bands). A straight strap leaves about a millimetre to a round case, a bracelet does not.
 const k=strip/4
 if(joint.area)report.above('joint',joint.area,strapped(watch)?[10*k,20*k]:[4*k,10*k],`The band ends ${(joint.area/(2*strip)).toFixed(1)} mm away from its neighbour, so skin shows ${joint.text}`)
 if(poke.area)report.above('clipping',poke.area,[.5,1.5],`The band comes through the case over ${poke.area.toFixed(2)} mm² ${poke.text}`)
}

/** Many watches only stay quick if each one stays light. */
function weight(parts:Part[],report:Report){
 const triangles=parts.reduce((n,{index})=>n+index.length/3,0)
 const pictures=new Set<T.Texture>()
 for(const {mesh} of parts)for(const m of [mesh.material].flat())for(const value of Object.values(m))if(value instanceof T.Texture)pictures.add(value)
 let pixels=0
 for(const {image} of pictures){
  const {width=0,height=0}=(image??{}) as {width?:number;height?:number}
  pixels+=width*height
 }
 report.above('triangles',triangles/1000,[450,900],`${round(triangles/1000)} thousand triangles`)
 report.above('parts',parts.length,[120,250],`${parts.length} meshes, each a separate draw call`)
 report.above('textures',pixels/1e6,[40,80],`${(pixels/1e6).toFixed(0)} million texture pixels`)
}

export interface Facts {
 /** The exact reference of the photos and sizes. */
 reference:string
 size:{width?:number;length?:number;height?:number}
 /** Thickness of a strap that runs behind the case. The published height leaves it out. */
 under?:number
 band?:[number,number]
 /** How the real watch is fastened, and where that is stated. `folds` counts the turns of a deployant: 1 for a single fold, 2 for a centre plate with a blade at each end. A `tuck` is a pin through a hole, with the tail through a slot to the inside. */
 clasp?:{kind:'coil'|'bangle'|'buckle'|'tuck'|'velcro'|'deployant'|'bracelet';folds?:1|2;buttons?:boolean;source?:string}
 /** Sizes that nobody published or measured, such as 'height' or 'band end'. They can only raise a doubt. */
 estimated?:string[]
 /** Small hands with their own pivot: where it is in mm, where the scale starts and ends in degrees clockwise from
     its 12, and where the hand points in the photo. */
 dials?:{at:[number,number];from:number;to:number;photo?:number}[]
 tolerance?:{width?:number;length?:number;height?:number;band?:number}
}

/** Whether the clasp opens the way the real one does. On a strap that can't be told from the front photo. */
function fastening(watch:T.Object3D,known:Facts['clasp'],report:Report){
 const clasp=watch.getObjectByName('clasp')
 if(watch.getObjectByName('band-coil')||known?.kind==='coil'){
  if(!watch.getObjectByName('band-coil')||clasp||known?.kind!=='coil')report.fail('clasp','Expected one continuous coil without a fastening')
  return
 }
 if(!clasp)return
 const pins=(clasp.userData.fold as unknown[]|undefined)?.length??0,strap=strapped(clasp),buttons=!!clasp.getObjectByName('pusher')
 if(!known){
  if(strap)report.doubt('clasp','The facts do not say which clasp the real strap has: a pin buckle, a deployant or a pin and tuck')
  return
 }
 const kind=clasp.userData.bangle?'bangle':!strap?'bracelet':clasp.getObjectByName('clasp-ring')?'velcro':pins?'deployant':clasp.userData.tuck?'tuck':'buckle',folds=pins-2
 if(kind!==known.kind)report.fail('clasp',`The model has a ${kind}, the real watch a ${known.kind}`)
 else if(kind==='deployant'&&known.folds!==undefined&&folds!==known.folds)report.fail('clasp',`The deployant folds ${folds===1?'once':'twice'}, the real one ${known.folds===1?'once':'twice'}`)
 if(known.buttons!==undefined&&buttons!==known.buttons)report.fail('clasp',buttons?'The real clasp has no buttons':'The buttons of the clasp are missing')
}

export function checkMesh(watch:T.Object3D,ticking:boolean,facts:Facts|null,report:Report){
 structure(watch,ticking,report)
 // A photo that differs does not stop these checks, but a watch without its parts does.
 if(report.findings.some(f=>f.check==='structure'&&f.level==='fail'))return
 const {a,b}=radii(17)
 watch.userData.refit(a,b)
 const parts=read(watch)
 if(facts){
  sizes(parts,facts,report)
  fastening(watch,facts.clasp,report)
 }
 litSide(parts,report)
 layers(parts,report)
 markings(watch,report)
 for(const name of HANDS)sweep(watch,parts,name,report)
 dials(parts,facts?.dials,report)
 screen(watch,report)
 lume(parts,report)
 floating(parts,report)
 weight(parts,report)
 wrists(watch,report)
 watch.userData.refit(a,b)
}
