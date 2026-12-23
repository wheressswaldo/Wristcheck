import * as T from 'three'
import {rolexRehaut} from './parts.ts'
import {inscription} from './dial-print.ts'
import {ALLOYS,box,canvasTex,coin,grid,groupAt,metalShader,put,sharedStd,tau} from './watch-kit.ts'

const {sin,cos,PI:pi}=Math
function president(alloy:number){
 return {rehaut:rolexRehaut(alloy),polish:metalShader(0,alloy),satin:metalShader(1,alloy),linkSatin:metalShader(16,alloy),linkPolish:metalShader(19,alloy),rim:metalShader(11,alloy),hand:metalShader(13,alloy)}
}
export const dayDates={
 '36':{size:36,width:36,lugToLug:43.4,thickness:12,bezelOD:35.6,dialRadius:14.70,lugW:20,claspW:16,hasFiveMinNums:false,metal:president(ALLOYS.ROLEX_YELLOW_GOLD)},
 '40':{size:40,width:40,lugToLug:47.4,thickness:12,bezelOD:39.5,dialRadius:16.30,lugW:21,claspW:16,hasFiveMinNums:false,metal:president(ALLOYS.ROLEX_EVEROSE)}
} as const

// The static catalogue date is Monday the 28th. Follow the arc of the day wheel.
let cachedWheel:T.MeshStandardMaterial|undefined
function getWheel(){
 return cachedWheel??=sharedStd({map:canvasTex(1536,384,c=>{
  c.translate(768,1515)
  const paper=c.createRadialGradient(0,0,1120,0,0,1515)
  paper.addColorStop(0,'#b6b3ab');paper.addColorStop(.34,'#fafafa')
  paper.addColorStop(.72,'#ffffff');paper.addColorStop(1,'#989691')
  c.fillStyle=paper;c.fillRect(-768,-1515,1536,384)
  c.fillStyle='#121114'
  for(const [i,ch] of [...'MONDAY'].entries()){
   c.save();c.rotate((i-2.5)*.105)
   inscription(c,ch,-1310,105,92,14)
   c.restore()
  }
 }),metalness:0,roughness:.8,side:T.DoubleSide})
}

export function calendar(p:T.Group,R:number,material:T.Material,rim:T.Material){
 const dial=new T.Shape()
 dial.absarc(0,0,R*1.03,0,tau,false)
 const cut=new T.Path()
 const half=.36,lo=.766,hi=.906
 cut.absarc(0,0,R*hi,pi/2-half,pi/2+half,false)
 cut.absarc(0,0,R*lo,pi/2+half,pi/2-half,true)
 cut.closePath()
 dial.holes.push(cut)
 const g=new T.ShapeGeometry(dial,192)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2.06*R),.5+position.getY(i)/(2.06*R))
 put(p,g,material).receiveShadow=true
 // Sloped lips join the dial opening to the recessed disc.
 const boundary=(u:number,v:number)=>{
  const a=(2*u-1)*(half-.016*v)
  const r=R*(hi-.017*v)
  const inner=R*(lo+.017*v)
  return {a,r,inner}
 }
 for(const outside of [true,false]){
  put(p,grid(96,1,(u,v)=>{
   const {a,r,inner}=boundary(u,v)
   const d=outside?r:inner
   return [d*sin(a),d*cos(a),.005-.19*v]
  }),rim)
 }
 for(const side of [0,1])put(p,grid(1,1,(u,v)=>{
  const {a,r,inner}=boundary(side,v)
  const d=inner+(r-inner)*u
  return [d*sin(a),d*cos(a),.005-.19*v]
 }),rim)
 const height=R*384/1570
 put(p,new T.PlaneGeometry(height*4,height),getWheel(),0,R*1316/1570,-.19)
}

// A raised ridge divides each applied Roman stroke into two polished planes.
export function ridgedStroke(p:T.Group,m:T.Material,x:number,y:number,len:number,w:number,angle=0){
 const holder=groupAt(p,x,y,.025,angle)
 const corners=[[-w/2,0],[-w/2,.23],[0,.43],[w/2,.23],[w/2,0]]
 const body=grid(4,1,(u,v)=>{
  const [dx,z]=corners[Math.round(u*4)]
  return [dx,(v-.5)*len,z]
 }).toNonIndexed()
 body.computeVertexNormals()
 put(holder,body,m)
 for(const end of [-1,1])put(holder,grid(4,1,(u,v)=>{
  const [dx,z]=corners[Math.round(u*4)]
  return [dx,end*len/2,v*z]
 }),m)
}

function roman(holder:T.Group,hour:number,R:number,m:T.Material){
 const y=.786*R,len=.208*R,w=R*.043
 const bar=(x:number,l=len,angle=0,offset=0)=>ridgedStroke(holder,m,x,y+offset,l,w,angle)
 if(hour===10){
  bar(0,len*1.12,.52)
  for(const sign of [-1,1])bar(sign*.19*len,len*.39,-.52,sign*.33*len)
 }else if(hour===6||hour===8){
  const count=hour===6?1:3
  const center=-count*w*.71
  for(const sign of [-1,1])bar(center+sign*.82*w,len,-sign*.25)
  for(let j=0;j<count;j++)bar(center+(2.61+j*1.46)*w)
 }else{
  const count=hour===2||hour===4?hour:1
  for(let j=0;j<count;j++)bar((j-(count-1)/2)*w*1.48)
 }
}

const brilliance=sharedStd({color:0xe8f2ff,metalness:.77,roughness:.095,envMapIntensity:1.15,emissive:0x222328,side:T.DoubleSide})
function diamond(holder:T.Group,baguette:boolean,R:number,m:T.Material){
 const seat=groupAt(holder,0,R*.755,0)
 const w=R*.128,h=baguette?R*.269:w
 box(seat,m,0,0,.16,w+.26,h+.26,.30,.12)
 const n=baguette?8:16
 const gem=grid(n,5,(u,v)=>{
  const i=Math.round(v*5),a=u*tau+(baguette?pi/8:i%2*pi/n)
  const radius=[.45,.54,.44,.305,.225,.098][i]
  const x=baguette?Math.sign(sin(a))*Math.pow(Math.abs(sin(a)),.23):sin(a)
  const y=baguette?Math.sign(cos(a))*Math.pow(Math.abs(cos(a)),.23):cos(a)
  return [w*x*radius,h*y*radius,[.245,.34,.475,.52,.563,.58][i]]
 }).toNonIndexed()
 gem.computeVertexNormals()
 put(seat,gem,brilliance)
 if(baguette)box(seat,brilliance,0,0,.52,w*.2,h*.2,.061,.01)
 else coin(seat,brilliance,w*.10,.52,.061)
 for(const sx of [-1,1])for(const sy of [-1,1])
  box(seat,m,sx*w*.45,sy*h*.44,.37,.22,.26,.31,.09)
}

export function dayDateMarker(holder:T.Group,hour:number,R:number,metal:T.Material,champagne:boolean){
 if(champagne)diamond(holder,hour===6||hour===9,R,metal)
 else roman(holder,hour,R,metal)
}
