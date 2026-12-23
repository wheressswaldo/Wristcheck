import * as T from 'three'
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
import {jubilee,oyster} from './bracelet-styles.ts'
import {oysterlock} from './clasp.ts'
import type {Fit} from './bracelet-styles.ts'
import {buildLugs,crownGuard} from './case.ts'
import {inscription} from './dial-print.ts'
import {box,coin,grid,groupAt,polar as basePolar,put,slab,tau,wire as baseWire} from './geometry.ts'
import type {Pair} from './geometry.ts'
import {MAT,canvasTex as map,sharedStd} from './materials.ts'
import {ceramic,metal} from './metal.ts'
import {coronet,cyclops,cyclopsLens,rolexRehaut,wordmark} from './rolex.ts'
import {fitBand} from './wrist.ts'

const {sin,cos,PI:pi,sqrt,abs}=Math
const polar=(profile:Pair[],flutes=0,depth=0)=>basePolar(profile,flutes,depth,flutes?flutes*24:512,.86)

const {steel:mirror,steelHand,crystal,chromalight:snow,darkVoid:dark}=MAT
const machined=metal('steel','soft'),black=ceramic(0x030304)
const rose=metal('everose','polish'),roseHand=metal('everose','hand')
const rosePrint=sharedStd({color:0xffd1b8,metalness:.31,roughness:.42,emissive:0x6b3825})
function arrow(color:number,emissive:number){
 return sharedStd({color,metalness:.38,roughness:.23,emissive})
}
// The lower half of the 24-hour insert covers daylight hours, 06 to 18.
const gmtFinishes={
 blnr:{insert:ceramic(0x11419e,0x050506),arrow:arrow(0x0057cf,0x001763),text:'#f6f6f6'},
 blro:{insert:ceramic(0xac2036,0x242b65),arrow:arrow(0xe31228,0x630409),text:'#f6f6f6'},
 chnr:{insert:ceramic(0x884822,0x050506),arrow:rosePrint,text:'#f2b793'},
 grnr:{insert:ceramic(0x78797a,0x050506),arrow:arrow(0x00934b,0x003718),text:'#00aa58'}
}
type GMT=keyof typeof gmtFinishes
const print=sharedStd({color:0xc3c6c8,metalness:.27,roughness:.49,envMapIntensity:.93,emissive:0x474b50})
// Keep specular reflections on the sapphire. The print only receives diffuse light.
type Dial='date'|'noDate'|GMT
function makeDial(kind:Dial){
 const hasDate=kind!=='noDate'
 return new T.MeshLambertMaterial({color:0xf2fbff,map:map(3072,3072,c=>{
 c.translate(1536,1536);c.scale(100,100)
 const gradient=c.createRadialGradient(-6,-8,0,0,0,15)
 gradient.addColorStop(0,'#15161a');gradient.addColorStop(1,'#020305')
 c.fillStyle=gradient;c.fillRect(-16,-16,32,32)
 c.fillStyle='#f6f6f6'
 for(let i=0;i<60;i++){
  if(i<28||i>32)c.fillRect(i%5?-.044:-.085,-13.64,i%5?.088:.17,.7)
  c.rotate(pi/30)
 }
 coronet(c,0,-6.25,1.055)
 wordmark(c)
 inscription(c,hasDate?'OYSTER PERPETUAL DATE':'OYSTER PERPETUAL',-3.28,hasDate?9.49:8.62,hasDate?.47:.52,16)
 if(kind!=='date'&&kind!=='noDate'){
  c.fillStyle=gmtFinishes[kind].text
  inscription(c,'GMT-MASTER II',4.78,7.46,.58,18)
  c.fillStyle='#f6f6f6'
 }else{
  inscription(c,'SUBMARINER',3.87,7.46,.61,21)
  inscription(c,'1000',4.98,2.38,.59,16,-2.23)
  inscription(c,'ft',4.98,.72,.59,15,-.54,.22)
  inscription(c,'= 300',4.98,2.32,.59,15,1.23)
  inscription(c,'m',4.89,.85,.72,13,3.01,.20)
 }
 inscription(c,'SUPERLATIVE CHRONOMETER',5.94,9.44,.50,19)
 inscription(c,'OFFICIALLY CERTIFIED',6.85,7.37,.50,19)
 coronet(c,0,13.21,.32)
 for(const sign of [-1,1]){
  c.save();c.rotate(-sign*.112);inscription(c,sign<0?'SWISS':'MADE',13.2,1.95,.38,19);c.restore()
 }
})})}
const dials=new Map<Dial,T.MeshLambertMaterial>()
let cachedLensMat:T.ShaderMaterial|undefined
function getLensMaterial(){
 if(cachedLensMat)return cachedLensMat
 const dateMap=map(512,384,c=>{
  const grad=c.createLinearGradient(0,0,0,384)
  grad.addColorStop(0,'#767783');grad.addColorStop(.22,'#dddfe2');grad.addColorStop(1,'white')
  c.fillStyle=grad;c.fillRect(0,0,512,384);c.fillStyle='black'
  inscription(c,'6',194,245,221,11,256)
 })
 cachedLensMat=cyclopsLens(dateMap,0x050a14,[4.65,3.16],1.55,false)
 return cachedLensMat
}

function wire(p:T.Object3D,r:number,w:number,z:number,x=0,y=0,material:T.Material=mirror){
 return baseWire(p,material,r,w,z,x,y)
}

function dialAssembly(parent:T.Object3D,kind:Dial){
 const hasDate=kind!=='noDate'
 const p=groupAt(parent,0,0,8.94)
 const handMetal=kind==='chnr'?roseHand:steelHand
 const dial=dials.get(kind)??makeDial(kind)
 dials.set(kind,dial)
 put(p,new T.CircleGeometry(15.36,384),dial).receiveShadow=true
 put(p,polar([[13.82,.01],[14.44,2.34]]),rolexRehaut())
 wire(p,13.8,.07,.06)
 put(p,polar([[14.44,2.34],[14.54,2.42],[14.94,2.44],[14.94,2.73]]),machined)
 for(let i=0;i<12;i++){
  if(i===3&&hasDate)continue
  const marker=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(marker,[[-1.7,12.4],[1.7,12.4],[0,8.23]],handMetal,.04,.42,.07)
   slab(marker,[[-1.44,12.23],[1.44,12.23],[0,8.67]],snow,.47,.045)
  }else if(i%3===0){
   box(marker,handMetal,0,10.48,.27,1.75,4.24,.52,.1)
   box(marker,snow,0,10.48,.54,1.4,3.91,.09)
  }else{
   coin(marker,handMetal,1.28,.02,.46,0,11.2)
   wire(marker,1.2,.099,.47,0,11.2,handMetal)
   coin(marker,snow,1.10,.47,.085,0,11.2).receiveShadow=true
  }
 }
 const hour=groupAt(p,0,0,.84,58*pi/180)
 slab(hour,[[-.55,-.4],[-.62,6.4],[-.72,6.81],[0,8.37],[.72,6.81],[.62,6.4],[.55,-.4]],handMetal,0,.12,.055)
 box(hour,snow,0,2.61,.195,.83,3.46,.045,.012)
 slab(hour,[[-.36,6.77],[0,7.8],[.36,6.77]],snow,.14,.02)
 coin(hour,handMetal,1.57,.03,.15,0,5.32)
 wire(hour,1.48,.09,.17,0,5.32,handMetal)
 coin(hour,snow,1.34,.18,.035,0,5.32)
 for(let i=0;i<3;i++){
  const a=i*tau/3
  box(hour,handMetal,.69*sin(a),5.32+.69*cos(a),.24,.17,1.45,.07).rotation.z=-a
 }
 // Home time 09:10 on the 24-hour scale, local time 10:10.
 const gmt=kind!=='noDate'&&kind!=='date'
 if(gmt){
  const arrow=gmtFinishes[kind].arrow
  const hand=groupAt(p,0,0,1.21,-(9+10/60)*tau/24)
  box(hand,arrow,0,5.16,.04,.32,10.42,.08,.02)
  slab(hand,[[-1.49,10.04],[1.49,10.04],[0,13.58]],arrow,0,.08,.026)
  slab(hand,[[-1.05,10.35],[1.05,10.35],[0,12.88]],snow,.09,.025,.009)
 }
 const minute=groupAt(p,0,0,gmt?1.49:1.32,-(gmt?60:63)*pi/180)
 slab(minute,[[-.26,-.56],[-.26,1.52],[-.59,1.98],[-.59,11.18],[0,13.28],[.59,11.18],[.59,1.98],[.26,1.52],[.26,-.56]],handMetal,0,.12,.055)
 box(minute,snow,0,6.63,.16,.86,9.02,.055)
 const seconds=groupAt(p,0,0,1.95,gmt?2.30:hasDate?1.39:-1.31)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,handMetal,0,4.63,0,.135,17.5,.12)
 box(seconds,kind==='chnr'?rosePrint:print,0,4.63,.066,.075,17.5,.019)
 coin(seconds,handMetal,.51,0,.16,0,-4.52)
 coin(seconds,snow,.63,.02,.11,0,7.45)
 wire(seconds,.689,.084,.126,0,7.45,handMetal)
 coin(p,handMetal,1.02,.61,1.01)
 coin(p,handMetal,.83,1.65,.48);wire(p,.76,.073,2.14,0,0,handMetal)
 coin(p,dark,.24,2.15,.08);wire(p,.22,.05,2.24)
 // One continuous sapphire edge, with a narrow dark seat below the bevel.
 put(p,polar([[14.91,2.56],[14.91,3.19],[14.90,3.24],[14.78,3.37],[14.73,3.39],[14.65,3.39],[0,3.39]]),crystal).renderOrder=1
 if(!hasDate)return
 // Enlarged date under a domed sapphire surface. Optical distortion is approximate.
 cyclops(p,10.23,3.41,[3.06,2.48,1.22],getLensMaterial())
}

function scallopedRim(p:T.Object3D,edge:T.Material){
 // Intersect a turned shoulder with vertical cylindrical cutter profiles.
 // Split the ruled surfaces to keep the edges of the cuts crisp.
 const profile:Pair[]=[[19.28,8.49],[20.19,8.76],[20.24,8.85],[20.24,9.86],[20.20,9.98],[19.46,10.73],[19.31,10.78]]
 for(let j=1;j<profile.length;j++){
  const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
  put(p,grid(60*24,Math.abs(r0-r1)>.2?10:1,(u,v)=>{
   const t=tau*u,phi=(u*60-Math.round(u*60))*tau/60
   const outer=r0+(r1-r0)*v
   const z=z0+(z1-z0)*v
   const axis=20.41+.54*Math.max(0,9.95-z),bit=.831
   const cut=axis*cos(phi)-sqrt(Math.max(0,bit**2-(axis*sin(phi))**2))
   const r=Math.min(outer,cut)
   return [r*sin(t),r*cos(t),z]
  }),edge)
 }
}
function bezel(p:T.Object3D,gmt?:GMT){
 const gold=gmt==='chnr'
 const engraving=gold?rosePrint:print
 put(p,polar([[18.3,8.13],[19.67,8.15],[19.67,8.55],[18.9,8.62]]),dark)
 scallopedRim(p,gold?rose:machined)
 put(p,polar([[19.37,10.04],[19.45,10.71],[19.34,10.84],[19.21,10.86]]),gold?rose:mirror)
 put(p,polar([[19.29,10.8],[19.28,10.87],[15.47,11.66],[15.39,11.56]]),gmt?gmtFinishes[gmt].insert:black)
 put(p,polar([[15.44,11.62],[15.36,11.70],[15.31,11.71],[15.14,11.71],[15.09,11.70],[14.96,11.57],[14.96,11.32],[14.89,11.30]]),machined)
 // Stamped numerals with radiused outer corners and smaller counters.
 const glyphs:Record<string,string>={
  '0':'M-18 -50 H18 Q30 -50 30 -38 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V-38 Q-30 -50 -18 -50 Z M-12 -35 Q-15 -35 -15 -32 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V-32 Q15 -35 12 -35 Z',
  '1':'M-7 -50 H7 V50 H-7 Z',
  '2':'M-30 -22 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-6 Q30 2 20 4 L-15 14 V35 H30 V50 H-30 V12 Q-30 3 -21 0 L15 -10 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-22 Z',
  '3':'M-30 -21 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-9 Q30 -3 26 0 Q30 4 30 9 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 H-7 V-7 H15 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-21 Z',
  '4':'M11 -50 H26 V10 H35 V25 H26 V50 H11 V25 H-35 V10 Z M11 -26 L-16 10 H11 Z',
  '6':'M30 -21H15V-35H-15V-9H18Q30 -9 30 3V38Q30 50 18 50H-18Q-30 50 -30 38V-38Q-30 -50 -18 -50H18Q30 -50 30 -38Z M-15 6V35H15V6Z',
  '8':'M-18 -50H18Q30 -50 30 -38V-10Q30 -3 24 0Q30 3 30 10V38Q30 50 18 50H-18Q-30 50 -30 38V10Q-30 3 -24 0Q-30 -3 -30 -10V-38Q-30 -50 -18 -50Z M-15 -35V-7H15V-35Z M-15 7V35H15V7Z',
  '5':'M-29 -50 H29 V-35 H-14 V-10 H18 Q30 -10 30 2 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 Q15 5 12 5 H-29 Z'
 }
 function digit(obj:T.Group,id:string,x:number){
  const paths=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="'+glyphs[id]+'"/></svg>').paths
  const shapes=paths[0].toShapes()
  const g=new T.ExtrudeGeometry(shapes,{depth:1.1,bevelSize:.65,bevelThickness:.52,bevelSegments:4,curveSegments:16})
  g.scale(.0268,-.0268,-.0268)
  g.translate(0,0,.043)
  put(obj,g,engraving,x)
 }
 if(gmt){
  for(let hour=0;hour<24;hour++){
   const holder=groupAt(p,0,0,0,-hour*tau/24)
   const mark=groupAt(holder,0,17.37,11.30)
   mark.rotation.x=-.204
   if(!hour)slab(mark,[[-2.18,1.34],[2.18,1.34],[0,-1.51]],engraving,0,.035)
   else if(hour%2)coin(mark,engraving,.45,0,.055)
   else if(hour<10)digit(mark,String(hour),0)
   else{
    const [left,right]=String(hour)
    digit(mark,left,-.97)
    digit(mark,right,left==='1'?.37:.97)
   }
  }
  return
 }
 for(let i=0;i<60;i++){
  if(i>15&&i%5!==0)continue
  const holder=groupAt(p,0,0,0,-i*pi/30)
  const mark=groupAt(holder,0,17.37,11.30)
  mark.rotation.x=-.204
  if(i===0){
   slab(mark,[[-2.13,1.28],[2.13,1.28],[0,-1.53]],print,0,.03)
   coin(mark,mirror,1.14,.055,.27,0,.38)
   wire(mark,1.025,.097,.34,0,.38)
   put(mark,new T.SphereGeometry(.936,64,32),snow,0,.38,.33).scale.z=.24
  }else if(i%10===0){
   digit(mark,String(i/10),i===10?-.88:-.946);digit(mark,'0',i===10?.41:.946)
  }else{
   const small=i%5!==0
   box(mark,print,0,small?-.77:0,0,small?.36:1,small?1.12:2.7,.065,.028)
  }
 }
}

// Broad, convex lugs taper to the spring bar. The guards grow out of the case
// line beside the crown and sweep back into it, as one surface with the lug.
const lugTop=(y:number)=>8.02-.0083*Math.max(0,y-4)**2
function housing(p:T.Group,lugInner:number,gold:boolean){
 put(p,polar([[.01,0],[13,0],[15.4,1.25],[16,2.1],[18.7,2.7],[19.3,3.1],[19.5,5.3],[19.45,7.6],[19.2,8.18],[.01,8.18]]),mirror)
 buildLugs(p,{
  inner:lugInner,length:24,clip:19.1,
  edge:y=>19.82-.0141*y*y+.000115*y**3-.18*Math.max(0,y-23.55),
  top:lugTop,bottom:y=>2.92-.009*Math.max(0,y-3)**2,
  guard:crownGuard(3.62,2.15,5.2,12.4),
  fall:.27,belly:.22,face:MAT.steelSatin,flank:mirror
 })
 const metalFinish=gold?rose:mirror
 const crown=groupAt(p,19.1,0,5.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[3.13,0],[3.13,1.6],[3.46,1.9],[3.46,4.05],[3,4.47],[.01,4.55]],24,.32),gold?rose:machined)
 coin(crown,metalFinish,2.94,4.45,.16)
 for(let i=-2;i<=2;i++){
  const a=-i*.29
  box(crown,metalFinish,i*.38,0,4.7,.17,1.87,.17).rotation.z=a
  coin(crown,metalFinish,.157,4.62,.19,i*.64,1.04-abs(i)*.1)
  if(abs(i)<2)coin(crown,metalFinish,.155,4.62,.18,i*.64,-1.55)
 }
 wire(crown,.57,.12,4.73,0,-.81,metalFinish).scale.y=.46
}

const fit:Fit={top:lugTop,startY:23.2,startZ:2.1,width:20.9,claspWidth:16}
export function submariner(a:number,b:number,hasDate:boolean){
 const root=new T.Group()
 housing(root,10.5,false)
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,oysterlock(false)))
 bezel(root)
 dialAssembly(root,hasDate?'date':'noDate')
 return root
}

// Keep the 40 mm head independent of the bracelet and its wrist curve.
export function gmtMaster(a:number,b:number,kind:GMT){
 const root=new T.Group(),head=groupAt(root)
 const scale=40/40.48,height=12/12.33,gold=kind==='chnr'
 head.scale.set(scale,scale,height)
 housing(head,10.05/scale,gold)
 bezel(head,kind)
 dialAssembly(head,kind)
 const gmtFit:Fit={...fit,top:y=>lugTop(y/scale)*height,startY:22.95,startZ:2,width:20,centre:gold?'everose':'steel'}
 fitBand(root,a,b,(band,a,b)=>kind==='blro'||kind==='grnr'
  ? jubilee(band,a,b,gmtFit,oysterlock(true))
  : oyster(band,a,b,gmtFit,oysterlock(true),true))
 return root
}
