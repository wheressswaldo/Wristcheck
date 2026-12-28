import * as T from 'three'
import {WEEKDAYS,windowTex} from '../calendar.ts'
import {buildLugs,squareGuard,traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {serifs} from '../dial-print.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd,once} from '../materials.ts'
import {metal} from '../metal.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,max,atan2}=Math
const {smoothstep}=T.MathUtils

// Plan and dial are measured on Citizen's 1160x2048 front photo at 26.72 px/mm.
// Heights come from Citizen's crown-side profile, scaled to 9.5 mm.

const satin=metal('steel','satin')
const blasted=metal('steel','blasted')
const rehautMat=sharedStd({color:0x232528,roughness:.36,metalness:.45,envMapIntensity:.5})
const redPaint=sharedStd({color:0xc82228,roughness:.34,metalness:.06,envMapIntensity:.45})
const blackHand=sharedStd({color:0x141517,roughness:.45,metalness:.05,envMapIntensity:.25})
const frameSilver=sharedStd({color:0xd8dce0,roughness:.28,metalness:.72,envMapIntensity:.8})
const grommetMat=metal('steel','blasted')

const DIAL_R=14.92,DIAL_Z=7.2

// Hour numerals: bold geometric sans-serif skeletons in a 1x1 box, stroked with a round/butt pen.
const DIGITS:Record<string,string>={
 0:'M.5 0C.16 0 0 .18 0 .5S.16 1 .5 1 1 .82 1 .5.84 0 .5 0Z',
 1:'M.5 0V1',
 2:'M.04 .27C.08 .07 .26 0 .52 0C.82 0 .97 .13 .97 .31C.97 .56 .2 .69 .03 1H1',
 4:'M.74 1V0H.68L0 .72H1',
 5:'M.88 0H.18L.08 .45C.22 .37 .38 .34 .54 .34C.82 .34 1 .48 1 .68C1 .89 .81 1 .5 1C.24 1 .06 .92 0 .79',
 6:'M.86 .15C.78 .05 .66 0 .52 0C.16 0 0 .25 0 .6C0 .87 .2 1 .52 1S1 .87 1 .68 .8 .38 .52 .38C.24 .38 .06 .5 .01 .66',
 7:'M0 0H1C.72 .28 .48 .62 .38 1',
 8:'M.5 .46C.2 .46 .06 .35 .06 .22C.06 .08 .22 0 .5 0S.94 .08 .94 .22C.94 .35 .8 .46 .5 .46C.18 .46 0 .57 0 .74C0 .91 .2 1 .5 1S1 .91 1 .74C1 .57 .82 .46 .5 .46Z',
 9:'M.14 .85C.22 .95 .34 1 .48 1C.84 1 1 .75 1 .4C1 .13 .8 0 .48 0S0 .13 0 .32 .2 .62 .48 .62C.76 .62 .94 .5 .99 .34'
}

// Measured outer bounding boxes [digits, topY, bottomY] in mm (Y up from pinion).
type DigitBox=[digit:number,left:number,right:number]
const HOURS:[DigitBox[],number,number][]=[
 [[[1,4.72,5.36]],10.6,7.6],
 [[[2,8.18,10.22]],6.9,3.85],
 [[[4,7.85,10.12]],-3.8,-6.9],
 [[[5,4.15,6.1]],-7.6,-10.7],
 [[[6,-.96,.96]],-9.05,-12.1],
 [[[7,-6.05,-4.05]],-7.6,-10.7],
 [[[8,-10.05,-7.95]],-3.85,-6.95],
 [[[9,-11.75,-9.7]],1.35,-1.75],
 [[[1,-10.4,-9.74],[0,-9.15,-7.3]],6.9,3.85],
 [[[1,-6.12,-5.46],[1,-4.6,-3.94]],10.6,7.6]
]

function drawHours(c:CanvasRenderingContext2D){
 const pen=.58
 c.lineWidth=pen;c.lineCap='butt';c.lineJoin='round'
 for(const [figs,top,bot] of HOURS)for(const [d,l,r] of figs){
  const w=max(.001,r-l-pen),p=new Path2D()
  p.addPath(new Path2D(DIGITS[d]),new DOMMatrix([w,0,0,top-bot-pen,d===1?(l+r)/2-w/2:l+pen/2,-top+pen/2]))
  c.stroke(p)
 }
}

/** White weekday and date wheels in one window, with the bar between them. */
const wheels=once(()=>sharedStd({roughness:.86,metalness:0,envMapIntensity:.14,map:windowTex(7.67,2.57,{weekday:1,date:7},(c,roll)=>{
 const w=7.35,h=2.25,bar=1.02
 c.fillStyle='#101113';c.fillRect(-4,-2,8,4)
 c.fillStyle='#f3f2ec';c.beginPath();c.roundRect(-w/2,-h/2,w,h,.26);c.fill()
 c.fillStyle='#3c3e42';c.fillRect(bar,-h/2,.13,h)
 c.textAlign='center';c.textBaseline='alphabetic'
 const centered=(text:string,x:number,wide:number)=>{
  const m=c.measureText(text)
  c.translate(x,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);c.scale(wide,1)
  c.fillText(text,0,0)
 }
 c.font='600 1.98px Arial, Helvetica, sans-serif'
 roll('weekday',[-w/2,-h/2,bar+w/2,h],value=>{
  c.fillStyle=['#c4242c','#111214','#111214','#111214','#111214','#111214','#1f5aa8'][value]
  centered(WEEKDAYS[value],-1.36,.92)
 })
 c.fillStyle='#111214';c.font='700 1.95px Arial, Helvetica, sans-serif'
 roll('date',[bar+.13,-h/2,w/2-bar-.13,h],value=>centered(String(value),2.4,value>9?1.02:1.42))
})}))

/** Small inward-pointing triangle at hours 1..11: outer base r=12.95, inner tip r=12.02. */
const SMALL_TRI={base:12.95,tip:12.02,halfW:.62}
/** Large 12 o'clock inverted triangle: outer base y=12.70, inner tip y=9.80. */
const BIG_TRI={base:12.70,tip:9.80,halfW:1.84}

let cached:{dial:T.Material;back:T.Material;canvas:T.Material;lining:T.Material}|undefined

function materials(){
 if(cached)return cached

 const dialMap=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL_R,1024/DIAL_R)
  c.fillStyle='#0c0d0f';c.fillRect(-DIAL_R,-DIAL_R,2*DIAL_R,2*DIAL_R)

  // Outer minute ticks (48 ticks, skipping multiples of 5).
  c.strokeStyle=c.fillStyle='#f8f9f6'
  c.lineWidth=.21;c.lineCap='butt'
  for(let i=0;i<60;i++){
   if(i%5===0)continue
   c.save();c.rotate(i*tau/60)
   c.beginPath();c.moveTo(0,-13.42);c.lineTo(0,-14.34);c.stroke()
   c.restore()
  }

  // Radially oriented 5-minute numerals (60, 5, 10, ..., 55).
  c.font='700 1.32px Arial, Helvetica, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<12;i++){
   const label=i===0?'60':String(i*5)
   c.save();c.rotate(i*tau/12)
   c.fillText(label,0,-13.86)
   c.restore()
  }

  // White under-paint for the 12 o'clock and hour triangles.
  c.beginPath()
  c.moveTo(-BIG_TRI.halfW,-BIG_TRI.base);c.lineTo(BIG_TRI.halfW,-BIG_TRI.base);c.lineTo(0,-BIG_TRI.tip)
  c.closePath();c.fill()
  for(let i=1;i<12;i++){
   c.save();c.rotate(i*tau/12)
   c.beginPath()
   c.moveTo(-SMALL_TRI.halfW,-SMALL_TRI.base);c.lineTo(SMALL_TRI.halfW,-SMALL_TRI.base);c.lineTo(0,-SMALL_TRI.tip)
   c.closePath();c.fill()
   c.restore()
  }

  // Large white Arabic hour numerals.
  drawHours(c)

  // CITIZEN serif wordmark (x=-3.12..3.12, y=-6.82 in canvas coords, h=1.18).
  serifs(c,[
   ['C',-3.12,-2.12],['I',-2.02,-1.56],['T',-1.50,-.56],
   ['I',-.48,-.04],['Z',.08,.94],['E',1.02,1.92],['N',2.02,3.08]
  ],-6.82,1.18,.065)

  // Eco-Drive italic sub-brand.
  c.font='italic 700 1.10px Arial, Helvetica, sans-serif'
  c.fillText('Eco-Drive',0,-5.45)

  // WR 100 above 6 o'clock.
  c.save()
  c.translate(0,6.42)
  c.scale(1.06,1)
  c.font='700 .98px Arial, Helvetica, sans-serif'
  c.fillText('WR 100',0,0)
  c.restore()

  // Day-Date window background (white wheels with crisp dark inner border & vertical divider).
  const dx=6.92,dy=0,dw=7.55,dh=2.45
  c.fillStyle='#101113'
  c.beginPath();c.roundRect(dx-dw/2-.06,dy-dh/2-.06,dw+.12,dh+.12,.36);c.fill()
 })

 // Caseback engraving overlay (Citizen globe & text) directly on the brushed steel caseback.
 const backEng=engraving(25,25,c=>{
  c.strokeStyle='#000';c.fillStyle='#000'
  c.lineWidth=.11
  c.beginPath();c.arc(0,0,7.2,0,tau);c.stroke()
  // Stylized globe grid inside the center circle.
  c.beginPath();c.arc(0,0,4.1,0,tau);c.stroke()
  for(const rx of [1.4,2.85]){c.beginPath();c.ellipse(0,0,rx,4.1,0,0,tau);c.stroke()}
  for(const y of [-2.35,-.85,.85,2.35]){
   const w=Math.sqrt(4.1*4.1-y*y)
   c.beginPath();c.moveTo(-w,y);c.lineTo(w,y);c.stroke()
  }
  c.font='700 1.35px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('CITIZEN',0,-5.45)
  c.font='italic 700 1.15px Arial, sans-serif'
  c.fillText('Eco-Drive',0,5.55)
  c.font='600 .62px Arial, sans-serif'
  c.fillText('W.R. 10 BAR · ST. STEEL · E101',0,8.25)
 },0x4a4e52)

 // Olive-green woven canvas strap texture with vertical edge stitching and horizontal bar tacks.
 const canvasMap=canvasTex(512,512,c=>{
  c.fillStyle='#4c5538';c.fillRect(0,0,512,512)
  let seed=8180
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  // Coarse basketweave (warp & weft ribs).
  const step=16
  for(let y=0;y<512;y+=step){
   for(let x=0;x<512;x+=step){
    const even=((x/step+y/step)&1)===0
    const v=Math.round((rand()-.5)*14)
    c.fillStyle=even?`rgb(${82+v},${92+v},${62+v})`:`rgb(${64+v},${72+v},${47+v})`
    c.fillRect(x+1,y+1,step-2,step-2)
    c.fillStyle='rgba(20,24,14,.32)'
    c.fillRect(x,y,step,2)
    c.fillRect(x,y,2,step)
   }
  }
  // Vertical edge stitching.
  for(const sx of [34,478]){
   c.fillStyle='rgba(25,30,18,.55)';c.fillRect(sx-4,0,8,512)
   c.fillStyle='#6b7552'
   for(let y=6;y<512;y+=24){
    c.beginPath();c.roundRect(sx-3,y,6,15,3);c.fill()
   }
  }
  // Horizontal reinforcement stitching rows (signature Garrison strap detail).
  for(const hy of [110,238,366]){
   c.fillStyle='rgba(24,29,16,.48)';c.fillRect(46,hy-4,420,8)
   c.fillStyle='#6b7552'
   for(let x=54;x<456;x+=24){
    c.beginPath();c.roundRect(x,hy-3,15,6,3);c.fill()
   }
  }
 })
 canvasMap.wrapT=T.RepeatWrapping
 canvasMap.repeat.set(1,4)

 const canvasBump=canvasTex(512,512,c=>{
  c.fillStyle='#808080';c.fillRect(0,0,512,512)
  const step=16
  for(let y=0;y<512;y+=step){
   for(let x=0;x<512;x+=step){
    const even=((x/step+y/step)&1)===0
    c.fillStyle=even?'#d4d4d4':'#9a9a9a'
    c.fillRect(x+2,y+2,step-4,step-4)
   }
  }
 })
 canvasBump.wrapT=T.RepeatWrapping
 canvasBump.repeat.set(1,4)
 canvasBump.colorSpace=T.NoColorSpace

 // Dark matte leather underside lining (visible in view2).
 const liningBump=canvasTex(256,256,c=>{
  const img=c.createImageData(256,256)
  let seed=3141
  for(let i=0;i<256*256;i++){
   const v=115+Math.round((seed=seed*16807%2147483647)/2147483647*55)
   img.data.set([v,v,v,255],i*4)
  }
  c.putImageData(img,0,0)
 })
 liningBump.wrapS=liningBump.wrapT=T.RepeatWrapping
 liningBump.colorSpace=T.NoColorSpace

 cached={
  dial:sharedStd({map:dialMap,roughness:.86,metalness:0,envMapIntensity:.14}),
  back:backEng,
  canvas:sharedStd({map:canvasMap,bumpMap:canvasBump,bumpScale:1.15,roughness:.92,metalness:0,envMapIntensity:.18}),
  lining:sharedStd({color:0x222325,bumpMap:liningBump,bumpScale:.45,roughness:.76,metalness:0,envMapIntensity:.25})
 }
 return cached
}

// Case & lug curves measured from view1 (plan) and view3 (profile).
const edge=traced([
 [-3,18.26],[0,18.5],[3,18.26],[6,17.55],[8,16.72],[10,15.54],
 [12,14.06],[13,13.52],[15,13.04],[17,12.53],[19,12.01],[20.2,11.4],[21.5,10.05]
])
const top=traced([[-4,7.12],[0,7.15],[6,7.05],[12,6.65],[17,5.75],[21.5,4.55]])
const bottom=traced([[-4,2.75],[0,2.78],[6,2.65],[12,2.15],[17,1.45],[21.5,.75]])
const guard=squareGuard(edge,19.65,2.75,5.8,8.4,1.15)
const BAR={y:17.9,z:1.85,r:.75}

const open=(mesh:T.Mesh)=>{mesh.geometry.setAttribute('outward',mesh.geometry.attributes.normal.clone())}

function casework(root:T.Object3D){
 const {back}=materials()

 // Caseback + brushed barrel.
 put(root,polar([
  [.01,0],[13.5,0],[14.2,.15],[15.8,.85],[16.4,1.35],[16.8,1.55],
  [17.9,2.25],[18.42,2.75],[18.5,3.05],[18.5,6.88],[18.38,7.12],[18.0,7.16]
 ]),satin)

 // Engraved back overlay directly onto the brushed steel caseback + 6 flush screw-down notches.
 const backEngPlane=new T.PlaneGeometry(25,25)
 backEngPlane.rotateX(pi)
 put(root,backEngPlane,back,0,0,-.015).castShadow=false
 for(let i=0;i<6;i++){
  const a=i*tau/6
  const notch=groupAt(root,0,0,.38,a)
  const slot=new T.BoxGeometry(1.3,1.05,.18)
  slot.rotateX(.36)
  put(notch,slot,MAT.darkVoid,0,14.65,0)
 }

 // Lugs + integrated sculpted crown guards.
 buildLugs(root,{
  inner:9.0,length:21.5,clip:17.8,edge,top,bottom,guard,
  fall:.14,belly:.06,bevel:.18,tip:.55,face:satin,flank:satin,edgeFinish:MAT.steel
 })

 // Spring bars.
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.55,.55,18.2,20).rotateZ(pi/2),MAT.steel,0,sy*BAR.y,BAR.z)

 // Stepped, smoothly domed polished stainless steel bezel.
 const bezelPts:Pair[]=[
  [18.0,7.16],[18.0,7.48],[17.9,7.62],[17.65,7.85],[17.15,8.55],
  [16.5,9.02],[15.9,9.2],[15.42,9.22],[15.32,9.12],[15.32,8.85]
 ]
 open(put(root,polar([...bezelPts].reverse()),MAT.steel))

 // Dark inner rehaut wall down to the dial (listed inside-out so normals face the front).
 put(root,polar([[14.78,7.2],[14.84,7.28],[15.26,8.7],[15.32,8.95]]),rehautMat).receiveShadow=false

 // Slightly domed mineral crystal.
 put(root,grid(192,20,(u,v)=>[sin(u*tau)*15.36*v,cos(u*tau)*15.36*v,9.5-.34*v*v]),MAT.crystal).renderOrder=1

 // Knurled/waffle crown at 3 o'clock.
 const crown=groupAt(root,18.4,0,4.95)
 crown.rotation.y=pi/2
 put(crown,polar([[1.55,0],[1.55,.8],[2.4,.85]]),MAT.steel)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[
  rib(2.45,.82,.02),rib(2.74,1.02,.26),rib(2.74,3.45,.26),rib(2.5,3.72,.02)
 ],MAT.steel)
 // Circumferential waffle grooves on the crown grip.
 for(const gz of [1.55,2.22,2.9])put(crown,polar([[2.55,gz-.08],[2.42,gz],[2.55,gz+.08]]),satin)
 put(crown,polar([[2.5,3.7],[2.38,3.82],[1.9,3.96],[0,4.05]]),MAT.steel)
}

const sym=(pts:Pair[]):Pair[]=>[...pts,...[...pts].reverse().map(([x,y]):Pair=>[-x,y])]

function dialwork(root:T.Object3D){
 const {dial:face}=materials(),dial=groupAt(root,0,0,DIAL_Z)
 put(dial,new T.CircleGeometry(DIAL_R,160),face).castShadow=false

 // Raised 3D lume triangles (12h large, 1..11h small).
 slab(dial,[[-BIG_TRI.halfW+.12,BIG_TRI.base-.08],[0,BIG_TRI.tip+.14],[BIG_TRI.halfW-.12,BIG_TRI.base-.08]],MAT.lumeGreen,.02,.05,.01)
 for(let i=1;i<12;i++){
  slab(groupAt(dial,0,0,0,-i*tau/12),[
   [-SMALL_TRI.halfW+.08,SMALL_TRI.base-.06],[0,SMALL_TRI.tip+.08],[SMALL_TRI.halfW-.08,SMALL_TRI.base-.06]
  ],MAT.lumeGreen,.02,.04,.008)
 }

 put(dial,new T.PlaneGeometry(7.67,2.57),wheels(),6.92,0,.006).castShadow=false
 // 3D metallic silver rounded-rectangle surround around the day-date window at 3 o'clock.
 const dd=groupAt(dial,6.92,0,0)
 const ow=7.92,oh=2.82,iw=7.48,ih=2.38,rOut=.46,rIn=.28
 const frameShape=new T.Shape()
 frameShape.moveTo(-ow/2+rOut,-oh/2)
 frameShape.lineTo(ow/2-rOut,-oh/2);frameShape.quadraticCurveTo(ow/2,-oh/2,ow/2,-oh/2+rOut)
 frameShape.lineTo(ow/2,oh/2-rOut);frameShape.quadraticCurveTo(ow/2,oh/2,ow/2-rOut,oh/2)
 frameShape.lineTo(-ow/2+rOut,oh/2);frameShape.quadraticCurveTo(-ow/2,oh/2,-ow/2,oh/2-rOut)
 frameShape.lineTo(-ow/2,-oh/2+rOut);frameShape.quadraticCurveTo(-ow/2,-oh/2,-ow/2+rOut,-oh/2)
 const hole=new T.Path()
 hole.moveTo(-iw/2+rIn,-ih/2)
 hole.lineTo(iw/2-rIn,-ih/2);hole.quadraticCurveTo(iw/2,-ih/2,iw/2,-ih/2+rIn)
 hole.lineTo(iw/2,ih/2-rIn);hole.quadraticCurveTo(iw/2,ih/2,iw/2-rIn,ih/2)
 hole.lineTo(-iw/2+rIn,ih/2);hole.quadraticCurveTo(-iw/2,ih/2,-iw/2,ih/2-rIn)
 hole.lineTo(-iw/2,-ih/2+rIn);hole.quadraticCurveTo(-iw/2,-ih/2,-iw/2+rIn,-ih/2)
 frameShape.holes.push(hole)
 put(dd,new T.ExtrudeGeometry(frameShape,{depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2}),frameSilver,0,0,.02)

 // Hour hand: steel pilot/sword frame, black inner base, pale lume-filled blade.
 const hour=handAt(dial,'hour',.55,54*pi/180)
 slab(hour,sym([[.46,.4],[.68,2.6],[.94,5.4],[.08,7.75]]),MAT.steelHand,0,.12,.018)
 slab(hour,sym([[.34,.8],[.5,2.45]]),blackHand,.125,.02,.005)
 slab(hour,sym([[.5,2.85],[.74,5.35],[.07,7.2]]),MAT.lumeGreen,.125,.035,.008)
 coin(hour,MAT.steelHand,1.08,0,.16)

 // Minute hand: matching steel pilot/sword frame, black inner base, long lume-filled blade.
 const minute=handAt(dial,'minute',.9,-60*pi/180)
 slab(minute,sym([[.4,.4],[.56,3.4],[.74,9.6],[.08,11.8]]),MAT.steelHand,0,.12,.018)
 slab(minute,sym([[.28,.8],[.4,3.2]]),blackHand,.125,.02,.005)
 slab(minute,sym([[.42,3.6],[.56,9.5],[.07,11.2]]),MAT.lumeGreen,.125,.035,.008)
 coin(minute,MAT.steelHand,.94,0,.15)

 // Seconds hand: red needle, tapered red tail, red-outlined white-lume arrow near tip.
 const seconds=handAt(dial,'seconds',1.25,156.8*pi/180)
 slab(seconds,sym([[.38,-4.25],[.22,-.7],[.11,10.6]]),redPaint,0,.08,.012)
 slab(seconds,[[-.62,10.6],[0,13.35],[.62,10.6]],redPaint,0,.09,.012)
 slab(seconds,[[-.4,10.9],[0,12.88],[.4,10.9]],MAT.lumeGreen,.095,.025,.006)
 coin(seconds,redPaint,.88,-.04,.16)
 coin(dial,MAT.steel,.38,1.34,.06);coin(dial,MAT.darkVoid,.12,1.4,.01)
}

export function bm8180(a:number,b:number){
 const root=new T.Group()
 casework(root)
 dialwork(root)
 const {canvas,lining}=materials()

 fitBand(root,a,b,(band,a,b)=>{
  const path=new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.3))
  const thick=2.65
  buildStrap(band,{
   path,width:18,buckleWidth:16,thick,round:.32,rolled:true,
   material:canvas,lining,
   loops:[13,21.5],
   holes:{pitch:6.8,before:3,after:2,shape:()=>new T.CircleGeometry(.95,20)},
   buckle:{
    metal:blasted,bar:2.9,depth:2.1,
    bow:x=>.45*(1-x*x)
   }
  })

  // Add matte silver metal grommets around the strap holes on the 6 o'clock half (visible in view2).
  const band6=band.getObjectByName('band-6')
  if(band6){
   const len=path.length
   const place=(s:number,h:number)=>{
    const over=h+thick*.98*smoothstep(s,len-4,len+5)
    if(s<=len)return path.above(s,over)
    const p=path.above(max(0,2*len-s),over)
    return {y:-p.y,z:p.z}
   }
   for(let i=-3;i<=2;i++){
    const s=len+6.5+i*6.8
    if(s<16)continue
    const h=thick*.5*(1-.18*smoothstep(s,len*.6,len))+.07
    const p=place(s,h),q=place(s+.5,h)
    const ring=new T.RingGeometry(.95,1.85,24)
    ring.rotateX(atan2(q.z-p.z,q.y-p.y))
    ring.setAttribute('station',new T.Float32BufferAttribute(new Array(ring.attributes.position.count).fill(s),1))
    put(band6,ring,grommetMat,0,p.y,p.z)
   }
  }
 })
 return root
}

export const models:Models={
 'citizen-bm8180':bm8180
}
