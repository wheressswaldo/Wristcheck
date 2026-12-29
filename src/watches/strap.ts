import * as T from 'three'
import {ClaspSpace} from './clasp.ts'
import type {Piece} from './clasp.ts'
import {grid,groupAt,put,tau} from './geometry.ts'
import type {Pair} from './geometry.ts'
import {deployantLift,foldingPlate,lifted} from './deployant.ts'
import type {Deployant} from './deployant.ts'
import type {BandPath} from './links.ts'
import {MAT,canvasTex,seeded,sharedStd} from './materials.ts'

const {sin,cos,PI:pi,pow,abs,max,min,sign,round:nearest}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

let cachedLeatherMat:T.MeshStandardMaterial|undefined
/** Black grained calfskin with a stitched edge. One tile covers the width of the strap and about 12 mm of its length. */
export function blackCalf(){
 if(cachedLeatherMat)return cachedLeatherMat
 const size=512
 // Pebbles about a millimetre wide, with a soft crease between neighbours.
 const cols=19,rows=13,points:[number,number][]=[]
 const rand=seeded(401)
 for(let i=0;i<cols*rows;i++)points.push([rand(),rand()])
 const height=canvasTex(size,size,c=>{
  const image=c.createImageData(size,size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const gx=x/size*cols,gy=y/size*rows,cx=Math.floor(gx),cy=Math.floor(gy)
   let first=9,second=9,near=0,next=0
   for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
    const cell=(cy+j+rows)%rows*cols+(cx+i+cols)%cols,[px,py]=points[cell]
    const d=Math.hypot(cx+i+px-gx,(cy+j+py-gy)*.85)
    if(d<first){second=first;next=near;first=d;near=cell}else if(d<second){second=d;next=cell}
   }
   // Some creases are deep and others hardly show.
   const depth=30+60*((near*next*7+near+next)%11)/10
   const v=215-depth*(1-smoothstep(second-first,0,.38))-26*first
   image.data.set([v,v,v,255],(y*size+x)*4)
  }
  c.putImageData(image,0,0)
  // Black thread lies in a pressed line.
  for(const x of [29,483]){
   c.fillStyle='rgba(60,60,60,.75)';c.fillRect(x-7,0,14,size)
   for(let i=0;i<5;i++){
    c.fillStyle='#e8e8e8'
    c.beginPath();c.roundRect(x-5,(i+.12)*size/5,10,size/5*.76,5);c.fill()
   }
  }
 })
 height.wrapT=T.RepeatWrapping
 height.repeat.set(1,6)
 height.colorSpace=T.NoColorSpace
 cachedLeatherMat=sharedStd({
  color:0x131314,bumpMap:height,bumpScale:1.35,
  roughness:.44,metalness:0,envMapIntensity:.62
 })
 return cachedLeatherMat
}

let resinMat:T.MeshStandardMaterial|undefined
/** Black molded resin with a fine matt grain. One tile covers 8 mm. */
export function blackResin(){
 if(resinMat)return resinMat
 const size=256,grain=canvasTex(size,size,c=>{
  const image=c.createImageData(size,size),rand=seeded(733)
  for(let i=0;i<size*size;i++){
   const v=110+rand()*70
   image.data.set([v,v,v,255],i*4)
  }
  c.putImageData(image,0,0)
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.colorSpace=T.NoColorSpace
 return resinMat=sharedStd({color:0x1a1a1b,bumpMap:grain,bumpScale:.35,roughness:.6,metalness:0,envMapIntensity:.62})
}

export interface StrapSpec {
 path:BandPath
 /** Width at the lugs and at the buckle. */
 width:number
 buckleWidth:number
 thick:number
 material:T.Material
 /** Height gained in the middle by the padding under the leather. */
 padding?:number
 /** Exponent of the cross section. Small values give flat faces and tight edges. */
 round?:number
 /** Wraps the end around the spring bar. */
 rolled?:boolean
 /** A second, textured face laid over the middle, inset from both edges. */
 panel?:{material:T.Material;inset:number;repeat:number;start?:number;/** Covers only the half with the holes, up to `stop` mm before its tip, with round ends. */stop?:number}
 /** Leather of another colour on the side of the wrist. One tile covers its width and 12 mm of its length. */
 lining?:T.Material
 /** Length over which a strap narrows evenly from the case. Others ease to the buckle. */
 taper?:number
 buckle:Buckle
 /** Folding steel under the buckle, which joins both halves. The strap then stays closed when it comes off. */
 deployant?:Deployant
 /** Molded resin instead of leather. */
 resin?:Resin
 /** Loose end beyond the buckle. */
 tail?:number
 /** Holes at an even distance. One lies under the pin, with `before` toward the case and `after` toward the tip. */
 holes?:{pitch:number;before:number;after:number;shape:()=>T.BufferGeometry;/** Distance of the hole under the pin from the end of the buckle half. */from?:number;/** The buckle half has the same ones. */both?:boolean}
 /** The two leather loops for the tail, in mm from the end of the buckle half to the middle of each. */
 loops?:number[]
 /** Loops for the tail, from the end of the buckle half to the middle of each. A resin one is `thick`. */
 keepers?:{at:number;length:number;thick?:number;slot?:Pair;/** Round holes, as X and the way along from the middle. */dots?:{r:number;at:Pair[];/** For a shallow dish instead of a hole. */material?:T.Material}}[]
}
/** A strap from a mold, with a flat back and square flanks. S runs in mm from the case, X across. */
export interface Resin {
 /** Height added to the top, in mm, on the half with the buckle (`twelve`) or on the other. */
 relief:(x:number,s:number,twelve:boolean)=>number
 /** Height by which the back is hollow under a wave. */
 hollow?:(x:number,s:number,twelve:boolean)=>number
 /** Places along the strap with a step in the relief or the outline, which need more points. */
 steps?:number[]
 /** Half of the width, when it does not narrow evenly from `width` to `buckleWidth`. */
 half?:(s:number)=>number
 /** Radius of the edges. */
 edge?:number
}
export interface Buckle {
 metal:T.Material
 /** Outline of the frame's far bar, as offsets toward 6 o'clock for X from 0 to 1. */
 bow:(x:number)=>number
 /** Width of the bar and of the arms. */
 bar:number
 depth:number
 /** Square holes for a flat tongue, or round ones for a pin. */
 square?:boolean
 /** Width of a tongue cut from a flat strip. */
 prong?:number
 loop?:T.Material
 /** A name on the far bar, or at another place along Y. */
 mark?:{material:T.Material;w:number;h:number;y?:number}
 /**
  * A frame of another shape, for half the width between its arms. It is drawn from outside with Y toward
  * 6 o'clock and the bar that it turns on at -5, and has a hole for the strap. `reach` is where the prong ends.
  */
 frame?:{shape:(inner:number)=>T.Shape;reach:number;/** Bends it round the wrist: how much a place along Y sinks toward it. */sink?:(y:number)=>number;/** Radius of its edges. */rim?:number;/** Sets the tongue this deep, out of sight, as on a deployant that has none. */under?:number}
 /** A buckle that bends with the wrist, laid on the strap in place of a flat frame. Its prong is a peg `at` mm from the middle, hidden under the bar. */
 bent?:{at:number;build:(cover:Piece,inner:number,base:number)=>void;/** Draws another tongue in place of the peg. */tongue?:(pin:Piece)=>void}
}

/** A strap in two halves. The tail runs through the buckle and lies over the other half. */
export function buildStrap(root:T.Object3D,spec:StrapSpec){
 const {thick,width,buckleWidth,buckle,round=.42,padding=0,panel,lining,deployant,resin,holes}=spec
 // The folded steel lies between the strap and the wrist.
 const path=deployant?lifted(spec.path,deployantLift):spec.path
 const length=path.length,tail=spec.tail??min(length*.62,40),last=buckleWidth/2
 const half=(s:number)=>{
  const share=spec.taper?1-max(0,1-s/spec.taper)**1.3:smoothstep(s,4,min(52,length*.85))
  const w=resin?.half?.(s)??lerp(width,buckleWidth,share)/2
  // The tail ends in a blunt point.
  const tip=clamp((s-length-tail+7)/7,0,1)
  return w*(1-(resin?.45*(1-Math.sqrt(1-tip*tip)):tip*tip*.62))
 }
 /** Height of the padding in the middle of a half, which the tail lies on. */
 const padded=(s:number)=>padding*smoothstep(s,1,5)*(1-smoothstep(s,length*.45,length*.95))
 // Past the middle of the wrist the band climbs onto the other half.
 const place=(s:number,h:number)=>{
  const over=h+thick*.98*smoothstep(s,length-4,length+5)+(s>length?padded(2*length-s):0)
  if(s<=length)return path.above(s,over)
  const p=path.above(max(0,2*length-s),over)
  return {y:-p.y,z:p.z}
 }
 const extra=spec.rolled?18:0
 const strip=(end:number,ny:number,nx:number,cross:(u:number,s:number,turn:number)=>[number,number,number],from=0)=>{
  const station:number[]=[],grain:number[]=[]
  const g=grid(nx,ny+extra,(u,v)=>{
   const step=nearest(v*(ny+extra))-extra,s=from+max(0,step)/ny*(end-from)
   const turn=step<0?-step*pi/(2*extra):0
   const [x,h,along]=cross(u,s,turn)
   const p=place(s,h),t=s<.01?path.above(0,0).slope:null
   station.push(s)
   grain.push(step<0?turn*thick/2:s)
   return [x,p.y+(t?t.y*along:0),p.z+(t?t.z*along:0)]
  })
  g.setAttribute('station',new T.Float32BufferAttribute(station,1))
  const {uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*half(station[i])),grain[i]/length)
  return g
 }
 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi)
  side.name=twelve?'band-12':'band-6'
  side.userData.path=path
  // The buckle half stops at the bar that the pin turns on.
  const end=twelve?length-(deployant?7.4:5):length+tail
  if(resin)put(side,molded(resin,thick,end,half,place,twelve),spec.material)
  else put(side,strip(end,twelve?90:150,72,(u,s,turn)=>{
   const a=-u*tau,c=cos(a),d=sin(a),thin=lerp(1,.82,smoothstep(s,length*.6,length))
   const x=sign(c)*pow(abs(c),round*.86),flat=sign(d)*pow(abs(d),round*1.14)
   const pad=d>0?padded(s)*(1-x*x):0
   return [x*half(s),flat*thick*.5*thin*cos(turn)+pad,-thick*.5*sin(turn)]
  }),spec.material)
  if(panel&&!(twelve&&panel.stop)){
   const last=end-(panel.stop??(twelve?0:3.5))
   const g=strip(last,twelve?90:150,16,(u,s)=>{
    const wide=max(1,half(s)-panel.inset),from=panel.stop?min(wide,s-(panel.start??0),last-s):wide
    const w=wide*Math.sqrt(max(0,1-(1-from/wide)**2)),thin=lerp(1,.82,smoothstep(s,length*.6,length))
    return [(2*u-1)*w,thick*.5*thin+.04-.12*(2*u-1)**8+(panel.stop?padded(s)*(1-((2*u-1)*w/half(s))**2):0),0]
   },panel.start)
   const {uv}=g.attributes
   for(let i=0;i<uv.count;i++)uv.setXY(i,(i%17)/16,uv.getY(i)*length/panel.repeat)
   put(side,g,panel.material)
  }
  if(lining){
   const g=strip(end-(twelve?.4:7),twelve?90:150,8,(u,s)=>[(1-2*u)*(half(s)-.75),-thick*.5*(resin?1:lerp(1,.82,smoothstep(s,length*.6,length)))-.04,0])
   const {uv}=g.attributes
   for(let i=0;i<uv.count;i++)uv.setXY(i,(i%9)/8,uv.getY(i)*length/12)
   put(side,g,lining)
  }
  if(twelve&&spec.keepers)for(const {at,length:long,thick:wall=.6,slot,dots} of spec.keepers)keeper(side,path,length-at,long,wall,last+.3,thick,padded(length-at),slot,buckle.loop??spec.material,dots)
  else if(twelve)for(const at of spec.loops??[13,20]){
   // Keepers hold both layers together.
   const s0=length-at,loop=grid(64,6,(u,v)=>{
    const a=-u*tau,c=cos(a),d=sin(a),swell=.12*(1-(2*v-1)**2)
    const x=sign(c)*pow(abs(c),.3)*(last+.55+swell),h=thick*.5+sign(d)*pow(abs(d),.4)*(thick*.98+.35+swell+(d>0?padded(s0):0))
    const p=path.above(s0+(v-.5)*4.4,d<0?max(h,-thick*.5-.1):h)
    return [x,p.y,p.z]
   })
   loop.setAttribute('station',new T.Float32BufferAttribute(new Array(loop.attributes.position.count).fill(s0),1))
   const {uv,position}=loop.attributes
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(buckleWidth+1.6),.37+uv.getY(i)*4.4/length)
   put(side,loop,buckle.loop??spec.material).userData.keeper={at:s0,length:4.4}
  }
  // Height of the outer face in the middle of the strap.
  const crest=(s:number)=>thick*.5*lerp(1,.82,smoothstep(s,length*.6,length))+padded(s)
  const row=holes?Array.from({length:holes.before+holes.after+1},(_,i)=>(holes.from??6.5)+(i-holes.before)*holes.pitch):[-19.5,-13,6.5]
  if(!twelve||holes?.both)for(const at of row){
   const s=length+at,high=resin?thick*.5+resin.relief(0,s,twelve)+.03:crest(s)+.06,p=place(s,high),q=place(s+.5,high)
   if(holes&&(s<16||s>end-3||twelve&&at>-26))continue
   const hole=holes?holes.shape():buckle.square?new T.PlaneGeometry(2.6,1.7):new T.CircleGeometry(.8,24)
   hole.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
   hole.setAttribute('station',new T.Float32BufferAttribute(new Array(hole.attributes.position.count).fill(s),1))
   put(side,hole,MAT.darkVoid,0,p.y,p.z)
  }
 }
 const space=new ClaspSpace(path,buckleWidth,thick/2,-thick/2)
 buildBuckle(root,space,buckle,deployant?6:12)
 if(deployant)foldingPlate(space,deployant)
}

/** Curves the ends of a strap toward a round case of this radius, and lets them straighten over the first 7 mm. `share` below 1 follows it only in part. */
export function roundEnds(band:T.Object3D,radius:number,share=1){
 for(const name of ['band-12','band-6'])for(const mesh of band.getObjectByName(name)!.children){
  if(!(mesh instanceof T.Mesh))continue
  const {position:p,station}=mesh.geometry.attributes
  for(let i=0;i<p.count;i++){
   const t=share*(1-smoothstep(station.getX(i),0,7)),x=p.getX(i)
   p.setY(i,p.getY(i)-t*(radius-Math.sqrt(radius**2-x*x)))
  }
  mesh.geometry.computeVertexNormals()
 }
}

/** One closed skin of resin, from the case to the end of the strap. */
function molded({relief,hollow,steps=[],edge=.55}:Resin,thick:number,end:number,half:(s:number)=>number,place:(s:number,h:number)=>{y:number;z:number},twelve:boolean){
 const at=new Set<number>([0,end])
 for(let s=.9;s<end-.3;s+=.9)at.add(s)
 for(const step of steps)for(let i=-4;i<=4;i++)at.add(clamp(step+i*.14,0,end))
 for(const back of [.05,.2,.45,1,1.6,2.4,3.4,4.6,6])at.add(end-back)
 const rows=[...at].sort((a,b)=>a-b).filter((s,i,all)=>!i||s-all[i-1]>.02),ny=rows.length-1
 // Around the section: along the top, over one edge, back along the wrist and over the other edge.
 const TOP=56,ROLL=4,nx=TOP+4*ROLL+8+4,station:number[]=[]
 const section=(i:number,s:number):Pair=>{
  const w=half(s),close=1-(1-clamp((end-s)/.45,0,1))**2,low=-thick/2,under=(x:number)=>hollow?.(x,s,twelve)??0,high=(x:number)=>max(low+.3,thick/2+relief(x,s,twelve)*close)
  const point=():Pair=>{
   if(i<=TOP){const x=(2*i/TOP-1)*(w-edge);return [x,high(x)]}
   i-=TOP
   const roll=(k:number,side:1|-1,up:boolean):Pair=>{
    const a=k/ROLL*pi/2,x=side*(w-edge+edge*sin(a)),top=high(side*(w-edge))
    return [x,up?top-min(edge,(top-low)/2)*(1-cos(a)):low+under(side*(w-edge))+.35*(1-cos(a))]
   }
   if(i<=ROLL)return roll(i,1,true)
   i-=ROLL+2
   if(i<=ROLL)return i<0?[w,lerp(roll(ROLL,1,true)[1],low+.35,.5)]:roll(ROLL-i,1,false)
   i-=ROLL
   if(i<8){const x=(1-i/4)*(w-edge);return [x,low+under(x)]}
   i-=8
   if(i<=ROLL)return roll(i,-1,false)
   i-=ROLL+2
   return i<0?[-w,lerp(roll(ROLL,-1,true)[1],low+.35,.5)]:roll(ROLL-i,-1,true)
  }
  const [x,h]=point()
  return [x,h*(.15+.85*close)]
 }
 const g=grid(nx,ny,(u,v)=>{
  const s=rows[nearest(v*ny)],[x,h]=section(nearest(u*nx),s),p=place(s,h)
  station.push(s)
  return [x,p.y,p.z]
 })
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 const {uv,position}=g.attributes
 // The grain of the mold has one size everywhere. One tile covers 8 mm.
 for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+position.getZ(i)*.3)/8,station[i]/8)
 return g
}
/** A solid loop round both layers, with an optional slot across its top. */
function keeper(side:T.Object3D,path:BandPath,middle:number,long:number,wall:number,inner:number,thick:number,rise:number,slot:Pair|undefined,material:T.Material,dots?:{r:number;at:Pair[];material?:T.Material}){
 // From the inside of one end over the outside to the inside of the other.
 const r=min(.45,wall/2),rows:Pair[]=[[-1,0],[-1,wall-r],...[1,2,3].map((k):Pair=>[-1+(1-cos(k*pi/6))*2*r/long,wall-r+r*sin(k*pi/6)]),[-.4,wall],[0,wall]]
 const profile=[...rows,...rows.slice(0,-1).reverse().map(([a,h]):Pair=>[-a,h])]
 const top=thick*1.5+.12+rise,low=-thick/2-.1,corner=.8
 const loop=grid(72,profile.length-1,(u,v)=>{
  const [along,out]=profile[nearest(v*(profile.length-1))],a=-u*tau,c=cos(a),d=sin(a)
  const x=sign(c)*pow(abs(c),.24)*(inner+out),h=(top+low)/2+sign(d)*pow(abs(d),.24)*((top-low)/2+(d<0?min(out,.35):out)*corner)
  const p=path.above(middle+along*long/2,h)
  return [x,p.y,p.z]
 })
 const still=(g:T.BufferGeometry)=>g.setAttribute('station',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(middle),1))
 const {uv}=loop.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*long/8)
 // The animation slides every part of the loop along the strap.
 const slides={at:middle,length:long}
 put(side,still(loop),material).userData.keeper=slides
 const cut=(hole:T.BufferGeometry,x:number,along:number,face:T.Material=MAT.darkVoid)=>{
  const h=top+wall*corner+.02,p=path.above(middle+along,h),q=path.above(middle+along+.5,h)
  hole.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
  put(side,still(hole),face,x,p.y,p.z).userData.keeper=slides
 }
 if(slot)cut(slotShape(...slot),0,0)
 for(const [x,along] of dots?.at??[])cut(new T.CircleGeometry(dots!.r,24),x,along,dots!.material)
}
/** A hole with round ends, `w` across the strap and `h` along it. */
export function slotShape(w:number,h:number){
 const s=new T.Shape(),r=min(w,h)/2,x=w/2-r,y=h/2-r
 s.absarc(x,y,r,0,pi/2);s.absarc(-x,y,r,pi/2,pi);s.absarc(-x,-y,r,pi,1.5*pi);s.absarc(x,-y,r,1.5*pi,2*pi);s.closePath()
 return new T.ShapeGeometry(s,10)
}

/** How far a pin swings back over its bar, in radians, to lie under the tail that leaves the buckle. */
const PIN=2.8

export function buildBuckle(root:T.Object3D,space:ClaspSpace,{metal,bow,bar,depth,square=false,mark,prong,frame:drawn,bent}:Buckle,half:12|6){
 root.add(space.group)
 const inner=space.width/2+.35,outer=inner+bar*.62,near=-5,far=5.2
 if(bent){
  const cover=space.piece('clasp-cover',half,near,0,.9)
  bent.build(cover,inner,space.top+.05);cover.done()
  // The peg stands in its hole, below the outer face of the strap.
  const pin=space.piece('buckle-pin',half,near,0,PIN)
  if(bent.tongue)bent.tongue(pin)
  else pin.tile({x:[-.55,.55],s:[bent.at-.55,bent.at+.55],top:space.top-.15,low:0,face:metal,bevel:.15})
  pin.done()
  return
 }
 const shape=drawn?.shape(inner)??new T.Shape(),across=Array.from({length:25},(_,i)=>i/12-1)
 // An open frame: the tail enters under the far bar and hides the hinge.
 if(!drawn){
  shape.moveTo(-inner,near);shape.lineTo(-outer,near)
  for(const x of across)shape.lineTo(x*outer,far+bar+bow(abs(x)))
  shape.lineTo(outer,near);shape.lineTo(inner,near)
  for(const x of [...across].reverse())shape.lineTo(x*inner,far+bow(abs(x))*.92)
  shape.closePath()
 }
 const frame=space.piece('clasp-cover',half,near,0,.9),base=space.top+.05
 const rim=drawn?.rim??.32,seat=frame.mount(0,base-.5)
 const body=new T.ExtrudeGeometry(shape,{depth:depth-2*rim,bevelThickness:rim,bevelSize:rim,bevelOffset:-rim,bevelSegments:6}),sink=drawn?.sink
 if(sink){
  const {position}=body.attributes
  for(let i=0;i<position.count;i++)position.setZ(i,position.getZ(i)-sink(position.getY(i)))
  body.computeVertexNormals()
 }
 put(seat,body,metal,0,0,rim)
 if(mark){
  const y=mark.y??far+bar/2,plate=put(seat,new T.PlaneGeometry(mark.w,mark.h),mark.material,0,y,depth+.02-(sink?.(y)??0))
  if(sink)plate.rotation.x=Math.atan(sink(y-.5)-sink(y+.5))
 }
 frame.done()
 const pin=space.piece('buckle-pin',half,near,0,PIN),reach=drawn?.reach??far+(square?.9:bar*.75)
 const seatPin=pin.mount(0,base-(drawn?.under??0))
 const line=new T.CatmullRomCurve3([[0,-1.2,.7],[0,.2,1.9],[0,2.4,2.25],[0,reach-1,depth-.1],[0,reach,depth-.75]].map(([x,y,z])=>new T.Vector3(x,y,z-(sink?.(y)??0))))
 if(prong){
  // A flat tongue, bent from a strip a millimetre thick.
  const points=line.getPoints(24),side=points.map((p,i)=>{const t=line.getTangent(i/24);return {p,n:new T.Vector2(-t.z,t.y).multiplyScalar(.5)}})
  const strip=new T.Shape([...side.map(({p,n})=>new T.Vector2(p.y+n.x,p.z+n.y)),...side.reverse().map(({p,n})=>new T.Vector2(p.y-n.x,p.z-n.y))])
  put(seatPin,new T.ExtrudeGeometry(strip,{depth:prong-.3,bevelThickness:.15,bevelSize:.15,bevelOffset:-.15,bevelSegments:3}).translate(0,0,-prong/2+.15).applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0))),metal)
  pin.done()
  return
 }
 const tongue=new T.TubeGeometry(line,28,square?.62:.5,square?4:14)
 if(square)tongue.scale(1.9,1,.9)
 put(seatPin,tongue,metal)
 pin.done()
}
