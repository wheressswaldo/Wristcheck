import * as T from 'three'
import {once,unpack} from './parts.ts'
import {beforeElbow,forearmWeights} from './rig.ts'
import type {Shape} from './rig.ts'

export type Outfit={kind:keyof typeof PARTS;color:string}|null
interface Part {geometry:T.BufferGeometry;material:T.Material}
interface Button {at:[number,number,number];normal:[number,number,number];x:number}

const WHITE='#f4f3ef'
interface Piece {rings:number;sides:number;geometry:T.BufferGeometry;along:Float32Array}
/** What each sleeve is made of: draped pieces, then fabrics. */
const PARTS={
 knit:[['knit-cuff','knit-body'],['rib','knit']],
 rib:[['knit-cuff','knit-body'],['rib']],
 layered:[['shirt-cuff','over-cuff','over-body'],['cotton','rib','knit']],
 shirt:[['shirt-cuff','shirt-body'],['cotton']]
} as const
const pieces=new Map<string,Piece>(),fabrics=new Map<string,{map:T.Texture;normalMap:T.Texture}>()
let buttons:Button[]=[]

/** Load what an outfit needs. The rest stays on the server. */
export async function loadSleeves(outfit:Outfit){
 if(!outfit)return
 const [cut,cloths]=PARTS[outfit.kind]
 await Promise.all([...cut.map(loadPiece),...cloths.map(loadCloth)])
}

/** Where the outermost cuff ends, along the arm. The skin darkens inside it. */
export const cuffEdge=(outfit:Outfit)=>outfit&&(outfit.kind==='shirt'||outfit.kind==='layered'?-25:-28)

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

function fabric(kind:'knit'|'rib'|'cotton',color:string){
 const base=new T.Color(color),{r,g,b}=base,light=.2126*r+.7152*g+.0722*b,wool=kind!=='cotton'
 const material=new T.MeshPhysicalMaterial({
  color,...fabrics.get(kind),vertexColors:true,side:T.DoubleSide,shadowSide:T.BackSide,
  roughness:wool?1:.86,specularIntensity:wool?.35:.6,envMapIntensity:1,
  normalScale:new T.Vector2(1,1).multiplyScalar(wool?1:.6),
  // Loose fibres catch light at the edges of a sleeve, most of all on dark wool.
  sheen:wool?.55:.18,sheenRoughness:wool?.55:.4,sheenColor:base.clone().lerp(new T.Color(0xffffff),light<.05?.10:.25)
 })
 return material
}

const loadPiece=once(async(name:string)=>{
 const data=await unpack('sleeve-'+name),size=new DataView(data).getUint32(0,true)
 const head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size))) as {rings:number;sides:number;flip:boolean;buttons?:Button[]}
 const {rings,sides,flip}=head,count=rings*sides,bytes=new Uint8Array(data,4+size)
 buttons=head.buttons??buttons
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
 pieces.set(name,{rings,sides,along,geometry:forearmWeights(g,i=>along[i])})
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

/** Shell buttons with four holes, sewn on with crossed thread. */
function sewButtons(shirt:string):Part[]{
 const disc=new T.LatheGeometry([[0,.55],[2.6,.55],[3.2,1.05],[4.3,1.15],[4.7,.8],[4.6,.1],[0,0]].reverse().map(([x,y])=>new T.Vector2(x,y)),40)
 const hole=new T.CylinderGeometry(.42,.42,.1,12),thread=new T.CapsuleGeometry(.2,2,4,8).rotateZ(Math.PI/2)
 const up=new T.Vector3(0,1,0)
 const place=(shape:T.BufferGeometry,{at,normal,x}:Button,offset:[number,number,number],turn=0)=>{
  const q=new T.Quaternion().setFromUnitVectors(up,new T.Vector3(...normal)),p=new T.Vector3(...offset).applyQuaternion(q)
  const g=shape.clone().rotateY(turn).applyQuaternion(q).translate(...p.add(new T.Vector3(...at)).toArray())
  g.userData={anchor:new T.Vector3(...at)} satisfies Shape
  return forearmWeights(g,()=>x)
 }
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

/** Keep the draped shoulder and the same seam between cuff and sleeve. */
function tailored(name:string){
 const {geometry,sides,along}=pieces.get(name)!,g=geometry.clone(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),scale=1-.085*T.MathUtils.smoothstep(-x,22,105)
  p.setXYZ(i,x,p.getY(i)*scale,p.getZ(i)*scale)
 }
 // Sweep the knit around the elbow arc in shape.py. The original drape
 // has folds baked into a tighter bend, including their contact shadows.
 if(name==='knit-body'){
  const q=new T.Vector3(),original=new T.Vector3(),axis=new T.Vector3(0,.829,.559).normalize()
  const arc=T.MathUtils.degToRad(56),radius=124/arc,color=g.attributes.color
  for(let i=0;i<p.count;i+=sides){
   const d=-along[i]-12,blend=T.MathUtils.smoothstep(d,148,205)
   if(!blend)continue
   const turn=arc*T.MathUtils.clamp((d-174)/124,0,1),tail=Math.max(0,d-298)
   const drop=radius*(1-Math.cos(turn))+tail*Math.sin(turn)
   const centre=new T.Vector3(-Math.min(174,d)-radius*Math.sin(turn)-tail*Math.cos(turn),-.559*drop,.829*drop)
   const width=46+10*T.MathUtils.smoothstep(d,174,335)
   for(let j=i;j<i+sides;j++){
    const angle=2*Math.PI*(j-i)/(sides-1)-.64-.22*turn
    const ripple=Math.cos(d*.24+3*Math.sin(angle))*Math.sin(angle-.9)**2
    const r=width+1.6*Math.cos(3*angle+d*.018)+1.4*ripple
    q.set(0,r*Math.cos(angle),r*Math.sin(angle)).applyAxisAngle(axis,turn).add(centre)
    q.lerp(original.fromBufferAttribute(p,j),1-blend)
    p.setXYZ(j,q.x,q.y,q.z)
    const shade=T.MathUtils.lerp(color.getX(j),.94+.04*ripple,blend)
    color.setXYZ(j,shade,shade,shade)
   }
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
 return g
}

export function buildSleeves(outfit:Outfit):Part[]{
 if(!outfit)return []
 const {kind,color}=outfit,parts:Part[]=[]
 if(kind==='rib')return ['knit-cuff','knit-body'].map(name=>({
  geometry:tailored(name),material:fabric('rib',color)
 }))
 const add=(name:string,material:T.Material)=>parts.push({geometry:sew(name),material})
 if(kind!=='knit'){
  const shirt=kind==='shirt'?color:WHITE
  parts.push({geometry:kind==='shirt'?sew('shirt-cuff'):tuckedCuff(),material:fabric('cotton',shirt)})
  if(kind==='shirt'){
   add('shirt-body',fabric('cotton',shirt))
   parts.push(...sewButtons(shirt))
  }
 }
 if(kind!=='shirt'){
  const name=kind==='knit'?'knit':'over'
  add(name+'-cuff',fabric('rib',color))
  add(name+'-body',fabric('knit',color))
 }
 return parts
}
