import * as T from 'three'
import {figures,windowTex} from '../../calendar.ts'
import {traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {spaced} from '../../dial-print.ts'
import {NAME,SHIELD,TACHYMETER} from '../../print/carrera-print.ts'
import {box,coin,facets,facing,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,abs,min,max,sqrt,PI:pi}=Math
const {lerp,clamp}=T.MathUtils

// TAG Heuer Carrera Chronograph "Glassbox" 39 mm, CBS2210.FC6534. The face was measured on TAG Heuer's front
// picture at 28.7 px/mm, the heights on its picture of the crown side, which looks down at 18 degrees.
const steel=MAT.steel,satin=MAT.steelSatin,frosted=metal('steel','frosted'),hand=MAT.steelHand
const bright=sharedStd({color:0xf6f7f7,roughness:.3,metalness:.2,envMapIntensity:.9})
const DIAL_Z=9.8,DIAL_R=12.4,RING_R=18.3,WALL=18.75,LUG_IN=10.25,BACK=.9,CROWN_Z=4.95
const BAR={y:19.6,z:3.3}

/* ---------- Dial ---------- */

type Stroke=[left:number,right:number]
/** Squarish numerals of the counters, drawn with one pen: a box of width 1 and height 1. */
const DIGITS:Record<string,string>={
 0:'M.2 0H.8Q1 0 1 .2V.8Q1 1 .8 1H.2Q0 1 0 .8V.2Q0 0 .2 0Z',
 1:'M0 .03H.55V1',
 2:'M0 .22V.18Q0 0 .22 0H.78Q1 0 1 .18V.3Q1 .42 .85 .5L.12 .86Q0 .92 0 1H1',
 3:'M0 .2V.18Q0 0 .22 0H.78Q1 0 1 .18V.32Q1 .47 .8 .47H.35M.8 .47Q1 .47 1 .64V.82Q1 1 .78 1H.22Q0 1 0 .82V.79',
 4:'M.45 0L0 .74H1M.8 .4V1',
 6:'M1 .2V.18Q1 0 .78 0H.22Q0 0 0 .2V.8Q0 1 .22 1H.78Q1 1 1 .8V.63Q1 .45 .78 .45H.05',
 8:'M.24 .46Q.06 .46 .06 .3V.18Q.06 0 .26 0H.74Q.94 0 .94 .18V.3Q.94 .46 .76 .46H.24Q0 .46 0 .66V.8Q0 1 .22 1H.78Q1 1 1 .8V.66Q1 .46 .76 .46'
}
const numeral=(c:CanvasRenderingContext2D,text:string,spans:Stroke[],y:number,height:number,pen:number)=>{
 c.lineWidth=pen;c.lineJoin='round';c.lineCap='butt'
 ;[...text].forEach((d,i)=>{
  const [l,r]=spans[i],line=new Path2D()
  line.addPath(new Path2D(DIGITS[d]),new DOMMatrix([r-l-pen,0,0,height-pen,l+pen/2,y-height/2+pen/2]))
  c.stroke(line)
 })
}
const INK='#dcdcda'
const FACE_R=RING_R
const face=once(()=>sharedStd({roughness:.42,metalness:.12,envMapIntensity:.5,map:dialCanvas(2560,FACE_R,c=>{
 c.fillStyle='#090a0b';c.fillRect(-19,-19,38,38)
 // The edge of the thick crystal shows as grey rings beyond the scale.
 for(const [r,w,color] of [[17.62,.07,'#85888b'],[17.8,.2,'#3a3c3e'],[18.02,.05,'#6c6f72'],[18.16,.14,'#2c2e30']] as const){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 // The middle is brushed in circles, the raised ring round it is smooth.
 const rand=seeded(2210)
 c.fillStyle='#0e0f10';c.beginPath();c.arc(0,0,DIAL_R,0,tau);c.fill()
 c.lineWidth=.03
 for(let i=0;i<1500;i++){
  const a=rand()*tau,r=DIAL_R*sqrt(rand())
  c.strokeStyle=rand()<.5?`rgba(255,255,255,${.015+rand()*.035})`:`rgba(0,0,0,${.1+rand()*.2})`
  c.beginPath();c.arc(0,0,r,a,a+.15+rand()*.7);c.stroke()
 }
 c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.04;c.beginPath();c.arc(0,0,DIAL_R,0,tau);c.stroke()
 // Four divisions to a second, as the movement beats twice between them. Lines beside the markers are short.
 c.fillStyle=INK
 for(let i=0;i<240;i++){
  const near=min(i%20,20-i%20)
  if(near){
   c.save();c.rotate(i*tau/240)
   const full=i%4===0,beside=i<5||i>235||near<3
   const end=beside?14.48:full?13.45:14.15,half=full?.05:.036
   c.beginPath();c.moveTo(-half,-14.95);c.lineTo(half,-14.95);c.lineTo(half*.8,-end);c.lineTo(-half*.8,-end);c.fill()
   c.restore()
  }
 }
 c.fill(new Path2D(TACHYMETER),'evenodd')
 c.fillStyle='#eceded'
 c.fill(new Path2D(NAME),'evenodd');c.fill(new Path2D(SHIELD),'evenodd')
})}))

const SUB=4.57,GROOVE=3.62
interface Counter {ticks:number;bold:number;labels:[string,Stroke[],number][];swiss?:boolean}
const COUNTERS:Record<'hours'|'minutes'|'seconds',Counter>={
 hours:{ticks:24,bold:2,labels:[['12',[[-.62,-.27],[-.12,.62]],-2.31],['4',[[1.8,2.64]],1.18],['8',[[-2.62,-1.86]],1.18]]},
 minutes:{ticks:30,bold:5,labels:[['30',[[-.84,-.09],[.08,.82]],-2.32],['10',[[1.44,1.76],[1.92,2.64]],1.18],['20',[[-2.76,-1.98],[-1.86,-1.09]],1.18]]},
 seconds:{ticks:12,bold:2,swiss:true,labels:[['60',[[-.82,-.09],[.08,.84]],-2.36],['20',[[1,1.77],[1.88,2.65]],1.05],['40',[[-2.7,-1.86],[-1.74,-.98]],1.05]]}
}
const counter=(spec:Counter)=>{
 const paint=(relief:boolean)=>dialCanvas(1024,SUB,c=>{
  c.fillStyle=relief?'#808080':'#d3d5d6';c.fillRect(-5,-5,10,10)
  for(let r=.5;r<GROOVE;r+=.0225){
   const v=.5+.5*cos(r/.155*tau),k=relief?60+v*130:138+v*78
   c.strokeStyle=`rgb(${k},${k},${k+(relief?0:2)})`;c.lineWidth=.03;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  if(relief)return
  c.strokeStyle='rgba(60,62,64,.55)';c.lineWidth=.05;c.beginPath();c.arc(0,0,GROOVE,0,tau);c.stroke()
  c.fillStyle='#101113'
  for(let i=0;i<spec.ticks;i++){
   c.save();c.rotate(i*tau/spec.ticks)
   const bold=i%spec.bold===0,w=bold?.1:.055
   c.fillRect(-w/2,-4.32,w,bold?.57:.54)
   c.restore()
  }
  for(let i=0;i<6;i++){const long=i%2?.68:i===0?.3:.36;c.save();c.rotate(i*pi/3);c.fillRect(-.06,-3.54,.12,long);c.restore()}
  c.strokeStyle='#0d0e10'
  for(const [text,spans,y] of spec.labels)numeral(c,text,spans,y,.86,.1)
  if(spec.swiss)spaced(c,[['S',-1.26,-.82],['W',-.76,-.05],['I',.07,.13],['S',.27,.7],['S',.83,1.27]],2.37,.5,.062)
 })
 const bump=paint(true);bump.colorSpace=T.NoColorSpace
 return sharedStd({map:paint(false),bumpMap:bump,bumpScale:.6,roughness:.4,metalness:.28,envMapIntensity:1.05})
}
const counters=once(()=>({hours:counter(COUNTERS.hours),minutes:counter(COUNTERS.minutes),seconds:counter(COUNTERS.seconds)}))
const wheel=once(()=>sharedStd({roughness:.7,envMapIntensity:.4,map:windowTex(1.9,2.4,{date:8},(c,roll)=>{
 c.fillStyle='#f1f1ef';c.fillRect(-1,-1.3,2,2.6)
 c.strokeStyle='#17181a'
 roll('date',[-.95,-1.2,1.9,2.4],value=>figures(c,value,{x:0,y:0,height:1.86,pen:.19,one:.94,two:1.62}))
})}))

/** A thing on the dial's own canvas. */
function printed(parent:T.Object3D,g:T.BufferGeometry,x=0,y=0){
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+(position.getX(i)+x)/(FACE_R*2),.5+(position.getY(i)+y)/(FACE_R*2))
 return put(parent,g,face(),x,y)
}
/** Height of the raised ring over the dial: it curves up to the lume, and the tachymeter falls outward from there. */
const ring=traced([[DIAL_R,0],[13.2,.26],[14,.66],[14.75,1.08],[15.05,1.18],[15.4,1.12],[16.25,.62],[17,.08],[17.6,-.4],[RING_R,-.95]])

/** Two polished bars with a groove between them and a block at each end, bent up with the raised ring. */
function marker(p:T.Object3D,from:number,to:number,width:number,x=0,blocks:'both'|'outer'='both'){
 const base=(y:number)=>.34+max(0,ring(max(DIAL_R,y))-.3)*.9
 const w=width/2,n=14
 const strip=(a:Pair,b:Pair,y0:number,y1:number,m:T.Material=steel)=>put(p,grid(1,n,(u,v)=>{
  const y=lerp(y0,y1,v)
  return [x+lerp(a[0],b[0],u),y,base(y)+lerp(a[1],b[1],u)]
 }),m)
 const y0=blocks==='both'?from+.4:from,y1=to-.38
 // Each bar falls from the groove to its outer edge, so one of them always catches the light.
 strip([-w,-.5],[-w,-.04],y0,y1);strip([-w,-.04],[-.05,.14],y0,y1);strip([-.05,-.02],[.05,-.02],y0,y1,MAT.pvd)
 strip([.05,.14],[w,-.04],y0,y1);strip([w,-.04],[w,-.5],y0,y1)
 const block=(a:number,b:number,tilt:number)=>{
  const c=w+.04,z=(y:number)=>base(y)+.15+tilt*(y-a),low=-.45
  const at=(sx:number,y:number,up:boolean):Point=>[x+sx*c,y,up?z(y):base(y)+low]
  const [A,B,C,D]=[at(-1,a,true),at(1,a,true),at(1,b,true),at(-1,b,true)]
  const [E,F,G,H]=[at(-1,a,false),at(1,a,false),at(1,b,false),at(-1,b,false)]
  facets(p,[[A,B,C,D],[E,F,B,A],[F,G,C,B],[G,H,D,C],[H,E,A,D]],steel)
 }
 block(to-.4,to,-.4)
 if(blocks==='both')block(from,from+.42,.45)
}

/** A bar with bevels falling to both sides of an open channel, which carries lume further out. */
function baton(g:T.Object3D,tip:number,half:number,tail:number,lume:Pair){
 const inner=.2,top=.2,edge=.05,low=-.06,point=.75
 for(const s of [-1,1]){
  const side=(pts:Point[])=>facets(g,[s>0?pts:[...pts].reverse()],hand)
  const a=-tail,b=tip-point
  side([[s*inner,a,top],[s*half,a,edge],[s*half,b,edge],[s*inner,b+.1,top]])
  side([[s*inner,b+.1,top],[s*half,b,edge],[0,tip,edge],[0,tip-.28,top-.03]])
  side([[s*half,a,edge],[s*half,a,low],[s*half,b,low],[s*half,b,edge]])
  side([[s*half,b,edge],[s*half,b,low],[0,tip,low],[0,tip,edge]])
  side([[0,a,edge],[0,a,low],[s*half,a,low],[s*half,a,edge]])
  side([[s*inner,a,top],[s*inner,a,edge],[s*inner,b,edge],[s*inner,b,top]].map(([x,y,z])=>[x,y,z] as Point).reverse())
  side([[0,a,low],[0,tip,low],[s*half,b,low],[s*half,a,low]])
 }
 put(g,grid(1,1,(u,v)=>[lerp(-inner,inner,u),lerp(-tail,tip-point+.1,v),edge+.02]),steel)
 facets(g,[[[-inner,tip-point+.1,top],[inner,tip-point+.1,top],[0,tip-.28,top-.03]]],hand)
 box(g,MAT.sandLume,0,(lume[0]+lume[1])/2,top-.05,inner*2-.02,lume[1]-lume[0],.13,.02)
}

const PLACES=[['hours',-8,0],['minutes',8,0],['seconds',0,-8.03]] as const
function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 const plate=new T.Shape().absarc(0,0,12.66,0,tau,false)
 for(const [,x,y] of PLACES)plate.holes.push(new T.Path().absarc(x,y,SUB,0,tau,true))
 plate.holes.push(new T.Path().moveTo(-1.02,10.05).lineTo(-1.02,12.35).lineTo(1.02,12.35).lineTo(1.02,10.05).closePath() as T.Path)
 printed(p,new T.ShapeGeometry(plate,128))
 printed(p,polar([12.62,12.8,13,13.2,13.6,14,14.4,14.75,14.9,15.05,15.2,15.4,15.8,16.25,16.7,17.1,17.6,17.95,RING_R].map((r):Pair=>[r,ring(r)])))
 for(const [name,x,y] of PLACES){
  const m=counters()[name],g=groupAt(p,x,y,0)
  const disc=(geometry:T.BufferGeometry,z=0)=>{
   const {position,uv}=geometry.attributes
   for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(SUB*2),.5+position.getY(i)/(SUB*2))
   put(g,geometry,m,0,0,z)
  }
  disc(new T.CircleGeometry(GROOVE,96),-.12)
  disc(polar([[GROOVE,-.12],[GROOVE+.02,.02],[SUB-.08,.02]],0,0,96))
  put(g,polar([[SUB-.08,.02],[SUB-.05,.05],[SUB,.03],[SUB,-.2]],0,0,96),steel)
  coin(g,MAT.darkVoid,.32,-.119,.01)
  const needle=name==='seconds'?handAt(p,'seconds',.42,0,x,y):groupAt(p,x,y,.42)
  const shape:Pair[]=[[.12,.5],[.075,3.75],[.04,3.92]]
  put(needle,shapeWithHoles(mirror(shape),[],.07,.012),bright)
  if(name==='seconds')put(needle,shapeWithHoles([[-.18,-.3],[-.18,-1.05],[-.1,-1.15],[.1,-1.15],[.18,-1.05],[.18,-.3]],[],.07,.012),bright)
  put(needle,polar([[0,.09],[.6,.09],[.68,.06],[.7,0],[.5,-.03],[0,-.03]],0,0,64),bright)
  coin(needle,steel,.2,-.55,.72);coin(needle,MAT.darkVoid,.1,.171,.01)
 }
 for(let i=0;i<12;i++){
  const h=groupAt(p,0,0,0,-i*pi/6)
  // The lume sits in the raised ring, a little wider than long.
  const dot=put(h,new T.SphereGeometry(1,24,12,0,tau,0,pi/2).rotateX(pi/2).scale(.25,.2,.1),MAT.sandLume,0,14.74,ring(14.74)-.01)
  dot.rotation.x=.45
  if(i===0){for(const s of [-1,1])marker(h,12.86,14.2,.99,s*.715,'outer')}
  else if(i%3===0)marker(h,12.95,14.28,i===6?1.12:.94,0,'outer')
  else marker(h,10.65,14.25,1)
 }
 // The date stands in a framed box that joins the marker at 12.
 const rect=(w:number,a:number,b:number):Pair[]=>[[-w,a],[w,a],[w,b],[-w,b]]
 const frame:Pair[][]=[rect(1.2,9.88,12.86),rect(1.17,9.91,12.83),rect(1.02,10.08,12.7),rect(.84,10.24,12.42)],level=[-.05,.5,.5,-.2]
 const rows=(from:number,to:number)=>frame.slice(from,to).flatMap((pts,j)=>pts.map((_,i)=>{
  const k=(i+1)%4,next=frame[from+j+1],z=level[from+j],y=level[from+j+1]
  return [[...pts[i],z],[...pts[k],z],[...next[k],y],[...next[i],y]] as Point[]
 }))
 facets(p,rows(0,3),steel)
 put(p,new T.PlaneGeometry(1.9,2.4),wheel(),.03,11.32,-.21)

 const hour=handAt(p,'hour',.98,53.6*pi/180);baton(hour,9.4,.65,3,[4,8.75])
 put(hour,polar([[0,.22],[1.25,.22],[1.32,.18],[1.32,-.06],[0,-.06]],0,0,96),hand)
 const minute=handAt(p,'minute',1.42,-60.2*pi/180);baton(minute,14.2,.54,3,[4.05,13.35])
 put(minute,polar([[0,.22],[1.15,.22],[1.22,.18],[1.22,-.06],[0,-.06]],0,0,96),hand)
 const chrono=groupAt(p,0,0,1.88,-221.4*pi/180)
 put(chrono,shapeWithHoles(mirror([[.24,-.9],[.21,1],[.05,14.3],[.03,14.5]]),[],.09,.015),bright)
 put(chrono,shapeWithHoles([[-.22,-.8],[-.48,-4.5],[.48,-4.5],[.22,-.8]],[],.09,.015),bright)
 put(chrono,polar([[0,.12],[.98,.12],[1.08,.08],[1.1,0],[1,-.04],[0,-.04]],0,0,96),bright)
 coin(p,steel,.75,-.1,1.9)
 coin(p,steel,.3,1.95,.13);coin(p,MAT.darkVoid,.13,2.08,.01)
}

/* ---------- Case ---------- */

// Edges of the case from above, and how its brushed flank falls and thins toward the lugs.
const edge=traced([[0,19.5],[2,19.47],[4,19.2],[6,18.64],[7.2,18.2],[10.3,16.95],[12.4,16.05],[14.5,15.15],[16.6,14.25],[18.7,13.38],[21.5,12.3],[22.75,11.8]])
const rim=traced([[0,8.8],[4,8.62],[7,8.15],[10.5,7.42],[16.8,6.2],[21.5,5.1],[22.75,4.8]])
const floor=traced([[0,3],[5,2.95],[9.5,2.6],[13,1.8],[16,1.05],[18.5,.62],[20.8,.5]])
const crease=(y:number)=>lerp(12.95,LUG_IN+.03,clamp((y-14.2)/7.3,0,1))

function buildCase(root:T.Object3D){
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const sheet=(nu:number,nv:number,m:T.Material,out:Point,f:(u:number,v:number)=>Point)=>{
   const g=grid(nu,nv,(u,v)=>{const [x,y,z]=f(u,v);return [sx*x,sy*y,z]})
   return put(root,facing(g,[sx*out[0],sy*out[1],out[2]]),m)
  }
  const start=(y:number)=>y<WALL?max(LUG_IN,sqrt(max(0,(WALL-.1)**2-y*y))):LUG_IN
  // The end of the lug is cut in two directions, so that rows run out along a slanted line.
  const END=21.5,slant=(x:number)=>.46*clamp((edge(END)-x)/(edge(END)-LUG_IN),0,1)
  const span=(v:number)=>END*(1-(1-v)**1.15)
  const over=(y:number,x:number)=>{
   // Top: from the crease one facet falls to the flank, the other to the strap.
   const o=edge(y),c=max(crease(y),start(y)),z=rim(y)
   const high=z+.24*(o-c)
   return x>=c?z+.24*(o-x):high-.42*(c-x)
  }
  const row=(v:number,x:(y:number)=>number):Point=>{
   const y=span(v),at=x(y),shift=slant(at)*max(0,(y-18)/(END-18))
   return [at,y+shift,over(y,at)]
  }
  // Flat polished tops mirror the dark behind the viewer, so their normals lean to the side like a facet of 30 degrees.
  const lean=(mesh:T.Mesh,x:number,y:number)=>{
   const n=mesh.geometry.attributes.normal,v=new T.Vector3()
   for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).add(new T.Vector3(sx*x,sy*y,0)).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  }
  const mid=(y:number)=>clamp(max(crease(y),start(y)),start(y),edge(y)-.16)
  lean(sheet(10,90,steel,[.2,0,1],(u,v)=>row(v,y=>lerp(mid(y),edge(y)-.12,u))),.32,.12)
  sheet(4,90,steel,[1,0,1],(u,v)=>{
   const [x,y,z]=row(v,y=>edge(y)-.12)
   return [x+.12*u,y,z-.1*u]
  })
  lean(sheet(6,60,steel,[-.3,0,1],(u,v)=>row(lerp(.42,1,v),y=>lerp(start(y),mid(y),u))),-.1,.06)
  const top=(v:number):Point=>{const [x,y,z]=row(v,y=>edge(y)-.12);return [x+.12,y,z-.1]}
  // Below the slanted end the lug runs on to its longest point, then is cut back under it.
  const reach=(y:number,h:number)=>y>19?(y-19)/(END-19)*(h<.62?h/.62:1-(h-.62)/.38*1.5)*.8:0
  const flank=(u:number,v:number):Point=>{
   const [x,y,z]=top(v),low=floor(min(y,20.8)),h=u,o=reach(y,h)
   return [x-(y>19?o*.75:0)+.1*sin(pi*h)*(y<19?1:0),y+o,lerp(z,low,h)]
  }
  // Separate sheets keep the edges of the cut sharp.
  const END_AT=1-(1-19/END)**(1/1.15)
  sheet(16,80,satin,[1,0,0],(u,v)=>flank(u,v*END_AT))
  sheet(8,16,satin,[1,.4,0],(u,v)=>flank(u*.62,lerp(END_AT,1,v)))
  sheet(6,16,steel,[1,.4,-.4],(u,v)=>flank(lerp(.62,1,u),lerp(END_AT,1,v)))
  sheet(5,90,steel,[.4,0,-1],(u,v)=>{
   const [x,y,z]=flank(1,v)
   return [lerp(x,max(start(min(y,END)),x-.45),u),y,z-.12*u]
  })
  sheet(6,90,satin,[0,0,-1],(u,v)=>{
   const [x,y,z]=flank(1,v),s=start(min(y,END)),e=max(s,x-.45)
   return [lerp(e,s,u),y,z-.12]
  })
  // Inner side of the lug.
  sheet(8,40,satin,[-1,0,0],(u,v)=>{
   const t=lerp(.38,1,v),[x,y,z]=row(t,start),low=floor(min(y,20.8))-.12,o=reach(min(y,END),u)
   return [x,y+o,lerp(z,low,u)]
  })
  // Polished end.
  sheet(6,16,steel,[0,1,0],(u,v)=>{
   const a=flank(v,1),b=row(1,start),low=floor(20.8)-.12,o=reach(END,v)
   return [lerp(a[0],b[0],u),lerp(a[1],b[1]+o,u),lerp(a[2],lerp(b[2],low,v),u)]
  })
 }
 // Round body, seen between the lugs, with the polished ring that holds the crystal.
 put(root,polar([[16.2,1.35],[17.3,1.45],[17.7,2],[17.8,4.9],[18.5,5.1],[WALL,5.3],[WALL,8.7],[WALL-.08,8.95],[18.5,9.02],[RING_R+.02,8.98],[RING_R,8.6]]),steel)
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.75,.75,LUG_IN*2+.4,24).rotateZ(pi/2),steel,0,s*BAR.y,BAR.z)

 // Crown with sixteen wide flutes.
 const crown=groupAt(root,19.3,0,CROWN_Z);crown.rotation.y=pi/2
 put(crown,polar([[.01,-.6],[2.1,-.6],[2.1,.3]],0,0,64),steel)
 // The flutes are wide hollows with narrow ridges between them.
 put(crown,polar([[2.62,3.15],[2.78,3.02],[2.92,2.8],[2.92,.55],[2.78,.35],[2.5,.25]],16,.34,384,.9),steel)
 put(crown,polar([[2.3,3.12],[2.28,3.25],[2.24,3.32],[2.2,3.5],[1.9,3.62],[0,3.66]],0,0,96),steel)
 put(crown,new T.PlaneGeometry(3.4,3.4),crownMark(),0,0,3.68).castShadow=false

 for(const s of [1,-1]){
  // Pump pushers point straight out from the middle.
  const g=groupAt(root,18.05*cos(pi/6),s*18.05*sin(pi/6)+s*.25,CROWN_Z)
  g.rotation.order='ZYX';g.rotation.z=s*pi/6;g.rotation.y=pi/2
  for(const part of [
   [[2.4,-1.5],[2.4,2.1]],[[2.4,2.1],[2.28,2.24],[2.15,2.28]],[[2.15,2.28],[1.85,2.28]],[[1.85,2.2],[1.85,4.2]],
   [[1.85,4.18],[2.3,4.18]],[[2.3,4.18],[2.42,4.3]],[[2.42,4.3],[2.42,4.88]],[[2.42,4.88],[2.34,5.04],[2.1,5.14]]
  ] as Pair[][])put(g,polar(part,0,0,96),steel)
  put(g,polar([[2.1,5.14],[0,5.16]],0,0,96),metal('steel','turned'))
 }
}

/** The shield with a bar, as TAG Heuer cuts it into crowns and clasps. */
const shield=(c:CanvasRenderingContext2D,w:number,h:number,line:number)=>{
 const x=w/2,y=h/2,at=y-h*.36
 c.lineWidth=line;c.lineJoin='miter'
 c.beginPath();c.moveTo(-x,-y);c.lineTo(x,-y);c.lineTo(x,at);c.lineTo(0,y);c.lineTo(-x,at);c.closePath()
 c.moveTo(-x,-y+h*.38);c.lineTo(x,-y+h*.38);c.stroke()
}
const crownMark=once(()=>engraving(3.4,3.4,c=>{c.rotate(pi/2);c.strokeStyle='#5b5e62';shield(c,2.5,2.35,.13)}))
const claspMark=once(()=>engraving(9,9,c=>{c.strokeStyle='#8b8e92';shield(c,5.3,5,.46);c.strokeStyle='#a9acaf';shield(c,5.3,5,.3)}))

/** The crystal rises steeply from the edge of the case and turns into a low dome over the whole face. */
function buildCrystal(root:T.Object3D){
 const outline:Pair[]=[[RING_R,8.9],[18.3,9.55],[18.14,10.2],[17.82,10.8],[17.3,11.36],[16.6,11.86],[15.6,12.3],[14.2,12.72],[12.2,13.12],[9.5,13.48],[6.5,13.72],[3.2,13.86],[0,13.9]]
 const path=new T.CatmullRomCurve3(outline.map(([r,z])=>new T.Vector3(r,z,0)),false,'centripetal')
 put(root,polar(path.getPoints(56).map(({x,y}):Pair=>[max(0,x),y]).reverse(),0,0,256),MAT.crystal).renderOrder=1
}

/* ---------- Back ---------- */

const GLASS=12.3
const backText=once(()=>engraving(32,32,c=>{
 c.fillStyle='#4d5054';c.font='700 1.35px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 const line=(text:string,middle:number,step:number,inward=false)=>[...text].forEach((l,i)=>{
  const a=middle+(inward?-1:1)*(i-(text.length-1)/2)*step
  c.save();c.rotate(a*pi/180);c.translate(0,-13.75);if(inward)c.rotate(pi);c.fillText(l,0,0);c.restore()
 })
 line('CARRERA',-15,5);line('SWISS MADE SINCE 1860',68,4.7,true);line('100 METERS',172,5);line('TAG HEUER',265,5)
}))
const plate=once(()=>sharedStd({roughness:.36,metalness:.7,envMapIntensity:.9,map:dialCanvas(1024,GLASS,c=>{
 c.fillStyle='#8f9295';c.fillRect(-13,-13,26,26)
 // Striped bridge over a turned plate.
 c.save();c.beginPath();c.arc(0,0,10.6,0,tau);c.clip()
 for(let x=-11;x<11;x+=1.5){
  const g=c.createLinearGradient(x,0,x+1.5,0);g.addColorStop(0,'#a4a7aa');g.addColorStop(.9,'#d6d8da');g.addColorStop(1,'#8b8e91')
  c.fillStyle=g;c.fillRect(x,-11,1.5,22)
 }
 c.restore()
 const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 // Balance in its cut-out, with the escape wheel beside it.
 disc(-6.6,-5.2,3.35,'#24272a')
 c.strokeStyle='#c9a045';c.lineWidth=.42;c.beginPath();c.arc(-6.6,-5.2,2.55,0,tau);c.stroke()
 c.lineWidth=.22;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-6.6,-5.2);c.lineTo(-6.6+2.5*sin(i*tau/3),-5.2+2.5*cos(i*tau/3));c.stroke()}
 c.strokeStyle='#d8dadc';c.lineWidth=1.1;c.beginPath();c.moveTo(-6.6,-5.2);c.lineTo(-4,-8.8);c.stroke()
 disc(-6.6,-5.2,.42,'#8e1f45')
 disc(8.6,-4.4,1.6,'#3a3d40');disc(8.6,-4.4,1.1,'#b9bcbe')
 for(const [x,y] of [[1.2,-8.6],[6.4,-7],[.6,-5]]){disc(x,y,.62,'#e6e8ea');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#3a3c3f';c.fillRect(-.6,-.07,1.2,.14);c.restore()}
 for(const [x,y] of [[-1.6,-7],[5.8,-7],[-3.6,6],[3.8,4.6]]){disc(x,y,.42,'#c9ccce');disc(x,y,.27,'#a3214d')}
 // The logo stands on the bridge.
 c.save();c.translate(4.6,-3.4);c.scale(.8,.8);c.translate(0,5.4);c.fillStyle='#4c4f52';c.fill(new Path2D(SHIELD),'evenodd');c.restore()
})}))
const rotorText=once(()=>engraving(26,26,c=>{
 c.fillStyle='#17181a';c.font='700 1.02px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 const text='TAG HEUER  TH 20-00  THIRTY-THREE (33)  JEWELS  SWISS'
 ;[...text].forEach((l,i)=>{c.save();c.rotate((180-(i-(text.length-1)/2)*3.12)*pi/180);c.translate(0,-11.1);c.rotate(pi);c.fillText(l,0,0);c.restore()})
}))
function buildBack(root:T.Object3D){
 // Everything here is seen from behind, so Z grows toward the wrist.
 const back=groupAt(root,0,0,BACK);back.rotation.y=pi
 const cover=(from:number,to:number,z0:number,z1:number,m:T.Material)=>{
  const g=polar([[from,z0],[to,z1]]);put(back,facing(g,[0,0,1]),m)
 }
 cover(GLASS,GLASS+.2,.62,.9,steel);cover(12.5,15.3,.9,.9,metal('steel','turned'))
 cover(15.3,16.7,.9,-.15,steel);cover(16.7,17.2,-.15,-.5,steel)
 put(back,new T.PlaneGeometry(32,32),backText(),0,0,.905).castShadow=false
 // Six notches for the wrench.
 for(let i=0;i<6;i++){
  const g=groupAt(back,0,0,0,i*pi/3+.42)
  facets(g,[[[-.95,15.35,.88],[.95,15.35,.88],[.95,16.75,.0],[-.95,16.75,.0]].map(([x,y,z])=>[x,y,z+.03] as Point)],frosted)
 }
 put(back,new T.CircleGeometry(GLASS,96),plate(),0,0,-.55)
 put(back,facing(polar([[GLASS,-.55],[GLASS,.62]]),[0,0,1]),steel)
 // The weight has the outline of the shield, inside a rim with the movement's name.
 const arc=(r:number,a:number,b:number,n=40):Pair[]=>Array.from({length:n+1},(_,i)=>{const t=lerp(a,b,i/n);return [r*cos(t),r*sin(t)]})
 const outer:Pair[]=[...arc(11.95,pi+.02,tau-.02,64),[4.2,.35],...arc(3.5,.35,pi-.35,24),[-4.2,.35]]
 const inside=[[-6.2,-2.6],[-2.9,-2.6],...arc(3.6,pi+.88,tau-.88,16),[2.9,-2.6],[6.2,-2.6],[6.2,-4.9],[0,-8.6],[-6.2,-4.9]] as Pair[]
 const window=(s:number):Pair[]=>[[s*8.1,-2.6],...arc(10.2,.26,1.42,20).map(([x,y]):Pair=>[s*x,-y]),[s*1.3,-10.6],[s*8.1,-6.4]]
 put(back,shapeWithHoles(outer,[inside,window(1),window(-1)],.16,.03),satin,0,0,.05)
 coin(back,satin,3.35,.0,.3);coin(back,frosted,2.35,.3,.02);coin(back,satin,2.1,.3,.06);coin(back,steel,1,.36,.05)
 box(back,MAT.darkVoid,0,0,.41,1.7,.2,.02,.005)
 put(back,new T.PlaneGeometry(26,26),rotorText(),0,0,.25).castShadow=false
 const glass=put(back,new T.CircleGeometry(GLASS,96),MAT.crystal,0,0,.66);glass.renderOrder=1
}

/* ---------- Strap ---------- */

const leather=once(()=>{
 const W=512,H=2048,REPEAT=.62,MM=75
 const skin=(bump:boolean,lining:boolean)=>canvasTex(W,H,c=>{
  const rand=seeded(6534)
  c.fillStyle=bump?'#b4b4b4':lining?'#1f1f20':'#29292a';c.fillRect(0,0,W,H)
  // Fine pores of smooth calfskin.
  for(let i=0;i<42000;i++){
   const x=rand()*W,y=rand()*H,k=rand()
   c.fillStyle=bump?`rgba(70,70,70,${.12+k*.3})`:`rgba(4,4,5,${.06+k*.16})`
   c.beginPath();c.ellipse(x,y,1+k*1.6,.6+k*.8,rand()*pi,0,tau);c.fill()
  }
  if(lining)return
  const mm=H*REPEAT/MM,across=W/20.3
  // Black stitches near both edges, in a sunken line.
  for(const x of [1.75*across,W-1.75*across]){
   c.fillStyle=bump?'rgba(60,60,60,.6)':'rgba(6,6,7,.8)';c.fillRect(x-7,0,14,H)
   for(let y=8;y<H;y+=2.9*mm){c.fillStyle=bump?'#e0e0e0':'#262627';c.beginPath();c.roundRect(x-4.5,y,9,2.1*mm,4);c.fill()}
  }
  // Holes in a five on a die, from the case to a third of the strap.
  const hole=(x:number,s:number)=>{
   const y=H-s*mm
   c.save();c.translate(W/2+x*across,y);c.scale(across,mm)
   if(bump){const g=c.createRadialGradient(0,0,.45,0,0,1);g.addColorStop(0,'#000');g.addColorStop(.25,'#222');g.addColorStop(1,'rgba(180,180,180,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,tau);c.fill()}
   c.fillStyle=bump?'#000':'#020203';c.beginPath();c.arc(0,0,.74,0,tau);c.fill();c.restore()
  }
  for(let i=0;i<4;i++){hole(0,6.2+i*6.5);for(const s of [-1,1])hole(s*4.45,9.4+i*6.5)}
 })
 const make=(lining:boolean)=>{
  const map=skin(false,lining),bumpMap=skin(true,lining);bumpMap.colorSpace=T.NoColorSpace
  for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,REPEAT)}
  return sharedStd({map,bumpMap,bumpScale:lining?.4:.6,roughness:lining?.66:.46,metalness:0,envMapIntensity:lining?.4:.6,side:lining?T.DoubleSide:T.FrontSide})
 }
 return {outer:make(false),lining:make(true)}
})

const PEG=4
/** Polished cover in the shape of the shield, with brushed flanks that hold a square button each. */
function cover(piece:Piece,inner:number,base:number){
 const out=inner+1.2,tip=(x:number)=>lerp(-3.6,.2,clamp(abs(x)/out,0,1)),climb=(s:number)=>1.35*(11.6-s)/15
 for(const side of [-1,1]){
  const x:Pair=side<0?[-out,-inner+.1]:[inner-.1,out]
  piece.tile({x,s:[.4,12.2],top:base+1.5,low:base-1.95,face:satin,edge:satin,bevel:.2,rise:climb})
  piece.tile({x,s:[-5.8,.6],top:base+.25,low:base-2.05,face:satin,edge:satin,bevel:.2})
 }
 piece.tile({x:[-out,out],s:[tip,10.6],top:base+1.65,low:base+.18,face:steel,edge:satin,bevel:.3,rise:climb})
 piece.pushers(6.6,base-.1,out+.3,[1.5,4.2,1.7],steel)
 const mark=new T.Mesh(new T.PlaneGeometry(9,9),claspMark());mark.receiveShadow=true;mark.rotation.x=-Math.atan(1.35/15)
 piece.mount(4.1,base+1.7+climb(4.1)).add(mark)
}

export function carrera(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildBack(root);buildDial(root);buildCrystal(root)
 fitBand(root,a,b,(band,a,b)=>{
  const {outer,lining}=leather()
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.5)),
   width:20.3,buckleWidth:18,thick:3.2,padding:.5,round:.36,rolled:true,taper:46,material:outer,lining,loops:[],
   holes:{pitch:6.5,from:-PEG,before:0,after:0,shape:()=>new T.CircleGeometry(.8,24)},
   buckle:{metal:steel,bow:()=>0,bar:4.2,depth:1.6,bent:{at:PEG,build:cover}},
   deployant:{metal:steel,matt:frosted,folds:1,length:35,buttons:false}
  })
 })
 return root
}

export const models:Models={
 'tag-heuer-carrera-glassbox-39':carrera
}
