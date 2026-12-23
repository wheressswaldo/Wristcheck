import * as T from 'three'
import {radii} from './fit.ts'
import type {WatchEntry} from './catalog.ts'

async function buildWatch(entry:WatchEntry,a:number,b:number):Promise<T.Group>{
 switch(entry.id){
  case 'rolex-submariner-date': return (await import('./watches/submariner.ts')).submariner(a,b,true)
  case 'rolex-submariner': return (await import('./watches/submariner.ts')).submariner(a,b,false)
  case 'rolex-datejust-36': return (await import('./watches/datejust.ts')).datejust(a,b,'36')
  case 'rolex-datejust-41': return (await import('./watches/datejust.ts')).datejust(a,b,'41')
  case 'rolex-datejust-36-smooth': return (await import('./watches/datejust.ts')).datejust(a,b,'36',true)
  case 'rolex-datejust-41-smooth': return (await import('./watches/datejust.ts')).datejust(a,b,'41',true)
  case 'rolex-day-date-36': return (await import('./watches/datejust.ts')).dayDate(a,b,'36')
  case 'rolex-day-date-40': return (await import('./watches/datejust.ts')).dayDate(a,b,'40')
  case 'rolex-gmt-batman': return (await import('./watches/submariner.ts')).gmtMaster(a,b,'blnr')
  case 'rolex-gmt-pepsi': {
   const [{gmtMaster},{gmtJubilee}]=await Promise.all([import('./watches/submariner.ts'),import('./watches/datejust.ts')])
   return gmtMaster(a,b,'blro',gmtJubilee)
  }
  case 'rolex-gmt-root-beer': return (await import('./watches/submariner.ts')).gmtMaster(a,b,'chnr')
  case 'rolex-gmt-bruce-wayne': {
   const [{gmtMaster},{gmtJubilee}]=await Promise.all([import('./watches/submariner.ts'),import('./watches/datejust.ts')])
   return gmtMaster(a,b,'grnr',gmtJubilee)
  }
  case 'rolex-daytona-panda': return (await import('./watches/daytona.ts')).daytona(a,b,'panda')
  case 'rolex-daytona-black': return (await import('./watches/daytona.ts')).daytona(a,b,'black')
  case 'rolex-daytona-ice-blue': return (await import('./watches/daytona.ts')).daytona(a,b,'iceBlue')
  case 'tissot-prx-35': return (await import('./watches/prx.ts')).prx(a,b,'35')
  case 'tissot-prx-38': return (await import('./watches/prx.ts')).prx(a,b,'38')
  case 'tissot-prx-40': return (await import('./watches/prx.ts')).prx(a,b,'40')
  case 'tissot-prx-carbon': return (await import('./watches/prx.ts')).prx(a,b,'carbon')
  case 'cartier-tank-small': return (await import('./watches/tank.ts')).tank(a,b,'small')
  case 'cartier-tank-large': return (await import('./watches/tank.ts')).tank(a,b,'large')
  case 'cartier-santos-medium': return (await import('./watches/santos.ts')).santos(a,b,'medium')
  case 'cartier-santos-large': return (await import('./watches/santos.ts')).santos(a,b,'large')
  case 'omega-speedmaster': return (await import('./watches/speedmaster.ts')).speedmaster(a,b)
  case 'tudor-bb58': return (await import('./watches/blackbay.ts')).blackbay(a,b,'58')
  case 'tudor-bb54': return (await import('./watches/blackbay.ts')).blackbay(a,b,'54')
  case 'ap-royaloak-37': return (await import('./watches/royaloak.ts')).royaloak(a,b,'37')
  case 'ap-royaloak-41': return (await import('./watches/royaloak.ts')).royaloak(a,b,'41')
  case 'gs-snowflake': return (await import('./watches/grandseiko.ts')).grandseiko(a,b,'snowflake')
  case 'patek-calatrava-6119r': return (await import('./watches/calatrava.ts')).calatrava(a,b)
  case 'gs-shunbun': return (await import('./watches/grandseiko.ts')).grandseiko(a,b,'shunbun')
 }
}

const pi=Math.PI
function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d')!)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
export function studio(){
 const map=texture(1024,512,c=>{
 c.fillStyle='#181719';c.fillRect(0,0,1024,512)
 for(const [x,y,w,h,color] of [[0,0,1024,115,'#ddd9cd'],[30,150,90,200,'#ffffff'],[180,90,140,155,'#fafafa'],[335,100,12,280,'white'],[415,180,165,230,'#9e9a96'],[600,80,40,260,'white'],[675,200,160,140,'#dedbd9'],[860,120,95,220,'white'],[0,380,1024,132,'#646265']] as const){
 c.fillStyle=color;c.fillRect(x,y,w,h)
 }
 })
 map.mapping=T.EquirectangularReflectionMapping
 return map
}
function skinSurface(){
 let seed=21
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const map=texture(1024,1024,c=>{
  const data=c.createImageData(1024,1024)
  for(let i=0;i<data.data.length;i+=4){
   const x=i/4%1024,y=Math.floor(i/4096)
   // Organic skin micro-pores and soft subcutaneous warmth variation.
   const pore=Math.sin(x*.38+Math.sin(y*.21))*Math.cos(y*.35+Math.cos(x*.19))
   const mottle=Math.sin(x*.028+Math.sin(y*.024))*Math.cos(y*.031-Math.sin(x*.019))
   const grain=(rand()-.5)*14
   const base=228+6*mottle+4.5*pore+grain
   data.data.set([
    Math.min(255,base+3*mottle),
    Math.min(255,base-1.5*mottle),
    Math.min(255,base-2.5*mottle),
    255
   ],i)
  }
  c.putImageData(data,0,0)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(2.5,1.4)
 map.userData.shared=true
 return map
}
const texLoader=new T.TextureLoader()
function loadKnit(file:string,srgb:boolean){
 const tex=texLoader.load(file)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.set(1.25,1.25)
 tex.anisotropy=8
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.userData.shared=true
 return tex
}
const skin=skinSurface()
const knitDiff=loadKnit('./knit-diff.jpg',true)
const knitNor=loadKnit('./knit-nor.jpg',false)
const knitRough=loadKnit('./knit-rough.jpg',false)
const knitNorScale=new T.Vector2(1.85,1.85)
let cachedPoplin:T.CanvasTexture|undefined
function getPoplin(){
 if(cachedPoplin)return cachedPoplin
 cachedPoplin=texture(512,512,c=>{
  const data=c.createImageData(512,512)
  for(let i=0;i<data.data.length;i+=4){
   const x=i/4%512, y=Math.floor(i/2048)
   // Crisp fine-thread cotton poplin cross-weave.
   const weave=((x&1)?6:-6)+((y&1)?4:-4)
   const v=242+weave+Math.sin(x*.4)*2
   data.data.set([v,v,v,255],i)
  }
  c.putImageData(data,0,0)
 })
 cachedPoplin.wrapS=cachedPoplin.wrapT=T.RepeatWrapping
 cachedPoplin.repeat.set(6,6)
 cachedPoplin.userData.shared=true
 return cachedPoplin
}
export type OutfitSpec={kind:'knit'|'shirt';color:string}|null
export async function build(cm:number,tone:string,outfit:OutfitSpec,entry:WatchEntry,pose:T.BufferGeometry,reused?:T.Group,hairType=1){
 const root=new T.Group(),{a,b}=radii(cm)
 function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);o.castShadow=true;return o
 }
 const geometry=pose.clone()
 const pos=geometry.attributes.position,uv=[],colors=[]
 // MCP joints in the baked hand, pinky through index, in millimetres.
 const joints=[[106,31,22],[117,16,13],[124,-2,-3],[124,-23,-12]]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const mix=T.MathUtils.smoothstep(x,18,95)
  const scale=T.MathUtils.lerp(a/30.76,1+(a/31-1)*.31,mix)
  const u=Math.atan2(z,y)
  let relief=0,flush=0
  if(x>25 && x<149 && z>-6){
   const back=T.MathUtils.smoothstep(z,-6,5)*T.MathUtils.smoothstep(x,25,62)
   for(const [kx,ky,base] of joints){
    const dx=x-kx,dy=y-ky
    const joint=Math.exp(-dx*dx/101-dy*dy/42)*back
    const offset=y-T.MathUtils.lerp(base,ky,T.MathUtils.smoothstep(x,35,kx))
    relief+=joint*2.35+back*Math.exp(-offset*offset/12)*(1-T.MathUtils.smoothstep(dx,-12,3))*1.02
    flush+=joint
   }
  }
  pos.setXYZ(i,x,scale*y,scale*z+relief)
  uv.push(x/320,T.MathUtils.lerp(u/(2*pi),.25-y/161,mix))
  const width=10.5+8.7*(1-T.MathUtils.smoothstep(Math.abs(y),6,24))*T.MathUtils.smoothstep(z,0,12)
  const shade=.96-.78*(1-T.MathUtils.smoothstep(Math.abs(x),width-3,width+6))-(outfit?.42:0)*Math.exp(-(((x+23)/5)**2))
  const blush=.86*flush+.22*mix
  colors.push(shade+.09*blush,shade-.083*blush,shade-.062*blush)
 }
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const skinSheen=new T.Color(tone).lerp(new T.Color(0xfff0e4),.35)
 mesh(geometry,new T.MeshPhysicalMaterial({color:tone,map:skin,bumpMap:skin,bumpScale:.13,roughness:.58,sheen:.24,sheenRoughness:.68,sheenColor:skinSheen,vertexColors:true,envMapIntensity:.42})).receiveShadow=true
 // Fine, tapered hairs across the full visible forearm and back of wrist (Type 1 = smooth, Type 2 = light, Type 3 = full).
 if(hairType>0){
  const density=hairType===2?1.95:.85
  const lenScale=hairType===2?1.24:.95
  const hairOpacity=hairType===2?.36:.23
  const hairColor=new T.Color(tone).multiplyScalar(.24)
  let seed=712
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const hair:number[]=[]
  const idx=geometry.index!
  const V=(i:number)=>new T.Vector3().fromBufferAttribute(pos,idx.getX(i))
  for(let i=0;i<idx.count;i+=3){
   const v=V(i)
   if(v.x<(outfit?-29:-340)||v.x>104||v.z<-6)continue
   // Keep hairs from poking straight through the watch caseback/bracelet seat.
   if(Math.abs(v.x)<10&&v.z>b*.4)continue
   const tri=new T.Triangle(v,V(i+1),V(i+2))
   const topFade=T.MathUtils.smoothstep(v.z,-6,6)
   const handFade=1-.84*T.MathUtils.smoothstep(v.x,22,82)
   const count=tri.getArea()*(.024+.16*handFade)*topFade*density
   const normal=tri.getNormal(new T.Vector3())
   for(let j=rand();j<count;j++){
    const t=Math.sqrt(rand())
    const start=v.clone().lerp(tri.b.clone().lerp(tri.c,rand()),t)
    const length=(1.1+rand()*(5.4-2.6*T.MathUtils.smoothstep(v.x,30,78)))*lenScale
    const tangent=new T.Vector3(-length,rand()*3.6-1.8,0).projectOnPlane(normal)
    const mid=start.clone().addScaledVector(tangent,.54).addScaledVector(normal,.15+rand()*.48)
    const end=start.clone().add(tangent).addScaledVector(normal,.10+rand()*.38)
    mid.y+=rand()*.65-.32
    hair.push(...start.toArray(),...mid.toArray(),...mid.toArray(),...end.toArray())
   }
  }
  const strands=new T.BufferGeometry()
  strands.setAttribute('position',new T.Float32BufferAttribute(hair,3))
  root.add(new T.LineSegments(strands,new T.LineBasicMaterial({color:hairColor,transparent:true,opacity:hairOpacity,depthWrite:false})))
 }
 if(outfit){
  const p=[],uv=[],index=[]
  const isShirt=outfit.kind==='shirt'
  for(let i=0;i<=170;i++)for(let j=0;j<=144;j++){
   const t=j*pi/72
   const x=-22-(170-i)*2.1-Math.pow(Math.max(0,60-i),1.35)*1.1+(isShirt?.25:.9)*Math.cos(2*t+.6)
   const expand=1+Math.min(220,-x-10)*(isShirt?.0024:.0032)
   let extra:number
   if(isShirt){
    // Crisp 62 mm tailored barrel cuff with stitched seam, subtle outer overlap, and soft poplin gathers behind cuff.
    const pastCuff=T.MathUtils.smoothstep(-x,82,92)
    const hem=Math.max(0,i-167)
    const turnIn=hem*hem*.45
    const stitch=-(1-pastCuff)*(.18*Math.exp(-(((-x-27)/1.2)**2))+.22*Math.exp(-(((-x-80)/1.4)**2)))
    const overlap=(1-pastCuff)*.85*T.MathUtils.smoothstep(Math.sin(t+.35),.35,.85)
    const gather=pastCuff*(3.8+1.6*Math.cos(4*t+x*.025)+1.3*Math.sin(2*t-x*.02)+2.2*Math.max(0,-Math.sin(t)))
    extra=4.4+stitch+overlap+gather-turnIn
   }else{
    // Defined 30 mm ribbed knit cuff transitioning into natural pushed-back sweater folds.
    const pastCuff=T.MathUtils.smoothstep(-x,48,66)
    const cuffRib=(1-pastCuff)*.42*Math.cos(t*40)
    const hem=Math.max(0,i-166)
    const turnIn=hem*hem*.42
    const bunch=2.6*Math.exp(-(((-x-72)/18)**2))+1.9*Math.exp(-(((-x-112)/24)**2))*(1+.35*Math.cos(t-.5))+1.4*Math.exp(-(((-x-162)/30)**2))*(1+.3*Math.sin(2*t+.4))
    const crease=pastCuff*(1.5*Math.cos(3*t+x*.032)+1.1*Math.sin(2*t-x*.024)+1.8*Math.max(0,-Math.sin(t)))
    extra=3.4+cuffRib+pastCuff*3.0+bunch+crease-turnIn
   }
   p.push(x,(a*expand+extra)*Math.cos(t),(b*expand+extra)*Math.sin(t))
   uv.push(j/144,-x/155)
   const k=i*145+j
   if(i*j)index.push(k-146,k-145,k,k-146,k,k-1)
  }
  const g=new T.BufferGeometry();g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  const clothSheen=new T.Color(outfit.color).lerp(new T.Color(0xffffff),isShirt?.18:.28)
  const sleeveMat=isShirt
   ? new T.MeshPhysicalMaterial({color:outfit.color,map:getPoplin(),bumpMap:getPoplin(),bumpScale:.08,roughness:.76,sheen:.34,sheenRoughness:.68,sheenColor:clothSheen,envMapIntensity:.32,side:T.DoubleSide})
   : new T.MeshPhysicalMaterial({color:outfit.color,map:knitDiff,normalMap:knitNor,normalScale:knitNorScale,roughnessMap:knitRough,roughness:.94,sheen:.52,sheenRoughness:.82,sheenColor:clothSheen,envMapIntensity:.34,side:T.DoubleSide})
  const sleeveMesh=mesh(g,sleeveMat)
  sleeveMesh.castShadow=false
  sleeveMesh.receiveShadow=true
  if(isShirt){
   // 3D mother-of-pearl cuff button on the outer wrist edge of the barrel cuff.
   const btnColor=outfit.color==='#f7f6f2'?0xf6f1e6:0x2b2d34
   const btnMat=new T.MeshPhysicalMaterial({color:btnColor,roughness:.22,metalness:.06,clearcoat:.75,clearcoatRoughness:.18,envMapIntensity:.9})
   const btn=new T.Mesh(new T.CylinderGeometry(4.6,4.8,1.5,32),btnMat)
   const bx=-52, by=-(a*1.04+3.6), bz=1.5
   btn.position.set(bx,by,bz)
   btn.receiveShadow=true
   root.add(btn)
  }
 }
 root.position.z=-b
 const watch=reused??await buildWatch(entry,a,b)
 watch.name='watch'
 root.add(watch)
 watch.position.z=b
 return root
}
