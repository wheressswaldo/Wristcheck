import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {coin,crownRib,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {polishedCeramic,metal} from '../../metal.ts'
import {ANCHOR,COOK,FIFTEEN,FORTYFIVE,RADO,SWISS,THIRTY} from '../../print/captain-cook-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos}=Math
const {steel,steelSatin:satin,steelHand:hand,whiteLume:lume}=MAT
const turned=metal('steel','turned')
const deck=traced([[0,7.65],[12,7.6],[16,7.2],[19,6.1],[22,4.58],[24.15,3.14]])
const dialZ=7.8
const anchor=once(()=>engraving(3.4,3.4,c=>{
 c.translate(0,7.04)
 c.fill(new Path2D(ANCHOR),'evenodd')
}))

function housing(root:T.Group){
 put(root,polar([[15,7.7],[19.75,7.7],[20.3,7.5],[20.42,7.26],[20.42,3.55],[20.26,3.22],[18,2.6],[15,2.6]]),steel)
 buildLugs(root,{
  inner:10.54,length:24.15,clip:19.8,top:deck,
  edge:traced([[0,20.42],[6,19.52],[10,17.82],[12,16.89],[14,16.14],[18,14.87],[22,13.54],[23.5,13.02],[24.15,10.68]]),
  bottom:traced([[0,3.4],[14,3.32],[18,2.81],[22,1.49],[24.15,1.32]]),
  tip:.44,rake:.32,bevel:.16,fall:.15,belly:.05,face:steel,flank:steel,edgeFinish:steel
 })
 const crown=groupAt(root,20.24,0,5.46)
 crown.rotation.y=pi/2
 flutes(crown,14,[crownRib(2.32,0,.04),crownRib(2.73,.34,.32),crownRib(2.73,2.9,.32),crownRib(2.45,3.12,.04)],steel)
 put(crown,polar([[0,3.44],[1.85,3.44],[2.36,3.29],[2.5,3.1]]),steel)
 put(crown,new T.PlaneGeometry(3.4,3.4),anchor(),0,0,3.46)
}

const insert=polishedCeramic(0x123453)
const silver=sharedStd({color:0xbcc0c3,roughness:.36,metalness:.54})
function bezel(root:T.Group){
 put(root,polar([[18,8.25],[20.28,8.32],[20.28,7.67],[19,7.61]]),steel)
 put(root,polar([[20.31,10.37],[20.51,10.52],[20.72,10.46]]),steel)
 flutes(root,120,[crownRib(20.72,10.46,0),crownRib(21,10.24,.24),crownRib(21,8.68,.24),crownRib(20.72,8.41,0)],steel)
 put(root,polar([[20.72,8.41],[20.24,8.3],[17,8.3]]),steel)
 const marks=[FIFTEEN,THIRTY,FORTYFIVE].flatMap(path=>pathRecess(path,1))
 for(let i=1;i<12;i++)if(i%3)marks.push(around(plainRecess([[-.28,-1.25],[.28,-1.25],[.28,1.25],[-.28,1.25]]),18.72,i*tau/12))
 marks.push(plainRecess([[0,17.52],[1.37,20.03],[-1.37,20.03]]))
 // The ceramic slopes down towards the foot of the box sapphire.
 engravedInsert(root,[[17.08,9.44],[18.4,9.78],[20.35,10.4]],marks,insert,silver,{depth:.045,draft:.009})
 put(root,polar([[15.6,8.45],[16.12,9.24],[16.77,9.47],[17.12,9.44]]),turned)
 put(root,polar([[14.8,11.68],[15.56,11.57],[16.05,11.21],[16.32,10.64],[16.45,9.37]]),MAT.crystal).renderOrder=1
 put(root,grid(256,16,(u,v)=>[14.81*v*sin(u*tau),14.81*v*cos(u*tau),12.1-.42*v*v]),MAT.crystal).renderOrder=1
}

const face=once(()=>sharedStd({roughness:.46,metalness:.24,envMapIntensity:.48,map:dialCanvas(2048,15.7,c=>{
 const g=c.createRadialGradient(0,0,0,0,0,14.1)
 g.addColorStop(0,'#305574');g.addColorStop(.68,'#234866');g.addColorStop(1,'#001932')
 c.fillStyle=g;c.fillRect(-16,-16,32,32)
 const random=seeded(32505)
 c.save()
 c.fillStyle='rgba(145,193,232,.028)'
 for(let i=0;i<3600;i++){
  c.rotate(tau/3600);c.fillRect(-.009,random()*10,.018,14)
 }
 c.restore()
 c.strokeStyle='#d0d1d3';c.lineWidth=1.65
 c.beginPath();c.arc(0,0,14.93,0,tau);c.stroke()
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  const w=i%5?.085:.145
  c.fillStyle='#101219';c.fillRect(-w/2,-15.55,w,1.43);c.restore()
 }
 c.fillStyle='#ffffff'
 for(const path of [RADO,COOK,SWISS])c.fill(new Path2D(path),'evenodd')
})}))
const date=once(()=>sharedStd({map:windowTex(2.7,2,{date:8},(c,roll)=>{
 c.fillStyle='#edeae6';c.fillRect(-2,-2,4,4)
 c.strokeStyle=c.fillStyle='#8c1621'
 roll('date',[-1.35,-1,2.7,2],v=>figures(c,v,{x:0,y:0,height:1.53,pen:.18,one:1.06,two:2.21}))
}),roughness:.64}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,dialZ)
 const plate=new T.Shape()
 plate.absarc(0,0,15.7,0,tau,false)
 const opening=mirror([[1.23,-1],[1.35,-.88],[1.35,.88],[1.23,1]])
 plate.holes.push(new T.Path(opening.map(([x,y])=>new T.Vector2(x+10.27,y))))
 const geometry=new T.ShapeGeometry(plate,128),{uv,position}=geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/31.4,.5+position.getY(i)/31.4)
 put(p,geometry,face()).receiveShadow=true
 coin(p,sharedStd({color:0x642449,metalness:.43,roughness:.34}),1.64,.01,.045,0,7.04)
 for(const {outline} of pathRecess(ANCHOR,1))slab(p,outline,hand,.06,.06,.012)
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,.015,-i*tau/12)
  const base=i===3?12.29:10.31
  slab(at,mirror([[i%3?.71:i===3?.95:.44,base],[i%3?.71:1.35,13.66]]),lume,0,.28,.04)
 }
 const border=mirror([[1.38,-1.19],[1.51,-1.06],[1.51,1.06],[1.38,1.19]])
 put(p,shapeWithHoles(border,[opening],.22,.025),MAT.darkVoid,10.27,0,-.19)
 put(p,new T.PlaneGeometry(2.85,2.14),date(),10.27,0,-.2)
 const blade=(group:T.Group,out:Pair[],inside:Pair[],depth:number)=>{
  const hole=mirror(inside)
  put(group,shapeWithHoles(mirror(out),[hole],depth,.023),hand)
  slab(group,hole,lume,.016,depth-.012,.007)
 }
 const hour=handAt(p,'hour',.61,54*pi/180)
 blade(hour,[[0,-2.28],[.93,-.46],[.42,5.24],[2.31,5.24],[0,9.53]],[[1.66,5.7],[0,8.68]],.18)
 coin(hour,hand,1.02,0,.21)
 const minute=handAt(p,'minute',1.06,-70*pi/180)
 blade(minute,[[.28,0],[.28,1.24],[.54,2.45],[.54,11.26],[0,13.15]],[[0,1.41],[.29,2.42],[.29,11.24],[0,12.29]],.16)
 coin(minute,hand,.96,0,.21)
 const seconds=handAt(p,'seconds',1.48,-221.2*pi/180)
 blade(seconds,[[0,-4.11],[.36,-3.6],[.13,-1.26],[.11,8.84],[.8,9.63],[.15,11.59],[.09,13.61]],[[0,9.12],[.49,9.69],[0,11.09]],.09)
 coin(seconds,hand,.34,0,.19)
 wire(seconds,steel,.22,.043,.2)
 coin(seconds,MAT.darkVoid,.17,.15,.09)
 coin(seconds,steel,.085,.18,.12)
}

const lettering=once(()=>engraving(34,34,c=>{
 const font='600 1.04px Arial'
 along(c,'SWISS MADE',-37,-6,12.9,font)
 along(c,'763.0505.3',3,32,12.9,font)
 along(c,'STAINLESS STEEL & HIGH-TECH CERAMIC',51,129,12.9,font)
 along(c,'RADO',191,218,12.9,'900 2.1px Georgia')
 along(c,'®',217,221,13.7,font)
 along(c,'WATER-RESISTANT 20bar (200m)',237,309,12.9,font)
}))
// One curled tail, head and serrated crest, repeated around the frosted medallion.
function seahorse(p:T.Group){
 const shape=new T.Shape()
 shape.moveTo(-2.5,8.78)
 shape.lineTo(.58,8.52)
 for(let j=0;j<7;j++){
  shape.lineTo(1.35-j*.18,8.55-j*.52)
  shape.lineTo(.94-j*.18,8.25-j*.52)
 }
 shape.bezierCurveTo(-.38,4.16,.48,3.87,.12,2.66)
 shape.bezierCurveTo(-.49,.81,-3.3,1.31,-2.5,2.98)
 shape.bezierCurveTo(-2.12,3.86,-.62,3.34,-1.14,2.58)
 shape.bezierCurveTo(-1.29,2.32,-1.73,2.41,-1.73,2.67)
 shape.bezierCurveTo(-2.22,2.97,-2.08,1.85,-1.3,2.04)
 shape.bezierCurveTo(-.45,2.26,-.5,3.2,-1.17,3.94)
 shape.bezierCurveTo(-3.49,6.09,-.78,6.35,-.94,7.09)
 shape.lineTo(-2.21,6.72)
 shape.lineTo(-2.76,5.92)
 shape.lineTo(-3.41,6.26)
 shape.lineTo(-2.48,7.95)
 shape.closePath()
 slab(p,shape.getPoints(10).map(v=>[v.x,v.y]),turned,0,.135,.026)
 coin(p,MAT.darkVoid,.14,.136,.012,-1.94,7.58)
}
function back(root:T.Group){
 const p=groupAt(root)
 p.rotation.y=pi
 put(p,polar([[0,-.32],[10.78,-.32],[11,0],[15.88,0],[16.39,-.22],[18.34,-1.15],[18.65,-2.85]]),steel)
 coin(p,metal('steel','frosted'),10.86,-.37,.14)
 put(p,new T.PlaneGeometry(34,34),lettering(),0,0,.012)
 for(let i=0;i<3;i++){
  seahorse(groupAt(p,0,0,-.22,i*tau/3-.15))
  const star=groupAt(p,0,0,-.22,(i+.5)*tau/3)
  slab(star,Array.from({length:10},(_,j):Pair=>{
   const r=j%2?.81:2.06
   return [sin(j*tau/10)*r,7.05+cos(j*tau/10)*r]
  }),turned,0,.135,.035)
 }
 for(let i=0;i<4;i++){
  const slot=groupAt(p,0,0,0,i*pi/2+.78)
  slab(slot,mirror([[.82,11.52],[.82,15.34]]),satin,.005,.018,.012)
 }
}

const logo=once(()=>engraving(17.9,30.8,c=>{
 c.fillStyle='rgba(70,73,78,.25)'
 for(let x=-8.85;x<9;x+=.3)c.fillRect(x,-15.4,.075,30.8)
 c.fillStyle='#babdc1'
 c.rotate(pi/2);c.scale(2.38,2.38);c.translate(1.15,4.29)
 c.fill(new Path2D(RADO),'evenodd')
 c.translate(-4.7,-4.29);c.rotate(1.05);c.translate(0,7.04)
 c.fill(new Path2D(ANCHOR),'evenodd')
}))
const clasp:ClaspStyle={half:15.5,build(space){
 const {top,low}=space,w=space.width/2+.24
 const cover=space.piece('clasp-cover',12,-15.5,top,-1.5)
 cover.tile({x:[-w,w],s:[-15.6,15.6],top:top+.38,low:low+.42,face:satin,edge:steel,bevel:.23})
 cover.decal(logo(),17.9,30.8,0,top+.38)
 cover.pushers(8.4,(top+low)/2+.34,w+.06,[.88,5.94,1.28],steel)
 cover.done()
 foldOver(space,15.5)
}}

function captainCook(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 dial(root)
 back(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outer={width:4.76,face:satin,edge:steel,bevel:.19}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24.15,3.04,1.78)),
   pitch:6.58,thick:2.93,arch:.48,roll:.88,taper:18/21,core:5.72,
   columns:[
    {...outer,x:-8.12},
    ...[-2,-1,0,1,2].map(i=>({x:i*2.28,width:2.24,face:steel,edge:steel,phase:i%2?.46:0,crown:.53,bevel:.21})),
    {...outer,x:8.12}
   ],
   endLink:{from:16.6,bend:20.63,top:y=>deck(y)-.16,joint:22.73},
   clasp
  })
 })
 return root
}

export const models:Models={
 'rado-captain-cook-42':captainCook
}
