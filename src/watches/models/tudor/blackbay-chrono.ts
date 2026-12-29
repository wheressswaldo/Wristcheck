import * as T from 'three'
import {riveted} from '../../bracelet-styles.ts'
import {tudorTfitClasp} from '../../clasp.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {along,inscription,signature} from '../../dial-print.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {fitBand} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi}=Math

// Black Bay Chrono M79360N-0012 "panda", measured on Tudor's front picture (1600 px,
// 19.2 px/mm, pinion at 798.5/765). Dial and tachymeter values are in mm.
const DIAL=16.1,SUB=4.56,SUBX=7.85
const INSERT:Pair=[16.9,20.3]
const RED='#bf1e2a',INK='#111214'

const dialMaterial=once(()=>{
 const map=dialCanvas(2048,DIAL,c=>{
  const ground=c.createRadialGradient(-4,-5,0,0,0,DIAL)
  ground.addColorStop(0,'#f6f5f1');ground.addColorStop(1,'#e9e8e3')
  c.fillStyle=ground;c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)
  // Chapter ring: five divisions to a second, a longer one each second and a wide one each five.
  c.fillStyle=INK
  for(let i=0;i<300;i++){
   c.save();c.rotate(i*tau/300)
   if(i%25===0)c.fillRect(-.21,-14.55,.42,1.22)
   else if(i%5===0)c.fillRect(-.07,-14.55,.14,1.14)
   else c.fillRect(-.045,-14.55,.09,.48)
   c.restore()
  }
  c.strokeStyle=INK;c.lineWidth=.1;c.beginPath();c.arc(0,0,14.55,0,tau);c.stroke()
  // Registers: running seconds at 9, 45-minute counter at 3.
  for(const side of [-1,1]){
   const small=side<0
   c.save();c.translate(side*SUBX,0)
   c.fillStyle='#101113';c.beginPath();c.arc(0,0,SUB,0,tau);c.fill()
   c.strokeStyle='rgba(150,155,160,.14)';c.lineWidth=.03
   for(let r=.5;r<3.2;r+=.14){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
   c.strokeStyle='rgba(235,238,240,.5)';c.lineWidth=.06;c.beginPath();c.arc(0,0,SUB-.04,0,tau);c.stroke()
   c.fillStyle='#e9eaea'
   const n=small?60:45
   for(let i=0;i<n;i++){
    const major=i%5===0
    if(i%(n/(small?4:3))===0)continue
    c.save();c.rotate(i*tau/n)
    if(major)c.fillRect(-.07,-SUB+.2,.14,1.05)
    else c.fillRect(-.045,-SUB+.2,.09,.42)
    c.restore()
   }
   c.fillStyle=c.strokeStyle='#eceeed'
   const labels=small?['60','15','30','45']:['45','15','30']
   labels.forEach((label,i)=>{
    const a=i*tau/labels.length
    const r=small||!i?2.45:2.2
    inscription(c,label,-cos(a)*r,label.length*.66-.12,.96,22,sin(a)*r)
   })
   c.restore()
  }
  c.fillStyle=c.strokeStyle=INK
  const line=(text:string,y:number,w:number,h:number,weight:number,x=0,slant=0)=>{
   const stroke=h*weight/(100+weight)
   inscription(c,text,y,w-stroke,h-stroke,weight,x,slant)
  }
  // Shield with a cross bar, the name and the city.
  c.save();c.translate(0,-8.05);c.lineWidth=.21;c.lineJoin='round'
  c.beginPath();c.moveTo(-.58,-.66);c.quadraticCurveTo(-.3,-.56,0,-.7);c.quadraticCurveTo(.3,-.56,.58,-.66)
  c.bezierCurveTo(.62,.12,.56,.5,0,.72);c.bezierCurveTo(-.56,.5,-.62,.12,-.58,-.66);c.stroke()
  c.fillRect(-.55,-.21,1.1,.18);c.fillRect(-.1,-.66,.2,1.34);c.restore()
  signature(c,'TUDOR',0,-6.36,5.3,.96,4)
  line('GENEVE',-5.3,3.75,.7,21)
  c.fillStyle=c.strokeStyle=RED
  line('200m:660ft',5.8,4.9,.7,22,0,.18)
  c.fillStyle=c.strokeStyle=INK
  line('CHRONOMETER',6.8,6.6,.62,22)
  line('OFFICIALLY CERTIFIED',7.7,9.35,.62,22)
  for(const side of [-1,1]){c.save();c.rotate(-side*.085);line(side<0?'SWISS':'MADE',15.2,side<0?2.25:2.05,.55,15);c.restore()}
 })
 return sharedStd({map,roughness:.55,metalness:.03,envMapIntensity:.3})
})

// Tachymeter: a rate stands where the chronograph hand is after 3600/rate seconds.
const at=(rate:number)=>360*60/rate
const insertMaterial=once(()=>{
 const [,outer]=INSERT
 const map=dialCanvas(2048,outer,c=>{
  c.fillStyle='#0a0b0c';c.fillRect(-outer,-outer,outer*2,outer*2)
  c.fillStyle=c.strokeStyle='#eceeec'
  // Feet of the lower half's numerals point outward.
  const put2=(text:string,angle:number,r:number,w:number,h:number)=>{
   c.save();c.rotate(angle*pi/180);c.translate(0,-r)
   if(angle>95&&angle<265)c.rotate(pi)
   inscription(c,text,0,w,h,14)
   c.restore()
  }
  for(const rate of [500,400,300,240,200,180,160,150,140,130,120,110,100,90,85,80,75,70,65,60])
   put2(String(rate),at(rate),19.42,String(rate).length*.92-.22,1.1)
  const word=(text:string,from:number,to:number,r:number)=>[...text].forEach((l,i)=>{
   if(l===' ')return
   put2(l,from+(to-from)*(i+.5)/text.length,r,l==='I'?.1:.68,1.05)
  })
  word('UNITS PER',11.5,35.5,19.45)
  word('HOUR',17,31,17.95)
  for(const rate of [500,400,300,240,200,190,180,170,160,150,140,130,120,110,100,90,85,80,75,70,65,60]){
   c.save();c.rotate(at(rate)*pi/180);c.beginPath();c.arc(0,-18.1,.24,0,tau);c.fill();c.restore()
  }
  const lines=[135,125,115,105]
  for(let rate=99;rate>60;rate--)if(rate%5)lines.push(rate);else if(rate===95)lines.push(rate)
  for(const rate of lines){
   c.save();c.rotate(at(rate)*pi/180)
   c.fillRect(-.085,rate===95?-18.95:-18.75,.17,rate===95?1.6:1.4)
   c.restore()
  }
 })
 return sharedStd({map,roughness:.34,metalness:.15,envMapIntensity:.45})
})

const dateMat=once(()=>{
 const map=windowTex(2.14,2.86,{date:28},(c,roll)=>{
  c.fillStyle='#f4f3ef';c.fillRect(-1.07,-1.43,2.14,2.86)
  c.strokeStyle=INK
  roll('date',[-1.07,-1.43,2.14,2.86],value=>figures(c,value,{x:0,y:0,height:2.1,pen:.25,one:.82,two:1.6,gap:.16}))
 })
 return sharedStd({map,roughness:.6,envMapIntensity:.2})
})

function dateWindow(p:T.Group){
 const g=groupAt(p,0,-10.88,.014)
 put(g,new T.PlaneGeometry(2.14,2.86),dateMat(),0,0,.002)
 const ring=(x:number,y:number,z:number):Point[]=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]]
 const rings=[ring(1.07,1.43,0),ring(1.3,1.66,.22),ring(1.36,1.72,.22),ring(1.4,1.76,0)]
 for(let k=0;k<3;k++){
  const a=rings[k],b=rings[k+1]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   const geo=new T.BufferGeometry().setFromPoints([a[i],b[i],b[j],a[i],b[j],a[j]].map(q=>new T.Vector3(...q)))
   geo.computeVertexNormals()
   put(g,geo,pale)
  }
 }
}

const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]
const handSteel=metal('steel','hand'),subMetal=metal('steel','polish')
const pale=sharedStd({color:0xe4e5e6,metalness:.3,roughness:.5,envMapIntensity:.8})

function dialAssembly(root:T.Group,z:number){
 const material=dialMaterial(),p=groupAt(root,0,0,z)
 // One print projected over the flat plate and the two recessed registers.
 const printed=(g:T.BufferGeometry,x=0)=>{
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+(position.getX(i)+x)/(DIAL*2),.5+position.getY(i)/(DIAL*2))
  put(p,g,material,x,0).receiveShadow=true
 }
 const plate=new T.Shape();plate.absarc(0,0,DIAL,0,tau,false)
 for(const side of [-1,1]){
  const hole=new T.Path();hole.absarc(side*SUBX,0,SUB,0,tau,true);plate.holes.push(hole)
  printed(polar([[0,-.24],[3.35,-.24],[3.45,-.15],[SUB-.12,-.15],[SUB,0]]),side*SUBX)
 }
 printed(new T.ShapeGeometry(plate,160))
 put(p,polar([[DIAL-.05,.01],[DIAL+.02,.5],[INSERT[0]-.15,1.9]]),pale)

 // Applied markers: a triangle at 12, round plots elsewhere; 3, 6 and 9 give way to the registers and date.
 const rim=MAT.steelHand,lume=MAT.whiteLume
 slab(p,[[-1.34,13.05],[1.34,13.05],[0,10.1]],rim,0,.34,.08)
 slab(p,[[-1.0,12.8],[1.0,12.8],[0,10.7]],lume,.35,.06,.02)
 for(const h of [1,2,4,5,7,8,10,11]){
  const a=h*pi/6,x=12.07*sin(a),y=12.07*cos(a)
  coin(p,rim,.98,.02,.34,x,y)
  coin(p,lume,.8,.36,.08,x,y)
 }
 dateWindow(p)

 // Running seconds at 9, the minute counter at 3.
 for(const side of [-1,1]){
  const x=side*SUBX
  const hand=side<0?handAt(p,'seconds',.34,133*pi/180,x,0):groupAt(p,x,0,.34)
  slab(hand,[[-.11,0],[.11,0],[.07,3.5],[-.07,3.5]],handSteel,0,.08,.02)
  coin(p,subMetal,.62,-.24,.72,x,0)
  coin(p,MAT.steel,.34,.44,.16,x,0)
  coin(p,MAT.darkVoid,.09,.6,.02,x,0)
 }

 const blade=(hand:T.Group,frame:Pair[],fill:Pair[],depth:number)=>{
  put(hand,shapeWithHoles(frame,[fill],depth,.02),handSteel)
  slab(hand,fill,lume,.02,depth,.01)
 }
 const hour=handAt(p,'hour',.7,57*pi/180)
 blade(hour,outline([[.45,.6],[.45,5.55],[1.98,7.1],[.55,8.55],[.42,9.5]]),
  outline([[.24,2],[.24,5.7],[1.55,7.1],[.3,8.35],[.2,9.2]]),.15)
 const minute=handAt(p,'minute',1.14,-64*pi/180)
 blade(minute,outline([[.42,.6],[.42,13.3],[0,13.9]]),outline([[.2,2.4],[.2,13.1],[0,13.5]]),.14)

 // Chronograph seconds: thin, with a red point at the minute track and a ring at its tail.
 const chrono=groupAt(p,0,0,1.56)
 slab(chrono,outline([[.2,-4.2],[.1,13.2]]),handSteel,0,.08,.02)
 slab(chrono,[[-.34,12.9],[.34,12.9],[0,14.25]],sharedStd({color:0xbf1e2a,roughness:.4}),0,.1,.02)
 coin(chrono,handSteel,.55,0,.1,0,-4.6)

 coin(p,handSteel,1.12,.4,.34)
 coin(p,handSteel,.82,.74,.42)
 coin(p,MAT.steel,.6,1.16,.4)
 coin(p,handSteel,.38,1.56,.18)
 coin(p,MAT.darkVoid,.1,1.74,.02)
}

// Screw-down pushers: a knurled collar on a neck, with a polished button. Their axes tip 24° up and down.
function pushers(root:T.Group,z:number){
 const steel=MAT.steel
 for(const sign of [1,-1]){
  const g=groupAt(root,17.75,sign*9.8,z)
  g.rotation.order='ZYX';g.rotation.z=sign*24*pi/180;g.rotation.y=pi/2
  put(g,polar([[.01,-1],[1.9,-1],[1.9,1.6]]),steel)
  put(g,polar([[1.9,1.55],[2.5,1.6]]),steel)
  const rib=(r:number,h:number,rise:number)=>({valley:[r-.3,h+rise] as Pair,ridge:[r,h] as Pair})
  flutes(g,20,[rib(2.55,1.7,0),rib(2.8,2,-.15),rib(2.8,3.3,.15),rib(2.55,3.55,0)],steel)
  put(g,polar([[2.55,3.55],[2.3,3.72],[1.72,3.75],[1.72,5.15],[1.6,5.35],[1.35,5.42],[0,5.42]]),steel)
 }
}

// Big winding crown with fine knurling and the Tudor rose.
function crown(root:T.Group,z:number){
 const m=MAT.steel,r=3.7,long=3.1
 const p=groupAt(root,20.6,0,z);p.rotation.y=pi/2
 put(p,polar([[.01,-.8],[2.9,-.8],[2.9,.5]]),m)
 const rib=(edge:number,h:number,rise:number)=>({valley:[edge-.24,h+rise] as Pair,ridge:[edge,h] as Pair})
 flutes(p,40,[rib(r-.45,.35,-.1),rib(r,.65,-.15),rib(r,long-.4,.15),rib(r-.4,long,.1)],m)
 const end=long+.05
 put(p,polar([[r-.6,long-.12],[r-.65,end+.1],[r-.9,end+.2],[r-1.05,end+.08],[0,end+.08]]),m)
 // Five outer petals with a point between each pair, five inner ones and the heart.
 const arc=(r:number,span:number)=>new T.TorusGeometry(r,.11,8,32,span).rotateZ((pi-span)/2)
 for(let i=0;i<5;i++){
  const petal=groupAt(p,0,0,end+.1,i*tau/5)
  put(petal,arc(1.02,pi*1.25),m,0,1.25)
  put(groupAt(petal,0,0,0,pi/5),arc(.45,pi*1.3),m,0,.62)
  slab(groupAt(petal,0,0,0,pi/5),[[-.28,1.72],[.28,1.72],[0,2.5]],m,0,.14,.03)
 }
 coin(p,m,.34,end+.1,.16)
}

// Solid back with a toothed ring and the engraved calibre lettering.
const backPrint=once(()=>{
 const map=dialCanvas(1024,13.4,c=>{
  c.fillStyle='#d6d8da';c.fillRect(-13.4,-13.4,26.8,26.8)
  const rnd=seeded(7)
  for(let y=-10.9;y<10.9;y+=.05){c.fillStyle=`rgba(${rnd()<.5?'255,255,255':'90,92,96'},${.06+rnd()*.16})`;const x=Math.sqrt(10.9**2-y*y);c.fillRect(-x,y,2*x,.04)}
  c.fillStyle='#55575b'
  const text='CALIBRE MANUFACTURE • TUDOR GENEVE • CALIBRE MANUFACTURE • TUDOR GENEVE • '
  along(c,text,0,360,12.1,'700 1.05px Arial')
  c.strokeStyle='#77797d';c.lineWidth=.08
  for(const r of [10.9,13.2]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 })
 return sharedStd({map,roughness:.45,metalness:.75,envMapIntensity:.8})
})
function caseback(root:T.Group){
 const g=groupAt(root,0,0,.12);g.rotation.y=pi
 put(g,new T.CircleGeometry(13.4,160),backPrint())
 const teeth=Array.from({length:240},(_,i):Pair=>{const a=i*tau/240,r=i%2?14.15:13.55;return [sin(a)*r,cos(a)*r]})
 const hole=Array.from({length:120},(_,i):Pair=>[sin(i*tau/120)*13.5,cos(i*tau/120)*13.5])
 put(g,shapeWithHoles(teeth,[hole],.08,.01),MAT.steel,0,0,.02)
}

const lugHalf=traced([[-4,20.4],[0,20.4],[5,20],[10,18.5],[14.7,16.4],[16.75,15.66],[18.85,14.96],[20.9,14.1],[23,13.1],[23.9,12]])

export function blackbayChrono(a:number,b:number){
 const root=new T.Group(),steel=MAT.steel
 const thickness=14.4,L=23.9,lugWidth=22,top=thickness-3.55
 put(root,polar([[.01,.13],[14.2,.13],[14.6,.6],[19.6,1.25]]),MAT.steelSatin)
 put(root,polar([[19.6,1.25],[19.8,2],[19.8,7.6],[19.3,top],[.01,top]]),steel)
 caseback(root)
 const lugTop=(y:number)=>{
  const t=Math.min(1,y/L)
  return top+.45-4.1*t**2.1-.5*t**14
 }
 buildLugs(root,{
  inner:lugWidth/2,length:L,clip:20.1,edge:lugHalf,
  top:lugTop,bottom:y=>1.4-1*(y/L)**2,
  bevel:.75,fall:0,belly:.05,face:MAT.steelSatin,flank:steel
 })
 crown(root,6.9)
 pushers(root,6.9)
 // Smooth polished bezel around the aluminium tachymeter insert.
 const [inner,outer]=INSERT
 put(root,polar([[19.3,top],[20.45,top+.75],[20.5,top+1.6],[20.42,top+2],[20.34,top+2.14],[outer,top+2.16]]),metal('steel','polish'))
 const ring=polar([[inner,top+2.5],[outer,top+2.16]]),{position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/(outer*2)+.5,position.getY(i)/(outer*2)+.5)
 put(root,ring,insertMaterial())
 put(root,polar([[inner,top+2.48],[inner-.06,top+2.62],[inner-.16,top+2.62],[inner-.2,top+2.4],[inner-.2,top+1.4]]),pale)

 const z=top+.35
 dialAssembly(root,z)
 // Tall domed sapphire standing proud of the bezel.
 const seat=inner-.18
 const dome=grid(320,32,(u,v)=>{
  const t=u*tau,r=seat*v
  return [sin(t)*r,cos(t)*r,thickness-.55*v*v-.5*v**14]
 })
 put(root,dome,MAT.crystal).renderOrder=1
 fitBand(root,a,b,(band,a,b)=>riveted(band,a,b,{top:lugTop,startY:L-.2,startZ:2.3,width:lugWidth-.95,claspWidth:18},tudorTfitClasp))
 return root
}

export const models:Models={
 'tudor-bb-chrono':(a,b)=>blackbayChrono(a,b)
}
