import * as T from 'three'
import {royalOakLinks,royalOakStud} from '../bracelet-styles.ts'
import {traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {engraving} from '../clasp.ts'
import {box,coin,facets,facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {monogram,paintMonogram} from '../monogram.ts'
import {eachSquare,squareRelief} from '../tapisserie.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,sqrt,hypot,abs,min,max,PI:pi}=Math
const {lerp,clamp}=T.MathUtils

// Royal Oak 41 (15510ST) and 37 (15550ST). Cases, bezels and bracelets are
// measured from straight photos of each size, the dial from a 15500ST with the
// short 3 o'clock baton of the 15400ST. All sizes in millimetres.

interface Spec {
 /** Edge of the polished lip around the glass. */
 opening:number
 /** Bezel from the middle of a side: brushed face and foot of the bevel. */
 face:number
 foot:number
 /** Circle of the screws and their radius to a corner. */
 screws:number
 screw:number
 top:number
 /** Heights of the bevel's foot, the bezel's foot and the lower edge of the flank. */
 bevel:number
 seat:number
 low:number
 /** Y where the flat side of the case ends, of the crease and of the first joint. */
 side:number
 crease:number
 joint:number
 /** Outline of the flank beyond the flat side. */
 flank:Pair[]
 middle:number
 /** The dial of the 37 is this much smaller. */
 dial:number
 crown:number
 band:number
 clasp:number
}
const SPECS:Record<'37'|'41',Spec>={
 '41':{
  opening:16.15,face:19.08,foot:20.55,screws:18,screw:1.05,top:10.15,bevel:8.9,seat:7.25,low:2,
  side:8.15,crease:20.85,joint:25,middle:20.4,dial:1,crown:20.4,band:26.1,clasp:16.5,
  flank:[[8.15,19.6],[10.18,18.57],[13.44,17.04],[16.7,15.72],[19.96,14.56],[23.2,13.54],[25,13.05]]
 },
 '37':{
  opening:14.55,face:17.25,foot:18.6,screws:16.42,screw:1.03,top:8.65,bevel:7.5,seat:6.1,low:1.6,
  side:7.4,crease:19,joint:23.05,middle:18.5,dial:.9,crown:18.55,band:23.4,clasp:15.2,
  flank:[[7.4,17.85],[9.4,16.8],[12.4,15.39],[15.4,14.17],[18.43,13.13],[21.4,12.13],[23.05,11.7]]
 }
}
/** Fall from the crease to the first link, and depth of the polished chamfer. */
const FALL=3.7,CUT=.6

/** Eight shallow arcs that meet in crisp corners. Their centres lie across the dial. */
function octagon(t:number,r:number,foot:number){
 const half=pi/8,roll=.012,gap=abs(t%(pi/4)-half)
 const a=half-(gap<roll?(roll+gap*gap/roll)/2:gap),far=.8*foot
 return sqrt((r+far)**2-(far*sin(a))**2)-far*cos(a)
}

let dial:T.Material|undefined
const STEP=1.268,SQUARE=.89,RING=14.85,RIM=15.8
function dialFace(){
 if(dial)return dial
 const S=2048
 const map=canvasTex(S,S,c=>{
  c.translate(S/2,S/2); c.scale(S/2/(RIM*1.03),S/2/(RIM*1.03))
  const tone=(x:number,y:number)=>Math.round(130-78*min(1,hypot(x+2.4,y+9)/18.5))
  const shade=c.createRadialGradient(-2.4,-9,0,-2.4,-9,18.5)
  shade.addColorStop(0,'rgb(112,112,111)'); shade.addColorStop(1,'rgb(44,45,46)')
  c.save()
  c.beginPath(); c.arc(0,0,RING,0,tau); c.clip()
  c.fillStyle=shade; c.fillRect(-RIM,-RIM,2*RIM,2*RIM)
  // The tool leaves rows of tiny pits in the wide grooves.
  for(let k=0;k*.158<2*RING;k++)for(let j=0;j*.158<2*RING;j++){
   const x=k*.158-RING,y=j*.158-RING,away=(v:number)=>abs((v/STEP%1+1.5)%1-.5)*STEP
   if(max(away(x-STEP/2),away(y-STEP/2))<SQUARE/2||(k+j)%2)continue
   c.fillStyle='rgba(10,10,10,.34)'; c.fillRect(x-.05,y-.05,.1,.1)
  }
  const h=SQUARE/2,edge=.075
  eachSquare(STEP,RING+1,(x,y)=>{
   const v=tone(x,y)
   c.fillStyle=`rgb(${v},${v},${v})`; c.fillRect(x-h,y-h,SQUARE,SQUARE)
   c.fillStyle='rgba(248,247,243,.42)'
   c.fillRect(x-h,y-h,SQUARE,edge); c.fillRect(x-h,y-h,edge,SQUARE)
   c.fillStyle='rgba(6,6,7,.6)'
   c.fillRect(x-h,y+h-edge,SQUARE,edge*1.4); c.fillRect(x+h-edge,y-h,edge*1.4,SQUARE)
  },.5)
  // A smooth plate carries the name.
  c.fillStyle=shade; c.fillRect(-5.8,-6.56,11.6,1.96)
  c.strokeStyle='rgba(240,240,236,.35)'; c.lineWidth=.06; c.strokeRect(-5.8,-6.56,11.6,1.96)
  c.restore()

  // Plain ring for the minutes.
  c.beginPath(); c.arc(0,0,RIM*1.04,0,tau); c.arc(0,0,RING,0,tau,true)
  c.fillStyle='#373838'; c.fill('evenodd')
  c.strokeStyle='rgba(225,225,220,.6)'; c.lineWidth=.05
  c.beginPath(); c.arc(0,0,RING,0,tau); c.stroke()
  c.fillStyle='#f1f2f0'
  for(let i=0;i<60;i++){
   c.save(); c.rotate(i*pi/30)
   const w=i%5?.075:.12
   c.fillRect(-w/2,-15.72,w,.44)
   c.restore()
  }
  // Both words start with a taller capital.
  c.fillStyle='#f4f4f1'
  for(const [text,x0,x1,h] of [['A',-5.38,-4.5,1.43],['UDEMARS',-4.4,1,1.21],['P',1.49,2.2,1.43],['IGUET',2.3,5.5,1.21]] as const)
   signature(c,text,(x0+x1)/2,-4.82-h/2,x1-x0,h,3)
  for(const [text,angle] of [['SWISS',.155],['MADE',-.155]] as const){
   c.save(); c.rotate(angle); inscription(c,text,13.72,2.05,.5,17); c.restore()
  }
 })
 dial=sharedStd({map,bumpMap:squareRelief(RIM,STEP,(STEP-SQUARE)/2,RING+1,.5,RING),bumpScale:.34,roughness:.5,metalness:.26,envMapIntensity:.6})
 return dial
}

const appliedSilver=sharedStd({color:0xf3f3ef,roughness:.29,metalness:.48,envMapIntensity:1.1})
const dateDisc=sharedStd({map:canvasTex(256,256,c=>{
 c.fillStyle='#262727'; c.fillRect(0,0,256,256)
 c.fillStyle='#f2f4f6'
 inscription(c,'8',128,100,150,13,128)
}),roughness:.75,metalness:0,envMapIntensity:.25})

/** Applied baton with cut corners, broad polished chamfers and a channel of lume. */
function baton(parent:T.Object3D,y:number,w:number,length:number,h:number,z=0,x=0){
 const cut=.27,side=.27,a=w/2,b=length/2
 const ring=(inset:number,z:number):Point[]=>{
  const u=a-inset,v=b-inset,k=cut*(1-inset/a*.6)
  return ([[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[k-u,v],[-u,v-k],[-u,-v+k],[k-u,-v]] as Pair[]).map(([p,q])=>[x+p,y+q,z])
 }
 const rings=[ring(0,z),ring(0,z+h-.14),ring(side,z+h)]
 facets(parent,[rings[2],...[0,1].flatMap(j=>rings[0].map((_,i)=>{
  const k=(i+1)%8
  return [rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]
 }))],MAT.steelHand)
 box(parent,MAT.darkVoid,x,y,z+h,w-2*side-.06,length-2*side-.06,.02,.005)
 box(parent,MAT.lumeGreen,x,y,z+h+.01,w-2*side-.16,length-2*side-.16,.05,.02)
}

function hand(parent:T.Object3D,z:number,angle:number,tip:number,hub:number){
 const g=groupAt(parent,0,0,z,angle)
 box(g,MAT.steelHand,0,1.35,.1,.5,1.5,.2,.05)
 baton(g,(tip+1.85)/2,1.1,tip-1.85,.3)
 coin(g,MAT.steelHand,hub,0,.22)
 return g
}

function buildBezel(root:T.Object3D,s:Spec){
 const {opening,face,foot,top,bevel,seat}=s
 const row=(r:number)=>r<face?()=>r:(t:number)=>octagon(t,r,foot)
 // One sheet for each side keeps the corners sharp.
 const band=(profile:Pair[],material:T.Material)=>{
  for(let k=0;k<8;k++)put(root,grid(40,profile.length-1,(u,v)=>{
   const [r,z]=profile[Math.round(v*(profile.length-1))],t=(k+.5+u)*pi/4,d=row(r)(t)
   return [d*cos(t),d*sin(t),z]
  }),material)
 }
 band([[foot-.6,seat-1.3],[foot-.32,seat],[foot,seat+.03]],MAT.darkVoid)
 band([[foot,seat+.03],[foot,bevel-.05]],MAT.steelSatin)
 // Roll the edges of the bevel a little and leave one broad mirror.
 band([[foot,bevel-.05],[foot-.035,bevel+.03],[face+.045,top-.045],[face,top]],MAT.steel)
 band([[face,top],[opening,top]],MAT.steelSatin)
 put(root,polar([[opening,top],[opening-.16,top-.13],[opening-.27,top-.13]]),MAT.steel)

 // Hexagonal screws, sunk into the face. Every slot follows the circle.
 for(let i=0;i<8;i++){
  const angle=(i+.5)*pi/4,g=groupAt(root,s.screws*cos(angle),s.screws*sin(angle),top,angle),r=s.screw
  const hexagon=(radius:number,depth:number)=>new T.CylinderGeometry(radius,radius,depth,6).rotateX(pi/2).rotateZ(pi/2)
  put(g,hexagon(r,.02),MAT.darkVoid,0,0,-.005)
  put(g,hexagon(r-.045,.02),MAT.steel,0,0,.004)
  box(g,MAT.darkVoid,0,0,.012,.34,2*r*.9,.012,.004)
  box(g,MAT.steelSatin,0,0,.016,.2,2*r*.9-.08,.012,.004)
 }
}

/** The case: a flat top, a crease, and shoulders that fall to the bracelet between two polished chamfers. */
function buildCase(root:T.Object3D,s:Spec){
 const {side,crease,joint,low,middle}=s,satin=MAT.steelSatin
 const flank=traced(s.flank),deck0=s.seat-.15,deckEnd=deck0-.75
 const flat=side,outer=(y:number)=>y<flat?lerp(middle,s.flank[0][1],(y/flat)**2):flank(y)
 const part=(y:number)=>clamp((y-side)/(crease-side),0,1)
 const wide=(y:number)=>1.04*part(y)-.14*clamp((y-crease)/(joint-crease),0,1)
 const deck=(y:number)=>y<crease?deck0-.75*part(y):deckEnd-FALL*(y-crease)/(joint-crease)
 // The outer edge of the chamfer turns a little before the crease.
 const turn=crease-.4
 const rim=(y:number)=>y<turn?deck(y)-CUT*part(y):lerp(deck(turn)-CUT*part(turn),deckEnd-FALL-CUT,(y-turn)/(joint-turn))
 const tip=joint-2.1,belly=joint-5.5
 const under=(y:number)=>y<side?low:y<belly?lerp(low,low-.35,(y-side)/(belly-side))
  :y<tip?lerp(low-.35,.05,(y-belly)/(tip-belly))
  :lerp(.05,rim(joint),1-sqrt(max(0,1-((y-tip)/2.1)**2)))
 const sheet=(sx:number,sy:number,nx:number,ny:number,at:(u:number,v:number)=>Point,out:Point,material:T.Material)=>
  put(root,facing(grid(nx,ny,(u,v)=>{const [x,y,z]=at(u,v);return [sx*x,sy*y,z]}),out),material)
 for(const sy of [-1,1]){
  for(const sx of [-1,1]){
   const inner=(y:number)=>sqrt(max(0,(s.opening-.6)**2-y*y))
   sheet(sx,sy,12,40,(u,v)=>{
    const y=crease*v,x0=inner(y)
    return [lerp(x0,max(x0,outer(y)-wide(y)),u),y,deck(y)]
   },[0,0,1],satin)
   // Chamfer before and after the crease.
   sheet(sx,sy,1,36,(u,v)=>{
    const y=lerp(side,lerp(crease,turn,u),v)
    return [outer(y)-wide(y)*(1-u),y,lerp(deck(y),rim(y),u)]
   },[sx,0,1],MAT.steel)
   sheet(sx,sy,1,12,(u,v)=>{
    const y=lerp(lerp(crease,turn,u),joint,v)
    return [outer(y)-wide(y)*(1-u),y,lerp(deck(y),rim(y),u)]
   },[sx,sy,1],MAT.steel)
   for(const [y0,y1,n] of [[0,side,10],[side,turn,40],[turn,joint,24]])sheet(sx,sy,8,n,(u,v)=>{
    const y=lerp(y0,y1,v)
    return [outer(y),y,lerp(rim(y),under(y),u)]
   },[sx,0,0],satin)
   // Slotted screw of the first link.
   const y=joint-2.55,z=1.15*(low/2)+.4,slope=(outer(y+.2)-outer(y-.2))/.4
   const seat=groupAt(root,sx*outer(y),sy*y,z)
   seat.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx,-sy*slope,0).normalize())
   coin(seat,MAT.darkVoid,.6,.004,.01); coin(seat,MAT.steel,.53,.012,.01)
   const slot=box(seat,MAT.darkVoid,0,0,.02,.17,1.02,.012,.003)
   slot.rotation.z=.5
  }
  // Shoulder between the chamfers, then the underside.
  const span=(y0:number,y1:number,ny:number,z:(y:number)=>number,out:Point,trim:(y:number)=>number)=>
   sheet(1,sy,16,ny,(u,v)=>{const y=lerp(y0,y1,v);return [lerp(-1,1,u)*(outer(y)-trim(y)),y,z(y)]},out,satin)
  span(crease,joint,10,deck,[0,sy,1],wide)
  span(0,joint,60,under,[0,0,-1],()=>0)
  sheet(1,sy,1,1,(u,v)=>[lerp(-1,1,u)*(outer(joint)-.9*v),joint,lerp(rim(joint),deck(joint),v)],[0,sy,0],satin)

  // The first pair of studs lies in the shoulder and hinges the bracelet.
  const run=joint-crease,angle=Math.atan2(FALL,run)
  for(const sx of [-1,1]){
   const thick=2.2,h=s.band*.049+.6,holder=groupAt(root,sx*s.band*.247,sy*joint,deck(joint))
   holder.rotation.x=-sy*angle
   put(holder,royalOakStud(4.5,h,thick,-sy),[satin,MAT.steel],0,0,.045-thick/2)
   // Hairline around the half that is let into the case.
   const line=new T.Shape([new T.Vector2(h+.045,0)])
   for(let i=0;i<=12;i++){const u=1-i/6;line.lineTo(u*(h+.045),-sy*(2.295-.42*u*u))}
   line.lineTo(-h-.045,0)
   const gap=facing(new T.ShapeGeometry(line),[0,0,1])
   put(holder,gap,MAT.darkVoid,0,0,.02)
  }
 }
 buildBack(root,s)
}

/** Screwed back: an octagon with a brushed face, and the movement behind sapphire. */
function buildBack(root:T.Object3D,s:Spec){
 const r=s.opening*1.03,g=groupAt(root)
 g.rotation.y=pi
 const ring=(profile:Pair[],material:T.Material)=>put(g,grid(256,profile.length-1,(u,v)=>{
  const [d,z]=profile[Math.round(v*(profile.length-1))],t=u*tau,k=d>s.opening*.85?octagon(t,d,r)/d:1
  return [d*k*cos(t),d*k*sin(t),z]
 }),material)
 ring([[r,-s.low-.4],[r,-.55]],MAT.steelSatin)
 ring([[r,-.55],[r-.8,0]],MAT.steel)
 ring([[r-.8,0],[s.opening*.74,0]],MAT.steelSatin)
 put(g,polar([[s.opening*.74,0],[s.opening*.72,-.25],[0,-.25]]),MAT.steel)
 put(g,new T.CircleGeometry(s.opening*.72,96),movement(),0,0,-.2)
 for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4,hole=groupAt(g,s.opening*.87*cos(a),s.opening*.87*sin(a),0,i*1.7)
  coin(hole,MAT.darkVoid,.85,.002,.01); coin(hole,MAT.steel,.78,.008,.01)
  box(hole,MAT.darkVoid,0,0,.016,.2,1.5,.012,.003)
 }
}
let calibre:T.Material|undefined
/** Calibre 4302: striped bridges below an openworked gold rotor. */
const movement=()=>calibre??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512); c.scale(512,512)
 c.fillStyle='#8f9192'; c.fillRect(-1,-1,2,2)
 for(let i=-14;i<14;i++){
  const stripe=c.createLinearGradient(i*.07,0,i*.07+.07,0)
  stripe.addColorStop(0,'#7d7f80'); stripe.addColorStop(.5,'#b9bbbb'); stripe.addColorStop(1,'#7d7f80')
  c.fillStyle=stripe; c.fillRect(i*.07,-1,.07,2)
 }
 c.lineWidth=.012; c.strokeStyle='#4d4f50'
 for(const [x,y,r] of [[-.42,-.5,.23],[.45,-.42,.2],[-.55,.12,.17],[.1,-.66,.14]]){
  c.beginPath(); c.arc(x,y,r,0,tau); c.stroke()
  c.fillStyle='#b01f4e'; c.beginPath(); c.arc(x,y,.028,0,tau); c.fill()
 }
 c.fillStyle='#d9a566'; c.strokeStyle='#8c6331'
 c.beginPath(); c.arc(0,0,.97,.12,pi-.12); c.arc(0,0,.74,pi-.12,.12,true); c.closePath(); c.fill(); c.stroke()
 for(const a of [.35,1.1,2.04,2.79]){
  c.save(); c.rotate(a); c.fillRect(.1,-.045,.7,.09); c.strokeRect(.1,-.045,.7,.09); c.restore()
 }
 c.beginPath(); c.arc(0,0,.2,0,tau); c.fill(); c.stroke()
 c.fillStyle='#8a8d8f'; c.beginPath(); c.arc(0,0,.11,0,tau); c.fill()
}),roughness:.34,metalness:.55,envMapIntensity:.8})

/** Hexagonal crown whose ends are turned to a cone, with the monogram cut into its cap. */
function buildCrown(root:T.Object3D,s:Spec){
 const flat=2.8,crown=groupAt(root,s.crown,0,(s.seat-.1+s.low)/2-.1)
 crown.rotation.y=pi/2
 const brushed=metal('steel','satin'),end=2.62,turned=2.72
 const reach=(t:number)=>flat/cos(t)
 // Where the cone meets a face, seen along the crown.
 const near=(t:number)=>.12+(reach(t)-turned)*.6
 for(let i=0;i<6;i++){
  const face=groupAt(crown,0,0,0,i*pi/3)
  const at=(u:number)=>lerp(-pi/6,pi/6,u)
  const point=(t:number,r:number,z:number):Point=>[r*cos(t),r*sin(t),z]
  put(face,facing(grid(16,4,(u,v)=>{const t=at(u);return point(t,reach(t),lerp(near(t),end-near(t),v))}),[1,0,0]),brushed)
  put(face,facing(grid(16,2,(u,v)=>{const t=at(u);return point(t,lerp(reach(t),2.35,v),lerp(end-near(t),end+.12,v))}),[0,0,1]),MAT.steel)
  put(face,facing(grid(16,1,(u,v)=>{const t=at(u);return point(t,lerp(reach(t),2,v),lerp(near(t),0,v))}),[0,0,-1]),MAT.steel)
 }
 put(crown,polar([[2.35,end+.12],[2.27,end+.12],[2.27,end+.42],[2.19,end+.5],[0,end+.5]]),brushed)
 const mark=put(crown,new T.PlaneGeometry(3,3),crownMark(),0,0,end+.51)
 mark.rotation.z=pi/2
}
let cut:T.Material|undefined
const crownMark=()=>cut??=engraving(3,3,c=>{c.fillStyle='rgba(20,20,20,.86)';paintMonogram(c,1)})

export function royaloak(a:number,b:number,size:'37'|'41'){
 const s=SPECS[size],root=new T.Group()
 buildCase(root,s)
 buildBezel(root,s)
 buildCrown(root,s)

 const depth=2.15,p=groupAt(root,0,0,s.top-.14-depth)
 const rehaut=s.opening-.27
 put(p,new T.CircleGeometry(rehaut,160),MAT.darkVoid,0,0,-.05)
 put(p,polar([[rehaut-.25,0],[rehaut-.12,depth-.35],[rehaut,depth]]),MAT.steel)
 const d=groupAt(p)
 d.scale.set(s.dial,s.dial,1)
 put(d,new T.CircleGeometry(RIM*1.03,192),dialFace()).receiveShadow=true

 // The monogram is one piece of white gold on two feet.
 put(d,new T.ExtrudeGeometry(monogram(),{depth:.16,bevelThickness:.04,bevelSize:.02,bevelOffset:-.02,bevelSegments:2}),appliedSilver,0,8.25,.02)

 for(let i=0;i<12;i++){
  const holder=groupAt(d,0,0,0,-i*pi/6)
  if(i===3)baton(holder,13.3,.9,2.6,.42)
  else if(i)baton(holder,12.85,1.2,4.5,.42)
  else for(const side of [-1,1])baton(holder,12.93,1.19,4.34,.42,0,side*.635)
 }
 // Date in a bevelled frame.
 const date=groupAt(d,10.28,0,.02)
 facets(date,[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y],i,all)=>{
  const [u,v]=all[(i+1)%4]
  return [[x*1.42,y*1.2,.06],[u*1.42,v*1.2,.06],[u*1.2,v*.98,.01],[x*1.2,y*.98,.01]] as Point[]
 }),MAT.steelHand)
 put(date,new T.PlaneGeometry(2.42,1.98),dateDisc,0,0,.008)

 hand(d,.62,55*pi/180,9.2,1.1)
 hand(d,1.04,-49*pi/180,13.85,1.02)
 const seconds=groupAt(d,0,0,1.46,2.45)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,MAT.steelHand,0,6.6,.05,.15,14.8,.09,.02)
 // The counterweight is an open loop.
 const loop=new T.Shape(),bore=new T.Path()
 loop.moveTo(-.26,-1.3); loop.lineTo(-.39,-1.75); loop.lineTo(-.39,-5.86); loop.absarc(0,-5.86,.39,pi,tau); loop.lineTo(.39,-1.75); loop.lineTo(.26,-1.3)
 bore.moveTo(-.19,-1.9); bore.lineTo(.19,-1.9); bore.lineTo(.19,-5.86); bore.absarc(0,-5.86,.19,0,pi,true); bore.lineTo(-.19,-1.9)
 loop.holes.push(bore)
 put(seconds,new T.ExtrudeGeometry(loop,{depth:.06,bevelThickness:.02,bevelSize:.02,bevelOffset:-.02,bevelSegments:1}),MAT.steelHand,0,0,.02)
 coin(seconds,MAT.steelHand,.72,0,.14)
 coin(seconds,MAT.steelSatin,.3,.14,.06)

 put(p,new T.CircleGeometry(rehaut,192),MAT.crystal,0,0,depth+.02).renderOrder=1

 fitBand(root,a,b,(band,a,b)=>royalOakLinks(band,a,b,{
  y:s.joint,z:s.seat-.15-.75-FALL,slope:FALL/(s.joint-s.crease),width:s.band,claspWidth:s.clasp,pitch:6.3
 }))
 return root
}

export const models:Models={
 'ap-royaloak-37':(a,b)=>royaloak(a,b,'37'),
 'ap-royaloak-41':(a,b)=>royaloak(a,b,'41')
}
