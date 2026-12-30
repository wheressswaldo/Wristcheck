import * as T from 'three'
import {jubilee,oyster} from '../bracelet-styles.ts'
import {oysterlock} from '../clasp.ts'
import type {Fit} from '../bracelet-styles.ts'
import {buildLugs,squareGuard,traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {narrowDigit,wideNumber} from '../bezel-type.ts'
import {around,discRecess,engravedInsert,plainRecess} from '../engraving.ts'
import type {Recess} from '../engraving.ts'
import {box,chamfered,coin,flutes,grid,groupAt,handAt,polar as basePolar,put,slab,tau,wire as baseWire} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,adaptLight,canvasTex as map,sharedStd} from '../materials.ts'
import {polishedCeramic,metal} from '../metal.ts'
import {appliedCoronet,coronet,cyclops,dateLens,gasket,rolexRehaut,wordmarkAt} from '../brands/rolex.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,sqrt}=Math
const polar=(profile:Pair[],flutes=0,depth=0)=>basePolar(profile,flutes,depth,flutes?flutes*24:512,.86)

const {steel:mirror,steelHand,crystal,chromalight:snow,darkVoid:dark}=MAT
const machined=metal('steel','soft'),black=polishedCeramic(0x030304)
const rose=metal('everose','polish'),roseHand=metal('everose','hand')
// What the coating leaves in the numerals of a ceramic insert.
const platinumFill=metal('platinum','sputtered'),roseFill=metal('everose','sputtered')
const rosePrint=sharedStd({color:0xffd1b8,metalness:.31,roughness:.42,emissive:0x6b3825})
function arrow(color:number,emissive:number){
 return sharedStd({color,metalness:.38,roughness:.23,emissive})
}
// The lower half of the 24-hour insert covers daylight hours, 06 to 18.
const gmtFinishes={
 blnr:{insert:polishedCeramic(0x00346f,0x050506),arrow:arrow(0x0057cf,0x001763),text:'#f6f6f6'},
 blro:{insert:polishedCeramic(0xac2036,0x242b65),arrow:arrow(0xe31228,0x630409),text:'#f6f6f6'},
 chnr:{insert:polishedCeramic(0x5d2513,0x050506),arrow:rosePrint,text:'#f2b793'},
 grnr:{insert:polishedCeramic(0x59595a,0x050506),arrow:arrow(0x00934b,0x003718),text:'#00aa58'}
}
type GMT=keyof typeof gmtFinishes
const print=sharedStd({color:0xc3c6c8,metalness:.27,roughness:.49,envMapIntensity:.93,emissive:0x474b50})
// Keep specular reflections on the sapphire. The print only receives diffuse light.
type Dial='date'|'noDate'|GMT
function makeDial(kind:Dial){
 const hasDate=kind!=='noDate',gmt=kind!=='date'&&kind!=='noDate'
 const m=adaptLight(new T.MeshLambertMaterial({color:0xf2fbff,map:map(3072,3072,c=>{
 c.translate(1536,1536);c.scale(100,100)
 const gradient=c.createRadialGradient(-6,-8,0,0,0,15)
 gradient.addColorStop(0,'#15161a');gradient.addColorStop(1,'#020305')
 c.fillStyle=gradient;c.fillRect(-16,-16,32,32)
 c.fillStyle='#f6f6f6'
 for(let i=0;i<60;i++){
  if(i<28||i>32)c.fillRect(i%5?-.05:-.09,i%5?-13.38:-13.45,i%5?.1:.18,i%5?.64:.67)
  c.rotate(pi/30)
 }
 // Measured over the strokes on the maker's pictures of both dials.
 const line=(text:string,y:number,w:number,h:number,weight:number,x=0,slant=0)=>{
  const stroke=h*weight/(100+weight)
  inscription(c,text,y,w-stroke,h-stroke,weight,x,slant)
 }
 if(gmt){
  coronet(c,0,-6.17,1.098)
  wordmarkAt(c,-4.41,6.98,1.07)
  line('OYSTER PERPETUAL DATE',-3.27,12.29,.62,16)
  c.fillStyle=gmtFinishes[kind].text
  line('GMT-MASTER',4.24,6.2,.67,17,-.45)
  signature(c,'II',3.26,4.24,.6,.6,2)
  c.fillStyle='#f6f6f6'
  line('SUPERLATIVE CHRONOMETER',5.3,8.75,.58,18)
  line('OFFICIALLY CERTIFIED',6.1,6.74,.58,18)
 }else{
  coronet(c,0,-6.09,1.075)
  wordmarkAt(c,-4.35,6.85,1.05)
  line(hasDate?'OYSTER PERPETUAL DATE':'OYSTER PERPETUAL',-3.23,hasDate?12.04:9.2,.62,16)
  line('SUBMARINER',3.8,7.5,.73,20)
  line('1000',4.91,2.32,.65,15,-2.29)
  line('ft',4.95,.66,.82,12,-.68,.2)
  line('=',4.91,.35,.42,20,.2)
  line('300',4.91,1.9,.65,15,1.73)
  line('m',4.95,.72,.52,16,3.1,.2)
  line('SUPERLATIVE CHRONOMETER',5.86,9.43,.61,17)
  line('OFFICIALLY CERTIFIED',6.76,7.26,.61,17)
 }
 coronet(c,0,13.02,.31)
 for(const side of [-1,1]){
  c.save();c.rotate(-side*.124);line(side<0?'SWISS':'MADE',13.09,1.9,.46,18);c.restore()
  // The marks beside 6 o'clock are cut short above the letters.
  for(const i of [1,2]){c.save();c.rotate(side*i*pi/30);c.fillRect(-.05,12.68,.1,.2);c.restore()}
 }
})}))
 m.userData.shared=true
 return m
}
const dials=new Map<Dial,T.MeshLambertMaterial>()
let lens:T.ShaderMaterial|undefined
const getLens=()=>lens??=dateLens(0x15161a)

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
 put(p,polar([[13.6,0],[14.3,2.34]]),rolexRehaut())
 put(p,polar([[14.3,2.34],[14.35,2.42],[14.62,2.44],[14.67,2.34],[14.94,2.38]]),gasket)
 for(let i=0;i<12;i++){
  if(i===3&&hasDate)continue
  const marker=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(marker,[[-1.66,12.31],[1.66,12.31],[0,8.2]],handMetal,.04,.4,.08)
   slab(marker,[[-1.38,12.08],[1.38,12.08],[0,8.66]],snow,.47,.045)
  }else if(i%3===0){
   chamfered(marker,handMetal,10.4,1.62,4.1,.53,.13)
   box(marker,snow,0,10.4,.5,1.24,3.76,.09)
  }else{
   coin(marker,handMetal,1.22,.02,.42,0,11.09)
   wire(marker,1.13,.095,.44,0,11.09,handMetal)
   coin(marker,snow,1.05,.44,.07,0,11.09).receiveShadow=true
  }
 }
 const hour=handAt(p,'hour',.84,54.8*pi/180)
 const eye=4.93
 slab(hour,[[-.55,-.4],[-.6,6.1],[-.72,6.45],[0,7.98],[.72,6.45],[.6,6.1],[.55,-.4]],handMetal,0,.12,.055)
 box(hour,snow,0,2.38,.195,.83,3,.045,.012)
 slab(hour,[[-.36,6.45],[0,7.4],[.36,6.45]],snow,.14,.02)
 coin(hour,handMetal,1.54,.03,.15,0,eye)
 wire(hour,1.45,.09,.17,0,eye,handMetal)
 coin(hour,snow,1.32,.18,.035,0,eye)
 for(let i=0;i<3;i++){
  const a=i*tau/3
  box(hour,handMetal,.68*sin(a),eye+.68*cos(a),.24,.17,1.42,.07).rotation.z=-a
 }
 // Home time 09:10 on the 24-hour scale, local time 10:10.
 const gmt=kind!=='noDate'&&kind!=='date'
 if(gmt){
  const arrow=gmtFinishes[kind].arrow
  const hand=handAt(p,'gmt',1.21,-(9+10/60)*tau/24)
  box(hand,arrow,0,5.16,.04,.32,10.42,.08,.02)
  slab(hand,[[-1.4,10.06],[1.4,10.06],[0,12.98]],handMetal,0,.08,.026)
  slab(hand,[[-.98,10.32],[.98,10.32],[0,12.36]],snow,.09,.025,.009)
 }
 const minute=handAt(p,'minute',gmt?1.49:1.32,-62.7*pi/180)
 slab(minute,[[-.26,-.56],[-.26,1.52],[-.59,1.98],[-.59,10.35],[0,12.42],[.59,10.35],[.59,1.98],[.26,1.52],[.26,-.56]],handMetal,0,.12,.055)
 box(minute,snow,0,5.94,.16,.84,7.95,.055)
 const seconds=handAt(p,'seconds',1.95,gmt?2.30:hasDate?1.39:-1.31)
 box(seconds,handMetal,0,4.42,0,.135,17,.12)
 box(seconds,kind==='chnr'?rosePrint:print,0,4.42,.066,.075,17,.019)
 coin(seconds,handMetal,.51,0,.16,0,-4.52)
 coin(seconds,snow,.63,.02,.11,0,7.27)
 wire(seconds,.689,.084,.126,0,7.27,handMetal)
 coin(p,handMetal,1.02,.61,1.01)
 coin(p,handMetal,.83,1.65,.48);wire(p,.76,.073,2.14,0,0,handMetal)
 coin(p,dark,.24,2.15,.08);wire(p,.22,.05,2.24)
 // One continuous sapphire edge, with a narrow dark seat below the bevel.
 put(p,polar([[14.91,2.56],[14.91,3.19],[14.90,3.24],[14.78,3.37],[14.73,3.39],[14.65,3.39],[0,3.39]]),crystal).renderOrder=1
 if(!hasDate)return
 const lens=cyclops(p,9.2,3.41,getLens())
 // Undo the 40 mm GMT head scale so every Rolex shares the exact same 2.5x Cyclops size.
 if(gmt)lens.scale.set(40.48/40,40.48/40,12.33/12)
}

function scallopedRim(p:T.Object3D,edge:T.Material){
 // Intersect a turned shoulder with vertical cylindrical cutter profiles.
 // Split the ruled surfaces to keep the edges of the cuts crisp.
 const profile:Pair[]=[[19.28,8.49],[20.19,8.76],[20.24,8.85],[20.24,9.98],[20.16,10.14],[19.46,10.76],[19.31,10.8]]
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
 put(p,polar([[18.3,8.13],[19.67,8.15],[19.67,8.55],[18.9,8.62]]),dark)
 scallopedRim(p,gold?rose:mirror)
 put(p,polar([[19.37,10.04],[19.45,10.71],[19.36,10.86],[19.02,10.95],[18.99,10.9]]),gold?rose:mirror)
 const insert=gmt?gmtFinishes[gmt].insert:black
 put(p,polar([[15.47,11.66],[15.39,11.56]]),insert)
 put(p,polar([[15.5,11.62],[15.44,11.7],[15.36,11.7],[15.3,11.62],[15.1,11.4],[14.92,11.3]]),machined)
 // Radii and spacing are measured on the maker's pictures.
 const recesses:Recess[]=[]
 const cut=(turns:number,radius:number,marks:Recess[],upright=false)=>recesses.push(...marks.map(mark=>around(mark,radius,turns*tau,upright)))
 if(gmt)for(let hour=0;hour<24;hour++){
  if(!hour)cut(0,17.3,[plainRecess([[-2.66,1.28],[2.66,1.28],[0,-1.32]])])
  else if(hour%2)cut(hour/24,16.62,[discRecess(.52)])
  else cut(hour/24,17.3,wideNumber(String(hour),({14:43,20:37,22:43} as Record<number,number>)[hour]??53,1.012))
 }else for(let i=0;i<60;i++){
  if(i>15&&i%5)continue
  const half=i%5?.25:.5,[from,to]=i%5?[-1.34,-.13]:[-1.35,1.4]
  if(!i)cut(0,17.25,[plainRecess([[-2.19,1.49],[2.19,1.49],[0,-1.5]])])
  else if(i%10)cut(i/60,17.25,[plainRecess([[-half,from],[half,from],[half,to],[-half,to]])],true)
  else{
   const [first,zero]={10:[-1.01,.385],20:[-.995,.975],30:[-1.01,.97],40:[-.97,1.05],50:[-1.025,1.025]}[i as 10]
   cut(i/60,17.25,[...narrowDigit(String(i/10),first),...narrowDigit('0',zero)],true)
  }
 }
 // The face of the insert is a flat cone: a reflection lies evenly across it and changes around the ring.
 engravedInsert(p,[[15.47,11.66],[19,10.93]],recesses,insert,gold?roseFill:platinumFill,{depth:.18,draft:.04})
 if(gmt)return
 const pip=groupAt(p,0,17.37,11.27)
 pip.rotation.x=-.204
 coin(pip,mirror,1.14,-.1,.4,0,.38)
 wire(pip,1.025,.097,.34,0,.38)
 put(pip,new T.SphereGeometry(.936,64,32),snow,0,.38,.33).scale.z=.24
}

// Broad, convex lugs taper to the spring bar. The guards grow out of the case
// line beside the crown and sweep back into it, as one surface with the lug.
const lugTop=(y:number)=>8.02-.0083*Math.max(0,y-4)**2
const side=traced([[0,19.72],[2,19.68],[4,19.45],[6,19.1],[8,18.57],[10,17.87],[12,17.15],[14,16.43],[16,15.71],[18,14.99],[20,14.28],[22,13.6]])
function housing(p:T.Group,lugInner:number,gold:boolean){
 put(p,polar([[.01,0],[13,0],[15.4,1.25],[16,2.1],[18.7,2.7],[19.2,3.1],[19.4,5.3],[19.35,7.6],[19.1,8.18],[.01,8.18]]),mirror)
 buildLugs(p,{
  inner:lugInner,length:24,clip:19.1,edge:side,
  top:lugTop,bottom:y=>2.92-.009*Math.max(0,y-3)**2,
  guard:squareGuard(side,21.93,3.72,6.7,9.6),
  fall:.27,belly:.12,face:MAT.steelSatin,flank:mirror
 })
 // Triplock crown: flutes that stop short of a plain rounded cap.
 const shine=gold?rose:mirror
 const crown=groupAt(p,19.1,0,5.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[3.05,0],[3.05,1.4]]),shine)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.34,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(3.2,1.3,-.14),rib(3.41,1.56,-.24),rib(3.41,4,.24),rib(3.2,4.2,.14)],shine)
 put(crown,polar([[3.02,4.05],[3.05,4.4],[2.96,4.78],[2.72,5],[2.4,5.06],[0,5.06]]),shine)
 const emblem=groupAt(crown,0,.32,5.02)
 appliedCoronet(emblem,1.45,shine)
 for(let i=-1;i<=1;i++)coin(crown,shine,.16,5.02,.13,i*.62,-1.78-(i?0:.1))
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
  ? jubilee(band,a,b,{...gmtFit,startY:21,startZ:3.1},oysterlock(true))
  : oyster(band,a,b,gmtFit,oysterlock(true),true))
 return root
}

export const models:Models={
 'rolex-submariner-date':(a,b)=>submariner(a,b,true),
 'rolex-submariner':(a,b)=>submariner(a,b,false),
 'rolex-gmt-batman':(a,b)=>gmtMaster(a,b,'blnr'),
 'rolex-gmt-pepsi':(a,b)=>gmtMaster(a,b,'blro'),
 'rolex-gmt-root-beer':(a,b)=>gmtMaster(a,b,'chnr'),
 'rolex-gmt-bruce-wayne':(a,b)=>gmtMaster(a,b,'grnr')
}
