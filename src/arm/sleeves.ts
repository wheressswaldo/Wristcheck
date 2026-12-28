import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {once,unpack} from './parts.ts'
import {beforeElbow,forearmWeights} from './rig.ts'
import type {Shape} from './rig.ts'

export type Outfit={kind:keyof typeof PARTS;color:string}|null
interface Part {geometry:T.BufferGeometry;material:T.Material}
interface Button {at:[number,number,number];normal:[number,number,number];x:number}

const WHITE='#f4f3ef'
interface Piece {rings:number;sides:number;geometry:T.BufferGeometry;along:Float32Array;buttons:Button[]}
/** What each sleeve is made of: draped pieces, then fabrics. */
const PARTS={
 knit:[['knit-cuff','knit-body'],['rib','knit']],
 rib:[['rib'],['rib']],
 lace:[['lace','lace-cuff'],['lace','cotton']],
 coat:[['coat'],['wool']],
 flare:[['flare'],['crepe']],
 blouse:[['blouse'],['dobby']],
 jacket:[['jacket','braid'],['tweed','braid']],
 leather:[['leather'],['leather']],
 trench:[['trench'],['twill']],
 sweatshirt:[['sweatshirt'],['jersey']],
 denim:[['denim'],['denim']],
 cardigan:[['cardigan','cardigan-cuff'],['cable','rib']],
 layered:[['shirt-cuff','over-cuff','over-body'],['cotton','rib','knit']],
 shirt:[['shirt-cuff','shirt-body'],['cotton']]
} as const
const pieces=new Map<string,Piece>(),fabrics=new Map<string,{map:T.Texture;normalMap:T.Texture}>()

/** Load what an outfit needs. The rest stays on the server. */
export async function loadSleeves(outfit:Outfit){
 if(!outfit)return
 const [cut,cloths]=PARTS[outfit.kind]
 await Promise.all([...cut.map(loadPiece),...cloths.map(loadCloth)])
}

/** Where the outermost cuff ends, along the arm. The skin darkens inside it. */
const edges={shirt:-25,layered:-25,knit:-28,rib:-28,lace:-37,coat:-46,flare:-39,blouse:-36,jacket:-44,leather:-34,trench:-41,sweatshirt:-29,denim:-32,cardigan:-33}
export const cuffEdge=(outfit:Outfit)=>outfit&&edges[outfit.kind]

const loader=new T.TextureLoader()
const loadCloth=once(async(name:string)=>{
 const [map,normalMap]=await Promise.all(['shade','normal'].map(async file=>{
  const tex=await loader.loadAsync(`./cloth-${name}-${file}.webp`)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=8
  tex.userData.shared=true
  return tex
 }))
 fabrics.set(name,{map,normalMap})
})

function fabric(kind:typeof PARTS[keyof typeof PARTS][1][number],color:string){
 const base=new T.Color(color),{r,g,b}=base,light=.2126*r+.7152*g+.0722*b,wool=['knit','rib','tweed','braid','jersey','wool','cable'].includes(kind)
 const material=new T.MeshPhysicalMaterial({
  color,...fabrics.get(kind),vertexColors:true,side:T.DoubleSide,shadowSide:T.BackSide,
  roughness:wool?1:.86,specularIntensity:wool?.35:.6,envMapIntensity:1,
  normalScale:new T.Vector2(1,1).multiplyScalar(kind==='cotton'?.6:1),
  // Loose fibres catch light at the edges of a sleeve, most of all on dark wool.
  sheen:wool?.55:.18,sheenRoughness:wool?.55:.4,sheenColor:base.clone().lerp(new T.Color(0xffffff),light<.05?.10:.25)
 })
 if(kind==='leather'){
  material.roughness=.49
  material.specularIntensity=.8
  material.sheen=0
  material.clearcoat=.18
  material.clearcoatRoughness=.38
 }
 return material
}

const loadPiece=once(async(name:string)=>{
 const data=await unpack('sleeve-'+name),size=new DataView(data).getUint32(0,true)
 const head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size))) as {rings:number;sides:number;flip:boolean;buttons?:Button[]}
 const {rings,sides,flip}=head,count=rings*sides,bytes=new Uint8Array(data,4+size)
 /** Column `at` of the 16 bytes per point, `wide` bytes each. Every number is stored as its change along both directions of the cloth. */
 function column(at:number,wide:1|2,signed:boolean){
  const to=wide===2?signed?new Int16Array(count):new Uint16Array(count):signed?new Int8Array(count):new Uint8Array(count)
  for(let i=0;i<count;i++){
   let change=bytes[at*count+i]
   if(wide===2)change+=bytes[(at+1)*count+i]<<8
   const j=i%sides
   to[i]=change+(j?to[i-1]:0)+(i>=sides?to[i-sides]:0)-(j&&i>=sides?to[i-sides-1]:0)
  }
  return to
 }
 const [x,y,z,place]=[0,2,4,6].map(at=>column(at,2,true)),u=column(8,2,false),v=column(10,2,true)
 const facing=[12,13,14].map(at=>column(at,1,true)),shade=column(15,1,false)
 const position=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2),color=new Float32Array(count*3),along=new Float32Array(count)
 for(let i=0;i<count;i++){
  position.set([x[i]/40,y[i]/40,z[i]/40],i*3)
  normal.set([facing[0][i]/127,facing[1][i]/127,facing[2][i]/127],i*3)
  color.fill(shade[i]/255,i*3,i*3+3)
  along[i]=place[i]/40
  uv[i*2]=u[i]/8000
  uv[i*2+1]=v[i]/1600
 }
 const index=new Uint32Array((rings-1)*(sides-1)*6)
 let n=0
 for(let i=0;i<rings-1;i++)for(let j=0;j<sides-1;j++){
  const a=i*sides+j,b=a+sides
  index.set(flip?[a,b+1,b,a,a+1,b+1]:[a,b,b+1,a,b+1,a+1],n)
  n+=6
 }
 let near=0
 while(near<rings-1&&beforeElbow(along[near*sides]))near++
 const g=new T.BufferGeometry()
 g.userData={forearm:near*(sides-1)*6} satisfies Shape
 g.setIndex(new T.BufferAttribute(index,1))
 g.setAttribute('position',new T.BufferAttribute(position,3))
 g.setAttribute('normal',new T.BufferAttribute(normal,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setAttribute('color',new T.BufferAttribute(color,3))
 const piece={rings,sides,along,buttons:head.buttons??[],geometry:forearmWeights(g,i=>along[i])}
 if(along[along.length-1]<-200)finishSleeve(piece,name)
 pieces.set(name,piece)
})
const sew=(name:string)=>pieces.get(name)!.geometry

// How far up the arm the shirt runs on under a sweater.
const TUCKED=-65
/** The shirt cuff as far as a sweater leaves it in view, so white can't glint through the dark knit. */
function tuckedCuff(){
 const {rings,sides,geometry:cuff}=pieces.get('shirt-cuff')!,{position}=cuff.attributes
 let shown=0
 while(shown<rings-1&&position.getX(shown*sides)>TUCKED)shown++
 const g=new T.BufferGeometry()
 g.attributes=cuff.attributes
 g.setIndex(new T.BufferAttribute(cuff.index!.array.slice(0,shown*(sides-1)*6),1))
 return g
}

/** Give each button the cuff's twist but keep its diameter fixed when the wrist changes. */
function place(shape:T.BufferGeometry,{at,normal,x}:Button,offset:[number,number,number],turn=0){
 const q=new T.Quaternion().setFromUnitVectors(up,new T.Vector3(...normal)),p=new T.Vector3(...offset).applyQuaternion(q)
 const g=shape.clone().rotateY(turn).applyQuaternion(q).translate(...p.add(new T.Vector3(...at)).toArray())
 g.userData={anchor:new T.Vector3(...at)} satisfies Shape
 return forearmWeights(g,()=>x)
}
const up=new T.Vector3(0,1,0)

/** A rounded rectangular metal frame with an open centre, lying against the sleeve. */
function frame(width:number,height:number,bar:number){
 const outline=(path:T.Path,w:number,h:number,r:number)=>{
  path.moveTo(w-r,h)
  path.lineTo(-w+r,h);path.quadraticCurveTo(-w,h,-w,h-r)
  path.lineTo(-w,-h+r);path.quadraticCurveTo(-w,-h,-w+r,-h)
  path.lineTo(w-r,-h);path.quadraticCurveTo(w,-h,w,-h+r)
  path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h)
 }
 const shape=new T.Shape(),hole=new T.Path()
 outline(shape,width/2,height/2,1.6*bar)
 outline(hole,width/2-bar,height/2-bar,bar)
 shape.holes.push(hole)
 return new T.ExtrudeGeometry(shape,{depth:bar*.64,bevelThickness:bar*.24,bevelSize:bar*.17,bevelSegments:3,curveSegments:5}).rotateX(-Math.PI/2)
}

function fastener(shape:T.BufferGeometry,at:Button,offset:[number,number,number],material:T.Material,turn=0){
 const geometry=place(shape,at,offset,turn)
 shape.dispose()
 return {geometry,material}
}

function zipper(row:Button[]):Part[]{
 const nickel=new T.MeshStandardMaterial({color:0xd5d2c9,metalness:.9,roughness:.31})
 // Each tooth follows its own point on the tape, in a single skinned draw.
 const tooth=new RoundedBoxGeometry(1.22,.97,3.1,1,.22)
 const teeth=row.map((button,i)=>place(tooth,button,[0,.51,i%2?.32:-.32]))
 const geometry=mergeGeometries(teeth)
 teeth.forEach(g=>g.dispose())
 tooth.dispose()
 return [
  {geometry,material:nickel},
  fastener(new RoundedBoxGeometry(7.3,1.8,5.8,2,.74),row[3],[0,1.4,0],nickel),
  fastener(new RoundedBoxGeometry(5.6,2.1,2.4,2,.7),row[3],[0,2.76,0],nickel),
  fastener(frame(16,5.2,1.08),row[3],[-8,2.78,.4],nickel,.05),
  fastener(new RoundedBoxGeometry(1.8,1.4,4.4,1,.35),row[row.length-1],[0,.67,0],nickel)
 ]
}

function buckle([centre,...holes]:Button[]):Part[]{
 const brass=new T.MeshStandardMaterial({color:0xc5a16d,metalness:.86,roughness:.32})
 const horn=new T.MeshPhysicalMaterial({color:0x42271c,roughness:.3,clearcoat:.42})
 const dark=new T.MeshStandardMaterial({color:0x271b14,roughness:1})
 const parts=[
  fastener(frame(29,21,2.7),centre,[0,.3,0],horn),
  fastener(new RoundedBoxGeometry(26,2.3,2.4,2,.9),centre,[0,1.3,0],horn),
  fastener(new RoundedBoxGeometry(1.65,1.55,11,2,.73),centre,[0,2.35,-4.6],brass)
 ]
 for(const hole of holes){
  parts.push(fastener(new T.TorusGeometry(1.58,.38,8,24).rotateX(Math.PI/2),hole,[0,.16,0],brass),
             fastener(new T.CylinderGeometry(1.42,1.42,.44,24),hole,[0,.02,0],dark))
 }
 return parts
}

/** A pressed copper tack, recessed inside a rolled nickel edge. */
function denimButton(at:Button):Part[]{
 const nickel=new T.MeshStandardMaterial({color:0xa49c90,roughness:.36,metalness:.91})
 const copper=new T.MeshStandardMaterial({color:0xb87e50,roughness:.39,metalness:.86})
 const profile=[[0,-.6],[5.8,-.6],[6.5,0],[6.5,1.1],[6.25,1.55],[5.9,1.74],
  [5.28,1.63],[5,1.26],[4.9,.76],[0,.76]]
 return [
  fastener(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),at,[0,.42,0],nickel),
  fastener(new T.CylinderGeometry(4.72,4.78,.32,48),at,[0,1.22,0],copper),
  fastener(new T.TorusGeometry(2.16,.27,8,32).rotateX(Math.PI/2),at,[0,1.46,0],nickel)
 ]
}

/** Convex brass button with a rolled rim and a recessed ring. */
function coatButton(at:Button):Part[]{
 const metal=new T.MeshStandardMaterial({color:0xe6bb73,roughness:.32,metalness:.88})
 const profile=[[0,-.4],[7.8,-.4],[8.25,.35],[8.25,1.1],[8,1.6],[7.7,1.72],
  [7.32,1.58],[7,1.1],[6.6,1.25],[6.5,1.8],[5,2.53],[3,3.05],[0,3.35]]
 return [fastener(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64),at,[0,0,0],metal)]
}

/** Domed pearl buttons set in stepped, gilt rims. */
function jacketButtons():Part[]{
 const lathe=(points:number[][])=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),48)
 const rim=lathe([[0,-.4],[4.5,-.4],[5.05,.05],[5.2,.68],[5.12,1.25],[4.85,1.5],[4.62,1.55],
  [4.4,1.31],[4.25,1.36],[4.07,1.68],[3.85,1.77],[3.7,1.5],[3.7,.82],[0,.82]])
 const dome=lathe([[0,.86],[3.88,.86],[3.81,1.55],[3.58,1.98],[3.05,2.47],[2.2,2.9],[1.1,3.13],[0,3.2]])
 const gold=new T.MeshStandardMaterial({color:0xecc079,metalness:.94,roughness:.24})
 const pearl=new T.MeshPhysicalMaterial({color:0xf1e5d1,roughness:.23,clearcoat:.7,iridescence:.42,iridescenceIOR:1.45})
 const parts=pieces.get('jacket')!.buttons.flatMap(button=>[
  {geometry:place(rim,button,[0,0,0]),material:gold},
  {geometry:place(dome,button,[0,0,0]),material:pearl}
 ])
 rim.dispose();dome.dispose()
 return parts
}

/** Shell buttons with four holes, sewn on with crossed thread. */
function sewButtons(shirt:string,buttons:Button[]):Part[]{
 const disc=new T.LatheGeometry([[0,.55],[2.6,.55],[3.2,1.05],[4.3,1.15],[4.7,.8],[4.6,.1],[0,0]].reverse().map(([x,y])=>new T.Vector2(x,y)),40)
 const hole=new T.CylinderGeometry(.42,.42,.1,12),thread=new T.CapsuleGeometry(.2,2,4,8).rotateZ(Math.PI/2)
 const dark=shirt!==WHITE&&new T.Color(shirt).getHSL({h:0,s:0,l:0}).l<.3
 const shell=new T.MeshPhysicalMaterial({color:dark?0x2a2b30:0xe9e4d8,roughness:.28,clearcoat:.6,clearcoatRoughness:.2,iridescence:.35,iridescenceIOR:1.5})
 const dim=new T.MeshStandardMaterial({color:dark?0x08080a:0x6d675c,roughness:1}),cotton=new T.MeshStandardMaterial({color:dark?0x1c1d21:0xddd8cc,roughness:.95})
 const parts=buttons.flatMap(button=>[
  {geometry:place(disc,button,[0,.1,0]),material:shell},
  ...[[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]].map(([x,z])=>({geometry:place(hole,button,[x,.62,z]),material:dim})),
  ...[Math.PI/4,-Math.PI/4].map(turn=>({geometry:place(thread,button,[0,.78,0],turn),material:cotton}))
 ])
 disc.dispose();hole.dispose();thread.dispose()
 return parts
}

/** Join the draped forearm to the upper sleeve on a continuous elbow arc.
 * A rigid rotation around a single joint folds the inside of thick cloth through itself. */
function finishSleeve({geometry:g,sides,along}:Piece,name:string){
 const female=['rib','blouse','jacket','lace','coat','flare','cardigan'].includes(name)
 const {position:p,color}=g.attributes
 const q=new T.Vector3(),original=new T.Vector3(),axis=new T.Vector3(0,.829,.559).normalize()
 const turn=T.MathUtils.degToRad(female?56:72),span=148,radius=span/turn
 const legacy=name.endsWith('-body'),loose=['blouse','sweatshirt','cardigan'].includes(name)
 const ease=loose?3:name==='coat'?5:['lace','flare','leather'].includes(name)?-2:0
 const {sin,cos,PI}=Math,{smoothstep,lerp,clamp}=T.MathUtils
 for(let i=0;i<p.count;i+=sides){
  const d=-along[i],blend=smoothstep(d,100,181)
  if(!blend)continue
  const bend=turn*clamp((d-176)/span,0,1),tail=Math.max(0,d-176-span)
  const drop=radius*(1-cos(bend))+tail*sin(turn)
  const centre=new T.Vector3(-Math.min(176,d)-radius*sin(bend)-tail*cos(turn),-.559*drop,.829*drop)
  const width=(female?38:45)+ease+8*smoothstep(d,105,205)+(female?9:12)*smoothstep(d,245,405)
  for(let j=i;j<i+sides;j++){
   const angle=2*PI*(j-i)/(sides-1)-(legacy?.62:0)-.13*bend
   // Short folds bunch on the inside of the elbow and soften toward the shoulder.
   const inside=Math.max(0,sin(angle-.594))
   const compression=inside**2*Math.exp(-(((d-244)/54)**2))
   const folds=sin(d*.28+3*sin(2*angle))+ .42*cos(d*.47+5*angle)
   const ripple=1.15*sin(4*angle+.017*d)+.63*cos(7*angle-.04*d)
    +1.7*sin(3*angle+.052*d)*smoothstep(d,225,340)
   const r=width+ripple+(loose?3.5:2.6)*compression*folds
   q.set(0,r*cos(angle),r*sin(angle)).applyAxisAngle(axis,bend).add(centre)
   q.lerp(original.fromBufferAttribute(p,j),1-blend)
   p.setXYZ(j,q.x,q.y,q.z)
   const shade=lerp(color.getX(j),.96+.017*ripple-.18*compression*(1-.6*folds),blend)
   color.setXYZ(j,shade,shade,shade)
  }
 }
 g.computeVertexNormals()
 // The UV seam has two copies of each point.
 const n=g.attributes.normal,mean=new T.Vector3(),other=new T.Vector3()
 for(let i=0;i<p.count;i+=sides){
  const j=i+sides-1
  mean.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,j)).normalize()
  for(const k of [i,j])n.setXYZ(k,mean.x,mean.y,mean.z)
 }
}

export function buildSleeves(outfit:Outfit):Part[]{
 if(!outfit)return []
 const {kind,color}=outfit,parts:Part[]=[]
 const add=(name:string,material:T.Material)=>parts.push({geometry:sew(name),material})
 if(kind!=='knit'&&kind!=='shirt'&&kind!=='layered'&&kind!=='jacket'){
  const {buttons}=pieces.get(kind)!
  add(kind,fabric(PARTS[kind][1][0],color))
  if(kind==='cardigan')add('cardigan-cuff',fabric('rib',color))
  if(kind==='lace'){
   add('lace-cuff',fabric('cotton',color))
   parts.push(...sewButtons(color,pieces.get('lace-cuff')!.buttons))
  }
  if(kind==='denim')parts.push(...denimButton(buttons[0]))
  if(kind==='leather')parts.push(...zipper(buttons))
  if(kind==='trench')parts.push(...buckle(buttons))
  if(kind==='coat')parts.push(...coatButton(buttons[0]))
  return parts
 }
 if(kind==='jacket'){
  add('jacket',fabric('tweed',color))
  add('braid',fabric('braid','#e0c18b'))
  return parts.concat(jacketButtons())
 }
 if(kind!=='knit'){
  const shirt=kind==='shirt'?color:WHITE
  parts.push({geometry:kind==='shirt'?sew('shirt-cuff'):tuckedCuff(),material:fabric('cotton',shirt)})
  if(kind==='shirt'){
   add('shirt-body',fabric('cotton',shirt))
   parts.push(...sewButtons(shirt,pieces.get('shirt-body')!.buttons))
  }
 }
 if(kind!=='shirt'){
  const name=kind==='knit'?'knit':'over'
  add(name+'-cuff',fabric('rib',color))
  add(name+'-body',fabric('knit',color))
 }
 return parts
}
