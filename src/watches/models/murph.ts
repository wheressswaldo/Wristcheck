import * as T from 'three'
import {buildLugs,traced} from '../case.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {BandPath} from '../links.ts'
import {HOURS,KHAKI,MINS,NAME} from '../print/murph-print.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,sin,cos}=Math
const satin=metal('steel','satin'),polish=metal('steel','polish'),soft=metal('steel','soft')
const dialZ=8.35

const dialMat=once(()=>sharedStd({roughness:.84,metalness:0,envMapIntensity:.06,map:canvasTex(2048,2048,c=>{
 const S=1024/16.48
 c.translate(1024,1024);c.scale(S,S)
 // Deep velvety matte black dial with subtle fine grain.
 c.fillStyle='#040507';c.beginPath();c.arc(0,0,16.6,0,tau);c.fill()
 const rand=seeded(70605)
 for(let i=0;i<26000;i++){
  const a=rand()*tau,r=Math.sqrt(rand())*16.5
  c.fillStyle=i%2?'rgba(255,255,255,.014)':'rgba(0,0,0,.25)'
  c.fillRect(cos(a)*r,sin(a)*r,.08,.08)
 }
 // 180-division minute track (1/3-second ticks) in vintage beige.
 // Bold short 5-minute ticks sit outside the 5-min numerals; 1-minute ticks are long.
 c.fillStyle='#c8baa0'
 for(let i=0;i<180;i++){
  c.save();c.rotate(i*tau/180)
  const trim=i>=86&&i<=94?.18:0
  if(i%15===0){
   c.fillRect(-.115,-15.86+trim,.23,.64-trim)
  }else if(i%3===0){
   c.fillRect(-.07,-15.86+trim,.14,1.63-trim)
  }else{
   c.fillRect(-.065,-15.86+trim,.13,.64-trim)
  }
  c.restore()
 }
 // Curved SWISS MADE below 30 at 6 o'clock.
 c.fillStyle='#cbbba0';c.textAlign='center';c.textBaseline='middle'
 for(const [ch,at] of [['S',-6.9],['W',-5.25],['I',-3.95],['S',-2.95],['S',-1.6],['M',1.75],['A',3.45],['D',5.0],['E',6.45]] as const){
  c.save();c.rotate(-at*pi/180);c.font='600 .51px Arial';c.fillText(ch,0,16.02);c.restore()
 }
 // Traced 5-minute numerals, HAMILTON wordmark, and KHAKI AUTOMATIC.
 c.fillStyle='#cbbba0';c.fill(new Path2D(MINS),'evenodd')
 c.fillStyle='#d1c0a6';c.fill(new Path2D(NAME),'evenodd')
 c.fillStyle='#c9bca4';c.fill(new Path2D(KHAKI),'evenodd')
})}))

// Raised luminous vintage-beige 1-12 Arabic numerals (glow green in Night scene, matching real Super-LumiNova).
function numerals(dial:T.Group){
 const g=groupAt(dial,0,0,.008)
 for(const {outer,holes} of HOURS){
  const shape=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
  for(const hole of holes)shape.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x,y))))
  put(g,new T.ExtrudeGeometry(shape,{depth:.032,bevelEnabled:false}),MAT.sandLume).castShadow=false
 }
}

const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().map(([x,y]):Pair=>[-x,y])]
const morseMat=sharedStd({color:0xd8c9a8,roughness:.44,metalness:.06,envMapIntensity:.3})

function shapeWithHoles(outer:Pair[],holes:Pair[][],depth:number,bevel=.02){
 const s=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
 for(const h of holes)s.holes.push(new T.Path(h.map(([x,y])=>new T.Vector2(x,y))))
 return new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
}

function hands(dial:T.Group){
 const lume=MAT.sandLume

 // Cathedral hour hand: slim nickel outer frame, delicate 3-pane gothic ribs, sharp lance tip (zero lume under metal).
 const hr=handAt(dial,'hour',.36,56.9*pi/180)
 const hrOuter=mirror([
  [.46,1.15],[.48,4.55],[.88,5.12],[1.32,5.76],[1.42,6.36],[1.30,6.98],
  [.96,7.46],[.50,7.92],[.22,8.42],[.12,9.32],[.045,10.42]
 ])
 const hrShaft:Pair[]=[[-.31,1.62],[.31,1.62],[.33,4.64],[-.33,4.64]]
 const hrTopPane:Pair[]=[[0,6.04],[.62,6.62],[.68,7.12],[.34,7.62],[0,8.02],[-.34,7.62],[-.68,7.12],[-.62,6.62]]
 const hrSide=(s:1|-1):Pair[]=>{
  const pts:Pair[]=[[s*.06,4.78],[s*.72,5.14],[s*1.16,5.78],[s*1.22,6.40],[s*.96,6.92],[s*.72,6.58],[s*.06,5.88]]
  return s>0?pts:[...pts].reverse()
 }
 put(hr,shapeWithHoles(hrOuter,[hrShaft,hrTopPane,hrSide(1),hrSide(-1)],.12,.015),MAT.steelHand)
 for(const pane of [hrShaft,hrTopPane,hrSide(1),hrSide(-1)]){
  slab(hr,pane,lume,.02,.105,.008)
 }
 put(hr,polar([[0,.18],[1.14,.18],[1.22,.10],[1.22,0]],0,0,80),polish)

 // Syringe minute hand: two slim-framed lume windows split at r=5.85 mm (matching wn_0.jpg), sharp needle tip reaching minute track.
 const mn=handAt(dial,'minute',.68,-52.9*pi/180)
 const mnOuter=mirror([
  [.46,1.0],[.54,4.0],[.63,6.4],[.71,8.4],[.74,10.22],[.38,10.82],[.19,11.24],[.12,13.65],[.045,15.22]
 ])
 const mnWin1:Pair[]=[[-.31,1.68],[.31,1.68],[.42,5.70],[-.42,5.70]]
 const mnWin2:Pair[]=[[-.43,5.96],[.43,5.96],[.55,10.12],[.20,10.68],[-.20,10.68],[-.55,10.12]]
 put(mn,shapeWithHoles(mnOuter,[mnWin1,mnWin2],.12,.015),MAT.steelHand)
 for(const pane of [mnWin1,mnWin2])slab(mn,pane,lume,.02,.105,.008)
 put(mn,polar([[0,.18],[.96,.18],[1.04,.10],[1.04,0]],0,0,80),polish)

 // Seconds hand: slender silver needle with diamond-spear counterweight and Morse code "EUREKA" along the shaft.
 const sc=handAt(dial,'seconds',1.00,138.5*pi/180)
 const scOutline=mirror([
  [.04,-4.58],[.44,-3.76],[.17,-2.95],[.19,-.85],[.19,.85],[.175,2.0],[.155,7.0],[.11,12.5],[.052,15.44]
 ])
 slab(sc,scOutline,MAT.steelHand,0,.068,.012)
 // Morse code "EUREKA" (·  ··-  ·-·  ·  -·-  ·-) lacquered along the shaft from r=2.05 to r=9.85 mm.
 const morse:[number,number][]=[
  // E (·)
  [2.12,2.30],
  // U (· · —)
  [2.82,3.00],[3.18,3.36],[3.54,4.04],
  // R (· — ·)
  [4.54,4.72],[4.90,5.40],[5.58,5.76],
  // E (·)
  [6.26,6.44],
  // K (— · —)
  [6.94,7.44],[7.62,7.80],[7.98,8.48],
  // A (· —)
  [8.98,9.16],[9.34,9.84]
 ]
 for(const [r0,r1] of morse){
  box(sc,morseMat,0,(r0+r1)/2,.084,.12,r1-r0,.018,.006)
 }
 put(sc,polar([[0,.21],[.28,.20],[.40,.14],[.60,.15],[.82,.165],[.94,.12],[.94,-.02]],0,0,96),polish)
 coin(sc,MAT.darkVoid,.15,.21,.012)
}

// Measured 42 x 52 x 11 mm case silhouette from wn_0.jpg and gnomon_6/7 profiles.
const edge=traced([
 [-4,20.55],[0,21.00],[3,20.80],[6,20.05],[9,18.95],[12,17.58],
 [14,16.75],[16,16.02],[18,15.40],[20,14.92],[22,14.55],[24,14.22],[24.75,13.68],[25.35,12.60],[26.0,11.48]
])
const top=traced([[-4,8.42],[0,8.48],[6,8.32],[12,7.86],[17,6.92],[22,5.32],[26.0,3.88]])
const bottom=traced([[-4,3.36],[0,3.40],[6,3.26],[12,2.78],[17,1.95],[22,1.02],[26.0,.46]])

function housing(root:T.Group){
 // Brushed steel midcase (outward-facing polar profile: top deck -> outer flank -> underside tuck).
 put(root,polar([
  [19.70,8.46],[20.68,8.46],[20.92,8.36],[21.00,8.18],
  [21.00,3.55],[20.72,3.18],[18.60,1.85],[16.60,1.65]
 ]),satin)
 buildLugs(root,{
  inner:11.04,length:26.0,clip:20.22,edge,top,bottom,
  fall:.12,belly:.035,bevel:.16,tip:.30,rake:1.06,
  face:satin,flank:satin,edgeFinish:soft
 })
 // Spring bars recessed cleanly between the lugs.
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.68,.68,22.4,32).rotateZ(pi/2),soft,0,sy*21.75,3.15)

 // Smooth mirror-polished stepped bezel (29-deg gentle top slope catches bright silver studio highlights).
 put(root,polar([
  [17.75,9.66],[17.77,9.92],[17.88,10.02],[18.08,10.04],
  [18.60,9.88],[19.22,9.58],[19.82,9.22],[20.06,9.05],
  [20.16,8.92],[20.16,8.54],[19.85,8.42]
 ]),polish)
 // Steep brushed steel inner rehaut sloping down to dialZ.
 put(root,polar([[16.35,dialZ],[17.52,9.70],[17.76,9.88]]),satin)
 // Gently domed sapphire crystal (total height = 11.00 mm).
 put(root,grid(256,28,(u,v)=>[sin(u*tau)*17.92*v,cos(u*tau)*17.92*v,11.00-1.02*v*v]),MAT.crystal).renderOrder=1

 // Fluted un-guarded 3 o'clock crown with embossed Hamilton "H" emblem.
 const crown=groupAt(root,20.92,0,5.83)
 crown.rotation.y=pi/2
 put(crown,polar([[2.82,.38],[2.08,.35],[2.08,0]]),polish)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,36,[rib(2.96,.36,.02),rib(3.46,.64,.25),rib(3.46,3.72,.25),rib(3.16,3.96,.02)],polish)
 put(crown,polar([[0,4.52],[2.72,4.46],[3.02,4.30],[3.18,3.94]]),soft)
 // Raised geometric Hamilton H on the crown face (matching gnomon_6.jpg & wn_2.jpg).
 const hMark:Pair[]=[
  [.44,-.30],[.44,-1.42],[1.42,-1.42],[1.42,-1.04],[1.14,-1.04],[1.14,1.04],[1.42,1.04],[1.42,1.42],
  [.44,1.42],[.44,.30]
 ]
 slab(crown,mirror(hMark),polish,4.48,.16,.024)
}

// Exhibition sapphire caseback with H-10 caliber and exact H706050 engraving (from gnomon_9.jpg).
const engraving=once(()=>sharedStd({transparent:true,depthWrite:false,map:canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(1536/36,1536/36);c.fillStyle='#403f3c'
 c.font='1.02px Arial';c.textAlign='center';c.textBaseline='middle'
 const writeArc=(text:string,angle:number,step:number,radius:number,bottom=false)=>{
  for(let i=0;i<text.length;i++){
   c.save()
   c.rotate(angle+(i-(text.length-1)/2)*(bottom?-step:step))
   c.fillText(text[i],0,bottom?radius:-radius)
   c.restore()
  }
 }
 // Top arc: WATER RESISTANT 10 bar/145 psi; bottom-right: H706050; bottom-left: SWISS MADE (non-overlapping, matching gnomon_9.jpg).
 writeArc('WATER RESISTANT 10 bar/145 psi',.22,.054,14.85,false)
 writeArc('H706050',-.78,.062,15.05,true)
 writeArc('SWISS MADE',.68,.062,15.05,true)
})}))

const rotorMark=once(()=>sharedStd({transparent:true,depthWrite:false,map:canvasTex(1024,512,c=>{
 c.translate(512,128);c.scale(32,32);c.fillStyle='#403e37';c.font='bold 1.56px Arial';c.textAlign='center'
 Array.from('HAMILTON').forEach((ch,i)=>{c.save();c.rotate((3.5-i)*.186);c.fillText(ch,0,10.65);c.restore()})
 c.font='.58px Arial'
 const stamp='TWENTY-FIVE 25 JEWELS · SWISS'
 Array.from(stamp).forEach((ch,i)=>{c.save();c.rotate((i-14)*.167);c.fillText(ch,0,-2.34);c.restore()})
 c.beginPath()
 for(const x of [-.74,.74]){
  c.moveTo(x,3.70);c.lineTo(x+.21,4.76);c.lineTo(x+1.03,5.00);c.lineTo(x+.21,5.24)
  c.lineTo(x,6.25);c.lineTo(x-.21,5.24);c.lineTo(x-1.03,5.00);c.lineTo(x-.21,4.76);c.closePath()
 }
 c.fill()
})}))

const ruby=sharedStd({color:0x8f183f,roughness:.23})
function exhibition(root:T.Group){
 const back=groupAt(root);back.rotation.y=pi
 // Wide brushed steel screwback surround (r=12.45..18.5 mm) with 6 recessed wrench notches.
 put(back,polar([[12.22,-1.20],[12.22,-.34],[12.50,0],[18.50,0],[19.85,-1.56],[19.85,-2.05]]),soft)
 put(back,new T.RingGeometry(12.48,18.0,160),engraving(),0,0,.008)
 const notchMat=sharedStd({color:0x64676d,metalness:.85,roughness:.38,envMapIntensity:.45})
 for(let i=0;i<6;i++)box(groupAt(back,0,0,0,i*pi/3),notchMat,0,17.25,-.06,1.75,1.95,.26,.06)
 // Caliber H-10 movement inside 25.0 mm exhibition opening.
 coin(back,satin,12.5,-2.6,.52)
 const gold=metal('yellowGold','soft')
 // Prominent brass barrel gear visible on left of gnomon_9.jpg + rhodium bridges & jewels.
 coin(back,gold,3.95,-2.04,.22,-5.8,1.8)
 for(const [x,y,r] of [[-4.8,4.6,4.55],[4.2,3.3,5.05],[6.2,-2.4,3.65],[-4.2,-4.2,4.8]]){
  coin(back,polish,r,-2.08,.18,x,y);coin(back,satin,r-.18,-1.9,.12,x,y)
  for(let j=0;j<8;j++)put(back,new T.RingGeometry(j*.37+.32,j*.37+.38,64),soft,x,y,-1.77)
  coin(back,gold,.82,-1.77,.08,x,y);coin(back,ruby,.44,-1.69,.07,x,y)
 }
 const balance=groupAt(back,5.6,4.4,-1.61)
 put(balance,new T.RingGeometry(3.45,3.85,96),gold)
 for(let i=0;i<3;i++)box(groupAt(balance,0,0,0,i*tau/3),gold,0,1.85,0,.24,3.65,.1)
 for(const [x,y] of [[-6.2,5.1],[0,8.7],[9.0,2.5],[-9.2,-.3],[3.9,7.1]]){
  coin(back,polish,.74,-2.12,.69,x,y);box(back,MAT.darkVoid,x,y,-1.42,1.16,.14,.04).rotation.z=x
 }
 // Pierced H-10 half-moon brushed rotor.
 const rotor=new T.Shape()
 rotor.absarc(0,0,11.75,pi,2*pi,false);rotor.lineTo(3.0,0);rotor.absarc(0,0,3.0,0,pi,false);rotor.closePath()
 for(const side of [-1,1]){
  const slot=new T.Path()
  slot.moveTo(side*2.1,-4.2);slot.lineTo(side*4.7,-1.35);slot.lineTo(side*8.35,-1.35)
  slot.quadraticCurveTo(side*7.3,-5.85,side*3.15,-7.4);slot.closePath()
  rotor.holes.push(slot)
 }
 put(back,new T.ExtrudeGeometry(rotor,{depth:.42,bevelThickness:.055,bevelSize:.055,bevelSegments:3,curveSegments:60}),satin,0,0,-1.24)
 put(back,new T.PlaneGeometry(32,16),rotorMark(),0,-4,-.75)
 coin(back,polish,2.20,-.78,.09);coin(back,gold,1.72,-.69,.06);coin(back,soft,1.40,-.63,.05)
 for(let i=0;i<10;i++)coin(back,polish,.20,-.64,.07,1.62*sin(i*tau/10),1.62*cos(i*tau/10))
 put(back,new T.CircleGeometry(12.25,128),MAT.crystal,0,0,-.31).renderOrder=1
}

// Glossy black alligator-embossed calfskin with cream contrast side stitching and ivory lining.
const leather=once(()=>{
 const paint=(c:CanvasRenderingContext2D,stitched:boolean,bumpOnly=false)=>{
  const rand=seeded(706057)
  if(bumpOnly){
   c.fillStyle='#101010';c.fillRect(0,0,512,2048)
  }else{
   const shade=c.createLinearGradient(0,0,512,0)
   for(const [at,col] of [[0,'#060708'],[.08,'#111316'],[.5,'#191c20'],[.92,'#111316'],[1,'#060708']] as const)shade.addColorStop(at,col)
   c.fillStyle=shade;c.fillRect(0,0,512,2048)
  }

  // Deeply embossed glossy rectangular alligator belly scales down center + smaller flank tiles.
  const rows=16,rowH=2048/rows
  for(let r=0;r<rows;r++){
   const y0=r*rowH+(rand()-.5)*14,y1=(r+1)*rowH+(rand()-.5)*14
   const splits=[0,88+(rand()-.5)*14,256+(rand()-.5)*22,424+(rand()-.5)*14,512]
   for(let k=0;k<splits.length-1;k++){
    const x0=splits[k],x1=splits[k+1],pad=8+rand()*4
    const cx=(x0+x1)/2,cy=(y0+y1)/2,rad=Math.max(x1-x0,y1-y0)*.62
    const grad=c.createRadialGradient(cx,cy,6,cx,cy,rad)
    if(bumpOnly){
     grad.addColorStop(0,'#f2f2f2');grad.addColorStop(.72,'#b8b8b8');grad.addColorStop(1,'#181818')
    }else{
     grad.addColorStop(0,'#24272c');grad.addColorStop(.75,'#16181c');grad.addColorStop(1,'#050608')
    }
    c.fillStyle=grad
    c.beginPath();c.roundRect(x0+pad,y0+pad,Math.max(6,x1-x0-2*pad),Math.max(6,y1-y0-2*pad),14);c.fill()
    // Fine internal scale pores/veins.
    c.strokeStyle=bumpOnly?'rgba(25,25,25,.65)':'rgba(4,5,7,.65)';c.lineWidth=3
    for(let v=0;v<3;v++){
     const vy=y0+pad+(y1-y0-2*pad)*(.2+rand()*.6)
     c.beginPath();c.moveTo(x0+pad+4,vy);c.quadraticCurveTo(cx,vy+(rand()-.5)*14,x1-pad-4,vy+(rand()-.5)*10);c.stroke()
    }
   }
  }
  for(let i=0;i<18000;i++){
   c.fillStyle=bumpOnly?(i%2?'rgba(0,0,0,.22)':'rgba(255,255,255,.16)'):(i%2?'rgba(0,0,0,.35)':'rgba(255,255,255,.04)')
   c.fillRect(rand()*512,rand()*2048,rand()*3+.6,rand()*2+.5)
  }
  if(stitched){
   // Cream contrast side saddle stitching stopping cleanly just behind the rolled lug fold (matching teddy_4.jpg).
   for(const x of [58,454]){
    c.beginPath();c.moveTo(x,2048-82);c.lineTo(x,0)
    c.lineCap='round'
    c.strokeStyle=bumpOnly?'#202020':'#040507';c.lineWidth=18;c.stroke()
    c.setLineDash([72,24]);c.strokeStyle=bumpOnly?'#e5e5e5':'#cfc4ad';c.lineWidth=12;c.stroke()
    c.strokeStyle=bumpOnly?'#ffffff':'#efe6d2';c.lineWidth=6;c.stroke();c.setLineDash([])
   }
  }
 }
 const grain=canvasTex(512,2048,c=>paint(c,false,false))
 const grainBump=canvasTex(512,2048,c=>paint(c,false,true))
 grain.wrapT=grainBump.wrapT=T.RepeatWrapping;grainBump.colorSpace=T.NoColorSpace
 const stitched=canvasTex(512,2048,c=>paint(c,true,false))
 const stitchedBump=canvasTex(512,2048,c=>paint(c,true,true))
 stitchedBump.colorSpace=T.NoColorSpace
 const material=sharedStd({map:stitched,bumpMap:stitchedBump,bumpScale:1.15,roughness:.28,metalness:.03,envMapIntensity:.72})
 const loop=sharedStd({map:grain,bumpMap:grainBump,bumpScale:.75,roughness:.32,metalness:.02,envMapIntensity:.65})
 const lining=sharedStd({color:0xdad2c3,roughness:.78})
 // Engraved HAMILTON wordmark across the wide flat brushed steel buckle bar (unobstructed by prong).
 const mark=sharedStd({transparent:true,map:canvasTex(1024,192,c=>{
  c.translate(512,96);c.scale(76,76);c.translate(0,5.92)
  c.fillStyle='#3b3c3f';c.fill(new Path2D(NAME),'evenodd')
 })})
 return {material,loop,lining,mark}
})

function murph(a:number,b:number){
 const root=new T.Group()
 housing(root);exhibition(root)
 const dial=groupAt(root,0,0,dialZ)
 put(dial,new T.CircleGeometry(16.48,192),dialMat()).castShadow=false
 numerals(dial);hands(dial)
 const {material,lining,loop,mark}=leather()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.75,3.15,1.65)),
  width:21.96,buckleWidth:20,thick:3.1,padding:.65,rolled:true,tail:34,material,lining,
  holes:{pitch:6.8,before:4,after:2,shape:()=>new T.CircleGeometry(.95,24)},
  buckle:{metal:satin,bow:()=>0,bar:4.6,depth:1.85,square:true,prong:2.75,loop,mark:{material:mark,w:14.2,h:2.2,y:5.2+4.6*.58}}
 }))
 return root
}

export const models:Models={
 'hamilton-khaki-field-murph-42':murph
}
