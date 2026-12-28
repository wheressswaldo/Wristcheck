import * as T from 'three'
import {buildBracelet} from '../bracelet.ts'
import {jubilee,oyster} from '../bracelet-styles.ts'
import {fold,oysterlock} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {BandPath} from '../links.ts'
import type {Fit} from '../bracelet-styles.ts'
import {buildLugs,squareGuard,traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {narrowDigit,wideNumber} from '../bezel-type.ts'
import {around,discRecess,engravedInsert,plainRecess} from '../engraving.ts'
import type {Recess} from '../engraving.ts'
import {box,chamfered,coin,facing,flutes,grid,groupAt,handAt,mirror as reflect,pierced,polar as basePolar,put,shapeWithHoles,slab,tau,wire as baseWire} from '../geometry.ts'
import type {Pair,Surface} from '../geometry.ts'
import {MAT,adaptLight,canvasTex as map,dialCanvas,once,sharedStd} from '../materials.ts'
import {dial16610,digits16610} from '../print/submariner-16610-print.ts'
import {ceramic,metal} from '../metal.ts'
import {appliedCoronet,coronet,cyclops,dateLens,gasket,rolexRehaut,wordmarkAt} from '../brands/rolex.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,sqrt}=Math
const polar=(profile:Pair[],flutes=0,depth=0)=>basePolar(profile,flutes,depth,flutes?flutes*24:512,.86)

const {steel:mirror,steelHand,crystal,chromalight:snow,darkVoid:dark}=MAT
const machined=metal('steel','soft'),black=ceramic(0x030304)
const rose=metal('everose','polish'),roseHand=metal('everose','hand')
// What the coating leaves in the numerals of a ceramic insert.
const platinumFill=metal('platinum','coated'),roseFill=metal('everose','coated')
const rosePrint=sharedStd({color:0xffd1b8,metalness:.31,roughness:.42,emissive:0x6b3825})
function arrow(color:number,emissive:number){
 return sharedStd({color,metalness:.38,roughness:.23,emissive})
}
// The lower half of the 24-hour insert covers daylight hours, 06 to 18.
const gmtFinishes={
 blnr:{insert:ceramic(0x00346f,0x050506),arrow:arrow(0x0057cf,0x001763),text:'#f6f6f6'},
 blro:{insert:ceramic(0xac2036,0x242b65),arrow:arrow(0xe31228,0x630409),text:'#f6f6f6'},
 chnr:{insert:ceramic(0x5d2513,0x050506),arrow:rosePrint,text:'#f2b793'},
 grnr:{insert:ceramic(0x59595a,0x050506),arrow:arrow(0x00934b,0x003718),text:'#00aa58'}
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
 finishDial(p,kind,handMetal,gmt?2.30:hasDate?1.39:-1.31)
}

function finishDial(p:T.Group,kind:Dial|'16610',handMetal:T.Material,angle:number){
 const classic=kind==='16610'
 const seconds=handAt(p,'seconds',1.95,angle)
 box(seconds,handMetal,0,4.42,0,.135,17,.12)
 box(seconds,kind==='chnr'?rosePrint:print,0,4.42,.066,.075,17,.019)
 coin(seconds,handMetal,.51,0,.16,0,-4.52)
 const eye=classic?7.07:7.27
 coin(seconds,classic?MAT.whiteLume:snow,.63,.02,.11,0,eye)
 wire(seconds,.689,.084,.126,0,eye,handMetal)
 coin(p,handMetal,1.02,.61,1.01)
 coin(p,handMetal,.83,1.65,.48);wire(p,.76,.073,2.14,0,0,handMetal)
 coin(p,dark,.24,2.15,.08);wire(p,.22,.05,2.24)
 // One continuous sapphire edge, with a narrow dark seat below the bevel.
 put(p,polar([[14.91,2.56],[14.91,3.19],[14.90,3.24],[14.78,3.37],[14.73,3.39],[14.65,3.39],[0,3.39]]),crystal).renderOrder=1
 if(kind==='noDate')return
 const lens=cyclops(p,9.2,3.41,getLens())
 // Undo the 40 mm GMT head scale so every Rolex shares the exact same 2.5x Cyclops size.
 if(kind!=='date'&&!classic)lens.scale.set(40.48/40,40.48/40,12.33/12)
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
 engravedInsert(p,[[15.47,11.66],[19,10.93]],recesses,insert,gold?roseFill:platinumFill)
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
 triplock(p,gold?rose:mirror,19.1,5.48)
}

// Triplock crown: flutes that stop short of a plain rounded cap.
function triplock(p:T.Group,shine:T.Material,x:number,z:number){
 const crown=groupAt(p,x,0,z)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[3.05,0],[3.05,1.4]]),shine)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.34,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(3.2,1.3,-.14),rib(3.41,1.56,-.24),rib(3.41,4,.24),rib(3.2,4.2,.14)],shine)
 put(crown,polar([[3.02,4.05],[3.05,4.4],[2.96,4.78],[2.72,5],[2.4,5.06],[0,5.06]]),shine)
 const emblem=groupAt(crown,0,.32,5.02)
 appliedCoronet(emblem,1.45,shine)
 for(let i=-1;i<=1;i++)coin(crown,shine,.16,5.02,.13,i*.62,-1.78-(i?0:.1))
}

// 2001 Submariner Date. Both walls of each lug are pierced on the spring-bar axis.
const classicTop=traced([[0,8.7],[7,8.68],[12,8.18],[16,7.38],[19,6.48],[21,5.68],[22.3,4.98],[23.2,3.95],[23.75,2.6]])
const classicEdge=traced([[0,19.29],[4,18.97],[8,17.78],[12,16.06],[16,14.46],[20,13.05],[22,12.35],[23.4,11.87],[23.75,11.48]])
const under=(y:number)=>3.55-.008*Math.max(0,y-4)**2
const guard16610=traced([[3.55,0],[3.75,1.92],[4.03,2.56],[4.48,2.62],[5,2.18],[6,1.18],[7,.45],[8.45,0]])
const hole={p:21.55,q:2.96,r:.62}
function case16610(p:T.Group){
 // Brushed disc, polished sloping shoulder and the fine wrench teeth of the screw back.
 put(p,polar([[10.74,0],[0,0]]),MAT.steelSatin).rotation.z=pi/3
 put(p,polar([[14.06,1.9],[13.71,1.74],[10.91,.03],[10.73,0]]),mirror)
 put(p,basePolar([[14.44,2.62],[14.44,1.95],[14.23,1.79],[13.64,1.75]],144,.21,1152),machined)
 put(p,polar([[0,8.76],[18.57,8.76],[18.88,8.48],[18.88,3.72],[18.45,3.3],[17.9,3.16]]),mirror)
 put(p,polar([[17.9,3.16],[17.76,2.97],[15.1,2.63],[14.25,2.55],[14.25,2.14]]),MAT.steelSatin)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const wing=(y:number)=>sx>0&&y>3.55&&y<8.45?guard16610(y):0
  const inner=(y:number)=>sqrt(Math.max(10.03**2,18.55**2-y*y))
  const edge=(y:number)=>classicEdge(y)+wing(y)
  const top=(y:number)=>classicTop(y)-.38*wing(y)-.15
  const bottom=(y:number)=>under(y)+.22*wing(y)
  const flank:Surface=(y,z)=>[sx*(edge(y)+(.07+.14*wing(y))*sin(pi*(z-bottom(y))/(top(y)-bottom(y)))),sy*y,z]
  const pocket:Surface=(y,z)=>[sx*inner(y),sy*y,z]
  for(const g of pierced(flank,[0,23.75],[bottom,top],hole,.15))put(p,facing(g,[sx,0,0]),mirror)
  for(const g of pierced(pocket,[0,23.75],[under,classicTop],hole,.19))put(p,facing(g,[-sx,0,0]),mirror)
  // Follow the same section spacing as the pierced flank across the guard.
  const strip=(surface:Surface)=>{
   const end=hole.p-hole.r,steps=Math.ceil(end/.15)
   return grid(8,steps+24,(u,v)=>{
    const row=v*(steps+24)
    return surface(u,row<steps?end*row/steps:end+(23.75-end)*(row-steps)/24)
   })
  }
  const {lerp}=T.MathUtils
  const grain=sx*sy*.73
  const deck=strip((u,y)=>[sx*lerp(inner(y),edge(y)-.19,u),sy*y,classicTop(y)-.38*wing(y)*u*u])
  put(p,deck.rotateZ(-grain),MAT.steelSatin).rotation.z=grain
  put(p,strip((u,y)=>[sx*(edge(y)-.19*u),sy*y,top(y)+.15*u]),mirror)
  put(p,strip((u,y)=>[sx*lerp(inner(y),edge(y),u),sy*y,under(y)+.22*wing(y)*u*u]),MAT.steelSatin)
  const end=23.75
  put(p,grid(12,12,(u,v)=>{
   const z=lerp(under(end),top(end),v),x=lerp(inner(end),Math.abs(flank(end,z)[0]),u)
   return [sx*x,sy*end,z+v*.15*Math.min(1,(edge(end)-x)/.19)]
  }),mirror)
  put(p,grid(96,1,(u,v)=>{
   const y=hole.p+hole.r*cos(tau*u),z=hole.q+hole.r*sin(tau*u)
   return [lerp(pocket(y,z)[0],flank(y,z)[0],v),sy*y,z]
  }),metal('steel','frosted'))
  const pin=groupAt(p,sx*9.98,sy*hole.p,hole.q)
  pin.rotation.y=sx*pi/2
  coin(pin,machined,.54,0,1.79)
  coin(pin,mirror,.47,1.79,.05)
 }
 triplock(p,mirror,18.72,6.08)
}

// Silver paint lies flush with the sloping anodized insert. Only the pearl stands proud.
const aluminum=once(()=>sharedStd({roughness:.38,metalness:.24,envMapIntensity:.5,map:dialCanvas(3072,19,c=>{
 c.fillStyle='#101115';c.fillRect(-19,-19,38,38)
 c.fillStyle='#f3f2ee'
 c.beginPath();c.moveTo(-2.12,-18.78);c.lineTo(2.12,-18.78);c.lineTo(0,-15.66);c.fill()
 for(let i=1;i<60;i++){
  c.rotate(pi/30)
  if(i%5){
   if(i<15)c.fillRect(-.22,-17.38,.44,1.39)
  }else if(i%10)c.fillRect(-.54,-18.68,1.08,2.75)
  else{
   const digit=i/10,gap=digit===1?.66:digit===4?.99:.93
   for(const side of [-1,1]){
    c.save();c.translate(side*gap-(digit===1?.26:0),-17.31)
    c.fill(new Path2D(digits16610[side<0?digit:0]),'evenodd')
    c.restore()
   }
  }
 }
})}))
function bezel16610(root:T.Group){
 const p=groupAt(root,0,0,.67)
 put(p,polar([[18.25,8.06],[19.12,8.12],[19.12,8.46],[18.68,8.69]]),machined)
 const rim=groupAt(p)
 rim.scale.set(20/20.24,20/20.24,1)
 scallopedRim(rim,mirror)
 put(p,polar([[19.16,10.26],[19.24,10.76],[19.18,10.86],[18.98,10.93],[18.93,10.85]]),mirror)
 const ring=polar([[15.48,11.62],[19,10.91]]),{position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/38,.5+position.getY(i)/38)
 put(p,ring,aluminum())
 put(p,polar([[14.9,11.22],[15.18,11.54],[15.39,11.66],[15.5,11.63],[15.5,11.48]]),machined)
 const pip=groupAt(p,0,17.54,11.19)
 pip.rotation.x=-.2
 coin(pip,mirror,1.22,-.02,.32)
 wire(pip,1.11,.105,.3)
 put(pip,new T.SphereGeometry(1.02,64,32),MAT.whiteLume,0,0,.31).scale.z=.24
}

const face16610=once(()=>{
 const dial=adaptLight(new T.MeshLambertMaterial({map:dialCanvas(3072,14,c=>{
  c.fillStyle='#0b0b0c';c.fillRect(-14,-14,28,28)
  c.fillStyle='#faf9f7'
  for(let i=0;i<60;i++){
   const w=i%5?.084:.214
   c.fillRect(-w/2,-13.37,w,Math.abs(i-30)<=2?.35:.67)
   c.rotate(pi/30)
  }
  c.fill(new Path2D(dial16610),'evenodd')
  wordmarkAt(c,-4.34,7.14,1.06)
  inscription(c,'OYSTER PERPETUAL DATE',-3.26,11.05,.49,18)
 })}))
 dial.userData.shared=true
 return dial
})
function dialAssembly16610(root:T.Group){
 const p=groupAt(root,0,0,9.61),gold=metal('whiteGold','hand'),lume=MAT.whiteLume
 put(p,new T.CircleGeometry(14,384),face16610())
 put(p,polar([[13.47,0],[14.34,2.35]]),machined)
 put(p,polar([[14.34,2.35],[14.43,2.42],[14.78,2.44],[14.93,2.38]]),gasket)
 for(let i=0;i<12;i++){
  if(i===3)continue
  const m=groupAt(p,0,0,0,-i*pi/6)
  if(!i){
   slab(m,[[-1.46,12.05],[1.46,12.05],[0,8.12]],gold,.04,.31,.045)
   slab(m,[[-1.19,11.85],[1.19,11.85],[0,8.69]],lume,.4,.04)
  }else if(i%3===0){
   chamfered(m,gold,10.34,1.32,3.49,.41,.09)
   box(m,lume,0,10.34,.42,.94,3.08,.07)
  }else{
   coin(m,gold,1,.03,.31,0,11.06)
   wire(m,.92,.08,.34,0,11.06,gold)
   coin(m,lume,.83,.34,.065,0,11.06)
  }
 }
 const hour=handAt(p,'hour',.84,55*pi/180),eye=4.59
 const stem=reflect([[.24,.97],[.24,3.27]]),tip:Pair[]=[[-.27,5.96],[.27,5.96],[0,6.86]]
 put(hour,shapeWithHoles(reflect([[.43,-.3],[.45,3.5],[.72,5.67],[0,7.72]]),[stem,tip],.12,.025),gold)
 slab(hour,stem,lume,.025,.115,.01)
 slab(hour,tip,lume,.025,.115,.01)
 coin(hour,gold,1.43,0,.15,0,eye)
 wire(hour,1.34,.09,.15,0,eye,gold)
 coin(hour,lume,1.21,.16,.055,0,eye)
 for(let i=0;i<3;i++){
  const a=tau*i/3+pi/3
  box(hour,gold,.62*sin(a),eye+.62*cos(a),.24,.21,1.31,.065).rotation.z=-a
 }
 const minute=handAt(p,'minute',1.32,-62.5*pi/180)
 const slot=reflect([[.215,1.87],[.215,9.42]])
 put(minute,shapeWithHoles(reflect([[.23,-.45],[.23,1.3],[.47,1.72],[.47,9.73],[0,12.11]]),[slot],.13,.03),gold)
 slab(minute,slot,lume,.04,.105,.01)
 finishDial(p,'16610',gold,1.59)
}

// The 93250's stamped cover mimics staggered Oyster links. Its coronet stays
// on the cover when the two-panel safety catch flips open.
const fliplock:ClaspStyle={half:19.3,build(space){
 const end=20,joint=10,w=space.width/2+.54,c=4.58,{top,low}=space
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 const lock=space.piece('clasp-lock',6,end,top,1.9)
 const face=MAT.steelSatin,edge=mirror
 cover.tile({x:[-w,w],s:[-end,end-1],top:top+.12,low:low+.35,face,edge})
 for(const side of [-1,1]){
  const x:Pair=side<0?[-w,-c]:[c,w]
  for(const [a,b] of [[-end,-10.6],[-10.6,-.3],[-.3,joint]]){
   cover.tile({x,s:[a,b-.06],top:top+.36,low:top,face,edge,bevel:.1})
  }
  lock.tile({x:side<0?[-w-.45,-w+.12]:[w-.12,w+.45],s:[joint,end],top:top+.54,low:low+.45,face,edge})
  // Adjustment holes and hinge pins on the sides of the pressed shell.
  for(const s of [-14,-10.8,-7.6,-4.4,4.7,8.2,11.8,18.6]){
   const catchPin=s>joint,piece=catchPin?lock:cover
   const point=(r:number,h:number,u:number)=>{
    const p=space.surface(s+r*cos(u*tau),.37+r*sin(u*tau))
    return [side*(w+(catchPin?.45:0)+h),p.y,p.z,p.upY,p.upZ]
   }
   piece.links.sheet(mirror,32,1,(u,v)=>point(.45+.15*v,.07-.08*v,u))
   piece.links.sheet(catchPin||s===-14?machined:dark,32,1,(u,v)=>point(.46*v,.045,u))
  }
 }
 for(const [a,b] of [[-end,-12],[-12,-2.6],[-2.6,7],[7,joint]]){
  cover.tile({x:[-c,c],s:[a,b-.06],top:top+.5,low:top,face,edge,bevel:.12})
 }
 appliedCoronet(cover.mount(2.45,top+.46),2.18,mirror)
 cover.done()
 for(const [a,b] of [[joint,15],[15,end]]){
  for(const x of [[-w,-c],[-c,c],[c,w]] as Pair[]){
   lock.tile({x,s:[a,b-.05],top:top+.54,low:top+.17,face,edge,bevel:.12})
  }
 }
 lock.tile({x:[-3.85,3.85],s:[end-.5,x=>end+1.1-.065*x*x],top:top+.42,low:top-.1,face,edge,bevel:.18})
 lock.done()
 fold(space,[8.5,1.3],[-18,.9],[18,.5])
}}

// On the 93250 only the outer rows taper. The centre links stay 8.8 mm wide.
function oyster93250(band:T.Group,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,22.8,2.32,1.95))
 const face=MAT.steelSatin,edge=mirror,from=15.85,flange=17.98
 buildBracelet(band,{
  path,pitch:10.4,thick:3.3,arch:.38,roll:.7,taper:16/20,core:4.4,
  columns:[
   {x:-7.2,width:5.6,face,edge,side:edge},
   {x:0,width:8.8,face,edge,phase:.32,lift:.06},
   {x:7.2,width:5.6,face,edge,side:edge}
  ],
  endLink:{from,top:y=>classicTop(y)-.14,bend:19.4},clasp:fliplock
 })
 // Let the tops tuck under the bezel, but stop the lower edge at the back flange.
 // Both halves share these meshes.
 for(const link of band.getObjectByName('band-12')!.children){
  if(!(link instanceof T.Mesh))continue
  const {position,station}=link.geometry.attributes
  for(let i=0;i<position.count;i++){
   if(station.getX(i)===0&&position.getY(i)<from+.25&&position.getZ(i)<4)position.setY(i,flange)
  }
 }
 // The brushed undersides follow the flange. A spring bar shows through each U-shaped slot.
 const {y,z}=path.above(0,-1.65),to=y-.16,slot=to-1.27
 const arc=(start:number,end:number):Pair[]=>Array.from({length:21},(_,i)=>{
  const x=T.MathUtils.lerp(start,end,i/20)
  return [x,Math.max(from,sqrt(flange*flange-x*x))]
 })
 const side:Pair[]=[...arc(4.44,9.85),[9.85,slot-.66],[8.22,slot-.66]]
 for(let i=1;i<=16;i++)side.push([8.22-.66*sin(pi*i/16),slot-.66*cos(pi*i/16)])
 side.push([9.85,slot+.66],[9.85,to],[4.44,to])
 const centre:Pair[]=[...arc(-4.33,4.33),[4.33,to],[-4.33,to]]
 const height=(v:number)=>z+2*(y-v)/(y-flange)-.13
 for(const name of ['band-12','band-6']){
  const half=band.getObjectByName(name)!
  for(const points of [side,side.map(([x,y]):Pair=>[-x,y]),centre]){
   const plate=shapeWithHoles(points,[],.22,.027)
   const {position}=plate.attributes
   for(let i=0;i<position.count;i++){
    position.setZ(i,position.getZ(i)+height(position.getY(i)))
   }
   plate.computeVertexNormals()
   plate.setAttribute('station',new T.BufferAttribute(new Float32Array(position.count),1))
   put(half,plate,face)
  }
  for(const sign of [-1,1]){
   const pin=new T.CylinderGeometry(.49,.49,2.18,32).rotateZ(pi/2).translate(sign*8.9,slot,height(slot)+.44)
   pin.setAttribute('station',new T.BufferAttribute(new Float32Array(pin.attributes.position.count),1))
   put(half,pin,mirror)
  }
 }
}

const fit:Fit={top:lugTop,startY:23.2,startZ:2.1,width:20.9,claspWidth:16}
export function submariner(a:number,b:number,kind:'date'|'noDate'|'16610'){
 const root=new T.Group()
 const classic=kind==='16610'
 if(classic){
  case16610(root)
  bezel16610(root)
  dialAssembly16610(root)
 }else{
  housing(root,10.5,false)
  bezel(root)
  dialAssembly(root,kind)
 }
 fitBand(root,a,b,classic?oyster93250:(band,a,b)=>oyster(band,a,b,fit,oysterlock(false)))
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
 'rolex-submariner-date':(a,b)=>submariner(a,b,'date'),
 'rolex-submariner':(a,b)=>submariner(a,b,'noDate'),
 'rolex-submariner-16610':(a,b)=>submariner(a,b,'16610'),
 'rolex-gmt-batman':(a,b)=>gmtMaster(a,b,'blnr'),
 'rolex-gmt-pepsi':(a,b)=>gmtMaster(a,b,'blro'),
 'rolex-gmt-root-beer':(a,b)=>gmtMaster(a,b,'chnr'),
 'rolex-gmt-bruce-wayne':(a,b)=>gmtMaster(a,b,'grnr')
}
