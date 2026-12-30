import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {windowTex} from '../../calendar.ts'
import {engraving,type Piece} from '../../clasp.ts'
import {box,coin,facets,flutedCrown,groupAt,handAt,polar,put,tau,type Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {EMBLEM} from '../../print/classic-fusion-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,PI:pi}=Math
const steel=metal('steel','polish'),soft=metal('steel','soft')
const satin=metal('steel','satin'),ti=metal('titanium','satin'),polish=metal('titanium','polish')
const black=sharedStd({color:0x121315,roughness:.65})
const radius=16.05

function buildHScrew(parent:T.Object3D,x:number,y:number,z:number,r:number,angle=0){
 const g=groupAt(parent,x,y,z,angle)
 // Recessed dark counterbore rim
 coin(g,MAT.darkVoid,r*1.08,-.10,.13)
 // Authentic Hublot split-slot head: two semicircular titanium D-halves joined by a central bridge
 const bv=Math.min(.02,r*.04)
 const r0=r-bv,w=r*.17+bv,b=r*.24-bv
 const a0=Math.asin(w/r0),xr=r0*cos(a0)
 const head=new T.Shape()
 head.absarc(0,0,r0,a0,pi-a0,false)
 head.lineTo(-b,w);head.lineTo(-b,-w);head.lineTo(-xr,-w)
 head.absarc(0,0,r0,pi+a0,tau-a0,false)
 head.lineTo(b,-w);head.lineTo(b,w);head.closePath()
 put(g,new T.ExtrudeGeometry(head,{
  depth:.05,bevelEnabled:true,bevelThickness:.02,bevelSize:bv,bevelSegments:2
 }),soft)
}


function emblem(c:CanvasRenderingContext2D,x:number,y:number,scale:number){
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(0,8)
 c.fill(new Path2D(EMBLEM),'evenodd');c.restore()
}

const dialMat=once(()=>sharedStd({roughness:.61,envMapIntensity:.09,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#141519';c.fillRect(-17,-17,34,34)
 c.fillStyle='#d7d8da';c.textAlign='center';c.textBaseline='middle'
 emblem(c,0,-8.45,.94)
 c.font='500 1.54px Arial'
 for(let i=0;i<6;i++)c.fillText('HUBLOT'[i],(i-2.5)*1.25,-6.12)
 c.font='500 1.31px Arial';c.fillText('AUTOMATIC',0,8)
 c.font='600 .62px Arial'
 for(const [side,text] of [[-1,'SWISS'],[1,'MADE']] as const){
  for(let i=0;i<text.length;i++){
   c.save();c.rotate(-side*.266-(i-(text.length-1)/2)*.058)
   c.fillText(text[i],0,14.95);c.restore()
  }
 }
})}))
const dateMat=once(()=>sharedStd({map:windowTex(3,2.25,{date:7},(c,roll)=>{
 c.fillStyle='#18191d';c.fillRect(-2,-2,4,4)
 c.fillStyle='#eee';c.font='2.35px Arial';c.textAlign='center';c.textBaseline='middle'
 roll('date',[-1.5,-1.125,3,2.25],v=>c.fillText(String(v),0,.06,2.85))
})}))

function face(root:T.Group){
 const dial=groupAt(root,0,0,8)
 put(dial,new T.CircleGeometry(radius,160),dialMat())
 box(dial,MAT.darkVoid,11.94,0,.03,3.48,2.69,.06,.025)
 put(dial,new T.PlaneGeometry(3,2.25),dateMat(),11.94,0,.07)
 for(let i=0;i<12;i++){
  const g=groupAt(dial,0,0,0,-i*pi/6)
  for(const x of i===0?[-.625,.625]:[0]){
   const l=x-.58,r=x+.58,y=i===3?14.02:12.2,t=i===3?15.44:15.59
   const a:Point=[l,y,.12],b:Point=[r,y,.12],c:Point=[r,t,.12],d:Point=[l,t,.12]
   const u:Point=[x,y+.49,.47],v:Point=[x,t-.49,.47]
   box(g,steel,x,(y+t)/2,.06,1.16,t-y,.12,.025)
   facets(g,[[a,b,u],[b,c,v,u],[c,d,v],[d,a,u,v]],MAT.steelHand)
  }
 }
 for(const [name,z,angle,length,w] of [['hour',.63,55,9.18,.76],['minute',.98,-51,15.83,.68]] as const){
  const hand=handAt(dial,name,z,angle*pi/180)
  const a:Point=[0,0,.14],b:Point=[0,length,.14]
  facets(hand,[[a,[w,0,0],[w,length-.74,0],b],[a,b,[-w,length-.74,0],[-w,0,0]]],MAT.steelHand)
  coin(hand,steel,1.17,0,.18)
 }
 const sec=handAt(dial,'seconds',1.36,0)
 box(sec,MAT.steelHand,0,6.85,0,.23,17.9,.1,.025)
 for(const x of [-.46,.46])box(sec,MAT.steelHand,x,-3.5,0,.29,2.9,.12,.025)
 box(sec,MAT.steelHand,0,-2.16,0,1,.24,.12,.02)
 for(const s of [-1,1]){
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,-3.5,0),new T.Vector3(s*1.26,-3.5+s*.27,0),new T.Vector3(s*1.36,-3.5+s*1.45,0))
  put(sec,new T.TubeGeometry(curve,14,.117,6),steel)
 }
 coin(sec,soft,.81,0,.19);coin(sec,MAT.darkVoid,.38,.19,.04);coin(sec,steel,.26,.23,.11)
}

const cap=once(()=>sharedStd({map:dialCanvas(512,2,c=>{
 c.fillStyle='#ccc';c.fillRect(-2,-2,4,4);c.fillStyle='#444';emblem(c,0,0,1.17)
}),metalness:.8,roughness:.32}))

function casework(root:T.Group){
 put(root,polar([[15,7.9],[20.8,7.9],[21.34,7.4],[21.34,3.3],[20.1,1.6],[19,.18],[13.5,.18],[13.5,2]]),polish)
 put(root,polar([[16,8],[16.41,10.72],[16.65,10.72],[16.65,7.8]]),black)
 put(root,polar([[19,8.42],[20.9,8.42],[20.9,7.74]]),black)
 put(root,polar([[16.42,10.55],[16.59,10.91],[20.34,10.91]]),ti)
 put(root,polar([[20.34,10.91],[20.85,10.43],[20.85,8.39],[19.8,8.3]]),polish)
 put(root,polar([[0,11],[16.21,11],[16.46,10.7]]),MAT.crystal).renderOrder=1
 for(let i=0;i<6;i++){
  const a=i*pi/3
  buildHScrew(root,18.34*sin(a),18.34*cos(a),10.9,1.12,[.21,-.31,1.24,1.4,-.12,1.12][i])
 }
 buildLugs(root,{inner:10.9,length:26.1,clip:20.72,
  edge:traced([[-4,21.6],[0,21.63],[6,21.55],[10,20],[14,17.65],[18,15.54],[22,14.23],[26.1,13.72]]),
  top:traced([[-4,6.6],[6,6.65],[14,7.52],[21.5,7.83],[22,7.64],[26.1,4.75]]),
  bottom:traced([[-4,3],[10,2.2],[21,1.24],[26.1,.35]]),tip:.27,face:polish,flank:polish})
 for(const s of [-1,1]){
  const ear=groupAt(root,0,0,0,s===1?0:pi)
  const shell=new T.LatheGeometry([[21,3.25],[22.5,3.6],[22.5,7.45],[22.35,7.65],[20.3,7.65]].map(([r,z])=>new T.Vector2(r,z)),48,pi/2-.31,.62)
  put(ear,shell,black).rotation.x=pi/2
  box(ear,ti,0,19.8,5.37,21.77,4.18,4.98,.08)
  const hood=groupAt(ear,0,21.8,7.86)
  hood.rotation.x=-.56
  box(hood,ti,0,2.72,-.67,21.78,5.45,1.34,.08)
  for(const x of [-6.65,6.65])buildHScrew(hood,x,2.87,0,1.07,x>0?.38:-.46)
 }
 const crown=flutedCrown(root,{x:22.03,z:5.48,radius:3.12,length:3.55,flutes:16,cut:.33,dome:.29,body:ti,cap:polish})
 put(crown,new T.CircleGeometry(2,64),cap(),0,0,3.56)
}

const backRingMat=once(()=>sharedStd({
 roughness:.34,metalness:.86,envMapIntensity:.85,
 map:dialCanvas(1024,19,c=>{
  c.fillStyle='#bfc5ce';c.fillRect(-19,-19,41,41)
  // Subtle circular satin graining
  const rand=seeded(4100)
  for(let r=13.5;r<20.2;r+=.16){
   c.strokeStyle=rand()>.5?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)'
   c.lineWidth=.08
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  const arcText=(text:string,r:number,a0:number,step:number,bottom:boolean)=>{
   c.fillStyle='#3d424a';c.textAlign='center';c.textBaseline='middle'
   c.font=text==='HUBLOT'?'500 2.05px Arial':'500 1.25px Arial'
   const mid=(text.length-1)/2
   for(let i=0;i<text.length;i++){
    const a=a0+(i-mid)*(bottom?-step:step)
    c.save();c.rotate(a)
    c.fillText(text[i],0,bottom?r:-r)
    c.restore()
   }
  }
  arcText('HUBLOT',16.3,-1.05,.106,false)
  arcText('CLASSIC',17.15,1.05,.065,false)
  arcText('FUSION',15.65,1.05,.069,false)
  arcText('5 ATM',16.3,-1.05,.078,true)

 })
}))

const movementMat=once(()=>sharedStd({
 roughness:.42,metalness:.76,envMapIntensity:.75,
 map:dialCanvas(1024,13.5,c=>{
  c.fillStyle='#a3a7ad';c.beginPath();c.arc(0,0,13.5,0,tau);c.fill()
  // Machine perlage on baseplate
  c.strokeStyle='rgba(255,255,255,0.16)';c.lineWidth=.08
  for(let r=1.5;r<13.2;r+=1.55){
   const cnt=Math.max(6,Math.round(tau*r/1.55))
   for(let i=0;i<cnt;i++){
    const a=i*tau/cnt
    c.beginPath();c.arc(cos(a)*r,sin(a)*r,.9,0,tau);c.stroke()
   }
  }
  // Brushed bridges with Geneva-style stripes
  c.fillStyle='#bbbfc2'
  c.beginPath();c.arc(-3.5,-2.5,5.8,0,tau);c.fill()
  c.beginPath();c.arc(4.2,2.2,5.0,0,tau);c.fill()
  // Golden balance wheel + brass gears
  c.strokeStyle='#caa44c';c.lineWidth=.72
  c.beginPath();c.arc(-5.2,5.8,3.2,0,tau);c.stroke()
  c.strokeStyle='#b89038';c.lineWidth=.45
  c.beginPath();c.arc(5.4,-4.8,2.6,0,tau);c.stroke()
  // Ruby jewels & blued screws
  for(const [jx,jy] of [[-5.2,5.8],[0,0],[5.4,-4.8],[-4.1,-4.2],[4.2,3.5]]){
   c.fillStyle='#c41845';c.beginPath();c.arc(jx,jy,.68,0,tau);c.fill()
  }
  for(const [bx,by] of [[-7.2,-1.4],[-1.5,-7.5],[7.4,1.2],[1.6,7.6],[-2.2,3.2],[3.2,-2.2]]){
   c.fillStyle='#3b424d';c.beginPath();c.arc(bx,by,.55,0,tau);c.fill()
  }
 })
}))

const rotorMat=once(()=>sharedStd({alphaTest:.5,metalness:.8,roughness:.32,map:dialCanvas(1024,12.9,c=>{
 c.fillStyle='#ccc';c.fillRect(-13,-13,26,26)
 c.globalCompositeOperation='destination-out';c.textAlign='center';c.textBaseline='middle';c.font='bold 4.1px Arial'
 for(let i=0;i<6;i++){
  c.save();c.rotate((2.5-i)*.267);c.fillText('HUBLOT'[i],0,9.5);c.restore()
 }
})}))

const bridgeMark=once(()=>engraving(8,1.6,c=>{
 c.fillStyle='#404348';c.textAlign='center';c.textBaseline='middle'
 c.font='1.1px Arial';c.fillText('TITANIUM',0,0)
},0xc7c9cc))

function back(root:T.Group){
 const mark=groupAt(root,0,-20.92,2.87)
 mark.rotation.y=pi
 put(mark,new T.PlaneGeometry(8,1.6),bridgeMark())
 const g=groupAt(root,0,0,.13)
 g.rotation.y=pi
 const ring=new T.RingGeometry(13.5,19,144)
 const {position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/38+.5,position.getY(i)/38+.5)
 put(g,ring,backRingMat(),0,0,.04)
 for(let i=0;i<6;i++){
  const a=i*pi/3+pi/6
  buildHScrew(g,17.64*sin(a),17.64*cos(a),.06,.86,a)
 }
 put(g,new T.CircleGeometry(13.55,128),movementMat(),0,0,-1.54)
 const rotor=groupAt(g,0,0,-.86,.12)
 const weight=new T.RingGeometry(6.1,12.9,96,1,pi+.19,pi-.38)
 put(rotor,weight,rotorMat())
 const rim=new T.CylinderGeometry(12.94,12.94,.28,96,1,true,-.5*pi+.19,pi-.38)
 put(rotor,rim,polish,0,0,-.14).rotation.x=pi/2
 put(rotor,new T.RingGeometry(11.86,12.94,96,1,pi+.19,pi-.38),polish,0,0,.025)
 for(const turn of [-1.18,1.18]){
  box(groupAt(rotor,0,0,0,turn),ti,0,-5,-.17,2.4,9.5,.3,.08)
 }
 coin(rotor,ti,6.32,0,.17);coin(rotor,polish,4.94,.17,.09)
 coin(rotor,satin,4.56,.26,.1);coin(rotor,steel,.96,.36,.1)
 put(g,new T.CircleGeometry(13.51,128),MAT.crystal,0,0,-.15).renderOrder=1
}
const LEATHER=['alligator',768,1536] as const
/** Glazed alligator: square plates, dark creases and a dark stitched edge. One tile is 25 by 45 mm. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  for(const x of [47,721])for(let y=0;y<h;y+=64){
   c.fillStyle=relief?'rgba(0,0,0,.55)':'rgba(0,0,0,.8)';c.fillRect(x-6,y,12,64)
   c.fillStyle=relief?'#d8d8d8':'#1d1d1e';c.beginPath();c.roundRect(x-4,y+9,8,46,4);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({color:0x242931,map,bumpMap:bump,bumpScale:1.6,roughness:.24,envMapIntensity:.7,side:T.DoubleSide})
}
// The lining UV runs 12 mm before clamping. Leave both edges plain.
const lining=once(()=>{
 const map=canvasTex(768,384,c=>{
  c.fillStyle='#1a1a1d';c.fillRect(0,0,768,384)
  c.translate(384,154);c.scale(32,32)
  c.fillStyle='#080809';emblem(c,0,-1.36,1)
  c.textAlign='center';c.font='bold 2.1px Arial';c.fillText('HUBLOT',0,1.7)
 })
 return sharedStd({map,bumpMap:map,bumpScale:.32,roughness:.68})
})
let strapMat:T.MeshStandardMaterial
const stamp=once(()=>engraving(14,4,c=>{
 c.fillStyle='#505457';c.textAlign='center';c.textBaseline='middle'
 c.font='500 2.8px Arial';c.fillText('HUBLOT',0,0)
},0xd4d8de))

function buckle(cover:Piece,inner:number,base:number){
 const out=inner+1.5
 for(const side of [-1,1]){
  cover.tile({x:side<0?[-out,-inner]:[inner,out],s:[-4.5,10],top:base+1.4,low:base-1.85,face:satin,edge:steel,bevel:.2})
 }
 cover.tile({x:[-out,out],s:[-1,8.5],top:base+1.55,low:base+.22,face:satin,edge:steel,bevel:.22})
 cover.tile({x:[-out,out],s:[-4.55,-.96],top:base+1.51,low:base+.74,face:satin,edge:steel,bevel:.08,rise:s=>(s+1)*.24})
 cover.pushers(4,base+.12,out+.3,[1.45,4.2,1.65],steel)
 for(const x of [-9,9])buildHScrew(cover.mount(3.75,base+1.55,x),0,0,0,1.04,.2)
 cover.mount(3.75,base+1.58).add(new T.Mesh(new T.PlaneGeometry(14,4),stamp()))
}

function classicFusion(a:number,b:number){
 const root=new T.Group()
 casework(root);face(root);back(root)
 strapMat??=strapFinish()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,23.4,3,1.6)),
  width:25,buckleWidth:22,thick:3.1,padding:.3,round:.24,rolled:true,taper:54,
  material:strapMat,lining:lining(),loops:[],
  holes:{pitch:6.5,from:-5.2,before:4,after:2,shape:()=>new T.CircleGeometry(.88,20)},
  buckle:{metal:steel,bow:()=>0,bar:4.2,depth:1.6,bent:{at:5.2,build:buckle}},
  deployant:{metal:steel,matt:satin,folds:1,length:34,buttons:false}
 }))
 return root
}

export const models:Models={
 'hublot-classic-fusion-45':classicFusion
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
