import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {signature} from '../../dial-print.ts'
import {coin,crownRib,facets,flutes,groupAt,handAt,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models,Prepare} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {AB,AUF,DIGITS,DOPPEL,GLASH,MADE,MARKS,NAME,RING} from '../../print/lange-1-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Lange 1, 191.032. The plan is measured on the maker's front and back pictures at 55.3 px/mm. That front
// picture is taken with a shifted lens, so parts far below the bezel stand lower in it. Heights inside the
// published 9.8 mm are estimated from oblique photos.
const {sin,cos,sign,floor,PI:pi}=Math
const deg=pi/180
const gold=metal('roseGold','polish'),satin=metal('roseGold','turned'),steel=metal('steel','polish'),shine=metal('roseGold','soft')
const DIAL=16.45,DIAL_Z=7.45
/** Hours and minutes, small seconds and power reserve: middle and radius. */
const UMLAUT:Pair=[-.39,-.19]
const TIME:Pair=[-5.61,0],TIME_R=9.27,SUB:Pair=[5.76,-7.97],SUB_R=5.21,RESERVE:Pair=[5.77,.05]

const LAMP=-20*deg,TILT=sin(16*deg),RISE=cos(16*deg)
/** Flat polished tops mirror the dark behind the camera. Light them like the real ones, which catch a lamp from above. */
function flat<M extends T.Mesh>(mesh:M,turn=0){
 const {normal}=mesh.geometry.attributes
 for(let i=0;i<normal.count;i++)if(normal.getZ(i)>.95)normal.setXYZ(i,TILT*sin(LAMP-turn),TILT*cos(LAMP-turn),RISE)
 return mesh
}

/* ---------- Dial ---------- */

/** The two openings of the outsize date, as left and right edge, and their bottom and top. */
const TENS:Pair=[2.74,5.58],UNITS:Pair=[5.94,8.62],LOW=6.62,HIGH=9.95

const faces=once(()=>({
 dial:sharedStd({roughness:.5,metalness:.12,envMapIntensity:.4,alphaTest:.5,map:dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#efeeec';c.fillRect(-17,-17,34,34)
  const rand=seeded(191)
  for(let i=0;i<60000;i++){
   c.fillStyle=rand()<.5?'rgba(90,90,92,.05)':'rgba(255,255,255,.09)'
   c.fillRect((rand()-.5)*34,(rand()-.5)*34,.06,.06)
  }
  const ink='#16171a'
  /** A sunk register with fine turned rings, which throw the light in two wide fans. */
  const register=([x,y]:Pair,r:number,ticks:()=>void)=>{
   c.save();c.translate(x,-y)
   c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip()
   const fan=c.createConicGradient(-pi/2,0,0)
   for(const [at,shade] of [[0,214],[.09,222],[.2,243],[.32,250],[.42,240],[.5,226],[.57,216],[.66,226],[.76,246],[.86,250],[.94,232],[1,214]])fan.addColorStop(at,`rgb(${shade},${shade},${shade})`)
   c.fillStyle=fan;c.fillRect(-r,-r,2*r,2*r)
   c.lineWidth=.055
   for(let q=.2;q<r;q+=.13){c.strokeStyle='rgba(120,120,124,.26)';c.beginPath();c.arc(0,0,q,0,tau);c.stroke()}
   c.restore()
   // The step down to it is dark on the side of the light and bright across from it.
   const step=c.createLinearGradient(0,-r,0,r)
   step.addColorStop(0,'#77777a');step.addColorStop(.45,'#b4b4b5');step.addColorStop(.62,'#f8f8f8');step.addColorStop(1,'#fff')
   c.strokeStyle=step;c.lineWidth=.075;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   c.fillStyle=ink;ticks()
   c.restore()
  }
  const tick=(i:number,w:number,from:number,to:number)=>{c.save();c.rotate(i*tau/60);c.fillRect(-w/2,-to,w,to-from);c.restore()}
  register(TIME,TIME_R,()=>{
   // Next to the numerals the marks are shorter.
   for(let i=0;i<60;i++){
    const near=(i+1)%15<3
    if(i%5===0)tick(i,near?.19:.2,near?8.5:8.4,8.83)
    else tick(i,.085,near?8.5:8.36,8.83)
   }
  })
  register(SUB,SUB_R,()=>{
   for(let i=0;i<60;i++){
    if(i%15===0)tick(i,.25,4.06,4.94)
    else if(i%5===0)tick(i,.18,4.5,4.94)
    else tick(i,.1,4.66,4.94)
   }
  })
  c.fillStyle=ink
  for(const path of [NAME,GLASH,AUF,MARKS,AB,MADE,DOPPEL])c.fill(new Path2D(path),'evenodd')
  for(const x of UMLAUT){c.beginPath();c.arc(x,-11.79,.068,0,tau);c.fill()}
  for(const [l,r] of [TENS,UNITS])c.clearRect(l-.1,-HIGH-.1,r-l+.2,HIGH-LOW+.2)
 })}),
 tens:disc(TENS,4.09,value=>floor(value/10)||null),
 units:disc(UNITS,7.16,value=>value%10),
 rehaut:sharedStd({color:0xd9c0b4,roughness:.25,metalness:.35,envMapIntensity:.7,side:T.DoubleSide})
}))

/** One of the two discs of the date. It turns only on the days when its own numeral changes. */
function disc([l,r]:Pair,middle:number,digit:(value:number)=>number|null){
 const w=r-l+.2,h=HIGH-LOW+.2,fine=110,day=(value:number)=>digit((value+30)%31+1)
 return sharedStd({roughness:.5,envMapIntensity:.4,map:calendarTex(Math.round(w*fine),Math.round(h*fine),{date:25},(c,roll)=>{
  c.scale(fine,fine);c.fillStyle='#f7f7f6';c.fillRect(0,0,w,h)
  let share=0
  roll('date',[0,0,w,h],value=>{
   const own=digit(value),next=share?day(value+sign(share)):own
   // While the date moves, the numeral that stays is drawn once.
   if(own!==null&&!(share<0&&next===own)){
    c.save();c.translate(middle-l+.1,HIGH+.1-6.92+(next===own?0:share*h))
    c.fillStyle='#101114';c.fill(new Path2D(DIGITS[own]));c.restore()
   }
   share=0
  },moved=>{share=moved})
 })})
}

/** Raised Roman numerals, from strokes measured on the photo. The feet stand at Y = 0 and the middle at X = 0. */
const TALL=1.58,BAR=.11
type Stroke=[top:Pair,bottom:Pair]
interface Numeral {strokes:Stroke[];top:Pair[];bottom:Pair[]}
const stem=(x:number):Stroke=>[[x-.125,x+.125],[x-.125,x+.125]]
const NUMERALS:Numeral[]=[
 {strokes:[[[-1.1,-.77],[-.41,-.06]],[[-.4,-.24],[-1.02,-.86]],stem(.41),stem(1.06)],top:[[-1.34,-.68],[-.5,1.32]],bottom:[[-1.34,-.72],[-.54,1.32]]},
 {strokes:[stem(-.63),stem(0),stem(.63)],top:[[-.94,.94]],bottom:[[-.94,.94]]},
 {strokes:[[[-.92,-.57],[-.58,-.29]],[[-.21,-.08],[-.4,-.29]],stem(.63)],top:[[-1.12,-.45],[-.35,1]],bottom:[[-1.04,1]]},
 {strokes:[stem(-.76),[[-.1,.22],[.56,.88]],[[.62,.78],[.0,.16]]],top:[[-1.03,.36],[.5,1.02]],bottom:[[-1.03,.28],[.46,1.02]]}
]
function markers(dial:T.Object3D){
 NUMERALS.forEach(({strokes,top,bottom},i)=>{
  const p=groupAt(dial,...TIME,0,-i*pi/2),at=6.63,high=.17
  const piece=(points:Pair[])=>flat(slab(p,points.map(([x,y]):Pair=>[x,at+y]),shine,.03,high-.02,.03),i*pi/2)
  for(const [t,b] of strokes)piece([[b[0]+.02,.02],[b[1]-.02,.02],[t[1]-.02,TALL-.02],[t[0]+.02,TALL-.02]])
  for(const [bars,y,way] of [[top,TALL,-1],[bottom,0,1]] as const)for(const [l,r] of bars)piece([[l,y],[r,y],[r-.06,y+way*BAR],[l+.06,y+way*BAR]])
  // Brackets run from the stems into the bars.
  for(const [t,b] of strokes)for(const [[l,r],y,way,bars] of [[t,TALL,-1,top],[b,0,1,bottom]] as const){
   if(!bars.some(([from,to])=>from<=l&&to>=r))continue
   const lean=(b[0]-t[0])/TALL*.24*(way<0?1:-1)
   piece([[l-.08,y+way*.1],[r+.08,y+way*.1],[r+lean,y+way*.24],[l+lean,y+way*.24]])
  }
 })
 for(let i=0;i<12;i++)if(i%3)flat(slab(groupAt(dial,...TIME,0,-i*tau/12),[[0,6.8],[.235,7.42],[0,8.01],[-.235,7.42]],shine,.04,.14,.045),i*tau/12)
}

/** A lance with a ridge along its middle: slim at the hub, widest at the shoulder, then a long point. */
function lance(parent:T.Object3D,sections:[y:number,half:number][],high:number){
 const faces:Point[][]=[],low=.05
 for(let i=1;i<sections.length;i++)for(const s of [-1,1]){
  const [y0,w0]=sections[i-1],[y1,w1]=sections[i]
  const ridge=(w:number)=>low+Math.min(high,.08+w*.42)
  const add=(p:Point[])=>faces.push(s>0?p:p.reverse())
  add([[0,y0,ridge(w0)],[s*w0,y0,low],[s*w1,y1,low],[0,y1,ridge(w1)]])
  add([[s*w0,y0,low],[s*w0,y0,0],[s*w1,y1,0],[s*w1,y1,low]])
 }
 facets(parent,faces,gold)
}
function hub(parent:T.Object3D,r:number,top:number,hole=0){
 put(parent,polar([[r,-.02],[r,top-.06],[r-.03,top-.02],[r-.06,top]],0,0,72),gold)
 flat(put(parent,new T.RingGeometry(hole,r-.06,72),shine,0,0,top),-parent.rotation.z)
}
function hands(dial:T.Object3D){
 const hour=handAt(dial,'hour',.36,-55.8*deg,...TIME)
 lance(hour,[[.8,.17],[1.5,.24],[2.18,.45],[6.12,.07],[6.2,.03]],.26);hub(hour,1.08,.24)
 const minute=handAt(dial,'minute',.72,51.5*deg,...TIME)
 lance(minute,[[.6,.17],[1.5,.25],[2.17,.41],[8.68,.06],[8.76,.03]],.26);hub(minute,.8,.26)
 put(dial,polar([[.31,.9],[.31,1.06],[.24,1.17],[.1,1.22],[0,1.23]],0,0,40),steel,...TIME)
 const reserve=groupAt(dial,...RESERVE,.3,-81.4*deg)
 lance(reserve,[[.5,.11],[1.3,.15],[2.55,.36],[8.16,.06],[8.24,.03]],.22);hub(reserve,.65,.24,.22)
 const seconds=handAt(dial,'seconds',.3,-200.2*deg,...SUB)
 lance(seconds,[[.4,.13],[2,.21],[4.76,.05],[4.83,.02]],.17);hub(seconds,.52,.22,.21)
 lance(groupAt(seconds,0,0,0,pi),[[.4,.12],[2.2,.14]],.13)
 // The open point of the tail.
 put(seconds,shapeWithHoles([[0,-2.1],[.4,-2.36],[0,-2.97],[-.4,-2.36]],[[[0,-2.3],[-.2,-2.42],[0,-2.72],[.2,-2.42]]],.09,.02),gold,0,0,.02)
 for(const at of [RESERVE,SUB])coin(dial,MAT.darkVoid,.215,.3,.1,...at)
}

function buildDial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z),{dial,tens,units}=faces()
 put(p,new T.CircleGeometry(DIAL,192),dial)
 const w=HIGH-LOW+.2,y=(HIGH+LOW)/2,deep=.42
 for(const [[l,r],material] of [[TENS,tens],[UNITS,units]] as const){
  const plate=put(p,new T.PlaneGeometry(r-l+.2,w),material,(l+r)/2,y,-deep)
  plate.castShadow=plate.receiveShadow=false
 }
 const hole=([l,r]:Pair):Pair[]=>[[l,LOW],[l,HIGH],[r,HIGH],[r,LOW]]
 flat(put(p,shapeWithHoles([[2.34,6.24],[8.99,6.24],[8.99,10.3],[2.34,10.3]],[hole(TENS),hole(UNITS)],deep+.2,.045),shine,0,0,-deep+.03))
 markers(p);hands(p)
}

/* ---------- Case ---------- */

const MID=3.85
function buildCase(root:T.Group){
 // Bezel, from the wall round the dial over a fine groove and the wide polished round to its undercut.
 put(root,polar([[DIAL-.05,DIAL_Z-.02],[16.62,8.3],[16.85,8.75]]),faces().rehaut)
 put(root,polar([[16.85,8.7],[16.9,8.96],[17.02,9.04],[17.16,9.02],[17.19,8.93],[17.23,8.93],[17.27,9.04],[17.36,9.06],[17.8,8.82],[18.2,8.55],[18.55,8.22],[18.83,7.84],[19.04,7.4],[19.19,6.95],[19.25,6.55],[19.21,6.22],[19.1,6.02],[18.92,5.94],[18.6,5.93]]),gold)
 put(root,polar([[0,9.8],[5,9.77],[10,9.65],[14,9.45],[16.4,9.22],[16.78,9.12],[16.88,8.95]]),MAT.crystal).renderOrder=1
 // Brushed band between two polished edges.
 put(root,polar([[18.4,5.86],[18.78,5.86],[18.98,5.66]]),gold)
 put(root,polar([[18.98,5.66],[18.98,1.95]]),satin)
 put(root,polar([[18.98,1.95],[18.93,1.82],[18.99,1.72],[18.93,1.42],[18.66,.82],[18.3,.2],[18.16,.04],[18.02,0]]),gold)
 // The lugs are pieces of their own that stand out past the bezel.
 buildLugs(root,{inner:10.04,length:23.07,clip:18.8,bevel:.42,fall:.05,belly:.04,tip:.3,
  edge:y=>y<15.05?13.5-(15.05-y)*.95:13.5-(y-15.05)*.166,
  top:curve([[0,6.2],[13,6.2],[15,6.12],[17,5.62],[19,4.65],[21,3.15],[23.07,1.05]]),
  bottom:curve([[0,1.5],[13,1.5],[15,1.42],[17,1.05],[19,.3],[21,-.62],[23.07,-1.45]]),
  face:gold,flank:gold})
 // Corrector of the date at ten o'clock.
 const buttons=groupAt(root);buttons.name='buttons'
 const s=new T.Shape(),from=142.3*deg,to=158.6*deg
 s.absarc(0,0,19.98,from,to,false);s.absarc(0,0,18.6,to,from,true);s.closePath()
 put(buttons,new T.ExtrudeGeometry(s,{depth:2.9,bevelThickness:.12,bevelSize:.12,bevelOffset:-.12,bevelSegments:3,curveSegments:24}),[gold,satin],0,0,2.35)
 crown(root)
}
function curve(points:Pair[]){
 const line=new T.CubicInterpolant(new Float32Array(points.map(p=>p[0])),new Float32Array(points.map(p=>p[1])),1)
 return (y:number)=>line.evaluate(y)[0] as number
}
function crown(root:T.Group){
 const c=groupAt(root,18.95,0,MID)
 c.rotation.y=pi/2
 flutes(c,24,[crownRib(1.95,-.1,.2),crownRib(1.95,.52,.2)],gold)
 put(c,polar([[2.5,.6],[1.9,.5]]),gold)
 flutes(c,24,[crownRib(2.45,.58,.02),crownRib(2.7,.82,.3),crownRib(2.7,2.5,.3),crownRib(2.5,2.78,.12)],gold)
 put(c,polar([[2.5,2.72],[2.42,2.86],[2.3,2.92],[1.35,2.98],[1.28,3.04],[0,3.05]]),gold)
 const mark=put(c,new T.CircleGeometry(2.4,72),crownMark(),0,0,2.985)
 mark.castShadow=false
}
const crownMark=once(()=>engraving(4.8,4.8,c=>{
 c.fillStyle='#7d4a30'
 around(c,'A.LANGE&SÖHNE',1.83,.72,-1,1)
 c.strokeStyle='rgba(125,74,48,.7)';c.lineWidth=.05;c.beginPath();c.arc(0,0,1.31,0,tau);c.stroke()
}))
/** Capitals round a circle, evenly spaced from one share of half a turn to another. */
function around(c:CanvasRenderingContext2D,text:string,r:number,size:number,from:number,to:number){
 c.font=`700 ${size}px Georgia,"Times New Roman",serif`;c.textAlign='center';c.textBaseline='middle'
 const n=text.length
 ;[...text].forEach((l,i)=>{c.save();c.rotate((from+(to-from)*(i+.5)/n)*pi);c.fillText(l,0,-r);c.restore()})
}

/* ---------- Back ---------- */

const GLASS=15.15
/** Calibre L121.1, placed in mm from the maker's picture of the back. Y points up. */
const movement=once(()=>sharedStd({roughness:.36,metalness:.35,envMapIntensity:.72,map:dialCanvas(2048,GLASS,c=>{
 const circle=(x:number,y:number,r:number,fill:string)=>{c.fillStyle=fill;c.beginPath();c.arc(x,-y,r,0,tau);c.fill()}
 c.fillStyle='#b9ae98';c.fillRect(-16,-16,32,32)
 // Pearled plate under the balance.
 c.lineWidth=.05
 for(let y=-15;y<15;y+=.9)for(let x=-15;x<-3;x+=.9){c.strokeStyle='rgba(255,250,235,.35)';for(const r of [.25,.5,.72]){c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}}
 // Three-quarter plate of untreated German silver with Glashütte ribbing.
 const plate=new Path2D('M-9.9 -11.4C-8.6 -8.7 -7.4 -5.8 -6.7 -4.2C-5.4 -1.5 -5.3 1.5 -5.9 4C-6.7 6.6 -6.9 9.6 -5.6 14.2A15.2 15.2 0 1 0 -9.9 -11.4Z')
 c.save();c.clip(plate);c.rotate(-41*deg)
 for(let y=-17;y<17;y+=1.78){
  const g=c.createLinearGradient(0,y,0,y+1.78)
  g.addColorStop(0,'#c9bfac');g.addColorStop(.14,'#d8cfbe');g.addColorStop(.5,'#ebe4d6');g.addColorStop(.9,'#ddd4c4');g.addColorStop(1,'#beb4a0')
  c.fillStyle=g;c.fillRect(-17,y,34,1.79)
 }
 c.restore();c.strokeStyle='#f7f2e6';c.lineWidth=.14;c.stroke(plate)
 const slot=(x:number,y:number,r:number,turn:number,color='#1b2733')=>{c.save();c.translate(x,-y);c.rotate(turn);c.fillStyle=color;c.fillRect(-r,-r*.13,2*r,r*.26);c.restore()}
 const screw=(x:number,y:number,r:number,blue:boolean)=>{
  circle(x,y,r+.1,'#6d675b');circle(x,y,r,blue?'#2c5688':'#e9e9e8');circle(x-.1*r,y+.12*r,r*.72,blue?'#3a6ba3':'#f6f6f5');slot(x,y,r,x*5+y*3,blue?'#0f1a2a':'#3e3d3b')
 }
 const at=(px:number,py:number):Pair=>[(px-1000)/26.1,(898-py)/26.1]
 for(const [x,y,r] of [[1111,543,1],[631,832,.95],[1138,1240,1]])screw(...at(x,y),r,false)
 for(const [x,y] of [[1040,542],[755,636],[1333,1018],[881,1230],[755,1163]])screw(...at(x,y),.66,true)
 for(const [x,y,r] of [[1005,641,.52],[813,692,.52],[834,739,.55],[981,780,.4],[969,849,.4],[1025,901,.4],[960,934,.9]]){
  const p=at(x,y);circle(...p,r+.08,'#77705f');circle(...p,r,'#d9d9d7');circle(...p,r*.6,'#8e8b84');circle(...p,r*.42,'#f3f3f1')
 }
 // The click of the winding work in its opening.
 c.save();c.translate(...((([x,y])=>[x,-y])(at(1034,603)) as Pair));c.rotate(.35);c.fillStyle='#6b6456';c.beginPath();c.ellipse(0,0,1.7,.72,0,0,tau);c.fill();c.fillStyle='#e3e2df';c.beginPath();c.ellipse(.7,.1,.75,.35,.3,0,tau);c.fill();c.restore()
 // Gold chatons, each held by two or three blued screws.
 for(const [x,y,...screws] of [[1152,733,1141,697,1187,741,1126,760],[1145,895,1161,860,1107,897,1165,926],[1151,1055,1120,1037,1184,1038,1149,1093],[1026,1158,995,1139,1060,1140,1026,1196],[1311,805,1289,783,1333,829],[1288,895,1254,895,1323,895],[851,1103,849,1072,854,1135],[935,1104,944,1073,928,1135]]){
  const p=at(x,y),r=x>1300||x<940?.82:1.05
  circle(...p,r+.06,'#8b7342');circle(...p,r,'#e2c06d');circle(...p,r*.74,'#b98f3e');circle(...p,r*.62,'#8f1748');circle(...p,r*.34,'#c23a6c');circle(...p,r*.18,'#f0ece4')
  for(let i=0;i<screws.length;i+=2)screw(...at(screws[i],screws[i+1]),.38,true)
 }
 // Balance with its gold rim and poising screws, the spring and the engraved cock over it.
 const [bx,by]=at(733,955)
 c.strokeStyle='#8f8878';c.lineWidth=.05;for(let r=1.2;r<2.5;r+=.17){c.beginPath();c.arc(bx,-by,r,0,tau);c.stroke()}
 c.strokeStyle='#d6a83c';c.lineWidth=.42;c.beginPath();c.arc(bx,-by,4.3,0,tau);c.stroke()
 c.lineWidth=.75;c.beginPath();c.moveTo(bx-3,-by+2.7);c.lineTo(bx+3,-by-2.7);c.stroke()
 for(const [x,y] of [[643,926],[805,892],[825,985],[662,1018],[752,1048]])screw(...at(x,y),.5,false)
 const cock=new Path2D('M-12.8 -7.6C-11.6 -9 -10.2 -8.6 -9.6 -6.9C-9 -5.4 -8.7 -3.8 -8.9 -2.2C-9 -.8 -9.2 .2 -9.6 1L-11.4 .8C-11.7 -.6 -12.4 -2 -13 -3.6C-13.4 -5 -13.4 -6.6 -12.8 -7.6Z')
 c.fillStyle='#cfccc4';c.fill(cock);c.save();c.clip(cock)
 const rand=seeded(121);c.lineWidth=.06
 for(let i=0;i<110;i++){
  const x=-13.5+rand()*5,y=-9+rand()*10,r=.15+rand()*.4,a=rand()*tau
  c.strokeStyle=rand()<.6?'rgba(70,68,62,.75)':'rgba(255,255,255,.9)';c.beginPath();c.arc(x,y,r,a,a+3.6);c.arc(x+r*cos(a),y+r*sin(a),r*.45,a,a+4);c.stroke()
 }
 c.restore();c.strokeStyle='#f4f3ef';c.lineWidth=.12;c.stroke(cock)
 screw(...at(705,783),.72,true)
 circle(bx,by,1.35,'#e7e6e2');circle(bx,by,.95,'#c9a24b');circle(bx,by,.62,'#8f1748');circle(bx,by,.2,'#f0ece4')
 // Swan-neck spring of the regulator.
 c.strokeStyle='#efeeea';c.lineWidth=.2;c.beginPath();c.moveTo(-9.6,1.2);c.bezierCurveTo(-8.6,-1,-8.8,-4,-9.8,-5.9);c.stroke()
 const [ex,ey]=at(780,1095);circle(ex,ey,1.75,'#e4e3df');circle(ex,ey,.62,'#8f1748');circle(ex,ey,.25,'#d2577f')
 // Engraved and gilt words.
 c.fillStyle='#b98a2c'
 const words=(text:string,px:number,py:number,wide:number,high:number,turn:number)=>{
  const [x,y]=at(px,py)
  c.save();c.translate(x,-y);c.rotate(turn*deg);c.font=`700 ${high*1.38}px Georgia,"Times New Roman",serif`;c.textAlign='center';c.textBaseline='middle'
  c.scale(wide/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 words('DREIUNDVIERZIG',892,577,7.1,.52,-15);words('(43) RUBINE',899,597,4.9,.52,-15)
 words('IN FÜNF (5) LAGEN',1238,662,7.6,.5,46);words('REGULIERT',1226,674,4.7,.5,46)
 words('N° 109959',986,702,6.3,.85,-3)
 words('MADE IN GERMANY',858,938,6.9,.42,79)
 // The name follows the edge and reads from outside.
 const arc=(text:string,r:number,high:number,from:number,to:number)=>{
  c.font=`700 ${high*1.38}px Georgia,"Times New Roman",serif`;c.textAlign='center';c.textBaseline='middle'
  ;[...text].forEach((l,i)=>{const a=(from+(to-from)*i/(text.length-1))*deg;c.save();c.translate(r*sin(a),-r*cos(a));c.rotate(a);c.fillText(l,0,0);c.restore()})
 }
 arc('A. LANGE & SÖHNE',12.3,.95,104,160);arc('GLASHÜTTE I/SA',10.7,.55,115,148)
})}))
const ringText=once(()=>engraving(37,37,c=>{c.fillStyle='rgba(112,58,34,.8)';c.fill(new Path2D(RING),'evenodd')}))

function buildBack(root:T.Group){
 const back=groupAt(root);back.rotation.y=pi
 put(back,polar([[GLASS,-.34],[GLASS+.1,-.06],[GLASS+.28,0]]),gold)
 put(back,polar([[GLASS+.28,0],[18.05,0]]),satin)
 put(back,new T.CircleGeometry(GLASS+.02,128),movement(),0,0,-.32)
 put(back,new T.PlaneGeometry(37,37),ringText(),0,0,.012).castShadow=false
 put(back,new T.CircleGeometry(GLASS,96),MAT.crystal,0,0,-.05).renderOrder=1
 for(const [i,at] of [0,45,135,180,225,315].entries()){
  const seat=groupAt(back,17.42*sin(at*deg),17.42*cos(at*deg),.005)
  coin(seat,MAT.darkVoid,.72,.002,.006);coin(seat,steel,.65,.004,.03)
  put(seat,new T.PlaneGeometry(.15,1.26),MAT.darkVoid,0,0,.038).rotation.z=-[.45,.6,-.5,.55,.2,.75][i]
 }
}

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined
/** Glazed red-brown alligator, sewn with thick light brown thread. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){c.globalCompositeOperation='soft-light';c.fillStyle='rgba(150,104,74,.62)';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';c.fillStyle='rgba(88,44,28,.22)';c.fillRect(0,0,w,h)}
  for(const x of [76,692])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.5)':'rgba(34,12,6,.7)';c.fillRect(x-10,y,20,96)
   c.save();c.translate(x,y+48);c.rotate(.07)
   c.fillStyle=relief?'#e0e0e0':'#9a6238';c.beginPath();c.roundRect(-8,-40,16,80,8);c.fill();c.restore()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap,bumpScale:1.6,roughness:.38,envMapIntensity:.55,side:T.DoubleSide})
}
const lining=once(()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#4f3023';c.fillRect(0,0,512,320)
  const rand=seeded(20)
  for(let i=0;i<5000;i++){c.fillStyle=rand()<.5?'rgba(20,8,4,.16)':'rgba(150,100,76,.12)';c.beginPath();c.arc(rand()*512,rand()*320,1+rand()*3,0,tau);c.fill()}
  for(const x of [40,472]){
   c.fillStyle='#2c170f';c.fillRect(x-6,0,12,320);c.fillStyle='#8d5630'
   for(let y=0;y<320;y+=64){c.beginPath();c.roundRect(x-5,y+8,10,48,5);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.7,envMapIntensity:.4,side:T.DoubleSide})
})
const buckleMark=once(()=>engraving(12.4,3.4,c=>{c.fillStyle='#5c3220';signature(c,'LANGE',0,0,10.9,2.5,20)}))
/** Wide flat bar with the name, on two slim arms that widen toward it. */
function buckle(inner:number){
 const near=-6.2,far=5.5,end=10.1,out=inner+1.25
 const s=new T.Shape(([[-inner-.75,near],[-out+.05,-1],[-out,far],[-out,end-.5],[-out+.5,end],[out-.5,end],[out,end-.5],[out,far],[out-.05,-1],[inner+.75,near],[inner,near],[inner,far]] as Pair[]).concat([[1.15,far],[1.15,far+.75],[-1.15,far+.75],[-1.15,far],[-inner,far],[-inner,near]]).map(([x,y])=>new T.Vector2(x,y)))
 return s
}

export function lange1(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildDial(root);buildBack(root)
 strapMat??=strapFinish()
 fitBand(root,a,b,(band,a,b)=>{
  for(const s of [-1,1])put(root,new T.CylinderGeometry(.5,.5,20.3,20).rotateZ(pi/2),steel,0,s*20.7,2)
  buildStrap(band,{
   holes:{pitch:6.5,before:3,after:2,shape:()=>new T.CircleGeometry(.75,24)},
   path:new BandPath(wristCurve(a,b,20.7,2,1.5)),width:19.9,buckleWidth:16,thick:3,padding:.6,rolled:true,material:strapMat!,lining:lining(),
   buckle:{metal:gold,bow:()=>0,bar:4.6,depth:1.7,square:true,prong:1.9,frame:{shape:buckle,reach:6.1,rim:.2,sink:y=>.2*Math.max(0,y-5.5)},mark:{material:buckleMark(),w:12.4,h:3.4,y:8.05}}
  })
 })
 return root
}

export const models:Models={
 'lange-1':lange1
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
