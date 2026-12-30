import * as T from 'three'
import {box,grid,groupAt,polar,put,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {buildPlates} from '../../bracelet.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {BandPath,caseFrame} from '../../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {SAYS,buildScreen,isPm} from '../../digital.ts'
import {mask} from '../../dial-print.ts'
import {squareType} from '../../square-type.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'
import {dimple,line,outline,reach} from '../../brands/gshock.ts'
import type {Corner} from '../../brands/gshock.ts'
import {BLUETOOTH,CASIO,LEFT,MULTI,RECEIVING,RIGHT,SHIELD,SIGNS,SPLIT,TOUGH,WATER,WAVES} from '../../print/fullmetal-print.ts'
import type {Models} from '../../index.ts'

// G-Shock GMW-B5000D-1C "Full Metal" (module 3539). Bezel, print, screen and outline are measured on Casio's 2000 px
// macro at 47.2 px/mm, the bracelet on the front and three-quarter photos. Heights are read from oblique photos.

const {PI:pi,abs,sin,cos,atan2,hypot,min,max,ceil}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const POLISH=metal('steel','polish'),SATIN=metal('steel','satin'),BLACK=sharedStd({color:0x3a3b3e,metalness:.9,roughness:.3}),RIM=sharedStd({color:0x5a5b5f,metalness:.7,roughness:.28})

const GLASS=12.3,TOP=13,STEP=11.05
const octagon=(x:number,y:number,sideY:number,topX:number,r:number):Corner[]=>[[x,sideY,r],[topX,y,r]]
const v2=(points:Pair[])=>points.map(([x,y])=>new T.Vector2(x,y))

/** From the glass outwards: the edge of the glass, both edges of the brushed frame, its polished bevel and the foot of its wall. */
const RINGS=[octagon(15.05,12.55,7.7,10.2,5.8),octagon(15.5,13,8,10.5,5.8),octagon(18.75,16.6,9.5,11.5,9),octagon(19.25,17.1,9.7,11.7,9.2),octagon(19.45,17.35,9.8,11.8,9.3)]
/** The case from above. Two cuts on each corner part the teeth. */
const PLAN:Corner[]=[
 [21.6,3.3,.4],[20,6.3,1],[19.65,8.4,2.5],[20.1,11,.45],[19.45,11.75,.3],[18.5,11.55,.2],[17.6,12.95,.2],
 [18.1,13.6,.35],[16.95,15,.3],[16,14.5,.2],[15,15.5,.2],[14.95,16.4,.3],[14,19.2,6],[13.1,22.75,.12]
]
/**
 * What sets one square-bracelet G-Shock case apart from another. `rings` run from the glass outwards, `cuts` part the
 * teeth, the shoulder drops by `fall` from `from` over 5.4 mm, and `end` is where the bracelet starts.
 */
export type Shell={rings:Corner[][];plan:Corner[];glass:number;top:number;step:number;cuts:Pair[];from:number;fall:number;dimple?:Pair;end:number;wide:number}
const SHELL:Shell={rings:RINGS,plan:PLAN,glass:GLASS,top:TOP,step:STEP,cuts:[[18.15,12.35],[15.6,15.15]],from:17.35,fall:2.43,dimple:[9.9,20],end:24.5,wide:25.5}

export function buildShell(root:T.Object3D,{rings:RINGS,plan:PLAN,glass:GLASS,top:TOP,step:STEP,cuts,from,fall,dimple:dent,end,wide}:Shell=SHELL){
 /** Height of the shoulder, which rounds off toward the bracelet. */
 const shoulder=(y:number)=>STEP-fall*clamp((y-from)/5.4,0,1)**1.8
 const corners=outline(PLAN),rings=RINGS.map(r=>reach(outline(r))),plan:Pair[]=[]
 corners.forEach(([x,y],i)=>{
  const [u,v]=corners[(i+1)%corners.length],n=ceil(hypot(u-x,v-y)/(min(abs(y),abs(v))>16?.16:.3))
  for(let k=0;k<n;k++)plan.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 const nx=plan.length,edges=plan.map(([x,y])=>rings.map(r=>r(atan2(x,y))))
 const sheet=(material:T.Material,ny:number,point:(i:number,v:number)=>Point)=>{
  const g=grid(nx,ny,(u,v)=>point((nx-Math.round(u*nx))%nx,v)),n=g.attributes.normal
  for(let j=0;j<=ny;j++){
   const a=j*(nx+1),b=a+nx,sum=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize()
   for(const k of [a,b])n.setXYZ(k,sum.x,sum.y,sum.z)
  }
  put(root,g,material)
 }
 const between=(a:number,b:number,z0:number,z1:number,bow=0)=>(i:number,v:number):Point=>{
  const [p,q]=[edges[i][a],edges[i][b]]
  return [lerp(p[0],q[0],v),lerp(p[1],q[1],v),lerp(z0,z1,v)+bow*sin(v*pi)]
 }
 sheet(POLISH,4,between(0,1,GLASS-.13,TOP-.008,.1))
 sheet(SATIN,2,between(1,2,TOP,TOP-.03))
 sheet(POLISH,4,between(2,3,TOP-.03,TOP-.42,.04))
 sheet(POLISH,5,(i,v)=>{const [x,y]=between(3,4,0,0)(i,1-cos(v*pi/2));return [x,y,lerp(TOP-.42,STEP+.02,sin(v*pi/2))]})
 // The shoulder and the teeth, then the brushed flank with its polished edge.
 const height=(i:number,q:number)=>{
  const [dx,dy]=edges[i][4],[sx,sy]=plan[i],x=lerp(abs(dx),abs(sx),q),y=lerp(abs(dy),abs(sy),q),ay=abs(sy)
  const lobe=smoothstep(ay,15.7,16.3),guard=1-smoothstep(ay,3.3,5.8)
  const cut=max(...cuts.map(([u,v])=>1-smoothstep(hypot(abs(sx)-u,ay-v),.75,1)))
  const side=STEP-lerp(.8,.45,guard)*q-1.05*cut*smoothstep(q,.14,.3)
  return lerp(side,shoulder(y),lobe)+(dent?lobe*dimple(hypot(x-dent[0],y-dent[1]),1.8,.55):0)
 }
 const roll=(i:number)=>{const [dx,dy]=edges[i][4],[sx,sy]=plan[i];return .32/max(.7,hypot(sx-dx,sy-dy))}
 sheet(POLISH,46,(i,v)=>{
  const [dx,dy]=edges[i][4],[sx,sy]=plan[i],q=v*(1-roll(i))
  return [lerp(dx,sx,q),lerp(dy,sy,q),height(i,q)]
 })
 const low=(i:number)=>lerp(5.6,3.4,smoothstep(abs(plan[i][1]),12,16.4))
 sheet(POLISH,3,(i,v)=>{
  const [dx,dy]=edges[i][4],[sx,sy]=plan[i],r=roll(i),q=1-r*(1-sin(v*pi/2))
  return [lerp(dx,sx,q),lerp(dy,sy,q),height(i,1-r)-.32*(1-cos(v*pi/2))]
 })
 sheet(SATIN,3,(i,v)=>[...plan[i],lerp(height(i,1-roll(i))-.32,low(i),v)])
 sheet(POLISH,3,(i,v)=>{const [x,y]=plan[i],k=1-v*2.6/hypot(x,y);return [x*k,y*k,low(i)-.05*sin(v*pi)]})
 // The last strip before the bracelet has a slope of its own.
 for(const side of [1,-1]){
  const strip=new T.Shape(v2([[end-2.1,3.4],[end-.05,3.4],[end,6.85],[end-.15,7.05],[end-1.65,8.28],[end-2.1,8.3]]))
  const g=new T.ExtrudeGeometry(strip,{depth:wide,bevelSize:.12,bevelThickness:.12,bevelOffset:-.12,bevelSegments:2}).translate(0,0,-wide/2)
  put(groupAt(root,0,0,0,side<0?pi:0),g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0))),[SATIN,POLISH])
 }
}

/** Buttons at the four corners and the screws of the bracelet: x, y, z and how far they turn toward 12 and 6. */
export function buildControls(root:T.Object3D,[bx,by,bz,bt,br]=[18.2,6.6,7.7,.33,1.72],[hx,hy,hz]=[13.35,20.5,5.9]){
 const buttons=groupAt(root);buttons.name='buttons'
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const button=groupAt(buttons,sx*bx,sy*by,bz)
  button.rotation.order='ZYX'
  button.rotation.set(0,sx*pi/2,sx*sy*bt)
  put(button,polar([[br,0],[br,2.5],[br-.06,2.64],[br-.22,2.72],[0,2.76]],0,0,64),POLISH)
  // Slotted screws of the bracelet.
  const screw=groupAt(root,sx*hx,sy*hy,hz)
  screw.rotation.order='ZYX'
  screw.rotation.set(0,sx*pi/2,sx*sy*.25)
  put(screw,polar([[1.2,0],[1.2,.62],[1.08,.76],[0,.78]],0,0,48),POLISH)
  put(screw,new T.PlaneGeometry(2.1,.3),MAT.darkVoid,0,0,.79).rotation.z=.6*sx*sy
 }
}

const INK={white:'#c9cccc',blue:'#2f9db4',gold:'#c0942c',red:'#9d150f'}
const trace=(c:CanvasRenderingContext2D,corners:Corner[])=>{
 c.beginPath()
 for(const [x,y] of outline(corners))c.lineTo(x,-y)
 c.closePath()
}
const LCD:Pair=[10.2,6.43],SUNK=.42
/** The solar cell shows as bricks behind the print. */
const face=once(()=>sharedStd({roughness:.3,metalness:0,envMapIntensity:.16,map:canvasTex(1984,1702,c=>{
 c.translate(992,851);c.scale(64,64)
 c.fillStyle='#08080a';c.fillRect(-16,-14,32,28)
 c.save();trace(c,octagon(12.45,9.9,6.1,8.7,2.8));c.clip()
 for(let row=-20;row<=20;row++){
  const y=-(4.69+.519*(row-9)),from=row%2?-7.18:-6.52
  for(let k=-6;k<16;k++){
   const x=from+(k-1)*1.32
   c.fillStyle='#3d3d40';c.fillRect(x,y-.2,1.18,.4)
   c.fillStyle='#565659';c.fillRect(x+.03,y+.02,1.12,.16)
  }
 }
 c.restore()
 c.strokeStyle=INK.red;c.lineWidth=.45;trace(c,octagon(13,10.4,6.6,9.2,4));c.stroke()
 c.fillStyle='#050506';trace(c,[[10.75,6.97,2.05]]);c.fill()
 c.fillStyle='#8b8c8c';trace(c,[[10.65,6.87,2]]);c.fill()
 for(const [color,paths] of [[INK.white,[CASIO,LEFT,RIGHT,SPLIT,RECEIVING]],[INK.gold,[TOUGH,SHIELD,BLUETOOTH,MULTI]],[INK.blue,[WATER]]] as [string,string[]][]){
  c.fillStyle=color
  if(color===INK.white)for(const [x,y] of [[5.49,8.87],[5.39,-8.9]]){c.beginPath();c.arc(x,-y,.11,0,tau);c.fill()}
  c.strokeStyle=color;c.lineWidth=.045
  for(const path of paths){const print=new Path2D(path);c.fill(print,'evenodd');if(path===WATER||path===SHIELD)c.stroke(print)}
 }
})}))
const panel=once(()=>sharedStd({roughness:.6,envMapIntensity:.45,map:canvasTex(1320,836,c=>{
 c.fillStyle='#bcc2bd';c.fillRect(0,0,1320,836)
 c.translate(660,418);c.scale(1320/20.8,836/13.17)
 c.fillStyle='#050506'
 c.fill(new Path2D(SIGNS),'evenodd');c.fill(new Path2D(WAVES),'evenodd')
})}))
const segment=sharedStd({color:0x030405,roughness:.45,envMapIntensity:.08})

const always=()=>true
/** Print and screen lie 0.47 mm higher than the photo shows, because it looks a little over the edge of the frame. */
const shift=(points:Pair[])=>points.map(([x,y]):Pair=>[x-.07,y+.47])
const lean=(x0:number,x1:number,y0:number,y1:number):Pair[]=>shift([[x0,y0],[x1-.06,y0],[x1,y1],[x0+.06,y1]])
const frame=outline([[4.65,2.02,.45]]).map(([x,y]):Pair=>[x+4.92,y+2.93])
const signs=[
 {name:'colon',areas:[lean(-2.99,-2.33,-2.8,-2.14),lean(-3.18,-2.52,-4.92,-4.26)],on:always},
 {name:'dot',areas:[lean(4.7,5.11,1.19,1.67),lean(4.75,5.17,1.74,2.22)],on:always},
 {name:'box',pen:.085,lines:[[...frame,frame[0]]],on:always},
 {name:'pm',pen:.2,lines:[shift([[-8.97,-1.31],[-8.97,-.42],[-8.45,-.42],[-8.37,-.5],[-8.37,-.8],[-8.45,-.88],[-8.97,-.88]])],on:isPm},
 {name:'mute',pen:.09,lines:[shift([[9.08,-2.08],[9.27,-1.12],[9.45,-1.42],[9.68,-1.6],[9.6,-1.78],[9.3,-1.98]]),shift([[8.72,-1.42],[9.45,-2.12]])],dots:[[8.83,-1.63,.2],[8.7,-1.65,.17]] as [number,number,number][],on:always}
]

function buildFace(root:T.Object3D){
 const [w,h]=[31,26.6],z=GLASS-.35,sheet=new T.Shape(v2([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]))
 const edge=v2(outline([[...LCD,1.6]]))
 sheet.holes.push(new T.Path(edge))
 const g=new T.ShapeGeometry(sheet),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
 put(root,g,face(),0,0,z)
 const wall=grid(edge.length,1,(u,v)=>{const p=edge[Math.round((1-u)*edge.length)%edge.length];return [p.x,p.y,z-SUNK*v]})
 put(root,wall,MAT.darkVoid)
 put(root,new T.PlaneGeometry(20.8,13.17),panel(),0,0,z-SUNK-.02)
 const big={height:4.96,width:2.49,stroke:.86,gap:.07,slant:.09,lens:true},dots={width:1.32,height:2.73,stroke:.1,gap:.045,slant:.095,places:[1.8],blocks:true}
 buildScreen(root,z-SUNK,[
  {name:'hours',at:[-9.76,-5.55],...big,places:[3.31],text:SAYS.hours},
  {name:'minutes',at:[-2.13,-5.55],...big,places:[3.31],text:SAYS.minutes},
  {name:'seconds',at:[4.91,-5.4],width:1.84,height:3.31,stroke:.64,gap:.055,places:[2.46],slant:.09,lens:true,text:SAYS.seconds},
  {name:'weekday',at:[-5.2,1.61],width:1.58,height:2.84,stroke:.56,gap:.05,places:[2.48],slant:.09,lens:true,text:SAYS.weekday},
  {name:'month',at:[1.03,1.66],...dots,text:SAYS.month},
  {name:'date',at:[5.52,1.66],...dots,text:SAYS.date}
 ],signs,segment)
 put(root,new T.ShapeGeometry(new T.Shape(v2(outline(octagon(15.12,12.62,7.75,10.25,5.8)))),4),MAT.crystal,0,0,GLASS).renderOrder=1
}

/** Words pressed into the brushed frame. */
const WORDS:[string,Pair[],Pair,Pair][]=[
 ['PROTECTION',[[-8,-6.7],[-6.35,-5],[-4.7,-3.1],[-2.75,-1.35],[-1,.2],[.5,1.95],[2.2,3.6],[3.92,4.23],[4.57,6.2],[6.5,8.1]],[15.05,13.87],[.27,.24]],
 ['G-SHOCK',[[-8.4,-6.2],[-5.65,-4.6],[-4.1,-2],[-1.55,.65],[1.1,3.4],[3.9,6.05],[6.45,8.6]],[-13.48,-15.08],[.48,.38]]
]
const pressed=once(()=>WORDS.map(([text,edges,[top,bottom],pen])=>{
 const y=(top+bottom)/2,letters=line(text,edges)
 return sharedStd({transparent:true,roughness:.34,metalness:.75,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(1536,192,c=>{
  c.translate(768,96);c.scale(85.33,85.33)
  // A dark edge, then the lighter floor of the groove.
  c.fillStyle=c.strokeStyle='#6e7073';squareType(c,letters,[top-y,bottom-y],pen)
  c.fillStyle=c.strokeStyle='#e2e4e6'
  squareType(c,letters.map(([l,a,b])=>[l,a+.06,b-.06]),[top-y-.06,bottom-y+.06],[pen[0]-.12,pen[1]-.12])
 })})
}))

const etched=once(()=>{
 const map=mask(1536,30,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,weight=400)=>{
   // Each letter takes the room of its own width.
   c.font=`${weight} ${h/.72}px Arial`;c.textAlign='center';c.textBaseline='middle'
   const wide=[...text].map(l=>c.measureText(l).width+.2),step=(to-from)/wide.reduce((a,b)=>a+b)
   let at=from
   for(const [i,l] of [...text].entries()){c.save();c.rotate((at+wide[i]*step/2)*pi/180);c.fillText(l,0,-r);c.restore();at+=wide[i]*step}
  }
  const flat=(text:string,y:number,width:number,h:number,font:string)=>{
   c.save();c.font=font.replace('$',String(h/.7));c.textAlign='center';c.textBaseline='alphabetic'
   c.translate(0,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
  }
  c.rotate(54*pi/180)
  ring('MULTI BAND 6',-76,-32,13.6,1,700)
  ring('3539',-42,-23,10.2,1.35)
  ring('IC : 2388B-S41W',15,75,12,.95)
  ring('GMW-B5000',13,71,9.6,1.3)
  ring('TOUGH SOLAR',33,73,13.7,.95,700)
  ring('UK',77,82,14,.9,700);ring('CA',77,82,12.9,.9,700)
  ring('CE',90,100,13.4,1.5)
  ring('STAINLESS STEEL',84,156,10.2,1.05)
  ring('R-R-CAI-S41W',107,160,12.7,1)
  ring('FCC ID : BBQS41W',194,251,12.9,1)
  ring('WATER RESISTANT 20BAR',183,286,10.7,1.2)
  c.lineWidth=.13;c.beginPath();c.arc(0,0,11.4,-135*pi/180,-110*pi/180);c.arc(0,0,9.1,-110*pi/180,-135*pi/180,true);c.closePath();c.stroke()
  c.save();c.rotate(-94*pi/180);c.translate(0,-13.4);c.lineWidth=.3
  c.beginPath();c.moveTo(-.7,-.55);c.lineTo(.7,.65);c.lineTo(0,1.3);c.lineTo(0,-1.3);c.lineTo(.7,-.65);c.lineTo(-.7,.55);c.stroke();c.restore()
  squareType(c,line('CASIO',[[-3.5,-2.25],[-2.05,-.75],[-.6,.6],[.85,1.15],[1.45,3.1]]),[6.6,5.4],[.28,.24])
  flat('Shock',1.2,11,2.5,'italic 700 $px "Times New Roman", Times, serif')
  flat('Resistant',-2.1,17.4,2.5,'italic 700 $px "Times New Roman", Times, serif')
  flat('MADE IN JAPAN',-5.1,9.3,.95,'400 $px Arial')
  flat('H',-7,.65,.95,'400 $px Arial')
 })
 return sharedStd({color:0xb3a893,alphaMap:map,transparent:true,roughness:.7,metalness:.2,envMapIntensity:.5})
})

export function buildBack(root:T.Object3D,print:T.Material=etched()){
 // The black inner case, with the blocks that hold the bracelet between them.
 const body=new T.Shape(v2(outline(octagon(18.6,17.9,7.5,11.2,5))))
 put(root,new T.ExtrudeGeometry(body,{depth:5.4,bevelSize:.4,bevelThickness:.4,bevelOffset:-.4,bevelSegments:3}),BLACK,0,0,2.6)
 for(const sy of [1,-1])for(const x of [-9.6,0,9.6])box(root,BLACK,x,sy*19.9,5.4,4.3,5,4.4,.35)
 const back=groupAt(root,0,0,1)
 back.rotation.y=pi
 put(back,polar([[17.3,-1.4],[17.3,-.1],[17.1,.08],[16.8,.12],[15.4,.72],[14.95,.94],[14.7,1]]),RIM)
 put(back,new T.CircleGeometry(14.7,96),BLACK,0,0,1)
 for(let i=0;i<6;i++){
  const a=(i*60+16)*pi/180,notch=groupAt(back,sin(a)*16.15,cos(a)*16.1,.42,-a)
  notch.rotation.order='ZXY';notch.rotation.x=-.4
  box(notch,MAT.darkVoid,0,0,0,2.3,1.4,.12,.03)
 }
 put(back,new T.CircleGeometry(15,64),print,0,0,1.006).castShadow=false
}

const stamp=once(()=>engraving(14,3,c=>{
 c.strokeStyle=c.fillStyle='#86878a'
 squareType(c,line('G-SHOCK',[[-6.2,-4.6],[-4.1,-3.2],[-2.8,-1.3],[-.95,.65],[1,2.6],[2.95,4.45],[4.8,6.2]]),[.8,-.8],[.33,.26])
}))
/** One long pressed cover with bevelled flanks. An oval button on each side opens it, nearer to the end with the name. */
export const clasp:ClaspStyle={half:13.4,build(space){
 const w=space.width/2+.35,top=.55,low=space.low+.5,end=14
 const cover=space.piece('clasp-cover',12,-end,0,-1.5)
 const slope=1.15,base=top-.5
 cover.tile({x:[-w,w],s:[-end,end],top:base,low,face:POLISH,edge:POLISH,bevel:.04})
 cover.tile({x:[slope-w,w-slope],s:[-end,end],top,low:base,face:SATIN,edge:POLISH,bevel:.05})
 for(const side of [-1,1]){
  const across=(u:number)=>side<0?lerp(-w,slope-w,u):lerp(w-slope,w,u),rise=(u:number)=>lerp(base,top-.03,side<0?u:1-u)
  const at=(x:number,s:number,h:number)=>{const p=space.surface(s,h);return [x,p.y,p.z,p.upY,p.upZ]}
  cover.links.sheet(SATIN,1,24,(u,v)=>at(across(u),lerp(-end,end,v),rise(u)))
  for(const tip of [-1,1])cover.links.sheet(POLISH,1,1,(u,v)=>at(across(u),tip*end,lerp(rise(u),base,tip<0?1-v:v)))
  // Half an oval stands out on each side.
  const oval=new T.Mesh(new T.SphereGeometry(1,32,20).scale(1.35,3.2,.95),POLISH)
  oval.name='pusher';oval.userData.side=side;oval.castShadow=oval.receiveShadow=true
  cover.mount(3.6,(base+low)/2,side*(w-.1)).add(oval)
 }
 cover.decal(stamp(),14,3,11.2,top)
 cover.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

/**
 * Each link is a plate with a tongue that reaches into a notch of the next one. The notch is deeper than the tongue,
 * so a polished roll shows between them. A dimple with a flat stud marks each pin.
 */
/** `half` is half the width of the notch and `inset` how far the dimples sit inside the edge. `narrow` shrinks both with the band. */
export function buildBand(band:T.Object3D,a:number,b:number,{half:wideHalf=4.5,inset:wideInset=2.25,from=24.55,z=6.95,narrow=false}={}){
 const thick=3.1,gap=.05,bevel=.16,notch=3.1,tongue=1.75
 buildPlates(band,{
  path:new BandPath(integratedCurve(a,b,from,z,thick+.2,.78)),pitch:6.6,first:8.4,thick,width:25,claspWidth:17.2,taperLength:58,clasp,
  plate(links,frame,{index,last,length,start,end}){
   const y=length/2-gap,near=start/2,far=end/2,k=narrow?near/12.5:1,half=wideHalf*k,inset=wideInset*k,at=(py:number)=>lerp(near,far,py/length+.5)
   const shape=new T.Shape(v2([
    ...index?[[half,-y],[near,-y]]:[[-near,-y],[near,-y]] as Pair[],[far,y],
    ...last?[]:[[half-.12,y],[half-.12,y+tongue],[.12-half,y+tongue],[.12-half,y]] as Pair[],[-far,y],
    ...index?[[-near,-y],[-half,-y],[-half,notch-y],[half,notch-y]] as Pair[]:[]
   ] as Pair[]))
   const row=index?notch-y+.15:.3,studs:Pair[]=[-1,1].map(s=>[s*(at(row)-inset-(near-8.6)*.16),row])
   for(const [x,py] of studs)shape.holes.push(new T.Path().absarc(x,py,1.25,0,tau,true) as T.Path)
   links.part(frame,new T.ExtrudeGeometry(shape,{depth:thick-2*bevel,curveSegments:20,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2}).translate(0,0,bevel-thick/2),[SATIN,POLISH])
   for(const [x,py] of studs)links.part(frame,polar([[1.3,-.15],[1.22,-.4],[1.08,-.58],[.95,-.62],[.9,-.5],[.84,-.45],[0,-.44]],0,0,32).translate(x,py,thick/2),POLISH)
   // The holes stop above the wrist.
   for(const [x,py] of studs)links.part(frame,new T.CircleGeometry(1.32,24).rotateX(pi).translate(x,py,.06-thick/2),SATIN)
   if(index){
    // The hinge under the notch closes the band, and its roll catches the light.
    links.part(frame,new T.BoxGeometry(2*half+.2,notch+.9,1.1).translate(0,notch/2-y-.35,-thick/2+.62),SATIN)
    links.part(frame,new T.CylinderGeometry(1,1,2*half+.1,20).rotateZ(pi/2).translate(0,notch-y-.95,-.35),POLISH)
   }else for(const x of [-5,5])links.part(caseFrame,new T.BoxGeometry(4.6,7,1.8).translate(x,from-2.95,z-2.6),SATIN)
  }
 })
}

function fullMetal(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildFace(root)
 buildBack(root)
 WORDS.forEach(([, ,[top,bottom]],i)=>put(root,new T.PlaneGeometry(18,2.25),pressed()[i],0,(top+bottom)/2,TOP+.008).castShadow=false)
 fitBand(root,a,b,(band,a,b)=>buildBand(band,a,b))
 return root
}

export const models:Models={
 'casio-gmw-b5000d':(a,b)=>fullMetal(a,b)
}
