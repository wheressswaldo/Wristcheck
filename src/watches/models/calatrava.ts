import * as T from 'three'
import {inscription} from '../dial-print.ts'
import {coin,facets,facing,grid,groupAt,polar,put,slab,tau} from '../geometry.ts'
import type {Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {BandPath} from '../links.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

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
   const r=18+row*.75,z=6.7-row*.17
   for(let i=0;i<count;i++){
    const a=tau*i/count,h=pi/count
    const corner=(t:number,d:number):Point=>[sin(t)*(r+d),cos(t)*(r+d),z-d*.227]
    const top:Point=[sin(a)*(r+.375),cos(a)*(r+.375),z+.25]
    const base=[corner(a-h,0),corner(a+h,0),corner(a+h,.75),corner(a-h,.75)]
    for(let j=0;j<4;j++)face(base[j],base[(j+1)%4],top)
   }
  }
 })
}

let movement:T.Material|undefined
/** Calibre 30-255 behind sapphire: striped bridges, two barrels and a small balance. */
const calibre=()=>movement??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512);c.scale(512/14.9,512/14.9)
 const disc=(x:number,y:number,r:number,fill:string)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()}
 disc(0,0,14.9,'#5b5a57')
 // Wheels lie in the gaps between the bridges.
 for(const [x,y,r] of [[-9.6,-9.6,4],[11.5,-6,4.4],[-3.6,4.6,3.6],[5.4,9.6,3.4],[1.6,7.2,2.4]]){
  disc(x,y,r,'#c79a4c');disc(x,y,r*.82,'#8a6a38');disc(x,y,r*.3,'#d8b064')
 }
 const plate=(path:string)=>{
  const shape=new Path2D(path)
  c.save();c.clip(shape)
  for(let i=-16;i<16;i++){
   const stripe=c.createLinearGradient(i,0,i+1,0)
   stripe.addColorStop(0,'#c3c4c6');stripe.addColorStop(.5,'#e6e7e9');stripe.addColorStop(1,'#c3c4c6')
   c.fillStyle=stripe;c.fillRect(i,-15,1.02,30)
  }
  c.restore();c.lineWidth=.16;c.strokeStyle='#f6f6f7';c.stroke(shape)
 }
 plate('M-2 -14.3 Q0 -8 -1 -3 Q-7 -1 -8.4 4 L-13 6 A14.3 14.3 0 0 1 -2 -14.3Z')
 plate('M-1 -14.3 A14.3 14.3 0 0 1 14 3 L8 3.4 Q2 2 .6 -4 Q1 -9 -1 -14.3Z')
 plate('M-11.6 8.3 L-4.4 3 Q-2 3 -2 5 L-4 13.6 A14.3 14.3 0 0 1 -11.6 8.3Z')
 plate('M-1.6 14.2 L-.2 6 Q2 4.4 3 7 L4 13.7 A14.3 14.3 0 0 1 -1.6 14.2Z')
 plate('M5 8.6 Q5.6 7.4 7 7.8 L12.6 6.6 L11.8 8.8 L7 10.4 Q5 10.4 5 8.6Z')
 for(const [x,y] of [[-5.3,-5.8],[1.8,-6.2],[7.6,-2],[0,.2],[-4,4.6],[-3.4,8.4],[.2,7.6],[5.9,9]]){disc(x,y,.66,'#d3a24d');disc(x,y,.45,'#8d1f5a')}
 for(const [x,y] of [[-3,-13],[.4,-13.2],[3.6,-12.8],[4.5,-9],[-12.4,-5],[13,3],[12,7.4],[-8,10.6],[-9.6,4.8],[2.6,12.6]]){
  disc(x,y,.8,'#8f9295');c.fillStyle='#4a4b4d';c.save();c.translate(x,y);c.rotate(x*3);c.fillRect(-.75,-.1,1.5,.2);c.restore()
 }
 c.fillStyle='#a97f35';c.textAlign='center'
 for(const [text,y,size] of [['PATEK PHILIPPE',-5.1,1],['GENEVE',-3.8,.72],['SWISS',-.2,.6]] as const){c.font=`600 ${size}px sans-serif`;c.fillText(text,7.6,y)}
}),roughness:.32,metalness:.35,envMapIntensity:.8})

function casework(root:T.Group){
 put(root,polar([[.01,0],[15.64,0],[16.1,.12],[17.8,.9],[18.92,1.42],
  [19.28,1.83],[19.46,2.45],[19.5,3.77],[19.43,5.13],[19.27,5.49],
  [19.28,5.57],[19.46,5.66],[19.52,5.8],[19.53,6.2],[19.5,6.36],
  [18,6.7],[17.92,6.82],[17.8,6.87],[17.62,6.88],[17.54,6.85],
  [17.24,6.5],[17.24,5.36],[.01,5.36]]),gold)
 // Between the gold lip and the dial, the edge of the sapphire shows as a pale ring.
 put(root,polar([[17.24,6.42],[17.06,6.4],[17.0,6.32],[16.86,6.24],[16.82,6.12],[radius,5.72],[radius,5.6]]),sharedStd({
  color:0xe9e4e1,roughness:.28,metalness:0,envMapIntensity:.8,side:T.DoubleSide}))
 hobnails(root)
 const back=put(root,new T.CircleGeometry(14.9,128),calibre(),0,0,-.012)
 back.rotation.y=pi
 // From the side a lug thins to a neck below the bezel and ends in a round bulb.
 const outline=[[0,0],[0,.8],[.05,.93],[.14,1],[.5,1.03],[.88,1],[.96,.95],[1,.82],[1,0]]
 const sections=[...outline,...outline.slice(1,-1).reverse().map(([x,z])=>[x,-z]),outline[0]]
 const curve=(y:number[],value:number[])=>{const line=new T.CubicInterpolant(new Float32Array(y),new Float32Array(value),1);return (at:number)=>line.evaluate(at)[0]}
 const top=curve([8.9,13,16.6,19.5,21.6,23.45],[5.35,5.05,4.2,3.35,2.75,2.2])
 const under=curve([8.9,14,17.4,19.4,21.4,23.45],[1.7,1.65,1.42,.62,-.28,-.2])
 const outer=curve([8.9,10.5,12.2,15.5,19.6,21.8,23.45],[16.7,16.5,16.05,14.85,13.45,12.8,12.35])
 const tip=21.7,end=23.45
 for(const sx of [-1,1])for(const sy of [-1,1])put(root,facing(grid(sections.length-1,88,(u,v)=>{
  const [x,z]=sections[Math.round(u*(sections.length-1))]
  const y=9+(end-9)*sin(v*pi/2),w=outer(y)-10.5
  const hi=top(y),lo=under(y)
  const round=Math.sqrt(Math.max(0,1-Math.max(0,(y-tip)/(end-tip))**2))
  return [sx*(10.5+x*w),sy*y,(hi+lo)/2+z*(hi-lo)/2*round]
 }),[sx,0,0]),gold)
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

// Fine silver grain, painted so that it does not shimmer at a distance.
function grain(c:CanvasRenderingContext2D,span:number,size:number,strength:number){
 let seed=6119
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<150000;i++){
  c.fillStyle=`rgba(${random()<.5?'70,66,64':'255,255,255'},${strength*(.4+random())})`
  c.fillRect((random()-.5)*span,(random()-.5)*span,size*(.6+random()),size*(.6+random()))
 }
}

function dialFinish(){
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024); c.scale(1024/radius,1024/radius)
  c.fillStyle='#edeae7';c.fillRect(-17,-17,34,34)
  grain(c,34,.05,.055)
  c.fillStyle=c.strokeStyle='#181514'
  for(const r of [15.07,15.7]){
   c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=.102;c.stroke()
  }
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60);c.fillRect(-.067,-15.7,.134,.63);c.restore()
  }
  inscription(c,'PATEK PHILIPPE',-6.44,9.6,.95,17)
  inscription(c,'GENEVE',-4.96,3.53,.68,18)
  inscription(c,'SWISS',16.04,1.23,.205,17)
 })
 return sharedStd({map,roughness:.5,metalness:.12,envMapIntensity:.38,side:T.DoubleSide})
}

function secondsFinish(){
 const map=canvasTex(768,768,c=>{
  c.translate(384,384);c.scale(384/secondsR,384/secondsR)
  c.fillStyle='#e9e6e3';c.fillRect(-5,-5,10,10)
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

/** Glazed alligator: square plates, amber creases and a dark stitched edge. One tile is 21 by 45 mm. */
function strapFinish(){
 const w=768,h=1536,rows=5
 let seed=255
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const wave=(phase:number,t:number)=>sin(t*tau+phase)+.5*sin(2*t*tau+phase*2.3)+.3*sin(5*t*tau+phase*4.1)
 const row=Array.from({length:rows},(_,i)=>({y:(i+.5+(random()-.5)*.3)/rows,phase:random()*tau}))
 // Each row of plates has its own upright creases, so they step sideways at the row's edge.
 const cuts=Array.from({length:rows},(_,i)=>[.16,.47,.8].map(x=>({x:x+(random()-.5)*.13+(i%2)*.05,phase:random()*tau})))
 // The waves depend on one direction each, so a table of them saves most of the work.
 const rowWave=row.map(({phase})=>Array.from({length:w},(_,x)=>.011*wave(phase,x/w)))
 const cutWave=cuts.map(list=>list.map(({phase})=>Array.from({length:h},(_,y)=>.008*wave(phase,y/h))))
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  const image=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h
   let near=9,index=0,below=9
   for(let i=0;i<rows;i++){
    const d=v-row[i].y-rowWave[i][x],turn=d-Math.round(d),past=d-Math.floor(d)
    if(Math.abs(turn)*2<Math.abs(near))near=turn*2
    if(past<below){below=past;index=i}
   }
   let side=9
   for(const [i,cut] of cuts[index].entries()){
    const d=u-cut.x-cutWave[index][i][y]
    if(Math.abs(d)<Math.abs(side))side=d
   }
   const d=Math.min(Math.abs(near)*1.05,Math.abs(side))*21
   const crease=Math.exp(-((d/.14)**2)),dome=1-Math.exp(-d/.75)
   const fine=.5+.5*sin(u*95+4*sin(v*37))*sin(v*160+3*sin(u*23))
   if(relief){const k=70+150*dome-60*crease;image.data.set([k,k,k,255],(y*w+x)*4);continue}
   const shade=.72+.34*dome+.05*fine
   const glow=crease*(.5+.35*sin(u*11+3*sin(v*19))),mix=(a:number,b:number)=>a*shade*(1-crease*.85)+b*glow
   image.data.set([mix(78,184),mix(33,112),mix(20,58),255],(y*w+x)*4)
  }
  c.putImageData(image,0,0)
  for(const x of [47,721])for(let y=0;y<h;y+=64){
   c.fillStyle=relief?'rgba(0,0,0,.55)':'rgba(24,9,5,.8)';c.fillRect(x-6,y,12,64)
   c.fillStyle=relief?'#d8d8d8':'#4a2618';c.beginPath();c.roundRect(x-4,y+9,8,46,4);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.6,roughness:.24,envMapIntensity:.7,side:T.DoubleSide})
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

/** Dauphine hands: a ridge along the middle, a blunt end and a cut-off tail. */
function hands(dial:T.Group){
 for(const [angle,length,w,z,hub] of [[55.5,9.8,.83,.62,1.22],[-54,15.4,.88,1.06,1.02]]){
  const hand=groupAt(dial,0,0,z,angle*pi/180)
  cut(hand,face=>{
   for(const sign of [-1,1]){
    const at=(x:number,y:number,h=.06):Point=>[sign*x,y,h]
    const tail=at(.27,-2.9),shoulder=at(w,-.1),tip=at(.17,length-.22)
    const ridge=at(0,0,.36),heel=at(0,-2.7,.2),nose=at(0,length-.5,.2),point=at(0,length)
    face(at(0,-2.9),tail,heel);face(tail,shoulder,ridge,heel)
    face(shoulder,tip,nose,ridge);face(tip,point,nose)
    // Upright edges.
    for(const [a,b] of [[at(0,-2.9),tail],[tail,shoulder],[shoulder,tip],[tip,point]])
     face(a,b,[b[0],b[1],0],[a[0],a[1],0])
   }
  })
  coin(hand,gold,hub,.02,.1)
 }
 coin(dial,MAT.steel,.2,1.43,.05);coin(dial,MAT.darkVoid,.07,1.485,.005)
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
 put(sub,polar([[.6,0],[.6,.1],[.54,.17],[.24,.18],[.2,.13],[.12,.13],[0,.2]]),gold)
 markers(dial)
 hands(dial)
 put(root,polar([[17.3,6.7],[17.26,7.3],[17.17,7.44],[17,7.52],[12,7.8],[6,8.01],[0,8.08]]),MAT.crystal).renderOrder=1
 return root
}

export const models:Models={
 'patek-calatrava-6119r':calatrava
}
