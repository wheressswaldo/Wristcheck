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

const pi=Math.PI,tau=pi*2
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
 tex.repeat.set(.62,.62)
 tex.anisotropy=16
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.userData.shared=true
 return tex
}
const skin=skinSurface()
const knitDiff=loadKnit('./knit-diff.jpg',true)
const knitNor=loadKnit('./knit-nor.jpg',false)
const knitRough=loadKnit('./knit-rough.jpg',false)
const knitNorScale=new T.Vector2(2.8,2.8)
function loadFabric(file:string,srgb:boolean,rep:number){
 const tex=texLoader.load(file)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.set(rep,rep)
 tex.anisotropy=16
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.userData.shared=true
 return tex
}
const shirtDiff=loadFabric('./shirt-diff.jpg',true,1.6)
const shirtNor=loadFabric('./shirt-nor.jpg',false,1.6)
const shirtRough=loadFabric('./shirt-rough.jpg',false,1.6)
const shirtNorScale=new T.Vector2(1.5,1.5)
export type OutfitSpec={kind:'knit'|'shirt'|'layered';color:string;shirt?:string}|null
export async function build(cm:number,tone:string,outfit:OutfitSpec,entry:WatchEntry,pose:T.BufferGeometry,reused?:T.Group,hairType=1){
 const root=new T.Group(),{a,b}=radii(cm)
 function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);o.castShadow=true;return o
 }
 const geometry=pose.clone()
 const pos=geometry.attributes.position,uv=[],colors=[]
 // MCP joints in the baked hand, pinky through index, in millimetres.
 const joints=[[106,31,22],[117,16,13],[124,-2,-3],[124,-23,-12]]
  const wristShift=-5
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
   const sx=x+wristShift
   pos.setXYZ(i,sx,scale*y,scale*z+relief)
   uv.push(sx/320,T.MathUtils.lerp(u/(2*pi),.25-y/161,mix))
   const width=10.5+8.7*(1-T.MathUtils.smoothstep(Math.abs(y),6,24))*T.MathUtils.smoothstep(z,0,12)
   const shade=.96-.78*(1-T.MathUtils.smoothstep(Math.abs(sx),width-3,width+6))-(outfit?.42:0)*Math.exp(-(((sx+29)/5.5)**2))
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
   if(v.x<(outfit?-35:-340)||v.x>100||v.z<-6)continue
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
  const addKnitSleeve=(color:string,startX:number,baseLift:number)=>{
   const nx=176, nt=240
   const p:number[]=[],uv:number[]=[],cols:number[]=[],index:number[]=[]
   for(let i=0;i<=nx;i++)for(let j=0;j<=nt;j++){
    const t=j*tau/nt
    // Thick 3.2 mm rolled cuff edge turning cleanly inward for the last 6 rings.
    const lip=Math.max(0,i-(nx-6))/6
    const rollAngle=lip*pi*.95
    const xBase=startX-(nx-6-Math.min(i,nx-6))*2.1-Math.pow(Math.max(0,62-i),1.35)*1.1+.7*Math.cos(2*t+.5)
    const x=xBase+Math.sin(rollAngle)*1.8
    const expand=1+Math.min(220,-xBase-10)*.0032
    const pastCuff=T.MathUtils.smoothstep(-xBase,-startX+42,-startX+58)
    // Deep, crisp 3D knit ribs (like real ribbed wool/cotton cuff) fading into textured body.
    const ribWave=Math.pow(.5+.5*Math.cos(t*52),1.45)
    const ribDepth=(1-.72*pastCuff)*1.05
    const rib=(ribWave-.5)*ribDepth
    // Sculptural pushed-back folds behind the cuff + natural gravity drape.
    const f1=Math.exp(-(((-xBase-(-startX+66))/16)**2))
    const f2=Math.exp(-(((-xBase-(-startX+104))/22)**2))
    const f3=Math.exp(-(((-xBase-(-startX+156))/28)**2))
    const bunch=3.2*f1+2.3*f2*(1+.35*Math.cos(t-.5))+1.6*f3*(1+.3*Math.sin(2*t+.4))
    const crease=pastCuff*(1.7*Math.cos(3*t+xBase*.034)+1.2*Math.sin(2*t-xBase*.025)+1.9*Math.max(0,-Math.sin(t)))
    const lipDrop=(1-Math.cos(rollAngle))*2.1
    const extra=baseLift+rib+pastCuff*2.6+bunch+crease-lipDrop
    p.push(x,(a*expand+extra)*Math.cos(t),(b*expand+extra)*Math.sin(t))
    uv.push(j/nt,-xBase/115)
    // Baked ambient occlusion: deep dark valleys between knit ribs, fold troughs, and turned-in hem.
    const ribAo=1-(1-ribWave)*(1-.62*pastCuff)*.64
    const foldAo=1-.24*Math.max(0,-Math.cos(3*t+xBase*.034))*pastCuff
    const hemAo=1-.76*Math.pow(lip,1.4)
    const ao=ribAo*foldAo*hemAo
    cols.push(ao,ao,ao)
    const k=i*(nt+1)+j
    if(i*j)index.push(k-nt-2,k-nt-1,k,k-nt-2,k,k-1)
   }
   const g=new T.BufferGeometry()
   g.setIndex(index)
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
   g.computeVertexNormals()
   const baseCol=new T.Color(color)
   const lum=baseCol.r*.299+baseCol.g*.587+baseCol.b*.114
   const clothSheen=baseCol.clone().lerp(new T.Color(0xffffff),.16)
   const sleeveMesh=mesh(g,new T.MeshPhysicalMaterial({
    color,map:knitDiff,normalMap:knitNor,normalScale:knitNorScale,
    roughnessMap:knitRough,roughness:.95,
    sheen:lum<.15?.16:.32,sheenRoughness:.86,sheenColor:clothSheen,
    vertexColors:true,envMapIntensity:lum<.15?.16:.28,side:T.DoubleSide
   }))
   sleeveMesh.castShadow=false
   sleeveMesh.receiveShadow=true
  }

  const addShirtSleeve=(color:string,cuffOnly:boolean)=>{
   const nx=cuffOnly?44:180, nt=180
   const p:number[]=[],uv:number[]=[],cols:number[]=[],index:number[]=[]
   const isWhite=color==='#f6f5f1'
   const startX=cuffOnly?-26:-27
   const cuffEnd=-startX+64
   for(let i=0;i<=nx;i++)for(let j=0;j<=nt;j++){
    const t=j*tau/nt
    const lip=Math.max(0,i-(nx-5))/5
    const rollAngle=lip*pi*.95
    const xBase=cuffOnly
     ? startX-(nx-5-Math.min(i,nx-5))*1.15
     : startX-(nx-5-Math.min(i,nx-5))*2.05-Math.pow(Math.max(0,62-i),1.35)*1.1+.3*Math.cos(2*t+.5)
    const x=xBase+Math.sin(rollAngle)*1.4
    const expand=1+Math.min(220,-xBase-10)*.0028
    const pastCuff=cuffOnly?0:T.MathUtils.smoothstep(-xBase,cuffEnd-2,cuffEnd+4)
    // Sharp recessed cuff-to-sleeve seam + crisp double-row top-stitching dashes on the French cuff.
    const dash=.5+.5*Math.sin(t*140)
    const seamGroove=cuffOnly?0:Math.exp(-(((-xBase-(cuffEnd-1))/1.6)**2))
    const edgeStitch=(1-pastCuff)*dash*(
     Math.exp(-(((-xBase-(-startX+5.5))/1.0)**2))+
     Math.exp(-(((-xBase-(-startX+9.5))/.9)**2))*.55+
     Math.exp(-(((-xBase-(cuffEnd-5))/1.0)**2))
    )
    // Crisp French-cuff split & wrap overlap on outer-top pinky side of wrist (t near 2.26 rad).
    const wrapAngle=Math.atan2(Math.sin(t-2.26),Math.cos(t-2.26))
    const cuffOverlap=(1-pastCuff)*2.2*T.MathUtils.smoothstep(wrapAngle,-.08,.12)*(1-T.MathUtils.smoothstep(wrapAngle,.9,1.5))
    const overlapShadow=(1-pastCuff)*Math.exp(-(((wrapAngle+.07)/.06)**2))
    // Two crisp tailored pleats tucked right into the cuff seam, flaring into loose draped cotton creases.
    const pleatEnv=pastCuff*Math.exp(-(((-xBase-(cuffEnd+8))/46)**2))
    const p1=Math.exp(-(((Math.atan2(Math.sin(t-.32),Math.cos(t-.32)))/.13)**2))
    const p2=Math.exp(-(((Math.atan2(Math.sin(t+.18),Math.cos(t+.18)))/.13)**2))
    const pleats=pleatEnv*(2.8*p1+2.5*p2)
    // Sharp diagonal cotton elbow/forearm creases + gravity drape.
    const c1=Math.sin(2.4*t+xBase*.042+.4)
    const c2=Math.cos(3.2*t-xBase*.031-1.1)
    const c3=Math.sin(5.0*t+xBase*.055)
    const sharpFold=pastCuff*(2.4*Math.sign(c1)*Math.pow(Math.abs(c1),.68)+1.7*Math.sign(c2)*Math.pow(Math.abs(c2),.72)+.75*c3)
    const gravitySag=pastCuff*(3.6+4.4*Math.pow(Math.max(0,-Math.sin(t-.15)),1.4))
    // Raised sewn sleeve placket (gauntlet) strip with pointed mitered tip along outer-top pinky forearm.
    const plT=Math.atan2(Math.sin(t-2.26),Math.cos(t-2.26))
    const plInX=pastCuff*(1-T.MathUtils.smoothstep(-xBase,cuffEnd+78,cuffEnd+90))
    const placket=plInX*(1-T.MathUtils.smoothstep(Math.abs(plT),.14,.18))*1.35
    const placketEdge=plInX*Math.exp(-(((Math.abs(plT)-.16)/.03)**2))
    const lipDrop=(1-Math.cos(rollAngle))*1.8
    const extra=4.3-1.15*seamGroove-.2*edgeStitch+cuffOverlap+pleats+sharpFold+gravitySag+placket-lipDrop
    p.push(x,(a*expand+extra)*Math.cos(t),(b*expand+extra)*Math.sin(t))
    uv.push(j/nt,-xBase/130)
    // Rich realistic AO: cuff join seam, overlap shadow, pleat troughs, cotton crease valleys, placket edges.
    const underSweater=cuffOnly?T.MathUtils.smoothstep(-xBase,-startX+17,-startX+31):0
    const seamAo=1-.50*seamGroove-.18*edgeStitch-.42*overlapShadow-.24*placketEdge
    const foldAo=1-pastCuff*(.22*Math.max(0,-c1)+.16*Math.max(0,-c2)+.18*pleatEnv*Math.max(0,p1+p2-.45))
    const ao=Math.max(.22,(1-.62*underSweater)*(1-.52*Math.pow(lip,1.5))*seamAo*foldAo)
    cols.push(ao,ao,ao)
    const k=i*(nt+1)+j
    if(i*j)index.push(k-nt-2,k-nt-1,k,k-nt-2,k,k-1)
   }
   const g=new T.BufferGeometry()
   g.setIndex(index)
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
   g.computeVertexNormals()
   const clothSheen=new T.Color(color).lerp(new T.Color(0xffffff),.12)
   const shirtMesh=mesh(g,new T.MeshPhysicalMaterial({
    color,map:shirtDiff,normalMap:shirtNor,normalScale:shirtNorScale,
    roughnessMap:shirtRough,roughness:.84,
    sheen:isWhite?.26:.14,sheenRoughness:.76,sheenColor:clothSheen,
    vertexColors:true,envMapIntensity:isWhite?.26:.16,side:T.DoubleSide
   }))
   shirtMesh.castShadow=false
   shirtMesh.receiveShadow=true
   if(!cuffOnly){
    // Luxury turned round cufflink (polished bezel rim + fine inner ring + domed onyx cabochon + shank)
    const frameMat=new T.MeshStandardMaterial({
     color:isWhite?0xe2e6ec:0xedd08a,metalness:.94,roughness:.14,envMapIntensity:1.45
    })
    const inlayMat=new T.MeshPhysicalMaterial({
     color:isWhite?0x0f1014:0x17181d,roughness:.08,metalness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.25
    })
    const holeMat=new T.MeshStandardMaterial({color:isWhite?0x9a968e:0x0b0c0e,roughness:.95})
    const cx=startX-32, ca=2.26
    const cExp=1+Math.min(220,-cx-10)*.0028
    const cRy=a*cExp+6.3, cRz=b*cExp+6.3
    const cl=new T.Group()
    cl.position.set(cx,cRy*Math.cos(ca),cRz*Math.sin(ca))
    const cNrm=new T.Vector3(0,Math.cos(ca)/cRy,Math.sin(ca)/cRz).normalize()
    cl.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),cNrm)
    // Stitched buttonhole slit under the cufflink
    const slit=new T.Mesh(new T.BoxGeometry(8.5,.35,1.5),holeMat)
    slit.position.y=-.5
    cl.add(slit)
    // Metallic shank post
    const post=new T.Mesh(new T.CylinderGeometry(1.15,1.15,2.2,20),frameMat)
    post.position.y=.5
    cl.add(post)
    // Tapered round metallic base + rolled outer bezel ring + fine inner rim + domed onyx cabochon
    const cup=new T.Mesh(new T.CylinderGeometry(6.2,5.0,1.6,48),frameMat)
    cup.position.y=1.9
    cl.add(cup)
    const outerRim=new T.Mesh(new T.TorusGeometry(5.65,.68,24,48),frameMat)
    outerRim.rotation.x=pi/2; outerRim.position.y=2.65
    cl.add(outerRim)
    const innerRim=new T.Mesh(new T.TorusGeometry(4.65,.24,16,48),frameMat)
    innerRim.rotation.x=pi/2; innerRim.position.y=2.92
    cl.add(innerRim)
    const cabochon=new T.Mesh(new T.SphereGeometry(4.6,48,24,0,tau,0,pi*.5),inlayMat)
    cabochon.scale.y=.30; cabochon.position.y=2.62
    cl.add(cabochon)
    root.add(cl)

    // Smaller mother-of-pearl gauntlet placket button with cross-stitch thread
    const btnColor=isWhite?0xf4efe4:0x25272e
    const btnMat=new T.MeshPhysicalMaterial({color:btnColor,roughness:.22,metalness:.06,clearcoat:.75,clearcoatRoughness:.18,envMapIntensity:.85})
    const threadMat=new T.MeshStandardMaterial({color:isWhite?0xd8d2c6:0x141518,roughness:.85})
    const gx=startX-104, ga=2.26
    const gExp=1+Math.min(220,-gx-10)*.0028
    const gRy=a*gExp+9.9, gRz=b*gExp+9.9
    const grp=new T.Group()
    grp.position.set(gx,gRy*Math.cos(ga),gRz*Math.sin(ga))
    const gNrm=new T.Vector3(0,Math.cos(ga)/gRy,Math.sin(ga)/gRz).normalize()
    grp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),gNrm)
    const disc=new T.Mesh(new T.CylinderGeometry(3.2,3.4,1.5,28),btnMat)
    disc.receiveShadow=true
    grp.add(disc)
    for(const rot of [pi/4,-pi/4]){
     const th=new T.Mesh(new T.BoxGeometry(2.0,.35,.32),threadMat)
     th.position.y=.82; th.rotation.y=rot
     grp.add(th)
    }
    root.add(grp)
   }
  }

  if(outfit.kind==='knit')addKnitSleeve(outfit.color,-28,3.4)
  else if(outfit.kind==='shirt')addShirtSleeve(outfit.color,false)
  else{
   // Layered: crisp white shirt cuff peeking 20 mm out from under a ribbed knit sweater!
   addShirtSleeve(outfit.shirt??'#f6f5f1',true)
   addKnitSleeve(outfit.color,-46,6.8)
  }
 }
 root.position.z=-b
 const watch=reused??await buildWatch(entry,a,b)
 watch.name='watch'
 root.add(watch)
 watch.position.z=b
 return root
}
