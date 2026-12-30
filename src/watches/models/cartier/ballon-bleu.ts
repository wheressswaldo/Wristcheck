import * as T from 'three'
import {buildPlates} from '../../bracelet.ts'
import {PRINT33} from '../../print/ballon-bleu-33-print.ts'
import {PRINT42} from '../../print/ballon-bleu-42-print.ts'
import {figures,windowTex} from '../../calendar.ts'
import {base,engraving,foldTwice} from '../../clasp.ts'
import {box,grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath,Links,caseFrame,linkProfile} from '../../links.ts'
import type {Vertex} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,dialCanvas,seeded,sharedStd} from '../../materials.ts'
import {PRINT} from '../../print/ballon-bleu-print.ts'
import {BACK} from '../../print/tank-louis-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,abs,sin,cos,min,max,hypot,sqrt,asin,sign}=Math
const {lerp,smoothstep}=T.MathUtils

// Ballon Bleu de Cartier 36, WSBB0048. The plan is measured on Cartier's straight photos (32.5 px/mm for the whole
// watch, 62 px/mm for its right half), the heights on the picture of the crown side (21.3 px/mm). All in mm.
const BODY=18.3,GIRDLE=6,TOP=9.05,HEIGHT=12.1,DIAL_Z=7.65,BACK_R=17.35
const polish=metal('steel','polish'),satin=metal('steel','satin')

/* ---------- Curves with a bay for the crown ---------- */

/** A circle about the pinion with a round bay at 3 o'clock, cut by a circle about X = `centre`. */
type Bay=[radius:number,centre:number,cut:number]
// Work in the 36's case coordinates. Dial artwork and bracelet dimensions are in actual mm.
const sizes={
 33:{height:10.49,length:35,width:15.7,end:13.8,inner:4.18,pitch:8.6,thick:2.35},
 36:{height:12.1,length:38.3,width:17.84,end:17.84,inner:5.5,pitch:13.7,thick:2.7},
 42:{height:13,length:43.5,width:19.8,end:19.5,inner:6.2,pitch:10.8,thick:3}
}
type Size=keyof typeof sizes
const opening=(size:Size):Bay=>size===33?[14.65,17.1,4.65]:[15.15,17.1,4.65]
/** Distance from the pinion at an angle that runs clockwise from 12. `round` softens the two corners. */
function reach([radius,centre,cut]:Bay,angle:number,round=.45){
 const away=angle-pi/2,under=cut*cut-(centre*sin(away))**2
 if(cos(away)<0||under<0)return radius
 const near=centre*cos(away)-sqrt(under),h=max(0,round-abs(radius-near))/round
 return min(radius,near)-h*h*round/4
}
/** Rings that follow such curves. A profile point is a curve, an offset from it and a height. */
function bays(rings:[Bay,number,number][]){
 return grid(720,rings.length-1,(u,v)=>{
  const [bay,offset,z]=rings[Math.round(v*(rings.length-1))],a=u*tau+pi*1.5,r=reach(bay,a)+offset
  return [sin(a)*r,cos(a)*r,z]
 })
}

/* ---------- Dial ---------- */

/** Twelve arches to a ring, a ring every .275 mm. */
const ARCH=.6
const arch=(a:number)=>{const across=2*((a/(pi/6))%1+1)%2-1;return ARCH*(1-across*across)}
// From the pinion outward: engraved middle, minute track, engraved ring, brushed band with the numerals, engraved rim.
const middle36:Bay=[8.42,12,6.66],track36:Bay=[9.32,11.85,5.65],ring36:Bay=[10.08,11.96,4.86],band36:Bay=[13.92,18.25,6.6]

const faces:Partial<Record<Size,T.Material>>={}
const getDial=(size:Size)=>faces[size]??=sharedStd({roughness:.5,metalness:.05,envMapIntensity:.38,map:dialCanvas(2048,14.95,c=>{
 const scale=size===36?1:size/36.6
 const RINGS=size===42?.19:.275
 const MIDDLE:Bay=size===33?[8.03,12.6,7.55]:size===42?[8.05,11.9,6.43]:middle36
 const TRACK:Bay=size===33?[8.85,12.6,6.8]:size===42?[8.92,11.9,5.72]:track36
 const RING:Bay=size===33?[9.48,12.6,6.05]:size===42?[9.55,11.9,5.1]:ring36
 const BAND:Bay=size===33?[13.16,18.25,6.6]:size===42?[13.38,18.25,6.6]:band36
 const trace=(bay:Bay)=>{
  c.beginPath()
  for(let i=0;i<=720;i++){const a=i*tau/720,r=reach(bay,a,.12);c.lineTo(sin(a)*r,-cos(a)*r)}
  c.closePath()
 }
 const rand=seeded(36)
 const ground=c.createRadialGradient(0,0,2,0,0,15)
 ground.addColorStop(0,'#f3f3f2');ground.addColorStop(.7,'#ebebea');ground.addColorStop(1,'#dededd')
 c.fillStyle=ground;c.fillRect(-15,-15,30,30)
 const lines=(to:Bay,from:Bay|undefined,tone:string,inset:number)=>{
  c.save();trace(to);c.clip()
  c.lineWidth=.1;c.strokeStyle=tone
  // Beside the crown the lines of the two outer rings run parallel to the bay.
  for(let k=0;k<(size===42?80:62);k++){
   if(from&&k*RINGS>3)break
   // The cuts are finer toward the pinion.
   c.globalAlpha=from?1:min(1,.3+k*RINGS/6)
   c.beginPath()
   for(let i=0;i<=720;i++){
    const a=i*tau/720,r=from?reach(to,a,.12)-inset+arch(a)-k*RINGS+.55:k*RINGS+arch(a)
    c.lineTo(sin(a)*r,-cos(a)*r)
   }
   c.stroke()
  }
  c.restore()
 }
 const edge=(bay:Bay,dark:string,light:string)=>{
  c.lineWidth=.06
  trace(bay);c.strokeStyle=dark;c.stroke()
  c.save();c.translate(.03,.05);trace(bay);c.strokeStyle=light;c.stroke();c.restore()
 }
 const tone=size===36?'rgba(118,119,123,.34)':'rgba(118,119,123,.25)'
 lines([15.4,17.6,5.1],BAND,tone,.3)
 const brushed=(bay:Bay)=>{
  c.save();trace(bay);c.clip()
  c.fillStyle='#eeeeed';c.fillRect(-15,-15,30,30)
  for(let i=0;i<2600;i++){
   const a=rand()*tau,from=3+rand()*8,to=from+2+rand()*5
   c.strokeStyle=rand()<.5?`rgba(255,255,255,${.1+.3*rand()})`:`rgba(120,120,122,${.03+.09*rand()})`
   c.lineWidth=.015+.03*rand()
   c.beginPath();c.moveTo(sin(a)*from,cos(a)*from);c.lineTo(sin(a)*to,cos(a)*to);c.stroke()
  }
  c.restore()
 }
 brushed(BAND);edge(BAND,'rgba(150,150,152,.55)','rgba(255,255,255,.9)')
 c.save();trace(RING);c.fillStyle='#efefee';c.fill();c.restore()
 lines(RING,TRACK,tone,.1);edge(RING,'rgba(125,125,128,.75)','rgba(255,255,255,.7)')
 brushed(TRACK);edge(TRACK,'rgba(150,150,152,.5)','rgba(255,255,255,.9)')
 c.save();trace(MIDDLE);c.fillStyle='#f2f2f1';c.fill();c.restore()
 lines(MIDDLE,undefined,tone,0);edge(MIDDLE,'rgba(125,125,128,.75)','rgba(255,255,255,.7)')
 if(size===42){
  // The engraved centre continues across the date bay between II and IIII.
  c.save();c.beginPath();c.moveTo(7,-1.6);c.lineTo(12.7,-4.3);c.lineTo(12.7,4.3);c.lineTo(7,1.6);c.closePath();c.clip()
  lines([14.7,17.6,5.5],undefined,tone,0);c.restore()
 }
 c.fillStyle='#101114'
 // The track bends around the bay with the ring that carries it.
 for(let i=0;i<60;i++){
  const a=i*pi/30,five=i%5===0
  const from=size===36&&five&&i%15?8.5:reach(MIDDLE,a,.12)+.09,to=reach(TRACK,a,.12)-.17
  c.save();c.rotate(a);c.fillRect(five?-.245:-.055,-to,five?.49:.11,size===36?to-from:min(.67,to-from));c.restore()
 }
 c.scale(1/scale,1/scale)
 if(size!==36){
  {
   c.save()
   if(size===33)c.translate(-4.9,9.33)
   else{c.translate(-6.05,11.98);c.scale(1.45,1.45)}
   c.rotate(-.72)
   c.font='bold .38px Arial, sans-serif';c.textAlign='center';c.fillText('CARTIER',0,0,1.65)
   c.restore()
  }
  c.font='600 .42px Arial, sans-serif'
  c.textAlign='center'
  for(const side of [-1,1]){
   c.save();c.rotate(-side*.08)
   c.fillText(side<0?'SWISS':'MADE',0,size===33?12.1:15.86,size===33?1.42:1.8)
   c.restore()
  }
 }
 c.fill(new Path2D(size===33?PRINT33:size===42?PRINT42:PRINT),'evenodd')
})})

/* ---------- Case ---------- */

/** The crown stands in an oval well about this point, inside the hoop that guards it. */
const WELL:Pair=[16.1,0],WELL_X=2.65,WELL_Y=3.38,LIP=.3
const well=(p:number)=>1/hypot(cos(p)/WELL_X,sin(p)/WELL_Y)
const topAt=(r:number)=>r<15.27?TOP:GIRDLE+(TOP-GIRDLE)*sqrt(max(0,1-((r-15.27)/(BODY-15.27))**2))
const backAt=(r:number)=>3.3*(min(r,BACK_R)/BACK_R)**2.7
/** Where a ray from the pinion meets the lip of the well. */
function toWell(angle:number,from:number){
 let r=from
 while(r<16.1){
  const x=sin(angle)*r-WELL[0],y=cos(angle)*r
  if(hypot(x,y)<well(Math.atan2(y,x))+LIP)break
  r+=.01
 }
 return r
}

function buildCase(root:T.Object3D,size:Size){
 const OPENING=opening(size),rim=OPENING[0]+.12
 const beside=asin((WELL_Y+LIP)/WELL[0])
 const lip:[number,number][]=[[-.03,DIAL_Z+.7],[-.01,TOP-.1],[.03,TOP-.03],[.1,TOP]]
 // The body, all around but for the bay.
 const above:Pair[]=[],below:Pair[]=[]
 for(let i=0;i<=22;i++){const a=i/22*pi/2;above.push([rim+(BODY-rim)*sin(a),GIRDLE+(TOP-GIRDLE)*cos(a)])}
 for(let i=1;i<=12;i++){const a=i/12*pi/2;below.push([BODY-.95*(1-cos(a)),GIRDLE-2.55*sin(a)])}
 const outer:Pair[]=[...above,...below,[17.25,3.42],[17.25,3.18],[16,3.2]]
 const sweep=(from:number,to:number,columns:number,rings:number,at:(a:number,j:number)=>Pair)=>grid(columns,rings,(u,v)=>{
  const a=lerp(from,to,u),[r,z]=at(a,Math.round(v*rings))
  return [sin(a)*r,cos(a)*r,z]
 })
 // Its two ends stop along the hoop, and a wall closes them.
 const rows=lip.length+outer.length-1
 put(root,grid(424,rows,(u,v)=>{
  const j=Math.round(v*rows),i=Math.round(u*424),k=min(max(0,i-2),420)/420,wall=i<2||i>422
  let r=0,z=0,end=beside
  if(j>=lip.length){
   [r,z]=outer[j-lip.length]
   end=T.MathUtils.clamp(Math.acos((r*r+WELL[0]**2-lerp(3.72,4.1,smoothstep(r,15.2,16.2))**2)/(2*r*WELL[0])),.1,beside)
  }
  const a=lerp(pi/2+end,pi/2-end+tau,k)
  if(!r)[r,z]=[reach(OPENING,a)+lip[j][0],lip[j][1]]
  if(wall){r-=i===0||i===424?1.4:.02;z=i===0||i===424?lerp(z,GIRDLE,.5):z-.02}
  return [sin(a)*r,cos(a)*r,z]
 }),polish)
 put(root,sweep(pi/2-beside,pi/2+beside,90,lip.length+7,(a,j)=>{
  const start=reach(OPENING,a)
  if(j<lip.length)return [start+lip[j][0],lip[j][1]]
  const r=lerp(start+.1,max(start+.1,toWell(a,start+.1)),(j-lip.length+1)/8)
  return [r,topAt(r)]
 }),polish)
 // The back is convex, brushed from 12 to 6 and cut straight beside the links.
 const flat=(a:number,r:number)=>min(r,16.75/max(.01,abs(cos(a))))
 const middle=11.5
 put(root,sweep(pi/2+beside,pi/2-beside+tau,240,24,(a,j)=>{const r=lerp(flat(a,BACK_R),middle,j/24);return [r,backAt(r)]}),satin)
 put(root,sweep(pi/2-beside,pi/2+beside,60,12,(a,j)=>{const r=lerp(toWell(a,middle),middle,j/12);return [r,backAt(r)]}),satin)
 put(root,sweep(0,tau,240,40,(_,j)=>{const r=middle*(1-j/40);return [r,backAt(r)]}),satin)

 // The hoop: a ring around the well, thinner where it leaves the case.
 const top=(p:number,w:number)=>{
  const r=hypot(WELL[0]+w*cos(p),w*sin(p)),out=smoothstep(cos(p),-.15,1)
  return lerp(topAt(min(r,17)),7.35,out)
 }
 const low=(p:number,w:number)=>lerp(backAt(hypot(WELL[0]+w*cos(p),w*sin(p))),4.1,smoothstep(cos(p),-.15,.85))
 const n=34
 const hoop=grid(144,n,(u,v)=>{
  const p=pi-u*tau,inner=well(p),w=inner+LIP,hi=top(p,w),lo=low(p,w),j=Math.round(v*n)
  // Up the wall of the well, over its lip, and around the outside.
  let d=inner,z=lo+LIP
  if(j>0&&j<=6){const a=(j-1)/5*pi/2;d=inner+LIP*(1-cos(a));z=hi-LIP*(1-sin(a))}
  else if(j>6&&j<=28){
   const a=(j-6)/22*pi,outside=lerp(3.75,4.17,smoothstep(cos(p),-.7,.1))
   d=w+(outside-w)*sin(a)**.75;z=(hi+lo)/2+(hi-lo)/2*cos(a)
  }else if(j>28){const a=(j-28)/6*pi/2;d=w-LIP*sin(a);z=lo+LIP*(1-cos(a))}
  return [WELL[0]+d*cos(p),d*sin(p),z] as Point
 })
 // Both ends of the sweep meet inside the case.
 put(root,hoop,polish)

 // Eight slotted screws and the engraving on the back.
 const under=groupAt(root);under.rotation.y=pi
 for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4,r=15.55,head=groupAt(under,sin(a)*r,cos(a)*r,.05-backAt(r))
  head.rotation.order='ZXY'
  head.rotation.z=-a;head.rotation.x=-Math.atan((backAt(r+.2)-backAt(r-.2))/.4)
  put(head,polar([[.8,-.02],[.74,-.01]]),MAT.darkVoid)
  put(head,polar([[.74,-.1],[.74,.04],[.68,.09],[0,.1]]),polish)
  box(head,MAT.darkVoid,0,0,.1,1.4,.16,.02,.005).rotation.z=[.4,1.9,1.1,2.6,.2,1.5,2.2,.9][i]
 }
 put(under,grid(40,40,(u,v)=>{const x=(u-.5)*24,y=(v-.5)*24;return [x,y,.012-backAt(hypot(x,y))]}),engraved(size))
}
const backs:Partial<Record<Size,T.Material>>={}
const engraved=(size:Size)=>backs[size]??=engraving(24,24,c=>{
 c.fillStyle=size===42?'#39393b':'rgba(84,84,86,.9)'
 // The signature is the first word on the back of the Tank Louis.
 const name=BACK.split(/(?<=Z)/i).filter(p=>Number(/^M\s*\S+?[ ,](-?[\d.]+)/.exec(p)?.[1])<-4.9).join('')
 c.save();c.translate(-.1,-.35);c.scale(size===42?1.37:1.02,1.02);c.fill(new Path2D(name),'evenodd');c.restore()
 const curved=(text:string,r:number,middle:number,size:number,step:number)=>{
  c.font=`500 ${size}px Arial, Helvetica, sans-serif`;c.textAlign='center';c.textBaseline='alphabetic'
  const widths=[...text].map(ch=>c.measureText(ch).width+step),total=widths.reduce((s,w)=>s+w,0)
  let at=-total/2
  ;[...text].forEach((ch,i)=>{
   const a=middle-(at+widths[i]/2)/r
   c.save();c.rotate(a);c.fillText(ch,0,r);c.restore()
   at+=widths[i]
  })
 }
 curved(size===42?'000000XX   3765':size===33?'000000XX':'000000XX   3489',size===42?7.6:6.3,0,1.15,.1)
 curved('AUTOMATIC',size===42?9:8.1,0,1.15,.1)
 curved('STAINLESS STEEL',size===42?10.4:9.9,0,1.15,.1)
 curved('WATER RESISTANT',11.75,.5,1.15,.1);curved('SWISS MADE',11.75,-.62,1.15,.1)
},0xffffff)

/** A polished block beside the first link, which ends in a round nose. */
function buildLugs(root:T.Object3D,size:Size,scale:number){
 const inside=sizes[size].inner/scale+.05,tip=size===33?8.82:9.27
 root.scale.y=sizes[size].length/(38.3*scale)
 const y0=13.6,y1=19.15,links=new Links(),shape:Vertex[]=[]
 const add=(y:number,z:number)=>shape.push({y,z,t:(y-y0)/(y1-y0)})
 add(y0,3);add(y0,6.35)
 for(let i=1;i<=8;i++){const u=i/8;add(lerp(y0,17.6,u),lerp(6.35,5.72,u**1.6))}
 for(let i=1;i<14;i++){const a=i/14*pi;add(17.6+1.55*sin(a)**.8,4.02+1.7*cos(a))}
 add(17.4,2.32);add(15.5,2.5)
 links.bar(caseFrame,shape,{left:[inside,inside],right:[10.98,tip],face:polish,bevel:.16})
 links.bar(caseFrame,shape,{left:[-10.98,-tip],right:[-inside,-inside],face:polish,bevel:.16})
 for(const angle of [0,pi])links.build(groupAt(root,0,0,0,angle))
}

/** A brushed ball that ends in a toothed ring, with a blue spinel set in its cap. */
function buildCrown(root:T.Object3D){
 const crown=groupAt(root,13,0,5.6)
 crown.rotation.y=pi/2
 const ball:Pair[]=[[.9,-.4],[.9,.62]]
 for(let i=1;i<=14;i++){const a=i/14*pi/2;ball.push([.9+2.1*sin(a)**.8,.62+1.6*(1-cos(a))])}
 put(crown,polar(ball.reverse()),metal('steel','soft'))
 put(crown,polar([[2.7,2.16],[3.05,2.2],[3.17,2.3],[3.17,2.74],[3.05,2.84],[2.7,2.88]],30,.17,undefined,.6),polish)
 put(crown,polar([[2.95,2.8],[2.98,2.9],[2.9,3.2],[2.62,3.42],[2.45,3.5],[2.38,3.44]]),polish)
 const stone:Pair[]=[]
 for(let i=0;i<=16;i++){const a=i/16*pi/2;stone.push([2.4*sin(a),3.42+1.36*cos(a)])}
 put(crown,polar(stone),MAT.blueCabochon)
}

/* ---------- Bracelet ---------- */

function buildBand(root:T.Object3D,a:number,b:number,size:Size){
 const {thick,width,end:claspWidth,inner,pitch,height,length}=sizes[size]
 // Leave room for the button plate as the wider clasp rolls over a large wrist.
 const clearance=thick+.62+max(0,29-a)*.07+(size===42?smoothstep(a,31,36)*1.15:0)
 const path=new BandPath(wristCurve(a,b,length/2+.7,5.35*height/HEIGHT,clearance))
 // Each brushed piece lies in the openings of two H-shaped links and turns with neither of them alone.
 const bridge=(links:Links,from:T.Vector3,to:T.Vector3,station:number)=>{
  const along=to.clone().sub(from),length=along.length();along.normalize()
  const up=new T.Vector3(0,-along.z,along.y),origin=from.clone().lerp(to,.5).addScaledVector(up,-thick/2-.05)
  links.bar({origin,along,up,station},linkProfile(length,{thick:thick-.1,arch:.42,roll:.8}),{left:[.05-inner,.05-inner],right:[inner-.05,inner-.05],face:satin,edge:satin,side:polish,bevel:.1})
 }
 const cross=.31
 let before=0,middle=0
 const notch=(s0:number,s1:number,end:boolean)=>lerp(s0,s1,end?.5+cross/2:.5-cross/2)
 const screw=new T.CylinderGeometry(.56,.56,.05,24).rotateZ(pi/2),slot=new T.BoxGeometry(.03,1,.13)
 let count=0
 buildPlates(root,{
  path,thick,width,claspWidth,pitch,least:4,taperLength:18,
  plate(links,frame,{index,last,length,start:w0,end:w1}){
   const half=(w0+w1)/4
   const start=before,end=2*frame.station!-start
   before=end
   const rail=linkProfile(length-.14,{thick,arch:.62,roll:.95})
   for(const s of [-1,1])links.bar(frame,rail,{left:[s<0?-w0/2:inner,s<0?-w1/2:inner],right:[s<0?-inner:w0/2,s<0?-inner:w1/2],face:polish,bevel:.12})
   // The bar of the H lies level with the rails.
   const reachY=length*cross/2,bar=linkProfile(2*reachY,{thick,arch:.03,roll:.12})
   links.bar(frame,bar,{left:[-inner-.05,-inner-.05],right:[inner+.05,inner+.05],face:polish,bevel:.02})
   const at=(s:number)=>path.at(s)
   if(!index)bridge(links,new T.Vector3(0,size===36?17.05:size*.465,6.05*height/HEIGHT),at(notch(start,end,false)-.12),1)
   if(!last){
    const next=end+(end-start)
    bridge(links,at(notch(start,end,true)+.3),at(notch(end,next,false)-.12),end)
   }else middle=end-notch(start,end,true)-.3
   // The halves turn 180 degrees, putting the screw heads on opposite edges.
   if(index||size===33)for(const y of [-1,1])for(const s of size===33?[1]:[-1,1]){
    const place=y*(length/2-1.5),edge=size===33?lerp(w0,w1,place/length+.5)/2:half
    links.part(frame,screw.clone().translate(0,place,-.1),polish,s*edge)
    links.part(frame,slot.clone().rotateX(.5+count++*.9).translate(0,place,-.1),MAT.darkVoid,s*(edge+.03))
   }
  },
  // One brushed piece bridges the two halves and stays with the lower one. The 42 has two release buttons on the centre plate.
  clasp:{half:0,build(space){
   const piece=space.piece('clasp-cover',6)
   piece.tile({x:[.05-inner,inner-.05],s:[-middle,middle],top:-.05,low:.1-thick,face:satin,edge:polish,bevel:.12})
   piece.done()
   if(size===42)base(space,0,space.width/2+.12,[1.25,5.4,1.9],polish)
   foldTwice(space,size===42?1:0)
  }}
 })
}

/* ---------- Watch ---------- */

let dateWheel:T.Material|undefined
function buildDate(p:T.Object3D){
 const date=groupAt(p,9.1,0,.015)
 date.scale.y=.8
 put(date,polar([[1.36,.02],[1.57,.08],[1.72,.08],[1.78,0]]),MAT.darkVoid)
 put(date,polar([[1.39,.03],[1.47,.062],[1.59,.09]]),satin)
 dateWheel??=sharedStd({roughness:.6,map:windowTex(2.88,2.88,{date:13},(c,roll)=>{
  const shade=c.createRadialGradient(.15,.34,.65,.15,.34,1.68)
  shade.addColorStop(0,'#f6f5f2');shade.addColorStop(.68,'#eae9e6');shade.addColorStop(1,'#77746f')
  c.fillStyle=shade;c.fillRect(-1.44,-1.44,2.88,2.88)
  c.strokeStyle='#151518'
  roll('date',[-1.44,-1.44,2.88,2.88],value=>figures(c,value,{x:0,y:0,height:1.35,pen:.23,one:.94,two:2.17}),'down')
 })})
 put(date,new T.CircleGeometry(1.44,64),dateWheel,0,0,.012)
}

const ballonBleu=(size:Size)=>(a:number,b:number)=>{
 const watch=new T.Group(),root=groupAt(watch),scale=size===36?1:size/36.6
 const OPENING=opening(size),DIAL_EDGE:Bay=[OPENING[0]-.45,17.6,5.5]
 root.scale.set(scale,scale,sizes[size].height/HEIGHT)
 buildCase(root,size)
 buildLugs(groupAt(root),size,scale)
 buildCrown(root)

 const p=groupAt(root,0,0,DIAL_Z)
 put(p,grid(720,1,(u,v)=>{const a=u*tau,r=v*(reach(DIAL_EDGE,a)+.12);return [sin(a)*r,cos(a)*r,0]}),getDial(size)).receiveShadow=true
 const disc=(p.children.at(-1) as T.Mesh).geometry.attributes
 for(let i=0;i<disc.position.count;i++)disc.uv.setXY(i,.5+disc.position.getX(i)/29.9,.5+disc.position.getY(i)/29.9)

 // Between the dial and the bezel: a bright step, then the dark seal of the crystal.
 put(root,bays([[DIAL_EDGE,.02,DIAL_Z],[DIAL_EDGE,.06,DIAL_Z+.42],[DIAL_EDGE,.2,DIAL_Z+.5],[OPENING,-.12,TOP-.22]]),polish)
 put(root,bays([[OPENING,-.14,TOP-.12],[OPENING,-.02,TOP-.12]]),MAT.pvd)

 if(size===42)buildDate(p)

 // Blued sword hands, set as in the photo.
 for(const [name,z,angle,long,wide,w,neck,hub] of [['hour',.42,57.1,7.2,6.3,.4,.33,1.12],['minute',.78,-51.5,10.7,9.5,.37,.3,.96]] as const){
  const hour=name==='hour'
  const pose=size===33?(hour?55:-58):size===42?(hour?55:-51.5):angle
  const hand=handAt(p,name,z,pose*pi/180)
  if(size!==36)hand.scale.y=(size===33?(hour?5.92:8.05):(hour?8.15:12.35))/(long*scale)
  slab(hand,([[-neck,0],[-w,wide],[0,long],[w,wide],[neck,0]] as Pair[]).map(([x,y]):Pair=>[x-sign(x)*.02,y]),MAT.bluedHand,0,.1,.02)
  put(hand,polar([[hub,0],[hub,.13],[hub-.05,.17],[0,.17]]),MAT.bluedHand)
 }
 const seconds=handAt(p,'seconds',1.08,(360-(size===33?230:size===42?137:236.3))*pi/180)
 if(size!==36){
  seconds.scale.y=(size===33?8.13:12.2)/(10.95*scale)
  slab(seconds,[[-.18,0],[-.26,-4.55],[.26,-4.55],[.18,0]],MAT.bluedHand,.02,.05,.012)
 }
 slab(seconds,[[-.12,0],[-.05,10.95],[.05,10.95],[.12,0]],MAT.bluedHand,.02,.05,.012)
 put(seconds,polar([[.78,0],[.78,.13],[.73,.17],[0,.17]]),MAT.bluedHand)
 put(p,polar([[.22,1.2],[.22,1.3],[.17,1.34],[.1,1.34],[.08,1.3],[0,1.3]]),MAT.steel)

 // The sapphire is a cap of a sphere. Beside the crown it is cut straight down to the bezel.
 const dome=(r:number)=>HEIGHT-r*r/78
 put(root,grid(240,16,(u,v)=>{const a=u*tau,r=v*(reach(OPENING,a)-.05);return [sin(a)*r,cos(a)*r,dome(r)]}),MAT.crystal).renderOrder=1
 put(root,grid(360,1,(u,v)=>{const a=u*tau,r=reach(OPENING,a)-.05;return [sin(a)*r,cos(a)*r,v?TOP-.15:dome(r)]}),MAT.crystal).renderOrder=1

 fitBand(watch,a,b,(band,a,b)=>buildBand(band,a,b,size))
 return watch
}

export const models:Models={
 'cartier-ballon-bleu-33':ballonBleu(33),
 'cartier-ballon-bleu-36':ballonBleu(36),
 'cartier-ballon-bleu-42':ballonBleu(42)
}
