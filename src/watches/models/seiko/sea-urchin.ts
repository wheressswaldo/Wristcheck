import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {clasp as seikoSafety} from './samurai.ts'
import {movementPlate} from '../../brands/seiko-back.ts'
import {fitted,WEEKDAYS,windowTex} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {along,mask} from '../../dial-print.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {canvasTex,dialCanvas,MAT,once,sharedStd} from '../../materials.ts'
import {SHIELD} from '../../print/snk793-print.ts'
import {NAME,TEN,TWENTY,THIRTY,FORTY,FIFTY} from '../../print/snzf17-print.ts'
import {fitBand} from '../../wrist.ts'

const pi=Math.PI,steel=MAT.steel,hand=MAT.steelHand,lume=MAT.lumeCyan
const edge=traced([[0,20.35],[4,20.04],[8,18.8],[12,17.3],[16,15.9],[20,14.65],[22.5,13.8],[23.8,11.2]])
const top=traced([[0,8.4],[10,8.35],[16,7.85],[20,6.8],[22,5.86],[23.8,4.5]])
const bottom=traced([[0,3.1],[10,3.05],[16,2.64],[20,1.8],[23.8,.65]])

const insert=once(()=>sharedStd({roughness:.4,metalness:.26,envMapIntensity:.4,map:dialCanvas(2048,20,c=>{
 c.fillStyle='#202127';c.fillRect(-20,-20,40,40)
 c.fillStyle='#f4f4f4'
 for(const path of [TEN,TWENTY,THIRTY,FORTY,FIFTY])c.fill(new Path2D(path),'evenodd')
 for(let i=0;i<60;i++){
  if(!i||i%10===5){
   const w=i?.52:1.73
   c.beginPath();c.moveTo(-w,-19.3);c.lineTo(w,-19.3);c.lineTo(i?.15:.33,-15.85);c.lineTo(i?-.15:-.33,-15.85);c.fill()
  }else if(i<15&&Math.abs(i-10)>1)c.fillRect(-.16,-18.25,.32,2.39)
  c.rotate(tau/60)
 }
})}))

function body(root:T.Group){
 buildLugs(root,{inner:11.04,length:23.8,clip:18.55,edge,top,bottom,
  guard:squareGuard(edge,22.05,3,4.6,9,1.25),bevel:.19,tip:.48,rake:1.05,fall:.12,face:MAT.steelSatin,flank:steel})
 put(root,polar([[15,8.6],[19.3,8.54],[19.55,8.25],[19.55,3.6],[18.8,3],[16.1,1.74],[14,1.65]]),steel)
 flutedCrown(root,{x:19.83,z:5.9,radius:2.6,length:3.52,flutes:14,cut:.34,dome:.53,body:steel})
 // Deep scallops stop just below the smooth lip of the insert.
 put(root,polar([[18.9,11.55],[20.34,11.3],[20.34,8.97],[20,8.7],[18.65,8.55]],40,.39,800,.78),steel)
 put(root,polar([[15.25,9],[15.25,11.91],[15.47,12.04],[19.22,11.84],[19.54,11.64],[19.64,11.2],[19.64,10.95]]),steel)
 const ring=polar([[15.47,12.08],[19.19,11.89]]),{position:p,uv}=ring.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/40,.5+p.getY(i)/40)
 put(root,ring,insert())
 put(root,polar([[15.25,11.5],[15.25,12.23],[15,12.5],[0,12.5]]),MAT.crystal).renderOrder=1
}

const heel=sharedStd({color:0x343435,metalness:1,roughness:.15})
const black=sharedStd({color:0x0b0c0f,roughness:.6})
const dial=once(()=>sharedStd({roughness:.78,envMapIntensity:.22,map:dialCanvas(2048,13.2,c=>{
 c.fillStyle='#090a0d';c.fillRect(-14,-14,28,28)
 c.fillStyle='#babbbb'
 c.fill(new Path2D(NAME),'evenodd')
 const font='bold 200px Arial'
 fitted(c,'WATER',[-5.79,-2.13],5.96,.72,font)
 fitted(c,'100M',[-1.92,2.02],5.96,.8,font)
 fitted(c,'RESIST',[2.24,5.95],5.96,.72,font)
 fitted(c,'AUTOMATIC',[-2.57,2.67],6.96,.55,font)
 fitted(c,'23 JEWELS',[-2.57,2.67],7.86,.55,font)
 c.save();c.translate(0,.04);c.scale(1.02,1.07);c.fill(new Path2D(SHIELD),'evenodd');c.restore()
 fitted(c,'SPORTS',[-2.7,2.7],-2.93,.71,'italic bold 200px Arial')
})}))
const wheel=once(()=>sharedStd({roughness:.65,map:windowTex(6.9,2.07,{weekday:0,date:5},(c,roll)=>{
 c.fillStyle='#101114';c.fillRect(-4,-2,8,4)
 roll('weekday',[-3.45,-1.04,4.09,2.08],v=>{
  c.fillStyle=v===0?'#e25638':v===6?'#459ad4':'#eee'
  fitted(c,WEEKDAYS[v],[-3,-.04],.69,1.4,'bold 200px Arial','SUN')
 })
 c.fillStyle='#eee'
 roll('date',[.64,-1.04,2.81,2.08],v=>fitted(c,String(v),v>9?[.76,3.3]:[1.15,2.98],.68,1.36,'200px Arial',v>9?'15':'5'))
})}))

function face(p:T.Group){
 put(p,new T.CircleGeometry(13.2,192),dial())
 put(p,polar([[13.08,.025],[15.27,2.84]]),black)
 const ink=sharedStd({color:0xd4d6d6,roughness:.62})
 for(let i=0;i<60;i++){
  const g=groupAt(p,0,0,0,-i*tau/60)
  box(g,ink,0,13.93,1.13,i%5?.26:.79,2.57,.04).rotation.x=.914
  if(i%5||i===15)continue
  if(i===0){
   slab(g,mirror([[.97,8.66],[1.94,12.55]]),hand,.02,.24,.06)
   for(const s of [-1,1])slab(g,[[.13*s,8.89],[.77*s,8.89],[1.62*s,12.28],[.13*s,12.28]],lume,.26,.06,.025)
  }else if(i%15===0){
   box(g,hand,0,10.56,.16,1.85,3.94,.32,.11)
   box(g,lume,0,10.56,.32,1.42,3.54,.1,.045)
  }else{
   coin(g,hand,1.26,0,.26,0,10.67)
   coin(g,lume,1.06,.26,.08,0,10.67)
  }
 }
 const frame=(w:number,h:number,r:number):Pair[]=>{
  const shape=new T.Shape()
  for(let i=0;i<4;i++){
   const a=i*pi/2
   shape.absarc(i===0||i===3?w-r:r-w,i<2?h-r:r-h,r,a,a+pi/2)
  }
  return shape.getPoints(8).map(({x,y})=>[x,y])
 }
 put(p,shapeWithHoles(frame(4.02,1.54,.82),[frame(3.64,1.14,.33)],.2,.11),hand,8.28,0,.12)
 box(p,black,8.28,0,.12,7.54,2.65,.08,.04)
 put(p,new T.PlaneGeometry(6.9,2.07),wheel(),8.28,0,.18)
 const blade=(name:'hour'|'minute',angle:number,z:number,outer:Pair[],fill:Pair[])=>{
  const h=handAt(p,name,z,angle*pi/180)
  // Polished heels reflect the dark studio. The raised edges around the lume catch light.
  const [w]=outer[1]
  slab(h,mirror([outer[0],outer[1],[w,1.16]]),heel,0,.13,.025)
  // A narrow steel chevron divides the two luminous panels on the hour hand.
  const holes=name==='hour'?[mirror([[0,4.93],[.96,4.43],fill[0]]),mirror([[0,5.09],[.96,4.59],...fill.slice(1)])]:[mirror(fill)]
  put(h,shapeWithHoles(mirror([[w,1.16],...outer.slice(2)]),holes,.13,.025),hand)
  for(const hole of holes)slab(h,hole,lume,.04,.095,.012)
 }
 blade('hour',54.5,.57,[[0,-2.6],[1.23,-1.3],[1.23,6.2],[0,8.33]],[[.96,1.58],[.96,6.14],[0,7.77]])
 blade('minute',-50.8,.99,[[0,-3.85],[.86,-2.15],[.86,10.14],[0,12.47]],[[.64,1.52],[.64,10.1],[0,11.76]])
 const s=handAt(p,'seconds',1.49,108.4*pi/180)
 slab(s,mirror([[.16,-6.1],[.07,12.36]]),hand,0,.08,.02)
 coin(s,hand,.92,0,.12,0,-6.05);coin(s,lume,.77,.12,.05,0,-6.05)
 coin(p,MAT.steelSatin,.78,.32,1.37);coin(p,MAT.steelSatin,.23,1.69,.06)
}

const GLASS=12.4
const rotorMat=sharedStd({color:0x9b9da0,metalness:.55,roughness:.42,envMapIntensity:.7})
let movement:Record<'plate'|'rotor'|'glass',T.Material>|undefined
const paintMovement=()=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/13.4,512/13.4)
  movementPlate(c)
 })}),
 rotor:sharedStd({color:0x2a2b2d,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'TWENTY-THREE JEWELS',-66,66,6.35,'600 .84px Arial, Helvetica, sans-serif')
  along(c,'SEIKO TIME CORP  7S36C',-72,72,8.0,'600 .88px Arial, Helvetica, sans-serif')
 })}),
 glass:sharedStd({color:0x1b1c1e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'SEIKO',-26,26,10.35,'700 1.85px "Times New Roman", Tinos, serif')
  const font='600 .82px Arial, Helvetica, sans-serif'
  along(c,'WATER RESISTANT 10 BAR',38,128,10.55,font)
  along(c,'STAINLESS STEEL',140,210,10.55,font)
  along(c,'7S36-03C0',245,305,10.55,font)
 })})
})

function seeThrough(root:T.Object3D){
 // Polished stainless steel screw-down caseback ring.
 put(root,polar(([[16.4,1.95],[16.1,1.72],[15.2,1.5],[14.25,.25],[13.95,.03],[12.85,0],[GLASS+.1,.12],[GLASS+.1,1.4]] as Pair[]).reverse()),MAT.steel)
 movement??=paintMovement()
 const back=groupAt(root,0,0,1.4);back.rotation.y=pi
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  put(at,new T.PlaneGeometry(2.15,.58).rotateX(-1.05),MAT.darkVoid,0,14.55,.88)
 }
 put(back,new T.CircleGeometry(GLASS+.12,96),movement.plate)
 const half=new T.Shape();half.absarc(0,0,10.8,pi*1.02,-pi*.02);half.lineTo(3.7,.8);half.absarc(0,0,3.75,.22,pi-.22);half.closePath()
 for(const side of [-1,1]){
  const slot=new T.Path()
  slot.absarc(0,0,5.5,-pi/2+side*.43-.32,-pi/2+side*.43+.32)
  slot.absarc(0,0,4.6,-pi/2+side*.43+.32,-pi/2+side*.43-.32,true)
  slot.closePath();half.holes.push(slot)
 }
 put(back,new T.ExtrudeGeometry(half,{depth:.28,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:64}),rotorMat,0,0,.12)
 put(back,new T.PlaneGeometry(2*GLASS,2*GLASS).rotateZ(pi),movement.rotor,0,0,.46).castShadow=false
 coin(back,MAT.steel,1.35,.44,.12);coin(back,MAT.darkVoid,.98,.56,.01);coin(back,MAT.steel,.68,.56,.06)
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.26).renderOrder=1
 put(back,new T.PlaneGeometry(2*GLASS,2*GLASS).rotateZ(pi),movement.glass,0,0,1.24).castShadow=false
}

function seaUrchin(a:number,b:number){
 const root=new T.Group()
 body(root)
 seeThrough(root)
 face(groupAt(root,0,0,8.7))
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{
  top:y=>top(Math.abs(y))-.24,startY:23.65,startZ:2.64,width:21.9,claspWidth:20,from:15.8,bend:19.55
 },seikoSafety,false,{pitch:9.3,centreShare:.516}))
 return root
}
export const models:Models={
 'seiko-snzf17':seaUrchin
}
