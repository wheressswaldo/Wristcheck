import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {halfRound} from '../bracelet-styles.ts'
import {along,inscription,mask,serifs,signature,spaced} from '../dial-print.ts'
import {box,chamfered,coin,facets,facing,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {cyclops,dateLens,gasket} from '../brands/rolex.ts'
import {sunray} from '../sunray.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,abs,max,min,hypot,atan2,cos,sin,sqrt}=Math
const {lerp}=T.MathUtils

// Plan and dial are measured on Citizen's 2048 px front photo at 28.3 px/mm, whose camera stood 9 degrees low.
// Heights come from its profile, scaled to the published 11.7 mm.

/* ---------- Case ---------- */

/** Heights: flat top, top and foot of the end faces, foot of the flank, dial and crystal. */
const DECK=8.63,TIP=5.98,HEEL=2.86,FOOT=4.3,DIAL=9.5,TOP=11.7
/** Distances from the middle: crease of the flat top, floor of the notch, end of the case. */
const CREASE=18.8,FLOOR=19.25,END=22.3,NOTCH=4.65
const FALL=(DECK-TIP)/(END-CREASE)
/** Half the width: straight flanks that run into a curve at 3 and 9. */
const HALF=20,SLOPE=.488,CURVE=20.5
const across=(y:number)=>{
 const secant=hypot(1,SLOPE)
 return y<CURVE*SLOPE/secant?HALF-CURVE+sqrt(CURVE**2-y*y):HALF+CURVE*(secant-1)-SLOPE*y
}
/** The crown points 36 degrees below 3 o'clock and sits in a scoop of the flank. */
const CROWN={turn:36*pi/180,y:12.1,z:4.85,scoop:3}
const top=(y:number)=>min(DECK,DECK-(y-CREASE)*FALL)
const under=(y:number)=>y<16.4?FOOT:y<19.6?lerp(FOOT,HEEL,(y-16.4)/3.2):y<21.2?HEEL:lerp(HEEL,TIP,(y-21.2)/(END-21.2))
/** The polished chamfer beside the flat top runs out to nothing at the end of the case. */
const share=(y:number)=>y<CREASE?1:(END-y)/(END-CREASE)
const inner=(y:number)=>across(y)-.85*share(y)

/** Polished slopes that look past the wrist, not into it, reflect the room at full strength. */
const open=(mesh:T.Mesh)=>{mesh.geometry.setAttribute('outward',mesh.geometry.attributes.normal.clone())}

function buildCase(root:T.Object3D){
 const {steel,steelSatin:satin}=MAT
 const steps=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i)=>lerp(from,to,i/n))
 // One quarter, mirrored four ways. `crown` marks the quarter with the scoop.
 const sheet=(nx:number,rows:number[],[dx,dy,dz]:Point,m:T.Material,point:(u:number,y:number,v:number,crown:boolean)=>Point,past=false)=>{
  for(const sx of [-1,1])for(const sy of [-1,1]){
   const mesh=put(root,facing(grid(nx,rows.length-1,(u,v)=>{
    const [x,y,z]=point(u,rows[Math.round(v*(rows.length-1))],v,sx>0&&sy<0)
    return [sx*x,sy*y,z]
   }),[sx*dx,sy*dy,dz]),m)
   if(past)open(mesh)
  }
 }
 const lower=(y:number,crown:boolean)=>{
  const d=y-CROWN.y,{scoop:r,z}=CROWN
  return crown&&abs(d)<r?max(under(y),z+sqrt(r*r-d*d)):under(y)
 }
 const a=CROWN.y-CROWN.scoop,b=CROWN.y+CROWN.scoop
 const flank=[...steps(0,a-.01,24),...steps(0,1,40).map(t=>CROWN.y-CROWN.scoop*cos(t*pi)),...steps(b+.01,16.4,3),CREASE,19.6,21.2,END].sort((p,q)=>p-q)
 const hole=18.3,split=.8
 sheet(6,steps(0,1,120),[0,0,1],satin,(u,_,v)=>{
  const s=min(1,v/split),y=CREASE*s,x=inner(y)*(1-max(0,(v-split)/(1-split))),turn=atan2(y,x)
  return [lerp(hole*cos(turn),x,u),lerp(hole*sin(turn),y,u),DECK]
 })
 sheet(1,flank,[1,0,1],steel,(u,y)=>[lerp(inner(y),across(y),u),y,top(y)-.6*share(y)*u],true)
 sheet(1,flank,[1,0,0],steel,(u,y,_,crown)=>{const high=top(y)-.6*share(y);return [across(y),y,lerp(high,min(high,lower(y,crown)),u)]})
 // The sloped ends, on both sides of the notch for the bracelet.
 sheet(1,[CREASE,FLOOR],[0,1,1],satin,(u,y)=>[u*inner(y),y,top(y)])
 sheet(1,[FLOOR,END],[0,1,1],satin,(u,y)=>[lerp(NOTCH,inner(y),u),y,top(y)])
 sheet(1,[21.2,END],[0,1,-.3],satin,(u,y)=>[lerp(NOTCH,across(y),u),y,under(y)])
 sheet(1,[FLOOR,19.6,21.2,END],[-1,0,0],satin,(u,y)=>[NOTCH,y,lerp(top(y),under(y),u)])
 sheet(1,[0,1],[0,1,0],satin,(u,_,v)=>[u*NOTCH,FLOOR,lerp(top(FLOOR),under(FLOOR),v)])
 sheet(1,flank.filter(y=>y<FLOOR).concat(FLOOR),[0,0,-1],satin,(u,y,_,crown)=>[u*across(y),y,lower(y,crown)])
 sheet(1,[FLOOR,19.6,21.2],[0,0,-1],satin,(u,y)=>[lerp(NOTCH,across(y),u),y,under(y)])

 // The lug of the bracelet closes the notch from behind.
 for(const sy of [-1,1])box(root,satin,0,sy*20,3.7,2*NOTCH,1.6,1.3)

 // A brushed barrel shows below the flanks, and as a neck under the overhanging bezel.
 put(root,polar([[17.9,2.2],[18.4,2.4],[18.4,8.6]]),satin)
 put(root,polar([[18.5,DECK-.1],[18.5,9.45]]),satin)
 const rim:Pair[]=[[18.5,9.45],[18.86,9.5],[18.95,9.62],[18.95,9.8],[18.86,9.95],[17.62,TOP-.08],[17.5,TOP],[17.2,TOP],[17.14,TOP-.06],[17.14,DIAL+1.5]]
 for(let i=1;i<rim.length;i++)open(put(root,polar([rim[i],rim[i-1]]),steel))

 buildCrown(root)
 buildBack(root)
}

function buildCrown(root:T.Object3D){
 const p=groupAt(root,0,0,CROWN.z);p.rotation.order='ZYX';p.rotation.set(0,pi/2,-CROWN.turn)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 put(p,polar([[1.6,17],[1.6,18.9],[2.4,18.95]]),MAT.steel)
 flutes(p,36,[rib(2.4,18.95,.02),rib(2.6,19.1,.24),rib(2.6,21.1,.24),rib(2.36,21.35,.02)],metal('steel','soft'))
 put(p,polar([[2.37,21.33],[2.3,21.36],[2.24,21.75],[2.05,21.86],[1.6,21.94],[.8,22.02],[0,22.05]]),MAT.steel)
}

/* ---------- Dial. Sizes in mm from the pinion. ---------- */

const RADIUS=16.3,AMBER=0xe9a41c
let face:T.Material|undefined,lens:T.Material|undefined
const paintFace=()=>face??=sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/RADIUS,1024/RADIUS)
 c.fillStyle=c.strokeStyle='#fff'
 for(let i=0;i<60;i++){if(i%5)c.fillRect(-.057,-15.64,.114,.82);c.rotate(tau/60)}
 serifs(c,[['C',-4.16,-2.87],['I',-2.74,-2.16],['T',-2.04,-.81],['I',-.68,-.12],['Z',.08,1.18],['E',1.32,2.46],['N',2.6,3.93]],-7.8,1.38,.07)
 spaced(c,[['A',-3.9,-2.99],['U',-2.9,-2.15],['T',-2.04,-1.24],['O',-1.16,-.21],['M',-.05,.9],['A',1.04,1.95],['T',1.9,2.71],['I',2.9,3.01],['C',3.24,4.15]],7.67,.82,.13)
}),{shade:new T.Color(0xe39a10),highlight:new T.Color(0xffc62a),lettering:new T.Color(0x0c0b0a)})
/** The 7th, as on Citizen's own pictures. */
const paintLens=()=>lens??=dateLens(0x9a5a08,calendarTex(768,666,{date:7},(c,roll)=>{
 c.fillStyle=c.strokeStyle='#000'
 roll('date',[0,0,768,666],(value,posed)=>posed?inscription(c,'7',340,500,520,14,384):figures(c,value,{x:384,y:340,height:590,pen:value>9?62:74,one:500,two:690}))
}),[2.25,1.95],[1.73,1.5])

/** An applied bar with lume along its flat top. */
function marker(at:T.Object3D,r0:number,r1:number,x=0){
 const p=groupAt(at,x),w=1.3,h=.42
 chamfered(p,MAT.steelHand,(r0+r1)/2,w,r1-r0,h,.2)
 box(p,MAT.lumeGreen,0,(r0+.22+r1-.1)/2,h-.03,.9,r1-r0-.32,.12,.02)
}

/** A hand with two slopes that meet on a ridge, a cut tip and a window of lume. */
function hand(p:T.Object3D,tip:number,[from,to]:Pair,lume:number){
 const w=.55,tail=2.55,edge=.07,rise=.27,z=(x:number)=>edge+rise*(1-abs(x)/w)
 const half:Pair[]=[[0,-tail],[w,-tail],[w,tip-.42],[.3,tip],[0,tip]]
 facets(p,[half.map(([x,y]):Point=>[x,y,z(x)]),[...half].reverse().map(([x,y]):Point=>[-x,y,z(x)]),
  ...[[-tail,-1],[tip,1]].map(([y,s])=>{const k=s<0?w:.3;return [[-k*s,y,z(k)],[0,y,z(0)],[k*s,y,z(k)]] as Point[]})],MAT.steelHand)
 slab(p,[...half.slice(1,-1),...half.slice(1,-1).reverse().map(([x,y]):Pair=>[-x,y])],MAT.steelHand,0,edge,0)
 box(p,MAT.lumeGreen,0,(from+to)/2,edge+rise/2+.02,lume,to-from,rise+.02,.02)
}

const amberRing=sharedStd({color:AMBER,roughness:.28,metalness:.45,envMapIntensity:.9})

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL)
 put(p,new T.CircleGeometry(RADIUS,192),paintFace()).receiveShadow=true
 // The polished ring mirrors the dial. A pale gasket shows above it.
 put(p,polar([[16.1,.01],[16.85,1.75]]),amberRing)
 put(p,polar([[16.85,1.75],[17.15,1.8]]),gasket)
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(i%6===0)for(const s of [-1,1])marker(at,10.5,14.67,s*.85)
  else marker(at,i===3?12.9:10.5,14.67)
  box(at,MAT.lumeGreen,0,15.37,.03,.72,.72,.08,.02)
 }
 // Hands as in Citizen's photo
 const hour=handAt(p,'hour',.5,53.9*pi/180),minute=handAt(p,'minute',.95,-57.8*pi/180),seconds=handAt(p,'seconds',1.4,151.8*pi/180)
 hand(hour,9.8,[5,9.1],.62);coin(hour,MAT.steelHand,1.2,0,.3)
 hand(minute,14.1,[6.1,13.3],.58);coin(minute,MAT.steelHand,1.12,0,.36)
 slab(seconds,[[-.05,14.15],[.05,14.15],[.075,0],[.15,-3.3],[0,-3.75],[-.15,-3.3],[-.075,0]],MAT.steelHand,.03,.06,.012)
 put(seconds,polar([[.72,0],[.72,.12],[.6,.2],[.36,.22],[.34,.3],[.14,.3]]),MAT.steelHand)
 coin(p,MAT.steelHand,.13,1.5,.24)
 put(p,new T.RingGeometry(.13,.2,32),MAT.darkVoid,0,0,1.66)

 put(p,polar([[17.13,TOP-DIAL-.5],[17.13,TOP-DIAL-.06],[17.07,TOP-DIAL],[0,TOP-DIAL]]),MAT.crystal).renderOrder=1
 cyclops(p,10.5,TOP-DIAL+.01,paintLens(),.83)
}

/* ---------- Back, with the gilt calibre 8210 behind glass ---------- */

const GLASS=12.4
let back:Record<'works'|'rotor'|'text',T.Material>|undefined
const paintBack=()=>{
 const disc=(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 const screw=(c:CanvasRenderingContext2D,x:number,y:number)=>{disc(c,x,y,.85,'#6d6a5e');disc(c,x,y,.72,'#c9cbcb');c.save();c.translate(x,y);c.rotate(x+y);c.fillStyle='#4a4b4c';c.fillRect(-.62,-.09,1.24,.18);c.restore()}
 const jewel=(c:CanvasRenderingContext2D,x:number,y:number)=>{disc(c,x,y,.62,'#e0c27e');disc(c,x,y,.42,'#8e2440');disc(c,x,y,.14,'#e8e0d8')}
 const gilt=(c:CanvasRenderingContext2D,path:string,color:string)=>{const shape=new Path2D(path);c.fillStyle=color;c.fill(shape);c.lineWidth=.16;c.strokeStyle='#8a682c';c.stroke(shape)}
 const surface={roughness:.42,metalness:.3,envMapIntensity:.9}
 return {
  works:sharedStd({...surface,map:canvasTex(1024,1024,c=>{
   c.translate(512,512);c.scale(512/GLASS,512/GLASS)
   disc(c,0,0,GLASS*1.02,'#5d6163')
   for(const [x,y,r] of [[-8.6,-4.4,2.6],[7.8,-7,3],[9.8,-3.4,2.2]])disc(c,x,y,r,'#3d4143')
   // Balance and its bridge, then the bridges of the train and the winding.
   gilt(c,'M-11.6 -3.6L-9 -7.6L-5.4 -9.6L-3 -8.4L-1.6 -5.6L-4.6 -4.8L-8.4 -3.2Z','#e3bd74')
   disc(c,-.2,-6.8,4.5,'#4b4f50');c.lineWidth=.55;c.strokeStyle='#d7b36b';c.beginPath();c.arc(-.2,-6.8,4,0,tau);c.stroke()
   c.lineWidth=.4;c.beginPath();for(let i=0;i<3;i++){c.moveTo(-.2,-6.8);c.lineTo(-.2+4*cos(i*tau/3+.4),-6.8+4*sin(i*tau/3+.4))}c.stroke()
   disc(c,-.2,-6.8,1.9,'#b9bcbc');disc(c,-.2,-6.8,1.1,'#7d8182');disc(c,-.2,-6.8,.5,'#8e2440')
   gilt(c,'M-12.4 -.2V-2.2L-7 -3.6L-2.6 -1.9L1 -2.2L3.6 -5.2L7 -6.4L10.4 -5.6L12.4 -1V2H-12.4Z','#e3bd74')
   for(const [x,y] of [[-7.4,-7.6],[-6.3,-5.6],[5.6,-9.4],[9.4,-7],[10.6,-2.5],[-10.6,-1.4]])screw(c,x,y)
   for(const [x,y] of [[-3.4,-1.8],[5.8,-5],[5.9,-2.6],[3.5,-.9]])jewel(c,x,y)
   disc(c,-6.2,-2.2,1,'#2f3030');disc(c,9.2,-.9,1.1,'#2f3030')
  })}),
  rotor:sharedStd({...surface,map:canvasTex(1024,1024,c=>{
   c.translate(512,512);c.scale(512/GLASS,512/GLASS)
   c.fillStyle='#ecc987';c.fillRect(-GLASS,-GLASS,2*GLASS,2*GLASS)
   c.lineWidth=.12;c.strokeStyle='#a98140';c.beginPath();c.arc(0,0,10.6,.1,pi-.1);c.stroke()
   c.fillStyle='#8a6529'
   c.font='600 1.05px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('JAPAN',.4,6.5)
   signature(c,'CITIZEN',.4,8.05,8.4,1.4,8);c.fillText('WATCH CO.',.4,9.7)
   along(c,'TWENTY-ONE JEWELS',100,152,11.4,'600 .8px Arial, Helvetica, sans-serif')
  })}),
  text:sharedStd({color:0x8a8c8f,roughness:.6,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,alphaMap:mask(2048,34,c=>{
   const font='500 1.05px Arial, Helvetica, sans-serif',r=14.6
   signature(c,'CITIZEN',0,-r,6.6,1.3,6)
   along(c,'W.R.5BAR',42,66,r,font);along(c,"JAPAN MOV'T",84,114,r,font);along(c,'8210-S126967',134,172,r,font)
   along(c,'123456789',194,220,r,font);along(c,'SAPPHIRE',256,280,r,font);along(c,'ST.STEEL',298,322,r,font)
  })})
 }
}
function buildBack(root:T.Object3D){
 back??=paintBack()
 put(root,polar(([[17.9,2.2],[17.75,2.1],[17.75,1.45],[17.3,1.1],[16.4,.5],[16.1,.38],[GLASS+.6,.06],[GLASS+.2,.02],[GLASS,.12],[GLASS,1.6]] as Pair[]).reverse()),MAT.steel)
 const g=groupAt(root);g.rotation.y=pi
 // Six slots for the tool that turns the back.
 for(let i=0;i<6;i++)put(groupAt(g,0,0,0,(i+.5)*pi/3),new T.PlaneGeometry(1.9,.75).rotateX(-.6),MAT.darkVoid,0,16.98,-.86)
 // The print follows the shallow cone of the ring.
 const ring=polar([[GLASS+.7,-.04],[16,-.33]],0,0,128),{position:q,uv}=ring.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/34,.5+q.getY(i)/34)
 put(g,ring,back.text).castShadow=false
 put(g,new T.CircleGeometry(GLASS+.05,96),back.works,0,0,-1.55)
 // Half a disc with two lobes cut out beside the hub.
 const s=new T.Shape()
 s.moveTo(11.9,.6);s.lineTo(8.6,.6);s.bezierCurveTo(8.4,3.4,4.4,3.6,3.5,1.2);s.bezierCurveTo(3.1,-1.8,1.9,-2.6,0,-2.6)
 s.bezierCurveTo(-1.9,-2.6,-3.1,-1.8,-3.5,1.2);s.bezierCurveTo(-4.4,3.6,-8.4,3.4,-8.6,.6);s.lineTo(-11.9,.6);s.absarc(0,0,11.92,pi-.05,.05,true);s.closePath()
 const plate=new T.ExtrudeGeometry(s,{depth:.3,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:48}).rotateX(pi),{position:v,uv:w}=plate.attributes
 for(let i=0;i<v.count;i++)w.setXY(i,.5+v.getX(i)/(2*GLASS),.5+v.getY(i)/(2*GLASS))
 put(g,plate,back.rotor,0,0,-.75)
 coin(g,metal('gilt','polish'),1.8,-.75,.12);coin(g,MAT.darkVoid,1.05,-.63,.01);coin(g,metal('gilt','polish'),.95,-.63,.03)
 put(g,new T.CircleGeometry(GLASS,96),MAT.crystal,0,0,-.13).renderOrder=1
}

/* ---------- Watch ---------- */

function tsuyosa(a:number,b:number){
 const watch=new T.Group()
 buildCase(watch);buildDial(watch)
 fitBand(watch,a,b,(band,a,b)=>halfRound(band,a,b,{y:END,z:TIP,slope:FALL,width:22.2,claspWidth:18,pitch:6.35},2*NOTCH-.14,FLOOR+.02))
 return watch
}

export const models:Models={
 'citizen-tsuyosa':tsuyosa
}
