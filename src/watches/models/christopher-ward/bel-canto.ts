import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,foldOver} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {box,chamfered,coin,flutedCrown,groupAt,handAt,polar,put,shapeWithHoles,slab,smooth,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {sunray} from '../../sunray.ts'
import {fitBand} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {flags} from './twelve.ts'

// Christopher Ward C1 Bel Canto, C01-41APT0-T00B1-B0 (titanium, Cielo dial, Bader bracelet). Places on the
// dial come from the maker's front photo; heights are read from a side photo and add up to the published 13 mm.
const {sin,cos,PI:pi,abs,max}=Math
const deg=pi/180

const satin=metal('titanium','satin'),polish=metal('titanium','polish')
const bright=metal('steel','polish'),brushed=metal('steel','satin'),frost=metal('steel','frosted'),dark=metal('steel','blasted')
const silver=sharedStd({color:0xe6e9ec,metalness:.55,roughness:.34,envMapIntensity:1.35})
const gearMetal=sharedStd({color:0xb4b9be,metalness:.6,roughness:.36,envMapIntensity:1.15})
/** Polished bevels, which the maker's photo shows nearly white. */
const gleam=sharedStd({color:0xf6f8fa,metalness:.55,roughness:.2,envMapIntensity:1.6})
const steelShade=sharedStd({color:0x687078,metalness:.7,roughness:.3,envMapIntensity:.9})
const flank=sharedStd({color:0x252b33,metalness:.6,roughness:.4,envMapIntensity:.6})
const gunmetal=sharedStd({color:0x8b9299,metalness:.65,roughness:.33,envMapIntensity:1})
const shadow=sharedStd({color:0x141c26,roughness:1,envMapIntensity:0,transparent:true,opacity:.4,depthWrite:false})
const black=sharedStd({color:0x17181a,metalness:.5,roughness:.35})
const ruby=sharedStd({color:0x8c1a58,metalness:.3,roughness:.12,envMapIntensity:1.3})

/** A place in the front photo, read at 35.1 px/mm around the middle of the case, in mm. */
const at=(px:number,py:number):Pair=>[(px-703)/35.1,(716-py)/35.1]
const trace=(...p:[number,number][])=>p.map(([x,y])=>at(x,y))

/* ---------- Case ---------- */

const BEZEL=20.5,DIAL_R=18.55,DIAL_Z=6.4,LENGTH=24
const lugTop=traced([[-4,8.3],[10,8.3],[14,7.8],[17,6.9],[19.5,5.9],[22,4.6],[24,3.3]])
const SIDES:Pair[]=[[-4,20.4],[9,19.4],[12,18.1],[14,16.8],[16,15.6],[18,14.7],[20,14],[22,13.6],[24,13.2]]

function buildCase(root:T.Object3D){
 buildLugs(root,{
  inner:11.04,length:LENGTH,clip:BEZEL-.35,
  edge:traced(SIDES),top:lugTop,bottom:y=>1.5+.5*(y/LENGTH)**2,
  bevel:.55,fall:.45,rake:1.5,tip:.4,face:satin,flank:satin,edgeFinish:polish
 })
 put(root,polar([[19.1,8.45],[20.25,8.4],[BEZEL,8.05],[BEZEL,2.5],[20.1,1.85],[17.3,1.35]]),satin)
 // Between the lugs the case runs straight out to meet the end links.
 const reach=19.8
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const corner=Array.from({length:9},(_,i):Pair=>{const x=4.5+(11.04-4.5)*i/8;return [sx*x,sy*Math.sqrt(20.3**2-x*x)]})
  slab(root,[...corner,[sx*11.04,sy*reach],[sx*4.5,sy*reach]],satin,1.6,3.7,.1)
 }
 // A polished lip round the glass, a broad satin ring and a polished outer edge.
 put(root,polar([[DIAL_R,10.95],[18.8,11.05],[19.15,11],[19.6,10.6]]),polish)
 put(root,polar([[19.6,10.6],[20.15,9.6]]),satin)
 put(root,polar([[20.15,9.6],[20.3,9.3],[20.1,9.05],[20.32,8.85],[20.35,8.4]]),polish)
 put(root,polar([[DIAL_R,DIAL_Z],[DIAL_R,10.95]].reverse() as Pair[]),brushed).receiveShadow=false
 // Domed sapphire.
 const glass=put(root,polar([[.001,12.97],[8,12.82],[13,12.45],[16.5,11.9],[17.8,11.4],[18.55,11]]),MAT.crystal)
 glass.renderOrder=1
}

/** The twin flags of the logo: a Swiss cross in one piece beside four squares. */
const CROSS:Pair[]=[[-1.64,1.22],[-1.64,.41],[-2.45,.41],[-2.45,-.41],[-1.64,-.41],[-1.64,-1.21],[-.82,-1.21],[-.82,-.41],[-.03,-.41],[-.03,.41],[-.82,.41],[-.82,1.22]]
const logoShapes=()=>{
 const shapes=[CROSS]
 flags((x,y,w,h)=>{if(x>-.1)shapes.push([[x+.04,y+.04],[x+w-.04,y+.04],[x+w-.04,y+h-.04],[x+.04,y+h-.04]])})
 return shapes
}

/* ---------- Crown and chime button ---------- */

const CROWN=65.5*deg,PUSHER=115.8*deg

function buildControls(root:T.Object3D){
 const crown=groupAt(root,0,0,0,pi/2-CROWN)
 flutedCrown(crown,{x:20.35,z:5.3,radius:3.25,length:3,neck:2,neckLen:.35,flutes:28,cut:.22,dome:.12,body:polish,cap:satin})
 const mark=groupAt(crown,23.62,0,5.3)
 mark.rotation.set(pi/2,pi/2,0)
 for(const shape of logoShapes())slab(mark,shape.map(([x,y]):Pair=>[x*.7,y*.7]),bright,0,.1,.02)
 const button=groupAt(root,0,0,0,pi/2-PUSHER)
 slab(button,[[20,-3.6],[20.9,-3.6],[21.5,-2.9],[21.5,2.9],[20.9,3.6],[20,3.6]],satin,3.35,3.9,.25)
 slab(button,[[21,-2.7],[21.9,-2.7],[22.3,-2.2],[22.3,2.2],[21.9,2.7],[21,2.7]],polish,4.05,2.5,.3)
}

/* ---------- Back ---------- */

const backFace=once(()=>sharedStd({metalness:.75,roughness:.45,envMapIntensity:.85,map:dialCanvas(2048,17.3,c=>{
 const random=seeded(139)
 c.fillStyle='#a9a8a5';c.fillRect(-18,-18,36,36)
 for(let r=.3;r<17.3;r+=.12){c.lineWidth=.07;c.strokeStyle=`rgba(${random()>.5?'255,255,255':'40,40,40'},${.05+random()*.1})`;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 // A shallow hollow with rings of sound: crescents that taper to their ends.
 c.fillStyle='rgba(60,60,58,.14)';c.beginPath();c.arc(0,0,12.6,0,tau);c.fill()
 c.fillStyle='#5e5d5a'
 for(let i=0;i<7;i++){
  const r=1.7+i*1.55,half=i%2?.55:.68
  for(let k=0;k<4;k++){
   const mid=k*pi/2
   c.beginPath()
   for(let j=0;j<=20;j++){const t=j/10-1,a=mid+half*t,R=r+.34*(1-t*t);c.lineTo(R*cos(a),R*sin(a))}
   for(let j=20;j>=0;j--){const t=j/10-1,a=mid+half*t,R=r-.34*(1-t*t);c.lineTo(R*cos(a),R*sin(a))}
   c.fill()
  }
 }
 c.fillStyle='#4c4b49'
 const font='600 1.35px "Century Gothic", Futura, Montserrat, Arial',R=14.6
 along(c,'CHRISTOPHER WARD',325,395,R,font)
 // The other words stand with their feet toward the edge.
 const under=(text:string,from:number,to:number)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  ;[...text].forEach((l,i)=>{c.save();c.rotate((from+(to-from)*(i+.5)/text.length-180)*deg);c.fillText(l,0,R);c.restore()})
 }
 under('TITANIUM - 3ATM',146,90)
 under('SWISS MADE',202,158)
 under('ACP-881',258,228)
})}))

function buildBack(root:T.Object3D){
 put(root,polar([[17.3,1.35],[17.3,.55],[16.9,.25]]),satin)
 put(root,new T.CircleGeometry(16.9,128).rotateY(pi),backFace(),0,0,.25)
 // Two pairs of raised screws beside the lugs.
 for(const angle of [43,137,223,317]){
  const a=angle*deg,x=18.3*sin(a),y=18.3*cos(a)
  coin(root,bright,.85,.95,.6,x,y)
  box(root,black,x,y,.93,1.2,.2,.08,.01).rotation.z=a
 }
}

/* ---------- Dial ---------- */

/** Cielo, a pale blue with a sunray brush. */
const ground=once(()=>sunray(dialCanvas(64,DIAL_R,()=>{}),{shade:new T.Color('#5d7c98'),highlight:new T.Color('#aac4da'),lettering:new T.Color('#ffffff')}))

/** A slotted screw head. */
function screw(p:T.Object3D,[x,y]:Pair,r:number,z:number,turn:number){
 coin(p,steelShade,r*1.18,z,.16,x,y)
 coin(p,gleam,r,z,.3,x,y)
 const slot=box(p,black,x,y,z+.32,r*1.75,r*.22,.06,.01)
 slot.rotation.z=turn
}
/** A ruby in a polished setting. */
function jewel(p:T.Object3D,[x,y]:Pair,r:number,z:number){
 coin(p,steelShade,r*1.16,z,.2,x,y)
 coin(p,gleam,r,z,.35,x,y)
 coin(p,ruby,r*.66,z+.3,.14,x,y)
 coin(p,bright,r*.2,z+.42,.06,x,y)
}
/**
 * The polished chamfer round the top of a part: white where an edge looks up and to the left, toward the
 * light of the maker's photo, and dark on the other side.
 */
function chamfer(p:T.Object3D,pts:Pair[],z:number,w=.2){
 let area=0
 pts.forEach(([x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];area+=x*v-u*y})
 const way=area>0?1:-1
 pts.forEach(([x,y],i)=>{
  const [u,v]=pts[(i+1)%pts.length],length=Math.hypot(u-x,v-y)
  if(length<.05)return
  const nx=(v-y)/length*way,ny=-(u-x)/length*way,lit=-nx*.55+ny*.84
  slab(p,[[x,y],[u,v],[u-nx*w,v-ny*w],[x-nx*w,y-ny*w]],lit>.25?gleam:lit<-.25?steelShade:brushed,z,.05,.008)
 })
}
const circle=(r:number,x=0,y=0,n=48):Pair[]=>Array.from({length:n},(_,i)=>[x+r*cos(i*tau/n),y+r*sin(i*tau/n)])
/** A wire between two clock angles on a circle about `centre`. */
function sector(r:number,width:number,from:number,to:number,[cx,cy]:Pair):Pair[]{
 const n=max(8,Math.ceil(abs(to-from)/3))
 const rim=(radius:number)=>Array.from({length:n+1},(_,i):Pair=>{const a=(from+(to-from)*i/n)*deg;return [cx+radius*sin(a),cy+radius*cos(a)]})
 return [...rim(r+width/2),...rim(r-width/2).reverse()]
}

/** A place read from a closer crop of the left of the photo, 46.875 px/mm around (-10, 4). */
const left=(x:number,y:number):Pair=>[-10+(x-375)/46.875,4+(375-y)/46.875]
const west=(...p:[number,number][])=>p.map(([x,y])=>left(x,y))

/** The steel gong: one wire that runs round twice and turns back on itself at two o'clock. */
function gong(p:T.Object3D){
 const Z=.55,H=.5
 // Radius and centre of each run, fitted to the maker's photo.
 const inner:[number,Pair]=[15.6,[-.1,.3]],outer:[number,Pair]=[17.12,[-.04,.12]]
 for(const [[radius,centre],end] of [[inner,277],[outer,276]] as const){
  slab(p,sector(radius,.68,47,end,centre),brushed,Z,H,.1)
  slab(p,sector(radius,.44,47.5,end-.5,centre),gleam,Z+H,.16,.05)
  slab(p,sector(radius-.55,.3,48,end,centre),shadow,.02,.02,.005).castShadow=false
 }
 const a=47*deg,end=([r,[x,y]]:[number,Pair]):Pair=>[x+r*sin(a),y+r*cos(a)]
 const i=end(inner),o=end(outer),cx=(i[0]+o[0])/2,y0=(i[1]+o[1])/2,half=Math.hypot(o[0]-i[0],o[1]-i[1])/2
 const turn:Pair[]=[],back:Pair[]=[]
 for(let k=0;k<=16;k++){
  // Half a circle round the end of the two runs, bulging anticlockwise.
  const t=k/16*pi,x=cos(t)*sin(a)-sin(t)*cos(a),y=cos(t)*cos(a)+sin(t)*sin(a)
  turn.push([cx+(half+.33)*x,y0+(half+.33)*y])
  back.push([cx+(half-.33)*x,y0+(half-.33)*y])
 }
 slab(p,[...turn,...back.reverse()],gleam,Z,H+.1,.14)
 // Its foot, screwed down at ten o'clock.
 const block=smooth(west([172,62],[200,38],[240,27],[275,34],[297,62],[297,100],[280,140],[255,185],[235,230],[215,262],[160,245],[112,222],[125,175],[140,125]),4)
 slab(p,block,gunmetal,.2,1.2,.2)
 const arm=smooth(west([112,222],[165,240],[215,262],[175,305],[142,385],[118,480],[113,570],[122,660],[140,735],[112,715],[98,620],[88,520],[75,440],[40,385],[55,320]),3)
 slab(p,arm,silver,.2,1.1,.12)
 screw(p,left(157,222),1.25,1.4,1.57)
 screw(p,left(217,116),.4,1.4,.5)
 screw(p,left(104,340),.4,1.4,2.2)
}

/** The two skeleton bridges that carry the dial for the hours. */
function wings(p:T.Object3D){
 for(const side of [1,-1]){
  const m=(pts:[number,number][])=>west(...pts).map(([x,y]):Pair=>[side*x,y])
  const outline=m([[176,452],[192,385],[228,278],[262,196],[355,146],[440,124],[448,165],[435,195],[456,245],[470,295],[405,318],[345,348],[262,412],[182,458]])
  const hole=m([[368,190],[388,178],[432,172],[440,190],[444,240],[425,258],[395,268],[368,262],[352,238],[354,210]])
  put(p,shapeWithHoles(outline,[hole],.9,.18),silver,0,0,.5)
  put(p,shapeWithHoles(outline,[hole],.4,.1),flank,.08,-.34,0)
  put(p,shapeWithHoles(outline,[hole],.02,0),shadow,.1,-.5,.02).castShadow=false
  slab(p,m([[180,440],[262,394],[345,332],[466,282],[470,295],[345,348],[262,412],[182,458]]),steelShade,1.45,.14,.03)
  const [x,y]=left(302,270)
  screw(p,[side*x,y],.75,1.45,side*.5)
 }
}

/** A toothed wheel with curved slots. */
function gear(p:T.Object3D,[x,y]:Pair,r:number,teeth:number,z:number,slots:number,material:T.Material=gearMetal){
 const outline:Pair[]=[]
 for(let i=0;i<teeth;i++)for(const [f,d] of [[0,-.2],[.2,.03],[.5,.03],[.7,-.2]]){const a=(i+f)*tau/teeth;outline.push([x+(r+d)*cos(a),y+(r+d)*sin(a)])}
 const holes:Pair[][]=[]
 for(let i=0;i<slots;i++){
  const a0=(i+.22)*tau/slots,a1=(i+.78)*tau/slots,rim=(radius:number)=>Array.from({length:9},(_,k):Pair=>{const a=a0+(a1-a0)*k/8;return [x+radius*cos(a),y+radius*sin(a)]})
  holes.push([...rim(r*.68),...rim(r*.53).reverse()])
 }
 put(p,shapeWithHoles(outline,holes,.3,.04),material,0,0,z)
 coin(p,bright,r*.1,z+.3,.1,x,y)
}

/** Hammer, levers and the beak that shows whether the chime is on. */
function chime(p:T.Object3D){
 // Hammer, at the left.
 slab(p,trace([195,812],[255,790],[325,764],[345,790],[385,880],[430,955],[462,975],[455,1005],[420,1012],[370,985],[310,935],[250,875]),bright,.55,.9,.22)
 slab(p,trace([232,806],[305,785],[325,795],[370,885],[385,930],[375,955],[350,950],[300,915],[262,862]),dark,1.3,.22,.08)
 chamfer(p,trace([195,812],[255,790],[325,764],[345,790],[385,880],[430,955],[462,975],[455,1005],[420,1012],[370,985],[310,935],[250,875]),1.68,.3)
 // Two curved levers below it, each two rails round a slot and a rounded triangle.
 // Read from a closer crop, 46.875 px/mm around a point 9.5 mm below the middle. The right one mirrors the left.
 for(const side of [1,-1]){
  const low=(pts:[number,number][])=>pts.map(([x,y]):Pair=>[side*(x-378)/46.875,-9.5+(375-y)/46.875])
  const outline=low([[42,268],[82,300],[150,345],[250,386],[356,401],[356,602],[300,590],[220,540],[130,472],[62,388],[20,345],[10,300]])
  const window=low([[108,368],[135,362],[186,388],[262,412],[334,424],[334,446],[300,462],[262,470],[232,462],[172,436],[128,402]])
  const holes=[window]
  put(p,shapeWithHoles(outline,holes,1.25,.12),silver,0,0,0)
  put(p,shapeWithHoles(outline,holes,.4,.1),flank,.08,-.3,0)
  put(p,shapeWithHoles(outline,holes,.02,0),shadow,.1,-.45,.02).castShadow=false
  for(const edge of [outline,...holes])chamfer(p,edge,1.34,.18)
 }
 screw(p,at(645,1132),.75,1.3,.55)
 screw(p,at(765,1132),.75,1.3,-.55)
 jewel(p,at(432,994),.98,1.55)
 jewel(p,at(981,992),.94,1.45)
 slab(p,trace([990,968],[1083,940],[1040,985],[1008,1006]),black,1.1,.3,.06)
 // The work that lifts the hammer: a brushed plate at its pivot and thin steel arms, with the dial between them.
 const part=(pts:[number,number][],z:number,h:number,material:T.Material,edge=.08)=>{
  // Read from a closer crop of the photo, 39.5 px/mm around a point 9 mm below the middle.
  const outline=pts.map(([x,y]):Pair=>[(x-375)/39.5,-9+(375-y)/39.5])
  slab(p,outline,material,0,z+h,.06)
  chamfer(p,outline,z+h+.02,edge)
 }
 part([[600,125],[640,108],[700,66],[718,85],[660,160],[655,258],[610,262],[596,282],[545,325],[520,268],[585,225],[588,170],[566,150]],.5,.8,brushed,.1)
 part([[603,45],[655,38],[662,85],[630,100],[600,82]],.3,.7,brushed)
 part([[150,212],[200,218],[330,190],[430,164],[560,136],[604,128],[610,155],[570,162],[436,192],[335,214],[204,245],[152,230]],1.0,.55,silver)
 part([[98,296],[132,240],[158,228],[180,250],[172,268],[132,316],[104,322]],.9,.6,silver)
 part([[170,250],[345,258],[395,232],[500,172],[512,190],[410,250],[362,283],[176,276]],.8,.45,brushed,.06)
 part([[196,289],[340,272],[342,283],[198,300]],.7,.4,gleam,.02)
 part([[356,262],[440,218],[560,188],[564,198],[446,232],[372,276],[352,282]],.9,.4,gleam,.02)
 part([[322,135],[385,128],[440,160],[440,285],[410,318],[328,318]],.1,.3,frost)
 for(const [x,y] of [[650,63]]){const [u,v]:Pair=[(x-375)/39.5,-9+(375-y)/39.5];coin(p,steelShade,.45,0,1.3,u,v);coin(p,gleam,.3,1.3,.15,u,v)}
 jewel(p,at(920,843),.6,1.6)
 jewel(p,at(663,968),.42,.65)
 screw(p,at(895,932),.72,1.4,1.0)
 screw(p,at(524,872),.62,1.1,.8)
 screw(p,at(716,890),.45,1.6,0)
 for(const [x,y] of [[823,861],[861,856],[698,916],[596,1008]]){const [u,v]=at(x,y);coin(p,flank,.55,0,1.8,u,v);coin(p,steelShade,.22,1.75,.1,u,v)}
 // Cam wheel with six notches.
 const [cx,cy]=at(1068,810),cam:Pair[]=[]
 for(let i=0;i<6;i++)for(const [f,r] of [[0,1.62],[.12,1.95],[.62,1.95],[.74,1.62]]){const a=(i+f)*tau/6;cam.push([cx+r*cos(a),cy+r*sin(a)])}
 slab(p,cam,gunmetal,0,1.5,.14)
 chamfer(p,cam,1.64,.2)
 screw(p,[cx,cy],1.2,1.5,1.05)
}

const sunburst=once(()=>sharedStd({metalness:.4,roughness:.35,envMapIntensity:1,map:canvasTex(256,256,c=>{
 const random=seeded(7)
 c.fillStyle='#b9bec2';c.fillRect(0,0,256,256);c.translate(128,128)
 for(let i=0;i<220;i++){const a=random()*tau;c.strokeStyle=`rgba(${random()>.5?'255,255,255':'50,55,60'},.35)`;c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(190*cos(a),190*sin(a));c.stroke()}
})}))
/** The wheel under the dial for the hours, on its stem. */
function winder(p:T.Object3D){
 slab(p,trace([668,770],[742,770],[742,865],[668,865]),black,.05,.2,.02)
 gear(p,at(705,740),2.05,30,.9,0,steelShade)
 const [x,y]=at(705,740)
 coin(p,gunmetal,1.3,1.2,.3,x,y)
 put(p,new T.CircleGeometry(1.1,48),sunburst(),x,y,1.52).castShadow=false
}

/** The floating dial for hours and minutes. */
const SUB=at(703,396),SUB_R=8.45,SUB_IN=6.5,SUB_Z=2.75
const ringPrint=once(()=>sharedStd({transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,map:dialCanvas(1024,SUB_R,c=>{
 const random=seeded(41)
 for(let i=0;i<2600;i++){const a=random()*tau,r=SUB_IN+random()*(SUB_R-SUB_IN);c.fillStyle=`rgba(${random()>.5?'255,255,255':'70,70,70'},.18)`;c.fillRect(r*cos(a),r*sin(a),.09,.09)}
 c.fillStyle='#232425'
 for(let i=0;i<60;i++)if(i%5){c.save();c.rotate(i*tau/60);c.fillRect(-.05,-6.98,.1,.4);c.restore()}
 // The words stand upright, with their feet toward the edge.
 c.font='700 .64px "Century Gothic", Futura, Montserrat, Arial';c.textAlign='center';c.textBaseline='middle'
 for(const [text,from,to] of [['SWISS',201,185.5],['MADE',174,161]] as const){
  // Each letter takes the share of the arc that its width asks for.
  const widths=[...text].map(l=>c.measureText(l).width+.07),total=widths.reduce((sum,w)=>sum+w,0)
  let done=0
  ;[...text].forEach((l,i)=>{c.save();c.rotate((from+(to-from)*(done+widths[i]/2)/total-180)*deg);c.fillText(l,0,7.75);c.restore();done+=widths[i]})
 }
})}))

function hours(p:T.Object3D){
 const g=groupAt(p,SUB[0],SUB[1],SUB_Z)
 gear(g,[0,.15],3.85,72,-1.45,6)
 put(g,new T.RingGeometry(1.75,1.95,96),steelShade,0,.15,-1.1)
 gear(g,[0,-4.55],3.05,58,-1.75,5)
 for(const [x,y,radius] of [[0,.15,3.85],[0,-4.55,3.05]])put(g,new T.RingGeometry(radius*.96,radius+.28,96),shadow,x+.1,y-.22,-2.74).castShadow=false
 gear(g,[0,-4.45],.65,11,-1.2,0,steelShade)
 // Four arms run into one rounded hub.
 const hub=smooth(trace([450,374],[540,355],[620,348],[660,340],[703,326],[746,340],[786,350],[866,360],[955,376],[948,402],[862,388],[800,382],[775,400],[790,425],[850,432],[945,456],[932,484],[840,462],[780,458],[745,480],[703,488],[661,480],[626,458],[566,462],[474,486],[462,458],[556,434],[616,428],[631,400],[606,382],[544,388],[456,402]).map(([x,y]):Pair=>[x-SUB[0],y-SUB[1]]),4)
 slab(g,hub,silver,-.5,.45,.08)
 chamfer(g,hub,.04,.09)
 coin(g,silver,2.1,-.55,.55)
 coin(g,flank,1.3,0,.12)
 put(g,shapeWithHoles(circle(SUB_R,0,0,128),[circle(SUB_IN,0,0,128)],.5,.08),silver,0,0,-.5)
 put(g,new T.RingGeometry(SUB_R-.3,SUB_R-.1,128),gleam,0,0,.09)
 put(g,new T.RingGeometry(SUB_IN+.08,SUB_IN+.22,128),gleam,0,0,.09)
 put(g,new T.RingGeometry(SUB_IN+.05,SUB_R-.08,128),ringPrint(),0,0,.1).castShadow=false
 const marker=(angle:number,x:number)=>{
  const m=groupAt(g,0,0,0,-angle*deg)
  const n=groupAt(m,x,0,0)
  chamfered(n,bright,7.12,x?.62:.82,2.3,.42,.12,.02)
  box(n,MAT.whiteLume,0,7.12,.48,x?.3:.46,1.98,.08,.02)
 }
 marker(0,-.5);marker(0,.5)
 for(let i=1;i<12;i++)marker(i*30,0)
 const blade=(name:'hour'|'minute',angle:number,z:number,length:number,w:number)=>{
  const hand=handAt(g,name,z,angle*deg)
  slab(hand,[[-.3,0],[-w/2,length*.3],[-w/2,length-.35],[-.1,length],[.1,length],[w/2,length-.35],[w/2,length*.3],[.3,0]],bright,0,.16,.05)
  slab(hand,[[-w/2+.17,length*.36],[w/2-.17,length*.36],[w/2-.17,length-.45],[-w/2+.17,length-.45]],MAT.whiteLume,.16,.05,.01)
  slab(hand,[[0,.6],[w/2-.03,length*.31],[w/2-.03,length-.37],[.08,length-.04]],steelShade,.165,.02,.004)
  coin(hand,polish,name==='hour'?1.05:.85,-.02,.2)
 }
 blade('hour',56.9,.55,5.7,.78)
 blade('minute',-49.5,.86,7.95,.7)
 coin(g,flank,.72,1.0,.14)
 put(g,polar([[.52,0],[.42,.2],[.25,.3],[.001,.34]],0,0,48),gleam,0,0,1.14)
}

/** The bird's song, printed in pale blue beside the beak. */
const song=once(()=>sharedStd({transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(256,768,c=>{
 c.scale(256/2,768/6)
 c.strokeStyle='#5f93b4';c.lineWidth=.17;c.lineCap='round';c.lineJoin='round'
 c.stroke(new Path2D('M.2 1.05L.55 .3L.55 1.25L.9 .55L.9 1.55L1.2 .9L1.2 1.85L1.5 1.2L1.52 2.1L1.75 1.65L1.7 2.4'))
 c.stroke(new Path2D('M1.55 2.9Q1.4 4.4 .35 5.5'))
})}))

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL_R,128),ground()).castShadow=false
 gong(p)
 wings(p)
 chime(p)
 winder(p)
 hours(p)
 const [x,y]=at(1080,985)
 put(p,new T.PlaneGeometry(2,6),song(),x,y,.02).castShadow=false
}

/* ---------- Bracelet ---------- */

const logo=once(()=>engraving(8,4.4,c=>{
 c.fillStyle='#dededb'
 for(const shape of logoShapes()){c.beginPath();for(const [x,y] of shape)c.lineTo(x*1.2,-y*1.2);c.fill()}
}))
/** The Bader clasp: a long brushed cover with the two flags, and a button on each flank. */
const bader:ClaspStyle={half:17,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,end=17.2,joint=-9
 const cover=space.piece('clasp-cover',12,joint,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.7,low,face:satin,edge:polish,bevel:.28})
 // A bevelled strip stands off each flank behind a fine line.
 for(const s of [-1,1])cover.tile({x:[s*w*.7-.09,s*w*.7+.09],s:[-end+.3,end-.3],top:top+.72,low:top+.6,face:steelShade,bevel:.02})
 cover.decal(logo(),8,4.4,6,top+.7)
 cover.pushers(8.5,(top+low)/2+.1,w+.1,[.8,4.6,1.6],satin)
 cover.done()
 const link=space.piece('clasp-link',12,-end,top)
 link.tile({x:[-w+.3,w-.3],s:[-end,joint-.07],top:top+.3,low,face:satin,edge:polish,bevel:.24})
 link.done()
 foldOver(space,end)
}}

export function belCanto(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildControls(root)
 buildBack(root)
 buildDial(root)
 // The end links stop outside the case ring, or they show through the dial at 12 and 6.
 const fit={top:(y:number)=>lugTop(y),startY:LENGTH-1.4,startZ:2.7,width:22,claspWidth:18,from:19.6,bend:19.8,alloy:'titanium' as const}
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,bader,false,{centreShare:.48}))
 return root
}

export const models:Models={
 'christopher-ward-bel-canto':belCanto
}
