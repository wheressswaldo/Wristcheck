import * as T from 'three'
import {ClaspSpace,engraving,fold} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {coin,grid,groupAt,polar,put,smooth,tau} from '../../geometry.ts'
import {BandPath,Links,linkProfile} from '../../links.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {weave} from '../../mesh.ts'
import {seamaster as script} from '../../brands/omega.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {DIAL_Z,FACE,bar300,bezel300,hands300,housing300,lines300,sapphire300,track300} from '../seamaster.ts'
import type {Look} from '../seamaster.ts'

const {sin,cos,PI:pi,max,min,round}=Math
const {lerp,smoothstep}=T.MathUtils
const satin=metal('titanium','satin'),across=metal('titanium','satinAcross'),soft=metal('titanium','soft'),frosted=metal('titanium','frosted')

// Seamaster Diver 300M 007 Edition, 210.90.42.20.01.001. It shares case, bezel and hands with the
// steel one but is 0.6 mm thinner, because its back is closed. In the plane of the dial everything
// is measured on Omega's front picture at 21.75 px/mm, heights on a dealer's profile.
const THINNER=.6
const look=once(():Look=>({
 steel:satin,satin,soft,slope:across,cuts:across,hand:satin,lume:MAT.tanLumeBlue,second:MAT.tanLumeGreen,
 insert:sharedStd({color:0x2b2422,roughness:.46,metalness:.12,envMapIntensity:.45}),scale:MAT.tanLumeBlue,drop:1.45
}))

/** Between dial and crystal the real one stays dark. */
const wall=sharedStd({color:0x4b4542,roughness:.4,metalness:.5,envMapIntensity:.5})
const PRINT='#e3b892'
const dial=once(()=>sharedStd({roughness:.55,metalness:.05,envMapIntensity:.34,map:canvasTex(3072,3072,c=>{
 c.translate(1536,1536);c.scale(1536/FACE,1536/FACE)
 const ground=c.createRadialGradient(0,0,2,0,0,FACE)
 ground.addColorStop(0,'#2f2624');ground.addColorStop(.75,'#2a211f');ground.addColorStop(1,'#201918')
 c.fillStyle=ground;c.fillRect(-FACE,-FACE,FACE*2,FACE*2)
 // The anodised aluminium keeps a fine grain.
 const random=seeded(7007)
 for(let i=0;i<60000;i++){
  const r=FACE*Math.sqrt(random()),a=random()*tau,s=.03+.04*random()
  c.fillStyle=i%2?'rgba(120,98,88,.13)':'rgba(8,5,5,.2)'
  c.fillRect(r*cos(a),r*sin(a),s*1.5,s)
 }
 c.lineCap='butt';c.lineJoin='round'
 c.fillStyle=c.strokeStyle=PRINT
 track300(c,1.03,.5)
 lines300(c,1.26)
 c.save();c.fillStyle='#d8222c';script(c,.15);c.restore()
 // Broad arrow of the British Ministry of Defence.
 c.beginPath();c.rect(-1.5,5.72,3,2.42);c.save();c.clip()
 c.fillRect(-.14,6,.28,2.3)
 c.lineWidth=.29;c.lineJoin='miter';c.miterLimit=9
 c.beginPath();c.moveTo(-1.35,8.6);c.lineTo(0,6.1);c.lineTo(1.35,8.6);c.stroke()
 c.restore()
})}))

function face(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z),{hand,lume}=look()
 put(p,new T.CircleGeometry(FACE,160),dial())
 put(p,polar([[FACE-.05,-.02],[15.55,2.5]]),wall)
 put(p,polar([[15.55,2.5],[15.6,2.58],[15.72,2.6],[15.78,2.5]]),satin)
 for(const x of [-.94,.94])bar300(groupAt(p,x,11.2),1.68,3.9,.38,look())
 for(const side of [-1,1])bar300(groupAt(p,side*11.22,0,0,pi/2),1.66,3.9,.38,look())
 bar300(groupAt(p,0,-11.28),1.58,3.9,.38,look())
 for(const i of [1,2,4,5,7,8,10,11]){
  const q=groupAt(p,11.62*sin(i*pi/6),11.62*cos(i*pi/6))
  coin(q,hand,1.24,0,.42)
  coin(q,lume,1.05,.38,.09)
  put(q,new T.SphereGeometry(1.03,48,12,0,tau,0,pi/2).rotateX(pi/2),lume,0,0,.46).scale.z=.14
 }
 hands300(p,look())
}

// The closed back carries the codes of the Royal Navy, and the number and year of the first film.
const text=(c:CanvasRenderingContext2D,letters:string,y:number,w:number,h:number)=>{
 // The strokes of the slashes are drawn apart, because the alphabet has none.
 const parts=letters.split('/'),advance=(s:string)=>[...s].reduce((n,l)=>n+(l==='1'?72:114),0),gap=165
 const total=parts.reduce((n,s)=>n+advance(s),0)+gap*(parts.length-1)
 let x=-w/2
 for(const [i,part] of parts.entries()){
  const wide=advance(part)*w/total,g=gap*w/total
  inscription(c,part,y,wide-.35,h,13,x+wide/2)
  x+=wide
  if(i<parts.length-1){c.beginPath();c.lineWidth=.2;c.moveTo(x+g*.3,y+h*.55);c.lineTo(x+g*.7,y-h*.55);c.stroke();x+=g}
 }
}
const codes=once(()=>engraving(36,36,c=>{
 const ink=c.fillStyle='#57524e';c.strokeStyle=ink
 c.lineWidth=.62;c.lineCap='butt';c.lineJoin='miter'
 c.beginPath();c.moveTo(0,-9.4);c.lineTo(0,-3.5);c.stroke()
 c.beginPath();c.moveTo(-2.25,-3.9);c.lineTo(-.35,-9.1);c.moveTo(2.25,-3.9);c.lineTo(.35,-9.1);c.stroke()
 text(c,'0552/923',0,15.4,1.62);text(c,'7697',3.05,7,1.62);text(c,'A/007/62',6,15.4,1.62)
 c.lineWidth=.14;c.beginPath();c.arc(0,0,13,0,tau);c.stroke()
 c.fillStyle=c.strokeStyle='#38332f'
 const arc=(letters:string,middle:number,step:number)=>{
  c.textAlign='center';c.textBaseline='middle';c.font='600 1.55px "Eurostile Extended","Microgramma",Verdana,sans-serif'
  for(const [i,letter] of [...letters].entries()){
   c.save();c.rotate(middle+(i-(letters.length-1)/2)*step);c.fillText(letter,0,-15.1);c.restore()
  }
 }
 arc('DIVER 300M',.03,.085);arc('300m / 1000ft',pi/2-.05,.077);arc('NAIADLOCK',-pi/2-.02,.092)
 // Marks before and after the name of the lock.
 for(const [at,tip] of [[-pi/2-.46,0],[-pi/2+.42,1]] as const){
  c.save();c.rotate(at);c.lineWidth=.22;c.beginPath();c.moveTo(-.55,-15.1);c.lineTo(.55,-15.1)
  if(!tip){c.moveTo(-.5,-15.7);c.lineTo(-.5,-14.5)}
  c.stroke()
  if(tip){c.beginPath();c.moveTo(.95,-15.1);c.lineTo(.2,-15.65);c.lineTo(.2,-14.55);c.fill()}
  c.restore()
 }
 // The number of the agent, whose seven is a pistol.
 c.save();c.translate(-.2,15.1);c.transform(1,0,-.28,1,0,0);c.lineWidth=.34
 for(const x of [-1.75,-.45]){c.beginPath();c.ellipse(x,0,.42,.78,0,0,tau);c.stroke()}
 c.beginPath();c.moveTo(.35,-.72);c.lineTo(1.5,-.72);c.lineTo(.75,.85);c.stroke()
 c.fillRect(1.2,-.92,1.75,.3);c.fillRect(1.45,-.7,.5,.32)
 c.restore()
}))
function back(root:T.Object3D){
 put(root,polar([[17.7,0],[13.05,0],[13,.05]]),frosted)
 put(root,new T.CircleGeometry(13.02,128).rotateY(pi),satin,0,0,.02)
 put(root,new T.CircleGeometry(17.6,128).rotateY(pi),codes(),0,0,-.004).castShadow=false
 // Sixteen bows cut into the rim, where a tool turns the lock.
 const count=16,edge=(u:number)=>{const q=2*(u*count-Math.floor(u*count))-1;return 19.35-.95*(1-q*q)}
 const zone=(from:(u:number)=>number,to:(u:number)=>number,height:(v:number)=>number,m:T.Material,n:number)=>put(root,grid(count*20,n,(u,v)=>{
  const r=lerp(from(u),to(u),v)
  return [r*sin(-u*tau),r*cos(u*tau),height(v)]
 }),m)
 zone(()=>17.7,edge,()=>0,frosted,3)
 zone(edge,()=>19.4,v=>.75*v**.6,across,4)
 put(root,polar([[19.75,1.75],[19.4,.75]]),satin)
 put(root,polar([[20.3,2.4],[19.75,1.75]]),MAT.darkVoid)
}

// The bracelet. All stations count from the spring bar in millimetres.
const BAR=4.2,THICK=2.5,WIDTH=19.8
/** Length of the 6 o'clock half, its first hole and the distance to the next. */
const LONG=102,HOLES={first:41,pitch:7.4,count:7}
/** The 12 o'clock half lies over the free end of the other one and over the folded blades. */
const LIFT=4
const crown=once(()=>engraving(6,6,c=>{
 c.strokeStyle='#5b5652';c.lineWidth=.22
 // Only the outline of the letter is cut.
 c.save();c.beginPath()
 c.stroke(new Path2D('M-2.35 1.85V2.3L-.55 2.3V1.2C-2.4 .1 -1.9 -2.1 0 -2.1S2.4 .1 .55 1.2V2.3H2.35V1.85M-2.35 1.85H-1.5C-3.6 -.4 -2.6 -2.75 0 -2.75S3.6 -.4 1.5 1.85H2.35'))
 c.restore()
}))
function clasp(space:ClaspSpace,free:(parent:T.Object3D)=>void){
 // Heights count from the middle of the lower half.
 const w=10.2,roof=LIFT+1.95,arm=2.05
 const bow=(x:number)=>5.9+1.6*(1-smoothstep(Math.abs(x),3.2,9))
 const cover=space.piece('clasp-cover',12,-5.2,LIFT,-1.2)
 // The sloping lip toward the holes, the roof with the name, and the bar that holds the mesh.
 cover.tile({x:[-w-.1,w+.1],s:[-3.6,bow],top:roof,low:arm+.6,face:satin,edge:soft,bevel:.85})
 cover.tile({x:[-w-.1,w+.1],s:[-6.2,-3.5],top:roof-.75,low:LIFT-1.2,face:satin,edge:soft,bevel:.6})
 cover.decal(crown(),4.6,4.6,1.7,roof)
 // Cheeks with rounded ends. A button stands in the window of each.
 const cheek=new T.Shape(smooth([[-7.9,-1.1],[-8.3,.6],[-6.6,2.1],[-2,2.55],[3,2.35],[5.9,1.3],[6.2,-.6],[4.6,-2],[0,-2.15],[-5.4,-2],[-7.9,-1.1]]).map(([y,z])=>new T.Vector2(y,z)))
 for(const side of [-1,1]){
  const g=new T.ExtrudeGeometry(cheek,{depth:1.05,bevelSize:.18,bevelThickness:.18,bevelSegments:3,curveSegments:8}).rotateY(pi/2).rotateX(pi/2)
  const mesh=new T.Mesh(g,satin)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.position.x=side>0?0:-1.05
  cover.mount(-.4,LIFT-.35,side*w).add(mesh)
 }
 cover.pushers(-1,LIFT-.4,w+1.45,[1.7,5.6,2.2],soft)
 cover.done()
 // The frame around the lower half, whose pin stands in one of the holes.
 const frame=space.piece('clasp-link',6,2,0)
 for(const side of [-1,1])frame.tile({x:side>0?[w-.1,w+.75]:[-w-.75,-w+.1],s:[-4,6.4],top:arm-.1,low:-1,face:satin,edge:satin,bevel:.2})
 frame.tile({x:[-w-.7,w+.7],s:[-3.4,5.4],top:arm-.1,low:THICK/2+.12,face:satin,edge:soft,bevel:.15})
 const stud=new T.Mesh(polar([[.62,-1.05],[.62,1.2],[0,1.3]]),soft)
 frame.mount(PIN,-.1).add(stud)
 frame.done()
 // Two blades of one curve that turn about a hinge under the 12 o'clock half.
 const far=-33,low=space.low
 fold(space,[-1,arm+.3-low],[far,arm-low],[1,arm-.3-low])
 for(const [half,from,h,x] of [[12,-1,arm+.3,3.6],[6,1,arm-.3,5.6]] as const){
  const blade=space.piece('clasp-blade',half,from,h)
  const flank=(s:number)=>x*(1-.16*sin(pi*min(1,max(0,(s-far)/(from-far)))))
  if(half===12)blade.tile({x:[s=>-flank(s),flank],s:[far-.9,from+.9],top:arm+.58,low:arm+.05,face:satin,edge:soft,bevel:.12})
  else for(const side of [-1,1])blade.tile({x:side>0?[()=>3.75,flank]:[s=>-flank(s),()=>-3.75],s:[far-.9,from+.9],top:arm+.3,low:arm-.55,face:satin,edge:soft,bevel:.12})
  const pin=new T.Mesh(new T.CylinderGeometry(.42,.42,11.2,16).rotateZ(pi/2),soft)
  if(half===6)blade.mount(far,arm).add(pin)
  blade.done()
  if(half===12)continue
  // The free end of the lower half rests on this blade and swings with it.
  const end=new T.Group()
  end.rotation.z=pi
  space.group.children.at(-1)!.children[0].add(end)
  free(end)
 }
}
/** Where the pin of the clasp stands, toward 6 o'clock from the middle. */
const PIN=2
function band(root:T.Group,a:number,b:number){
 const low=new BandPath(wristCurve(a,b,21.35,3.95,THICK/2+.15)),{length}=low
 // How much of the free end lies under the other half depends on the wrist.
 const tail=min(length-16,max(9,LONG-length)),full=max(20,min(length-tail,length-38))
 const n=160,high=new BandPath(new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>{
  const s=length*i/n,{y,z}=low.above(s,LIFT*smoothstep(s,max(3.5,full-13),full+3))
  return new T.Vector3(0,y,z)
 })))
 const pin=length-PIN,shift=(pin-HOLES.first)-HOLES.pitch*round((pin-HOLES.first)/HOLES.pitch)
 const holes=Array.from({length:HOLES.count},(_,i)=>HOLES.first+shift+i*HOLES.pitch).filter(s=>s<length+tail-3)
 const mesh=(side:T.Object3D,path:BandPath,from:number,to:number,at:number[]=[])=>weave(side,{
  path,from,to,width:WIDTH,thick:THICK,pitch:1.82,column:1.25,shift:.42,crown:[.6,.93],lean:.27,metal:satin,floor:frosted,
  eyelets:{at,outer:2.15,inner:.9}
 })
 // Under the cover, where the pin holds it, the lower half passes into its free end.
 const part=length-PIN+2.4
 for(const half of [12,6]){
  const side=new T.Group(),path=half===12?high:low
  side.name='band-'+half
  side.userData.path=path
  if(half===6)side.rotation.z=pi
  const bar=new Links()
  bar.bar(path.frame(0,BAR),linkProfile(path.at(0).distanceTo(path.at(BAR)),{thick:2.75,arch:.12,roll:.85}),{
   left:[-WIDTH/2,-WIDTH/2],right:[WIDTH/2,WIDTH/2],face:satin,edge:soft,side:satin,bevel:.12
  })
  bar.build(side)
  if(half===12)mesh(side,path,BAR-.35,path.length-6)
  else mesh(side,path,BAR-.35,part,holes.filter(s=>s<part))
  root.add(side)
 }
 const space=new ClaspSpace(low,WIDTH,THICK/2,-THICK/2)
 root.add(space.group)
 clasp(space,end=>mesh(end,low,part,length+tail,holes.filter(s=>s>part+2)))
}

export function seamaster007(a:number,b:number){
 const root=new T.Group(),head=groupAt(root,0,0,-THINNER)
 housing300(head,look())
 bezel300(head,look())
 face(head)
 sapphire300(head)
 back(root)
 fitBand(root,a,b,band)
 return root
}

export const models:Models={
 'omega-seamaster-007':seamaster007
}
