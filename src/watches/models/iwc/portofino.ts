import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,facets,flutedCrown,grid,groupAt,handAt,mirror,polar,put,slab,tau,wire} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {AUTO,LOGO} from '../../print/portofino-print.ts'
import {blackCalf,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {PI:pi,sin,cos}=Math
const {steel,steelHand:hand}=MAT
const radius=17.13
const dialMat=once(()=>sharedStd({roughness:.58,envMapIntensity:.46,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#ecebea';c.fillRect(-18,-18,36,36)
 c.fillStyle='#171516'
 for(const path of [LOGO,AUTO])c.fill(new Path2D(path),'evenodd')
 c.textAlign='center';c.textBaseline='middle'
 c.font='bold 1px Georgia'
 const city='SCHAFFHAUSEN'
 for(let i=0;i<city.length;i++)c.fillText(city[i],(i-5.5)*.898,-4.92,.72)
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5){
   if(i!==29&&i!==31)c.fillRect(-.048,-16,.096,i===1||i===59?.7:1.06)
  }else if(i!==30){
   if(!i)c.fillStyle='#8b2426'
   c.font='1.24px Arial';c.fillText(String(i||60),0,-15.43,1.25)
  }
  c.restore()
 }
 c.font='bold .66px Arial';c.fillText('SWISS  MADE',0,15.47,4.3)
})}))
const date=once(()=>sharedStd({roughness:.6,map:calendarTex(360,260,{date:25},(c,roll)=>{
 const shade=c.createLinearGradient(0,0,0,90)
 shade.addColorStop(0,'#686667');shade.addColorStop(1,'#fafafa')
 c.fillStyle=shade;c.fillRect(0,0,360,260)
 c.fillStyle='#151516';c.font='245px Arial';c.textAlign='center';c.textBaseline='middle'
 roll('date',[0,0,360,260],value=>c.fillText(String(value),180,153,295))
})}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,6.67)
 put(p,new T.CircleGeometry(radius,192),dialMat())
 for(let i=1;i<12;i++){
  if(i===6)continue
  const g=groupAt(p,0,0,0,-i*tau/12)
  const len=i===3?2:4.18
  box(g,hand,0,14.54-len/2,.185,.43,len,.37,.13)
 }
 // The steel strokes reflect the silver dial, so a threshold trace only catches their shadows.
 for(const x of [.53,1.17])box(p,hand,x,12.37,.185,.41,4.24,.37,.12)
 slab(p,[[-1.44,10.27],[-.99,10.27],[-.61,11.75],[-.07,10.27],[.3,10.27],[-.39,12.36],[.28,14.47],[-.12,14.47],[-.61,12.96],[-1.1,14.47],[-1.45,14.47],[-.8,12.36]],hand,.04,.29,.036)
 box(p,hand,-.93,-12.37,.185,.41,4.24,.37,.12)
 slab(p,[[-.53,-14.47],[-.11,-14.47],[.26,-11.82],[.71,-14.47],[1.09,-14.47],[.43,-10.26],[.07,-10.26]],hand,.04,.29,.036)
 const window=groupAt(p,10.28)
 for(const side of [-1,1]){
  const edge=groupAt(window,0,0,0,side===1?0:pi)
  facets(edge,[
   [[-1.66,1.29,.16],[-1.39,1.02,.01],[1.39,1.02,.01],[1.66,1.29,.16]],
   [[1.39,-1.02,.01],[1.66,-1.29,.16],[1.66,1.29,.16],[1.39,1.02,.01]]
  ],hand)
 }
 put(p,new T.PlaneGeometry(2.79,2.06),date(),10.28,0,.013)
 function leaf(kind:'hour'|'minute',z:number,angle:number,len:number,w:number){
  const g=handAt(p,kind,z,angle*pi/180)
  const width=(t:number)=>.081+w*Math.exp(-((t-.285)**2)/.038)*Math.min(1,.52+5*t)
  put(g,grid(8,64,(u,v)=>[(2*u-1)*width(v),v*len,.08+(.048+.14*width(v)/w)*(1-(2*u-1)**2)]),hand)
  slab(g,mirror(Array.from({length:41},(_,i)=>[width(i/40),i*len/40])),steel,0,.079,.006)
  coin(g,hand,.96,0,.21)
 }
 leaf('hour',.47,55.88,10.17,.66)
 leaf('minute',.84,-51.89,15.23,.55)
 const s=handAt(p,'seconds',1.2,-209.14*pi/180)
 slab(s,mirror([[.31,-4.12],[.1,-1],[.074,1],[.045,15.55]]),hand,.01,.09,.01)
 coin(s,hand,.81,.09,.13);coin(s,steel,.45,.22,.12);wire(s,steel,.69,.045,.215);wire(s,hand,.28,.05,.34);coin(s,MAT.darkVoid,.15,.34,.04)
}

const rear=once(()=>engraving(35,35,c=>{
 c.strokeStyle='#646466';c.lineWidth=.083
 for(const r of [13.09,13.55,16.65]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.fillStyle='#555557';c.textAlign='center';c.textBaseline='middle'
 function arc(text:string,start:number,step:number,r:number,size:number){
  c.font=size+'px Georgia'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate(start+(i-(text.length-1)/2)*step)
   c.fillText(ch,0,r,Math.abs(step*r)*.96);c.restore()
  }
 }
 arc('INTERNATIONAL WATCH CO.',0,.104,-15.12,2.25)
 arc('PORTOFINO',0,-.11,15.12,2.25)
 arc('2345678',-.91,-.044,15.12,1.14)
 for(const x of [-15.12,15.12]){c.beginPath();c.arc(x,0,.5,0,tau);c.fill()}
}))
const seal=once(()=>engraving(3.54,3.54,c=>{
 c.strokeStyle=c.fillStyle='#717171';c.lineWidth=.05
 for(const r of [1.04,1.67]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.textAlign='center';c.font='bold .72px Georgia';c.fillText('IWC',0,.24)
 c.font='bold .42px Arial'
 const motto='PROBUS • SCAFUSIA • '
 for(let i=0;i<motto.length;i++){
  c.fillText(motto[i],0,-1.19);c.rotate(tau/motto.length)
 }
}))
function housing(root:T.Group){
 put(root,polar([[17.9,6.79],[19.74,6.79],[19.95,6.35],[20,5.64],[19.92,4.52],[19.62,3.36],[19.08,2.24],[18.11,1.34],[17.53,1.18]]),steel)
 buildLugs(root,{inner:10.04,length:22.5,clip:19.68,
  edge:traced([[-4,12],[16,12],[21.9,11.91],[22.5,11.77]]),
  top:traced([[-4,6.1],[16,6.1],[19,5.99],[21,5.43],[22,4.66],[22.5,3.61]]),
  bottom:traced([[-4,2.24],[16,2.24],[19,2.14],[21,1.33],[22,1.65],[22.5,2.6]]),
  face:steel,flank:metal('steel','satin'),edgeFinish:steel,fall:.03,bevel:.12,belly:.03,rake:.08,tip:.14})
 put(root,polar([[17,6.64],[17.43,7.91],[17.56,8.05]]),metal('steel','soft'))
 put(root,polar([[17.54,7.96],[17.65,8.33],[17.95,8.49],[18.36,8.48],[18.87,8.35],[19.31,8.12],[19.66,7.74],[19.87,7.26],[19.9,6.94],[19.72,6.73]]),steel)
 put(root,grid(192,24,(u,v)=>[17.73*v*sin(u*tau),17.73*v*cos(u*tau),9.2-.56*v*v-.35*v**24]),MAT.crystal).renderOrder=1
 const crown=flutedCrown(root,{x:19.81,z:4.58,radius:2.18,length:3.14,flutes:26,cut:.17,dome:.47,body:steel})
 put(crown,new T.PlaneGeometry(3.54,3.54),seal(),0,0,3.15).castShadow=false
 const back=groupAt(root);back.rotation.y=pi
 put(back,polar([[0,0],[13.15,0],[13.31,-.09],[13.54,0],[16.79,0]]),metal('steel','turned'))
 put(back,polar([[16.77,0],[17.08,-.07],[18.05,-.55],[18.65,-1.28],[18.45,-1.78]]),steel)
 put(back,new T.PlaneGeometry(35,35),rear(),0,0,.012).castShadow=false
 for(let i=0;i<6;i++){
  const g=groupAt(back,0,0,0,i*tau/6)
  // Follow both slopes of the rim so the sockets stay flush in profile.
  function inset(x:number,y:number,z:number):[number,number,number]{
   const r=Math.hypot(x,y+17.82)
   return [x,y+17.82,z-.07-(r-17.08)*.48/.97-Math.max(0,r-18.05)*(.73/.6-.48/.97)]
  }
  for(const [r,z,m] of [[.81,.014,MAT.darkVoid],[.65,.032,steel]] as const)
   put(g,grid(48,12,(u,v)=>inset(r*v*sin(u*tau),r*v*cos(u*tau),z)),m)
  put(g,grid(14,2,(u,v)=>inset((u-.5)*1.22,(v-.5)*.13,.047)),MAT.darkVoid)
 }
}
const buckleFrame={reach:4.36,sink:(y:number)=>.019*y*y,shape(inner:number){
 const rim=new T.Shape(),hole=new T.Path(),outer=inner+1.88
 rim.moveTo(-outer,-6.2);rim.lineTo(outer,-6.2);rim.lineTo(outer,1)
 rim.bezierCurveTo(outer,9.8,-outer,9.8,-outer,1);rim.closePath()
 hole.moveTo(-inner,-4);hole.lineTo(-inner,3.22)
 hole.quadraticCurveTo(0,4.25,inner,3.22)
 hole.lineTo(inner,-4);hole.closePath()
 rim.holes.push(hole)
 return rim
}}

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined
function alligator(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){
   c.globalCompositeOperation='multiply';c.fillStyle='#222122';c.fillRect(0,0,768,1536)
   c.globalCompositeOperation='source-over'
  }
  for(const x of [54,714])for(let y=0;y<1536;y+=96){
   c.fillStyle=relief?'#505050':'#090909';c.fillRect(x-8,y,16,96)
   c.fillStyle=relief?'#dedede':'#333233';c.beginPath();c.roundRect(x-6,y+11,12,74,6);c.fill()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.8)}
 return sharedStd({map,bumpMap,bumpScale:1.5,roughness:.37,envMapIntensity:.62})
}
const mark=once(()=>engraving(4,1.75,c=>{
 c.fillStyle='#535250';c.textAlign='center';c.font='bold 1.53px Georgia';c.fillText('IWC',0,.53,3.8)
}))
function portofino(a:number,b:number){
 const root=new T.Group()
 housing(root);dial(root)
 const material=strapMat??=alligator()
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,20.86,3.54,1.58)),width:19.94,buckleWidth:18,thick:2.76,
   padding:.75,rolled:true,material,lining:blackCalf(),loops:[14,21],
   buckle:{metal:steel,bow:()=>0,bar:2,depth:1.64,frame:buckleFrame,mark:{material:mark(),w:4,h:1.75,y:5.7}}
  })
 })
 return root
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
export const models:Models={
 'iwc-portofino':portofino
}
