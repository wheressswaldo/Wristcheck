import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,crownRib,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import * as print from '../../print/panerai-luminor-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Panerai Luminor Marina PAM03312, 44 mm. Plan sizes come from the front picture at
// 16.7 px/mm, heights from the published 13.7 mm and the side pictures.
const {PI:pi,sin,cos,atan2}=Math
const {steel,steelSatin:satin,darkVoid}=MAT
const lume=MAT.mintLume
const DIAL_Z=10,DIAL=18.6,CREAM='#ead9bd'

/* ---------- Case ---------- */

// A quarter of the cushion from 3 o'clock to 12 o'clock, mirrored past both ends so it stays level there.
const QUARTER=new T.SplineCurve([[21.75,-8],[21.97,-4],[22,0],[21.97,4],[21.75,8],[21.35,11],[20.75,13.6],[19.9,16],[18.55,18.1],[16.9,19.7],[14.8,20.7],[11,21.3],[6,21.47],[0,21.5],[-6,21.47],[-11,21.3]].map(([x,y])=>new T.Vector2(x,y))).getPoints(480).map((p):Pair=>[atan2(p.x,p.y),p.length()])
/** Radius of the cushion at an angle clockwise from 12. */
function cushion(t:number){
 const at=atan2(Math.abs(sin(t)),Math.abs(cos(t)))
 const i=QUARTER.findIndex(([a])=>a<=at),[a0,r0]=QUARTER[i-1],[a1,r1]=QUARTER[i]
 return T.MathUtils.lerp(r0,r1,(a0-at)/(a0-a1))
}
/** One face of the case, listed from its inner or upper edge: [radius, or inset from the cushion if negative or zero, height]. */
function face(root:T.Group,rows:Pair[],m:T.Material){
 put(root,grid(240,rows.length-1,(u,v)=>{
  const [r,z]=rows[Math.round(v*(rows.length-1))],t=u*tau,q=r>0?r:cushion(t)+r
  return [q*sin(t),q*cos(t),z]
 }),m)
}

function housing(root:T.Group){
 face(root,[[20.6,9.9],[-.9,9.75]],satin)
 face(root,[[-.9,9.75],[-.35,9.45],[0,8.9]],steel)
 face(root,[[0,8.9],[.12,7],[.12,5],[0,3.1]],satin)
 face(root,[[0,3.1],[-.4,2.5],[-1.3,2]],steel)
 face(root,[[-1.3,2],[19.5,1.6]],satin)
 put(root,polar([[19.5,1.6],[19.3,.55],[18.7,.25],[14.45,.2]]),satin)
 buildLugs(root,{
  inner:12.15,length:26.8,clip:20.8,
  edge:traced([[0,16.35],[18,16.35],[22,16.2],[25,15.95],[26.8,15.6]]),
  top:traced([[0,9.5],[18,9.4],[22,8.6],[25,7.4],[26.8,6.1]]),
  bottom:traced([[0,2.2],[19,2.1],[23,2.3],[26.8,3.3]]),
  face:satin,flank:satin,edgeFinish:steel,fall:.08,belly:.02,bevel:.3,tip:.45,rake:.5
 })
 // The screws that hold the spring bars.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(root,sx*16.02,sy*23.6,4.6)
  screw.rotation.y=sx*pi/2
  coin(screw,darkVoid,.95,-.02,.04);coin(screw,steel,.82,0,.14)
  put(screw,new T.PlaneGeometry(.22,1.5),darkVoid,0,0,.146).rotation.z=.5*sx*sy
 }
}

/* ---------- Bezel and crystal ---------- */

function bezel(root:T.Group){
 put(root,polar([[18.55,DIAL_Z-.05],[19,12.1]]),satin)
 put(root,polar([[19,12.1],[19.2,12.5],[19.55,12.68]]),steel)
 put(root,polar([[19.55,12.68],[21.85,11.45]]),steel)
 put(root,polar([[21.85,11.45],[22.05,11.15],[22.05,9.7]]),steel)
 put(root,grid(192,24,(u,v)=>[19.05*v*sin(tau*u),19.05*v*cos(tau*u),13.7-1.15*v*v-.32*v**18]),MAT.crystal).renderOrder=1
}

/* ---------- The bridge over the crown ---------- */

const guardPrint=once(()=>engraving(9,24,c=>{
 c.fillStyle='#6a6c70';c.textAlign='center';c.textBaseline='middle';c.font='1.6px Arial';c.letterSpacing='.4px'
 // Canvas y runs down; the middle of the canvas is at x 25.5 of the watch.
 for(const [text,x,y,turn] of [['REG.',-.7,-7.9,.85],['T.M.',-.7,8.1,2.5]] as const){
  c.save();c.translate(x,y);c.rotate(turn);c.fillText(text,0,0,5);c.restore()
 }
}))
const brushed=metal('steel','soft')
const curve=(points:Pair[],n:number)=>new T.SplineCurve(points.map(([x,y])=>new T.Vector2(x,y))).getPoints(n).map((p):Pair=>[p.x,p.y])

function guard(root:T.Group){
 const arc=curve([[22.8,11.7],[25.4,10.4],[27.6,8],[29.1,4.6],[29.65,0],[29.1,-4.6],[27.6,-8],[25.4,-10.4],[22.8,-11.7]],120)
 const slot:Pair[]=[[21.6,5.2],[26.2,5.2],[26.5,4.9],[26.5,-4.6],[26.2,-4.9],[21.6,-4.9]]
 put(root,shapeWithHoles([[20.6,11.8],...arc,[20.6,-11.8]],[slot],5,.32),brushed,0,0,3.35)
 // The round end of the lever at the slot, and the pin that it turns on.
 coin(root,steel,.55,9.1,.12,26.5,0)
 coin(root,steel,.66,8.95,.2,28.2,.55);coin(root,darkVoid,.12,9.15,.02,28.2,.55)
 // The curved lever is let into the outer side and ends in the thumb tab at 12.
 const lever=curve([[30.02,0],[29.95,2.5],[29.45,4.6],[28,7.9],[25.7,10.5],[23.3,11.95]],60)
 slab(root,[...lever,...[...lever].reverse().map(([x,y]):Pair=>[x-.55,y-.2])],steel,5.2,1.5,.06)
 slab(root,[[21.5,11.3],[21.7,13.6],[22.3,14.4],[23.6,14.3],[23.6,13.6],[22.9,13.2],[23.4,11.6]],steel,5.2,1.8,.22)
 put(root,new T.PlaneGeometry(9,24),guardPrint(),25.5,0,8.685).castShadow=false
 // The screw hole low in the outer side.
 const hole=groupAt(root,28.3,-7.3,5.85)
 hole.rotation.z=-.64;hole.rotation.y=pi/2
 coin(hole,darkVoid,.75,.02,.05)

 const c=groupAt(root,22,0,5.85)
 c.rotation.y=pi/2
 put(c,polar([[2.6,.6],[2.6,-.4],[0,-.4]]),steel)
 flutes(c,30,[crownRib(3.4,.6,0),crownRib(4.7,1.05,.36),crownRib(4.7,3.1,.36),crownRib(3.9,3.5,0)],steel)
 put(c,polar([[0,3.85],[2.4,3.8],[3.9,3.5]]),satin)
}

/** Letters on an arc below the middle, upright from left to right. */
function foot(c:CanvasRenderingContext2D,text:string,r:number,size:number,step:number){
 c.font=`bold ${size}px Arial`;c.textAlign='center';c.textBaseline='middle'
 // Each letter takes its own width on the arc; `step` is the mean angle of one.
 const widths=[...text].map(ch=>c.measureText(ch).width+size*.12),all=widths.reduce((a,b)=>a+b,0)
 let at=0
 for(const [i,ch] of [...text].entries()){
  c.save();c.rotate((.5-(at+widths[i]/2)/all)*step*text.length);c.fillText(ch,0,r);c.restore()
  at+=widths[i]
 }
}
/* ---------- Dial ---------- */

// Baton plots: angle clockwise from 12, radius of the middle, length and width.
const PLOTS:[number,number,number,number,number?,number?][]=[
 ...[1,2,4,5,7,8,10,11].map((h):[number,number,number,number]=>[h*30,14.75,4.15,.66]),
 [90,16,2.1,.68],
 // The small seconds, about (-8.1, -.15).
 ...[90,180,270].map((a):[number,number,number,number,number,number]=>[a,3.35,1.2,.56,-8.1,-.15])
]
const plotShape=(length:number,width:number):Pair[]=>{
 const r=width/2,h=length/2-r
 return Array.from({length:18},(_,i):Pair=>{
  const top=i<9,a=(top?i:i-1)*pi/8
  return [r*cos(a),(top?h:-h)+r*sin(a)]
 })
}
const numerals=[...print.N12,...print.N6,...print.N9]

const dialFace=once(()=>sharedStd({roughness:.82,envMapIntensity:.14,map:dialCanvas(2048,DIAL,c=>{
 const rand=seeded(3312)
 c.fillStyle='#0d0d0e';c.fillRect(-19,-19,38,38)
 for(let i=0;i<9000;i++){
  c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.22)'
  c.fillRect(rand()*38-19,rand()*38-19,.07,.07)
 }
 // The plots lie under holes in the upper plate, whose walls shade them.
 c.strokeStyle='#050505';c.lineJoin=c.lineCap='round';c.lineWidth=.3
 for(const [a,r,length,width,x=0,y=0] of PLOTS){
  c.save();c.translate(x,-y);c.rotate(a*pi/180);c.translate(0,-r)
  c.beginPath()
  for(const [px,py] of plotShape(length,width))c.lineTo(px,py)
  c.closePath();c.stroke();c.restore()
 }
 for(const {outer,holes} of numerals)for(const ring of [outer,...holes]){
  c.beginPath()
  for(const [x,y] of ring)c.lineTo(x,-y)
  c.closePath();c.stroke()
 }
 c.fillStyle=CREAM
 for(const path of [print.LUMINOR,print.MARINA,print.PANERAI])c.fill(new Path2D(path),'evenodd')
 for(const [text,at] of [['L SWISS',.222],['MADE L',-.214]] as const){
  c.save();c.rotate(at);foot(c,text,16.8,.74,.0298);c.restore()
 }
 c.strokeStyle=CREAM;c.lineWidth=.2
 for(const a of [30,60,120,150,210,240,300,330]){
  const t=a*pi/180
  c.beginPath()
  c.moveTo(-8.1+2.85*sin(t),.15-2.85*cos(t));c.lineTo(-8.1+3.5*sin(t),.15-3.5*cos(t));c.stroke()
 }
})}))

const frame=sharedStd({color:0x1c1c1e,roughness:.45,metalness:.5})
const silver=sharedStd({color:0xf4f4f1,roughness:.3,metalness:.45,envMapIntensity:1.1})
const dateFace=once(()=>sharedStd({roughness:.6,envMapIntensity:.3,map:calendarTex(320,210,{date:28},(c,roll)=>{
 c.fillStyle='#0b0b0c';c.fillRect(0,0,320,210)
 c.fillStyle='#d9c6a8';c.font='bold 232px Arial';c.textAlign='center';c.textBaseline='middle'
 roll('date',[0,0,320,210],value=>c.fillText(String(value),160,116,270))
})}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,192),dialFace()).castShadow=false
 for(const [a,r,length,width,x=0,y=0] of PLOTS){
  const t=a*pi/180
  slab(groupAt(p,x+r*sin(t),y+r*cos(t),0,-t),plotShape(length,width),lume,.01,.03,.012)
 }
 for(const {outer,holes} of numerals)put(p,shapeWithHoles(outer,holes,.03,.012),lume,0,0,.01).castShadow=false
 put(p,new T.PlaneGeometry(3.3,2.2),dateFace(),11.75,0,.02)
 // The sloped frame of the window.
 slab(p,[[9.8,-1.6],[13.7,-1.6],[13.35,-1.12],[10.15,-1.12]],frame,0,.12,.02)
 box(p,satin,11.75,-1.58,.08,3.8,.08,.08,.02)
 for(const x of [10.07,13.43])box(p,darkVoid,x,0,.05,.14,2.3,.08,.02)
 box(p,darkVoid,11.75,1.17,.05,3.5,.14,.08,.02)
 hands(p)
}

/* ---------- Hands ---------- */

function hands(p:T.Group){
 for(const [name,angle,z,tip,w] of [['hour',304,.55,10.65,.7],['minute',53.4,1,15.9,.62]] as const){
  const h=handAt(p,name,z,-angle*pi/180)
  const inside:Pair[]=[[-.3,1.9],[-.33,tip-1.55],[0,tip-.95],[.33,tip-1.55],[.3,1.9]]
  put(h,shapeWithHoles([[-w+.08,0],[-w-.04,tip-1.55],[-w-.14,tip-1.45],[0,tip],[w+.14,tip-1.45],[w+.04,tip-1.55],[w-.08,0]],[inside],.16,.03),silver)
  slab(h,inside,lume,.02,.11,.008)
  coin(h,silver,1.42,0,.22);coin(h,steel,1.05,.2,.05)
  if(name==='minute'){coin(h,steel,.42,.22,.09);coin(h,darkVoid,.24,.31,.015)}
 }
 const s=handAt(p,'seconds',.22,0,-8.1,-.15)
 slab(s,[[-.1,-1.9],[.1,-1.9],[.1,1.25],[-.1,1.25]],steel,0,.08,.02)
 const half=curve([[0,1.05],[.42,1.55],[.6,2.25],[.42,3.05],[0,3.9]],24),leaf:Pair[]=[...half,...half.slice(1,-1).reverse().map(([x,y]):Pair=>[-x,y])]
 slab(s,leaf,steel,0,.08,.02)
 slab(s,[[0,1.45],[.26,1.85],[.32,2.3],[.22,2.9],[0,3.35],[-.22,2.9],[-.32,2.3],[-.26,1.85]],lume,.1,.03,.008)
 slab(s,Array.from({length:20},(_,i):Pair=>[.42*cos(i*tau/20),-1.95+.5*sin(i*tau/20)]),steel,0,.12,.02);coin(s,steel,.58,0,.16);coin(s,darkVoid,.16,.16,.02)
}

/* ---------- Caseback ---------- */

const backPrint=once(()=>engraving(39,39,c=>{
 c.strokeStyle='#3a3c40';c.fillStyle='#3d3f43';c.lineWidth=.12
 for(const r of [14.75,18.6]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 const word=(text:string,at:number,size:number,step:number,r=15.75)=>{
  c.font=`bold ${size}px Arial`;c.textAlign='center'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate(at+(i-(text.length-1)/2)*step);c.fillText(ch,0,-r);c.restore()
  }
 }
 word('LUMINOR',0,2.6,.15)
 word('STAINLESS STEEL',1.2,1.1,.062)
 word('◁ 500m',2.03,1.1,.062)
 word('OP 0000',-2.03,1.05,.062)
 word('BB 0000000',-1.17,1.05,.062)
 // The numbered plate and the line under it, left of 6 and upside down as seen from 12.
 c.lineWidth=2;c.strokeStyle='#9a9c9f'
 c.beginPath();c.arc(0,0,16.6,pi/2+.02,pi/2+.66);c.stroke()
 c.fillStyle='#232426'
 word('AA 000/000',pi+.34,1.3,.062,16.6)
 c.fillStyle='#3d3f43'
 word('ANNUAL PRODUCTION',pi-.36,.85,.043,17.2)
}))
const movement=once(()=>sharedStd({roughness:.34,metalness:.6,envMapIntensity:.95,map:canvasTex(1024,1024,c=>{
 const rand=seeded(980)
 c.translate(512,512);c.scale(512/14.5,512/14.5)
 const disc=(r:number,fill:string,x=0,y=0)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 const jewel=(x:number,y:number,r:number)=>{disc(r,'#e8e9ea',x,y);disc(r*.5,'#7d2436',x,y)}
 disc(14.5,'#bfc1c3')
 for(let i=0;i<2600;i++){disc(rand()*.14,i%2?'rgba(255,255,255,.2)':'rgba(0,0,0,.1)',rand()*29-14.5,rand()*29-14.5)}
 // The bridge with its wavy edge, over the gear train.
 c.strokeStyle='#5d6064';c.lineWidth=.2
 c.fillStyle='#d3d4d6'
 c.fill(new Path2D('M-13.6 -2C-12 -9 -7 -12.5 -2 -12.8C0 -9 4 -12 7 -10.5C11 -8 13.5 -4 13.8 0L8 -1C5 -6 -5 -6 -8 0Z'))
 c.stroke(new Path2D('M-13.6 -2C-12 -9 -7 -12.5 -2 -12.8C0 -9 4 -12 7 -10.5C11 -8 13.5 -4 13.8 0L8 -1C5 -6 -5 -6 -8 0Z'))
 for(const [x,y,r] of [[-10.5,-4,.6],[-6,-10,.75],[5,-9.5,.55],[10,-4,.6],[2,-11,.45]] as const)jewel(x,y,r)
 // The rotor, with a cut-out on each side of the lower plate.
 const rotor=new Path2D('M-13.6 -.6H13.6A13.6 13.6 0 0 1 -13.6 -.6Z')
 c.fillStyle='#d9dadc';c.fill(rotor);c.stroke(rotor)
 c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=.12
 for(let r=2.8;r<13.3;r+=.32){c.beginPath();c.arc(0,0,r,0,pi);c.stroke()}
 c.strokeStyle='#5d6064';c.lineWidth=.2
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  const cut=new Path2D('M3.2 1.2Q7 .6 9.6 2.2Q9.4 6 6 8Q5.6 4.4 3.2 1.2Z')
  c.fillStyle='#8e9194';c.fill(cut);c.stroke(cut);jewel(6.6,3.6,.7)
  c.restore()
 }
 jewel(4.4,-4.6,.6);disc(3,'#e2e3e5');disc(1.7,'#9da0a3');disc(.6,'#6d2132')
 c.fillStyle='#24466f';c.strokeStyle='#24466f';c.lineWidth=.2
 foot(c,'OFFICINE PANERAI',11.6,1.5,.098)
 // The maker's sign: two letters in a rounded frame.
 c.strokeRect(-1.9,6.2,3.8,3);c.textAlign='center';c.textBaseline='middle';c.font='italic bold 2.3px Arial';c.fillText('OP',0,7.75,3.2)
 c.font='.95px Arial';c.fillText('P.980',0,-7.6);c.fillText('SWISS MADE',-9.6,6.4)
 for(const [i,ch] of [...'TWENTY-THREE (23) JEWELS'].entries()){
  c.save();c.rotate((i-11.5)*.072);c.fillText(ch,0,-9.9);c.restore()
 }
})}))

function rear(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,new T.CircleGeometry(14.5,128),movement(),0,0,-.55).castShadow=false
 put(back,polar([[14.45,0],[14.4,-.55]]),steel)
 put(back,new T.CircleGeometry(14.44,128),MAT.crystal,0,0,-.05).renderOrder=1
 // The brushed ring of the screwed back, with twelve sides.
 const ring=new T.Shape(Array.from({length:12},(_,i)=>new T.Vector2(19.9*cos((i+.5)*tau/12),19.9*sin((i+.5)*tau/12))))
 ring.holes.push(new T.Path().absarc(0,0,14.45,0,tau,true))
 put(back,new T.ExtrudeGeometry(ring,{depth:.3,bevelEnabled:false,curveSegments:64}),satin,0,0,-.22)
 put(back,new T.PlaneGeometry(39,39),backPrint(),0,0,.1).castShadow=false
}

/* ---------- Strap ---------- */

// Black alligator with thick ecru stitching, which starts a little way out from the lugs.
const leather=once(()=>{
 const paint=(c:CanvasRenderingContext2D,stitched:boolean,bump:boolean)=>{
  const rand=seeded(441312)
  c.fillStyle=bump?'#242424':'#0b0b0d';c.fillRect(0,0,512,2048)
  for(let r=0,y=0;y<2048;r++){
   const tall=190+rand()*210
   const splits=r%2?[0,130+rand()*90,512]:[0,100+rand()*50,330+rand()*70,512]
   for(let k=0;k<splits.length-1;k++){
    const x0=splits[k],x1=splits[k+1],top=y+(rand()-.5)*16
    const shade=c.createRadialGradient((x0+x1)/2,top+tall/2,8,(x0+x1)/2,top+tall/2,Math.max(x1-x0,tall)*.66)
    shade.addColorStop(0,bump?'#e0e0e0':'#1b1b1e');shade.addColorStop(.75,bump?'#b0b0b0':'#141416');shade.addColorStop(1,bump?'#303030':'#0b0b0d')
    c.fillStyle=shade;c.beginPath();c.roundRect(x0+4,top+4,x1-x0-8,tall-8,34+rand()*24);c.fill()
   }
   y+=tall
  }
  if(stitched){
   c.lineCap='round'
   for(const x of [50,462]){
    for(let y=2048-260;y>0;y-=92){
     c.strokeStyle=bump?'#101010':'#050506';c.lineWidth=30
     c.beginPath();c.moveTo(x,y);c.lineTo(x,y-62);c.stroke()
     c.strokeStyle=bump?'#ffffff':'#cfc3a8';c.lineWidth=19
     c.beginPath();c.moveTo(x-3,y-6);c.lineTo(x+3,y-56);c.stroke()
    }
   }
  }
 }
 const skin=(stitched:boolean)=>{
  const map=canvasTex(512,2048,c=>paint(c,stitched,false)),bumps=canvasTex(512,2048,c=>paint(c,stitched,true))
  bumps.colorSpace=T.NoColorSpace
  map.wrapT=bumps.wrapT=T.RepeatWrapping
  return sharedStd({map,bumpMap:bumps,bumpScale:.8,roughness:.4,envMapIntensity:.6})
 }
 return {material:skin(true),loop:skin(false),lining:sharedStd({color:0x161618,roughness:.8})}
})
const buckleMark=once(()=>engraving(15,2.6,c=>{
 c.fillStyle='#46474a';c.textAlign='center';c.textBaseline='middle';c.font='bold 2.2px Arial';c.letterSpacing='.35px'
 c.fillText('PANERAI',0,.1,14)
}))

function luminor(a:number,b:number){
 const root=new T.Group()
 housing(root);bezel(root);guard(root);dial(root);rear(root)
 const {material,loop,lining}=leather()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,22.9,4.4,2.45)),
  width:24.1,buckleWidth:22,thick:4.4,padding:.5,round:.3,rolled:true,tail:36,material,lining,
  holes:{pitch:7,before:3,after:3,shape:()=>new T.CircleGeometry(1,24)},
  buckle:{metal:satin,bow:()=>0,bar:5,depth:2.2,square:true,prong:2.7,loop,frame:{rim:.5,reach:6.2,shape(inner){
   // Straight flanks and a broad end bar whose corners are cut back.
   const outer=inner+3,shape=new T.Shape()
   shape.moveTo(-inner,-5);shape.lineTo(-outer,-5);shape.lineTo(-outer,8.4);shape.lineTo(-outer+3.6,11.2)
   shape.lineTo(outer-3.6,11.2);shape.lineTo(outer,8.4);shape.lineTo(outer,-5);shape.lineTo(inner,-5)
   shape.lineTo(inner,5.2);shape.lineTo(-inner,5.2);shape.closePath()
   return shape
  }},mark:{material:buckleMark(),w:15,h:2.6,y:8.5}}
 }))
 return root
}

export const models:Models={
 'panerai-luminor-marina-44':luminor
}
