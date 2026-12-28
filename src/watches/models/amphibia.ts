import * as T from 'three'
import {calendarTex} from '../calendar.ts'
import {buildBracelet} from '../bracelet.ts'
import {traced} from '../case.ts'
import {engraving,fold} from '../clasp.ts'
import {box,coin,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import type {Models} from '../index.ts'
import {BandPath} from '../links.ts'
import {canvasTex,MAT,once,sharedStd} from '../materials.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'

// 2416B / 420059. The shell carries a separate retaining ring around the back.
const {abs,sin,cos,PI:pi}=Math
const steel=MAT.steel,hand=MAT.steelHand
const white=sharedStd({color:0xf5f6ed,roughness:.65})
const red=sharedStd({color:0xc51c26,roughness:.36}),black=sharedStd({color:0x111015,roughness:.45})
const flank=traced([[0,19.8],[5,19.3],[10,17.3],[14,14.4],[17,12.4],[20,11.45],[22.4,10.94],[23,10.35]])
const deck=traced([[0,9.3],[14,9.25],[17,8.88],[20,7.45],[23,5.68]])
function shell(root:T.Group){
 // Rounded shoulders slope down over the pin. The inside walls are straight.
 for(const side of [1,-1]){
  const lip:Pair[]=[[9.07,0],[9.07,.94],[9.23,1],[9.5,1]]
  const edge=(y:number)=>flank(abs(y))
  const profile=(i:number,y:number):Pair=>{
   const w=edge(y),z=deck(abs(y)),h=3.2+1.6*T.MathUtils.smoothstep(abs(y),17,22)
   const [x,t]=lip[i]??[[w-.28,1],[w-.09,.985],[w,.945],[w,.055],[w-.1,.014],[w-.28,0],[9.07,0]][i-4]
   return [side*x,z-h*(1-t)]
  }
  for(let i=0;i<10;i++){
   put(root,grid(1,160,(u,v)=>{
    const y=side*(46*v-23),[x,z]=profile(i+u,y)
    return [x,y,z]
   }),steel)
  }
  for(const end of [1,-1]){
   const cap=Array.from({length:10},(_,i)=>profile(i,23))
   const tip=slab(root,cap,steel,0,.01,0)
   tip.rotation.x=pi/2;tip.position.y=end*23
  }
 }
 put(root,polar([[0,0],[11.6,0],[12.9,.18],[14.8,1.1],[15.5,1.85],[15.5,2.35],[16.6,2.4],[17.4,3],[17.55,3.5],[17.55,4],[18.38,4.45],[18.78,5.2],[18.78,9.3],[0,9.3]]),steel)
 put(root,polar([[0,-.01],[11.7,-.01],[13,.2],[14.9,1.12]]),MAT.steelSatin)
 for(let i=0;i<8;i++)box(groupAt(root,0,0,0,i*pi/4),MAT.steelSatin,0,16.21,2.39,1.8,1.15,.08)
 const back=put(root,new T.PlaneGeometry(23,23),stamp(),0,0,-.025)
 back.rotation.y=pi
 const crown=groupAt(root,0,0,7.25)
 crown.rotation.y=pi/2
 put(crown,polar([[2.16,19],[2.16,20],[3.26,20],[3.35,20.25]]),steel)
 put(crown,polar([[3.35,20.2],[3.48,20.48],[3.48,23.54],[3.31,23.88]],24,.18),steel)
 put(crown,polar([[3.32,23.84],[3.13,24],[0,24]]),MAT.steelSatin)
}

function arc(c:CanvasRenderingContext2D,text:string,r:number,step:number,bottom=false){
 c.save()
 c.rotate(-step*(text.length-1)/2)
 for(const ch of text){c.fillText(ch,0,bottom?r:-r);c.rotate(step)}
 c.restore()
}
const stamp=once(()=>engraving(23,23,c=>{
 c.textAlign='center';c.textBaseline='middle';c.font='1.1px Arial'
 arc(c,'ВОДОНЕПРОНИЦАЕМЫЕ 200 М',9.6,.092)
 arc(c,'АВТОПОДЗАВОД',9.6,-.105,true)
 c.fillText('ПРОТИВОУДАРНЫЕ',0,-3.3)
 c.font='italic bold 3.4px Arial';c.fillText('Амфибия',0,0)
 for(const y of [-2,2])c.fillRect(-8,y,16,.12)
}))

function bezel(root:T.Group){
 put(root,polar([[15.1,9.28],[18.8,9.28],[19.28,9.58],[19.46,9.9]]),steel)
 put(root,polar([[19.46,9.88],[19.6,10.08],[19.6,11.57],[19.43,11.77]],160,.13,1280),steel)
 put(root,polar([[19.43,11.77],[19.38,11.98],[19.25,12.14]]),steel)
 put(root,polar([[15.98,12.14],[15.7,11.89],[15.6,11.6],[15.25,11.5],[15.25,12.36],[14.95,12.46],[14,10.2],[13.95,9.2]]),steel)
 // Cut through the top skin. The exposed bevel rolls into a steep wall above the coloured floor.
 const ring=new T.Shape(),opening=new T.Path(),r=17.63,top=12.14
 for(let i=0;i<=256;i++){
  const t=i*tau/256
  if(i===0){ring.moveTo(19.25,0);opening.moveTo(15.98,0)}
  else{ring.lineTo(19.25*cos(t),19.25*sin(t));opening.lineTo(15.98*cos(t),-15.98*sin(t))}
 }
 ring.holes.push(opening)
 function recess(width:number,depth:number,ink:T.Material,path:(w:number)=>T.Path){
  const outline=path(width)
  ring.holes.push(outline)
  const lip=width>.5?.126:.079
  const sections=[[width,0],[width-.036,.009],[width-lip,.09],[width-lip-.02,depth-.07],[width-lip-.07,depth]]
  const rows=sections.map(([w])=>path(w).curves.filter(c=>c instanceof T.EllipseCurve).flatMap(c=>c.getPoints(48).slice(0,-1)))
  const n=rows[0].length
  const pocket=grid(n,4,(u,v)=>{
   const j=Math.round(4*v),q=rows[j][Math.round(n*u)%n]
   return [q.x,q.y,top-sections[j][1]]
  })
  put(root,pocket,steel)
  put(root,new T.ShapeGeometry(new T.Shape(rows[3])),ink,0,0,top-depth+.005)
 }
 for(let i=0;i<12;i++){
  const t=pi/2-i*pi/6,x=r*cos(t),y=r*sin(t)
  recess(i===0?1.22:1.01,.61,i===0||i>=9?red:black,w=>{
   const dot=new T.Path()
   dot.absarc(x,y,w,0,tau,true)
   return dot
  })
  const a=t-pi/6+(i===11?.146:.116),b=t-(i===0?.146:.116)
  recess(.35,.37,i>=9?red:black,w=>{
   const slot=new T.Path()
   slot.absarc(0,0,r+w,b,a,true)
   slot.absarc(r*cos(a),r*sin(a),w,a,a-pi,true)
   slot.absarc(0,0,r-w,a,b)
   slot.absarc(r*cos(b),r*sin(b),w,b+pi,b,true)
   return slot
  })
 }
 put(root,new T.ShapeGeometry(ring,24),steel,0,0,top)
 put(root,polar([[15.18,11.86],[15.22,12.9],[15.14,13.24],[14.94,13.58],[14.48,13.93],[13.6,14.19],[11.8,14.47],[9,14.73],[5,14.91],[0,15]]),MAT.crystal).renderOrder=1
}

function monogram(c:CanvasRenderingContext2D){
 c.beginPath();c.ellipse(0,0,1.17,.89,0,0,tau);c.stroke()
 c.stroke(new Path2D('M-.42 .58V-.51Q.85-.75 .19-.02Q.92 .12 .31 .63'))
}
const print=once(()=>sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/14,1024/14)
 c.fillStyle=c.strokeStyle='white';c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<60;i++){
  if(i%5)c.fillRect(-.041,-13.67,.082,.64)
  c.rotate(tau/60)
 }
 c.font='bold .72px Arial';arc(c,'СДЕЛАНО    В РОССИИ',12.24,-.045,true)
 c.lineWidth=.11;c.save();c.translate(0,4.66);monogram(c);c.restore()
 // The owner's macro rectified on the lume circle, 38 px/mm.
 c.save();c.scale(1/38,1/38);c.translate(-244,-355)
 c.lineJoin='round';c.lineCap='round';c.lineWidth=8
 const stroke=(path:string)=>c.stroke(new Path2D(path))
 stroke('M219 87C302 6 451 45 454 177M185 169C177 279 298 351 406 277Q374 290 338 278Q311 289 284 281M279 261Q305 271 337 260Q360 269 380 265M160 197Q177 182 202 192Q222 198 235 191M162 214Q181 204 204 212Q221 219 236 211')
 c.lineWidth=9
 stroke('M17 113H34Q51 127 30 131H22L12 155H34Q56 148 38 133L23 132 29 115M58 111H224L209 153 241 128M221 142L235 153M126 136Q114 119 103 131C93 143 107 158 124 153M141 127H163M151 128L144 152')
 for(const x of [73,182]){
  c.beginPath();c.ellipse(x,140,14,13,.2,0,tau);c.stroke()
 }
 c.lineWidth=4
 for(const [x,y,r] of [[321,68,4],[338,78,6],[323,91,3],[338,99,4]]){
  c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
 }
 c.fill(new Path2D('M292 125Q296 94 326 103L337 110Q353 102 366 103L404 139Q426 143 429 164Q454 195 430 207L450 229L524 218L552 278Q536 282 526 301L508 239L447 264L392 215L428 262Q397 260 368 223L351 220L348 195Q323 178 311 179Q251 237 267 258L258 256L260 272L241 270Q244 204 297 152Q286 138 292 130Q304 166 323 132L340 123L336 118Q324 134 312 120ZM357 134Q365 152 395 157L373 185L414 155Q398 141 357 134ZM361 193L370 204L369 191ZM381 195L414 169L432 194L414 174ZM400 192L444 247L493 232L448 243ZM466 223Q485 203 509 219ZM523 214Q531 201 538 212Q544 228 572 231L575 263L528 230Z'),'evenodd')
 c.restore()
}),{shade:new T.Color(0x093745),highlight:new T.Color(0x007dab),lettering:new T.Color(0xf0f3f4)}))
const date=once(()=>sharedStd({map:calendarTex(384,256,{date:26},(c,roll)=>{
 c.fillStyle='#f3f3ed';c.fillRect(0,0,384,256)
 c.fillStyle='#15161b';c.font='205px Arial';c.textAlign='center';roll('date',[0,0,384,256],value=>c.fillText(String(value),192,197))
})}))
function dial(root:T.Group){
 const p=groupAt(root,0,0,9.45)
 const plate=new T.Shape()
 plate.absarc(0,0,14,0,tau)
 const aperture=new T.Path()
 aperture.moveTo(9.46,-1.21);aperture.lineTo(9.46,1.21);aperture.lineTo(12.58,1.21);aperture.lineTo(12.58,-1.21)
 plate.holes.push(aperture)
 const surface=new T.ShapeGeometry(plate,96),{position,uv}=surface.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/28,.5+position.getY(i)/28)
 put(p,surface,print())
 for(let i=0;i<12;i++){
  if(i===3)continue
  const g=groupAt(p,0,0,0,-i*pi/6)
  coin(g,MAT.whiteLume,.432,.01,.13,0,13.23)
  put(g,new T.SphereGeometry(.426,24,12),MAT.whiteLume,0,13.23,.13).scale.z=.53
  for(const x of i===0?[-.55,.55]:[0]){
   box(g,steel,x,10.79,.12,i===0?1:1.31,3.23,.23,.09)
   const w=i===0?.46:.61
   for(const side of [-1,1]){
    const facet=box(g,hand,x+side*w/2,10.79,.31,w,3.05,.12,.022)
    facet.rotation.y=side*.37
   }
   box(g,white,x,10.79,.492,i===0?.37:.47,2.99,.043,.02)
  }
 }
 for(const side of [-1,1]){
  box(p,hand,11.02+side*1.8,0,.09,.39,3.96,.18)
  box(p,hand,11.02,side*1.77,.09,3.26,.42,.18)
 }
 box(p,black,11.02,0,-.119,3.5,2.85,.05)
 put(p,new T.PlaneGeometry(3.04,2.16),date(),11.02,0,-.08)
 const h=handAt(p,'hour',.62,54*pi/180)
 slab(h,[[-.6,0],[-.6,5.61],[-1.78,5.61],[0,8.41],[1.78,5.61],[.6,5.61],[.6,0]],hand,0,.13)
 box(h,MAT.whiteLume,0,3.18,.151,.59,3.87,.04)
 slab(h,[[-1.33,5.84],[0,7.98],[1.33,5.84]],MAT.whiteLume,.14,.025,.01)
 const m=handAt(p,'minute',1.01,-pi/3)
 slab(m,[[-.48,0],[-.61,11.92],[0,12.83],[.61,11.92],[.48,0]],hand,0,.11)
 box(m,MAT.whiteLume,0,6.16,.137,.46,7.98,.04)
 const s=handAt(p,'seconds',1.46,-42*pi/180)
 slab(s,[[-.29,-3.57],[-.11,.4],[-.05,11.67],[.05,11.67],[.11,.4],[.29,-3.57]],red,0,.06,.01)
 coin(s,red,.83,.06,.05,0,5.84)
 coin(s,white,.59,.11,.03,0,5.84)
 coin(p,hand,1.11,.51,.75);coin(p,red,.59,1.28,.36);coin(p,steel,.23,1.65,.2)
}

const logo=once(()=>engraving(9,9,c=>{
 c.scale(3,3);c.lineWidth=.09;monogram(c)
}))
function bracelet(root:T.Group,a:number,b:number){
 // One folded end cap spans all five rows, with two tongues continuing into the bracelet.
 for(const side of [-1,1]){
  const cap=groupAt(root,0,0,0,side<0?pi:0)
  for(let row=-2;row<=2;row++){
   const bridge=box(cap,row%2?steel:MAT.steelSatin,3.59*row,20.41,6.42,3.58,5.4,1.54,.075)
   bridge.rotation.x=-.55
  }
  box(cap,steel,0,22.35,4.45,17.91,1.4,2.34,.48)
 }
 const path=new BandPath(wristCurve(a,b,23,3.65,1.86))
 buildBracelet(root,{
  path,pitch:7.85,thick:3.32,arch:.38,roll:.81,gap:.13,taper:1,
  columns:[-2,-1,0,1,2].map(i=>({x:i*3.6,width:3.6,phase:i%2?.5:0,face:i%2?steel:MAT.steelSatin,edge:steel,bevel:.15})),
  endLink:{from:18.12,top:y=>deck(y)-.88,bend:21.85},
  clasp:{half:14,build(space){
   const {top,low}=space
   const cover=space.piece('clasp-cover',12,-14.7,top,-1.5)
   cover.tile({x:[-9.55,9.55],s:[-14.7,14.65],top:top+.54,low:low+.21,face:MAT.steelSatin,edge:steel,bevel:.28})
   cover.decal(logo(),9,9,-8.57,top+.54)
   cover.done()
   const lock=space.piece('clasp-lock',6,14.7,top+.64,-1.85)
   for(const x of [-9.5,7.9])lock.tile({x:[x,x+1.6],s:[-.7,14.7],top:top+1.12,low:top+.57,face:steel})
   for(const [u,v] of [[-.7,4.68],[10.66,14.7]])lock.tile({x:[-7.9,7.9],s:[u,v],top:top+1.12,low:top+.57,face:MAT.steelSatin})
   lock.done()
   fold(space,[6,1.3],[-13,.9],[13,.5])
  }}
 })
}

export const models:Models={
 'vostok-amphibia-420':(a,b)=>{
  const root=new T.Group()
  shell(root);bezel(root);dial(root)
  fitBand(root,a,b,bracelet)
  return root
 }
}
