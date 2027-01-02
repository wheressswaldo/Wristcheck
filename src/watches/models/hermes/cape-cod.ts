import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,polar,put,shapeWithHoles} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {canvasTex,MAT,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {TOP,LEFT,RIGHT,LOW,NAME,SWISS,CREST} from '../../print/cape-cod-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos,abs,sign}=Math
const steel=metal('steel','polish'),satin=metal('steel','satin'),dialZ=4.6

function square(r:number,corner:number){
 const pts:Pair[]=[]
 for(let i=0;i<4;i++)for(let j=0;j<=12;j++){
  const a=(i+j/12)*pi/2
  pts.push([(i===0||i===3?r-corner:corner-r)+corner*cos(a),(i<2?r-corner:corner-r)+corner*sin(a)])
 }
 return pts
}

function face(){
 return sharedStd({roughness:.45,metalness:.06,envMapIntensity:.42,map:canvasTex(1536,1536,c=>{
  c.translate(768,768);c.scale(90,90)
  const g=c.createLinearGradient(-4,-8,4,8)
  g.addColorStop(0,'#fffefa');g.addColorStop(1,'#eeeae5')
  c.fillStyle=g;c.fillRect(-9,-9,18,18)
  const figures=new Path2D(TOP+LEFT+RIGHT+LOW)
  c.save();c.clip(figures,'evenodd')
  c.fillStyle='#bbbcc0';c.fillRect(-8,-8,16,16)
  c.fillStyle='#dbdcde'
  for(let i=-100;i<=100;i++)c.fillRect(i*.08,-8,.038,16)
  c.strokeStyle='#29282a';c.lineJoin='round';c.lineWidth=.15;c.stroke(figures);c.restore()
  c.fillStyle='#292626';c.fill(new Path2D(NAME+SWISS),'evenodd')
 })})
}

function calfskin(lining=false){
 const height=lining?512:4096
 const map=canvasTex(512,height,c=>{
  const rand=seeded(1991)
  c.fillStyle=lining?'#bb784e':'#a5693e';c.fillRect(0,0,512,height)
  for(let i=0;i<height*64;i++){
   c.fillStyle=rand()<.5?'#441c0a29':'#ffddad29'
   c.fillRect(rand()*512,rand()*height,1+rand()*3,2)
  }
  if(!lining){
   c.fillStyle='#582b1b';c.fillRect(0,0,11,height);c.fillRect(501,0,11,height)
  }
  for(const x of [52,460]){
   c.fillStyle='#56251166';c.fillRect(x-6,0,12,lining?height:height-195)
   for(let y=0;y<(lining?height:height-195);y+=85){
    c.fillStyle='#542918';c.beginPath();c.arc(x,y+10,9,0,2*pi);c.fill()
    c.strokeStyle='#fbe7cb';c.lineWidth=17;c.lineCap='round'
    c.beginPath();c.moveTo(x-6,y+14);c.lineTo(x+6,y+71);c.stroke()
   }
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.63,envMapIntensity:.4,side:T.DoubleSide})
}

function finishes(){
 return {
  dial:face(),material:calfskin(),lining:calfskin(true),
  mark:engraving(8,1.8,c=>{c.textAlign='center';c.font='bold 1.55px Georgia';c.fillText('HERMÈS',0,.55)}),
  back:engraving(14,14,c=>{
   c.save();c.scale(.039,.033);c.translate(-181,-222)
   c.lineWidth=2.35;c.lineJoin='round';c.stroke(new Path2D(CREST))
   c.font='bold 108px Georgia';c.textAlign='center';c.strokeText('H',181,307,69)
   c.restore();c.lineWidth=.065
   for(let i=0;i<144;i++){
    c.rotate(pi/72);c.beginPath();c.moveTo(0,5.97);c.lineTo(0,6.68);c.stroke()
   }
  })
 }
}
let finish:ReturnType<typeof finishes>|undefined

// The tongue rests on the middle bar, leaving the signed bar clear.
function buckle(inner:number){
 const outer=inner+1.65,s=new T.Shape()
 s.moveTo(-inner,-4.6);s.quadraticCurveTo(-outer,-6,-outer,-4)
 s.lineTo(-outer,4.8);s.quadraticCurveTo(-outer,8.3,4-outer,8.3)
 s.lineTo(outer-4,8.3);s.quadraticCurveTo(outer,8.3,outer,4.8)
 s.lineTo(outer,-4);s.quadraticCurveTo(outer,-6,inner,-4.6)
 s.lineTo(inner,1.25);s.lineTo(-inner,1.25);s.closePath()
 const hole=new T.Path()
 hole.moveTo(-inner,2.85);hole.lineTo(inner,2.85);hole.lineTo(inner,3.6)
 hole.quadraticCurveTo(inner,5.95,inner-2.5,5.95);hole.lineTo(2.5-inner,5.95)
 hole.quadraticCurveTo(-inner,5.95,-inner,3.6);hole.closePath()
 s.holes.push(hole)
 return s
}

function capeCod(a:number,b:number){
 const root=new T.Group(),{dial,material,lining,mark,back}=finish??=finishes()
 // Each half of the anchor chain curls around both ends of the spring bars.
 for(const side of [-1,1]){
  put(root,grid(64,128,(u,v)=>{
   const t=2*v-1,angle=Math.max(0,abs(t)-.5)*pi,section=-side*u*2*pi
   const r=3.52-.41*(1-cos(angle))+(1.06+.41*(1-cos(angle)))*cos(section),drop=1-cos(angle)
   return [side*(6.92+r*cos(angle)),sign(t)*(10.92*Math.min(1,2*abs(t))+r*sin(angle)),
    3.13-.72*drop+(2.65-1.36*drop-.42*t*t)*sin(section)]
  }),steel)
  coin(root,steel,.55,1.14,.94,side*5.26,side*13.65)
  coin(root,satin,.64,1.1,.19,side*5.26,side*13.65)
  box(root,steel,0,side*11.82,2.96,3.14,4.72,4.18,.81)
  box(root,steel,0,side*13.65,2.8,17.6,.86,.86,.42)
 }
 box(root,steel,0,0,2.42,20.3,21.94,3.95,1.3)
 // Rounded shoulders blend the square opening into the crossbars.
 const rim=[[11.01,3.58],[10.99,4.12],[10.85,4.57],[10.55,4.98],[10.12,5.3],[9.52,5.52],[8.61,5.69],[8.21,5.66],[8.03,5.53],[7.9,5.33],[7.88,4.53]]
 const rings=rim.map(([r])=>square(r,1.05+(r-8)*.24).map(([x,y])=>[x*(r>9? (9+(r-9)*.57)/r : 1),y]))
 put(root,grid(52,rim.length-1,(u,v)=>{
  const j=Math.round(v*(rim.length-1)),[x,y]=rings[j][Math.round(52*u)%52]
  return [x,y,rim[j][1]]
 }),steel)
 put(root,new T.PlaneGeometry(17.067,17.067),dial,0,0,dialZ)
 put(root,shapeWithHoles(square(8.39,1),[],.26,.06),MAT.crystal,0,0,5.68).renderOrder=1
 const crown=flutedCrown(root,{x:11.26,z:3.08,radius:1.39,length:1.86,neckLen:.19,flutes:32,cut:.16,dome:.34,body:steel})
 put(crown,polar([[0,2.09],[.56,2.09],[.59,2.14],[.67,2.12],[.81,2.03],[.94,1.86],[.99,1.75]]),steel)
 for(const x of [-.25,.25])box(crown,satin,x,0,2.1,.11,.77,.05)
 box(crown,satin,0,0,2.11,.56,.1,.05)
 const plate=groupAt(root,0,0,0)
 plate.rotation.y=pi
 box(plate,satin,0,0,-.49,18.95,20.83,.98,.23)
 put(plate,new T.PlaneGeometry(14,14),back,0,0,.006)
 for(const x of [-8.3,8.3])for(const y of [-9.18,9.18]){
  coin(plate,MAT.darkVoid,.54,-.06,.063,x,y)
  coin(plate,steel,.48,-.05,.056,x,y)
  box(plate,MAT.darkVoid,x,y,.009,.89,.092,.014).rotation.z=sign(x*y)*.88
 }
 for(const [name,z,angle,end,start,width] of [['hour',.24,60,4.33,1.13,.55],['minute',.48,-44,6.54,1.56,.48]] as const){
  const h=handAt(root,name,dialZ+z,angle*pi/180)
  box(h,steel,0,start/2,0,.18,start+.4,.16,.07)
  const blade=put(h,new T.CapsuleGeometry(width/2,end-start-width,8,32),steel,0,(end+start)/2,0)
  blade.scale.z=.19/width
  coin(h,steel,.85,-.09,.21)
 }
 coin(root,satin,.66,5.2,.09)
 coin(root,steel,.25,5.29,.13)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,13.65,2.8,1.3)),width:13.85,buckleWidth:12,thick:2.38,padding:.22,
  rolled:true,material,lining,buckle:{metal:steel,bow:()=>0,bar:2.35,depth:1.48,
   frame:{shape:buckle,reach:2.12,rim:.46,sink:y=>.07*Math.max(0,-y)**2},mark:{material:mark,w:8,h:1.8,y:7}}
 }))
 return root
}

export const models:Models={
 'hermes-cape-cod':capeCod
}
