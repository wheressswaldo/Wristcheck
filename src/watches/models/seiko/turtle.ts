import * as T from 'three'
import {caseSkin,curve,dialCode,diverBezel,diverDial,minuteInsert,seikoMark} from '../../brands/seiko-diver.ts'
import type {DiverDial} from '../../brands/seiko-diver.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,polar,put,slab} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {NAME,PRINT} from '../../print/turtle-print.ts'
import {blackResin,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,abs,cos,sin,max,min}=Math
const {smoothstep,clamp}=T.MathUtils
const ground='#161719',radius=13.55
let face:T.Material,insert:T.Material,signature:T.Material,stamp:T.Material

function print(c:CanvasRenderingContext2D){
 c.fillStyle=ground;c.fillRect(-14,-14,28,28)
 c.fillStyle='#f1f3f2'
 for(const path of [NAME,PRINT])c.fill(new Path2D(path),'evenodd')
 dialCode(c,[...'MOV’T JAPAN 4R36-04T0 R 2'].map((letter,i)=>[letter,(i-12)*.319]),13.04)
}

function markers(p:T.Object3D){
 const rim=MAT.steelHand,lume=MAT.creamLume
 for(let i=1;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(i%3){
   coin(at,rim,1.32,0,.18,0,11.1)
   coin(at,lume,1.17,.18,.1,0,11.1)
  }else if(i===3){
   box(at,rim,0,12.55,.1,2.28,1.12,.2,.06)
   box(at,lume,0,12.55,.23,1.82,.68,.09,.035)
  }else{
   box(at,rim,0,7.87,.08,.22,2,.15)
   slab(at,[[-.81,8.65],[.81,8.65],[1.23,12.36],[-1.23,12.36]],rim,.07,.12,.07)
   slab(at,[[-.69,8.79],[.69,8.79],[1.07,12.21],[-1.07,12.21]],lume,.2,.08,.05)
  }
 }
 // The sword extends below the split index at twelve.
 slab(p,[[-.08,6.84],[.08,6.84],[.08,7.62],[.43,8.22],[1.26,8.44],[-1.26,8.44],[-.43,8.22],[-.08,7.62]],rim,.05,.1)
 for(const s of [-1,1]){
  const wedge=(d:number):Pair[]=>[[s*(.165+d),8.54+d],[s*(1.27-d),8.54+d],[s*(2.39-d),12.36-d],[s*(.165+d),12.36-d]]
  slab(p,wedge(0),rim,.07,.12,.06)
  slab(p,wedge(.15),lume,.2,.08,.05)
 }
}

const dial:DiverDial={
 ground,day:'WED',dayColor:'#141517',date:'2',seconds:sharedStd({color:0xdadddf,roughness:.42}),print,
 face:{radius,markers,material:()=>face??=sharedStd({map:dialCanvas(2048,radius,print),roughness:.72,envMapIntensity:.24}),
  track:{ring:[13.34,14.92],from:13.6,length:1.04,half:[.075,.22],ink:'#f0f0ee'},
  window:{x:[4.7,11.46],y:[-1.08,.95],lip:.22,split:8.68,day:[5.06,8.3],date:[9.24,11.02]}},
 hands:{
  hour:{angle:53.7,outline:[[0,-1.7],[.85,-1.1],[1,.85],[.68,1.43],[1.05,1.66],[1.12,6.84],[.12,7.64],[.1,8.82]],
   lume:[[.63,2.16],[.8,6.65],[.02,7.35]]},
  minute:{angle:-52.9,outline:[[0,-2.4],[1.25,-1.75],[1,2.9],[.61,3.7],[.61,7.96],[1.73,8.02],[.13,11.27],[.1,12.26]],
   lume:[[.77,1.25],[.77,2.92],[.39,3.65],[.39,8.22],[1.32,8.3],[.02,10.8]]},
  seconds:{angle:109,length:12.12,half:.095,counter:6.72,radius:1,lume:.78}
 }
}

function screwBack(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,polar([[0,0],[6.6,0],[6.82,-.12],[13.5,-.12],[14,-.3],[14.85,-1.08],[15.9,-1.26],[16.4,-1.92],[17.98,-2.24]]),MAT.steelSatin)
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,i*pi/3)
  box(at,MAT.steel,0,15.42,-1.09,2.05,1.22,.15,.06)
  box(at,MAT.steelHand,0,15.42,-1,1.72,.92,.07,.025)
 }
 stamp??=engraving(26,26,c=>{
  c.globalAlpha=.56
  c.font='600 1.06px Arial';c.textAlign='center';c.textBaseline='middle'
  const text="4R36-04Y0   MOVEMENT JAPAN   AIR DIVER'S 200m   STAINLESS STEEL   "
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate((i+.5)*2*pi/text.length);c.fillText(ch,0,-11.48);c.restore()
  }
  seikoMark(c,0,-9.15,7.8)
  c.save();c.translate(0,5.26);c.scale(1.3,1.3)
  c.beginPath();c.rect(-1.1,2.15,2.2,1.91);c.clip();c.fill(new Path2D(PRINT),'evenodd');c.restore()
  c.lineWidth=.2;c.lineCap='round'
  for(let i=0;i<4;i++){
   c.save();c.scale(1-i*.12,1-i*.12)
   c.stroke(new Path2D('M-5 3 C-3 1 -3 -5 1 -5 C5 -5 5 -.5 3 0 Q1.6 .2 1.6 -1.5'))
   c.restore()
   c.save();c.translate(0,i*.7)
   c.stroke(new Path2D('M-4 2.4 Q-2 .6 1 1.72 T5 1.55'));c.restore()
  }
 })
 put(back,new T.PlaneGeometry(26,26),stamp,0,0,.018)
}

function cushion(root:T.Group){
 const angle=23*pi/180
 const upper:Pair[]=[[11.04,23.85],[12.3,23.54],[13.8,22.66],[16.05,20.2],[18.63,16],[20.56,11.4],[21.92,6.4],[22.5,0]]
 const lower=upper.map(([x,y]):Pair=>[x,-y]).reverse()
 // Cut the recess across the crown axis, leaving the broad shoulders of the cushion.
 const recess:Pair[]=[[22.04,-5.72],[20.1,-4.92],[18.55,-4.25],[16,-10.36],[19.93,-11.85]]
 for(const side of [1,-1] as const){
  const edge=side===1?[...curve([...upper,recess[0]],75),...recess.slice(1,4),...curve([recess[4],[19.65,-13.25],...lower.slice(3)],55)]:curve([...upper,...lower.slice(1)],140)
  caseSkin(root,side,edge,{inner:11.04,length:23.85,clip:17.7,flank:()=>22.5,
   deck:y=>7.78-3.95*(abs(y)/23.85)**3.5,foot:y=>2.16-1.42*(y/23.85)**2,
   steep:(x,y)=>abs(x*sin(angle)+y*cos(angle))<3.7})
  // Locate each drilled end on the sloping, rounded flank.
  for(const y of [-21.36,21.36]){
   const ray=new T.Raycaster(new T.Vector3(25*side,y,2.65),new T.Vector3(-side,0,0))
   const hit=ray.intersectObjects(root.children,false)[0]
   const normal=hit.face!.normal
   const bore=put(root,new T.CircleGeometry(.56,32),MAT.darkVoid)
   bore.position.copy(hit.point).addScaledVector(normal,.025)
   bore.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
  }
  put(root,new T.CylinderGeometry(.76,.76,22.3,24).rotateZ(pi/2),MAT.steel,0,side*21.36,2.65)
 }
 put(root,polar([[14,7.95],[19.8,7.95],[19.84,7.55],[18.72,6.96],[18.72,2.65],[17.8,2.08]]),MAT.steel)
 screwBack(root)
 flutedCrown(groupAt(root,0,0,0,-angle),{x:19.2,z:5,radius:3.12,length:6.86,neckLen:1.68,flutes:44,cut:.2,dome:.48,body:MAT.steel})
}

function hole(){
 const shape=new T.Shape()
 for(let i=0;i<4;i++){
  const a=i*pi/2
  shape.absarc(i===0||i===3?1.06:-1.06,i<2?.56:-.56,.42,a,a+pi/2,false)
 }
 return new T.ShapeGeometry(shape,6)
}

function buckle(inner:number){
 const s=new T.Shape(),out=inner+2.5
 s.moveTo(-inner,-5);s.lineTo(-out,-5);s.lineTo(-out,6.4)
 s.quadraticCurveTo(-out,9.3,-inner,9.7);s.quadraticCurveTo(0,12,inner,9.7)
 s.quadraticCurveTo(out,9.3,out,6.4);s.lineTo(out,-5);s.lineTo(inner,-5)
 s.lineTo(inner,4);s.quadraticCurveTo(inner,5,inner-1,5.2)
 s.quadraticCurveTo(0,6.9,1-inner,5.2);s.quadraticCurveTo(-inner,5,-inner,4);s.closePath()
 return s
}

function silicone(band:T.Object3D,a:number,b:number){
 const bend=wristCurve(a,b,21.36,2.65,1.85)
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,14.85,3.64),new T.Vector3(0,18.4,3.04),...bend.points]))
 const wave=(s:number)=>s<7.5||s>31.5?0:(1-cos((s-7.5)*pi/4))/2
 signature??=engraving(9,2.2,c=>seikoMark(c,0,0,8.5))
 const offset=clamp(path.length-34,14,22)
 buildStrap(band,{path,width:22,buckleWidth:20,thick:3,material:blackResin(),tail:clamp(path.length-31,25,44),
  resin:{half:s=>s<9.1?10.99:12.13-2.13*smoothstep(s,9,54),
   relief:(_,s)=>2.85*wave(s)-1.45*smoothstep(s,7.5,10)*(1-smoothstep(s,26,31)),
   hollow:(_,s)=>1.89*wave(s),steps:[9.1],edge:.64},
  holes:{pitch:6.6,before:max(1,min(4,Math.floor((path.length-30)/6.6))),after:4,shape:hole},
  keepers:[{at:offset,length:10,thick:.82}],
  buckle:{metal:MAT.steelSatin,loop:MAT.steelSatin,square:true,bow:()=>0,frame:{shape:buckle,reach:6.8},bar:4.4,depth:2.25,mark:{material:signature,w:9,h:2.2,y:8.45}}
 })
 // The signed loop slides with the tail. Its engraving follows the same station.
 const middle=path.length-offset
 const mark=grid(16,6,(u,v)=>{
  const {y,z}=path.above(middle+(v-.5)*2.2,4.62+.82*.8+.025)
  return [(u-.5)*9,y,z]
 })
 mark.setAttribute('station',new T.Float32BufferAttribute(new Array(mark.attributes.position.count).fill(middle),1))
 put(band.getObjectByName('band-12')!,mark,signature).userData.keeper={at:middle,length:10}
}

function turtle(a:number,b:number){
 const watch=new T.Group()
 cushion(watch)
 const head=groupAt(watch,0,0,.15)
 head.scale.set(1.027,1.027,1)
 diverBezel(head,insert??=minuteInsert('#090a0b','#e2e5e5'))
 diverDial(head,dial)
 fitBand(watch,a,b,silicone)
 return watch
}

export const models:Models={
 'seiko-srpe93':turtle
}
