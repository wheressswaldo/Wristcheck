import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {buildLugs,traced} from '../../case.ts'
import {citizenClasp} from '../../clasp.ts'
import {buildScreen,lcdPanel,SAYS} from '../../digital.ts'
import type {Field,Sign} from '../../digital.ts'
import {along,signature} from '../../dial-print.ts'
import {box,coin,facets,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {NUM3,NUM9} from '../../print/skyhawk-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// JY8078-52L, Citizen Promaster Skyhawk A-T "Blue Angels" (45 mm, Caliber U680, radio-controlled Eco-Drive ana-digi).
// Sizes in mm, measured on Citizen's front photo (28.43 px/mm, centre 644, 1022) and crown-side profile.

const {PI:pi,sin,cos,log10}=Math
const {steel:polish,steelSatin:satin,creamLume:lume}=MAT

const DIAL_Z=10.3
const FACE=14.95,RING=18.45
const TOP=13.85
const YELLOW=0xf2c41c,YEL='#f2c41c',WHITE='#eef1f4'

const darkMat=sharedStd({color:0x0e1322,roughness:.55,envMapIntensity:.3})
const whitePaint=sharedStd({color:0xf2f4f6,roughness:.32,envMapIntensity:1.1})
const yellowPaint=sharedStd({color:YELLOW,roughness:.34,envMapIntensity:.8})
const navy=sharedStd({color:0x141d42,metalness:.72,roughness:.34,envMapIntensity:1.1})

const rad=(deg:number)=>deg*pi/180
/** A point `r` from the middle, `deg` clockwise from 12. */
const at=(r:number,deg:number):Pair=>[r*sin(rad(deg)),r*cos(rad(deg))]

/* ---------- Case, crown and pushers ---------- */

const deck=traced([[0,10.0],[12,9.9],[16,9.2],[19,8.1],[21.5,6.4],[24,4.6]])
const edge=traced([[0,20.9],[6,20.0],[10,18.7],[14,16.9],[17,15.6],[20.5,14.3],[23,13.3],[24,12]])
const guard={shoulder:3.6,width:(y:number)=>y<=3.6||y>=9?0:Math.max(0,(y<5?23.0:23.0-(y-5)*.75)-edge(y))*Math.min(1,(y-3.6)*3)*Math.min(1,(9-y))}

function housing(root:T.Group){
 put(root,polar([[14,1.6],[17.6,1.8],[19.5,2.3],[20.5,3.0],[20.8,3.8],[20.8,9.8],[20.6,10.2]]),satin)
 buildLugs(root,{
  inner:11.04,length:24,clip:20.4,edge,top:deck,guard,
  bottom:traced([[0,2.4],[12,2.2],[17.5,1.6],[21,1.1],[24,.8]]),
  tip:.85,rake:.95,bevel:.45,fall:.35,belly:.05,face:satin,flank:satin,edgeFinish:polish
 })
 // The two broad guards between the crown and the pushers.
 for(const s of [1,-1]){
  const plate:Pair[]=[[19.6,3.5*s],[23,3.9*s],[23,5.6*s],[21.6,8.6*s],[18.8,9.2*s]]
  slab(root,s>0?plate:[...plate].reverse(),satin,3.2,5.8,.35)
 }
 // Steel back with the squadron's crest in the middle.
 put(root,polar([[0,.12],[11,.12]]),satin)
 put(root,polar([[9.6,0],[14.6,0],[15.6,.25],[18.2,1.3],[18.9,1.9]]),satin)
 put(root,polar([[9.3,.12],[9.6,0]]),polish)
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,new T.RingGeometry(9.7,15.2,96),backPrint(),0,0,.03)
 put(back,new T.CircleGeometry(9.3,96),crest(),0,0,-.1)

 // Crown at 3 and the two pushers, inside 'buttons' so that the case measures without them.
 const buttons=groupAt(root);buttons.name='buttons'
 const crown=groupAt(buttons,20.9,0,6.0)
 crown.rotation.y=pi/2
 knurl(crown,3.25,.5,3.9,30)
 put(groupAt(crown,0,0,4.16),new T.PlaneGeometry(4.4,4.4),capMark(),0,0,.02)
 for(const deg of [59,121]){
  const arm=groupAt(buttons,0,0,6.0,rad(90-deg))
  const push=groupAt(arm,20.3,0,0)
  push.rotation.y=pi/2
  knurl(push,2.8,.6,3.4,28)
  put(push,polar([[0,5.9],[1.6,5.85],[2.05,5.5],[2.05,3.7]]),polish)
  box(arm,satin,20.3,0,0,2,5.4,4.6,.5)
 }
}

const capMark=once(()=>sharedStd({color:0x3b3f45,roughness:.5,transparent:true,map:canvasTex(256,256,c=>{
 c.translate(128,128);c.scale(52,52);c.fillStyle='#fff'
 c.fill(new Path2D(PROMASTER))
})}))
/** A diamond knurl: rows of small pyramids round a crown that runs along Z. */
function knurl(parent:T.Object3D,radius:number,from:number,to:number,n:number){
 const rows=Math.max(2,Math.round((to-from)/(tau*radius/n))),step=(to-from)/rows,faces:[number,number,number][][]=[]
 const point=(i:number,z:number,r:number):[number,number,number]=>[r*cos(i*tau/n),r*sin(i*tau/n),z]
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const o=j%2/2,z=from+j*step
  const corners=[point(i+o,z,radius-.22),point(i+o+1,z,radius-.22),point(i+o+1,z+step,radius-.22),point(i+o,z+step,radius-.22)]
  const top=point(i+o+.5,z+step/2,radius)
  for(let k=0;k<4;k++)faces.push([corners[k],corners[(k+1)%4],top])
 }
 facets(parent,faces,satin)
 put(parent,polar([[radius-.22,to],[radius-.5,to+.25],[0,to+.25]]),polish)
 put(parent,polar([[radius*.6,from-.9],[radius*.6,from],[radius-.22,from]]),satin)
}
const PROMASTER='M-.18 -1.9V1.3L-.9 .5L-2.3 1.3ZM.18 -1.9V1.3L.9 .5L2.3 1.3Z'

const backPrint=once(()=>sharedStd({color:0x26292e,roughness:.6,transparent:true,map:dialCanvas(1536,15.2,c=>{
 c.fillStyle=c.strokeStyle='#fff';c.lineWidth=.1
 for(const r of [10.1,14.9]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 along(c,'SKYHAWK',-34,34,11.3,'700 1.7px Arial, Helvetica, sans-serif')
 along(c,'ECO-DRIVE',52,128,11.3,'700 1.5px Arial, Helvetica, sans-serif')
 along(c,'A\u00b7T',168,192,11.3,'700 1.8px Arial, Helvetica, sans-serif')
 along(c,'CITIZEN',236,304,11.3,'700 1.5px Arial, Helvetica, sans-serif')
 along(c,'CITIZEN WATCH CO.',-40,40,13.7,'600 1.05px Arial, Helvetica, sans-serif')
 along(c,'ST. STEEL',55,95,13.7,'600 1px Arial, Helvetica, sans-serif')
 along(c,'JAPAN',110,135,13.7,'600 1px Arial, Helvetica, sans-serif')
 along(c,'WATER RESIST 20BAR',150,215,13.7,'600 1px Arial, Helvetica, sans-serif')
 along(c,'U680-S115701',222,262,13.7,'600 1px Arial, Helvetica, sans-serif')
 along(c,'SAPPHIRE',272,302,13.7,'600 1px Arial, Helvetica, sans-serif')
 along(c,'SERVICE CENTER  DO NOT OPEN',-58,58,12.45,'600 .95px Arial, Helvetica, sans-serif')
 along(c,'ANTIMAGNETIC',205,245,12.45,'600 .9px Arial, Helvetica, sans-serif')
 along(c,'861020219',160,200,12.45,'600 .95px Arial, Helvetica, sans-serif')
})}))

function jet(c:CanvasRenderingContext2D,x:number,y:number){
 c.save();c.translate(x,y)
 c.fill(new Path2D('M0 -1.05L.2 -.3L.85 .25V.45L.2 .25L.15 .65L.4 .9H-.4L-.15 .65L-.2 .25L-.85 .45V.25L-.2 -.3Z'))
 c.restore()
}
/** The Blue Angels crest, simplified: the shield halved by its bend, a cloud with four jets, a seal and the ribbon. */
const crest=once(()=>sharedStd({roughness:.25,metalness:.1,envMapIntensity:.9,map:dialCanvas(1024,9.3,c=>{
 const BLUE='#18215c'
 c.fillStyle=BLUE;c.fillRect(-10,-10,20,20)
 const shield=new Path2D('M-5 -5.9L-2.8 -6.6L0 -5.8L2.8 -6.6L5 -5.9Q5.7 -1.5 4 1.6Q2.6 3.9 0 5.1Q-2.6 3.9 -4 1.6Q-5.7 -1.5 -5 -5.9Z')
 c.save();c.clip(shield);c.fillStyle=YEL
 c.beginPath();c.moveTo(-6,-6.6);c.lineTo(5,5.6);c.lineTo(-6,5.6);c.closePath();c.fill()
 c.strokeStyle=BLUE;c.lineWidth=.95;c.beginPath();c.moveTo(-5.4,-6);c.lineTo(4.4,4.9);c.stroke()
 c.strokeStyle=YEL;c.lineWidth=.5;c.stroke()
 c.restore()
 c.strokeStyle=YEL;c.lineWidth=.32;c.stroke(shield)
 c.fillStyle='#f4f6fa'
 for(const [x,y,r] of [[1.3,-4.2,1.05],[2.6,-4.3,1.1],[3.2,-3,1.05],[2.2,-2.6,1.6],[2.8,-1.2,1.15],[3.3,-.3,.8],[1.3,-3.2,1.1]]){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 c.fillStyle=BLUE
 for(const [x,y] of [[1.55,-3.6],[2.95,-3.45],[1.65,-2],[3,-1.85]]){c.save();c.translate(x,y);c.rotate(-.7);c.scale(.62,.62);jet(c,0,0);c.restore()}
 c.fillStyle=BLUE;c.beginPath();c.arc(-2,.4,1.7,0,tau);c.fill()
 c.fillStyle='#f4f6fa';c.beginPath();c.arc(-2,.4,1.2,0,tau);c.fill()
 c.fillStyle=BLUE;c.fill(new Path2D('M-3.1 .9Q-2.4 .2 -2.3 -.6L-1.9 -.2L-1.5 .1L-2 .5Q-1.2 .8 -.9 1.1Q-2 1.7 -3.1 .9Z'))
 c.fillStyle=YEL;c.fill(new Path2D('M-4 1.6Q-3 2 -2.3 1.8H-1.7Q-1 2 0 1.6Q-.7 2.5 -1.6 2.5L-2 3L-2.4 2.5Q-3.3 2.5 -4 1.6Z'))
 const ribbon=new Path2D('M-6.6 4.2L-4.9 4.6Q0 6.8 4.9 4.6L6.6 4.2L5.8 5.3L6.3 6.2L5 6.3Q0 8.9 -5 6.3L-6.3 6.2L-5.8 5.3Z')
 c.fillStyle=BLUE;c.fill(ribbon);c.lineWidth=.28;c.stroke(ribbon)
 c.fillStyle=YEL;c.textAlign='center';c.textBaseline='middle';c.font='700 1.25px Georgia, serif'
 const word='BLUE ANGELS',widths=[...word].map(l=>c.measureText(l).width)
 let x=-widths.reduce((a,b)=>a+b)/2
 ;[...word].forEach((l,i)=>{const m=x+widths[i]/2;x+=widths[i];c.save();c.translate(m,6.9-m*m*.052);c.rotate(Math.atan(-.104*m));c.fillText(l,0,0);c.restore()})
})}))

/* ---------- Turning slide-rule bezel ---------- */

const bezelFace=once(()=>sharedStd({roughness:.34,metalness:.2,envMapIntensity:.95,map:dialCanvas(2560,21.05,c=>{
 c.fillStyle='#0d142e';c.fillRect(-22,-22,44,44)
 c.save();c.scale(19.05/15.58,19.05/15.58)
 // Sizes inside are given as on a rule whose ticks end at 15.58.
 drawBezelScale(c)
 c.restore()
})}))
/** Outer scale: ticks from 18.45 outward, numerals at 20 mm, 60 at 12. Drawn in units of 15.58/19.05 mm. */
function drawBezelScale(c:CanvasRenderingContext2D){
 const k=15.58/19.05
 c.textAlign='center';c.textBaseline='middle'
 const spin=(n:number)=>tau*log10(n/60)
 for(let i=100;i<1000;i++){
  const n=i/10,step=n<15?1:n<30?2:n<60?5:10
  if(i%step)continue
  const major=n<25?i%10===0:n<60?i%50===0:i%100===0
  c.save();c.rotate(spin(n))
  c.fillStyle=WHITE
  c.fillRect(-(major?.19:.12)*k/2,-19.35*k,(major?.19:.12)*k,(major?.9:.62)*k)
  c.restore()
 }
 const labels=[10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,30,35,40,45,50,55,60,70,80,90]
 for(const n of labels){
  c.save();c.rotate(spin(n));c.translate(0,-20.02*k)
  if(n===10){c.fillStyle=WHITE;c.fillRect(-.78*k,-.55*k,1.56*k,1.1*k)}
  c.fillStyle=n===10?'#0d142e':WHITE
  c.font=`700 ${(n<30&&n>10?1.32:1.62)*k}px Arial, Helvetica, sans-serif`
  c.fillText(String(n),0,.03)
  c.restore()
 }
 for(const [text,n] of [['LITERS',47.6],['FUEL LBS.',75.5],['OIL LBS.',94.5],['IMP.',10.55],['GAL.',11.5],['U.S.',12.55],['GAL.',13.55],['KG',16.45],['LBS.',36.8]] as const){
  c.save();c.rotate(spin(n));c.translate(0,-20.02*k)
  c.fillStyle=WHITE;c.font=`700 ${(n>15&&n<17?.7:.92)*k}px Arial, Helvetica, sans-serif`
  c.fillText(text,0,.03)
  c.restore()
 }
 for(const n of [47.6,75.5,11.25,13.3,16.1,36]){
  c.save();c.rotate(spin(n));c.fillStyle=WHITE
  c.beginPath();c.moveTo(-.28*k,-19.55*k);c.lineTo(.28*k,-19.55*k);c.lineTo(0,-19.02*k);c.closePath();c.fill();c.restore()
 }
 c.fillStyle=WHITE;c.beginPath();c.moveTo(-.38*k,-19.55*k);c.lineTo(.38*k,-19.55*k);c.lineTo(0,-18.8*k);c.closePath();c.fill()
}

/** A curved plate between two radii, `deg` clockwise from 12. */
function arcPlate(from:number,to:number,r0:number,r1:number):Pair[]{
 const n=10,a=Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
 return [...a.map(d=>at(r1,d)),...a.reverse().map(d=>at(r0,d))]
}

function bezel(root:T.Group){
 put(root,polar([[21,TOP],[21.35,TOP-.25],[21.55,TOP-.7],[21.55,11.0],[21.1,10.45],[20,10.2]],96,.42),navy)
 const top=new T.RingGeometry(RING,21.05,192),{position,uv}=top.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/42.1,.5+position.getY(i)/42.1)
 put(root,top,bezelFace(),0,0,TOP+.005)
 put(root,polar([[RING,TOP-.5],[RING,TOP]]),navy)
 // Six raised grips with a yellow bar.
 for(let i=0;i<6;i++){
  const d=i*60
  slab(root,arcPlate(d-10,d+10,20.7,21.72),navy,10.9,TOP+.07-10.9,.14)
  slab(root,arcPlate(d-7.4,d+7.4,20.95,21.6),yellowPaint,TOP+.14,.14,.03)
 }
}

/* ---------- Inner ring with the fixed scale, and crystal ---------- */

const ringFace=once(()=>sharedStd({roughness:.42,metalness:.05,envMapIntensity:1.5,map:dialCanvas(2560,RING,c=>{
 c.fillStyle='#1b2b55';c.fillRect(-19,-19,38,38)
 c.fillStyle='#0d1430';c.beginPath();c.arc(0,0,RING,0,tau);c.arc(0,0,18.05,0,tau,true);c.fill()
 c.strokeStyle='rgba(220,230,255,.55)';c.lineWidth=.07
 c.beginPath();c.arc(0,0,16.15,0,tau);c.stroke()
 c.beginPath();c.arc(0,0,17.95,0,tau);c.stroke()
 c.textAlign='center';c.textBaseline='middle'
 const spin=(n:number)=>tau*log10(n/60)
 for(let i=100;i<1000;i++){
  const n=i/10,step=n<15?1:n<30?2:n<60?5:10
  if(i%step||(i>585&&i<615))continue
  const major=n<25?i%10===0:n<60?i%50===0:i%100===0
  c.save();c.rotate(spin(n));c.fillStyle=WHITE
  c.fillRect(-(major?.15:.09)/2,-(major?17.8:17.45),major?.15:.09,major?1.3:.85)
  c.restore()
 }
 const text=(t:string,deg:number,r:number,size:number,color=WHITE)=>{
  c.save();c.rotate(rad(deg));c.translate(0,-r);c.fillStyle=color
  c.font=`700 ${size}px Arial, Helvetica, sans-serif`;c.fillText(t,0,0);c.restore()
 }
 for(const n of [11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,30,35,40,45,50,55,70,80,90])
  text(String(n),360*log10(n/60)+(n<60?360:0),15.5,n<30?1.0:1.2)
 text('NAUT.',-97,15.5,.72);text('STAT.',-72,15.5,.72);text('NO',-33,15.55,.78)
 text('KM.',7,15.45,.78);text('RX',0,16.75,.9,YEL)
 for(const [t,d] of [['H',36],['M',54],['L',71]] as const)text(t,d,15.45,.9,YEL)
 c.save();c.rotate(rad(80));c.translate(0,-15.45);c.fillStyle=YEL;c.fillRect(-.6,-.45,1.2,.9)
 c.fillStyle='#0d1430';c.font='700 .7px Arial, Helvetica, sans-serif';c.fillText('10',0,0);c.restore()
 for(const [d,color] of [[-94,YEL],[-72,YEL]] as const){
  c.save();c.rotate(rad(d));c.fillStyle=color
  c.beginPath();c.moveTo(-.42,-16.3);c.lineTo(.42,-16.3);c.lineTo(0,-15.85);c.closePath();c.fill();c.restore()
 }
 c.strokeStyle=WHITE;c.lineWidth=.13
 c.beginPath();c.moveTo(-.55,-16.25);c.lineTo(.25,-16.25);c.lineTo(-.15,-15.75);c.closePath();c.stroke()
 c.fillStyle=YEL;c.beginPath();c.moveTo(.3,-15.75);c.lineTo(.75,-15.75);c.lineTo(.52,-16.15);c.closePath();c.fill()
})}))

function ring(root:T.Group){
 const g=polar([[FACE,DIAL_Z],[RING,TOP-.5]]),{position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*RING),.5+position.getY(i)/(2*RING))
 put(root,g,ringFace())
 put(root,polar([[RING,TOP-.3],[RING,TOP],[18.2,TOP+.1],[0,TOP+.1]]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

interface Sub {x:number;y:number;r:number}
const UTC:Sub={x:0,y:7.3,r:4.95},AREA:Sub={x:-7.25,y:4.0,r:2.8},DAY24:Sub={x:7.35,y:4.0,r:2.95}
const MODE={x:.05,y:-7.1}

/** Canvas Y runs down, so every height is given as in the model and turned here. */
const dialFace=once(()=>sharedStd({roughness:.46,metalness:.1,envMapIntensity:.85,map:dialCanvas(3072,FACE,c=>{
 c.fillStyle='#161f3f';c.fillRect(-15,-15,30,30)
 c.textAlign='center';c.textBaseline='middle'
 // The black minute track outside, a lighter blue band inside it and the edge of the middle plate.
 for(const [out,inner,color] of [[FACE,13.3,'#0a0f22'],[13.3,11.4,'#223466'],[11.4,11.1,'#0c1126']] as const){
  c.fillStyle=color;c.beginPath();c.arc(0,0,out,0,tau);c.arc(0,0,inner,0,tau,true);c.fill()
 }
 // Fine grooves round the dial.
 const rnd=seeded(8078)
 for(let r=10.6;r<FACE;r+=.17){
  c.strokeStyle=rnd()>.5?'rgba(120,150,220,.14)':'rgba(0,0,0,.28)';c.lineWidth=.07
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
  const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,-y,r,0,tau);c.fill()}
 const text=(t:string,x:number,y:number,size:number,color=WHITE,weight=700)=>{
  c.fillStyle=color;c.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;c.fillText(t,x,-y)
 }
 const line=(x:number,y:number,u:number,v:number,color=WHITE,w=.13)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,-y);c.lineTo(u,-v);c.stroke()
 }
 const radial=(s:Sub,deg:number,r0:number,r1:number,color:string,w:number)=>{
  const [a,b]=at(r0,deg),[u,v]=at(r1,deg);line(s.x+a,s.y+b,s.x+u,s.y+v,color,w)
 }
 // Minute marks between the hour markers.
 c.fillStyle=WHITE
 for(let i=0;i<60;i++)if(i%5){c.save();c.rotate(i*tau/60);c.fillRect(-.09,-14.75,.18,.85);c.restore()}
 // UTC dial.
 disc(UTC.x,UTC.y,UTC.r+.18,'#aab3c4');disc(UTC.x,UTC.y,UTC.r,'#131a33')
 for(let i=0;i<48;i++){
  const hour=i%2===0,h=i/2
  if(h%6===0)continue
  radial(UTC,i*7.5,UTC.r-(hour?.85:.4),UTC.r-.08,hour?(h%2?YEL:YEL):WHITE,hour?.2:.16)
 }
 text('24',0,UTC.y+3.65,1.3,YEL);text('12',0,UTC.y-3.6,1.2);text('6',3.6,UTC.y,1.2);text('18',-3.45,UTC.y,1.2)
 c.fillStyle=WHITE;signature(c,'CITIZEN',0,-(UTC.y+2.0),5.7,1.2,6)
 c.fillStyle=WHITE;c.fillRect(-1.05,-(UTC.y-1.45),2.1,1.1)
 text('UTC',0,UTC.y-2.0,.95,'#131a33')
 // Radio area dial at ten.
 disc(AREA.x,AREA.y,AREA.r+.1,'#0e142a')
 c.lineWidth=.55
 for(const [a,b,color] of [[-105,-78,'#f08a1a'],[-72,-45,'#f5a81c'],[-39,-12,YEL],[-6,18,YEL]] as const){
  c.strokeStyle=color;c.beginPath();c.arc(AREA.x,-AREA.y,AREA.r-.3,rad(a-90),rad(b-90));c.stroke()
 }
 text('USA',AREA.x-1.25,AREA.y,.82);text('EUR',AREA.x-.7,AREA.y-.95,.82);text('JPN',AREA.x+1.4,AREA.y-.9,.82);text('CHN',AREA.x+.15,AREA.y-1.95,.82)
 for(const [x,y] of [[-2.25,-.6],[-1.3,-1.65],[1.55,-1.65]]){line(AREA.x+x,AREA.y+y,AREA.x+x,AREA.y+y-.75,WHITE,.12);line(AREA.x+x,AREA.y+y-.75,AREA.x+x+.25,AREA.y+y-.45,WHITE,.12)}
 // 24-hour dial at two.
 disc(DAY24.x,DAY24.y,DAY24.r+.1,'#0e142a')
 for(let i=0;i<24;i++)if(i)radial(DAY24,i*15,DAY24.r-(i%6?.45:.75),DAY24.r-.08,i%3?WHITE:YEL,i%3?.1:.18)
 text('24',DAY24.x,DAY24.y+2.15,.95)
 c.strokeStyle=YEL;c.lineWidth=.18
 for(const [a,b] of [[22,62],[78,118]]){c.beginPath();c.arc(DAY24.x,-DAY24.y,DAY24.r-.05,rad(a-90),rad(b-90));c.stroke()}
 // Promaster mark, Eco-Drive and the yellow ribbon.
 c.save();c.translate(-6.0,3.4);c.scale(.42,.42);c.fillStyle=WHITE;c.fill(new Path2D(PROMASTER));c.restore()
 text('Eco-Drive',-6.0,-4.5,1.08,WHITE,'italic 600' as unknown as number)
 const ribbon=new Path2D('M-9.55 5.05L-8.2 5.2Q-6 6.1 -3.8 5.2L-2.45 5.05L-3.15 5.85L-2.85 6.55L-3.75 6.6Q-6 7.75 -8.25 6.6L-9.15 6.55L-8.85 5.85Z')
 c.fillStyle='#131a33';c.fill(ribbon);c.strokeStyle=YEL;c.lineWidth=.24;c.stroke(ribbon)
 c.fillStyle=YEL;c.font='700 .66px Georgia, serif';c.fillText('BLUE ANGELS',-6,6.45)
 // Mode dial at six.
 line(.1,-3.6,.1,-6.1,'#c8ccd6');line(-1.3,-3.95,1.5,-3.95,'#c8ccd6')
 for(const y of [-5.65,-7.15])line(-1.7,y,1.9,y,'#c8ccd6')
 line(-1.3,-9.3,1.5,-9.3,'#c8ccd6')
 for(const [x,y] of [[.1,-3.95],[-1.3,-5.65],[1.5,-5.65],[-1.3,-7.15],[1.5,-7.15],[-1.3,-9.3],[1.5,-9.3],[.1,-9.3]])line(x-.35,y,x+.35,y,YEL,.24)
 text('WT-S',.1,-3.25,.84);text('CHR',-2.05,-5.05,.84);text('AL-1',2.4,-5.05,.84);text('TMR',-2.2,-6.55,.84);text('AL-2',2.4,-6.55,.84)
 for(const [t,x,y,w] of [['CAL',-2.2,-8.65,2.0],['RX-S',2.4,-8.65,2.0],['TME',.1,-10.0,2.0]] as const){
  c.fillStyle=YEL;c.fillRect(x-w/2,-y-.55,w,1.1);text(t,x,y-.03,.84,'#131a33')
 }
 c.font='700 .76px Arial, Helvetica, sans-serif';c.fillStyle=WHITE
 const words='RADIO CONTROLLED',sizes=[...words].map(l=>c.measureText(l).width)
 let along6=-sizes.reduce((a,b)=>a+b)/2
 ;[...words].forEach((l,i)=>{const m=along6+sizes[i]/2;along6+=sizes[i];c.save();c.rotate(-m/11.1);c.fillText(l,.1,11.1);c.restore()})
 // Frames of the screens and the striped plate between them.
 c.fillStyle='#0c1126'
 c.fillRect(-10.5,-.62,6.55,3.35)
 c.beginPath();for(const [x,y] of [[4.12,-.62],[10.52,-.62],[10.52,5.2],[8.1,7.75],[4.12,7.75]])c.lineTo(x,y);c.fill()
 c.fillStyle='#9aa1ad';c.fillRect(-4.05,-.45,8.2,2.85)
 c.save();c.beginPath();c.rect(-3.85,-.3,7.8,2.55);c.clip()
 c.strokeStyle='#1b1f2b';c.lineWidth=.42
 for(let x=-7;x<7;x+=.85){c.beginPath();c.moveTo(x,-.4);c.lineTo(x+2.7,2.3);c.stroke()}
 c.restore()
 c.fillStyle='#1b2138';c.fillRect(-1.3,-.3,2.6,2.55)
})}))

/* ---------- Screens ---------- */

// Fourteen segments for the city names, each a narrow pointed shape.
function cell(w:number,h:number){
 const s=.25,m=h/2,x=w/2,p=s/2
 const bar=(x0:number,y0:number,x1:number,y1:number,t=s):Pair[]=>{
  const d=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/d,uy=(y1-y0)/d,nx=-uy*t/2,ny=ux*t/2,c=t*.35
  return [[x0,y0],[x0+ux*c+nx,y0+uy*c+ny],[x1-ux*c+nx,y1-uy*c+ny],[x1,y1],[x1-ux*c-nx,y1-uy*c-ny],[x0+ux*c-nx,y0+uy*c-ny]]
 }
 const shapes:[string,Pair[]][]=[
  ['a',bar(p,h-p,w-p,h-p)],['b',bar(w-p,h-p,w-p,m)],['c',bar(w-p,m,w-p,p)],['d',bar(p,p,w-p,p)],['e',bar(p,m,p,p)],['f',bar(p,h-p,p,m)],
  ['g',bar(p,m,x,m)],['G',bar(x,m,w-p,m)],['h',bar(p,h,x,m)],['i',bar(x,h-p-.1,x,m+.05)],['j',bar(w-p,h,x,m)],
  ['k',bar(x+.08,m-.1,w-p-.14,p+.14)],['l',bar(x,m,x,0)],['m',bar(x-.08,m-.1,p+.14,p+.14)]
 ]
 return {shapes,lit:{' ':'','8':'abcdefgGhijklm',N:'efhkbc',Y:'hjl',C:'afed',T:'ail',O:'abcdef',U:'fedcb'}}
}
/** Tokyo is nine hours ahead of UTC. Posed as in Citizen's photo, where it reads 0:09 beside ten past ten. */
const tokyo=({hours,turn,today}:{hours:number;turn:number;today:Date})=>turn<.5?(hours+14)%24:(today.getUTCHours()+9)%24
const FIELDS:Field[]=[
 {name:'home',at:[-9.8,-2.05],width:1.4,height:1.85,stroke:.26,places:[1.95,3.9],cell:cell(1.4,1.85),text:()=>'NYC'},
 {name:'city',at:[5.2,-1.9],width:1.3,height:1.8,stroke:.25,places:[1.68,3.36],cell:cell(1.3,1.8),text:()=>'TYO'},
 {name:'hours',at:[5.25,-4.65],width:.95,height:1.75,stroke:.28,places:[],text:r=>String(tokyo(r)%10)},
 {name:'tens',at:[4.45,-4.65],width:.6,height:1.75,stroke:.24,text:r=>tokyo(r)>=10?String(Math.floor(tokyo(r)/10)):' '},
 {name:'minutes',at:[7.05,-4.65],width:1.0,height:1.75,stroke:.28,places:[1.25],text:SAYS.minutes},
 {name:'seconds',at:[5.0,-6.95],width:1.1,height:1.7,stroke:.3,places:[1.4],text:SAYS.seconds}
]
const SIGNS:Sign[]=[
 {name:'colon',dots:[[6.6,-3.35,.14],[6.6,-4.15,.14]],on:()=>true},
 {name:'rule',lines:[[[4.55,-2.35],[10.1,-2.35]]],pen:.14,on:()=>true},
 {name:'speaker',areas:[[[9.2,-5.6],[9.38,-5.6],[9.38,-6.0],[9.2,-6.0]],[[9.38,-5.6],[9.75,-5.3],[9.75,-6.3],[9.38,-6.0]]],on:()=>true}
]

function screens(p:T.Group){
 const panel=(x0:number,y0:number,x1:number,y1:number)=>put(p,new T.PlaneGeometry(x1-x0,y1-y0),lcdPanel,(x0+x1)/2,(y0+y1)/2,.03)
 panel(-10.3,-2.55,-4.15,.45)
 put(p,new T.ShapeGeometry(new T.Shape(([[4.3,.45],[10.35,.45],[10.35,-5.1],[8.0,-7.55],[4.3,-7.55]] as Pair[]).map(([x,y])=>new T.Vector2(x,y)))),lcdPanel,0,0,.03)
 buildScreen(p,.06,FIELDS,SIGNS)
}

/** Without the specks that the trace took along from the ticks beside the numeral. */
const big=(list:typeof NUM9)=>list.filter(({outer})=>{
 const x=outer.map(q=>q[0]),y=outer.map(q=>q[1])
 return (Math.max(...x)-Math.min(...x))*(Math.max(...y)-Math.min(...y))>.4
})
const NINE=big(NUM9)
/** The stencil 6 is the 9 turned half round. */
const SIX=(()=>{
 const all=NINE.flatMap(q=>q.outer),mid=(i:0|1)=>(Math.min(...all.map(q=>q[i]))+Math.max(...all.map(q=>q[i])))/2
 const x=mid(0),y=mid(1),turn=([u,v]:Pair):Pair=>[.08+x-u,-13.05+y-v]
 return NINE.map(({outer,holes})=>({outer:outer.map(turn),holes:holes.map(h=>h.map(turn))}))
})()

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(FACE,160),dialFace()).receiveShadow=true
 screens(p)
 // Raised rims of the three small dials.
 for(const s of [UTC,AREA,DAY24]){
  const rim=polar([[s.r+.28,0],[s.r+.2,.16],[s.r+.08,.16],[s.r,0]])
  put(p,rim,s===UTC?polish:darkMat,s.x,s.y,0)
 }
 // Stencil numerals.
 for(const {outer,holes} of [...NUM3,...NINE,...SIX])put(p,shapeWithHoles(outer,holes,.3,.02),lume,0,0,.04)
 // The pointed marker at 12 and the batons.
 slab(p,[[-2.6,11.85],[2.6,11.85],[0,14.75]],polish,.02,.12,.02)
 slab(p,[[-2.48,11.91],[2.48,11.91],[0,14.66]],MAT.whiteLume,.1,.18,.02)
 for(const i of [1,2,4,5,7,8,10,11]){
  const g=groupAt(p,0,0,0,-i*pi/6)
  slab(g,[[-.48,11.65],[.48,11.65],[.8,14.8],[-.8,14.8]],polish,.02,.12,.02)
  slab(g,[[-.43,11.72],[.43,11.72],[.73,14.72],[-.73,14.72]],MAT.whiteLume,.1,.18,.02)
 }
 hands(p)
}

/* ---------- Hands ---------- */

function small(g:T.Group,length:number,w:number,material:T.Material,tail=1){
 slab(g,mirror([[w*.3,-tail],[w*.45,0],[w,length*.55],[0,length]]),material,.0,.07,.008)
}
function hands(p:T.Group){
 // UTC hands stay as in the photo: the app has one 24-hour hand, which the dial at two o'clock uses.
 const u=groupAt(p,UTC.x,UTC.y,.3)
 small(groupAt(u,0,0,0,rad(-58)),4.1,.36,whitePaint)
 small(groupAt(u,0,0,.09,rad(-225)),3.6,.34,yellowPaint)
 coin(u,darkMat,.8,.12,.14);coin(u,polish,.2,.24,.08)
 const day=handAt(p,'gmt',.3,rad(-152),DAY24.x,DAY24.y)
 small(day,2.35,.3,whitePaint,.6);coin(day,darkMat,.55,0,.16)
 const area=groupAt(p,AREA.x,AREA.y,.3)
 small(groupAt(area,0,0,0,rad(-17)),2.5,.22,whitePaint,.5);coin(area,darkMat,.55,0,.16)
 const mode=groupAt(p,MODE.x,MODE.y,.3)
 small(groupAt(mode,0,0,0,pi),2.55,.3,whitePaint,.6);coin(mode,darkMat,.65,0,.18);coin(mode,polish,.18,.18,.06)

 const bright=whitePaint
 const hour=handAt(p,'hour',.7,rad(-304.5))
 const slot:Pair[]=[[-.36,1.6],[.36,1.6],[.5,4.3],[-.5,4.3]],tip=mirror([[0,4.85],[.82,5.6],[.42,8.2],[0,8.6]])
 put(hour,shapeWithHoles(mirror([[.55,-2.2],[.7,0],[.85,1.2],[.85,4.4],[1.2,5.4],[.6,8.4],[0,9]]),[slot,tip],.17,.03),bright)
 slab(hour,tip,MAT.whiteLume,.01,.13,.008);coin(hour,bright,.95,0,.18)
 const minute=handAt(p,'minute',1.02,rad(-56))
 const near=mirror([[0,2.5],[.34,2.8],[.42,6.3],[0,6.3]]),far=mirror([[0,6.75],[.5,6.75],[.6,11.6],[0,12.9]])
 put(minute,shapeWithHoles(mirror([[.45,-2.2],[.6,0],[.62,2],[.82,10.8],[.45,12.5],[0,13.4]]),[near,far],.17,.03),bright)
 for(const part of [near,far])slab(minute,part,MAT.whiteLume,.01,.13,.008)
 coin(minute,bright,.8,0,.18)
 const second=handAt(p,'seconds',1.36,rad(-208))
 slab(second,mirror([[0,-5.2],[.42,-3.7],[.16,-2.7],[.2,0],[.07,13.3]]),yellowPaint,0,.09,.008)
 // The crescent across the tail.
 const curve=(r:number)=>Array.from({length:13},(_,i)=>{const d=rad(115+130*i/12);return [r*sin(d),-1.7+r*cos(d)] as Pair})
 slab(second,[...curve(1.35),...curve(1.05).reverse()],yellowPaint,0,.09,.008)
 coin(second,yellowPaint,.62,0,.14);coin(second,darkMat,.18,.13,.05)
}

/* ---------- Bracelet ---------- */

function skyhawk(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 ring(root)
 dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const side={width:5.3,face:satin,edge:polish,bevel:.22}
  const narrow={width:2.75,face:polish,edge:polish,bevel:.3,phase:.5}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24,3.3,2.0)),
   pitch:8.2,thick:3.5,arch:.4,roll:.9,taper:20/22,core:5.6,
   columns:[{...side,x:-8.35},{...narrow,x:-4.3},{x:0,width:5.75,face:satin,edge:polish,bevel:.2,lift:.08,phase:.5},{...narrow,x:4.3},{...side,x:8.35}],
   endLink:{from:16.8,bend:21,top:y=>deck(y)-.2,joint:22.3},
   clasp:citizenClasp
  })
 })
 return root
}

export const models:Models={
 'citizen-skyhawk':skyhawk
}
