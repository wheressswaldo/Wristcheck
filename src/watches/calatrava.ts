import * as T from 'three'
import {inscription} from './dial-print.ts'
import {coin,facets,grid,groupAt,polar,put,slab,tau} from './geometry.ts'
import type {Point} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {metal} from './metal.ts'
import {BandPath} from './links.ts'
import {buildStrap} from './strap.ts'
import {fitBand,wristCurve} from './wrist.ts'

const {sin,cos,PI:pi}=Math
const gold=metal('roseGold','polish')
const radius=16.62, secondsY=7.62, secondsR=4.99

function cut(parent:T.Object3D,draw:(face:(...points:Point[])=>void)=>void){
 const faces:Point[][]=[]
 draw((...points)=>faces.push(points))
 facets(parent,faces,gold)
}

function hobnails(root:T.Group){
 // Two concentric cuts on the sloping bezel. Each tooth spans one angular pitch.
 cut(root,face=>{
  const count=144
  for(let row=0;row<2;row++){
   const r=17.78+row*.777,z=6.72-row*.18
   for(let i=0;i<count;i++){
    const a=tau*i/count,h=pi/count
    const corner=(t:number,d:number):Point=>[sin(t)*(r+d),cos(t)*(r+d),z-d*.23]
    const top:Point=[sin(a)*(r+.39),cos(a)*(r+.39),z+.238]
    const base=[corner(a-h,0),corner(a+h,0),corner(a+h,.777),corner(a-h,.777)]
    for(let j=0;j<4;j++)face(base[j],base[(j+1)%4],top)
   }
  }
 })
}

function casework(root:T.Group){
 put(root,polar([[.01,0],[15.64,0],[16.1,.12],[17.8,.9],[18.92,1.42],
  [19.28,1.83],[19.46,2.45],[19.5,3.77],[19.43,5.13],[19.27,5.49],
  [19.28,5.57],[19.48,5.68],[19.5,5.84],[19.45,6.2],[19.334,6.36],
  [17.78,6.72],[17.7,6.83],[17.57,6.88],[17.2,6.94],[17.08,6.92],
  [16.98,6.84],[radius,5.64],[radius,5.36],[.01,5.36]]),gold)
 hobnails(root)
 // Narrow lugs sweep down past the caseback, rounding over the spring bar.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const outline=[[0,0],[0,.68],[.02,.75],[.07,.79],[.23,.8],[.65,.8],[.9,.78],[.975,.74],[1,.65],[1,0]]
  const sections=[...outline,...outline.slice(1,-1).reverse().map(([x,z])=>[x,-z]),outline[0]]
  put(root,grid(sections.length-1,88,(u,v)=>{
   const [x,z]=sections[Math.round(u*(sections.length-1))]
   const t=v*pi/2, y=11+12.45*sin(t)
   const w=1.52+3.56*(1-sin(t))**1.25
   const center=3.52-2.23*sin(t)**3
   const height=(2.34-.32*sin(t))*Math.sqrt(Math.max(0,1-Math.max(0,(y-21.82)/1.63)**2))
   return [sx*(10.5+x*w),sy*y,center+z*height]
  }),gold)
 }
 const crown=groupAt(root,19.14,0,3.77)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.18,0],[2.56,.42],[2.71,.73],[2.71,2.15],[2.47,2.46]],20,.21),gold)
 put(crown,polar([[2.47,2.46],[2.32,2.57],[1.97,2.61],[0,2.61]]),gold)
 for(let i=0;i<4;i++){
  const arm=groupAt(crown,0,0,2.61,i*pi/2)
  slab(arm,[[-.12,0],[-.17,.68],[-.68,1.07],[-.48,1.4],[-.24,1.23],
   [0,1.68],[.24,1.23],[.48,1.4],[.68,1.07],[.17,.68],[.12,0]],gold,0,.063,.058)
 }
}

function dialFinish(){
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024); c.scale(1024/radius,1024/radius)
  c.fillStyle='#eeeae5';c.fillRect(-17,-17,34,34)
  c.fillStyle=c.strokeStyle='#181514'
  for(const r of [15.07,15.7]){
   c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=.102;c.stroke()
  }
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60);c.fillRect(-.067,-15.7,.134,.63);c.restore()
  }
  inscription(c,'PATEK PHILIPPE',-6.44,9.52,.91,19)
  inscription(c,'GENEVE',-4.96,3.53,.68,18)
  inscription(c,'SWISS',16.04,1.23,.205,17)
 })
 const grain=canvasTex(512,512,c=>{
  const pixels=c.createImageData(512,512)
  let seed=6119
  for(let i=0;i<pixels.data.length;i+=4){
   seed=seed*16807%2147483647
   pixels.data.fill(105+seed%46,i,i+3); pixels.data[i+3]=255
  }
  c.putImageData(pixels,0,0)
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.repeat.set(4,4)
 return sharedStd({map,bumpMap:grain,bumpScale:.025,roughness:.55,metalness:.12,envMapIntensity:.38,side:T.DoubleSide})
}

function secondsFinish(){
 const map=canvasTex(768,768,c=>{
  c.translate(384,384);c.scale(384/secondsR,384/secondsR)
  c.fillStyle='#e7e3de';c.fillRect(-5,-5,10,10)
  c.fillStyle='#181514'
  for(let i=0;i<12;i++){
   c.save();c.rotate(i*tau/12)
   c.fillRect(-.055,-4.58,.11,1.08)
   if(i%3===0)c.fillRect(-.036,-3.34,.072,2.72)
   c.restore()
  }
 })
 return sharedStd({map,roughness:.62,metalness:.11,envMapIntensity:.38})
}

function strapFinish(){
 const map=canvasTex(768,1536,c=>{
  c.fillStyle='#301710';c.fillRect(0,0,768,1536)
  // Stagger the scales and leave a narrow, recessed channel between them.
  for(let row=-1;row<6;row++){
   const y=row*256
   const cuts=[-20,102+9*sin(row),350+56*sin(row*2.3),662+12*cos(row),788]
   for(let i=0;i<4;i++){
    const x=cuts[i],w=cuts[i+1]-x
    const fill=c.createLinearGradient(x,y,x+w*.2,y+256)
    fill.addColorStop(0,'#402016');fill.addColorStop(.1,'#653725')
    fill.addColorStop(.68,'#4d2417');fill.addColorStop(1,'#32150e')
    c.beginPath();c.roundRect(x+2,y+3,w-4,250,[24,15,32,17])
    c.fillStyle=fill;c.fill();c.lineWidth=3;c.strokeStyle='#774b33';c.stroke()
   }
  }
  // Warp the tile edges together so the creases continue across adjacent scales.
  const tile=c.getImageData(0,0,768,1536),src=tile.data.slice()
  let seed=255
  for(let y=0;y<1536;y++)for(let x=0;x<768;x++){
   const u=Math.max(0,Math.min(767,Math.round(x+6*sin(y*tau/256)+2*cos(y*tau/64))))
   const v=(1536+y+Math.round(14*sin(x/95+y*tau/1536)+4*sin(x/40)+2*sin(x/11)))%1536
   seed=seed*16807%2147483647
   for(let k=0;k<3;k++)tile.data[(y*768+x)*4+k]=src[(v*768+u)*4+k]+seed%14-7
  }
  c.putImageData(tile,0,0)
  for(const x of [45,723])for(let y=0;y<1536;y+=64){
   c.fillStyle='#1f0d08';c.fillRect(x-6,y,12,53)
   c.fillStyle='#946044';c.fillRect(x-3,y+3,6,44)
  }
 })
 map.wrapT=T.RepeatWrapping;map.repeat.set(1,1.65)
 return sharedStd({map,bumpMap:map,bumpScale:.28,roughness:.32,envMapIntensity:.29,side:T.DoubleSide})
}

// Obus markers have a diamond facet towards the pinion and a flat outer end.
function markers(dial:T.Group){
 cut(dial,face=>{
  for(let i=0;i<12;i++){
   const a=i*tau/12
   const dot=put(dial,new T.SphereGeometry(.51,32,16),gold,15.39*sin(a),15.39*cos(a),.035)
   dot.scale.z=.65
   for(const offset of i===0?[-.49,.49]:[0]){
    const p=(x:number,y:number,z=.06):Point=>[(offset+x)*cos(a)+y*sin(a),y*cos(a)-(x+offset)*sin(a),z]
    const lo=i===6?13.25:i===5||i===7?10.56:9.88, hi=14.45,w=.456
    const foot=p(0,lo),left=p(-w,lo+(i===6?0:.55)),right=p(w,lo+(i===6?0:.55))
    const l=p(-w,hi),r=p(w,hi),tip=p(0,hi-.45,.5),base=p(0,lo+(i===6?.46:1.37),.5)
    face(left,l,tip,base);face(right,r,tip,base);face(l,r,tip)
    if(i===6)face(left,right,base)
    else face(foot,left,base,right)
    for(const side of [-w,w])face(p(side,hi),p(side,lo+(i===6?0:.55)),p(side,lo+(i===6?0:.55),0),p(side,hi,0))
   }
  }
 })
}

function hands(dial:T.Group){
 for(const [angle,length,w,z] of [[55.5,9.94,.71,.69],[-54,15.37,.56,1.09]]){
  const hand=groupAt(dial,0,0,z,angle*pi/180)
  cut(hand,face=>{
   for(const sign of [-1,1]){
    const tail:Point=[sign*.17,-2.93,0],shoulder:Point=[sign*w,0,0],tip:Point=[sign*.16,length-.32,0]
    const ridge:Point=[0,0,.29]
    face([0,-3.02,.07],tail,shoulder,ridge)
    face(shoulder,tip,[0,length,.045],ridge)
   }
  })
 }
 coin(dial,gold,1.01,.59,.55)
 coin(dial,gold,.36,1.12,.29)
 coin(dial,MAT.steel,.195,1.41,.04)
}

let dialMat:T.Material,registerMat:T.Material,strapMat:T.Material
export function calatrava(a:number,b:number){
 const root=new T.Group()
 casework(root)
 strapMat??=strapFinish()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,20.79,2.18,1.38)),width:21,buckleWidth:16,thick:2.52,padding:.52,rolled:true,material:strapMat,
  // Patek's prong buckle comes to a shallow point like a roof.
  buckle:{metal:gold,bow:x=>2.6*(1-x),bar:2.1,depth:1.8}
 }))
 const dial=groupAt(root,0,0,5.64)
 const plate=new T.Shape()
 plate.absarc(0,0,radius,0,tau,false)
 const cut=new T.Path()
 cut.absarc(0,-secondsY,secondsR,0,tau,true)
 plate.holes.push(cut)
 const g=new T.ShapeGeometry(plate,144)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getY(i)/(2*radius))
 put(dial,g,dialMat??=dialFinish()).receiveShadow=true
 const sub=groupAt(dial,0,-secondsY)
 put(sub,new T.CircleGeometry(secondsR,192),registerMat??=secondsFinish(),0,0,-.09)
 put(sub,polar([[secondsR+.06,0],[secondsR,.032],[secondsR-.065,0],[secondsR-.065,-.10]]),gold)
 const seconds=groupAt(sub,0,0,.035,2.35)
 seconds.name='seconds-hand';seconds.userData.baseAngle=seconds.rotation.z
 slab(seconds,[[-.072,0],[-.05,4.22],[0,4.51],[.05,4.22],[.072,0]],gold,.01,.06,.012)
 coin(sub,gold,.56,0,.18);coin(sub,gold,.16,.18,.05)
 markers(dial)
 hands(dial)
 put(root,polar([[17.04,6.89],[17,7.36],[16.91,7.48],[16.74,7.55],[12,7.8],[6,8.01],[0,8.08]]),MAT.crystal).renderOrder=1
 return root
}
