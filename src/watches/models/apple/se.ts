import * as T from 'three'
import {box,grid,groupAt,polar,put} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {buildLit,glassDome,lit} from '../../lit.ts'
import {canvasTex,MAT,sharedStd} from '../../materials.ts'
import {screenArc} from '../../screen-type.ts'
import {buildTuck} from '../../tuck.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

// Apple Watch SE 3, 44 mm, midnight aluminum.
const {PI,abs,sign,min,max,floor}=Math
const alloy=sharedStd({color:0x303747,metalness:.65,roughness:.52,envMapIntensity:1.15})
const rubber=sharedStd({color:0x2a2d37,roughness:.68,envMapIntensity:.45})
const nylon=sharedStd({color:0x222631,roughness:.55,envMapIntensity:.5})
const pinHead=sharedStd({color:0x24272f,metalness:.7,roughness:.4})
const lens=sharedStd({color:0x08090b,roughness:.08,envMapIntensity:.9})
const diode=sharedStd({color:0x34463d,metalness:.4,roughness:.25})

// Quarter of the case, measured on Apple's straight front.
const v=(x:number,y:number)=>new T.Vector2(x,y)
const corner=new T.CurvePath<T.Vector2>()
corner.add(new T.CubicBezierCurve(v(0,22),v(8,22),v(12.7,22),v(16,19.6)))
corner.add(new T.CubicBezierCurve(v(16,19.6),v(18.7,17.8),v(19,14),v(19,3)))
corner.add(new T.LineCurve(v(19,3),v(19,0)))
const edge=Array.from({length:256},(_,i)=>{
 const t=i/64,j=floor(t),p=corner.getPointAt(j%2?1-t+j:t-j)
 return [j<2?p.x:-p.x,j===0||j===3?p.y:-p.y] as Pair
})
const outline=(d:number):Pair[]=>edge.map(([x,y])=>[x*(1-d/19),y*(1-d/22)])

function housing(root:T.Group){
 const row=(d:number,z:number,limit=22):Point[]=>outline(d).map(([x,y])=>[x,sign(y)*min(abs(y),limit),z])
 const shell=(rows:Point[][],material:T.Material=alloy)=>{
  const mesh=put(root,grid(256,rows.length-1,(u,w)=>rows[Math.round(w*(rows.length-1))][Math.round((1-u)*256)%256]),material)
  // The first and last columns meet: give them one normal.
  const n=mesh.geometry.attributes.normal,sum=new T.Vector3()
  for(let k=0;k<n.count;k+=257){
   sum.fromBufferAttribute(n,k).add(new T.Vector3().fromBufferAttribute(n,k+256)).normalize()
   for(const i of [k,k+256])n.setXYZ(i,sum.x,sum.y,sum.z)
  }
 }
 shell([row(4,1.5),row(3,1.53),row(2,1.72),row(1.3,2.02),row(.8,2.42),row(.5,2.8)])
 // The ends are scooped out where the band slides in.
 shell([row(.5,2.8),row(.5,2.8,19)])
 shell([row(.5,2.8,19),row(.18,3.5,17.5),row(.025,4.35,17),row(0,5.1,17.8),row(.04,6,19.6)])
 shell([row(.04,6,19.6),row(.04,6)])
 shell([row(.04,6),row(.13,6.6),row(.33,7.2),row(.6,7.75),row(.95,8.15),row(1.15,8.3),row(1.35,8.3)])
 shell([row(1.05,8.31),row(1.4,8.31)],MAT.darkVoid)
 const plate=new T.Shape(outline(4).map(([x,y])=>v(x,y)))
 put(root,new T.ShapeGeometry(plate).rotateY(PI),nylon,0,0,1.5)
 const buttons=groupAt(root)
 buttons.name='buttons'
 // Digital Crown.
 const crown=groupAt(buttons,0,8.4,5.35)
 crown.rotation.y=PI/2
 put(crown,polar([[3.55,19.5],[3.53,19.2],[3.24,18.85],[2.9,17.5]],0,0,96),alloy)
 put(crown,polar([[3.15,20.75],[3.45,20.66],[3.62,20.47],[3.62,19.67],[3.55,19.47]],60,.17,480),alloy)
 put(crown,polar([[0,20.69],[2.6,20.69],[2.68,20.78],[2.9,20.81],[3.16,20.73]],0,0,128),alloy)
 // Side button, microphone, and the speaker slots on the other flank.
 const key=(material:T.Material,length:number,width:number,face:number)=>{
  const shape=new T.Shape(),r=width/2,h=length/2-r
  shape.absarc(0,h,r,0,PI)
  shape.absarc(0,-h,r,PI,2*PI)
  const g=new T.ExtrudeGeometry(shape,{depth:1,bevelThickness:.14,bevelSize:.14,bevelOffset:-.14,bevelSegments:3,curveSegments:24})
  put(buttons,g.rotateY(PI/2),material,face-1.14,-6.85,5.3)
 }
 key(MAT.darkVoid,11.3,3.5,19.04)
 key(alloy,10.8,3,19.22)
 put(buttons,new T.CircleGeometry(.43,32).rotateY(PI/2),MAT.darkVoid,19.02,1.4,5.3)
 for(const y of [-4.2,4.2])
  box(buttons,MAT.darkVoid,-18.55,y,5.1,.95,6.4,1,.45)
 glassDome(root,outline,[[1.12,8.22],[1.17,8.5],[1.33,8.95],[1.6,9.45],[1.98,9.9],[2.45,10.25],[2.95,10.5],[3.55,10.65],[4.2,10.7]],.32,lit(0))
}

const lettering=sharedStd({color:0x858891,transparent:true,roughness:.55,alphaMap:canvasTex(1536,1536,c=>{
 c.fillStyle='black';c.fillRect(0,0,1536,1536)
 c.translate(768,768);c.scale(48,48)
 c.strokeStyle='white'
 screenArc(c,'WATCH  •  SE  •  44MM  •  ALUMINUM CASE  •  ION-X GLASS  •  GPS  •  WR 50M',14.1,1.19,{height:.81,pen:.13,space:.22})
})})
/** The colour-matched back and its optical heart sensor. No photo of it was found: the layout is an estimate. */
function sensors(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=PI
 put(back,polar([[10.6,-.35],[12,-.62],[13.52,-.95],[15.6,-1.5]]),nylon)
 put(back,polar([[0,0],[6,-.03],[9,-.12],[10.4,-.3],[10.6,-.35]]),lens)
 for(let i=0;i<4;i++){
  const t=i*PI/2+PI/4,x=4.6*Math.sin(t),y=4.6*Math.cos(t)
  put(back,new T.RingGeometry(1.7,2.15,48),nylon,x,y,.01)
  put(back,new T.CircleGeometry(1.7,48),diode,x,y,0)
 }
 const print=new T.RingGeometry(13.6,14.9,192),{uv,position}=print.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/32+.5,position.getY(i)/32+.5)
 const dome=(r:number)=>r<15.6&&r>13.52?-.95-.55*(r-13.52)/2.08:-.95
 for(let i=0;i<uv.count;i++)position.setZ(i,dome(Math.hypot(position.getX(i),position.getY(i)))+.02)
 put(back,print,lettering)
 // Buttons that release the band.
 for(const e of [-1,1])for(const r of [1.08,.92]){
  const key=new T.Shape()
  key.absarc(3.24,0,r,-PI/2,PI/2)
  key.absarc(-3.24,0,r,PI/2,1.5*PI)
  key.closePath()
  put(back,new T.ShapeGeometry(key,24),r>1?MAT.darkVoid:nylon,0,e*16.6,r>1?-1.48:-1.46)
 }
}

function sportBand(band:T.Object3D,a:number,b:number){
 const curve=wristCurve(a,b,22.8,3.6,1.35)
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,17,4.3),new T.Vector3(0,20,4.3),new T.Vector3(0,21.7,4.12),...curve.points.filter((_,i)=>i%2===0)]))
 buildTuck(band,{
  path,material:rubber,metal:alloy,
  half:s=>s<3?16.3-.52*s-.24*s*s:10.7+1.9*max(0,1-(s-3)/10)**3,
  thick:s=>2.25+.6*(1-T.MathUtils.smoothstep(s,2,7)),
  slot:{at:18.7,half:[1.7,11.25]},wide:14.8,end:10.2,tail:44,
  holes:{pitch:6.8,radius:1.45,from:12,before:4,after:2},plate:4.6,stud:{radius:1.95,material:pinHead}
 })
}

// Numerals Duo on the 368 × 448 panel: the hour above, the minutes below, in two columns.
// The colors change at the middle of the screen, whatever digit stands there.
type Canvas=CanvasRenderingContext2D
type Box=[x:number,y:number,w:number,h:number]
const PEN=31
function digit(c:Canvas,d:string,[x,y,w,h]:Box){
 const l=x+PEN/2,r=x+w-PEN/2,t=y+PEN/2,b=y+h-PEN/2,m=t+(b-t)*.54
 if(d==='1'){
  // A stem at the right with a long flag down to the left.
  const s=x+w-PEN-1
  c.fill(new Path2D(`M${x} ${y+h*.17}L${s} ${y}H${x+w}V${y+h}H${s}V${y+PEN+4}L${x} ${y+h*.17+PEN}Z`))
  return
 }
 const line=(...p:[number,number][])=>{
  c.beginPath();c.moveTo(...p[0])
  for(let i=1;i<p.length-1;i++)c.arcTo(...p[i],...p[i+1],min(33,(r-l)*.3))
  c.lineTo(...p.at(-1)!);c.stroke()
 }
 const loop=(top:number,bottom:number)=>{
  c.beginPath();c.roundRect(l,top,r-l,bottom-top,min(33,(bottom-top)/2.4));c.stroke()
 }
 c.lineWidth=PEN
 if(d==='0')loop(t,b)
 else if(d==='2')line([l,t],[r,t],[r,m],[l,m],[l,b],[r+PEN/2,b])
 else if(d==='3'){line([l,t],[r,t],[r,m],[l+PEN,m]);line([l,b],[r,b],[r,m-PEN])}
 else if(d==='4'){line([l,y],[l,m],[r,m]);line([r,y],[r,y+h])}
 else if(d==='5')line([r+PEN/2,t],[l,t],[l,m],[r,m],[r,b],[l,b])
 else if(d==='6')line([r+PEN/2,t],[l,t],[l,b],[r,b],[r,m],[l,m])
 else if(d==='7')line([x,t],[r,t],[r,y+h])
 else if(d==='8'){loop(t,m);loop(m,b)}
 else {loop(t,m);line([r,m],[r,b],[l,b],[l,y+h-68])}
}
const LEFT=34.6,RIGHT=149,SMALL=99.8,WIDE=183
function numerals(c:Canvas,time:string){
 if(!/^\d{3,4}$/.test(time))return
 const hours=time.slice(0,-2),minutes=time.slice(-2)
 const boxes:[string,Box][]=hours.length>1
  ?[[hours[0],[LEFT,36,SMALL,218]],[hours[1],[RIGHT,36,WIDE,128]]]
  :[[hours,[hours==='1'?232:LEFT,36,hours==='1'?SMALL:297.4,128]]]
 boxes.push([minutes[0],[LEFT,268,SMALL,142]],[minutes[1],[RIGHT,178,WIDE,232]])
 c.save()
 c.beginPath();c.roundRect(0,0,368,448,66);c.clip()
 for(const [top,height,ground,ink] of [[0,224,'#0099d8','#d9d9da'],[224,224,'#7eb0d1','#000']] as const){
  c.save()
  c.beginPath();c.rect(0,top,368,height);c.clip()
  c.fillStyle=ground;c.fillRect(0,top,368,height)
  c.fillStyle=c.strokeStyle=ink
  c.lineCap='butt';c.lineJoin='round'
  for(const [d,box] of boxes)digit(c,d,box)
  c.restore()
 }
 c.restore()
}

const blank=()=>{}
/** The corners of the flat panel would stand out of the curved glass. */
function roundPanel(mesh:T.Mesh){
 const pitch=25.4/326,w=368*pitch/2,h=448*pitch/2,r=66*pitch
 const shape=new T.Shape()
 shape.absarc(w-r,h-r,r,0,PI/2)
 shape.absarc(r-w,h-r,r,PI/2,PI)
 shape.absarc(r-w,r-h,r,PI,1.5*PI)
 shape.absarc(w-r,r-h,r,1.5*PI,2*PI)
 const panel=new T.ShapeGeometry(shape,16),{position,uv}=panel.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/(2*w)+.5,position.getY(i)/(2*h)+.5)
 mesh.geometry.dispose()
 mesh.geometry=panel
}
function se(a:number,b:number){
 const root=new T.Group()
 housing(root)
 sensors(root)
 const panel=new T.Group()
 root.add(panel)
 const screen=buildLit(panel,{pixels:[368,448],pitch:25.4/326,z:10.41,dial:blank,fields:[{
  name:'time',box:[0,0,368,448],
  text:({hours,minutes})=>String(hours%12||12)+String(minutes).padStart(2,'0'),paint:numerals
 }]})
 roundPanel(panel.children[0] as T.Mesh)
 roundPanel(screen.children[0] as T.Mesh)
 fitBand(root,a,b,sportBand)
 return root
}

export const models:Models={
 'apple-watch-se-3':se
}
