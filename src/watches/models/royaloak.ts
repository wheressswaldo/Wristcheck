import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {royalOakLinks,royalOakStud} from '../bracelet-styles.ts'
import {traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {engraving} from '../clasp.ts'
import {box,coin,facets,facing,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,dialCanvas,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {paintMonogram} from '../monogram.ts'
import {eachSquare,squareRelief} from '../tapisserie.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,sqrt,hypot,abs,min,max,round,PI:pi}=Math
const {lerp,clamp}=T.MathUtils

// Royal Oak 41 (15510ST), Chronograph (26240ST), 37 (15550ST) and Jumbo (16202ST). Cases,
// bezels and bracelets are measured from straight photos of each size, and so are
// the dials: black on the 41, grey on the 37 and blue with small squares on the
// Jumbo, which has no seconds hand. All sizes in millimetres.

interface Dial {
 chrono?:boolean
 /** Where the wall around the dial meets it. */
 edge:number
 /** Brightness at the light spot and at the rim, and of the grooves. */
 tone:[number,number]
 pit:number
 step:number
 square:number
 /** Inner and outer end of the minute marks. */
 minutes:Pair
 /** Middle and length of the markers, their width, and how far the pair at 12 stands apart. */
 markers:[number,number,number,number]
 /** Smooth plate for the name: left, right, top and bottom. */
 plate?:[number,number,number,number]
 /** The name: left end, right end and foot, and the height of its capitals and of the other letters. */
 name:[number,number,number,number,number]
 /** SWISS MADE: distance from the pinion and angle to 6 o'clock. */
 swiss:Pair
 /** Width and height of each of those two words. */
 maker?:Pair
 /** Date: middle, and half sizes of the frame and the window. */
 date:[number,Pair,Pair]
 /** The mark between date and rim, which only the 37 has room for. */
 three?:Pair
 /** Hour and minute hand: direction and reach. Then the radius of the hub. */
 hour:Pair
 minute:Pair
 hub:number
 /** Everything that only the Jumbo has. */
 jumbo?:{
  /** Share of red, green and blue. */
  tint:[number,number,number]
  /** Printed second line: left, right, foot and height. */
  line:[number,number,number,number]
  /** Middle of the applied monogram. */
  emblem:number
  /** Rounded hands: width of each and where its broad part starts. */
  hour:Pair
  minute:Pair
 }
 /** Seconds hand: direction, reach and tail. */
 seconds?:[number,number,number]
}
interface Spec {
 /** Edge of the polished lip around the glass. */
 opening:number
 /** Bezel from the middle of a side: brushed face and foot of the bevel. */
 face:number
 foot:number
 /** Circle of the screws and their radius to a corner. */
 screws:number
 screw:number
 top:number
 /** Heights of the bevel's foot, the bezel's foot and the lower edge of the flank. */
 bevel:number
 seat:number
 low:number
 /** Depth of the dial under the bezel. */
 depth?:number
 /** Y where the flat side of the case ends, of the crease and of the first joint. */
 side:number
 crease:number
 joint:number
 /** Outline of the flank beyond the flat side. */
 flank:Pair[]
 middle:number
 dial:Dial
 crown:number
 /** Half the crown's width across its flats. */
 flat?:number
 band:number
 clasp:number
}
type Size='37'|'39'|'41'|'chrono'
const SPECS:Record<Size,Spec>={
 chrono:{
  opening:16,face:19.03,foot:20.5,screws:18.05,screw:1.08,top:12.38,bevel:11,seat:8.85,low:2.25,
  side:8.2,crease:21,joint:25.3,middle:20.4,crown:21.55,flat:2.85,band:26.4,clasp:16.5,
  flank:[[8.2,19.6],[10.2,18.65],[13.4,17.2],[16.7,15.9],[20,14.7],[23.2,13.75],[25.3,13.2]],
  dial:{
   chrono:true,edge:15.25,tone:[106,49],pit:.48,step:1.266,square:.87,minutes:[13.98,14.87],markers:[12.66,3.65,1.17,.64],
   plate:[-6.38,6.48,8.25,6.15],name:[-6.04,6.13,6.43,1.59,1.31],swiss:[14.51,.126],maker:[1.61,.43],
   date:[13.04,[1.68,1.55],[1.38,1.27]],hour:[57.6,8.95],minute:[-48.5,13.7],hub:1.02
  }
 },
 '41':{
  opening:16.15,face:19.08,foot:20.55,screws:18,screw:1.05,top:10.15,bevel:8.9,seat:7.25,low:2,
  side:8.15,crease:20.85,joint:25,middle:20.4,crown:20.4,band:26.1,clasp:16.5,
  flank:[[8.15,19.6],[10.18,18.57],[13.44,17.04],[16.7,15.72],[19.96,14.56],[23.2,13.54],[25,13.05]],
  dial:{
   edge:15.15,tone:[38,18],pit:.5,step:1.252,square:.86,minutes:[13.53,14.6],markers:[12.24,5.25,1.18,.655],plate:[-6.4,6.6,7.5,5.33],name:[-6.18,6.27,5.58,1.65,1.39],
   swiss:[12.83,.172],date:[12.95,[1.78,1.5],[1.41,1.2]],hour:[55.4,9.1],minute:[-54.8,13.67],hub:.96,seconds:[-22,14.2,6.33]
  }
 },
 '37':{
  opening:14.55,face:17.25,foot:18.6,screws:16.42,screw:1.03,top:8.65,bevel:7.5,seat:6.1,low:1.6,
  side:7.4,crease:19,joint:23.05,middle:18.5,crown:18.55,band:23.4,clasp:15.2,
  flank:[[7.4,17.85],[9.4,16.8],[12.4,15.39],[15.4,14.17],[18.43,13.13],[21.4,12.13],[23.05,11.7]],
  dial:{
   edge:13.42,tone:[208,162],pit:.24,step:1.292,square:.88,minutes:[11.96,12.93],markers:[11.13,4.08,1.03,.565],plate:[-5.6,5.67,6.8,5],name:[-5.38,5.35,5.21,1.36,1.08],
   swiss:[11.06,.196],date:[10.5,[1.48,1.25],[1.26,1.02]],three:[12.2,12.7],hour:[56.6,8.55],minute:[-51.4,12.2],hub:.85,seconds:[-206,12.3,5.25]
  }
 },
 '39':{
  opening:14.9,face:18.05,foot:19.5,screws:17.02,screw:1,top:8.1,bevel:7.2,seat:6.3,low:1.7,depth:1.62,
  side:7.75,crease:19.65,joint:24.3,middle:19.4,crown:19.75,flat:2.35,band:25.8,clasp:15.7,
  flank:[[7.75,18.64],[10,17.62],[12,16.8],[14,16.02],[16,15.31],[18,14.68],[19.65,14.18],[22,13.42],[24.3,12.85]],
  dial:{
   edge:14.05,tone:[84,58],pit:.2,step:.936,square:.58,minutes:[12.4,13.05],markers:[10.62,4.72,.74,.4],name:[-4.78,4.9,4.48,1.27,1.04],
   swiss:[11.79,.156],maker:[1.75,.42],date:[11.35,[1.66,1.42],[1.35,1.08]],hour:[57.2,7.7],minute:[-52.1,12.35],hub:.86,
   jumbo:{tint:[.22,.86,1.42],line:[-2.37,2.42,3.58,.64],emblem:-5.04,hour:[.82,1.42],minute:[.76,1.1]}
  }
 }
}
/** Fall from the crease to the first link, and depth of the polished chamfer. */
const fall=(s:Spec)=>s.dial.chrono?4.8:3.7
const CUT=.6

/** Eight shallow arcs that meet in crisp corners. Their centres lie across the dial. */
function octagon(t:number,r:number,foot:number){
 const half=pi/8,roll=.012,gap=abs(t%(pi/4)-half)
 const a=half-(gap<roll?(roll+gap*gap/roll)/2:gap),far=.8*foot
 return sqrt((r+far)**2-(far*sin(a))**2)-far*cos(a)
}

const faces=new Map<Dial,T.Material>()
function dialFace(d:Dial){
 const known=faces.get(d)
 if(known)return known
 const S=2048,R=d.edge,span=R*1.03,STEP=d.step,SQUARE=d.square,j=d.jumbo,[red,green,blue]=j?.tint??(d.chrono?[.54,.88,1.22]:[.985,.99,1.03])
 const map=dialCanvas(S,span,c=>{
  const [bright,dim]=d.tone,grey=(v:number)=>`rgb(${v*red},${v*green},${v*blue})`
  const tone=(x:number,y:number)=>lerp(bright,dim,min(1,hypot(x+2.4,y+9)/18.5))
  // The fine lines in the grooves of the Jumbo scatter more light than its squares.
  const ground=j?1.24:.86
  const shade=c.createRadialGradient(-2.4,-9,0,-2.4,-9,18.5)
  shade.addColorStop(0,grey(bright*ground)); shade.addColorStop(1,grey(dim*ground))
  c.fillStyle=shade; c.fillRect(-span,-span,2*span,2*span)
  // The tool leaves rows of tiny pits in the wide grooves.
  const pit=j?.104:.158
  c.fillStyle=`rgba(8,8,10,${d.pit})`
  for(let k=0;k*pit<2*span;k++)for(let l=0;l*pit<2*span;l++){
   const x=k*pit-span,y=l*pit-span,away=(v:number)=>abs((v/STEP%1+1.5)%1-.5)*STEP
   if((k+l)%2||max(away(x-STEP/2),away(y-STEP/2))<SQUARE/2)continue
   c.fillRect(x-pit*.32,y-pit*.32,pit*.64,pit*.64)
  }
  const h=SQUARE/2,edge=.075,darkEdge=bright>100?.24:.42
  eachSquare(STEP,R+1,(x,y)=>{
   c.fillStyle=grey(tone(x,y)*(j?.86:1)); c.fillRect(x-h,y-h,SQUARE,SQUARE)
   // The small squares have rounded shoulders that catch light all round.
   if(j){c.strokeStyle='rgba(84,146,205,.42)';c.lineWidth=.055;c.beginPath();c.roundRect(x-h,y-h,SQUARE,SQUARE,.1);c.stroke();return}
   c.fillStyle='rgba(248,247,243,.3)'
   c.fillRect(x-h,y-h,SQUARE,edge); c.fillRect(x-h,y-h,edge,SQUARE)
   c.fillStyle=`rgba(6,6,7,${darkEdge})`
   c.fillRect(x-h,y+h-edge,SQUARE,edge*1.4); c.fillRect(x+h-edge,y-h,edge*1.4,SQUARE)
  },.5)
  // A smooth plate carries the name.
  if(d.plate){
   const [left,right,top,bottom]=d.plate
   c.fillStyle=shade; c.fillRect(left,-top,right-left,top-bottom)
   c.strokeStyle='rgba(240,240,236,.22)'; c.lineWidth=.06; c.strokeRect(left,-top,right-left,top-bottom)
  }

  c.fillStyle='#f1f2f0'
  const mark=(i:number,inner:number,outer:number,w:number)=>{c.save();c.rotate(i*pi/30);c.fillRect(-w/2,-outer,w,outer-inner);c.restore()}
  if(d.chrono){
   c.strokeStyle='#0c2033';c.lineWidth=1.34;c.beginPath();c.arc(0,0,14.61,0,tau);c.stroke()
   c.strokeStyle='#8196a8';c.lineWidth=.055;c.beginPath();c.arc(0,0,13.94,0,tau);c.stroke()
   for(let i=0;i<240;i++)if(abs(i-120)>7&&i%20)mark(i/4,i%4?14.33:14.05,14.86,i%4?.075:.115)
  }else for(let i=0;i<60;i++)if(i%5&&!(j&&abs(i-15)<2))mark(i,...d.minutes,j?.15:.095)
  if(d.three)mark(15,...d.three,.13)
  // Both words start with a taller capital. Applied letters throw a thin shadow, the Jumbo has them printed.
  const [x0,x1,foot,tall,low]=d.name,at=(x:number)=>lerp(x0,x1,(x+5.38)/10.88)
  for(const [ink,down] of [['rgba(4,5,8,.8)',.06],['#eceeed',0]] as const){
   if(j&&down)continue
   c.fillStyle=ink
   for(const [text,a,b,h] of [['A',-5.38,-4.5,tall],['UDEMARS',-4.4,1,low],['P',1.49,2.2,tall],['IGUET',2.3,5.5,low]] as const)
    signature(c,text,(at(a)+at(b))/2+down,down-foot-h/2,at(b)-at(a),h,3)
  }
  if(j){const [a,b,foot,h]=j.line;signature(c,'AUTOMATIC',(a+b)/2,-foot-h/2,b-a,h,12)}
  c.fillStyle='#f4f4f1'
  for(const [text,side] of [['SWISS',1],['MADE',-1]] as const){
   c.save(); c.rotate(side*d.swiss[1]); inscription(c,text,d.swiss[0],...(d.maker??[2.02,.5] as const),19); c.restore()
  }
 })
 const relief=squareRelief(R,STEP,(STEP-SQUARE)/2,R+1,.5,d.plate&&[d.plate[0],d.plate[3],d.plate[1],d.plate[2]])
 const face=sharedStd({map,bumpMap:relief,bumpScale:.34,roughness:.5,metalness:.26,envMapIntensity:.6})
 faces.set(d,face)
 return face
}
const walls=new WeakMap<Dial,T.Material>()
const wall=(d:Dial)=>{
 let m=walls.get(d)
 if(!m){
  // On the Jumbo it stays bare steel.
  m=d.chrono?sharedStd({color:0x102436,metalness:.35,roughness:.3}):d.jumbo?metal('steel','soft'):sharedStd({color:new T.Color().setRGB(...([.985,.99,1.03].map(k=>k*d.tone[1]/255) as [number,number,number]),T.SRGBColorSpace),roughness:.22,metalness:.45})
  walls.set(d,m)
 }
 return m
}

let frame:T.Material|undefined
/** The Jumbo's date frame has the dial's blue, not the bare steel of its wall. */
const dateFrame=(d:Dial)=>frame??=sharedStd({color:new T.Color().setRGB(...(d.jumbo!.tint.map(k=>k*d.tone[0]*1.25/255) as [number,number,number]),T.SRGBColorSpace),roughness:.35,metalness:.3})
const discs=new Map<Dial,T.Material>()
/** Date on a disc in the colour of the dial. */
function dateDisc(d:Dial){
 let disc=discs.get(d)
 if(!disc){
  const v=round(d.tone[1]*.8),[red,green,blue]=d.chrono?[.42,.91,1.35]:d.jumbo?[.2,.84,1.42]:[1,1,1+2/v],tall=d.jumbo?186:222
  disc=sharedStd({map:calendarTex(256,256,{date:8},(c,roll)=>{
   c.fillStyle=`rgb(${v*red},${v*green},${v*blue})`; c.fillRect(0,0,256,256)
   c.fillStyle=c.strokeStyle='#f2f4f6'
   roll('date',[0,0,256,256],(value,posed)=>{
    if(d.chrono)chronoDigits(c,value,128,128,value>9?170:185)
    else if(posed)inscription(c,'8',128,118,198,13,128)
    else{
     const [,,[ww,wh]]=d.date,wide=ww/wh
     c.scale(1/wide,1);figures(c,value,{x:128*wide,y:128,height:tall,pen:23,one:tall*.63,two:tall*1.1,gap:26})
    }
   })
  }),roughness:.75,metalness:0,envMapIntensity:.25})
  discs.set(d,disc)
 }
 return disc
}

/** Applied baton with cut corners, broad polished chamfers and a channel of lume. */
function baton(parent:T.Object3D,y:number,w:number,length:number,h:number,z=0,x=0){
 const cut=.27,side=.27,a=w/2,b=length/2
 const ring=(inset:number,z:number):Point[]=>{
  const u=a-inset,v=b-inset,k=cut*(1-inset/a*.6)
  return ([[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[k-u,v],[-u,v-k],[-u,-v+k],[k-u,-v]] as Pair[]).map(([p,q])=>[x+p,y+q,z])
 }
 const rings=[ring(0,z),ring(0,z+h-.14),ring(side,z+h)]
 facets(parent,[rings[2],...[0,1].flatMap(j=>rings[0].map((_,i)=>{
  const k=(i+1)%8
  return [rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]
 }))],MAT.steelHand)
 box(parent,MAT.darkVoid,x,y,z+h,w-2*side-.06,length-2*side-.06,.02,.005)
 box(parent,MAT.lumeGreen,x,y,z+h+.01,w-2*side-.16,length-2*side-.16,.05,.02)
}

/** Applied monogram of the Jumbo from its photo: one broad stem carries the lume. Outline, then the eyes of both letters. */
const EMBLEM:Pair[][]=[
 [[-.75,1.19],[1.07,1.19],[1.17,1.15],[1.22,1.05],[1.22,-.15],[1.17,-.28],[1.05,-.34],[.5,-.34],[.5,-1.06],[.56,-1.22],[.74,-1.32],[.74,-1.4],[-.69,-1.4],[-.69,-1.32],[-.49,-1.22],[-.43,-1.06],[-.43,-.66],
  [-1,-.66],[-1.16,-1.12],[-1.14,-1.24],[-1.02,-1.32],[-1.02,-1.4],[-1.66,-1.4],[-1.66,-1.32],[-1.52,-1.24],[-1.42,-1.12],[-.68,.93],[-.68,1.08],[-.75,1.13]],
 [[-.43,.72],[-.9,-.43],[-.43,-.43]],
 [[.5,.96],[.88,.96],[.88,-.08],[.5,-.08]]
]
/** Outline of a bar with round ends, pulled in by `inset`. */
const bar=(w:number,length:number,inset:number,x=0,y=0):Pair[]=>Array.from({length:22},(_,i)=>{
 const top=i<11,t=(top?i:i-1)/10*pi,r=w/2-inset
 return [x+r*cos(t),y+(top?1:-1)*(length/2-w/2)+r*sin(t)]
})
/** Bar of the Jumbo: round ends, a rolled polished rim and a channel of lume. */
function rod(parent:T.Object3D,y:number,w:number,length:number,h:number,x=0,lume=.34){
 const rings=([[0,0],[0,h-.1],[.05,h-.03],[.13,h]] as Pair[]).map(([inset,z])=>bar(w,length,inset,x,y).map(([p,q]):Point=>[p,q,z]))
 facets(parent,[rings[3],...[0,1,2].flatMap(j=>rings[0].map((_,i)=>{
  const k=(i+1)%22
  return [rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]
 }))],MAT.steelHand)
 for(const [gap,material,z] of [[.045,MAT.darkVoid,.006],[0,MAT.whiteLume,.012]] as const)
  put(parent,new T.ShapeGeometry(new T.Shape(bar(lume+2*gap,length-w+lume+2*gap,0,x,y).map(([p,q])=>new T.Vector2(p,q)))),material,0,0,h+z)
}
function slimHand(parent:T.Object3D,name:'hour'|'minute',z:number,[angle,tip]:Pair,[w,from]:Pair,hub:number){
 const g=handAt(parent,name,z,angle*pi/180)
 box(g,MAT.steelHand,0,(from+.3)/2+.2,.07,.34,from,.14,.04)
 rod(g,(tip+from)/2,w,tip-from,.24,0,.36)
 put(g,polar([[hub,0],[hub,.12],[hub-.09,.2],[hub-.2,.2]]),MAT.steelHand)
 coin(g,MAT.darkVoid,hub-.18,0,.12)
 coin(g,MAT.steelHand,hub-.27,0,.17)
}

function hand(parent:T.Object3D,name:'hour'|'minute',z:number,angle:number,tip:number,hub:number){
 const g=handAt(parent,name,z,angle)
 box(g,MAT.steelHand,0,1.35,.1,.5,1.5,.2,.05)
 baton(g,(tip+1.85)/2,1.1,tip-1.85,.3)
 coin(g,MAT.steelHand,hub,0,.22)
}

function buildBezel(root:T.Object3D,s:Spec){
 const {opening,face,foot,top,bevel,seat}=s
 const row=(r:number)=>r<face?()=>r:(t:number)=>octagon(t,r,foot)
 // One sheet for each side keeps the corners sharp.
 const band=(profile:Pair[],material:T.Material)=>{
  for(let k=0;k<8;k++)put(root,grid(40,profile.length-1,(u,v)=>{
   const [r,z]=profile[Math.round(v*(profile.length-1))],t=(k+.5+u)*pi/4,d=row(r)(t)
   return [d*cos(t),d*sin(t),z]
  }),material)
 }
 band([[foot-.6,seat-1.3],[foot-.32,seat],[foot,seat+.03]],MAT.darkVoid)
 band([[foot,seat+.03],[foot,bevel-.05]],MAT.steelSatin)
 // Roll the edges of the bevel a little and leave one broad mirror.
 band([[foot,bevel-.05],[foot-.035,bevel+.03],[face+.045,top-.045],[face,top]],MAT.steel)
 band([[face,top],[opening,top]],MAT.steelSatin)
 put(root,polar([[opening,top],[opening-.16,top-.13],[opening-.27,top-.13]]),MAT.steel)

 // Hexagonal screws, sunk into the face. Every slot follows the circle.
 for(let i=0;i<8;i++){
  const angle=(i+.5)*pi/4,g=groupAt(root,s.screws*cos(angle),s.screws*sin(angle),top,angle),r=s.screw
  const hexagon=(radius:number,depth:number)=>new T.CylinderGeometry(radius,radius,depth,6).rotateX(pi/2).rotateZ(pi/2)
  put(g,hexagon(r,.02),MAT.darkVoid,0,0,-.005)
  put(g,hexagon(r-.045,.02),MAT.steel,0,0,.004)
  box(g,MAT.darkVoid,0,0,.012,.34,2*r*.9,.012,.004)
  box(g,MAT.steelSatin,0,0,.016,.2,2*r*.9-.08,.012,.004)
 }
}

/** The case: a flat top, a crease, and shoulders that fall to the bracelet between two polished chamfers. */
function buildCase(root:T.Object3D,s:Spec){
 const {side,crease,joint,low,middle}=s,drop=fall(s),satin=MAT.steelSatin
 const flank=traced(s.flank),deck0=s.seat-.15,deckEnd=deck0-.75
 const flat=side,outer=(y:number)=>y<flat?lerp(middle,s.flank[0][1],(y/flat)**2):flank(y)
 const part=(y:number)=>clamp((y-side)/(crease-side),0,1)
 const wide=(y:number)=>1.04*part(y)-.14*clamp((y-crease)/(joint-crease),0,1)
 const deck=(y:number)=>y<crease?deck0-.75*part(y):deckEnd-drop*(y-crease)/(joint-crease)
 // The outer edge of the chamfer turns a little before the crease.
 const turn=crease-.4
 const rim=(y:number)=>y<turn?deck(y)-CUT*part(y):lerp(deck(turn)-CUT*part(turn),deckEnd-drop-CUT,(y-turn)/(joint-turn))
 const tip=joint-2.1,belly=joint-5.5
 const under=(y:number)=>y<side?low:y<belly?lerp(low,low-.35,(y-side)/(belly-side))
  :y<tip?lerp(low-.35,.05,(y-belly)/(tip-belly))
  :lerp(.05,rim(joint),1-sqrt(max(0,1-((y-tip)/2.1)**2)))
 const sheet=(sx:number,sy:number,nx:number,ny:number,at:(u:number,v:number)=>Point,out:Point,material:T.Material)=>
  put(root,facing(grid(nx,ny,(u,v)=>{const [x,y,z]=at(u,v);return [sx*x,sy*y,z]}),out),material)
 for(const sy of [-1,1]){
  for(const sx of [-1,1]){
   const inner=(y:number)=>sqrt(max(0,(s.opening-.6)**2-y*y))
   sheet(sx,sy,12,40,(u,v)=>{
    const y=crease*v,x0=inner(y)
    return [lerp(x0,max(x0,outer(y)-wide(y)),u),y,deck(y)]
   },[0,0,1],satin)
   // Chamfer before and after the crease.
   sheet(sx,sy,1,36,(u,v)=>{
    const y=lerp(side,lerp(crease,turn,u),v)
    return [outer(y)-wide(y)*(1-u),y,lerp(deck(y),rim(y),u)]
   },[sx,0,1],MAT.steel)
   sheet(sx,sy,1,12,(u,v)=>{
    const y=lerp(lerp(crease,turn,u),joint,v)
    return [outer(y)-wide(y)*(1-u),y,lerp(deck(y),rim(y),u)]
   },[sx,sy,1],MAT.steel)
   for(const [y0,y1,n] of [[0,side,10],[side,turn,40],[turn,joint,24]])sheet(sx,sy,8,n,(u,v)=>{
    const y=lerp(y0,y1,v)
    return [outer(y),y,lerp(rim(y),under(y),u)]
   },[sx,0,0],satin)
   // Slotted screw of the first link.
   const y=joint-2.55,z=1.15*(low/2)+.4,slope=(outer(y+.2)-outer(y-.2))/.4
   const seat=groupAt(root,sx*outer(y),sy*y,z)
   seat.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx,-sy*slope,0).normalize())
   coin(seat,MAT.darkVoid,.6,.004,.01); coin(seat,MAT.steel,.53,.012,.01)
   const slot=box(seat,MAT.darkVoid,0,0,.02,.17,1.02,.012,.003)
   slot.rotation.z=.5
  }
  // Shoulder between the chamfers, then the underside.
  const span=(y0:number,y1:number,ny:number,z:(y:number)=>number,out:Point,trim:(y:number)=>number)=>
   sheet(1,sy,16,ny,(u,v)=>{const y=lerp(y0,y1,v);return [lerp(-1,1,u)*(outer(y)-trim(y)),y,z(y)]},out,satin)
  span(crease,joint,10,deck,[0,sy,1],wide)
  span(0,joint,60,under,[0,0,-1],()=>0)
  sheet(1,sy,1,1,(u,v)=>[lerp(-1,1,u)*(outer(joint)-.9*v),joint,lerp(rim(joint),deck(joint),v)],[0,sy,0],satin)

  // The first pair of studs lies in the shoulder and hinges the bracelet.
  const run=joint-crease,angle=Math.atan2(drop,run)
  for(const sx of [-1,1]){
   const thick=2.2,h=s.band*.049+.6,holder=groupAt(root,sx*s.band*.247,sy*joint,deck(joint))
   holder.rotation.x=-sy*angle
   put(holder,royalOakStud(4.5,h,thick,-sy),[satin,MAT.steel],0,0,.045-thick/2)
   // Hairline around the half that is let into the case.
   const line=new T.Shape([new T.Vector2(h+.045,0)])
   for(let i=0;i<=12;i++){const u=1-i/6;line.lineTo(u*(h+.045),-sy*(2.295-.42*u*u))}
   line.lineTo(-h-.045,0)
   const gap=facing(new T.ShapeGeometry(line),[0,0,1])
   put(holder,gap,MAT.darkVoid,0,0,.02)
  }
 }
 buildBack(root,s)
}

/** Screwed back: an octagon with a brushed face, and the movement behind sapphire. */
function buildBack(root:T.Object3D,s:Spec){
 const wide=!!s.dial.jumbo||!!s.dial.chrono,r=wide?18.9:s.opening*1.03,g=groupAt(root)
 // The Jumbo has a wider window, down to the ring with the screws.
 const rim=wide?14.6:s.opening*.74,glass=wide?14.35:s.opening*.72,[circle,head]=wide?[17,1.25]:[s.opening*.87,.78]
 g.rotation.y=pi
 const ring=(profile:Pair[],material:T.Material)=>put(g,grid(256,profile.length-1,(u,v)=>{
  const [d,z]=profile[Math.round(v*(profile.length-1))],t=u*tau,k=d>(wide?r-1:s.opening*.85)?octagon(t,d,r)/d:1
  return [d*k*cos(t),d*k*sin(t),z]
 }),material)
 ring([[r,-s.low-.4],[r,-.55]],MAT.steelSatin)
 ring([[r,-.55],[r-.8,0]],MAT.steel)
 ring([[r-.8,0],[rim,0]],MAT.steelSatin)
 put(g,polar([[rim,0],[glass,-.25],[0,-.25]]),MAT.steel)
 put(g,new T.CircleGeometry(glass,96),s.dial.chrono?flyback():wide?thinMovement():movement(),0,0,-.2)
 if(wide)put(g,new T.PlaneGeometry(s.dial.chrono?8.8:7,2.4),backName(),0,16.75,.006)
 for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4,hole=groupAt(g,circle*cos(a),circle*sin(a),0,i*1.7)
  coin(hole,MAT.darkVoid,head+.07,.002,.01); coin(hole,MAT.steel,head,.008,.01)
  box(hole,MAT.darkVoid,0,0,.016,.2,2*head-.06,.012,.003)
 }
}
/** Calibre 7121, drawn from a straight photo of the back: 1 is the edge of the window, 12 o'clock is up. */
let thin:T.Material|undefined
const thinMovement=()=>thin??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512); c.scale(512,512)
 const disc=(x:number,y:number,r:number,fill:string,line?:string)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();if(line){c.strokeStyle=line;c.stroke()}}
 const teeth=(x:number,y:number,r:number,fill:string,line:string)=>{
  disc(x,y,r,fill); c.save(); c.setLineDash([.012,.012]); c.lineWidth=.03; c.strokeStyle=line; c.beginPath(); c.arc(x,y,r,0,tau); c.stroke(); c.restore()
 }
 const gold='#dba046',deep='#8f6424'
 c.lineWidth=.01
 disc(0,0,1.02,'#6c6f73')
 // Bridge with Geneva stripes, which run to the upper right.
 c.save(); c.beginPath(); c.arc(0,0,.87,0,tau); c.clip(); c.rotate(-1.05)
 for(let i=-10;i<10;i++){
  const stripe=c.createLinearGradient(0,i*.1,0,i*.1+.1)
  stripe.addColorStop(0,'#a5a8ad'); stripe.addColorStop(.5,'#c6c9ce'); stripe.addColorStop(1,'#a5a8ad')
  c.fillStyle=stripe; c.fillRect(-1,i*.1,2,.102)
 }
 c.restore()
 teeth(-.47,-.7,.17,'#b98a4c','#6d4d22')
 // Barrel below its open gold bridge.
 teeth(.29,-.47,.36,'#a9acb1','#5d6065'); disc(.29,-.47,.25,'#8e9196','#6b6e73')
 c.strokeStyle=deep; c.fillStyle=gold
 c.beginPath(); c.moveTo(-.2,-.98); c.lineTo(.02,-.99); c.quadraticCurveTo(.06,-.76,.22,-.66)
 c.arc(.29,-.47,.2,-1.9,.35); c.quadraticCurveTo(.66,-.42,.95,-.44); c.lineTo(.96,-.25); c.quadraticCurveTo(.68,-.2,.44,-.31)
 c.arc(.29,-.47,.2,.8,3.6); c.quadraticCurveTo(-.12,-.72,-.2,-.98); c.fill(); c.stroke()
 for(const a of [.3,2.4,4.5]){c.beginPath();c.arc(.29,-.47,.15,a,a+1.4);c.arc(.29,-.47,.1,a+1.4,a,true);c.closePath();c.fillStyle='#8e9196';c.fill();c.stroke()}
 disc(.29,-.47,.055,'#c4c7cb','#77797d')
 // Balance under its bridge.
 teeth(-.27,.46,.25,'#7d705c',gold); disc(-.27,.46,.18,'#5c5f64',gold)
 c.strokeStyle=gold; c.lineWidth=.07; c.beginPath(); c.moveTo(-.7,.32); c.lineTo(-.27,.46); c.lineTo(-.02,.62); c.stroke(); c.lineWidth=.01
 disc(-.27,.46,.075,gold,deep)
 for(const [x,y,r] of [[-.54,-.17,.075],[-.62,-.02,.075],[-.45,-.05,.05]])teeth(x,y,r,'#26282b','#55585c')
 for(const [x,y,r] of [[-.47,-.66,.032],[-.21,-.55,.045],[-.64,-.38,.026],[-.38,-.27,.026],[-.46,-.43,.026],[.2,-.62,.03],[.46,-.47,.03],[.2,-.33,.03],[.46,.01,.03],[.49,.25,.03],[.33,.44,.03],[-.27,.46,.03]]){
  disc(x,y,r*1.5,'#dfe1e4','#8b8e93'); disc(x,y,r,'#a01a52'); disc(x,y,r*.35,'#33101f')
 }
 for(const [x,y] of [[-.86,-.42],[-.11,-.94],[-.32,-.89],[.89,-.37],[.94,-.16]]){disc(x,y,.05,'#3b3e43','#c6c9cd');c.fillStyle='#c6c9cd';c.fillRect(x-.045,y-.006,.09,.012)}
 // Open rotor in pink gold: a heavy rim, two slotted arms and an octagon around the bearing.
 c.save(); c.rotate(-.08)
 const metalTone=c.createLinearGradient(-1,0,1,.4)
 metalTone.addColorStop(0,'#c98d5c'); metalTone.addColorStop(.45,'#edbd92'); metalTone.addColorStop(1,'#c78b5b')
 c.beginPath(); c.arc(0,0,.985,.04,pi-.04); c.quadraticCurveTo(-.6,.02,-.28,-.16)
 for(let i=0;i<=4;i++){const a=pi+.55+i*(pi-1.1)/4;c.lineTo(.31*cos(a),.31*sin(a))}
 c.quadraticCurveTo(.6,.02,.985,.04)
 const hole=(path:()=>void)=>{path();c.closePath()}
 for(const side of [1,-1]){
  // Slot in the arm, then the opening below it.
  hole(()=>{c.moveTo(side*.33,-.07);c.quadraticCurveTo(side*.6,.03,side*.8,.03);c.lineTo(side*.79,.12);c.quadraticCurveTo(side*.58,.11,side*.34,.02)})
 }
 hole(()=>{
  c.moveTo(.75,.2); c.arc(0,0,.78,.26,1.17); c.lineTo(.27,.68); c.lineTo(-.27,.68); c.lineTo(-.3,.72); c.arc(0,0,.78,pi-1.17,pi-.26)
  c.quadraticCurveTo(-.5,.19,-.29,.12); c.lineTo(-.13,.3); c.lineTo(.13,.3); c.lineTo(.29,.12); c.quadraticCurveTo(.5,.19,.75,.2)
 })
 c.fillStyle=metalTone; c.fill('evenodd'); c.strokeStyle='#fbe3cc'; c.lineWidth=.012; c.stroke()
 c.beginPath(); c.arc(0,0,.93,.05,pi-.05); c.strokeStyle='#a56c3f'; c.lineWidth=.008; c.stroke()
 c.save(); c.translate(.03,.49); c.scale(.148,.148); c.fillStyle='#3a2a1c'; paintMonogram(c,1); c.restore()
 c.fillStyle='#7a4a26'; signature(c,'AUDEMARS PIGUET',0,.775,.6,.075,3)
 disc(0,0,.195,'#b9bcc1','#8a5a32'); disc(0,0,.04,'#1d1e20')
 for(let i=0;i<4;i++)disc(.09*cos(i*pi/2+.6),.09*sin(i*pi/2+.6),.02,'#55585c')
 c.restore()
}),roughness:.34,metalness:.55,envMapIntensity:.8})
const backName=()=>name39??=engraving(7,2.4,c=>{
 c.font='500 1.55px "Century Gothic",Futura,"Avenir Next",Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('Royal Oak',0,.05,6.4)
})
let name39:T.Material|undefined

let calibre:T.Material|undefined
/** Calibre 4302: striped bridges below an openworked gold rotor. */
const movement=()=>calibre??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512); c.scale(512,512)
 c.fillStyle='#8f9192'; c.fillRect(-1,-1,2,2)
 for(let i=-14;i<14;i++){
  const stripe=c.createLinearGradient(i*.07,0,i*.07+.07,0)
  stripe.addColorStop(0,'#7d7f80'); stripe.addColorStop(.5,'#b9bbbb'); stripe.addColorStop(1,'#7d7f80')
  c.fillStyle=stripe; c.fillRect(i*.07,-1,.07,2)
 }
 c.lineWidth=.012; c.strokeStyle='#4d4f50'
 for(const [x,y,r] of [[-.42,-.5,.23],[.45,-.42,.2],[-.55,.12,.17],[.1,-.66,.14]]){
  c.beginPath(); c.arc(x,y,r,0,tau); c.stroke()
  c.fillStyle='#b01f4e'; c.beginPath(); c.arc(x,y,.028,0,tau); c.fill()
 }
 c.fillStyle='#d9a566'; c.strokeStyle='#8c6331'
 c.beginPath(); c.arc(0,0,.97,.12,pi-.12); c.arc(0,0,.74,pi-.12,.12,true); c.closePath(); c.fill(); c.stroke()
 for(const a of [.35,1.1,2.04,2.79]){
  c.save(); c.rotate(a); c.fillRect(.1,-.045,.7,.09); c.strokeRect(.1,-.045,.7,.09); c.restore()
 }
 c.beginPath(); c.arc(0,0,.2,0,tau); c.fill(); c.stroke()
 c.fillStyle='#8a8d8f'; c.beginPath(); c.arc(0,0,.11,0,tau); c.fill()
}),roughness:.34,metalness:.55,envMapIntensity:.8})

/** Hexagonal crown whose ends are turned to a cone, with the monogram cut into its cap. */
function buildCrown(root:T.Object3D,s:Spec){
 const flat=s.flat??2.8,k=flat/2.8,crown=groupAt(root,s.crown,0,(s.seat-.1+s.low)/2-.1)
 crown.rotation.y=pi/2
 const brushed=metal('steel','satin'),end=2.62,turned=2.72*k
 const reach=(t:number)=>flat/cos(t)
 // Where the cone meets a face, seen along the crown.
 const near=(t:number)=>.12+(reach(t)-turned)*.6
 for(let i=0;i<6;i++){
  const face=groupAt(crown,0,0,0,i*pi/3)
  const at=(u:number)=>lerp(-pi/6,pi/6,u)
  const point=(t:number,r:number,z:number):Point=>[r*cos(t),r*sin(t),z]
  put(face,facing(grid(16,4,(u,v)=>{const t=at(u);return point(t,reach(t),lerp(near(t),end-near(t),v))}),[1,0,0]),brushed)
  put(face,facing(grid(16,2,(u,v)=>{const t=at(u);return point(t,lerp(reach(t),2.35*k,v),lerp(end-near(t),end+.12,v))}),[0,0,1]),MAT.steel)
  put(face,facing(grid(16,1,(u,v)=>{const t=at(u);return point(t,lerp(reach(t),2*k,v),lerp(near(t),0,v))}),[0,0,-1]),MAT.steel)
 }
 put(crown,polar([[2.35*k,end+.12],[2.27*k,end+.12],[2.27*k,end+.42],[2.19*k,end+.5],[0,end+.5]]),brushed)
 // Neck in the narrow gap between crown and case.
 if(s.dial.chrono)coin(crown,MAT.steelSatin,2.56,-1.72,1.93)
 else if(s.flat)put(crown,new T.CylinderGeometry(1.6,1.6,1,32).rotateX(pi/2),MAT.steelSatin,0,0,-.3)
 const mark=put(crown,new T.PlaneGeometry(3*k,3*k),crownMark(),0,0,end+.51)
 mark.rotation.z=pi/2
}
let cut:T.Material|undefined
const crownMark=()=>cut??=engraving(3,3,c=>{c.fillStyle='rgba(20,20,20,.86)';paintMonogram(c,1)})

// Calibre 4401, seen through the sapphire back. The twin arms frame the AP monogram.
let rotor:T.Material|undefined
const flyback=()=>rotor??=sharedStd({map:dialCanvas(1024,14.35,c=>{
 const disc=(x:number,y:number,r:number,ink:string)=>{
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.stroke()
 }
 // Bridge contours in the 650 px caseback crop, centred on the rotor bearing.
 c.save();c.scale(1/21.5,1/21.5);c.translate(-328,-330)
 c.lineWidth=2;c.strokeStyle='#514944'
 c.fillStyle='#45403d';c.fillRect(0,0,650,650)
 const stripe=c.createLinearGradient(0,0,330,440)
 for(let i=0;i<=32;i++)stripe.addColorStop(i/32,i%2?'#aca8a4':'#e2dfda')
 const bridge=(path:string,fill:string|CanvasGradient=stripe)=>{
  const shape=new Path2D(path)
  c.fillStyle=fill;c.fill(shape,'evenodd');c.stroke(shape)
 }
 for(const [x,y,r] of [[155,306,60],[223,184,46],[419,263,34],[487,309,55],[420,462,67],[313,146,47]]){
  disc(x,y,r,'#d5a34d');disc(x,y,r*.8,'#584634')
  c.save();c.translate(x,y);c.fillStyle='#f5c576'
  for(let i=0;i<48;i++){c.rotate(tau/48);c.fillRect(-1.4,r-3,2.8,6)}
  for(let i=0;i<6;i++){c.rotate(tau/6);c.fillRect(-2,0,4,r)}
  c.restore()
 }
 bridge('M0 0H650V340L573 284Q529 290 538 329L464 315L444 293Q479 261 438 249Q530 214 523 150L487 184L451 139L386 147L321 180L267 151L175 185L117 238L48 238Z M154 136Q308 9 460 113L446 130Q395 123 345 153L257 142Z')
 bridge('M123 112Q296 -55 455 61L487 122L430 129Q379 128 342 150L282 146Q218 118 156 143Z')
 bridge('M26 250L108 237L157 253Q213 258 276 244L272 364Q154 375 126 299L76 310L81 279L20 282Z')
 bridge('M101 397L236 328L329 410L263 501Q201 510 164 472Z M112 451A46 46 0 1 0 204 451A46 46 0 1 0 112 451')
 bridge('M413 551Q467 496 459 431L493 401L566 418L497 512Z')
 bridge('M139 137L166 140L164 207Q191 222 260 208L250 239L151 229Z M253 142L278 149L303 235L274 222Z M365 138L397 132Q409 197 450 216L514 172L530 206L441 248Z','#bcb9b6')
 for(const [x,y,r] of [[294,48,17],[400,70,15],[318,118,14],[312,165,23],[108,142,22],[549,147,22],[105,268,12],[158,453,19],[617,287,23]]){
  disc(x,y,r,'#26262a');c.save();c.translate(x,y);c.rotate(x*.03);c.fillStyle='#aaa7a5';c.fillRect(-r,-2,r*2,4);c.restore()
 }
 for(const [x,y] of [[239,188],[364,194],[495,176],[103,229],[570,314]])disc(x,y,14,'#262832')
 for(const [x,y] of [[493,450],[399,492],[249,413],[469,151],[484,310]]){
  disc(x,y,15,'#ddd6d1');disc(x,y,9,'#913869');disc(x,y,4,'#4c173a')
 }
 c.restore();c.lineWidth=.075;c.strokeStyle='#514944'
 c.fillStyle='#785630';signature(c,'AUDEMARS PIGUET',0,-10.7,7.4,.84,4)
 c.strokeStyle='#916538'
 for(const side of [-1,1]){
  c.save();c.rotate(side*.25)
  for(const y of [-1.65,.48]){
   c.fillStyle='#efc489';c.fillRect(side*4,y,side*9,.95);c.strokeRect(side*4,y,side*9,.95)
  }
  c.restore()
 }
 c.fillStyle='#efc489';c.beginPath();c.arc(0,0,14.12,.04,pi-.04);c.arc(0,0,11.5,pi-.04,.04,true);c.closePath();c.fill();c.stroke()
 c.fillRect(-4.5,9.85,9,2.55);c.save();c.translate(0,7.6);const mark=()=>paintMonogram(c,1.9)
 c.fillStyle='#664025';mark();c.translate(-.07,-.06);c.fillStyle='#ffd494';mark();c.restore()
 c.fillStyle='#543922';signature(c,'AUDEMARS PIGUET',0,10.86,8.3,.91,4);signature(c,'SWISS',0,11.78,2.05,.47,4)
 disc(0,0,5.15,'#f0bf83');disc(0,0,4.25,'#bebcb9');disc(0,0,2.45,'#969492')
 for(let i=0;i<8;i++)disc(3.62*sin(i*pi/4),3.62*cos(i*pi/4),.22,'#4f5052')
 for(let i=0;i<3;i++)disc(1.2*sin(i*tau/3),1.2*cos(i*tau/3),.54,'#403f42')
}),roughness:.35,metalness:.54})

// Squared counter and date figures. Stroke centres on a 6 by 9 grid.
const strokes=[
 'M1 0H5Q6 0 6 1V8Q6 9 5 9H1Q0 9 0 8V1Q0 0 1 0Z',
 'M0 2L2 0V9',
 'M0 2V1Q0 0 1 0H5Q6 0 6 1V3.5Q6 4.5 5 4.5H1Q0 4.5 0 5.5V9H6.5',
 'M0 1.7V1Q0 0 1 0H5Q6 0 6 1V3.5Q6 4.5 5 4.5H1M5 4.5Q6 4.5 6 5.5V8Q6 9 5 9H1Q0 9 0 8V7.3',
 'M5 9V0H4L0 6H7',
 'M6 0H0V4.5H5Q6 4.5 6 5.5V8Q6 9 5 9H1Q0 9 0 8V7',
 'M6 1.8V1Q6 0 5 0H1Q0 0 0 1V8Q0 9 1 9H5Q6 9 6 8V5.5Q6 4.5 5 4.5H0',
 'M0 0H6V1L2 9',
 'M1 0H5Q6 0 6 1V3.5Q6 4.5 5 4.5H1Q0 4.5 0 5.5V8Q0 9 1 9H5Q6 9 6 8V5.5Q6 4.5 5 4.5H1Q0 4.5 0 3.5V1Q0 0 1 0Z',
 'M0 7V8Q0 9 1 9H5Q6 9 6 8V1Q6 0 5 0H1Q0 0 0 1V3.5Q0 4.5 1 4.5H6'
]
function chronoDigits(c:CanvasRenderingContext2D,value:number,x:number,y:number,h:number){
 const digits=String(value),width=(d:string)=>d==='1'?2:6
 c.save();c.translate(x,y);c.scale(h/10.4,h/10.4);c.lineWidth=1.4
 c.translate(-([...digits].reduce((w,d)=>w+width(d)+2.6,0)-2.6)/2,-4.5)
 for(const d of digits){c.stroke(new Path2D(strokes[+d]));c.translate(width(d)+2.6,0)}
 c.restore()
}

const counters=new Map<number,T.Material>()
function counter(n:number){
 let m=counters.get(n)
 if(!m){
  m=sharedStd({map:dialCanvas(768,5,c=>{
   const light=c.createConicGradient(-pi/4,0,0)
   for(let i=0;i<=4;i++)light.addColorStop(i/4,i%2?'#496681':'#0a1b2e')
   c.fillStyle=light;c.fillRect(-5,-5,10,10)
   c.strokeStyle='rgba(0,8,22,.38)';c.lineWidth=.025
   for(let r=.1;r<3.55;r+=.073){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
   c.lineWidth=.1;c.beginPath();c.arc(0,0,3.57,0,tau);c.stroke()
   c.fillStyle=c.strokeStyle='#ffffff'
   const ticks=n===12?24:n,step=n===12?3:n/3
   for(let i=0;i<ticks;i++){
    const major=i%(n===12?2:5)===0
    c.save();c.rotate(i*tau/ticks);c.fillRect(major?-.088:-.046,-4.76,major?.176:.092,major?.83:.49);c.restore()
   }
   for(let i=step;i<=n;i+=step){
    const a=tau*i/n
    chronoDigits(c,i,2.7*sin(a),-2.62*cos(a),1.18)
   }
  }),metalness:.25,roughness:.45})
  counters.set(n,m)
 }
 return m
}

function chronograph(root:T.Object3D,p:T.Object3D){
 // Average the two projections. The lower pusher appears farther out in the perspective photo.
 for(const side of [-1,1]){
  const mount=groupAt(root,17.92,side*11.05,5.55,side*pi/6)
  const button=groupAt(mount)
  button.rotation.y=pi/2
  put(button,new T.CylinderGeometry(2.75,2.75,3.9,6).rotateX(pi/2),MAT.steelSatin,0,0,.78)
  put(button,polar([[2.37,2.73],[2.2,2.9],[1.88,2.9],[1.88,4.32],[1.77,4.43],[0,4.43]]),MAT.steel)
  const guard:Pair[]=[[18.1,3.24],[22.22,3.24],[22.22,5.51],[19.57,9.94],[17.5,9.7]]
  slab(root,guard.map(([x,y])=>[x,side*y]),MAT.steelSatin,3.03,5.15,.19)
 }
 for(const [x,y,n] of [[-7.92,.54,30],[7.92,.54,12],[0,-8.19,60]]){
  const g=groupAt(p,x,y)
  put(g,polar([[4.96,.04],[5.03,.12],[5.14,.1],[5.17,0]]),MAT.steelHand)
  put(g,new T.CircleGeometry(5,96),counter(n),0,0,.05)
  const needle=n===60?handAt(p,'seconds',.19,0,x,y):groupAt(g,0,0,.19)
  box(needle,MAT.steelHand,0,2.28,.05,.33,4.56,.1,.04)
  coin(needle,MAT.steelHand,.73,0,.14);coin(needle,MAT.darkVoid,.27,.14,.025);coin(needle,MAT.steel,.17,.165,.025)
 }
 const sweep=groupAt(p,0,0,1.46)
 box(sweep,MAT.steelHand,0,7.28,.05,.13,14.56,.09,.02)
 box(sweep,MAT.steelHand,0,-1.15,.05,.27,1.6,.09,.02)
 const tail=bar(.87,4.49,0,0,-3.9),slot=bar(.47,4.06,0,0,-3.9)
 put(sweep,shapeWithHoles(tail,[slot],.08,.018),MAT.steelHand,0,0,.025)
 coin(sweep,MAT.steelHand,.81,0,.14);coin(sweep,MAT.darkVoid,.32,.14,.015);coin(sweep,MAT.steelSatin,.21,.155,.015)
}

export function royaloak(a:number,b:number,size:Size){
 const s=SPECS[size],root=new T.Group()
 buildCase(root,s)
 buildBezel(root,s)
 buildCrown(root,s)

 const depth=s.depth??2.15,p=groupAt(root,0,0,s.top-.14-depth)
 const rehaut=s.opening-.27
 put(p,new T.CircleGeometry(rehaut,160),MAT.darkVoid,0,0,-.05)
 const d=s.dial,[radius,length,width,apart]=d.markers
 // The polished wall shows the colour of the dial.
 put(p,polar([[d.edge,0],[rehaut-.12,depth-.35],[rehaut,depth]]),wall(d))
 put(p,new T.CircleGeometry(d.edge*1.03,192),dialFace(d)).receiveShadow=true

 if(d.chrono)chronograph(root,p)
 for(let i=0;i<12;i++)if(i!==3||d.chrono){
  const holder=groupAt(p,0,0,0,-i*pi/6),mark=(x=0)=>d.jumbo?rod(holder,radius,width,length,.34,x):baton(holder,radius,width,length,.42,0,x)
  if(d.chrono&&i&&i%3===0)baton(holder,14.14,1.16,1.43,.42)
  else if(i)mark()
  else for(const side of [-1,1])mark(side*apart)
 }
 // Date in a bevelled frame of the dial's colour.
 const [middle,[fw,fh],[ww,wh]]=d.date,date=d.chrono?groupAt(p,middle/sqrt(2),-middle/sqrt(2),.02,pi/4):groupAt(p,middle,0,.02)
 facets(date,[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y],i,all)=>{
  const [u,v]=all[(i+1)%4]
  return [[x*fw,y*fh,.06],[u*fw,v*fh,.06],[u*ww,v*wh,.01],[x*ww,y*wh,.01]] as Point[]
 }),d.jumbo?dateFrame(d):wall(d))
 put(date,new T.PlaneGeometry(2*ww,2*wh),dateDisc(d),0,0,.008)

 if(d.jumbo){
  const {emblem:y,hour,minute}=d.jumbo,letters=EMBLEM.map(points=>points.map(([x,q]):Pair=>[x,q+y]))
  put(p,shapeWithHoles(letters[0],letters.slice(1),.19,.015),metal('steel','soft'),0,0,.02)
  put(p,new T.ShapeGeometry(new T.Shape(bar(.34,2.26,0,0,y-.13).map(([a,b])=>new T.Vector2(a,b)))),MAT.whiteLume,0,0,.235)
  slimHand(p,'hour',.42,d.hour,hour,d.hub+.06)
  slimHand(p,'minute',.76,d.minute,minute,d.hub)
  coin(p,MAT.darkVoid,.42,.94,.03); coin(p,MAT.steelSatin,.3,.95,.05)
 }else{
  hand(p,'hour',.62,d.hour[0]*pi/180,d.hour[1],d.hub+.08)
  hand(p,'minute',1.04,d.minute[0]*pi/180,d.minute[1],d.hub)
 }
 if(d.seconds){
  const [direction,reach,tail]=d.seconds,seconds=handAt(p,'seconds',1.46,direction*pi/180)
  box(seconds,MAT.steelHand,0,(reach-.8)/2,.05,.15,reach+.8,.09,.02)
  // The counterweight is an open loop.
  const loop=new T.Shape(),bore=new T.Path(),end=-tail+.39
  loop.moveTo(-.2,-.5); loop.lineTo(-.2,-1.75); loop.lineTo(-.37,-2.05); loop.lineTo(-.39,end); loop.absarc(0,end,.39,pi,tau); loop.lineTo(.37,-2.05); loop.lineTo(.2,-1.75); loop.lineTo(.2,-.5)
  bore.moveTo(-.17,-2.2); bore.lineTo(.17,-2.2); bore.lineTo(.17,end); bore.absarc(0,end,.17,0,pi,true); bore.lineTo(-.17,-2.2)
  loop.holes.push(bore)
  put(seconds,new T.ExtrudeGeometry(loop,{depth:.06,bevelThickness:.02,bevelSize:.02,bevelOffset:-.02,bevelSegments:1}),MAT.steelHand,0,0,.02)
  coin(seconds,MAT.steelHand,.66,0,.14)
  coin(seconds,MAT.steelSatin,.27,.14,.06)
 }

 put(p,new T.CircleGeometry(rehaut,192),MAT.crystal,0,0,depth+.02).renderOrder=1

 fitBand(root,a,b,(band,a,b)=>royalOakLinks(band,a,b,{
  y:s.joint,z:s.seat-.15-.75-fall(s),slope:fall(s)/(s.joint-s.crease),width:s.band,claspWidth:s.clasp,pitch:6.3
 }))
 return root
}

export const models:Models={
 'ap-royaloak-37':(a,b)=>royaloak(a,b,'37'),
 'ap-royaloak-jumbo':(a,b)=>royaloak(a,b,'39'),
 'ap-royaloak-chrono-41':(a,b)=>royaloak(a,b,'chrono'),
 'ap-royaloak-41':(a,b)=>royaloak(a,b,'41')
}
