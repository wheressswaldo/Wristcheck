import * as T from 'three'
import {buildPlates} from '../bracelet.ts'
import {seat} from '../brands/cartier.ts'
import {engraving,foldTwice} from '../clasp.ts'
import {inscription,signature} from '../dial-print.ts'
import {box,facets,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath,linkProfile} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,sin,cos,abs}=Math
const satin=metal('steel','satin'),polish=metal('steel','polish')
const DIAL=5.32

// The broad sides turn down at the ends, with the long point next to the first link.
function rails(root:T.Group){
 const shape=new T.Shape()
 shape.moveTo(-.48,-9.15)
 shape.bezierCurveTo(-.44,-11.3,-1.62,-12.74,-3.18,-12.74)
 shape.quadraticCurveTo(-5.18,-12.74,-5.61,-10.1)
 shape.quadraticCurveTo(-7.77,0,-5.61,10.1)
 shape.quadraticCurveTo(-5.18,12.74,-3.18,12.74)
 shape.bezierCurveTo(-1.62,12.74,-.44,11.3,-.48,9.15)
 shape.quadraticCurveTo(-.28,0,-.48,-9.15)
 for(const side of [-1,1]){
  const g=new T.ExtrudeGeometry(shape,{depth:2.92,steps:10,bevelSize:.11,bevelThickness:.105,bevelSegments:5,curveSegments:28}).rotateY(pi/2)
  const {position:p,normal}=g.attributes,n=new T.Vector3()
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=(x+.105)/3.13
   p.setY(i,y*(1-.06*u));p.setZ(i,z*(1-.065*u*u))
   n.fromBufferAttribute(normal,i)
   n.x+=(.06*y*n.y+.13*u*z*n.z)/3.13;n.normalize()
   normal.setXYZ(i,n.x,n.y,n.z)
  }
  put(root,g,satin,side*7.575).rotation.z=side<0?pi:0
 }
}

const backPrint=once(()=>engraving(15,16,c=>{
 c.font='italic bold 2.4px Georgia,serif'
 c.textBaseline='middle';c.textAlign='center';c.fillText('Cartier',0,-3.95)
 for(const [text,y,w] of [['WATER RESISTANT',1.05,10.5],['SWISS MADE',2.45,7.8],['STAINLESS STEEL',3.85,10.2]] as const)
  inscription(c,text,y,w,.78,14)
 inscription(c,'4472',5.25,2.8,.76,14,3.6)
}))
function housing(root:T.Group){
 rails(root)
 box(root,satin,0,0,2.79,15.18,18.94,4.44,.19)
 const back=groupAt(root);back.rotation.y=pi
 box(back,satin,0,0,-.39,18.55,17.95,.78,.26)
 put(back,new T.PlaneGeometry(15,16),backPrint(),0,0,.013)
 for(const x of [-8.04,8.04])for(const y of [-7.64,7.64]){
  put(back,new T.RingGeometry(.57,.68,48),MAT.darkVoid,x,y,.014)
  put(back,polar([[0,.05],[.49,.05],[.58,.025],[.6,-.05]],0,0,48),polish,x,y)
  box(back,MAT.darkVoid,x,y,.052,1.03,.11,.018,.008).rotation.z=x*y>0?.3:-.33
 }
 // The two transverse lips continue the slope of the sapphire into the bracelet.
 for(const sign of [-1,1]){
  const lip=box(root,polish,0,sign*8.48,5.24,15.13,2.02,1.58,.12)
  lip.rotation.x=-sign*.14
 }
 const rim=new T.Shape()
 rim.moveTo(-7.63,-7.69);rim.lineTo(7.63,-7.69);rim.lineTo(7.63,7.69);rim.lineTo(-7.63,7.69);rim.closePath()
 const hole=new T.Path()
 hole.moveTo(-7.21,-7.24);hole.lineTo(-7.21,7.24);hole.lineTo(7.21,7.24);hole.lineTo(7.21,-7.24);hole.closePath()
 rim.holes.push(hole)
 put(root,new T.ExtrudeGeometry(rim,{depth:.99,bevelSize:.05,bevelThickness:.045,bevelSegments:3}),seat,0,0,5)
 box(root,seat,0,0,5.09,14.55,14.67,.44,.05)
 put(root,grid(40,40,(u,v)=>[(u-.5)*14.72,(v-.5)*14.85,6.64-.39*(2*v-1)**2]),MAT.crystal).renderOrder=1

 // The octagonal crown sits partway inside the right rail.
 const key=groupAt(root,10.26,0,3.53)
 key.rotation.y=pi/2
 put(key,polar([[2.39,.12],[2.39,.72],[2.3,.91],[2.08,1.07],[1.47,1.14]],0,0,8).toNonIndexed(),polish).rotation.z=pi/8
 put(key,polar([[1.52,1.06],[1.38,1.22],[1.17,1.23]],0,0,64),satin)
 put(key,polar([[0,1.98],[.32,1.93],[.66,1.78],[.95,1.54],[1.18,1.22],[1.18,1.1]],0,0,80),MAT.blueCabochon)
}

// Traced on the 2985 px WSTA0065 front. The hour hand covers the C of the main signature.
const SWISS='M-1.303 7.066L-1.450 7.066L-1.468 7.053L-1.472 7.046L-1.450 7.034L-1.376 7.032L-1.321 7.021L-1.304 6.991L-1.321 6.961L-1.413 6.959L-1.468 6.943L-1.486 6.924L-1.493 6.899L-1.470 6.862L-1.413 6.845L-1.358 6.851L-1.319 6.844L-1.307 6.862L-1.394 6.867L-1.413 6.873L-1.439 6.899L-1.431 6.926L-1.413 6.934L-1.284 6.948L-1.253 6.972L-1.246 6.991L-1.257 7.028ZM-0.495 7.066L-0.624 7.066L-0.652 7.046L-0.624 7.026L-0.495 7.022L-0.479 7.009L-0.477 6.991L-0.497 6.972L-0.600 6.954L-0.642 6.936L-0.664 6.899L-0.662 6.881L-0.642 6.856L-0.606 6.838L-0.550 6.832L-0.469 6.844L-0.461 6.862L-0.477 6.872L-0.569 6.876L-0.601 6.899L-0.602 6.917L-0.587 6.930L-0.495 6.931L-0.440 6.944L-0.422 6.959L-0.409 6.991L-0.415 7.028L-0.440 7.050ZM-0.183 7.066L-0.294 7.070L-0.330 7.059L-0.337 7.046L-0.312 7.029L-0.183 7.022L-0.165 6.991L-0.183 6.967L-0.294 6.955L-0.330 6.941L-0.351 6.899L-0.330 6.858L-0.275 6.835L-0.183 6.834L-0.160 6.844L-0.155 6.862L-0.165 6.872L-0.239 6.872L-0.257 6.877L-0.281 6.899L-0.276 6.917L-0.257 6.928L-0.147 6.936L-0.113 6.954L-0.100 6.972L-0.096 7.009L-0.110 7.035L-0.147 7.059ZM0.569 7.054L0.550 7.052L0.535 7.028L0.535 6.954L0.514 6.933L0.440 6.986L0.422 6.989L0.404 6.984L0.367 6.946L0.349 6.941L0.329 6.954L0.328 7.028L0.312 7.053L0.294 7.056L0.275 7.040L0.269 7.009L0.276 6.862L0.294 6.846L0.330 6.846L0.388 6.899L0.422 6.913L0.459 6.901L0.532 6.843L0.572 6.844L0.590 6.881L0.583 7.028ZM0.917 7.053L0.899 7.054L0.861 7.028L0.826 7.016L0.752 7.015L0.679 7.052L0.655 7.046L0.651 7.028L0.735 6.862L0.771 6.841L0.807 6.839L0.841 6.862L0.923 7.009L0.927 7.028ZM0.816 6.954L0.821 6.936L0.807 6.908L0.771 6.902L0.754 6.917L0.751 6.936L0.771 6.966L0.789 6.971ZM1.174 7.067L1.046 7.068L1.028 7.064L1.011 7.046L1.000 6.954L1.004 6.881L1.025 6.844L1.083 6.831L1.138 6.835L1.211 6.853L1.242 6.881L1.259 6.936L1.255 6.991L1.229 7.034ZM1.160 7.009L1.201 6.972L1.192 6.917L1.174 6.897L1.138 6.881L1.083 6.893L1.062 6.936L1.064 6.991L1.074 7.009L1.101 7.021ZM1.523 7.070L1.394 7.075L1.362 7.064L1.344 7.046L1.337 7.028L1.335 6.862L1.348 6.844L1.431 6.832L1.505 6.834L1.540 6.844L1.547 6.862L1.523 6.880L1.450 6.881L1.407 6.899L1.413 6.922L1.468 6.932L1.485 6.954L1.413 6.976L1.393 6.991L1.395 7.009L1.413 7.021L1.541 7.017L1.554 7.028L1.556 7.046ZM-0.936 7.051L-0.954 7.049L-0.972 7.032L-0.994 6.972L-1.028 6.953L-1.058 6.972L-1.101 7.051L-1.119 7.057L-1.138 7.051L-1.177 6.954L-1.193 6.874L-1.172 6.862L-1.156 6.882L-1.139 6.936L-1.119 6.954L-1.082 6.936L-1.035 6.862L-1.009 6.855L-0.991 6.878L-0.973 6.936L-0.954 6.950L-0.936 6.948L-0.917 6.934L-0.884 6.862L-0.862 6.853L-0.850 6.881L-0.862 6.926L-0.908 7.028ZM-0.752 7.047L-0.774 7.046L-0.786 7.009L-0.782 6.881L-0.771 6.855L-0.752 6.851L-0.742 6.862L-0.731 6.991Z'
const face=once(()=>sharedStd({roughness:.48,metalness:.15,envMapIntensity:.42,map:canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(106,106)
 const sun=c.createConicGradient(0,0,0)
 for(let i=0;i<=16;i++)sun.addColorStop(i/16,['#d8d7d4','#d3d2cf','#c6c4c1','#c4c3c0','#cbcac8','#deddda','#f6f5f2','#e5e4e1'][i%8])
 c.fillStyle=sun;c.fillRect(-8,-8,16,16)
 // Two engraved squares border a separate track of slanted minute divisions.
 for(const r of [3.39,4.36]){
  c.lineWidth=.068
  c.strokeStyle='#a09e9a';c.strokeRect(-r,-r,2*r,2*r)
  c.strokeStyle='#faf9f6';c.strokeRect(-r+.052,-r+.052,2*r,2*r)
 }
 c.fillStyle='#232328'
 for(let i=0;i<60;i++){
  const t=i*tau/60,x=sin(t),y=cos(t),wide=i%5?.018:.18
  const r=Math.max(abs(x),abs(y)),dx=abs(x)>abs(y)?0:wide,dy=dx?0:wide
  c.beginPath()
  for(const [k,s] of [[3.66,-1],[4.02,-1],[4.02,1],[3.66,1]])c.lineTo(x*k/r+s*dx,y*k/r+s*dy)
  c.fill()
 }
 signature(c,'CARTIER',0,-2.22,5.19,.57,8)
 c.fill(new Path2D(SWISS),'evenodd')
 c.save();c.translate(-5.59,-3.32);c.rotate(1.01)
 inscription(c,'CAR',0,.65,.16,18,-.83)
 inscription(c,'TIER',0,.72,.16,18,.81)
 c.restore()
})}))

// Endpoints measured on a 790 px wide crop. The tall Roman strokes are applied silver.
function romans(p:T.Group){
 const xy=(x:number,y:number):Pair=>[(x-399)/50.97,(403-y)/50.97]
 // Each cut has its own normal, so the polished edges reflect different parts of the room.
 const cuts:Point[][]=[]
 const applied=(outline:Pair[],top:Pair[],drop:number)=>{
  const ring=(points:Pair[],z:number):Point[]=>points.map(([x,y])=>[x,y,z])
  const foot=ring(outline,0),rim=ring(outline,.195-drop),face=ring(top,.195)
  cuts.push(face)
  for(let i=0;i<outline.length;i++){
   const j=(i+1)%outline.length
   cuts.push([foot[i],foot[j],rim[j],rim[i]],[rim[i],rim[j],face[j],face[i]])
  }
 }
 const stroke=(x:number,y:number,u:number,v:number,width=21)=>{
  const a=xy(x,y),b=xy(u,v),d=Math.hypot(u-x,v-y),h=width/2
  const dx=h*(v-y)/d,dy=h*(u-x)/d
  // A narrower return on one side keeps the two bevels from flashing together.
  const edge=(r:number,l:number)=>[xy(x+r*dx,y-r*dy),xy(x-l*dx,y+l*dy),xy(u-l*dx,v+l*dy),xy(u+r*dx,v-r*dy)]
  applied(edge(1,1),edge(.8,.68),.195*h/50.97)
  for(const [i,j] of [a,b])box(p,polish,i,j,.1,abs(v-y)>abs(u-x)?width/51+.14:.046,abs(v-y)>abs(u-x)?.046:width/51+.14,.2,.015)
 }
 for(const [a,b] of [[133,237],[227,278],[334,387],[421,421],[459,459],[591,541]])stroke(a,71,b,161)
 stroke(205,71,170,161,3);stroke(401,71,326,161,3)
 for(const [a,b] of [[189,245],[232,290],[364,364],[439,439],[401,401],[552,499],[595,542],[638,585],[681,628]])stroke(728,a,640,b)
 for(const [a,b] of [[154,207],[199,250],[366,366]])stroke(a,733,b,645)
 // The broad strokes of V through VIII taper down to a point.
 for(const [x,y,u,v,m,n] of [[573,733,616,733,525,645],[431,733,455,733,418,645],[269,733,293,733,300,645],[69,698,69,730,159,645]])
  applied([xy(x,y),xy(u,v),xy(m,n)],[
   xy(x+.16*(u-x),y+.16*(v-y)),xy(u-.1*(u-x),v-.1*(v-y)),xy(m,n)
  ],.04)
 stroke(224,733,300,645,3);stroke(389,733,418,645,3);stroke(539,733,525,645,3)
 for(const [x,u,y] of [[68,144,208],[159,210,256],[640,217,311],[728,165,258],[640,340,465],[728,340,465],[640,482,659],[728,534,712],[68,338,467],[159,338,467],[68,535,662],[159,480,613]])stroke(x,u,x,y,2.5)
 for(const [y,x,u] of [[70,115,172],[70,192,257],[70,321,483],[161,198,304],[161,322,484],[734,132,234],[645,177,274],[734,345,386],[734,410,462],[734,521,559],[734,586,635]])stroke(x,y,u,y,2.4)
 for(const [a,b] of [[645,596],[602,553],[559,510],[445,445],[414,370],[241,233]])stroke(69,a,159,b)
 stroke(69,351,159,429,3)
 stroke(69,670,159,645,3)
 facets(p,cuts,polish)
}
function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 put(p,new T.PlaneGeometry(14.49,14.49),face()).receiveShadow=true
 romans(p)
 for(const [name,z,angle,reach,wide,half] of [['hour',.34,55.4,3.9,3.28,.21],['minute',.61,-65.5,5.91,5.36,.19]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,[[-.114,0],[-half,wide],[0,reach],[half,wide],[.114,0]],MAT.bluedHand,0,.085,.016)
  const r=name==='hour'?.89:.72
  put(hand,polar([[0,.13],[r-.05,.13],[r,.09],[r,0]],0,0,64),MAT.bluedHand)
 }
 put(p,polar([[0,.91],[.21,.89],[.24,.83],[.24,.72]],0,0,48),polish)
}

function band(root:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,9.56,5.87,3.1)),thick=2.42
 // The side links straddle the polished bars. The first pair starts in
 // the notches of the T, with its screw through the narrow tongue.
 const offset=3.46
 let station=0
 buildPlates(root,{
  path,thick,width:15.02,claspWidth:14.7,first:5.94,pitch:6.45,
  plate(links,frame,{index,length,start,end,last}){
   const bar=(left:number,right:number,from:number,to:number,face:T.Material,arch:number,roll:number,lift=0)=>{
    const section=linkProfile(to-from,{thick,arch,roll})
    for(const v of section){v.y+=(from+to)/2;v.z+=lift}
    links.bar(frame,section,{left:[left,left],right:[right,right],face,edge:polish,side:polish,bevel:.065})
   }
   const half=(start+end)/4,l=length/2-.035
   // The hinge below each seam closes the opening as the bracelet curves.
   if(index)bar(-5.14,5.14,-l-.64,-l+2.2,polish,.02,.1,-.4)
   if(!index){
    // Cut both shoulders from the same arched section to keep the grain
    // and the highlight continuous across the width of the end link.
    const section=linkProfile(2*l,{thick,arch:.42,roll:.34})
    for(const v of section)v.z+=.23
    const shoulder=offset-l-.12
    // Keep the flat underside up to the shoulder even though its only
    // original vertices are at the two ends of the link.
    const wing=section.filter(v=>v.y<=shoulder)
    const underside=wing.findIndex(v=>v.z<0)
    wing.splice(underside,0,{y:shoulder,z:-thick/2+.23,occlusion:.74})
    for(const [left,right,profile] of [[-5.19,5.19,section],[-7.39,-5.19,wing],[5.19,7.39,wing]] as const)
     links.bar(frame,profile,{left:[left,left],right:[right,right],face:satin,side:polish,bevel:0})
    links.part(frame,new T.CylinderGeometry(.54,.54,15.36,32).rotateZ(pi/2).translate(0,-1.48,0),polish)
   }else{
    bar(-5.22,5.22,-l+.06,-l+1.64,polish,.02,.14,-.35)
    bar(-5.22,5.22,-l+1.78,l-.045,satin,.34,.4)
   }
   const from=station+offset
   station=2*frame.station!-station
   const to=station+(last?0:offset),outer=path.frame(from,to)
   outer.origin.addScaledVector(outer.up,-thick/2+.04)
   const span=path.at(from).distanceTo(path.at(to)),y=-span/2+1.26
   const profile=linkProfile(span-.09,{thick,arch:.35,roll:.68})
   links.part(outer,new T.CylinderGeometry(.52,.52,2*half+.03,32).rotateZ(pi/2).translate(0,y,0),polish)
   for(const side of [-1,1]){
    const left=side<0?-half:5.29,right=side<0?-5.29:half
    links.bar(outer,profile,{left:[left,left],right:[right,right],face:satin,side:polish,edge:polish,bevel:.11})
    links.part(outer,new T.BoxGeometry(.035,.88,.14).rotateX(.58).translate(0,y,0),MAT.darkVoid,side*(half+.022))
   }
  },
  clasp:{half:.055,build(space){
   for(const [name,side,from,to] of [['clasp-link',12,-10.9,-.07],['clasp-cover',6,.07,10.9]] as const){
    const piece=space.piece(name,side)
    piece.tile({x:[-5.04,5.04],s:[from,to],top:space.low+.18,low:space.low-.28,face:satin,edge:polish,bevel:.1})
    piece.done()
   }
   foldTwice(space)
  }}
 })
}

function francaise(a:number,b:number){
 const root=new T.Group()
 housing(root)
 dial(root)
 fitBand(root,a,b,band)
 return root
}

export const models:Models={
 'cartier-tank-francaise':francaise
}
