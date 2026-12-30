import * as T from 'three'
import {oyster} from '../bracelet-styles.ts'
import {oysterlock} from '../clasp.ts'
import {buildLugs,squareGuard,traced} from '../case.ts'
import {inscription} from '../dial-print.ts'
import {bezelLetter,printWide,wideNumber} from '../bezel-type.ts'
import {around,engravedInsert,plainRecess} from '../engraving.ts'
import type {Recess} from '../engraving.ts'
import {ridged} from '../day-date.ts'
import {box,chamfered,coin,flutes,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {cerachrom,metal} from '../metal.ts'
import {appliedCoronet,coronet,gasket,rolexRehaut,wordmarkAt} from '../brands/rolex.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math

// Case, dial and registers of the 126500LN, measured on the maker's pictures.
type Finish='panda'|'black'|'iceBlue'
const R=14.3,PRINT=14.6 // edge of the dial and of its print
const subR=4.49, innerR=3.34, subX=6.78, subY=.84, subY6=6.85
const registers=[[subX,subY,-1.22],[-subX,subY,1.45],[0,-subY6,.42]] as const
const LOOKS={
 panda:{ink:'#14161a',field:['#fcfdfd','#f2f4f5','#e4e7ea'],ring:'#0b0c0e',groove:'rgba(205,212,222,.34)',figure:'#f2f4f6',rim:'rgba(220,226,234,.45)',red:'#c41822'},
 black:{ink:'#fafafa',field:['#1b1c1f','#101114','#060709'],ring:'#c9ccd1',groove:'rgba(46,51,57,.20)',figure:'#08090b',rim:'rgba(240,244,248,.8)',red:'#ee2c33'},
 iceBlue:{ink:'#14161a',field:['#bfe2eb','#b5dae4','#abd0db'],ring:'#55290f',groove:'rgba(255,209,185,.10)',figure:'#f6f3ef',rim:'rgba(226,234,238,.9)',red:'#c41822'}
}

const dials=new Map<Finish,T.MeshStandardMaterial>()
function dialMaterial(finish:Finish){
 const cached=dials.get(finish)
 if(cached)return cached
 const {ink,field,ring,groove,figure,rim,red}=LOOKS[finish]
 const texture=canvasTex(2048,2048,c=>{
  c.translate(1024,1024); c.scale(1024/PRINT,1024/PRINT)

  // Satin ice blue catches the light in opposite fans, the lacquers do not.
  function ground(radius:number){
   const g=c.createRadialGradient(-radius*.2,-radius*.25,0,0,0,radius)
   field.forEach((color,i)=>g.addColorStop(i/2,color))
   c.fillStyle=g;c.beginPath();c.arc(0,0,radius,0,tau);c.fill()
   if(finish!=='iceBlue')return
   const fan=c.createConicGradient(-.35,0,0)
   for(let i=0;i<=8;i++)fan.addColorStop(i/8,i%2?'rgba(112,158,172,.34)':'rgba(236,250,253,.55)')
   c.fillStyle=fan;c.fill()
   c.lineWidth=.02
   for(let i=0;i<720;i++){
    const angle=i*2.39996
    c.strokeStyle=i%2?'rgba(255,255,255,.13)':'rgba(70,110,124,.11)'
    c.beginPath();c.moveTo(cos(angle)*radius*.1,sin(angle)*radius*.1);c.lineTo(cos(angle)*radius,sin(angle)*radius);c.stroke()
   }
  }
  ground(PRINT*1.42)

  // Five divisions to a second. The marks beside 6 o'clock make room for the letters.
  c.fillStyle=ink
  for(let i=0;i<300;i++){
   const low=Math.abs(i-150)
   if(low<2)continue
   c.save(); c.rotate(i*tau/300)
   if(i%25===0)c.fillRect(-.085,-13.94,.17,.36)
   else if(i%5===0)c.fillRect(-.035,-13.94,.07,low<=10?.47:1.02)
   else c.fillRect(-.04,-13.94,.08,.35)
   c.restore()
  }

  // Canvas Y points down, so the side registers sit at -subY.
  const subs:[number,number,string[],number,number][]=[
   [subX,-subY,['30','10','20'],30,5],
   [-subX,-subY,['12','3','6','9'],12,1],
   [0,subY6,['60','20','40'],12,1]
  ]
  for(const [sx,sy,labels,ticks,long] of subs){
   c.save(); c.translate(sx,sy)
   c.fillStyle=ring
   c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
   c.strokeStyle=groove; c.lineWidth=.035
   for(let r=innerR+.065;r<subR-.04;r+=.118){
    c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
   }
   c.strokeStyle=rim; c.lineWidth=.05
   for(const r of [subR-.03,innerR+.03]){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
   ground(innerR)
   c.fillStyle=figure
   for(let i=0;i<ticks;i++){
    if(i%(ticks/labels.length)===0)continue
    // Numerals of the minute counter also cover the marks beside them.
    if(ticks===30&&(i%10===1||i%10===9))continue
    c.save(); c.rotate(i*tau/ticks)
    if(i%long===0)c.fillRect(-.04,-4.34,.08,1)
    else c.fillRect(-.04,-4.1,.08,.48)
    c.restore()
   }
   labels.forEach((label,i)=>{
    const turn=i*tau/labels.length
    c.save(); c.rotate(turn); c.translate(0,-3.8)
    // Only the 6 of the hour counter stands upright.
    if(label==='6')c.rotate(pi)
    printWide(c,label,label[0]==='1'?25:45,label.length===1?1:label[0]==='1'?1.57:2.1,.79)
    c.restore()
   })
   c.restore()
  }

  // Outer sizes of the printed lines include the stroke.
  const line=(text:string,y:number,w:number,h:number,weight:number)=>{
   const stroke=h*weight/(100+weight)
   inscription(c,text,y,w-stroke,h-stroke,weight)
  }
  c.fillStyle=ink
  wordmarkAt(c,-8.73,5.25,.81)
  line('OYSTER PERPETUAL',-7.71,7.38,.585,16)
  line('SUPERLATIVE CHRONOMETER',-6.78,8.7,.55,15)
  line('OFFICIALLY CERTIFIED',-5.98,6.69,.55,15)
  line('COSMOGRAPH',-5.09,5.55,.585,16)
  coronet(c,0,13.7,.25)
  for(const side of [-1,1]){
   c.save();c.rotate(-side*.187);line(side<0?'SWISS':'MADE',13.08,2.13,.42,19);c.restore()
  }
  c.fillStyle=red
  ;[...'DAYTONA'].forEach((letter,i)=>{
   c.save();c.translate(0,subY6);c.rotate((i-3)*.1496);line(letter,-4.89,.56,.55,17);c.restore()
  })
 })
 const satin=finish==='iceBlue'
 const material=sharedStd({map:texture,side:T.DoubleSide,roughness:satin?.42:finish==='black'?.32:.54,metalness:satin?.12:.03,envMapIntensity:finish==='black'?.14:.29})
 dials.set(finish,material)
 return material
}

// Tachymeter of the 126500LN, measured on the maker's picture. A rate stands
// where the seconds hand is after 3600 / rate seconds.
const RATES=[400,300,240,200,180,160,140,130,120,110,100,95,90,85,80,75,70,65,60]
// Neighbours that would touch make room for each other. Degrees from the triangle.
const ASIDE:Record<number,number>={400:-.56,200:-.87,180:1.25,160:1.24,140:-.5,130:.65,120:1.1}
const TRACK=15.82
const at=(rate:number)=>60/rate*tau
function tachymeter():Recess[]{
 const recesses:Recess[]=[]
 const cut=(radius:number,angle:number,marks:Recess[])=>recesses.push(...marks.map(mark=>around(mark,radius,angle)))
 const write=(text:string,top:number,from:number[])=>from.forEach((x,i)=>cut(top,x/top,bezelLetter(text[i])))
 write('UNITSPER',18.34,[4.42,5.4,6.42,6.93,7.88,9.67,10.62,11.68])
 write('HOUR',16.89,[5.9,6.88,7.8,8.9])
 for(const rate of RATES){
  if(rate!==95)cut(17.8,at(rate)+(ASIDE[rate]??0)*pi/180,wideNumber(String(rate),30,.436))
  if(rate>100)cut(TRACK,at(rate),[plainRecess([[-.6,0],[.6,0],[0,.97]])])
 }
 for(const rate of [190,170,150,135,125,115,105])cut(TRACK,at(rate),[plainRecess([[-.17,-.04],[.17,-.04],[.17,1.13],[-.17,1.13]])])
 // From 100 to 60 the triangles and the divisions share one rail.
 const rail:Pair[]=[],rise=.18,turn=(angle:number,x:number)=>(angle-at(100))*TRACK+x
 for(let rate=100;rate>=60;rate--){
  const x=turn(at(rate),0)
  if(RATES.includes(rate)){
   const foot=.6-.6*rise/.97
   rail.push(...(rate===100?[[-.6,0]]:[[x-foot,rise]]) as Pair[],[x,.97],...(rate===60?[[x+.6,0]]:[[x+foot,rise]]) as Pair[])
  }else rail.push([x-.12,rise],[x-.12,.65],[x+.12,.65],[x+.12,rise])
 }
 cut(TRACK,at(100),[plainRecess(rail)])
 return recesses
}
const chestnut=cerachrom(0x3a1c04),black=cerachrom(0x030304),platinum=metal('platinum','sputtered')

const side=traced([[0,19.68],[2,19.55],[4,19.24],[6,18.75],[8,18.09],[10,17.28],[12,16.41],[14,15.53],[16,14.74],[18,14],[20,13.33],[22,12.65],[24,12]])

function dialAssembly(root:T.Group,finish:Finish,z:number){
 const material=dialMaterial(finish),steel=MAT.steelHand
 const p=groupAt(root,0,0,z)
 // Project one print over the lacquer, recessed chapter rings and bowls.
 const plate=new T.Shape()
 plate.absarc(0,0,R,0,tau,false)
 function printed(g:T.BufferGeometry,x=0,y=0){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
   uv.setXY(i,.5+(position.getX(i)+x)/(PRINT*2),.5+(position.getY(i)+y)/(PRINT*2))
  }
  put(p,g,material,x,y).receiveShadow=true
 }
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,subR,0,tau,true)
  plate.holes.push(hole)
  printed(polar([[0,-.18],[innerR-.06,-.18],[innerR,-.07],[subR-.08,-.07],[subR,0]]),x,y)
 }
 printed(new T.ShapeGeometry(plate,128))
 put(p,polar([[14.05,.01],[14.6,2.14]]),rolexRehaut())
 put(p,polar([[14.6,2.14],[14.65,2.22],[15.02,2.24],[15.14,2.16]]),gasket)

 // Applied markers: the coronet, three short batons outside the registers and
 // eight with a point toward the centre.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(!i)appliedCoronet(groupAt(holder,0,11.5,.06),1.68,steel)
  else if(i%3===0){
   chamfered(holder,steel,12.51,.98,1.52,.4,.13)
   box(holder,MAT.lumeBlue,0,12.51,.39,.66,1.2,.05,.018)
  }else{
   const outline=(inset:number):Pair[]=>[[-.47+inset,13.28-inset],[.47-inset,13.28-inset],[.47-inset,11.23+inset*.4],[0,10.47+inset*1.5],[-.47+inset,11.23+inset*.4]]
   slab(holder,outline(0),steel,0,.34,.08)
   slab(holder,outline(.16),MAT.lumeBlue,.37,.05,.015)
  }
 }

 // The six o'clock register alone drives running seconds.
 for(const [x,y,angle] of registers){
  const hand=x?groupAt(p,x,y,.32,angle):handAt(p,'seconds',.32,angle,x,y)
  ridged(hand,steel,[[-.09,0],[.09,0],[.17,3.1],[-.17,3.1]],.04,.12)
  ridged(hand,steel,[[-.17,3.1],[.17,3.1],[.01,3.96],[-.01,3.96]],.04,.12)
  coin(p,steel,.62,-.18,.65,x,y)
  coin(p,MAT.steel,.2,.47,.1,x,y)
  coin(p,MAT.darkVoid,.08,.57,.02,x,y)
 }

 // Each hand has two polished edges beside a channel. The lume fills the
 // middle of the channel, its ends stay bare.
 for(const [name,z,angle,tip,lume] of [['hour',.74,55.4,8.38,[4.53,7.43]],['minute',1.14,-63.6,12.98,[4.5,11]]] as const){
  const hand=handAt(p,name,z,angle*pi/180),w=.46,c=.17
  const bar=(sign:number)=>ridged(hand,steel,[[sign*c,-2.5],[sign*w,-2.5],[sign*w,tip-.22],[sign*c,tip]],.08,.21)
  bar(-1);bar(1)
  slab(hand,[[-c,-2.5],[c,-2.5],[c,tip],[-c,tip]],channel,0,.09)
  box(hand,MAT.lumeBlue,0,(lume[0]+lume[1])/2,.12,c*2,lume[1]-lume[0],.08)
  coin(hand,steel,.98,0,.2)
 }

 const chrono=groupAt(p,0,0,1.56,36.2*pi/180)
 slab(chrono,[[-.09,-4],[.09,-4],[.05,12.25],[-.05,12.25]],steel,.02,.09,.02)
 slab(chrono,[[-.56,12],[0,12.2],[.56,12],[0,13.55]],steel,.02,.09,.03)
 slab(chrono,[[-.09,-3.8],[-.24,-4.45],[0,-4.95],[.24,-4.45],[.09,-3.8]],steel,.02,.1,.03)
 coin(p,steel,.8,.46,1.26)
 coin(p,MAT.steel,.27,1.7,.12)
 coin(p,MAT.darkVoid,.1,1.82,.025)

 // Flat sapphire without a lens over a date.
 put(p,polar([[15.13,2.1],[15.13,2.5],[15.02,2.62],[14.96,2.64],[0,2.64]]),MAT.crystal).renderOrder=1
}
const channel=metal('steel','soft')

// Screw-down pushers. Their axis passes the centre 2.2 mm outside it.
function pushers(root:T.Group,steel:T.Material){
 for(const sign of [1,-1]){
  const pusher=groupAt(root,18.77,sign*10.11,5.6)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=sign*22.4*pi/180; pusher.rotation.y=pi/2
  put(pusher,polar([[.01,-2.2],[2.1,-2.2],[2.1,.7]]),steel)
  const rib=(r:number,z:number,rise:number)=>({valley:[r-.3,z+rise] as Pair,ridge:[r,z] as Pair})
  flutes(pusher,22,[rib(2.3,.35,0),rib(2.72,.75,-.28),rib(2.72,2,.28),rib(2.45,2.3,.1)],steel)
  put(pusher,polar([[2.2,2.25],[1.9,2.32],[1.72,2.3],[1.72,2.52],[1.6,2.56],[1.6,2.62],[1.74,2.66],[1.74,2.78],[1.62,2.82],[1.62,2.88],[1.75,2.93],[1.75,3.3],[1.6,3.48],[1.4,3.52],[0,3.52]]),steel)
 }
}

export function daytona(a:number,b:number,finish:Finish){
 const root=new T.Group(),steel=MAT.steel
 const halfL=23.8,thickness=11.9,lugW=20,top=thickness-2.95
 put(root,polar([[.01,0],[13.46,0],[16.63,1.2],[19,2.4],[19.55,5],[19.4,top],[.01,top]]),steel)

 const lugTop=(y:number)=>{
  const t=Math.min(1,y/halfL)
  return top-3.55*t**2.15-.52*t**14
 }
 buildLugs(root,{
  inner:lugW/2,length:halfL,clip:19.2,edge:side,
  top:lugTop,bottom:y=>2.45-1.2*(y/halfL)**2,
  guard:squareGuard(side,22.2,3.5,5.9,8.6,1),
  bevel:.2,fall:.24,face:steel,flank:steel
 })

 // Triplock crown: flutes that stop short of a rounded cap.
 const crown=groupAt(root,19.2,0,5.6); crown.rotation.y=pi/2
 put(crown,polar([[.01,-.4],[3,-.4],[3,.9]]),steel)
 const rib=(r:number,z:number,rise:number)=>({valley:[r-.32,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(3.2,.7,-.14),rib(3.4,.95,-.24),rib(3.4,2.9,.24),rib(3.2,3.12,.14)],steel)
 put(crown,polar([[3.02,2.95],[3.05,3.3],[2.94,3.62],[2.66,3.86],[2.3,3.93],[0,3.93]]),steel)
 const stamp=groupAt(crown,0,.28,3.9)
 appliedCoronet(stamp,1.42,steel)
 for(let i=-1;i<=1;i++)coin(crown,steel,.15,3.9,.12,i*.6,-1.74-(i?0:.1))
 pushers(root,steel)

 // The bezel starts at the crystal: a steel lip, the ceramic insert and a steel ring.
 const z=top-.08,insert=finish==='iceBlue'?chestnut:black
 put(root,polar([
  [19.55,z],[19.6,z+.65],[19.54,z+1.72],[19.36,z+1.98],
  [18.98,z+2.14],[18.9,z+2.1],[18.9,z+1.8],[15.4,z+2.3]
 ]),steel)
 put(root,polar([[15.44,z+2.5],[15.4,z+2.6],[15.32,z+2.62],[15.2,z+2.56],[15.16,z+2.4],[15.16,z+.8]]),steel)
 engravedInsert(root,[[15.44,z+2.55],[16.3,z+2.5],[17.2,z+2.41],[18.1,z+2.28],[18.91,z+2.1]],tachymeter(),insert,platinum,{depth:.16})

 dialAssembly(root,finish,thickness-2.62)
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{top:lugTop,startY:halfL-1.1,startZ:2.3,width:lugW,claspWidth:16},oysterlock(true),true))
 return root
}

export const models:Models={
 'rolex-daytona-panda':(a,b)=>daytona(a,b,'panda'),
 'rolex-daytona-black':(a,b)=>daytona(a,b,'black'),
 'rolex-daytona-ice-blue':(a,b)=>daytona(a,b,'iceBlue')
}
