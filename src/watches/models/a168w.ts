import * as T from 'three'
import {buildBracelet} from '../bracelet.ts'
import {engraving,fold} from '../clasp.ts'
import type {ClaspStyle,Piece} from '../clasp.ts'
import {SAYS,buildScreen,isPm,lcdPanel} from '../digital.ts'
import {facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {squareType} from '../square-type.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,hypot}=Math
const chrome=metal('steel','polish'),satin=metal('steel','satin')
const black=sharedStd({color:0x030304,roughness:.6,envMapIntensity:.14})

// Casio's US macro, centered on the display at 1000,940. Print and LCD coordinates
// below use the 1200 × 1035 crop starting at 400,445, with Y down.
const SCALE=47.2,X=(x:number)=>(x-600)/SCALE,Y=(y:number)=>(495-y)/SCALE
const TOP=9.6,FACE=8.48,LCD=7.88,END=19.3
const shapeOf=(p:Pair[])=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)))

// One quarter of the rounded octagon. The sides and the long top edge both bow out.
function frame(w:number,h:number,cut:number,r:number,bow=.23):Pair[]{
 const q:Pair[]=[]
 const line=(a:Pair,b:Pair,n:number,bend:Pair=[0,0])=>{
  for(let i=0;i<n;i++){
   const t=i/n,f=4*t*(1-t)
   q.push([a[0]+(b[0]-a[0])*t+f*bend[0],a[1]+(b[1]-a[1])*t+f*bend[1]])
  }
 }
 const corner=(a:Pair,b:Pair,c:Pair)=>line(a,c,12,[(2*b[0]-a[0]-c[0])/4,(2*b[1]-a[1]-c[1])/4])
 const x=w-cut-bow,y=h-cut*1.52-bow
 const a:Pair=[x-r,h-bow],b:Pair=[x+r*.55,h-bow-r*.84]
 const d:Pair=[w-bow-r*.55,y+r*.84],e:Pair=[w-bow,y-r]
 line([0,h],a,20,[0,bow*.25]);corner(a,[x,h-bow],b)
 line(b,d,8);corner(d,[w-bow,y],e);line(e,[w,0],14,[bow*.25,0])
 const half=[...q,[w,0] as Pair,...q.slice(1).reverse().map(([x,y]):Pair=>[x,-y])]
 return [...half,...half.map(([x,y]):Pair=>[-x,-y])]
}
function skin(root:T.Object3D,m:T.Material,rows:Point[][]){
 const n=rows[0].length
 const g=grid(n,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))][Math.round((1-u)*n)%n])
 const normal=g.attributes.normal
 for(let j=0;j<rows.length;j++){
  const a=j*(n+1),b=a+n,x=normal.getX(a)+normal.getX(b),y=normal.getY(a)+normal.getY(b),z=normal.getZ(a)+normal.getZ(b),l=hypot(x,y,z)||1
  normal.setXYZ(a,x/l,y/l,z/l);normal.setXYZ(b,x/l,y/l,z/l)
 }
 return put(root,g,m)
}
const ring=(p:Pair[],z:number):Point[]=>p.map(([x,y])=>[x,y,z])

const SILVER='#c6c6c6',RED='#d74856',GOLD='#d1ad77',BLUE='#034977'
const face=once(()=>sharedStd({roughness:.88,envMapIntensity:.08,map:canvasTex(3072,2688,c=>{
 c.fillStyle='#030405';c.fillRect(0,0,3072,2688)
 c.translate(1536,1344);c.scale(2,2)
 for(const [w,h,cut,r,width,color] of [[13.72,11.75,2.7,1.72,19,BLUE],[13.02,11.08,2.55,1.58,12,SILVER]] as const){
  c.beginPath()
  for(const [x,y] of frame(w,h,cut,r))c.lineTo(x*SCALE,-y*SCALE)
  c.closePath();c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 c.translate(-600,-495)
 const ink=(text:string,edges:number[],y:number,h:number,pen:number|Pair,color:string,lean=0)=>{
  c.strokeStyle=color
  squareType(c,[...text].map((ch,i)=>[ch,edges[2*i],edges[2*i+1]]),[-y,-y-h],pen,lean)
 }
 ink('CASIO',[188,256,258,333,335,399,411,425,438,507],33,57,[14,11],SILVER)
 ink('ALARMCHRONO',[569,605,613,640,644,680,688,720,729,769,795,830,840,871,882,915,921,957,966,997,1007,1043],43,38,[9,8],GOLD)
 c.fillStyle=BLUE;c.fill(new Path2D('M115 176L173 130H1057V223H173Z'))
 ink('E',[222,263],143,57,[13,11],SILVER,.21)
 ink('LECTRO',[273,298,306,334,341,374,382,410,415,447,455,490],161,37,[10,8],SILVER,.21)
 ink('L',[508,548],142,58,[16,13],SILVER,.21)
 ink('UMINESCENCE',[554,586,595,642,653,664,672,709,718,746,753,785,793,824,835,864,873,908,917,949,957,984],161,37,[10,8],SILVER,.21)
 for(const [x,y] of [[70,227],[65,777],[1131,779]]){
  c.fillStyle=RED;c.beginPath();c.arc(x,y,22,0,tau);c.fill()
 }
 c.save();c.translate(61,0);c.rotate(pi/2)
 ink('LIGHT',[276,300,312,319,332,365,378,410,421,451],-19,38,[8,7],SILVER)
 ink('MODE',[559,601,612,644,654,697,709,738],-19,38,[7,6],SILVER)
 c.restore()
 c.save();c.translate(1144,737);c.rotate(-pi/2)
 ink('START/STOP',[0,32,41,72,79,113,123,154,164,198,208,238,248,279,289,322,333,368,376,406],-20,40,[8,7],SILVER)
 c.restore()
 c.fillStyle=RED;c.fill(new Path2D('M238 794L295 776L284 827L235 810ZM906 778L960 794L956 810L897 825Z'))
 ink('ILLUMINATOR',[312,325,345,382,392,429,438,484,498,562,577,591,608,657,671,718,729,772,776,825,837,883],775,52,[14,11],RED,.21)
 c.fillStyle=SILVER;c.fill(new Path2D('M99 867H1101L1092 877H108Z'))
 ink('WATERRESIST',[191,249,255,300,303,343,354,390,402,442,765,807,817,853,863,904,914,926,937,976,981,1022],921,40,[12,9],GOLD)
 c.strokeStyle=GOLD;c.lineJoin='round';c.lineWidth=7;c.stroke(new Path2D('M482 902H723V949L693 982H511L482 949Z'))
 ink('W',[521,609],919,47,[15,10],GOLD)
 ink('R',[615,684],919,47,[13,10],GOLD,.25)
})}))

function buildFace(root:T.Group){
 const plate=shapeOf(frame(15.06,13.11,3.22,1.43)),hole=new T.Path()
 const w=460/SCALE,h=227/SCALE,r=48/SCALE
 hole.absarc(w-r,h-r,r,0,pi/2);hole.absarc(-w+r,h-r,r,pi/2,pi)
 hole.absarc(-w+r,-h+r,r,pi,1.5*pi);hole.absarc(w-r,-h+r,r,1.5*pi,tau)
 plate.holes.push(hole)
 const g=new T.ShapeGeometry(plate,16),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)*SCALE/1536+.5,position.getY(i)*SCALE/1344+.5)
 put(root,g,face(),0,0,FACE)
 const edge=hole.getPoints(16)
 put(root,grid(edge.length,1,(u,v)=>{const p=edge[Math.round(u*edge.length)%edge.length];return [p.x,p.y,v?LCD-.05:FACE]}),black)
 put(root,new T.PlaneGeometry(2*w+.4,2*h+.4),lcdPanel,0,0,LCD)
 const digit=(x:number,y:number,width:number,height:number,stroke:number,pitch:number)=>({
  at:[X(x),Y(y)] as Pair,width:width/SCALE,height:height/SCALE,stroke:stroke/SCALE,places:[pitch/SCALE],slant:.047,lens:true,gap:.075
 })
 buildScreen(root,LCD+.05,[
  {name:'hours',...digit(168,682,109,206,28,152),text:SAYS.hours},
  {name:'minutes',...digit(515,682,109,206,28,153),text:SAYS.minutes},
  {name:'seconds',...digit(820,682,78,146,21,104),text:SAYS.seconds},
  {name:'weekday',...digit(555,427,63,96,14,98),text:SAYS.weekday},
  {name:'date',...digit(809,430,69,104,17,92),text:SAYS.date}
 ],[
  {name:'colon',dots:[[X(479),Y(533),.3],[X(474),Y(625),.3]],on:()=>true},
  {name:'pm',pen:.18,lines:[
   [[-8.19,1.49],[-8.19,2.3],[-7.81,2.3],[-7.66,2.2],[-7.64,2.04],[-7.78,1.88],[-8.19,1.88]],
   [[-7.27,1.49],[-7.27,2.3],[-6.87,1.61],[-6.48,2.3],[-6.48,1.49]]
  ],on:isPm},
  {name:'chime',areas:[209,233,255,276,296].map((x,i)=>{
   const w=[16,12,10,8,7][i]
   return [[X(x),Y(317)],[X(x+w),Y(317)],[X(x+w+4),Y(335)],[X(x+w),Y(354)],[X(x),Y(354)],[X(i?x+4:x),Y(335)]]
  }),on:()=>true},
  {name:'bell',pen:.15,lines:[
   [[-5.61,3.07],[-5.46,3.6],[-5.35,3.73],[-4.91,3.73],[-4.8,3.6],[-4.68,3.07],[-5.61,3.07]],
   [[-5.13,3.73],[-5.13,3.92]]
  ],dots:[[-5.13,2.87,.12]],on:()=>true}
 ])
 const lens=(d:number)=>frame(14.9-d,12.98-d,3.16,1.48)
 skin(root,MAT.crystal,[ring(lens(0),FACE+.06),ring(lens(0),TOP-.18),ring(lens(.07),TOP-.04),ring(lens(.19),TOP)]).renderOrder=1
 const flat=lens(.19),n=flat.length
 put(root,grid(n,1,(u,v)=>{
  const [x,y]=flat[Math.round((1-u)*n)%n]
  return v?[0,0,TOP]:[x,y,TOP]
 }),MAT.crystal).renderOrder=1
}

// The profile measures 217 pixels from the stamped back to the crystal.
const hood=(y:number)=>7.42-(y-15.68)*.82
function buildCase(root:T.Group){
 const body=(d:number)=>frame(17.73-d,15.94-d,5.15,.68,.13)
 skin(root,chrome,[ring(body(.75),1.84),ring(body(.55),1.96),ring(body(.05),2.7),ring(body(0),2.88),ring(body(0),7.17),ring(body(.12),7.4),ring(body(.28),7.47)])
 put(root,new T.ShapeGeometry(shapeOf(body(.75))).rotateX(pi),chrome,0,0,1.84)
 const lip=(d:number)=>frame(16.3-d,14.39-d,4.55,.34,.08)
 const seat=(d:number)=>frame(15.15-d,13.21-d,3.29,1.55)
 skin(root,chrome,[ring(body(.24),7.41),ring(body(.3),7.65),ring(lip(-.13),9.21),ring(lip(0),9.29),ring(seat(0),9.29),ring(seat(.09),9.21),ring(seat(.09),8.4)])
 const buttons=groupAt(root);buttons.name='buttons'
 for(const side of [-1,1]){
  const end=groupAt(root,0,0,0,side===1?0:pi)
  // The top of the hood spans the tab. Two ears below carry the spring bar.
  const wall=(rows:Point[][],out:Point,m=chrome)=>put(end,facing(grid(rows.length-1,rows[0].length-1,(u,v)=>rows[Math.round(u*(rows.length-1))][Math.round(v*(rows[0].length-1))]),out),m)
  const ys=[15.37,15.72,16.5,17.4,18.5,19.15,END]
  const width=(y:number)=>12.64-(y-15.37)*.36
  const top=(y:number)=>hood(y)-(y===END?.12:0)
  wall(ys.map(y=>[-1,1].map(s=>[s*(width(y)-.13),y,top(y)])),[0,0,1],metal('steel','satinAcross'))
  wall(ys.map(y=>[-9,9].map(x=>[x,y,top(y)-1.05])),[0,0,-1])
  wall([-1,1].map(s=>[[9*s,END,top(END)],[9*s,END,top(END)-1.05]]),[0,1,0])
  for(const s of [-1,1]){
   const section=(y:number):Point[]=>{
    const w=width(y),h=top(y),lo=y<17.4?1.84-(y-15.37)*.4:y>18.5?1.03+(y-18.5)*.84:1.03
    return [[s*9,y,lo],[s*(w-.25),y,lo],[s*w,y,lo+.27],[s*w,y,h-.24],[s*(w-.13),y,h]]
   }
   wall(ys.map(section),[s,0,-.1])
   wall(ys.map(y=>[section(y)[0],[s*9,y,top(y)-.94]]),[-s,0,0])
   const nose=new T.Shape(section(END).map(([x,,z])=>new T.Vector2(x,-z)))
   nose.lineTo(s*9,-top(END))
   put(end,new T.ShapeGeometry(nose).rotateX(-pi/2),chrome,0,END,0)
   const hole=groupAt(end,s*width(17.72),17.72,2.76)
   hole.rotation.y=s*pi/2
   put(hole,new T.CircleGeometry(.56,32),MAT.darkVoid,0,0,.18)
   put(hole,new T.CircleGeometry(.34,32),satin,0,0,.2)
  }
  const guard=groupAt(root,side*17.2,0,4.57)
  guard.rotation.y=side*pi/2
  const ridge=(d:number,z:number)=>ring(frame(2.48-d,3.52-d,.33,.22,.01),z)
  skin(guard,chrome,[ridge(0,0),ridge(.3,.45),ridge(.6,.61),ridge(.73,.65)])
  put(guard,new T.ShapeGeometry(shapeOf(frame(1.75,2.79,.33,.22,.01))),chrome,0,0,.65)
  // Polished raised pads on both flanks. The upper right pad carries no button.
  for(const sign of [-1,1]){
   const pad=groupAt(root,side*17.17,sign*5.93,4.57)
   pad.rotation.y=side*pi/2
   const padRow=(d:number,z:number)=>ring(frame(2.61-d,3.19-d,.61,.45,.035),z)
   skin(pad,chrome,[padRow(-.15,-1.23),padRow(0,-.02),padRow(.12,.43),padRow(.28,.75),padRow(.46,.92),padRow(.66,.98)])
   put(pad,new T.ShapeGeometry(shapeOf(frame(1.95,2.53,.61,.45,.035))),chrome,0,0,.98)
   if(side===1&&sign===1)continue
   const button=groupAt(buttons,side*17.86,sign*5.93,4.68)
   button.rotation.y=side*pi/2
   put(button,new T.CircleGeometry(1.48,64),MAT.darkVoid,0,0,.32)
   put(button,polar([[0,1.42],[1.08,1.42],[1.19,1.36],[1.23,1.22],[1.23,.48],[1.34,.44],[1.34,.1]],0,0,96),chrome)
  }
 }
}

const backText=once(()=>engraving(16,12,c=>{
 c.textAlign='center';c.textBaseline='middle'
 const line=(text:string,x:number,y:number,width:number,size:number)=>{
  c.font='600 '+size+'px Arial'
  c.save();c.translate(x,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 line('CASIO',0,-4.7,6,1.7)
 line('3298',-3,-2.6,3.3,1.22);c.lineWidth=.11;c.strokeRect(-5,-3.35,4,1.5)
 line('A168',2.42,-2.6,4.3,1.35)
 line('STAINLESS STEEL BACK',0,-.45,13,1.3)
 line('WATER RESISTANT',0,1.53,10,1.25)
 line('MADE IN THAILAND',0,3.42,8.2,1.03)
 line('DH',0,4.83,1.4,.92)
}))
function buildBack(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=pi
 const plate=frame(15.08,14.64,5.1,.64,.08)
 skin(back,satin,[ring(plate,-1.89),ring(plate,-1.43),ring(frame(14.94,14.5,5.1,.64,.08),-1.31)])
 const path=shapeOf(frame(14.94,14.5,5.1,.64,.08))
 path.holes.push(new T.Path().absarc(0,0,13.35,0,tau))
 put(back,new T.ShapeGeometry(path,96),satin,0,0,-1.31)
 put(back,polar([[0,0],[12.28,0],[12.46,-.07],[12.75,-.35],[13.1,-1.18],[13.35,-1.31]]),satin)
 put(back,new T.PlaneGeometry(16,12),backText(),0,0,.015).rotation.z=-pi/2
 for(const x of [-8.58,8.58])for(const y of [-13.47,13.47]){
  const screw=groupAt(back,x,y,-1.32)
  put(screw,polar([[0,.37],[.86,.37],[1,.27],[1,.06],[.93,0]],0,0,48),chrome)
  for(const turn of [.29,.29+pi/2])put(screw,new T.PlaneGeometry(1.32,.2).rotateZ(turn+x),MAT.darkVoid,0,0,.38)
 }
}

// Adjustable clasp with a stamped cover that hooks over a sliding plate.
export const casioStamp=once(()=>engraving(12,3,c=>squareType(c,[['C',-5.58,-3.2],['A',-3.1,-.62],['S',-.5,1.65],['I',2.03,2.47],['O',2.82,5.24]],[1,-1],[.46,.39])))
/** Also on the Databank, which marks its cover along the band. */
export const claspWith=(mark:(cover:Piece,h:number)=>void,knuckle=5.12):ClaspStyle=>({half:8.3,build(space){
 const w=space.width/2+.37,{top,low}=space
 const plate=space.piece('clasp-link',6,6.7,low)
 plate.tile({x:[-w,w],s:[-7,8.4],top:top-.1,low:low+.1,face:satin,edge:chrome,bevel:.24})
 plate.done()
 const cover=space.piece('clasp-cover',12,-7,top,-1.55)
 cover.tile({x:[-w+.33,w-.33],s:[-6.8,8.24],top:top+.54,low:top-.17,face:satin,edge:chrome,bevel:.17})
 mark(cover,top+.54)
 for(const s of [-1,1])cover.tile({x:[s*knuckle-.83,s*knuckle+.83],s:[-8.45,-6.6],top:top+.37,low:low+.28,face:chrome,bevel:.28})
 cover.done()
 const joint=space.piece('clasp-link',12,-8,top)
 joint.tile({x:[-8,8],s:[-8.55,-7.04],top:top+.02,low:low+.3,face:satin,bevel:.19})
 joint.done()
 fold(space,[3.3,1.05],[-7.6,.82],[7.6,.36])
}})
const clasp=claspWith((cover,h)=>cover.decal(casioStamp(),12,3,5.02,h))
function bracelet(band:T.Object3D,a:number,b:number){
 const thick=2.04,width=21.4
 const path=new BandPath(wristCurve(a,b,END+.53,2.68,thick/2+.31))
 const side={width:6.87,face:satin,edge:chrome,side:satin,bevel:.12,loose:true}
 buildBracelet(band,{
  path,pitch:5.45,thick,arch:.23,roll:.8,taper:16/width,taperLength:34,core:3.83,
  columns:[
   {...side,x:-7.265},
   {x:0,width:7.66,face:satin,edge:chrome,phase:.45,lift:.04,bevel:.1},
   {...side,x:7.265}
  ],
  endLink:{from:16.6,top:y=>3.18+(y-16.6)*.17,bend:19.7,thick:1.92},
  clasp
 })
 for(const turn of [0,pi]){
  const end=groupAt(band,0,0,0,turn);end.name='band-end'
  put(end,new T.CylinderGeometry(.85,.85,18,48).rotateZ(pi/2),satin,0,17.72,2.76)
  for(const s of [-1,1])put(end,new T.BoxGeometry(5.02,3.24,1.64).rotateX(-.08),satin,s*6.39,18.56,2.69)
 }
}

function a168w(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'casio-a168w':a168w
}
