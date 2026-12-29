import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {movementPlate} from '../../brands/seiko-back.ts'
import {seikoMark} from '../../brands/seiko-diver.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {along,mask} from '../../dial-print.ts'
import {box,coin,facets,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {canvasTex,dialCanvas,MAT,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {LETTERS,LOGO} from '../../print/sarb033-print.ts'
import {fitBand} from '../../wrist.ts'

const pi=Math.PI,steel=metal('steel','polish'),satin=metal('steel','satin'),bright=metal('steel','hand')
const dial=sharedStd({roughness:.88,envMapIntensity:.09,map:dialCanvas(2048,15.3,c=>{
 c.fillStyle='#040709';c.fillRect(-16,-16,32,32)
 c.fillStyle='#eeeeea'
 c.fill(new Path2D(LETTERS),'evenodd')
 for(let i=0;i<300;i++){
  c.fillRect(i%5?-.044:-.071,-14.83,i%5?.088:.142,i%5?.46:.76)
  c.rotate(pi/150)
 }
 c.font='.42px Arial';c.textAlign='center'
 for(const [s,angle] of [['JAPAN 6R15',-.26],['-00T0 R 2',.28]] as const){
  c.save();c.rotate(-angle)
  for(const [i,ch] of [...s].entries()){
   c.save();c.rotate((s.length/2-i)*.023);c.fillText(ch,0,13.88);c.restore()
  }
  c.restore()
 }
})})
const logo=sharedStd({metalness:.65,roughness:.22,transparent:true,alphaMap:mask(1024,8,c=>{
 c.translate(0,7.06);c.fill(new Path2D(LOGO),'evenodd')
})})
const date=sharedStd({map:calendarTex(256,256,{date:6},(c,roll)=>{
 c.fillStyle='#08090a';c.fillRect(0,0,256,256)
 c.fillStyle=c.strokeStyle='white'
 roll('date',[0,0,256,256],value=>figures(c,value,{x:128,y:132,height:166,pen:20,one:166,two:208,gap:18}))
})})

function furniture(p:T.Group){
 put(p,new T.CircleGeometry(15.3,256),dial).receiveShadow=true
 put(p,new T.PlaneGeometry(8,8),logo,0,7.06,.18).castShadow=false
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   box(at,MAT.lumeGreen,0,13.36,.12,.36,.64,.2)
   continue
  }
  box(at,steel,0,11.88,.17,i?1:2,3.51,.31,.09)
  box(at,MAT.lumeGreen,0,10.36,.36,i?.91:1.9,.46,.1)
  for(const x of i?[0]:[-.49,.49]){
   box(at,bright,x,12.11,.38,.83,2.99,.24,.11)
   for(const side of [-1,1]){
    const cut:Point[]=[[x,10.64,.57],[x+side*.37,10.64,.49],[x+side*.37,13.58,.49],[x,13.58,.57]]
    facets(at,[side>0?cut:cut.reverse()],steel)
   }
  }
 }
 box(p,steel,10.47,0,.17,3.73,3.08,.31,.19)
 box(p,bright,10.47,0,.34,3.25,2.67,.09,.04)
 put(p,new T.PlaneGeometry(2.91,2.24),date,10.47,0,.4)
}

function hands(p:T.Group){
 function blade(name:'hour'|'minute',angle:number,z:number,length:number,w:number,end:number){
  const h=handAt(p,name,z,angle*pi/180)
  const edge=mirror([[.035,-3.46],[w,0],[.035,length]])
  const cell=mirror([[w*.38,1.88],[.077,end]])
  put(h,shapeWithHoles(edge,[cell],.12,.025),bright)
  slab(h,cell,MAT.lumeGreen,.01,.105,.006)
  // The two facets meet at a ridge and part around the luminous insert.
  for(const side of [-1,1]){
   const tip:Point=[0,length,.15],heel:Point=[0,-3.46,.15],corner:Point=[side*w,0,.15]
   const mid:Point=[0,0,.255],base:Point=[0,1.8,.23],inner:Point=[side*(w*.38+.03),1.83,.19],endCut:Point=[side*.11,end+.04,.18]
   const faces:Point[][]=[[heel,corner,mid],[mid,corner,inner,base],[corner,tip,endCut,inner],[endCut,tip,[0,end+.05,.21]]]
   facets(h,side>0?faces:faces.map(face=>face.reverse()),steel)
  }
  coin(h,steel,.78,0,.18)
 }
 blade('hour',55.5,.69,9,1.13,6.07)
 blade('minute',-51,1,13.74,.95,7.9)
 const s=handAt(p,'seconds',1.38,108*pi/180)
 slab(s,mirror([[.126,-2.88],[.048,14.35]]),bright,0,.08,.008)
 const diamond=(w:number,l:number):Pair[]=>[[0,-4.08-l],[w,-4.08],[0,-4.08+l],[-w,-4.08]]
 put(s,shapeWithHoles(diamond(.64,1.5),[diamond(.37,.96)],.08,.009),bright)
 coin(s,steel,.56,0,.14);coin(s,bright,.28,.14,.1);coin(s,MAT.darkVoid,.112,.24,.01)
}

const stamp=engraving(13,4,c=>{c.fillStyle=c.strokeStyle='#868789';seikoMark(c,0,0,11.6)})
const clasp:ClaspStyle={half:12.2,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.3,end=12.5
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.6,low,face:satin,edge:steel,bevel:.32})
 cover.decal(stamp,13,4,.4,top+.6)
 cover.pushers(.4,(top+low)/2,w+.1,[.9,5.6,1.5],steel)
 cover.done()
 fold(space,[5,1.3],[-11,.9],[11,.5])
}}

const ring=(points:Pair[])=>polar([...points].reverse())
const GLASS=10.9
let movement:Record<'plate'|'print'|'ring',T.Material>|undefined
const notch=sharedStd({color:0x707274,metalness:.6,roughness:.45,envMapIntensity:.6})
const rotor=sharedStd({color:0xa3a5a8,metalness:.55,roughness:.4,envMapIntensity:.75})
const paintBack=()=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/13.4,512/13.4);movementPlate(c)
 })}),
 print:sharedStd({color:0x2b2c2e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  const lower=(text:string,from:number,to:number,r:number,font:string)=>{
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((l,i)=>{c.save();c.rotate(-T.MathUtils.lerp(from,to,(i+.5)/text.length)*pi/180);c.fillText(l,0,r);c.restore()})
  }
  lower('SEIKO TIME CORP.',-72,72,3.7,'600 .72px Arial, Helvetica, sans-serif')
  seikoMark(c,0,6.35,6)
  const font='600 .78px Arial, Helvetica, sans-serif'
  lower('6R15C',-82,-62,8.3,font);lower('TWENTY-THREE JEWELS',-42,42,8.3,font);lower('JAPAN',62,82,8.3,font)
  c.lineWidth=1.15;c.lineCap='round'
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*2.2,4.6);c.quadraticCurveTo(s*3.6,4.4,s*4.2,3.5);c.stroke()}
 })}),
 ring:engraving(30,30,c=>{
  const font='600 1.05px Arial, Helvetica, sans-serif'
  c.fillStyle='#d9dbdd'
  along(c,'MADE IN JAPAN',-24,28,12.35,font);along(c,'WATER RESISTANT 10BAR',38,112,12.35,font);along(c,'DIASHOCK 23 JEWELS',120,190,12.35,font)
  along(c,'000001',200,222,12.35,font);along(c,'ST.STEEL',240,266,12.35,font);along(c,'6R15-00C1',274,308,12.35,font)
  along(c,'A4',318,325,12.35,font)
 },0xe2e4e6)
})
function buildBack(root:T.Object3D){
 // A polished slope with six notches for the key, then a flat ring around the glass.
 put(root,ring([[17.65,2.5],[17.62,1.75],[17.3,1.35],[14.4,.12],[14,.02],[13.8,0],[11.15,0],[GLASS+.05,.1],[GLASS+.05,1.4]]),steel)
 movement??=paintBack()
 const turned=groupAt(root,0,0,1.4);turned.rotation.y=pi
 const back=groupAt(turned,0,0,0,pi/2)
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3),slot=groupAt(at,0,16.6,.38);slot.rotation.x=-.4
  put(slot,new T.PlaneGeometry(2,1.15),notch,0,0,.03)
  put(slot,new T.PlaneGeometry(2,.3),MAT.darkVoid,0,-.44,.04)
 }
 put(back,new T.CircleGeometry(GLASS+.1,96),movement.plate)
 const half=new T.Shape();half.absarc(0,0,9.75,pi*1.01,-pi*.01);half.lineTo(4.2,.5);half.absarc(0,0,4.25,.12,pi-.12);half.closePath()
 put(back,new T.ExtrudeGeometry(half,{depth:.3,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:64}),rotor,0,0,.12)
 const flat=()=>new T.PlaneGeometry(2*GLASS,2*GLASS)
 put(back,flat(),movement.print,0,0,.5).castShadow=false
 coin(back,steel,1.5,.48,.12);coin(back,MAT.darkVoid,1.1,.6,.01);coin(back,steel,.75,.6,.06)
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.3).renderOrder=1

 const label=put(back,new T.RingGeometry(11.2,13.75,128),movement.ring,0,0,1.42)
 label.castShadow=false
 const {position,uv}=label.geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/30,.5+position.getY(i)/30)
}

function sarb033(a:number,b:number){
 const root=new T.Group()
 buildBack(root)
 const top=(y:number)=>8.27-4.27*(Math.abs(y)/22.4)**2.75
 const edge=traced([[-4,18.8],[0,19.2],[3,18.97],[6,18.26],[10,16.9],[16,14.67],[21,12.85],[21.65,12.49],[22.4,10.41]])
 put(root,ring([[.1,2.05],[17.4,2.05],[18.6,2.68],[19.2,3.42],[19.2,6.5],[18.85,6.8],[18.33,7.01],[18.32,8.14],[.1,8.14]]),steel)
 buildLugs(root,{inner:10.04,length:22.4,edge,clip:17.92,top,bottom:y=>3.27-2.66*(y/22.4)**2,
  bevel:.24,tip:.45,fall:.15,face:satin,flank:steel,edgeFinish:steel})
 put(root,ring([[18.04,7.95],[18.1,8.85],[18.04,9.17],[17.82,9.45],[16.1,10.59],[15.84,10.66],[15.64,10.58],[15.64,8.1]]),steel)
 put(root,polar([[14.98,8.45],[15.11,9.42],[15.44,10.12],[15.7,10.13]]),steel)
 flutedCrown(root,{x:18.53,z:5.17,radius:3.12,length:3.24,flutes:32,cut:.22,dome:.42,body:steel})
 const cap=groupAt(root,21.79,0,5.17);cap.rotation.y=pi/2
 put(cap,new T.PlaneGeometry(4,4),initial)
 const p=groupAt(root,0,0,8.49)
 furniture(p);hands(p)
 put(root,polar([[0,11.2],[15.32,11.2],[15.62,10.96],[15.62,10.23],[0,10.23]]),MAT.crystal).renderOrder=1
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{top,startY:22.15,startZ:2.39,width:19.94,claspWidth:18,from:14.8},clasp))
 return root
}
const initial=engraving(4,4,c=>{
 c.textAlign='center';c.textBaseline='middle';c.font='bold 3.3px Georgia';c.fillText('S',0,.13)
})
export const models:Models={
 'seiko-sarb033':sarb033
}
