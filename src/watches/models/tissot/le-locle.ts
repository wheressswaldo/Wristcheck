import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {powermatic80,buildDate} from '../../brands/tissot.ts'
import {buildLugs,traced} from '../../case.ts'
import {base,engraving,foldTwice} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {BRAND,YEAR,SIGN,POWER,CROSS,STEM,FIVE} from '../../print/le-locle-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {steel,steelSatin:satin,darkVoid:black}=MAT
const radius=16.85
const dial=once(()=>sharedStd({roughness:.52,metalness:.16,envMapIntensity:.38,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#e6e5e5'
 c.fillRect(-17,-17,34,34)
 // Square pyramids turned 45 degrees, interrupted by the smooth chapter ring.
 c.save()
 c.beginPath()
 for(const r of [17,15.47,11.5]){c.moveTo(r,0);c.arc(0,0,r,0,tau)}
 c.clip('evenodd')
 const pitch=.557
 c.fillStyle='#ffffff'
 c.fillRect(-17,-17,34,34)
 c.fillStyle='#b4b3b6'
 for(let row=-31;row<=31;row++)for(let col=-16;col<=16;col++){
  const x=(2*col+(row+1)%2)*pitch,y=row*pitch-.05
  c.beginPath();c.moveTo(x,y);c.lineTo(x+pitch,y+pitch);c.lineTo(x-pitch,y+pitch);c.fill()
 }
 c.restore()
 c.fillStyle='#e6e5e5';c.strokeStyle='#fafafa';c.lineWidth=.09
 const panels=[[10.8,-9.55,2.8],[4.92,-7,2.12],[8.6,4.94,2.5],[11,7.27,1.5]]
 for(const [w,y,h] of panels){
  c.strokeRect(-w/2,y,w,h)
 }
 for(const [w,y,h] of panels)c.fillRect(-w/2,y,w,h)
 c.fillStyle=c.strokeStyle='#141417'
 for(const path of [BRAND,YEAR,SIGN,POWER])c.fill(new Path2D(path),'evenodd')
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60);c.fillRect(-.057,-16.7,.114,1.18);c.restore()
 }
 for(const s of [-1,1]){
  c.save();c.rotate(-s*.215)
  inscription(c,s<0?'SWISS':'MADE',14.53,2.18,.42,13)
  c.restore()
 }
})}))

function numerals(p:T.Group){
 const glyphs={
  I:{path:STEM,x:.47,width:.78},
  X:{path:CROSS,x:-.81,width:1.68},
  V:{path:FIVE,x:-.25,width:1.85}
 }
 const hours=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
 for(const [i,text] of hours.entries()){
  const g=groupAt(p,0,0,.015,-i*tau/12)
  const letters=[...text].map(k=>glyphs[k as keyof typeof glyphs])
  let x=-letters.reduce((n,l)=>n+l.width,0)/2
  for(const {path,x:origin,width} of letters){
   const sign=path===FIVE?-1:1
   for(const {outer,holes} of path){
    const points=outer.map(([u,v]):Pair=>[sign*u-origin+x+width/2,sign*v])
    put(g,shapeWithHoles(points,holes,.17,.012),black)
   }
   x+=width
  }
 }
}

const graphite=once(()=>sharedStd({color:0x58575b,roughness:.27,metalness:.58}))
function hands(p:T.Group){
 for(const name of ['hour','minute'] as const){
  const h=name==='hour',g=handAt(p,name,h ? .48:.78,(h?56.29:-49.28)*tau/360)
  const l=h?10.4:16.45,w=h ? .63:.48
  slab(g,mirror([[.19,0],[.23,1.3],[w*.87,l*.36],[w,l*.51],[w*.8,l*.67],[.012,l]]),graphite(),0,.085,.035)
  coin(g,graphite(),.98,-.02,.16)
 }
 const s=handAt(p,'seconds',1.1,-215.4*tau/360)
 slab(s,mirror([[.01,-5.53],[.25,-5.05],[.3,-4.65],[.1,-4.15],[.1,0],[.048,15.65]]),graphite(),0,.05,.012)
 coin(s,graphite(),.68,-.05,.19)
 coin(s,steel,.24,.14,.05)
 coin(s,black,.11,.19,.01)
}

const mark=once(()=>engraving(12,2.5,c=>inscription(c,'TISSOT',0,11,1.85,13)))
const year=once(()=>engraving(6,2,c=>inscription(c,'1853',0,5,1.45,12)))
const clasp:ClaspStyle={half:3.5,build(space){
 const {top,low,width}=space
 for(const s of [-1,1]){
  const piece=space.piece(s>0?'clasp-lock':'clasp-link',s>0?6:12)
  piece.tile({top,low,x:[-width/2,width/2],s:s>0?[.05,3.45]:[-3.45,-.05],face:satin,edge:steel,bevel:.1})
  piece.decal(s>0?mark():year(),s>0?12:6,s>0?2.5:2,s*1.75,top)
  piece.done()
 }
 base(space,0,width/2+.05,[.9,6.9,1.7],steel)
 foldTwice(space)
}}

const deck=traced([[0,7.55],[13,7.5],[16,7.28],[19,6.64],[21,5.75],[23.465,3.65]])
function bracelet(band:T.Group,a:number,b:number){
 let left=-9.5
 buildBracelet(band,{
  path:new BandPath(wristCurve(a,b,23.465,2.1,1.7)),pitch:4.45,thick:2.8,arch:.42,roll:.68,taper:17/19,
  columns:[4,2.2,2.2,2.2,2.2,2.2,4].map((width,i)=>{
   const x=left+width/2
   left+=width
   return {x,width,face:i%2?steel:satin,edge:steel,phase:i%2*.5}
  }),
  endLink:{from:16.8,top:y=>deck(y)-.18,bend:20},clasp
 })
}

const backPrint=once(()=>engraving(35,35,c=>{
 c.save();c.translate(0,-20.8);c.scale(1.22,1.22);c.fill(new Path2D(SIGN),'evenodd');c.restore()
 inscription(c,'MECANIQUE',0,8.9,1.25,11,-8.1)
 inscription(c,'AUTOMATIQUE',0,9.7,1.25,11,8.3)
 inscription(c,'TISSOT',-4.1,10.5,2.55,16)
 inscription(c,'1853',1.45,4.5,1.7,13)
 c.textAlign='center'
 c.fillStyle='#535354'
 for(const text of ['ETANCHE  3bar  (30m/100ft)  GLACE SAPHIR','T006407 B']){
  const outer=text.startsWith('E')
  c.font=outer?'1.05px serif':'.79px Arial'
  for(let i=0;i<text.length;i++){
   c.save();c.rotate(((text.length-1)/2-i)*(outer ? .048:.04))
   c.fillText(text[i],0,outer?15.5:13.92)
   c.restore()
  }
 }
 for(const side of [-1,1])for(const y of [-1,1]){
  c.save();c.scale(side,y);c.rotate(.48)
  c.stroke(new Path2D('M13 -3 Q15 -2 14 0 C13 2 12 0 13 0 Q14 0 13 1 Q12 2 13 3'))
  c.restore()
 }
}))
function caseback(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=Math.PI
 put(back,polar([[11,-.48],[11.8,0],[15.7,0],[16.35,-.55],[17.3,-2.3]]),satin)
 put(back,new T.CircleGeometry(11.2,144),powermatic80(),0,0,-.56)
 box(back,satin,0,0,-.2,24,2.7,.4,.11)
 box(back,satin,0,3.9,-.2,13,5.5,.4,.12)
 box(back,satin,0,-1.45,-.2,6.4,3.6,.4,.12)
 put(back,new T.PlaneGeometry(35,35),backPrint(),0,0,.014)
}

function leLocle(a:number,b:number){
 const root=new T.Group()
 caseback(root)
 put(root,polar([[.01,7.69],[19.48,7.69],[19.65,7.5],[19.65,2.53],[19.35,2.2],[16.7,1.92],[12,1.92]]),satin)
 buildLugs(root,{
  inner:9.54,length:23.465,clip:19.5,top:deck,bottom:y=>2.45-1.86*(y/23.465)**3,
  edge:traced([[0,19.65],[10,16.89],[12,15.48],[14,14.3],[16,13.51],[18,12.82],[20,12.26],[22,11.83],[23.465,10]]),
  bevel:.17,fall:.24,face:steel,flank:steel
 })
 const crown=groupAt(root,19.45,0,5)
 crown.rotation.y=Math.PI/2
 put(crown,polar([[3,3.12],[3.46,2.83],[3.46,.68],[3,.44],[3,0],[0,0]],32,.19),steel)
 put(crown,polar([[0,3.29],[2.76,3.2],[3,3.12],[3,2.9]]),satin)
 box(crown,steel,0,.97,3.28,3,.55,.14)
 box(crown,steel,0,-.4,3.28,.64,2.25,.14)
 put(root,polar([[16.8,7.71],[17.32,9.49],[17.41,9.53]]),satin)
 put(root,polar([[17.32,9.35],[17.42,9.61],[17.75,9.61],[18.4,9.44],[19.18,9.02],[19.56,8.64],[19.65,8.31],[19.65,7.84],[19.45,7.67],[17,7.67]]),steel)
 const p=groupAt(root,0,0,7.75)
 put(p,new T.CircleGeometry(radius,256),dial())
 numerals(p)
 buildDate(groupAt(p,-.14,0),false,.91)
 hands(p)
 put(root,new T.CircleGeometry(17.42,256),MAT.crystal,0,0,9.75).renderOrder=1
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'tissot-le-locle':leLocle
}
