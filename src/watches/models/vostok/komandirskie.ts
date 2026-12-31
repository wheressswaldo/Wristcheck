import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {canvasTex,dialCanvas,MAT,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import * as print from '../../print/komandirskie-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,PI:pi}=Math
const steel=MAT.steel,satin=MAT.steelSatin
const black=sharedStd({color:0x151517,roughness:.48}),red=sharedStd({color:0xb12331,roughness:.44})
function arc(c:CanvasRenderingContext2D,s:string,r:number,step:number,angle=0){
 c.save();c.rotate(angle-step*(s.length-1)/2)
 for(const ch of s){c.fillText(ch,0,r);c.rotate(step)}
 c.restore()
}
const stamp=once(()=>engraving(24,24,c=>{
 c.textAlign='center';c.textBaseline='middle';c.font='1.24px Arial'
 arc(c,'ВОДОНЕПРОНИЦАЕМЫЕ 200 М',-10.3,.098)
 arc(c,'АВТОПОДЗАВОД',10.3,-.109)
 c.font='1px Arial'
 for(let i=0;i<4;i++){
  for(let x=.2;x<9;x+=.37){
   const h=Math.sqrt(81-x*x)
   c.fillRect(x,.1,.13,h-.1)
  }
  c.rotate(pi/2)
 }
 c.globalCompositeOperation='destination-out';c.fillRect(-7,2.8,14,1.4)
 c.globalCompositeOperation='source-over';c.fillText('ПРОТИВОУДАРНЫЕ',0,3.5)
 c.lineWidth=.16
 c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,2.1,0,tau);c.fill()
 c.globalCompositeOperation='source-over';c.lineWidth=.23
 c.stroke(new Path2D('M-.86 1.21V-1.21H.31C1.36-1.21 1.25 0 .26 0H-.8M.26 0C1.45 0 1.47 1.21 .22 1.21H-.86'))
 for(const r of [1.97,9.2,11.3]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
}))
function shell(root:T.Group){
 put(root,polar([[0,0],[11.8,0],[13,.21],[15.5,1.6],[15.7,2.2],[17,2.25],[17.55,2.9],[17.55,3.85],[19.5,4.4],[19.94,4.85],[19.94,9.1],[19.55,9.48],[0,9.48]]),satin)
 for(let i=0;i<6;i++)box(groupAt(root,0,0,0,i*tau/6),steel,0,16.4,2.24,1.65,1.14,.12)
 put(root,new T.PlaneGeometry(24,24),stamp(),0,0,-.015).rotation.y=pi
 buildLugs(root,{inner:11.06,length:24.4,clip:19.5,tip:.36,bevel:.2,face:satin,flank:steel,edgeFinish:steel,
  edge:traced([[0,19.94],[6,19.05],[10,17.45],[14,15.95],[16,15.1],[18,14.45],[20,13.95],[22.6,13.55],[24.4,11.55]]),
  top:traced([[0,9.13],[14,9.15],[18,8.52],[21,7.35],[24.4,5.6]]),
  bottom:traced([[0,4.82],[14,4.59],[18,3.56],[24.4,1.14]])})
 for(const y of [-18.2,18.2])box(root,satin,0,y,6.48,22.16,4.5,4.45,.22)
 flutedCrown(root,{x:19.86,z:7,radius:3.55,length:4.76,flutes:24,cut:.22,neckLen:.6,dome:.34,body:steel,cap:satin})
}

const digits:Record<string,string>={
 '0':'M0-1.4Q.72-1.4 .72-1V1Q.72 1.4 0 1.4T-.72 1V-1Q-.72-1.4 0-1.4Z',
 '1':'M-.53-.95L0-1.4V1.4',
 '2':'M-.72-.85V-1Q-.72-1.4 0-1.4T.72-1V-.59Q.72-.24 0 .12T-.72 .91V1.4H.72',
 '3':'M-.7-1.4H.29Q.72-1.4 .72-1V-.43Q.72 0 .2 0H-.22M.2 0Q.72 0 .72 .48V1Q.72 1.4 0 1.4T-.72 .98',
 '4':'M.36 1.4V-1.4L-.8 .55H.83',
 '5':'M.69-1.4H-.65V-.1Q.72-.66 .72 .24V1Q.72 1.4 0 1.4T-.72 .98'
}
const scale=once(()=>sharedStd({alphaTest:.45,map:dialCanvas(2048,21,c=>{
 c.fillStyle=c.strokeStyle='#0c0c10';c.lineWidth=.47;c.lineJoin=c.lineCap='round'
 for(let i=0;i<60;i++){
  c.beginPath();c.arc(0,-16.36,.25,0,tau);c.fill()
  if(i&&i%5===0)for(const [j,d] of [...String(i).padStart(2,'0')].entries()){
   c.save();c.translate(j?1.16:-1.16,-18.98);c.stroke(new Path2D(digits[d]));c.restore()
  }
  c.rotate(tau/60)
 }
})}))
function bezel(root:T.Group){
 // Twelve broad teeth, each centred on a five-minute numeral.
 const rows:Pair[]=[[19.4,9.45],[20.65,9.78],[21,10.14],[21,11.7],[20.85,11.92],[15.96,11.92]]
 for(let i=1;i<rows.length;i++)put(root,grid(576,1,(u,v)=>{
  const a=u*tau,[r,z]=rows[i-1+v]
  const radius=r-(r>20?.88*T.MathUtils.smoothstep(-cos(12*a),.32,.68):0)
  return [radius*cos(a),radius*sin(a),z]
 }),i===5?metal('steel','turned'):satin)
 put(root,new T.RingGeometry(15.99,21,256),scale(),0,0,11.94)
 coin(root,MAT.creamLume,1.14,11.93,.08,0,18.94)
 put(root,polar([[16,11.92],[15.7,11.62],[15.46,12.16],[15.12,12.22],[14.95,10]]),steel)
 put(root,polar([[15.49,11.81],[15.5,12.85],[15.38,13.35],[15.06,13.71],[14.42,14.06],[12,14.44],[9,14.72],[5,14.92],[0,15]]),MAT.crystal).renderOrder=1
}

const face=once(()=>sharedStd({roughness:.74,map:dialCanvas(2048,15.15,c=>{
 c.fillStyle='#fafaf7';c.fillRect(-16,-16,32,32)
 c.fillStyle='#151515'
 for(let i=0;i<60;i++){
  if(i!==30&&i!==29&&i!==31){
   const major=i%5===0,w=major?.81:.17
   c.fillRect(-w/2,major&&i%15===0?-14.55:-13.05,w,i%15===0?2.98:1.29)
  }
  c.rotate(tau/60)
 }
 const {XII,III,IX,A,B,C,D,E,F,G,H,I,badge}=print
 for(const path of [XII,III,IX,A,B,C,D,E,F,G,H,I])c.fill(new Path2D(path),'evenodd')
 c.fillRect(-7.2,-.05,14.4,.1);c.fillRect(-.05,-3.25,.1,5.86);c.fillRect(-.05,-6.98,.1,1.4)
 c.textAlign='center';c.textBaseline='middle';c.font='bold .87px Arial'
 arc(c,'СДЕЛАНО В РОССИИ',14,-.061)
 arc(c,'200М',14,-.056,.77);arc(c,'31 КАМЕНЬ',14,-.051,-.807)
 c.fillStyle='#c61d34';c.fill(new Path2D(badge),'evenodd')
 // Centreline from the two fronts. The minute hand obscures the р on the first.
 c.translate(-85/12.27,-74/12.27);c.scale(1/12.27,1/12.27)
 c.strokeStyle=c.fillStyle;c.lineWidth=1.43;c.lineJoin=c.lineCap='round'
 c.stroke(new Path2D('M14 11Q20 6 26 6L9 34Q19 17 38 6M17 21Q28 10 24 20T32 19M39 17C39 10 31 15 30 21Q29 26 36 21L40 16Q35 28 45 19L50 14Q41 29 53 20L59 14Q49 30 63 18M67 16C68 10 54 20 60 23Q63 24 71 14Q61 32 78 14M73 20L80 20M85 14Q73 31 89 18M94 15C92 11 82 19 85 23Q88 25 97 14L82 31Q87 23 100 19L104 14Q93 31 106 20L112 14Q101 30 115 18L119 14L106 31Q126 6 123 17Q119 27 115 22L125 19L130 14L123 23M136 14L127 19Q131 27 139 18M145 15C143 10 132 21 136 23Q141 24 148 14Q137 31 150 19L156 14Q146 31 160 18M157 20Q169 14 162 14C157 14 149 29 164 20'))
})}))
const date=once(()=>sharedStd({map:calendarTex(256,360,{date:13},(c,roll)=>{
 c.fillStyle='#111215';c.fillRect(0,0,256,360);c.fillStyle='white';c.textAlign='center';c.font='300px Arial'
 roll('date',[0,0,256,360],n=>c.fillText(String(n),128,287,201))
})}))
function dial(root:T.Group){
 const p=groupAt(root,0,0,10)
 put(p,new T.CircleGeometry(15.15,192),face())
 for(let i=1;i<12;i++)if(i%3)coin(groupAt(p,0,0,0,i*tau/12),MAT.creamLume,.48,.005,.085,0,13.97)
 box(p,steel,0,-11.44,.046,2.34,3.31,.09,.04)
 put(p,new T.PlaneGeometry(2.12,3.12),date(),0,-11.44,.097)
 const mirror=(edge:Pair[]):Pair[]=>[...edge,...edge.filter(([x])=>x>0).reverse().map(([x,y]):Pair=>[-x,y])]
 const h=handAt(p,'hour',.62,53*pi/180)
 const shaft=mirror([[.35,1.76],[.35,5.12]]),arrow=mirror([[1.25,5.92],[0,7.86]])
 put(h,shapeWithHoles(mirror([[.62,0],[.62,5.54],[1.84,5.54],[0,8.43]]),[shaft,arrow],.14),black)
 for(const hole of [shaft,arrow])slab(h,hole,MAT.creamLume,.02,.112,.005)
 const m=handAt(p,'minute',1.01,-69*pi/180)
 const strip=mirror([[.245,2.6],[.245,9.54]])
 put(m,shapeWithHoles(mirror([[.47,0],[.56,10.49],[0,11.51]]),[strip],.13),black)
 slab(m,strip,MAT.creamLume,.015,.11,.005)
 const s=handAt(p,'seconds',1.46,-113*pi/180)
 box(s,red,0,1.38,.03,.135,7.54,.06)
 box(s,red,0,8.48,.03,.115,3.98,.06)
 box(s,red,0,-2.71,.03,.44,1.75,.07)
 wire(s,red,.68,.09,.06,0,5.84);coin(s,MAT.creamLume,.61,.01,.08,0,5.84)
 coin(p,black,1.13,.5,.85);coin(p,red,.67,1.36,.32);coin(p,steel,.24,1.68,.17)
}

const leather=once(()=>{
 const map=canvasTex(512,4096,c=>{
  c.fillStyle='#19181a';c.fillRect(0,0,512,4096)
  c.lineWidth=5;c.strokeStyle='#09090b'
  for(let y=0;y<=4096;y+=230){
   c.beginPath();c.moveTo(0,y-30);c.quadraticCurveTo(256,y+30,512,y-30);c.stroke()
   const x=y%460?137:366
   c.fillStyle='#09090b';c.fillRect(x,y-7,8,230)
  }
  for(const x of [54,458])for(let y=0;y<3990;y+=52){
   c.fillStyle='#070607';c.beginPath();c.ellipse(x,y+3,10,9,0,0,tau);c.fill()
   c.fillStyle='#bf1824';c.beginPath();c.roundRect(x-5,y+6,11,44,5);c.fill()
  }
 })
 map.wrapT=T.RepeatWrapping;map.repeat.y=.5
 return sharedStd({map,bumpMap:map,bumpScale:.18,roughness:.44})
})
const lining=sharedStd({color:0xc69a6c,roughness:.8})
const frame={
 reach:6.1,rim:.48,
 shape(inner:number){
  const s=new T.Shape(),w=inner+2.38
  s.moveTo(-inner,-5);s.lineTo(-w,-5);s.lineTo(-w,6.5)
  s.quadraticCurveTo(-w,9.8,-w+3.5,9.8);s.lineTo(w-3.5,9.8)
  s.quadraticCurveTo(w,9.8,w,6.5);s.lineTo(w,-5);s.lineTo(inner,-5)
  s.lineTo(inner,5.2);s.lineTo(-inner,5.2);s.closePath()
  return s
 }
}
const mark=once(()=>engraving(20,3.6,c=>{
 c.translate(-7,0)
 c.lineWidth=.17;c.beginPath();c.arc(0,0,1.32,0,tau);c.stroke()
 c.textAlign='center';c.font='bold 2.2px Arial';c.fillText('В',0,.77)
}))
function komandirskie(a:number,b:number){
 const root=new T.Group()
 shell(root);bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.45,3.8,1.45)),width:21.85,buckleWidth:20,thick:2.6,padding:.65,
  holes:{pitch:6.5,before:4,after:2,shape:()=>new T.CircleGeometry(.86,24)},
  rolled:true,material:leather(),lining,
  buckle:{metal:satin,bow:()=>0,bar:4.7,depth:1.55,frame,mark:{material:mark(),w:20,h:3.6,y:7.5}}
 }))
 return root
}

export const models:Models={
 'vostok-komandirskie':komandirskie
}
