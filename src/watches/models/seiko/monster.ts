import * as T from 'three'
import {automatic,caseBack,dialCode,divers200,seikoMark} from '../../brands/seiko-diver.ts'
import {buildBracelet} from '../../bracelet.ts'
import {WEEKDAYS,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME} from '../../print/monster-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos,abs,sqrt,max}=Math
const steel=MAT.steel,satin=MAT.steelSatin,lume=MAT.creamLume
const hand=sharedStd({color:0xfff6d1,roughness:.42,envMapIntensity:.48})
let plate:T.Material,wheel:T.Material

function dial(root:T.Group){
 const p=groupAt(root,0,0,10.4)
 plate??=sharedStd({roughness:.73,envMapIntensity:.18,map:dialCanvas(2048,14.2,c=>{
  c.fillStyle='#0c0d10';c.fillRect(-15,-15,30,30)
  c.fillStyle=c.strokeStyle='#f7f7f6'
  c.fill(new Path2D(NAME),'evenodd')
  c.save();automatic(c,5.07);divers200(c,6.4);c.restore()
  c.textAlign='center';c.textBaseline='middle';c.font='bold 1.76px Arial'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*pi/30)
   if(i%5)c.fillRect(-.075,-14,.15,2.4)
   else{
    c.fillRect(-.29,-14,.58,.56)
    if(i%15){
     c.translate(0,-9.23)
     if(i>15&&i<45)c.rotate(pi)
     c.fillText(String(i).padStart(2,'0'),0,0,2.16)
    }
   }
   c.restore()
  }
  // Each group of the code stands between two markers.
  for(const [word,x] of [['MOV’T',-8.6],['MALAYSIA',-4.45],['7S26-0357',1.7],['R 2',7.5]] as const)
   dialCode(c,[...word].map((ch,i)=>[ch,x+i*.34]),11.58)
  c.beginPath();c.roundRect(4.34,-1.67,8.46,3.44,1);c.fill()
  c.fillStyle='#090a0c';c.beginPath();c.roundRect(4.64,-1.37,7.86,2.84,.7);c.fill()
 })})
 put(p,new T.CircleGeometry(14.2,160),plate)
 wheel??=sharedStd({roughness:.7,envMapIntensity:.18,map:windowTex(7.48,2.22,{weekday:3,date:8},(c,roll)=>{
  c.fillStyle='#090a0c';c.fillRect(-4,-2,8,4)
  c.font='1.9px Arial';c.textAlign='center';c.textBaseline='middle'
  roll('weekday',[-3.74,-1.11,4.1,2.22],v=>{
   c.fillStyle=v===0?'#ec4340':v===6?'#699bea':'white';c.fillText(WEEKDAYS[v],-1.62,.1,3.24)
  })
  c.fillStyle='white'
  roll('date',[.4,-1.11,3.34,2.22],v=>{c.scale(1.55,1);c.fillText(String(v),1.36,.1,1.66)})
 })})
 put(p,new T.PlaneGeometry(7.48,2.22),wheel,8.57,-.05,.006)
 for(let i=1;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,0,-i*pi/6),h=i%3?3.5:5.11
  const w=i%3?1.95:2.45,y=13.34-h/2,rect=(x:number,l:number):Pair[]=>[[-x,y-l],[x,y-l],[x,y+l],[-x,y+l]]
  box(at,lume,0,y,.19,w,h,.37,.1)
  // The raised lip round the paint.
  put(at,shapeWithHoles(rect(w/2-.08,h/2-.08),[rect(w/2-.32,h/2-.32)],.08,.03),lume,0,0,.36)
 }
 slab(p,mirror([[0,8.54],[1.11,9.66],[2.02,11.06],[2.42,12.24],[2.42,13.32]]),lume,.02,.31,.07)
 box(p,hand,0,11.18,.35,.46,4.25,.14,.055)
 put(p,polar([[14,0],[14.32,1.93],[14.6,2.18]]),metal('steel','turned'))
 put(p,polar([[0,3.38],[6,3.32],[11,3.2],[14.33,2.97],[14.55,2.76],[14.55,2.15]]),MAT.crystal).renderOrder=1
 const hour=handAt(p,'hour',.58,56*pi/180)
 const cell:Pair[]=[[.065,2.76],[1.02,2.62],[1.84,2.27],[.065,6.61]]
 put(hour,shapeWithHoles(mirror([[.62,-.56],[.62,2.49],[1.38,2.24],[2.29,1.68],[0,7.31]]),[cell,cell.map(([x,y])=>[-x,y])],.14),hand)
 for(const s of [-1,1])slab(hour,cell.map(([x,y])=>[x*s,y]),lume,.02,.09)
 const minute=handAt(p,'minute',1,-51*pi/180)
 const fill=mirror([[.65,2.59],[.61,10.43],[.43,11.38],[0,12.07]])
 put(minute,shapeWithHoles(mirror([[.45,-.4],[.45,2.35],[.89,2.35],[.83,10.54],[.6,11.53],[0,12.65]]),[fill],.14),hand)
 slab(minute,fill,lume,.02,.09)
 const sec=handAt(p,'seconds',1.43,109*pi/180)
 slab(sec,mirror([[0,-3.83],[.94,-3.69],[.32,-.71],[.095,.4],[.073,13.5]]),hand,0,.08)
 slab(sec,mirror([[.66,6.11],[0,9.22]]),hand,.08,.07)
 slab(sec,mirror([[.47,6.32],[0,8.72]]),lume,.15,.04)
 coin(p,hand,1.14,.46,.38);coin(p,hand,.58,.84,.92);coin(p,MAT.darkVoid,.18,1.76,.01)
}

// Each grip has a deep thumb scallop and two smaller cuts on either side.
function bezel(root:T.Group){
 const turned=metal('steel','turned')
 const edge=(a:number)=>{
  const d=abs((a+pi/12)%(pi/6)-pi/12)*21
  return 21-max(0,sqrt(max(0,3.81**2-d*d))-1.83,sqrt(max(0,.54**2-(d-4.41)**2))-.04)
 }
 const height=(r:number)=>13.42+(r-15)*.096
 put(root,polar([[14.46,12.3],[14.46,13.29],[14.8,13.4],[15,13.42]]),steel)
 put(root,grid(960,1,(u,v)=>{
  const a=u*2*pi,r=15+v*(edge(a)-15)
  return [sin(a)*r,cos(a)*r,height(r)]
 }),turned)
 put(root,grid(960,3,(u,v)=>{
  const a=u*2*pi,r=edge(a),j=Math.round(v*3)
  const radius=[r,r+.09,r+.09,18.5][j]
  return [sin(a)*radius,cos(a)*radius,[height(r),height(r)-.13,8.02,7.6][j]]
 }),steel)
 const ink=MAT.darkVoid
 for(let i=0;i<60;i++){
  const at=groupAt(root,0,0,height(0)+.016,-i*pi/30)
  at.rotation.order='ZXY';at.rotation.x=.096
  if(i===14)continue // The 1 of 15 stands here.
  if(i%5){
   if(i===1)box(at,ink,0,16.1,0,.42,.8,.05,.02)
   else if(i<15)box(at,ink,0,16.61,0,.42,1.8,.05,.02)
   else{
    // The four dots bunch up beside the double-width numerals.
    if(i%15<5)at.rotation.z-=(5-i%15)*.038
    if(i%15>10&&i<55)at.rotation.z+=(i%15-10)*.038
    coin(at,ink,.2,0,.04,0,16.01)
   }
  }else if(!i){
   slab(at,[[-2.99,19.2],[-2.7,19.55],[2.7,19.55],[2.99,19.2],[.35,15.66],[0,15.53],[-.35,15.66]],ink,0,.06,.04)
   coin(at,steel,.99,.06,.1,0,17.85);coin(at,lume,.8,.16,.16,0,17.85)
  }else if(i%15)box(at,ink,0,17.07,0,1,3.04,.065,.03)
  else{
   // Flat-ended strokes keep the squared counters of the engraved scale.
   const digits=['','15','30','45'][i/15]
   for(const [n,d] of [...digits].entries()){
    const x=(n-.5)*3.44
    const bar=(dx:number,dy:number,w:number,h:number)=>box(at,ink,x+dx*.97,17.04+dy,-.045,w*.97,h,.16,.07)
    if(d==='1'){bar(-.08,0,.94,2.95);continue}
    if(d==='4'){
     // Closed, with a slanted stroke.
     put(at,shapeWithHoles([[.3,1.48],[1.45,1.48],[1.45,-1.48],[.4,-1.48],[.4,-.85],[-1.45,-.85],[-1.45,-.15]],
      [[[.4,.55],[.4,-.2],[-.45,-.2]]],.1,.02),ink,x,17.04,-.04)
     continue
    }
    for(const y of [-1.15,1.15])bar(0,y,2.89,.65)
    if(d!=='0')bar(0,0,2.89,.6)
    if(d!=='3')bar(-1.09,.62,.73,1.69)
    if(d!=='5')bar(1.09,.62,.73,1.69)
    bar(1.09,-.62,.73,1.69)
    if(d==='0')bar(-1.09,-.62,.73,1.69)
   }
  }
 }
}

// The name is engraved as an outline.
const stamp=engraving(14,3.5,c=>{
 const mark=(x:number,y:number,color:string)=>{c.fillStyle=c.strokeStyle=color;seikoMark(c,x,y,11.6)}
 for(let i=0;i<8;i++)mark(.13*cos(i*pi/4),.13*sin(i*pi/4),'#55565a')
 c.globalCompositeOperation='destination-out';mark(0,0,'#000')
})
const clasp:ClaspStyle={half:17,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,lip=1.4
 const cover=space.piece('clasp-cover',12,-18,top,-1.5)
 // A U-shaped recess below the safety flap takes a fingernail.
 const u=(x:number)=>-3.8+3.4*(x/3.6)**4
 cover.tile({x:[-3.6,3.6],s:[-18,u],top:top+.55,low,face:satin,edge:steel,bevel:.2})
 cover.tile({x:[-3.6,3.6],s:[-4,lip+.2],top:top+.08,low,face:satin,edge:steel,bevel:.04})
 for(const x of [[-w,-3.58],[3.58,w]] as Pair[])cover.tile({x,s:[-18,lip+.2],top:top+.55,low,face:satin,edge:steel,bevel:.2})
 cover.tile({x:[-w,w],s:[lip+.1,13.5],top:top+.55,low,face:satin,edge:steel,bevel:.2})
 cover.pushers(8.4,(top+low)/2+.05,w+.1,[.8,4.6,1.5],steel)
 cover.done()
 // The flap is a little wider than the cover and ends in a raised, rounded bar.
 const lock=space.piece('clasp-lock',6,13.4,top+.6,-1.9)
 lock.tile({x:[-w-.4,w+.4],s:[lip,8.5],top:top+1.35,low:top+.6,face:satin,edge:steel,bevel:.26})
 lock.tile({x:[-w-.1,w+.1],s:[8.6,13.4],top:top+2,low:top+.6,face:satin,edge:steel,bevel:.65})
 lock.decal(stamp,14,3.5,5,top+1.35)
 lock.done()
 // The solid piece where the bracelet joins the clasp.
 const end=space.piece('clasp-end',6,18,top,0)
 end.tile({x:[-w,w],s:[13.55,21],top:top+.75,low,face:satin,edge:steel,bevel:.35})
 end.done()
 fold(space,[7.2,1.3],[-15.84,.9],[15.84,.5])
}}

function back(root:T.Group){
 // The serial is made up.
 caseBack(root,"STAINLESS STEEL    SEIKO    7S26-0350  A4    SCUBA DIVER'S    4D0815    ",MAT.steel)
 const boss=groupAt(root);boss.rotation.y=pi;boss.rotation.z=pi
 coin(boss,steel,9.1,0,.16)
 for(let i=0;i<4;i++){
  const k=1-i*.14
  const crest=new T.CatmullRomCurve3([[-7,4],[-5,1],[-3,-3],[0,-5.5],[4,-5.1],[5.8,-2],[4.5,.2],[2.6,-.2],[2.1,-1.5]].map(([x,y])=>new T.Vector3(x*k,y*k,.04)))
  put(boss,new T.TubeGeometry(crest,54,.32-i*.03,8,false),steel)
  const swell=new T.CatmullRomCurve3([[-6.8+i*.65,5.2],[-2,2.3],[3,3.65],[7,2.2]].map(([x,y])=>new T.Vector3(x,y+i*.79,.07)))
  put(boss,new T.TubeGeometry(swell,36,.27,8,false),steel)
 }
}

function monster(a:number,b:number){
 const root=new T.Group()
 back(groupAt(root,0,0,.33))
 put(root,polar([[14,9.69],[14,7.91],[20.51,7.91],[20.93,7.46],[20.86,4.26],[19.66,2.44],[17.43,1.98]]),steel)
 const top=traced([[-4,7.6],[14,7.6],[18,7.18],[22,5.68],[24,4.54]])
 buildLugs(root,{inner:10.04,length:24,clip:18.3,edge:traced([[-4,21],[5,20.4],[10,18.7],[15,15.8],[19,14.6],[24,12.8]]),
  top,bottom:y=>2.24-1.41*(y/24)**2,face:satin,flank:steel,edgeFinish:steel,tip:.48,bevel:.26})
 for(const side of [0,pi]){
  const at=groupAt(root,0,0,0,side)
  put(at,grid(96,7,(u,v)=>{
   const start=side===pi?1.04:.73, a=u*(start+.73)-start,j=Math.round(v*7)
   const taper=T.MathUtils.smoothstep(abs(a),a<0?start-.42:.36,a<0?start:.73)
   const r=[20.2,21.1,21.1,21.45,22.2,23,24,20.2][j]
   const radius=r-(r-20.2)*taper
   const z=[7,7.6,12.75,13,12.85,11.4,5.6,5][j]
   return [radius*sin(a),radius*cos(a),z-(z-7)*taper]
  }),metal('steel','satinAcross'))
 }
 const stem=groupAt(root,0,0,0,-23*pi/180)
 for(const side of [-1,1]){
  const outline:Pair[]=[[17,3.4],[23.41,3.4],[23.28,4.91],[22.92,5.47],[20.26,6.02],[17,8.2]]
  // The shoulder on the 3 o'clock side is a polished, rounded swelling.
  const round:Pair[]=[[17,3.4],[21.6,3.4],[22.7,3.75],[23.25,4.5],[23.15,5.4],[22.4,6.3],[20.8,7.3],[17,9]]
  slab(stem,(side>0?round:outline).map(([x,y])=>[x,y*side]),steel,3.43,4.17,side>0?.9:.26)
 }
 flutedCrown(stem,{x:19.6,z:5.81,radius:3.32,length:6.45,neckLen:1.9,flutes:16,cut:.47,dome:.55,body:steel})
 bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>buildBracelet(band,{
  path:new BandPath(wristCurve(a,b,24.25,3.04,1.86)),pitch:7.65,thick:3.64,roll:.89,arch:.31,taper:.9,
  // Each link is one piece with a notch in its clasp edge. A polished bar fills the notch, a step below the face.
  columns:[{x:0,width:20,face:satin,edge:steel,span:[0,.68]},
   ...[-8,8].map(x=>({x,width:4,face:satin,edge:steel,span:[.42,1] as [number,number],loose:true})),
   {x:0,width:12,face:steel,edge:steel,span:[.62,1],lift:-.35,shape:{thick:2.6,roll:.35},loose:true}],
  endLink:{from:17.6,top,bend:22.6},clasp
 }))
 return root
}

export const models:Models={
 'seiko-skx779':monster
}
