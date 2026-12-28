import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {box,coin,crownRib,facets,facing,flutes,grid,groupAt,handAt,polar,put,tau} from '../../geometry.ts'
import type {Piece} from '../../clasp.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {EMBLEM,NAME} from '../../print/reverso-tribute-print.ts'
import {buildStrap} from '../../strap.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,tan,abs,sign,min,PI:pi}=Math
const {lerp}=T.MathUtils
const deg=pi/180

const steel=metal('steel','polish')
const satin=metal('steel','satin')
const grained=metal('steel','frosted')

// Published for Q397848J: 45.6 x 27.4 x 8.51 mm, 20 mm strap, 18 mm folding buckle.
const HALF_W=13.7,TOP=8.3,LOW=1.45
/** Middle of the round flank, where the crown sits. */
const MID=5
/** The recessed frame round the dial: its opening and its outer edge. */
const OPEN:Pair=[9.5,11.87],FRAME:Pair=[10.2,12.6]
const DIAL_Z=6.5
/** Three ridges at each end, one every 1.03 mm, from here to the lugs. */
const RIBS=13.45,PITCH=1.03,BODY_Y=RIBS+3*PITCH
const TIP=22.8,INNER=10.04
const BAR_Y=20.4,BAR_Z=2.7

/* ---------- Dial ---------- */

/** Track and small seconds, measured from the middle of the dial. */
const TRACK={x:[8.43,8.97],y:[10.55,11.06]},SUB=-6.455,FIELD=12

const dialMat=once(()=>sunray(dialCanvas(2048,FIELD,c=>{
 c.fillStyle=c.strokeStyle='#fff'
 const [ix,ox]=TRACK.x,[iy,oy]=TRACK.y
 // The track is open at 6, where the small seconds reach it.
 c.lineWidth=.095;c.lineJoin='miter'
 c.beginPath()
 c.moveTo(-3.03,iy);c.lineTo(-ix,iy);c.lineTo(-ix,-iy);c.lineTo(ix,-iy);c.lineTo(ix,iy);c.lineTo(3.03,iy)
 c.lineTo(2.07,oy);c.lineTo(ox,oy);c.lineTo(ox,-oy);c.lineTo(-ox,-oy);c.lineTo(-ox,oy);c.lineTo(-2.07,oy)
 c.closePath();c.stroke()
 for(let i=0;i<60;i++){
  if(i%5===0||abs(i-30)<2)continue
  const a=i*tau/60,dx=sin(a),dy=-cos(a),reach=(x:number,y:number)=>min(x/abs(dx),y/abs(dy))
  const from=reach(ix,iy),to=reach(ox,oy)
  c.beginPath();c.moveTo(dx*from,dy*from);c.lineTo(dx*to,dy*to);c.stroke()
 }
 for(let i=0;i<60;i++){
  c.save();c.translate(0,-SUB);c.rotate(i*tau/60)
  if(i%5)c.fillRect(-.06,-4.33,.12,.56)
  else c.fillRect(-.14,-4.57,.28,1.08)
  c.restore()
 }
 c.fill(new Path2D(NAME));c.fill(new Path2D(EMBLEM))
 c.textAlign='center';c.textBaseline='alphabetic'
 c.font='700 .47px Arial,Helvetica,sans-serif'
 for(const [word,x,w] of [['SWISS',-.88,1.46],['MADE',.8,1.36]] as const){
  c.save();c.translate(x,11.66);c.scale(w/c.measureText(word).width,1);c.fillText(word,0,0);c.restore()
 }
}),{shade:new T.Color(0x07234f),highlight:new T.Color(0x0b4d88),lettering:new T.Color(0xdfe5ec)}))

function buildDial(root:T.Group){
 const dial=groupAt(root,0,0,DIAL_Z),w=OPEN[0]+.15,h=OPEN[1]+.15
 const plate=new T.PlaneGeometry(w*2,h*2),{uv,position}=plate.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*FIELD),.5+position.getY(i)/(2*FIELD))
 put(dial,plate,dialMat())
 markers(dial)
 hands(dial)
}

/** Applied bars with a ridge and a point toward the middle. The track's outer line cuts their far ends. */
function markers(dial:T.Group){
 const [,ox]=TRACK.x,[,oy]=TRACK.y,edgeX=ox+.05,edgeY=oy+.05
 const bar=(a:number,tip:number,shift=0)=>{
  const dx=sin(a),dy=cos(a)
  const at=(along:number,side:number,h:number):Point=>[dx*along+dy*(side+shift),dy*along-dx*(side+shift),h]
  // How far a line beside the axis runs until it meets the edge of the track.
  const end=(side:number)=>{
   const x=dy*(side+shift),y=-dx*(side+shift)
   return min(abs(dx)>.01?(sign(dx)*edgeX-x)/dx:99,abs(dy)>.01?(sign(dy)*edgeY-y)/dy:99)
  }
  const w=.395,low=.1,high=.42,L=end(-w),M=end(0),R=end(w),neck=tip+.47
  facets(dial,[
   [at(tip,0,.24),at(neck,0,high),at(neck,-w,low)],[at(tip,0,.24),at(neck,w,low),at(neck,0,high)],
   [at(neck,-w,low),at(neck,0,high),at(M,0,high),at(L,-w,low)],[at(neck,0,high),at(neck,w,low),at(R,w,low),at(M,0,high)],
   [at(L,-w,low),at(M,0,high),at(R,w,low)],
   [at(L,-w,low),at(L,-w,0),at(neck,-w,0),at(neck,-w,low)],[at(neck,w,low),at(neck,w,0),at(R,w,0),at(R,w,low)],
   [at(neck,-w,low),at(neck,-w,0),at(tip,0,0),at(tip,0,.24)],[at(tip,0,.24),at(tip,0,0),at(neck,w,0),at(neck,w,low)],
   [at(L,-w,low),at(R,w,low),at(R,w,0),at(L,-w,0)]
  ],steel)
 }
 for(const side of [-1,1])bar(0,7.2,side*.51)
 for(const [hour,tip] of [[1,8.34],[2,6.6],[3,5.65],[4,6.6],[5,9.45],[7,9.45],[8,6.6],[9,5.65],[10,6.6],[11,8.34]])bar(hour*30*deg,tip)
}

/** Dauphine hands: two flat facets that meet in a ridge, widest just behind the pinion, with a pointed tail. */
function hands(dial:T.Group){
 for(const [name,angle,length,w,z] of [['hour',56.9,5.05,.95,.62],['minute',-56,8.41,.86,1]] as const){
  const hand=handAt(dial,name,z,angle*deg),faces:Point[][]=[]
  const nose:Pair=[.05,length],tail:Pair=[.03,-1.75],wide:Pair=[w,-.24],high=.3,low=.07
  for(const s of [-1,1]){
   const add=(...p:Point[])=>faces.push(s>0?p:p.reverse())
   const n:Point=[s*nose[0],nose[1],low],t:Point=[s*tail[0],tail[1],low],e:Point=[s*wide[0],wide[1],low]
   const a:Point=[0,length-.05,low+.05],b:Point=[0,wide[1],high],d:Point=[0,tail[1]+.05,low+.05]
   add(b,e,n,a);add(b,d,t,e)
   const down=([x,y]:Point):Point=>[x,y,0]
   add(e,down(e),down(n),n);add(t,down(t),down(e),e)
  }
  const {position,normal}=facets(hand,faces,steel).geometry.attributes
  // The two facets lie flatter than they look: light them as steep as the real ones shine.
  for(let i=0;i<normal.count;i++)if(normal.getZ(i)>.5&&position.getZ(i)>0){
   const x=normal.getX(i)*2.4,y=normal.getY(i)*2.4,l=Math.hypot(x,y,1);normal.setXYZ(i,x/l,y/l,1/l)
  }
 }
 put(dial,new T.CylinderGeometry(.12,.12,.5,20).rotateX(pi/2),steel,0,SUB,.24)
 // A domed pinion in a dark ring.
 coin(dial,MAT.darkVoid,.34,1.25,.08)
 put(dial,polar([[0,1.47],[.14,1.45],[.22,1.39],[.25,1.32],[.25,1.2]],0,0,32),steel)

 const seconds=handAt(dial,'seconds',.42,-123.9*deg,0,SUB)
 facets(seconds,[
  [[-.07,4.03,.12],[-.1,.3,.12],[.1,.3,.12],[.07,4.03,.12]],
  [[-.1,-.3,.12],[-.075,-1.55,.12],[.075,-1.55,.12],[.1,-.3,.12]]
 ],steel)
 box(seconds,steel,0,1.24,.06,.15,5.5,.1,.02)
 put(seconds,polar([[.16,.2],[.3,.26],[.46,.22],[.54,.12],[.54,0]],0,0,48),steel)
 coin(seconds,MAT.darkVoid,.17,.1,.06)
}

/* ---------- Case ---------- */

/** Half of the section of the reversible body, from the frame over the flank to the back: X, Z, and the angle its light comes from. */
const section=once(()=>{
 const from=FRAME[0],r=1.5,turn=14*deg,back=-4*deg,wide=(HALF_W-from-r*(1-sin(turn)))/(sin(turn)-sin(back)),half:[number,number,number][]=[]
 // A front this flat mirrors the dark room behind the camera. Light it as if it were steeper.
 for(let i=0;i<=16;i++){
  const a=lerp(back,turn,i/16)
  half.push([from+wide*(sin(a)-sin(back)),TOP-wide*(1-cos(a)),lerp(28,41,i/16)*deg])
 }
 const [x,z]=half[16]
 for(let i=1;i<=12;i++){
  const a=lerp(turn,pi/2,i/12)
  half.push([x+r*(sin(a)-sin(turn)),z-r*(cos(turn)-cos(a)),lerp(41,79,i/12)*deg])
 }
 // The back is the same shape, seen from the wrist.
 return [...half,...[...half].reverse().map(([x,z,a]):[number,number,number]=>[x,TOP+LOW-z,pi-a])]
})
/** The body between the ridges on one side, or a ridged end with its groove. */
function body(root:T.Group){
 const half=section(),n=half.length
 for(const side of [-1,1]){
  const g=grid(n-1,12,(u,v)=>{
   const [x,z]=half[Math.round(u*(n-1))]
   return [side*x,lerp(-RIBS,RIBS,v),z]
  }),{normal}=g.attributes
  facing(g,[side,0,0])
  for(let i=0;i<normal.count;i++){const a=half[i%n][2];normal.setXYZ(i,side*sin(a),0,cos(a))}
  put(root,g,steel)
 }
 // The ridges run once round the body, as on a turned ring.
 const ring=[...half,...[...half].reverse().map(([x,z,a]):[number,number,number]=>[-x,z,-a])]
 ring.push(ring[0])
 const flat=(x:number,z:number)=>abs(x)<=FRAME[0]+.001?(z>MID?0:pi):null
 const steps=3*14
 for(const sy of [-1,1]){
  const g=grid(ring.length-1,steps,(u,v)=>{
   const [x,z,a]=ring[Math.round(u*(ring.length-1))],t=(v*3)%1*2-1,cut=v>=1?.4:.4*abs(t)**3.2,b=flat(x,z)??a
   return [x-sin(b)*cut,sy*lerp(RIBS,BODY_Y,v),z-cos(b)*cut]
  }),{normal}=g.attributes
  facing(g,[0,0,0])
  for(let i=0;i<normal.count;i++){
   const k=i%ring.length,v=Math.floor(i/ring.length)/steps,[,,a]=ring[k],t=v>=1?1:(v*3)%1*2-1
   const lean=sign(t)*min(1,abs(t)**2.2*1.35)*sy,c=Math.sqrt(1-min(.96,lean*lean))
   normal.setXYZ(i,sin(a)*c,min(.98,abs(lean))*sign(lean),cos(a)*c)
  }
  outside(g)
  put(root,g,steel)
  // Walls close the first groove against the body, and the last one where the lugs begin.
  for(const [y,inset] of [[RIBS,0],[BODY_Y-.01,.4]]){
   const wall=new T.ShapeGeometry(new T.Shape(ring.map(([x,z,a])=>new T.Vector2(x-sin(a)*inset,z-cos(a)*inset))))
   put(root,facing(wall.rotateX(pi/2),[0,sy,0]),steel,0,sy*y,0)
  }
  for(const edge of [1,2])gap(root,sy*(RIBS+edge*PITCH))
 }
 function gap(root:T.Group,y:number){
  box(root,MAT.darkVoid,0,y,TOP-.36,(HALF_W-2.6)*2,.09,.05,.01)
 }
}
/** Turns the triangles of a sheet to agree with its normals. */
function outside(g:T.BufferGeometry){
 const {position:p,normal:n}=g.attributes,index=g.index!,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3()
 for(let i=0;i<index.count;i+=3){
  const [j,k,l]=[0,1,2].map(o=>index.getX(i+o))
  a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,k).sub(a);c.fromBufferAttribute(p,l).sub(a)
  m.fromBufferAttribute(n,j).add(a.fromBufferAttribute(n,k)).add(a.fromBufferAttribute(n,l))
  if(b.cross(c).dot(m)<0){index.setX(i+1,l);index.setX(i+2,k)}
 }
}

/** The front between the dial's frame and the body, and the frame itself. */
function front(root:T.Group){
 const z=section()[0][1]
 for(const sy of [-1,1]){
  const g=grid(2,8,(u,v)=>[lerp(-FRAME[0],FRAME[0],u),sy*lerp(FRAME[1],RIBS,v),z]),{normal}=g.attributes
  facing(g,[0,0,1])
  for(let i=0;i<normal.count;i++){const a=lerp(28,33,Math.floor(i/3)/8)*deg;normal.setXYZ(i,0,sy*sin(a),cos(a))}
  put(root,g,steel)
 }
 const rect=([x,y]:Pair,r:number)=>{
  const s=new T.Shape()
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y)
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y)
  return s
 }
 const ring=(outer:Pair,inner:Pair,depth:number)=>{
  const s=rect(outer,.3);s.holes.push(rect(inner,.12))
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false})
 }
 // A thin bright line, then the grained step under the crystal, whose wall goes down to the dial.
 put(root,ring([FRAME[0]+.03,FRAME[1]+.03],[FRAME[0]-.09,FRAME[1]-.09],.5),steel,0,0,TOP-.52)
 const step=ring([FRAME[0]-.02,FRAME[1]-.02],OPEN,TOP-.28-DIAL_Z+.1),{position,normal}=step.attributes
 for(let i=0;i<normal.count;i++)if(normal.getZ(i)>.9){
  const x=position.getX(i),y=position.getY(i),a=30*deg
  // The grain scatters light from the sides, which a level mirror would miss.
  normal.setXYZ(i,sign(x)*sin(a)*.7,sign(y)*sin(a)*.7,cos(a))
 }
 put(root,step,grained,0,0,DIAL_Z-.1)
 box(root,MAT.crystal,0,0,8.35,(FRAME[0]-.1)*2,(FRAME[1]-.1)*2,.32,.06).renderOrder=1
}

/** The carrier that stays on the wrist: a brushed plate, and at each end a sloping block with two faceted lugs. */
function carrier(root:T.Group){
 const plate=new T.BoxGeometry(21.8,35.6,1.2,1,24,1)
 put(root,plate,satin,0,0,.6)
 box(root,MAT.darkVoid,0,0,1.3,21,32.8,.5,.02)
 for(const sy of [-1,1]){
  // Its slope runs on into the tops of the lugs. The strap starts below a rounded lip.
  const face=(p:Point[]):Point[]=>{
   const q=p.map(([x,y,z]):Point=>[x,sy*y,z])
   return sy>0?q:q.reverse()
  }
  const y0=BODY_Y-.02,y1=TIP,topZ=(y:number)=>lerp(8.1,1.75,(y-y0)/(y1-y0))
  const lip=19.05
  const r=.4,lean=47*deg,slope=grid(1,22,(u,v)=>{
   const x=lerp(-INNER-.15,INNER+.15,u),k=Math.round(v*22)
   if(k<=10){const y=lerp(y0,lip,k/10);return [x,sy*y,topZ(y)]}
   const a=lerp(lean,100*deg,(k-10)/12)
   return [x,sy*(lip+r*(sin(a)-sin(lean))),topZ(lip)+r*(cos(a)-cos(lean))]
  })
  facing(slope,[0,sy,1])
  // The slope is a mirror at 47 degrees, which would only show the dark floor. Light it as the photos do.
  const {normal:up}=slope.attributes
  const lit=(y:number)=>lerp(27,38,(y-y0)/(y1-y0))*deg
  for(let i=0;i<22;i++){const a=lit(lerp(y0,lip,Math.floor(i/2)/10));up.setXYZ(i,0,sy*sin(a),cos(a))}
  put(root,slope,steel)
  const y2=lip+r*(sin(100*deg)-sin(lean)),z1=topZ(lip)+r*(cos(100*deg)-cos(lean))+.01
  facets(root,[face([[INNER,y2,z1],[-INNER,y2,z1],[-INNER,17.8,.1],[INNER,17.8,.1]])],satin)
  for(const sx of [-1,1]){
   // Rows: start and tip. Columns: inner top edge, top edge, two chamfers, and the bottom.
   const at=(end:number,k:number):Point=>{
    const row:Point[]=end
     ?[[INNER,TIP,topZ(TIP)],[11.1,TIP,topZ(TIP)],[11.62,TIP-.02,1.42],[11.72,TIP-.18,.35],[11.6,21.5,-.97],[INNER,21.5,-.97]]
     :[[INNER,y0,topZ(y0)],[12.4,y0,topZ(y0)],[13.42,y0,5.9],[13.55,y0,4.1],[13.55,y0,0],[INNER,y0,0]]
    const [x,y,z]=row[k]
    return [sx*x,y,z]
   }
   const quads:Point[][]=[0,1,2,3,4,5].map(k=>{
    const m=(k+1)%6
    return [at(0,k),at(0,m),at(1,m),at(1,k)]
   })
   quads.push([0,1,2,3,4,5].map(k=>at(1,k)))
   quads.push([5,4,3,2,1,0].map(k=>at(0,k)))
   const lug=facets(root,quads.map(q=>face(sx>0?[...q].reverse():q)),steel).geometry.attributes
   for(let i=0;i<6;i++){const a=lit(abs(lug.position.getY(i)));lug.normal.setXYZ(i,0,sy*sin(a),cos(a))}
  }
  // Spring bar in the strap.
  put(root,new T.CylinderGeometry(.6,.6,INNER*2+.3,20).rotateZ(pi/2),steel,0,sy*BAR_Y,BAR_Z)
 }
}

/** JL as on the crown and the buckle, in units of half its width. */
const emblem=once(()=>[1,-1].map(s=>new T.Shape(([[.06,.41],[.38,.41],[.47,.2],[.3,.2],[.3,-.24],[.85,-.15],[1,-.34],[.9,-.32],[.06,-.42]] as Pair[]).map(([x,y])=>new T.Vector2(s*x,y)))))

function crown(root:T.Group){
 const knob=groupAt(root,HALF_W-.1,0,MID)
 knob.rotation.set(pi/2,pi/2,0)
 put(knob,polar([[2.45,-.72],[1.9,-.86],[1.6,-1]],0,0,48),steel)
 flutes(knob,34,[crownRib(2.45,-.74,.05),crownRib(2.94,-.1,.27),crownRib(2.94,1.5,.27),crownRib(2.72,1.74,.05)],steel)
 put(knob,polar([[0,2.18],[1,2.13],[1.8,2.02],[2.4,1.88],[2.73,1.72]],0,0,72),steel)
 for(const s of emblem()){
  const g=new T.ExtrudeGeometry(s,{depth:.1,bevelThickness:.015,bevelSize:.015,bevelSegments:2}).scale(2.1,2.1,1)
  const {position}=g.attributes
  // It follows the dome.
  for(let i=0;i<position.count;i++)position.setZ(i,position.getZ(i)+2.155-.062*(position.getX(i)**2+position.getY(i)**2))
  g.computeVertexNormals()
  put(knob,g,steel).rotation.z=pi
 }
}

const backMat=once(()=>engraving(20,32,c=>{
 c.fillStyle='#2b2a2a';c.strokeStyle='#2f2e2e'
 // The name is cut as an outline.
 c.save();c.translate(0,.6);c.scale(1.87,1.87);c.lineWidth=.045
 for(const p of [NAME,EMBLEM])c.stroke(new Path2D(p))
 c.restore()
 c.textAlign='center';c.textBaseline='middle'
 // A shark for the depth rating
 c.lineWidth=.13;c.beginPath()
 c.moveTo(-2.3,.75);c.quadraticCurveTo(-1.3,.1,-.35,.25);c.lineTo(-.1,-.3);c.quadraticCurveTo(.1,.05,.35,.3)
 c.quadraticCurveTo(1.2,.55,1.7,.45);c.lineTo(2.4,-.05);c.lineTo(2.1,.62);c.lineTo(2.3,1.05)
 c.quadraticCurveTo(1.6,.72,1.1,.82);c.quadraticCurveTo(-.4,1.3,-1.1,1);c.closePath();c.stroke()
 c.font='500 1.15px Georgia,"Times New Roman",serif';c.fillText('3 bar',0,2.05)
 c.lineWidth=.12;c.beginPath();c.ellipse(0,4.9,3.15,1.85,0,0,tau);c.stroke()
 c.font='600 .82px Georgia,"Times New Roman",serif'
 for(const [text,turn] of [['1000 HOURS',1],['CONTROL',-1]] as const){
  const all=[...text]
  all.forEach((letter,i)=>{
   const a=(i-(all.length-1)/2)*(turn>0?.235:.25),x=2.6*sin(a),y=-turn*1.3*cos(a)
   c.save();c.translate(x,4.9+y);c.rotate(turn*Math.atan(tan(a)*.5));c.fillText(letter,0,0);c.restore()
  })
 }
 c.save();c.translate(0,10.2);c.scale(.92,.92);c.lineWidth=.07;c.stroke(new Path2D(EMBLEM));c.restore()
 c.font='500 1.05px Georgia,"Times New Roman",serif'
 c.save();c.translate(0,11.7);c.scale(6.9/c.measureText('SWISS  MADE').width,1);c.fillText('SWISS  MADE',0,0);c.restore()
}))

/* ---------- Strap ---------- */

const NAVY=0x1d2f56
const plainCalf=once(()=>sharedStd({color:0x16264a,roughness:.5,metalness:0,envMapIntensity:.6}))
const lining=once(()=>sharedStd({color:0xcbbba9,roughness:.8,metalness:0,envMapIntensity:.3}))
/** One tile is 20 mm wide and 136 mm long, so stitches keep their length on every wrist. */
const LONG=3584/(512/19.4)
const calf=once(()=>{
 const W=512,H=3584,s=W/19.4,seams=(c:CanvasRenderingContext2D)=>{
  // Along both edges, and a U across the strap where the padding ends 14 mm from the case.
  c.lineCap='butt';c.setLineDash([.95*s,.42*s])
  for(const x of [1.25,18.15]){c.beginPath();c.moveTo(x*s,H);c.lineTo(x*s,0);c.stroke()}
  c.beginPath();c.moveTo(1.6*s,H-11.6*s);c.quadraticCurveTo(2.2*s,H-14.3*s,4.6*s,H-14.5*s)
  c.lineTo(14.8*s,H-14.5*s);c.quadraticCurveTo(17.2*s,H-14.3*s,17.8*s,H-11.6*s);c.stroke();c.setLineDash([])
 }
 const map=canvasTex(W,H,c=>{
  c.fillStyle='#'+NAVY.toString(16).padStart(6,'0');c.fillRect(0,0,W,H)
  const rand=seeded(3978)
  for(let i=0;i<9000;i++){
   c.fillStyle=rand()>.5?'rgba(80,110,170,.07)':'rgba(4,8,22,.12)'
   c.beginPath();c.ellipse(rand()*W,rand()*H,1+rand()*7,1+rand()*3,rand()*3,0,tau);c.fill()
  }
  c.lineWidth=.62*s;c.strokeStyle='rgba(6,12,34,.5)';seams(c)
  c.lineWidth=.34*s;c.strokeStyle='#3563b0';seams(c)
 })
 const bump=canvasTex(W/2,H/2,c=>{
  c.scale(.5,.5);c.fillStyle='#999';c.fillRect(0,0,W,H)
  const rand=seeded(822)
  for(let i=0;i<16000;i++){
   c.fillStyle=rand()>.5?'rgba(255,255,255,.12)':'rgba(0,0,0,.12)'
   c.beginPath();c.arc(rand()*W,rand()*H,1+rand()*3,0,tau);c.fill()
  }
  c.lineWidth=.9*s;c.strokeStyle='rgba(0,0,0,.45)';seams(c)
  c.lineWidth=.36*s;c.strokeStyle='#eee';seams(c)
 })
 bump.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap:bump,bumpScale:1.1,roughness:.46,metalness:0,envMapIntensity:.62})
})

/** Each leather loop has two seams round it. One tile goes once round, and 8 mm along the strap. */
const loopCalf=once(()=>{
 const map=canvasTex(4096,128,c=>{
  c.fillStyle='#1b2c51';c.fillRect(0,0,4096,128)
  // The loop is a squared ring of 72 flat steps, so one step in the middle is 5 mm wide and one at an edge far less.
  const point=(i:number):Pair=>[cos(i/72*tau),-sin(i/72*tau)].map((v,k)=>sign(v)*abs(v)**.24*[9.7,3.1][k]) as Pair
  let run=0
  for(let i=0;i<72;i++){
   const [a,b]=[point(i),point(i+1)],long=Math.hypot(b[0]-a[0],b[1]-a[1]),px=(mm:number)=>(i+(mm-run)/long)*4096/72
   for(let k=Math.floor(run/1.35);k*1.35<run+long;k++){
    const from=Math.max(run,k*1.35),to=min(run+long,k*1.35+.95)
    if(to>from)for(const y of [.218,.357]){
     c.fillStyle='rgba(5,10,28,.5)';c.fillRect(px(from)-1,128*(1-y)-2.4,px(to)-px(from)+2,4.8)
     c.fillStyle='#3563b0';c.fillRect(px(from),128*(1-y)-1.4,px(to)-px(from),2.8)
    }
   }
   run+=long
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.x=1/8
 return sharedStd({map,roughness:.48,metalness:0,envMapIntensity:.6})
})

/** The peg under the wide bar, in mm from the middle of the clasp. */
const PEG=6.9
/** A bar for the hinge, two thin arms and a wide bowed bar with the raised JL. The peg stays hidden, so the strap shows in the opening. */
function jlBow(cover:Piece,inner:number,base:number){
 const outer=inner+1.5,near=-6.1,far=5.1,r=1.6,shape=new T.Shape(),hole=new T.Path()
 shape.moveTo(-outer,near);shape.lineTo(-outer,far+1.4)
 shape.quadraticCurveTo(-outer+.2,far+2.9,-outer+r+.6,far+3.2)
 shape.quadraticCurveTo(0,far+5,outer-r-.6,far+3.2)
 shape.quadraticCurveTo(outer-.2,far+2.9,outer,far+1.4)
 shape.lineTo(outer,near);shape.closePath()
 hole.moveTo(-inner,near+2);hole.lineTo(inner,near+2);hole.lineTo(inner,far-1.1)
 hole.quadraticCurveTo(inner-.1,far-.5,inner-1.2,far-.4);hole.quadraticCurveTo(0,far+.6,-inner+1.2,far-.4);hole.quadraticCurveTo(-inner+.1,far-.5,-inner,far-1.1);hole.closePath()
 shape.holes.push(hole)
 const seat=cover.mount(0,base-.5),rim=.3,depth=1.6
 put(seat,new T.ExtrudeGeometry(shape,{depth:depth-2*rim,bevelThickness:rim,bevelSize:rim,bevelOffset:-rim,bevelSegments:5,curveSegments:24}),satin,0,0,rim)
 for(const s of emblem()){
  const g=new T.ExtrudeGeometry(s,{depth:.16,bevelThickness:.05,bevelSize:.03,bevelSegments:2}).scale(3.1,3.1,1)
  put(seat,g,steel,0,far+2,depth-.03)
 }
}

export function reversoTribute(a:number,b:number){
 const root=new T.Group()
 body(root);front(root);carrier(root);crown(root);buildDial(root)
 const back=groupAt(root,0,0,-.012)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(20,32),backMat())
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR_Y,BAR_Z,1.6)),
  width:20,buckleWidth:18,thick:3.2,round:.36,rolled:true,taper:60,
  material:plainCalf(),lining:lining(),panel:{material:calf(),inset:.3,repeat:LONG},
  holes:{pitch:6.5,from:-PEG,before:3,after:2,shape:()=>new T.CircleGeometry(.75,24)},
  keepers:[{at:13.4,length:4.6,thick:.8},{at:20,length:4.6,thick:.8}],
  buckle:{metal:steel,bow:()=>0,bar:4,depth:1.6,loop:loopCalf(),bent:{at:PEG,build:jlBow}},
  deployant:{metal:steel,matt:satin,folds:2,length:32,buttons:false}
 }))
 return root
}

export const models:Models={
 'jlc-reverso-tribute':reversoTribute
}
