import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {grandSeikoFive} from '../bracelet-styles.ts'
import type {Fit} from '../bracelet-styles.ts'
import {buildLugs,traced} from '../case.ts'
import {inscription} from '../dial-print.ts'
import {pathRecess} from '../engraving.ts'
import {box,coin,facets,facing,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,needsPaint,sharedStd} from '../materials.ts'
import {fitBand} from '../wrist.ts'
import {layPattern,preparePattern} from '../patterns.ts'
import type {Models,Prepare} from '../index.ts'

const {sin,cos,sqrt,PI:pi,min,max}=Math
const {lerp,smoothstep}=T.MathUtils

// Grand Seiko Snowflake (SBGA211) and Shunbun (SBGA413). Outlines and dials are
// measured from straight photos, in millimetres. The Shunbun wears the case of
// the 62GS: two faceted rails, no bezel, and a box sapphire on a polished collar.

type Variant='snowflake'|'shunbun'

// Broad-nib cuts, pointed joins and diamond terminals of the maker's lettering.
const letters:Record<string,string>={
  G:'M83 7L69 22L42 9L31 18V79L46 88L54 84V45L42 46L53 33H87L76 44V86L42 100L9 85V30L44 0ZM27 26L18 34V71L27 77Z',
  S:'M78 2L62 20L37 11L25 22V33L75 54V78L43 100L8 91L0 97L14 78L48 90L57 80V68L7 47V24L37 0L67 9Z',
  r:'M1 42L16 30L27 40L39 29L54 39L42 53L28 45V85L36 91L22 100L7 91V48Z',
  a:'M3 49L30 29L58 40V85L65 90L52 100L40 92L25 100L3 90ZM23 43V83L37 90V49Z',
  n:'M0 42L14 30L26 39L43 29L61 41V85L69 90L55 100L41 90V48L27 42V86L33 90L20 100L7 91V49Z',
  d:'M12 5L28 0L63 37V85L67 89L39 100L5 89V50L34 31L45 36ZM25 41V83L43 92V50Z',
  e:'M5 47L35 29L61 51L26 72V83L44 90L57 80L60 84L40 100L5 89ZM26 41V65L43 55Z',
  i:'M7 12L20 1L34 12L20 24ZM0 43L17 30L29 40V83L37 89L21 100L8 91V50Z',
  k:'M6 9L28 0V64L49 29L67 40L40 60L61 86L68 85L56 100L44 94L28 69V86L34 90L19 100L6 91Z',
  o:'M5 46L34 29L62 40V85L34 100L5 89ZM26 40V82L42 91V49Z'
}
const advance=(ch:string)=>ch==='G'?88:ch==='S'?79:ch==='i'||ch===' '?38:ch==='r'?55:68
function drawSignature(c:CanvasRenderingContext2D,text:string,y:number,w:number,h:number){
 const span=[...text].reduce((sum,ch)=>sum+advance(ch),0)
 c.save(); c.translate(-w/2,y-h/2); c.scale(w/span,h/100)
 for(const ch of text){
  if(ch!==' ')c.fill(new Path2D(letters[ch]),'evenodd')
  c.translate(advance(ch),0)
 }
 c.restore()
}
/** The two capitals as a raised emblem, centred on its group. */
function emblem(parent:T.Object3D,w:number,h:number,depth:number,material:T.Material){
 const g=groupAt(parent)
 for(const [ch,x] of [['G',-83.5],['S',4.5]] as const)for(const {outline,islands} of pathRecess(letters[ch],1)){
  const at=(points:Pair[])=>points.map(([px,py])=>new T.Vector2((px+x)*w/167,(py+50)*h/100))
  const shape=new T.Shape(at(outline))
  shape.holes=islands.map(points=>new T.Path(at(points)))
  put(g,new T.ExtrudeGeometry(shape,{depth:depth-.04,bevelThickness:.04,bevelSize:.03,bevelOffset:-.03,bevelSegments:1}),material)
 }
 return g
}

const R={snowflake:16.15,shunbun:15.45}
/**
 * Power reserve, measured on the maker's front pictures: pivot, reach, inner edge of the
 * grooves, distance from the pivot to both straight walls, and the hand of a full watch.
 * The scale runs from 12 o'clock to the hand, and its lower wall lies below the hand.
 */
const RESERVE={x:-3.2,y:-5.7,r:4.9,band:3.38,wall:.57,full:99.5*pi/180}

const S=2048
const pattern=(variant:Variant)=>[variant==='shunbun'?'blossom':'snow',S,S/2/(R[variant]*1.03)] as const
const dials=new Map<Variant,T.MeshStandardMaterial>()
function dialFace(variant:Variant){
 const known=dials.get(variant)
 if(known)return known
 const pink=variant==='shunbun',radius=R[variant],k=S/2/(radius*1.03)
 const paint=(relief:boolean,print:(c:CanvasRenderingContext2D)=>void)=>canvasTex(S,S,c=>{
  c.setTransform(k,0,0,k,S/2,S/2)
  layPattern(c,pattern(variant),relief)
  c.lineCap='round'
  drawReserve(c,relief,pink)
  // Minutes: on the Shunbun they have a smooth ring of their own.
  if(pink){
   c.fillStyle=relief?'#b0b0b0':'#f7f3f3'
   c.beginPath(); c.arc(0,0,radius*1.03,0,tau); c.arc(0,0,14.68,0,tau,true); c.fill()
  }
  print(c)
 })
 const map=paint(false,c=>{
  if(pink){
   c.strokeStyle='rgba(155,142,146,.42)'; c.lineWidth=.06
   c.beginPath(); c.arc(0,0,14.68,0,tau); c.stroke()
  }
  c.fillStyle='#17181a'
  for(let i=0;i<60;i++){
   const hour=i%5===0,date=i===15
   c.save(); c.rotate(i*pi/30)
   if(pink)c.fillRect(hour?-.18:-.04,-15.27,hour?.36:.08,hour?.56:.44)
   else if(i!==30&&i)c.fillRect(date?-.24:-.1,-14.95,date?.48:.2,date?.95:.52)
   c.restore()
  }
  drawSignature(c,'Grand Seiko',-5.78,8.5,1.24)
  if(!pink)c.fillStyle='#1d2740'
  inscription(c,'SPRING DRIVE',pink?8.33:8.1,5.65,.58,18)
  c.fillStyle='#22252b'
  // The maker's marks follow the minutes, left and right of the six.
  const arc=(text:string,at:number,step:number,size:number,r:number)=>{
   for(let i=0;i<text.length;i++)if(text[i]!==' '){
    c.save(); c.rotate(-(at+i*step)/r); inscription(c,text[i],r,size*.82,size,15); c.restore()
   }
  }
  if(pink){
   arc('JAPAN',-4.55,.52,.4,14.05); arc('9R65',-1.75,.29,.25,14.05)
   arc('-0CK0',.75,.29,.25,14.05); arc('T 2',2.55,.34,.25,14.05)
  }else{
   arc('JAPAN',-3.75,.5,.34,15.45); arc('9R65-0BL0',-.85,.36,.25,15.5); arc('T 2',2.8,.36,.25,15.5)
  }
 })
 const bumpMap=paint(true,()=>{})
 bumpMap.colorSpace=T.NoColorSpace
 const material=sharedStd({map,bumpMap,bumpScale:pink?.5:.42,roughness:.5,metalness:.1,envMapIntensity:.62})
 dials.set(variant,material)
 return material
}

/** A sunken fan with a grooved rim and turned rings around the pivot. */
function drawReserve(ctx:CanvasRenderingContext2D,relief:boolean,pink:boolean){
 const {x,y,r,band,wall,full}=RESERVE,hub=.87
 // Angles run from 12 o'clock toward 9, like the rotation of the hand.
 const turn=(a:number)=>-pi/2-a
 const at=(a:number,along:number,below=0):Pair=>[-sin(a)*along-cos(a)*below,-cos(a)*along+sin(a)*below]
 const reach=Math.sqrt(r*r-wall*wall),foot=Math.sqrt(hub*hub-wall*wall),slant=Math.asin(wall/r)
 const top=at(0,reach,-wall),low=at(full,reach,wall),heel=at(full,foot,wall),neck=at(0,foot,-wall)
 const fan=new Path2D()
 fan.moveTo(...neck)
 fan.arcTo(...top,...at(.12,r),.3)
 fan.arc(0,0,r,turn(.03),turn(full+slant-.05),true)
 fan.arcTo(...low,...heel,.15)
 fan.lineTo(...heel)
 fan.arc(0,0,hub,Math.atan2(heel[1],heel[0]),Math.atan2(neck[1],neck[0]),true)
 fan.closePath()

 ctx.save(); ctx.translate(x,-y)
 ctx.save(); ctx.clip(fan)
 ctx.fillStyle=relief?'#5c5c5c':pink?'#f2e8e8':'#e8e9e9'; ctx.fillRect(-6,-6,12,12)
 ctx.lineWidth=.05
 for(let q=1;q<band;q+=.12){
  ctx.strokeStyle=relief?'rgba(200,200,200,.35)':'rgba(255,255,255,.4)'
  ctx.beginPath(); ctx.arc(0,0,q,0,tau); ctx.stroke()
 }
 const n=19,start=8*pi/180,step=4.85*pi/180
 for(let i=0;i<n;i++)for(const [from,to,tone] of [[0,.42,relief?'#383838':pink?'rgba(162,146,150,.36)':'rgba(120,124,128,.45)'],[.42,1,relief?'#c8c8c8':'rgba(255,255,255,.6)']] as const){
  const a=turn(start+(i+from)*step),b=turn(start+(i+to)*step)
  ctx.fillStyle=tone
  ctx.beginPath(); ctx.arc(0,0,r-.1,a,b,true); ctx.arc(0,0,band,b,a); ctx.fill()
 }
 ctx.restore()
 if(!relief){
  ctx.strokeStyle=pink?'rgba(145,134,138,.45)':'rgba(84,88,94,.5)'; ctx.lineWidth=.07; ctx.stroke(fan)
 }
 ctx.restore()
}

const appliedGold=sharedStd({color:0xcfa23a,roughness:.3,metalness:.55,envMapIntensity:1.2})
const appliedSilver=sharedStd({color:0xb4b7bb,roughness:.3,metalness:.55,envMapIntensity:1.1})
const dateDisc=sharedStd({map:calendarTex(256,256,{date:6},(c,roll)=>{
 c.fillStyle='#f3f4f5'; c.fillRect(0,0,256,256)
 const g=c.createLinearGradient(0,0,0,60)
 g.addColorStop(0,'rgba(0,0,0,.28)'); g.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=g; c.fillRect(0,0,256,60)
 c.fillStyle=c.strokeStyle='#14161a'
 roll('date',[0,0,256,256],(value,posed)=>{
  if(posed)inscription(c,'6',132,150,160,12,128)
  else{
   // The window is wider than high.
   c.scale(1/1.32,1);figures(c,value,{x:169,y:132,height:179,pen:20,one:190,two:272,gap:26})
  }
 })
}),roughness:.75,metalness:0,envMapIntensity:.25})

/** Diamond-cut baton: a satin table inside polished chamfers. */
function baton(holder:T.Group,start:number,end:number,innerW:number,outerW=innerW,x=0){
 const outline=(z:number,inset:number):Point[]=>[
  [x-innerW/2+inset,start+inset,z],[x+innerW/2-inset,start+inset,z],
  [x+outerW/2-inset,end-inset,z],[x-outerW/2+inset,end-inset,z]
 ]
 const foot=outline(.01,0),shoulder=outline(.42,0),table=outline(.6,.17),cuts:Point[][]=[]
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  cuts.push([foot[i],foot[j],shoulder[j],shoulder[i]],[shoulder[i],shoulder[j],table[j],table[i]])
 }
 facets(holder,cuts,MAT.steel)
 facets(holder,[table],MAT.steelSatin)
}
function buildDauphineHand(parent:T.Object3D,len:number,baseW:number,tailLen:number,height:number){
 const ridge:Point=[0,0,height], tip:Point=[0,len,.045], tail:Point=[0,-tailLen,.04]
 const cuts:Point[][]=[], edges:Point[][]=[]
 for(const side of [-1,1]){
  const corner:Point=[side*baseW*.5,0,0], shoulder:Point=[side*baseW*.41,0,.115]
  cuts.push([tail,shoulder,ridge],[ridge,shoulder,tip])
  edges.push([tail,corner,shoulder],[shoulder,corner,tip])
 }
 facets(parent,cuts,MAT.steel)
 facets(parent,edges,MAT.steel)
}

/** Sheets of one half of a case, repeated on the other three corners. */
function corners(root:T.Object3D,nx:number,ny:number,at:(u:number,v:number)=>Point,out:Point,material:T.Material){
 for(const sx of [-1,1])for(const sy of [-1,1])put(root,facing(grid(nx,ny,(u,v)=>{
  const [x,y,z]=at(u,v)
  return [sx*x,sy*y,z]
 }),[sx*out[0],sy*out[1],out[2]]),material)
}

/** The 62GS case. Each rail has a satin top and flank with a mirror chamfer between, and a cut end. */
function buildRails(root:T.Object3D){
 const satin=MAT.titaniumSatin,mirror=MAT.titanium,TURN=5.3,END=20
 const inner=(y:number)=>y<10?sqrt(17.6**2-y*y):lerp(14.48,10.6,(y-10)/(END-10))
 const outer=(y:number)=>y<TURN?19.1:lerp(19.1,12.95,(y-TURN)/(END-TURN))
 const rim=(y:number)=>y<TURN?20-.12*(y/TURN)**2:lerp(19.88,13.3,(y-TURN)/(END-TURN))
 const fall=(y:number)=>(y/END)**2
 const innerZ=(y:number)=>9.7-2.3*fall(y),outerZ=(y:number)=>8.35-1.85*fall(y),rimZ=(y:number)=>7.2-1.9*fall(y)
 const under=(y:number)=>2.8-3.4*(y/22)**2
 // Corners of the cut end: inside and outside of the top, then the lower edge.
 const a:Point=[10.6,END,innerZ(END)],b:Point=[12.95,END,outerZ(END)],c:Point=[13.3,END,rimZ(END)]
 const d:Point=[10.4,23.35,1.9],e:Point=[12.1,22.55,1.9],f:Point=[12.85,21.6,2.3]
 const mix=(p:Point,q:Point,t:number)=>p.map((v,i)=>lerp(v,q[i],t)) as Point
 const quad=(p:Point,q:Point,r:Point,s:Point,out:Point,material:T.Material,n=1)=>
  corners(root,n,n,(u,v)=>mix(mix(p,q,u),mix(s,r,u),v),out,material)
 const low=([x,y]:Point):Point=>[x,y,under(y)]
 for(const [y0,y1,n] of [[0,TURN,12],[TURN,END,48]]){
  const y=(v:number)=>lerp(y0,y1,v)
  corners(root,6,n,(u,v)=>[lerp(inner(y(v)),outer(y(v)),u),y(v),lerp(innerZ(y(v)),outerZ(y(v)),u)],[1,0,1],satin)
  corners(root,2,n,(u,v)=>[lerp(outer(y(v)),rim(y(v)),u),y(v),lerp(outerZ(y(v)),rimZ(y(v)),u)],[1,0,1],mirror)
  corners(root,6,n,(u,v)=>[rim(y(v)),y(v),lerp(rimZ(y(v)),under(y(v)),u)],[1,0,0],satin)
 }
 quad(a,b,e,d,[0,1,1],mirror); quad(b,c,f,e,[1,1,1],mirror)
 quad(c,f,low(f),low(c),[1,0,0],satin); quad(f,e,low(e),low(f),[1,1,0],mirror); quad(e,d,low(d),low(e),[0,1,0],mirror)
 // Inside of the rail, then its underside.
 corners(root,2,30,(u,v)=>{const y=lerp(9,END,v);return [inner(y),y,lerp(innerZ(y),under(y),u)]},[-1,0,0],mirror)
 quad(a,d,low(d),low(a),[-1,0,0],mirror)
 corners(root,4,40,(u,v)=>{
  const y=lerp(0,d[1],v),side=y<END?rim(y):y<f[1]?lerp(c[0],f[0],(y-END)/(f[1]-END)):y<e[1]?lerp(f[0],e[0],(y-f[1])/(e[1]-f[1])):lerp(e[0],d[0],(y-e[1])/(d[1]-e[1]))
  return [lerp(min(y<END?inner(y):10.4,side),side,u),y,under(y)]
 },[0,0,-1],satin)
 // Spring bar holes.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const hole=groupAt(root,sx*13.12,sy*20.9,.95)
  hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx*.96,sy*.28,0).normalize())
  coin(hole,MAT.darkVoid,.42,.02,.01)
 }
 // Polished collar. At the sides it dips under the rails.
 put(root,grid(320,8,(u,k)=>{
  const v=min(1,k*8/7),t=u*tau,r=lerp(17.5,19.3,v),x=r*sin(t),y=r*cos(t),tuck=1.2*smoothstep(Math.abs(x),10,14.5)*min(1,v*4)
  return [x,y,k===1?5:9.78-1.9*v**1.35-tuck]
 }),mirror)
}

/** Polished crown with deep V-shaped flutes and the raised initials. */
function buildCrown(root:T.Object3D,x:number,z:number){
 const crown=groupAt(root,x,0,z)
 crown.rotation.y=pi/2
 put(crown,polar([[1.9,-.8],[1.9,.55]]),MAT.titanium)
 flutes(crown,28,[
  {valley:[2.35,.35],ridge:[2.4,.35]},{valley:[2.62,.6],ridge:[2.98,.75]},
  {valley:[2.62,3.5],ridge:[2.98,3.35]},{valley:[2.45,3.72],ridge:[2.5,3.72]}
 ],MAT.titanium)
 put(crown,polar([[2.45,3.72],[2.4,3.95],[2.3,4],[2.1,4],[2.05,3.86],[0,3.86]]),MAT.titanium)
 const mark=emblem(crown,2.7,2.3,.16,MAT.steel)
 mark.position.z=3.84; mark.rotation.z=pi/2
}

export function grandseiko(a:number,b:number,variant:Variant){
 const root=new T.Group(),pink=variant==='shunbun',radius=R[variant],mirror=MAT.titanium
 let dialZ:number,band:Fit
 if(pink){
  buildRails(root)
  put(root,polar([[.01,0],[14.4,0],[16.2,1.1],[16.6,2.4],[18.6,3],[18.9,7],[17.4,9.2],[.01,9.2]]),mirror)
  dialZ=9.4
  band={top:y=>8-1.05*max(0,y-16.5)**.95*(.55+.05*(y-16.5)),startY:22.5,startZ:1.7,width:20.4,claspWidth:18,from:15.5}
 }else{
  const deck=9.4,length=24.5
  const edge=traced([[0,20.5],[2,20.4],[4,19.9],[6.1,19.35],[8.3,18.6],[10.4,17.8],[12.6,16.9],[17.4,14.95],[19.7,14],[22.4,12.85],[length,11.9]])
  const top=(y:number)=>deck-5.05*min(1,y/length)**2.45-.42*min(1,y/length)**16
  put(root,polar([[.01,0],[14,0],[16.2,1.2],[16.6,2.05],[18.65,2.65],[19.6,3.8],[19.7,5],[19.3,5.7],[18.2,6.1],[18,8.85],[.01,8.85]]),mirror)
  // A mirror facet runs the length of the case, broad in the middle and slim at the tips.
  buildLugs(root,{
   inner:10.1,length,clip:18.3,edge,top,bottom:y=>3.65-2.65*(y/length)**1.85,
   lyre:{from:y=>edge(y)-lerp(2.4,.75,smoothstep(y,0,length*.8)),slope:.75,finish:mirror},
   bevel:.35,fall:0,belly:.08,rake:.9,face:MAT.titaniumSatin,flank:mirror
  })
  put(root,polar([[18.7,8.2],[18.7,9.5],[18.62,9.78],[18.35,10.12],[17.8,10.6],[17.2,11],[16.95,11.12],[16.83,11.1],[16.75,10.95],[16.75,9.2]]),mirror)
  dialZ=9.25
  band={top,startY:length-1.1,startZ:2.3,width:20.1,claspWidth:18,from:15}
 }
 buildCrown(root,pink?19.4:19.2,pink?5.1:5.25)

 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(radius*1.03,256),dialFace(variant)).receiveShadow=true
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3)continue
  if(pink){
   if(i)baton(holder,10.1,14.4,.76)
   else for(const x of [-.5,.5])baton(holder,10.1,14.25,.97,.97,x)
  }else if(i%3)baton(holder,10.1,14.95,.95)
  else baton(holder,10.3,14.6,i?.95:1.6,i?1.75:2.6)
 }
 const mark=emblem(p,2.45,2.02,.24,pink?appliedGold:appliedSilver)
 mark.position.set(0,pink?8.02:7.85,.02)

 // Date in a broad bevelled frame.
 const w=pink?1.5:1.55,h=pink?1.2:1.12,date=groupAt(p,pink?12.25:11.8)
 put(date,new T.PlaneGeometry(2*w+.1,2*h+.1),dateDisc,0,0,.03)
 const ring=(margin:number,z:number):Point[]=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[x*(w+margin),y*(h+margin),z])
 const rings=[ring(0,.04),ring(.3,.34),ring(.52,.34),ring(.57,.01)]
 for(let k=1;k<4;k++)facets(date,[0,1,2,3].map(i=>[rings[k-1][i],rings[k-1][(i+1)%4],rings[k][(i+1)%4],rings[k][i]]),k===2?MAT.steelSatin:MAT.steel)

 // Raised marks at both ends of the scale. The hand of a full watch covers the lower one.
 for(const angle of [0,RESERVE.full])box(groupAt(p,RESERVE.x,RESERVE.y,0,angle),MAT.steel,0,4.03,.03,.4,1.05,.14)
 const reserve=groupAt(p,RESERVE.x,RESERVE.y,.16,RESERVE.full)
 slab(reserve,[[-.22,0],[.22,0],[.1,4.55],[-.1,4.55]],MAT.steel,.02,.08,.015)
 coin(reserve,MAT.steel,.56,0,.16)
 coin(reserve,MAT.steelSatin,.42,.16,.05)

 const hour=handAt(p,'hour',.72,58*pi/180)
 buildDauphineHand(hour,pink?9.4:9.9,2.3,3.1,.44)
 const minute=handAt(p,'minute',1.2,-56*pi/180)
 buildDauphineHand(minute,pink?14.05:13.3,1.95,3.4,.4)

 const steel=pink?MAT.steelHand:MAT.bluedHand
 const seconds=handAt(p,'seconds',1.68,2.42)
 slab(seconds,[[-.32,-5.05],[.32,-5.05],[.22,0],[.05,14.4],[-.05,14.4],[-.22,0]],steel,.02,.065,.009)
 coin(p,MAT.steel,.68,.46,1.34)
 coin(p,steel,.66,1.8,.055)
 coin(p,MAT.steel,.4,1.855,.05)

 if(pink){
  // The thick wall of the box sapphire shows as grey rings around the dial.
  put(p,polar([[radius-.08,0],[radius+.02,.5]]),mirror)
  put(p,polar([[radius+.02,.5],[15.85,.86],[16.05,.6],[16.5,.95],[16.7,.66],[17.1,.86],[17.5,.42]]),mirror)
  const crown=13-dialZ-.2
  put(p,grid(256,20,(u,v)=>[sin(u*tau)*17.3*v,cos(u*tau)*17.3*v,crown-.32*v*v-.3*v**26]),MAT.crystal).renderOrder=2
  put(p,polar([[17.3,.4],[17.3,crown-.62]]),MAT.crystal).renderOrder=1
 }else{
  put(p,polar([[radius-.1,0],[radius+.35,1.6],[16.75,2.05]]),mirror)
  const rise=12.5-dialZ
  put(p,grid(256,20,(u,v)=>[sin(u*tau)*16.78*v,cos(u*tau)*16.78*v,rise-1.02*v**2.4]),MAT.crystal).renderOrder=1
 }

 fitBand(root,a,b,(root,a,b)=>grandSeikoFive(root,a,b,band,c=>drawSignature(c,'GS',0,4.6,3.6)))
 return root
}

export const models:Models={
 'gs-snowflake':(a,b)=>grandseiko(a,b,'snowflake'),
 'gs-shunbun':(a,b)=>grandseiko(a,b,'shunbun')
}
/** The fibres take half a second, so they are made in the background before the dial is built. */
export const prepare:Prepare=id=>{
 const variant=id==='gs-shunbun'?'shunbun':'snowflake'
 return needsPaint(dials.get(variant)?.map)?preparePattern(pattern(variant)):undefined
}
