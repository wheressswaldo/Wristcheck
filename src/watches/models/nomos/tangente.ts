import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,flutedCrown,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {GLASHUTTE,NOMOS,NUM_10,NUM_12,NUM_2,NUM_4,NUM_8} from '../../print/tangente-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi}=Math
const deg=pi/180

const steel=metal('steel','polish')
const steelHand=metal('steel','hand')
const blued=metal('blued','hand')

// Published for Ref. 101: 35.0 mm diameter x 45.0 mm lug-to-lug x 6.2 mm height, 18 mm lug width -> 16 mm buckle.
const DIAL_R=15.82
const DIAL_Z=4.72
const SUB_Y=-6.54
const SUB_R=4.80
const SUB_DEPTH=0.15

const dialMat=once(()=>sharedStd({
 roughness:.58,metalness:.05,envMapIntensity:.40,
 map:dialCanvas(2048,DIAL_R,c=>{
  c.fillStyle='#f6f6f5'
  c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)
  // Subtle galvanized white silver-plated micro-grain
  const rand=seeded(101)
  for(let i=0;i<6000;i++){
   const x=(rand()*2-1)*DIAL_R,y=(rand()*2-1)*DIAL_R
   c.fillStyle=rand()>.5?'rgba(255,255,255,.22)':'rgba(195,197,202,.10)'
   c.fillRect(x,y,.09,.09)
  }
  // 60-minute perimeter track (5-minute ticks bold, 1-minute ticks hairline; r = 14.09..14.85 mm)
  c.fillStyle='#191b1e'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   const five=i%5===0
   const w=five?.23:.095
   c.fillRect(-w/2,-14.85,w,.76)
   c.restore()
  }
  // Alternating radial hour bars at 1, 3, 5, 7, 9, 11
  for(const hr of [1,3,5,7,9,11]){
   c.save();c.rotate(hr*30*deg)
   c.fillRect(-.11,-13.41,.22,3.38)
   c.restore()
  }
  // Traced Bauhaus numerals (12, 2, 4, 8, 10) and NOMOS GLASHÜTTE wordmark
  for(const d of [NUM_12,NUM_2,NUM_4,NUM_8,NUM_10,NOMOS,GLASHUTTE]){
   c.fill(new Path2D(d),'evenodd')
  }
  // Crisp umlaut dots centered symmetrically over the two stems of U in GLASHÜTTE
  for(const ux of [.57,.79]){
   c.beginPath();c.arc(ux,-5.46,.042,0,tau);c.fill()
  }
  // Curved "MADE IN GERMANY" cleanly outside the 6 o'clock minute track
  c.save()
  c.fillStyle='#15171a'
  c.textAlign='center';c.textBaseline='middle'
  const chars=[...'MADE IN GERMANY']
  const step=.0385
  for(let i=0;i<chars.length;i++){
   const ch=chars[i]
   if(ch===' ')continue
   const a=((chars.length-1)/2-i)*step
   c.save()
   c.rotate(a)
   c.translate(0,15.19)
   c.scale(.01,.01)
   c.font='500 34px Arial,Helvetica,sans-serif'
   c.fillText(ch,0,0)
   c.restore()
  }
  c.restore()
 })
}))

const subDialMat=once(()=>{
 const map=dialCanvas(1024,SUB_R+.06,c=>{
  c.fillStyle='#f3f3f2'
  c.fillRect(-5,-5,10,10)
  // Fine concentric snailed (azurage) grooves
  for(let r=.38;r<SUB_R;r+=.125){
   c.beginPath();c.arc(0,0,r,0,tau)
   c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=.045;c.stroke()
   c.beginPath();c.arc(0,0,r+.055,0,tau)
   c.strokeStyle='rgba(165,168,174,.14)';c.lineWidth=.045;c.stroke()
  }
  // Subtle recessed rim shadow
  const grad=c.createRadialGradient(0,0,SUB_R-.28,0,0,SUB_R+.04)
  grad.addColorStop(0,'rgba(0,0,0,0)')
  grad.addColorStop(.82,'rgba(0,0,0,.025)')
  grad.addColorStop(1,'rgba(0,0,0,.11)')
  c.fillStyle=grad;c.beginPath();c.arc(0,0,SUB_R+.04,0,tau);c.fill()
  // 12 radial sub-seconds ticks (cardinals slightly bolder and stubbier, matching photo)
  c.fillStyle='#191b1e'
  for(let i=0;i<12;i++){
   c.save();c.rotate(i*30*deg)
   const card=i%3===0
   const w=card?.24:.12
   c.fillRect(-w/2,-4.02,w,card?.74:.78)
   c.restore()
  }
 })
 const bump=dialCanvas(512,SUB_R+.06,c=>{
  c.fillStyle='#808080';c.fillRect(-5,-5,10,10)
  for(let r=.38;r<SUB_R;r+=.125){
   c.beginPath();c.arc(0,0,r,0,tau)
   c.strokeStyle='#b4b4b4';c.lineWidth=.05;c.stroke()
   c.beginPath();c.arc(0,0,r+.06,0,tau)
   c.strokeStyle='#5a5a5a';c.lineWidth=.05;c.stroke()
  }
 })
 bump.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap:bump,bumpScale:.08,roughness:.54,metalness:.06,envMapIntensity:.42})
})

const backEngraving=once(()=>engraving(28,28,c=>{
 c.fillStyle='#4a4c50'
 c.textAlign='center';c.textBaseline='middle'
 // Centered NOMOS / GLASHÜTTE
 c.save();c.scale(.01,.01)
 c.font='300 240px Arial,Helvetica,sans-serif'
 const nomos=[...'NOMOS']
 for(let i=0;i<nomos.length;i++)c.fillText(nomos[i],(i-2)*315,-120)
 c.font='400 122px Arial,Helvetica,sans-serif'
 const glash=[...'GLASHÜTTE']
 for(let i=0;i<glash.length;i++)c.fillText(glash[i],(i-4)*144,105)
 c.restore()
 // Bottom perimeter arc: TANGENTE 68725
 const text='TANGENTE  68725',step=.072
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch===' ')continue
  const a=((text.length-1)/2-i)*step
  c.save();c.rotate(a);c.translate(0,11.35);c.scale(.01,.01)
  c.font='400 84px Arial,Helvetica,sans-serif'
  c.fillText(ch,0,0)
  c.restore()
 }
}))

const crownEngraving=once(()=>engraving(4.4,4.4,c=>{
 c.fillStyle='#5a5c60'
 c.textAlign='center';c.textBaseline='middle'
 const word=[...'NOMOS'],step=.31
 for(let i=0;i<word.length;i++){
  const a=(i-(word.length-1)/2)*step
  c.save();c.rotate(a);c.translate(0,-1.42);c.scale(.01,.01)
  c.font='500 44px Arial,Helvetica,sans-serif'
  c.fillText(word[i],0,0)
  c.restore()
 }
}))

const buckleEngraving=once(()=>engraving(8.8,2.0,c=>{
 c.fillStyle='#5b5d61'
 c.textAlign='center';c.textBaseline='middle'
 c.scale(.01,.01)
 c.font='400 112px Arial,Helvetica,sans-serif'
 const word=[...'NOMOS']
 for(let i=0;i<word.length;i++)c.fillText(word[i],(i-2)*165,0)
}))

// Smooth black Horween Genuine Shell Cordovan leather with black tonal edge stitching
const cordovan=once(()=>{
 const size=512
 const map=canvasTex(size,size,c=>{
  c.fillStyle='#191a1c';c.fillRect(0,0,size,size)
  const rand=seeded(1010)
  for(let i=0;i<3000;i++){
   c.fillStyle=rand()>.5?'rgba(255,255,255,.018)':'rgba(0,0,0,.04)'
   c.beginPath();c.ellipse(rand()*size,rand()*size,2+rand()*8,1+rand()*4,rand()*pi,0,tau);c.fill()
  }
  // Crisp tonal black saddle stitching with recessed needle-hole accents
  for(const x of [36,476]){
   c.fillStyle='rgba(0,0,0,.62)';c.fillRect(x-5,0,10,size)
   for(let i=0;i<8;i++){
    const y0=(i+.14)*size/8,len=size/8*.68
    c.fillStyle='#0a0a0c'
    c.beginPath();c.arc(x,y0-2,3.2,0,tau);c.fill()
    c.fillStyle='#313338'
    c.beginPath();c.roundRect(x-3,y0,6,len,3);c.fill()
   }
  }
 })
 map.wrapT=T.RepeatWrapping;map.repeat.set(1,6)
 const bump=canvasTex(size,size,c=>{
  c.fillStyle='#868686';c.fillRect(0,0,size,size)
  const rand=seeded(1011)
  for(let i=0;i<4500;i++){
   const v=122+Math.floor(rand()*24)
   c.fillStyle=`rgb(${v},${v},${v})`
   c.beginPath();c.arc(rand()*size,rand()*size,1+rand()*3,0,tau);c.fill()
  }
  for(const x of [36,476]){
   c.fillStyle='#383838';c.fillRect(x-6,0,12,size)
   for(let i=0;i<8;i++){
    const y0=(i+.14)*size/8,len=size/8*.68
    c.fillStyle='#1c1c1c'
    c.beginPath();c.arc(x,y0-2,3.5,0,tau);c.fill()
    c.fillStyle='#ececec'
    c.beginPath();c.roundRect(x-4,y0,8,len,4);c.fill()
   }
  }
 })
 bump.wrapT=T.RepeatWrapping;bump.repeat.set(1,6)
 bump.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap:bump,bumpScale:.52,roughness:.37,metalness:0,envMapIntensity:.62})
})

const cordovanLining=once(()=>sharedStd({color:0x4a4945,roughness:.84,metalness:0,envMapIntensity:.24}))

function buildDialPlate(dial:T.Group){
 // Main dial disc with a real circular cutout for the recessed small seconds sub-dial
 const outer=new T.Shape()
 outer.absarc(0,0,DIAL_R,0,tau,false)
 const hole=new T.Path()
 hole.absarc(0,SUB_Y,SUB_R,0,tau,true)
 outer.holes.push(hole)
 const plate=new T.ExtrudeGeometry(outer,{depth:SUB_DEPTH,bevelEnabled:false,curveSegments:128})
 const {position,uv}=plate.attributes
 for(let i=0;i<uv.count;i++){
  uv.setXY(i,.5+position.getX(i)/(2*DIAL_R),.5+position.getY(i)/(2*DIAL_R))
 }
 put(dial,plate,dialMat(),0,0,-SUB_DEPTH)
 // Recessed snailed sub-dial disc
 put(dial,new T.CircleGeometry(SUB_R+.05,96),subDialMat(),0,SUB_Y,-SUB_DEPTH+.005)
 // Crisp beveled wall around the recessed sub-dial
 const rim=polar([[SUB_R-.04,-SUB_DEPTH],[SUB_R-.01,-SUB_DEPTH+.05],[SUB_R+.02,0]],0,0,96)
 put(dial,rim,sharedStd({color:0xf2f2f3,roughness:.55,metalness:.04,envMapIntensity:.40}),0,SUB_Y,0)
}

function buildHands(dial:T.Group){
 // Central pinion shaft connecting dial up through both hands (stops cleanly below steelHand cap)
 coin(dial,steel,.40,-.02,.82)

 // Hour hand (no tail, slender tempered blued baton)
 const hr=handAt(dial,'hour',.36,54.84*deg)
 slab(hr,[[-.24,0],[-.18,9.15],[0,9.33],[.18,9.15],[.24,0]],blued,0,.095,.018)
 coin(hr,blued,1.04,0,.13)

 // Minute hand (no tail, slender tempered blued baton)
 const minH=handAt(dial,'minute',.72,-71.70*deg)
 slab(minH,[[-.25,0],[-.16,14.52],[0,14.71],[.16,14.52],[.25,0]],blued,0,.095,.018)
 coin(minH,blued,1.04,0,.14)

 // Bright polished steel central pinion cap inside dark hairline ring
 coin(dial,MAT.darkVoid,.44,.84,.04)
 coin(dial,steelHand,.39,.72,.22)

 // Pinion post anchoring small seconds hand to recessed sub-dial (no floating gap!)
 coin(dial,steelHand,.22,-SUB_DEPTH-.02,.28,0,SUB_Y)

 // Recessed small seconds hand at 6 o'clock with tapered counterweight tail
 const sec=handAt(dial,'seconds',.02,-.5*deg,0,SUB_Y)
 slab(sec,[[-.11,-1.36],[0,-1.42],[.11,-1.36],[.135,0],[.095,3.92],[0,4.06],[-.095,3.92],[-.135,0]],blued,0,.075,.012)
 coin(sec,blued,.54,-.12,.22)
 coin(sec,MAT.darkVoid,.24,.08,.04)
 coin(sec,steelHand,.20,.04,.11)
}

/** Iconic NOMOS 16 mm stainless steel pin buckle: slender rounded arms and wide flat engraved top bar. */
function nomosBuckleFrame(inner:number){
 const outer=inner+1.20,near=-5,far=5.2,top=far+2.9,rOut=2.15,rIn=.85
 const s=new T.Shape()
 s.moveTo(-outer,near)
 s.lineTo(-outer,top-rOut)
 s.quadraticCurveTo(-outer,top,-outer+rOut,top)
 s.lineTo(outer-rOut,top)
 s.quadraticCurveTo(outer,top,outer,top-rOut)
 s.lineTo(outer,near)
 s.lineTo(inner,near)
 s.lineTo(inner,far-rIn)
 s.quadraticCurveTo(inner,far,inner-rIn,far)
 s.lineTo(-inner+rIn,far)
 s.quadraticCurveTo(-inner,far,-inner,far-rIn)
 s.lineTo(-inner,near)
 s.closePath()
 return s
}

export function tangente35(a:number,b:number){
 const root=new T.Group()

 // Tripartite cylindrical polished stainless steel case (35.0 mm x 6.2 mm)
 // Gentle ~26-34 deg outer bezel slope so polished steel gleams bright silver instead of flat grey!
 put(root,polar([
  // Inner rehaut wall (dial edge up to crystal seat)
  [15.64,DIAL_Z-.05],[15.68,5.92],[15.72,6.08],
  // Inner bezel lip & gently sloped bright-catching polished bezel top
  [15.86,6.20],[16.38,6.06],[16.96,5.82],[17.38,5.56],[17.48,5.42],
  // Upper bezel vertical flank down to tripartite seam at z=4.38
  [17.50,5.32],[17.50,4.42],[17.44,4.38],[17.50,4.34],
  // Midcase vertical flank down to caseback step at z=1.35
  [17.50,1.42],[17.44,1.35],[17.16,1.30],[17.16,1.15]
 ],0,0,256),steel)

 // Solid continuous mirror-polished snap-on stainless steel caseback (Ref. 101): r decreasing -> normals face -Z (outward!)
 put(root,polar([
  [17.18,1.30],[16.80,.96],[16.05,.52],[15.0,.22],[13.5,.08],[10.0,.025],[5.0,.005],[0,0]
 ],0,0,192),steel)

 // Caseback laser engraving (NOMOS GLASHÜTTE + TANGENTE 68725)
 const back=groupAt(root,0,0,-.015)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(28,28),backEngraving()).castShadow=false

 // Iconic long, narrow, sharply angled uniform-thickness Tangente lugs (45.0 mm lug-to-lug, 18.0 mm inner opening)
 buildLugs(root,{
  inner:9.04,
  length:22.50,
  clip:17.32,
  edge:traced([[0,17.46],[8,15.56],[12,12.72],[14.2,10.30],[16,10.22],[19.3,10.16],[22.2,10.02],[22.5,9.78]]),
  top:traced([[0,4.34],[14,4.34],[18.9,4.34],[19.35,4.28],[19.6,4.08],[22.5,1.72]]),
  bottom:traced([[0,2.30],[14,2.30],[18.4,2.32],[18.85,2.24],[19.1,2.04],[22.5,.38]]),
  face:steel,flank:steel,edgeFinish:steel,
  fall:.08,bevel:.07,belly:.02,rake:.06,tip:.12
 })

 // Drilled lug holes centered cleanly inside the downward-angled lug tips (aligned with spring-bar axis)
 const lugHole=new T.CylinderGeometry(.34,.34,.10,20).rotateZ(pi/2)
 const lugPin=new T.CylinderGeometry(.20,.20,.08,16).rotateZ(pi/2)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  put(root,lugHole,MAT.darkVoid,sx*10.09,sy*20.4,2.15)
  put(root,lugPin,steel,sx*10.095,sy*20.4,2.15)
 }

 // Spring bars spanning between lug tips (clearing the round midcase with Tangente's signature straight-lug gap)
 const springBar=new T.CylinderGeometry(.55,.55,18.2,16).rotateZ(pi/2)
 for(const sy of [-1,1])put(root,springBar,steel,0,sy*20.4,2.15)

 // Small flat fluted steel crown with engraved NOMOS on cap
 flutedCrown(root,{x:17.46,z:3.05,radius:2.58,length:2.18,flutes:26,cut:.16,dome:.08,body:steel})
 const capPlate=put(root,new T.CircleGeometry(2.2,48),crownEngraving(),19.72,0,3.05)
 capPlate.rotation.y=pi/2
 capPlate.castShadow=false

 // Flat sapphire crystal
 put(root,polar([[0,6.20],[15.58,6.20],[15.72,6.12]],0,0,160),MAT.crystal).renderOrder=1

 // Dial + recessed snailed sub-dial + tempered blued hands
 const dial=groupAt(root,0,0,DIAL_Z)
 buildDialPlate(dial)
 buildHands(dial)

 // Black Horween Genuine Shell Cordovan strap (18 mm -> 16 mm) with NOMOS rounded stainless steel pin buckle
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,20.2,2.05,1.52)),
  width:18,buckleWidth:16,thick:2.15,round:.34,rolled:true,padding:.08,
  material:cordovan(),lining:cordovanLining(),
  holes:{pitch:6.5,before:3,after:3,shape:()=>new T.CircleGeometry(.68,24)},
  keepers:[{at:12.5,length:4.4,thick:.75},{at:19.5,length:4.4,thick:.75}],
  buckle:{
   metal:steel,
   bow:()=>0,
   bar:2.9,
   depth:1.55,
   square:true,
   prong:1.20,
   frame:{shape:nomosBuckleFrame,reach:6.70,rim:.38,sink:y=>.014*(y-2)**2},
   mark:{material:buckleEngraving(),w:8.8,h:2.0,y:5.2+2.9*.54}
  }
 }))

 return root
}

export const models:Models={
 'nomos-tangente-35':tangente35
}
