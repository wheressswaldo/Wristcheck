import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grid,groupAt,polar,put} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {buildLit,glassDome,lit} from '../../lit.ts'
import {MAT,canvasTex,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import * as PRINT from '../../print/ultra-print.ts'
import {screenArc,screenText} from '../../screen-type.ts'
import {buildStrap,slotShape} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

// Apple Watch Ultra 4 in natural titanium on the Ocean Band. The front is measured on Apple's picture at 53.14 px/mm.

const {sin,cos,PI:pi,abs,sign,min,max,round,hypot}=Math
const {lerp,smoothstep}=T.MathUtils
const tau=2*pi

// Fine blasting scatters most of the light, so the case stays pale from every side.
const titanium=sharedStd({color:0xcdc3b7,metalness:.6,roughness:.43,envMapIntensity:1.15}),wire=metal('titanium','satin')
const screw=sharedStd({color:0x4c4a47,metalness:.6,roughness:.4})
const orange=sharedStd({color:0xff7a1f,roughness:.45,envMapIntensity:.8})
const antenna=sharedStd({color:0x8f8c84,roughness:.5,envMapIntensity:.5})
const ceramic=sharedStd({color:0x8b847d,roughness:.24,envMapIntensity:.7})

/* ---------- Case ---------- */

const POINTS=288
/** Radius of the outline by its angle from 12 o'clock, as a sum of even waves. */
const WAVES=[24.3764,2.1384,-1.8003,-.2958,.0771,-.0288,.0123,.0224,-.0037,.0008,-.003]
const EDGE=Array.from({length:POINTS},(_,i)=>{
 const t=i/POINTS*tau
 let r=0,slope=0
 WAVES.forEach((a,k)=>{r+=a*cos(2*k*t);slope-=2*k*a*sin(2*k*t)})
 const x=r*sin(t),y=r*cos(t),dx=slope*sin(t)+r*cos(t),dy=slope*cos(t)-r*sin(t),n=hypot(dx,dy)
 return {x,y,nx:-dy/n,ny:dx/n}
})
/** The outline moved inward, clockwise from 12 o'clock. Lip, glass and case keep an even distance. */
const outline=(inset:number):Pair[]=>EDGE.map(({x,y,nx,ny})=>[x-nx*inset,y-ny*inset])
/** Half the width of the case at a height of the dial. */
function halfAt(y:number){
 for(let i=1;i<POINTS/4;i++){
  const a=EDGE[i-1],b=EDGE[i]
  if(b.y<=y)return lerp(a.x,b.x,(a.y-y)/(a.y-b.y))
 }
 return EDGE[POINTS/4].x
}

// Heights above the wrist: the ceramic plate, the slot of the band, the shoulder, the lip and the glass.
const BACK=2.4,SLOT:Pair=[4.3,9.1],SHOULDER=13.05,LIP=14.4,GLASS=14.22
const FLOOR=19.6,SEAT=(SLOT[0]+SLOT[1])/2
const FLANK:Pair[]=[[BACK,1.5],[2.8,1.12],[3.5,.7],[SLOT[0],.38],[5.4,.13],[6.6,.02],[7.8,0],[SLOT[1],.03],[10.2,.13],[11.1,.33],[11.9,.64],[12.5,.98],[12.9,1.28],[SHOULDER,1.44]]

function ring(parent:T.Object3D,rows:Point[][],material:T.Material){
 const g=grid(POINTS,rows.length-1,(u,v)=>rows[round(v*(rows.length-1))][round((1-u)*POINTS)%POINTS]),n=g.attributes.normal
 for(let j=0;j<rows.length;j++){
  const a=j*(POINTS+1),b=a+POINTS,m=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize()
  n.setXYZ(a,m.x,m.y,m.z);n.setXYZ(b,m.x,m.y,m.z)
 }
 return put(parent,g,material)
}
const at=(z:number,inset:number):Point[]=>outline(inset).map(([x,y])=>[x,y,z])
const cut=(rows:Point[])=>rows.map(([x,y,z]):Point=>[x,sign(y)*min(FLOOR,abs(y)),z])

/** A pad with round ends on the right flank. Rows are X, half its length and half its height. */
function pad(parent:T.Object3D,material:T.Material,y:number,z:number,rows:[number,number,number][]){
 const N=96,g=grid(N,rows.length-1,(u,v)=>{
  const [x,l,h]=rows[round(v*(rows.length-1))],t=u*tau,c=cos(t),s=sin(t)
  return [x,y+c*h+sign(abs(c)<1e-9?0:c)*(l-h),z+s*h]
 })
 put(parent,g,material)
 const [x,l,h]=rows[rows.length-1]
 put(parent,slotShape(2*l,2*h).rotateZ(pi/2).rotateY(pi/2),material,x,y,z)
}
const hole=(parent:T.Object3D,side:number,x:number,y:number,z:number,w:number,h:number)=>
 put(parent,slotShape(w,h).rotateY(side*pi/2),MAT.darkVoid,side*x,y,z)

const CROWN=6.4,AXIS=8.05
function buildCase(root:T.Object3D){
 const flank=(from:number,to:number)=>FLANK.filter(([z])=>z>=from&&z<=to).map(([z,inset])=>at(z,inset))
 ring(root,flank(BACK,SLOT[0]),titanium)
 ring(root,flank(SLOT[0],SLOT[1]).map(cut),titanium)
 ring(root,[at(SLOT[0],.38),cut(at(SLOT[0],.38))],titanium)
 ring(root,[cut(at(SLOT[1],.03)),at(SLOT[1],.03)],titanium)
 ring(root,flank(SLOT[1],SHOULDER),titanium)
 // The lip stands around the flat glass.
 ring(root,[at(SHOULDER,1.44),at(SHOULDER+.02,1.5),at(LIP-.14,1.5),at(LIP-.04,1.54),at(LIP,1.64),at(LIP,2.58),at(LIP-.05,2.68),at(LIP-.4,2.72)],titanium)
 ring(root,[at(LIP-.45,2.6),at(LIP-.45,3.6)],MAT.darkVoid)
 glassDome(root,outline,[[2.71,LIP-.45],[2.73,GLASS-.12],[2.8,GLASS-.03],[2.95,GLASS],[3.4,GLASS]],.2,lit(0))
 // Windows for the antennas in the shoulder, on the side of the crown.
 for(const [from,to] of [[17,55],[89,127]]){
  const rows=[[12.02,.7],[12.5,.98],[12.9,1.28]].map(([z,inset])=>at(z+.012,inset-.012))
  put(root,grid(to-from,2,(u,v)=>rows[round(v*2)][to-round(u*(to-from))]),antenna)
 }

 const buttons=groupAt(root);buttons.name='buttons'
 pad(buttons,titanium,.15,AXIS,[[19.6,17,5.1],[20.2,15.7,4.4],[20.8,14.7,3.8],[21.5,14.15,3.5],[22.1,14.03,3.4],[22.36,13.9,3.3],[22.45,13.7,3.1]])
 const well=new T.Shape(Array.from({length:97},(_,i)=>{const t=i/96*tau;return new T.Vector2(max(-3.15,min(3.15,4.98*cos(t))),4.98*sin(t))}))
 put(buttons,new T.ShapeGeometry(well).rotateY(pi/2),MAT.darkVoid,22.46,CROWN,AXIS)
 const crown=groupAt(buttons,0,CROWN,AXIS);crown.rotation.set(0,pi/2,0)
 put(crown,polar([[3.9,22.98],[4.15,22.95],[4.45,22.7],[4.62,22.2],[4.65,21.5],[4.62,20.8],[4.45,20.35],[4.1,20]],22,.5,22*24,.8),titanium)
 put(crown,polar([[3.62,23.1],[3.8,23.08],[3.95,23.02],[4.0,22.85]],0,0,96),titanium)
 put(crown,polar([[3.24,23.1],[3.28,23.06],[3.58,23.06],[3.63,23.1]],0,0,96),orange)
 put(crown,polar([[0,23.19],[3.1,23.19],[3.22,23.15],[3.25,23.02]],0,0,96),titanium)
 hole(buttons,1,22.462,-.35,AXIS,.6,.8)
 put(buttons,slotShape(10.7,4.75).rotateZ(pi/2).rotateY(pi/2),MAT.darkVoid,22.462,-6.95,AXIS)
 pad(buttons,titanium,-6.95,AXIS,[[22.2,5.15,2.2],[22.7,5.15,2.2],[22.84,5.08,2.13],[22.89,4.9,1.95]])
 // The Action button.
 const action=groupAt(buttons);action.rotation.set(0,pi,0)
 put(action,slotShape(13.75,3.75).rotateZ(pi/2).rotateY(pi/2),MAT.darkVoid,20.835,-4.18,-AXIS)
 pad(action,orange,-4.18,-AXIS,[[20.4,6.7,1.7],[20.86,6.7,1.7],[20.91,6.6,1.6],[20.93,6.4,1.4]])
 // Speaker and microphones.
 for(const y of [10.3,8.6,6.9]){
  hole(root,-1,20.86,y,7.1,.95,.95);hole(root,-1,20.86,y-.2,9,.95,.95)
  if(y<10)hole(root,-1,20.86,y+.85,8,.6,.6)
 }
 for(const [side,y] of [[1,18.2],[1,-18.2],[-1,-16.4]]){
  const x=halfAt(abs(y)),turn=Math.atan2(halfAt(abs(y)-.3)-halfAt(abs(y)+.3),.6),g=groupAt(root,side*(x+.015*cos(turn)),y+sign(y)*.015*sin(turn),7.7)
  g.rotation.set(0,0,side>0?sign(y)*turn:-sign(y)*turn)
  put(g,slotShape(1.05,side>0?1.5:1.05).rotateX(0).rotateY(side*pi/2),MAT.darkVoid)
 }
}

/* ---------- Screen ---------- */

const PIXELS:Pair=[422,514],PITCH=25.4/326,K=1/PITCH
type Canvas=CanvasRenderingContext2D
/** Draw in mm from the middle of the screen, with Y down. */
const inMm=(c:Canvas,draw:()=>void)=>{c.save();c.translate(PIXELS[0]/2,PIXELS[1]/2);c.scale(K,K);draw();c.restore()}
const WHITE='#fbfbfb',GREY='#787878',BLUE='#00aeff',TEAL='#00dac3',RED='#ff4246',STEP=.7458

function modular(c:Canvas){inMm(c,()=>{
 const fill=(color:string,...paths:string[])=>{c.fillStyle=color;for(const p of paths)c.fill(new Path2D(p),'evenodd')}
 const line=(color:string,w:number,x:number,y:number,u:number,v:number)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const circle=(x:number,y:number,r:number)=>{c.beginPath();c.arc(x,y,r,0,tau)}
 fill(GREY,PRINT.TICKS_TL,PRINT.TICKS_TR,PRINT.TICKS_BL,PRINT.TICKS_BR,PRINT.VITALS,PRINT.TRAINING)
 fill(BLUE,PRINT.TYPICAL,PRINT.STEADY)
 fill('#a2a5b0',PRINT.SATELLITE)
 c.lineCap='round'
 const ticks=(side:number,color:string,from=-14,to=14)=>{
  for(let k=from;k<=to;k++){const l=abs(k)===12?.95:.235;line(color,.3,side*15.33-l,-k*STEP-.02,side*15.33+l,-k*STEP-.02)}
 }
 ticks(-1,GREY);ticks(1,GREY)
 // Vitals on the left and training on the right.
 c.fillStyle='#005a87';c.fillRect(-16.12,-3.7,1.57,3.6);c.fillRect(14.54,0,1.57,2.98)
 ticks(-1,'#3f9bc9',1,5);ticks(1,'#3f9bc9',-3,-1)
 c.fillStyle='#000';c.strokeStyle=BLUE;c.lineWidth=.39
 for(const [x,y] of [[-15.335,-3.71],[15.325,2.98]]){circle(x,y,.585);c.fill();c.stroke()}
 c.beginPath();c.roundRect(-15.92,-1.29,1.17,1.8,.585);c.fill();c.stroke()
 line(BLUE,.3,14.38,0,16.27,0)

 // Glass cards, lighter toward their upper and lower edges.
 const glass=(path:()=>void,top:number,bottom:number)=>{
  const g=c.createLinearGradient(0,top,0,bottom),rim=c.createLinearGradient(0,top,0,bottom)
  for(const [t,a] of [[0,'#2c2c2c'],[.12,'#1e1e1e'],[.85,'#1d1d1d'],[1,'#2a2a2a']] as const)g.addColorStop(t,a)
  for(const [t,a] of [[0,'#4a4a4a'],[.3,'#202020'],[.7,'#202020'],[1,'#5a5a5a']] as const)rim.addColorStop(t,a)
  path();c.fillStyle=g;c.fill()
  c.save();c.clip();c.strokeStyle=rim;c.lineWidth=.16;c.stroke();c.restore()
 }
 glass(()=>{c.beginPath();c.roundRect(-13.37,-4.18,26.74,11.42,2.4)},-4.18,7.24)
 for(const x of [-8.82,0,8.81])glass(()=>circle(x,12.57,3.92),8.65,16.49)
 const arc=(from:number,to:number,legs:Pair)=>{
  c.beginPath()
  if(legs[0])c.moveTo(-10.62,2.89)
  c.arc(-6.92,2.57,3.7,from,to)
  if(legs[1])c.lineTo(-3.22,2.89)
  c.stroke()
 }
 c.lineWidth=1.72
 c.strokeStyle='#4c4c4c';arc(pi,1.8*pi,[1,0])
 c.strokeStyle='#406762';arc(1.8*pi,tau,[0,1])
 c.fillStyle=TEAL;circle(-3.97,.43,.86);c.fill()
 fill(TEAL,PRINT.EIGHT,PRINT.GO)
 fill(WHITE,PRINT.READINESS,PRINT.BEATS,PRINT.FOUR)
 fill(RED,PRINT.HEART,PRINT.BPM)
 fill('#a5ff00',PRINT.RUNNER)
 fill('#ff8000',PRINT.SUN)
 // UV index.
 const uv=c.createConicGradient(.6*pi,8.81,12.57)
 for(const [t,color] of [[.08,'#55e055'],[.2,'#b5e13a'],[.3,'#f2e02c'],[.4,'#ffb300'],[.5,'#ff8a00'],[.63,'#ff6a2a'],[.74,'#ee2a86'],[.84,'#c50fd0'],[.92,'#a800f0'],[1,'#a800f0']] as const)uv.addColorStop(t-.05,color)
 c.strokeStyle=uv;c.lineWidth=.63
 c.beginPath();c.arc(8.81,12.57,2.99,.752*pi,2.248*pi);c.stroke()
 c.fillStyle='#1d1d1d';circle(6.52,10.63,.62);c.fill()
 c.fillStyle='#ffe01e';circle(6.52,10.63,.31);c.fill()
})}

const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT'],MONTHS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
// Digits of the time: the traced ones by left edge and width, the others drawn with the same pen.
const TRACED:Record<string,{path:string;left:number;width:number}>={
 0:{path:PRINT.ZERO,left:-7.48,width:4.87},1:{path:PRINT.ONE,left:-11.12,width:2.61},9:{path:PRINT.NINE,left:6.13,width:4.66}
}
const PEN=.95,TOP=-12.32,TALL=6.65
function time(c:Canvas,text:string){
 if(!/^\d{1,2}:\d\d$/.test(text))return
 const digit=(d:string,x:number,draw:boolean):number=>{
  const known=TRACED[d==='6'?'9':d]
  if(known){
   if(draw){
    c.save()
    // A six is a nine turned round.
    if(d==='6'){c.translate(x+known.width,2*TOP+TALL);c.rotate(pi)}else c.translate(x,0)
    c.translate(-known.left,0)
    c.fill(new Path2D(known.path),'evenodd')
    c.restore()
   }
   return known.width
  }
  c.save()
  if(!draw)c.globalAlpha=0
  c.translate(x,0);c.scale(1.07,1)
  const w=screenText(c,d,{x:0,y:TOP,height:TALL,pen:PEN,join:'25'.includes(d)?'bevel':'miter'})*1.07
  c.restore()
  return w
 }
 const run=(draw:boolean,x:number)=>{
  let before=''
  for(const d of text){
   if(before)x+=before===':'||d===':'?.94:before==='1'?1.03:.86
   if(d===':'){
    if(draw)for(const y of [-10.42,-7.55]){c.beginPath();c.arc(x+.59,y,.59,0,tau);c.fill()}
    x+=1.18
   }else x+=digit(d,x,draw)
   before=d
  }
  return x
 }
 inMm(c,()=>{
  c.fillStyle=c.strokeStyle=WHITE
  run(true,-.17-run(false,0)/2)
 })
}
function buildScreen(root:T.Object3D){
 const panel=groupAt(root)
 buildLit(panel,{pixels:PIXELS,pitch:PITCH,z:GLASS-.17,dial:modular,fields:[
  {name:'date',box:[108,54,206,28],text:({day})=>`${DAYS[day.getDay()]} ${MONTHS[day.getMonth()]} ${day.getDate()}`,paint:(c,text)=>{
   if(text)inMm(c,()=>{c.strokeStyle=WHITE;c.lineCap='round';screenText(c,text,{x:-.05,y:-15.5,height:1.52,pen:.265,space:.085,align:'center'})})
  }},
  {name:'time',box:[34,94,354,95],text:({hours,minutes})=>`${hours%12||12}:${String(minutes).padStart(2,'0')}`,paint:time}
 ]})
 // The rectangular picture has to stay inside the glass.
 const face=panel.children[0] as T.Mesh,[w,h]=PIXELS.map(p=>p*PITCH)
 const g=new T.ShapeGeometry(new T.Shape(outline(3).map(([x,y])=>new T.Vector2(max(-w/2,min(w/2,x)),max(-h/2,min(h/2,y)))))),{position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/w+.5,position.getY(i)/h+.5)
 face.geometry.dispose()
 face.geometry=g
}

/* ---------- Back ---------- */

const SENSOR=14.1
/** The dark sapphire: rays of the outer electrode, the split inner one and eight windows of tiny lenses. */
const sensorFace=()=>canvasTex(1024,1024,c=>{
 const S=1024/(2*SENSOR)
 c.fillStyle='#0b0b0b';c.fillRect(0,0,1024,1024)
 c.translate(512,512);c.scale(S,S)
 const band=(r:number,R:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,R,0,tau);c.arc(0,0,r,0,tau,true);c.fill()}
 const rays=(n:number,r:number,R:number,w:number)=>{
  c.strokeStyle='#070707';c.lineWidth=w
  for(let i=0;i<n;i++){const t=i/n*tau;c.beginPath();c.moveTo(r*sin(t),r*cos(t));c.lineTo(R*sin(t),R*cos(t));c.stroke()}
 }
 band(7.4,14.1,'#23221f');rays(32,7.4,14.1,.16)
 band(5.1,6.35,'#2b2a28');rays(8,5.1,6.35,.2)
 for(let i=0;i<8;i++){
  const t=i/8*tau,x=2.75*sin(t),y=2.75*cos(t),led=i%2
  c.fillStyle=led?'#4d4b35':'#393533';c.beginPath();c.arc(x,y,.7,0,tau);c.fill()
  c.fillStyle=led?'#d8d49a':'#a59d97'
  for(const [r,n] of [[0,1],[.2,6],[.4,12],[.59,18]])for(let j=0;j<n;j++){c.beginPath();c.arc(x+r*sin(j/n*tau),y+r*cos(j/n*tau),.06,0,tau);c.fill()}
 }
})
let sensor:T.MeshStandardMaterial|undefined,printed:T.MeshStandardMaterial|undefined
const backPrint=()=>printed??=sharedStd({color:0x4b4641,roughness:.6,envMapIntensity:.4,transparent:true,alphaMap:canvasTex(2048,2048,c=>{
 c.fillStyle='#000';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(60,60)
 c.strokeStyle=c.fillStyle='#fff'
 const rad=(d:number)=>d*pi/180,small={height:.98,pen:.15,space:.09}
 screenArc(c,'WATCH ULTRA',15.35,rad(2.8),{height:1.12,pen:.21,space:.03})
 c.save();c.rotate(rad(-21.5));c.translate(0,-15.4);c.scale(.52,.52)
 c.fill(new Path2D('M0 -.5C.3 -.75 .95 -.7 1.15 -.25C.65 .05 .7 .75 1.25 .95C1 1.55 .65 1.85 .35 1.75C.1 1.65 -.1 1.65 -.35 1.75C-1 1.9 -1.4 .5 -1.2 -.05C-1 -.7 -.4 -.75 0 -.5ZM0 -.7C0 -1.15 .3 -1.5 .7 -1.6C.75 -1.1 .4 -.75 0 -.7Z'));c.restore()
 for(const [text,angle,space] of [['49MM TITANIUM & CERAMIC CASE',81.2,.135],['SAPPHIRE CRYSTAL',168.3,.12],['GPS',210.5,.12],['CELLULAR',239.3,.19],['WR-100M',275.3,.12],['DIVE-40M',312.3,.14]] as const)
  screenArc(c,text,15.35,rad(angle),{...small,space})
 for(const angle of [27.3,135.3,200.3,220,257.4,293.4,331.6]){c.beginPath();c.arc(15.35*sin(rad(angle)),-15.35*cos(rad(angle)),.27,0,tau);c.fill()}
})})
function buildBack(root:T.Object3D){
 const back=groupAt(root);back.rotation.y=pi
 const plate=new T.Shape(outline(1.62).map(([x,y])=>new T.Vector2(x,y)))
 plate.holes.push(new T.Path().absarc(0,0,SENSOR+.1,0,tau))
 put(back,new T.ShapeGeometry(plate,96),ceramic,0,0,-BACK)
 const seam=new T.Shape(outline(1.48).map(([x,y])=>new T.Vector2(x,y)))
 seam.holes.push(new T.Path(outline(1.64).map(([x,y])=>new T.Vector2(x,y))))
 put(back,new T.ShapeGeometry(seam),MAT.darkVoid,0,0,-BACK)
 put(back,polar([[SENSOR-.22,-BACK+.5],[SENSOR,-BACK+.38],[SENSOR+.1,-BACK+.22],[SENSOR+.12,-BACK-.05]],0,0,192),MAT.steel)
 sensor??=sharedStd({map:sensorFace(),roughness:.09,envMapIntensity:.8})
 const rise=(r:number)=>-1.9*(r/SENSOR)**2.2
 const dome=polar(Array.from({length:22},(_,i):Pair=>{const r=(SENSOR-.2)*i/21;return [r,rise(r)-.01]}),0,0,128),{position,uv}=dome.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/(2*SENSOR)+.5,position.getY(i)/(2*SENSOR)+.5)
 put(back,dome,sensor)
 const text=new T.RingGeometry(14.5,16.2,160),around=text.attributes
 for(let i=0;i<around.uv.count;i++)around.uv.setXY(i,around.position.getX(i)*60/2048+.5,around.position.getY(i)*60/2048+.5)
 put(back,text,backPrint(),0,0,-BACK+.015)
 for(const e of [-1,1]){
  // Buttons that release the band, and the screws beside them.
  put(back,slotShape(8.7,2.3),MAT.darkVoid,0,e*20.25,-BACK+.01)
  put(back,slotShape(8.35,1.95),titanium,0,e*20.25,-BACK+.025)
  for(const x of [-13.45,13.45]){
   put(back,new T.CircleGeometry(1.62,48),MAT.darkVoid,x,e*17.5,-BACK+.01)
   put(back,new T.CircleGeometry(1.4,48),screw,x,e*17.5,-BACK+.025)
   put(back,new T.ShapeGeometry(new T.Shape(Array.from({length:61},(_,i)=>{const t=i/60*tau,r=.52+.17*cos(5*t);return new T.Vector2(r*sin(t),r*cos(t))}))),MAT.steelSatin,x,e*17.5,-BACK+.04)
  }
 }
}

/* ---------- Ocean Band ---------- */

const silicone=sharedStd({color:0xc6c1b8,roughness:.5,envMapIntensity:.62})
const bore=sharedStd({color:0x9d978d,roughness:.7,envMapIntensity:.4}),rim=sharedStd({color:0xb0aaa0,roughness:.6,envMapIntensity:.5})
/** Greatest thickness, how far the webs between the tubes lie below it on each face, and the distance of the tubes. */
const THICK=4.4,WEB=.88,TUBE=6.5
/** First tube, and the bar of the buckle inside the last one, from the case and from the middle under the wrist. */
const FIRST=7.3,BAR=6.9
const RING={half:13.6,length:8.8,wire:1.25}

/** A loop of thick wire, from its near bar at the origin along +Y. `rise` lifts it on the way. */
function loop(rise:(t:number)=>number){
 const {half,length:l,wire:r}=RING,R=l/2,flat=half-R,points:T.Vector3[]=[]
 const add=(x:number,y:number)=>points.push(new T.Vector3(x,y,rise(y/l)))
 for(let i=0;i<8;i++)add(lerp(-flat,flat,i/8),0)
 for(let i=0;i<16;i++)add(flat+R*sin(i/16*pi),R-R*cos(i/16*pi))
 for(let i=0;i<8;i++)add(lerp(flat,-flat,i/8),l)
 for(let i=0;i<16;i++)add(-flat-R*sin(i/16*pi),R+R*cos(i/16*pi))
 return new T.TubeGeometry(new T.CatmullRomCurve3(points,true),160,r,18,true)
}
function oceanBand(band:T.Object3D,a:number,b:number){
 const curve=wristCurve(a,b,25.2,5.9,2.35)
 const lead=[[FLOOR,SEAT],[21.5,SEAT],[23.4,6.5]].map(([y,z])=>new T.Vector3(0,y,z))
 const path=new BandPath(new T.CatmullRomCurve3([...lead,...curve.points.filter((_,i)=>i%2===0)])),{length}=path
 // Tubes on the half with the buckle end at its bar. On the other half a hole lies under the tongue, between two of them.
 const HOLE=1.1,n12=round((length-BAR-FIRST)/TUBE),p12=(length-BAR-FIRST)/n12
 const n6=round((length-HOLE-FIRST)/TUBE-.5),p6=(length-HOLE-FIRST)/(n6+.5),tail=min(6.5*p6-HOLE,length-9)
 const web=(s:number,twelve:boolean)=>s<FIRST-2.6?WEB*.5*(1-cos(2*pi*(FIRST-s)/TUBE))*smoothstep(s,3.6,5):WEB*.5*(1-cos(2*pi*(s-FIRST)/(twelve?p12:p6)))
 const half=(s:number)=>min(s<2.6?halfAt(FLOOR+s)-.14:99,11.55+7.2*max(0,1-s/9)**2.3)
 const over=(s:number)=>THICK*.98*smoothstep(s,length-4,length+5)
 const place=(s:number,h:number)=>{
  if(s<=length)return path.above(s,h+over(s))
  const p=path.above(max(0,2*length-s),h+over(s))
  return {y:-p.y,z:p.z}
 }
 // The holes follow the hollow between two tubes.
 const slot=()=>{
  const g=slotShape(4.1,1.6),{position}=g.attributes
  for(let i=0;i<position.count;i++)position.setZ(i,WEB*.5*(1-cos(2*pi*position.getY(i)/p6))+.03)
  return g
 }
 buildStrap(band,{
  path,width:23.1,buckleWidth:23.1,thick:THICK,material:silicone,tail,loops:[],
  resin:{relief:(_,s,twelve)=>-web(s,twelve),hollow:(_,s,twelve)=>web(s,twelve),half,edge:.5},
  holes:{pitch:p6,before:7,after:5,from:-HOLE,shape:slot},
  buckle:{metal:wire,bow:()=>0,bar:2,depth:2,bent:{at:0,
   build:cover=>{
    put(cover.mount(-BAR,0),loop(t=>2.75*smoothstep(t,.1,.75)),wire)
   },
   // The tongue turns on the bar inside the last tube and rests on the far one.
   tongue:pin=>{
    const seat=pin.mount(-BAR,0),line=new T.CatmullRomCurve3([[0,0,.9],[0,2.2,2.55],[0,4.8,3.75],[0,RING.length-1.7,3.6],[0,RING.length-.5,3]].map(p=>new T.Vector3(...p as Point)))
    put(seat,new T.TubeGeometry(line,32,.62,16).scale(1.75,1,1),wire)
   }
  }}
 })
 const [twelve,six]=['band-12','band-6'].map(name=>band.getObjectByName(name)!)
 const still=<G extends T.BufferGeometry>(g:G,s:number)=>g.setAttribute('station',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(s),1))
 // The tubes are open at both flanks.
 for(const [side,pitch,end] of [[twelve,p12,length-BAR-1],[six,p6,length+tail-1]] as const)for(const [radius,material,out] of [[1.62,rim,.012],[1.45,bore,.024]] as const){
  const discs:T.BufferGeometry[]=[]
  for(let s=FIRST;s<end;s+=pitch)for(const e of [-1,1]){
   const {y,z}=place(s,0)
   discs.push(still(new T.CircleGeometry(radius,28).rotateY(e*pi/2).translate(e*(half(s)+out),y,z),s))
  }
  put(side,mergeGeometries(discs),material)
 }
 // A second ring runs through a tube of the buckle half and holds the tail.
 const s0=FIRST+max(0,n12-5)*p12,p=path.above(s0,0),q=path.above(s0+RING.length,0),keep=loop(t=>5.6*smoothstep(t,.05,.7))
 keep.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
 put(twelve,still(keep,s0),wire,0,p.y,p.z)
}

function ultra(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildScreen(root)
 buildBack(root)
 fitBand(root,a,b,oceanBand)
 return root
}

export const models:Models={
 'apple-watch-ultra-4':ultra
}
