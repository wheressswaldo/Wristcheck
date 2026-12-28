import * as T from 'three'
import {once} from './parts.ts'
import type {Shape} from './rig.ts'

const loader=new T.TextureLoader()
async function map(file:string){
 const tex=await loader.loadAsync(`./skin-${file}.webp`)
 tex.anisotropy=8
 tex.userData.shared=true
 return tex
}
// Tint: blood, melanin and veins. Mask: palm, nail and gloss. scripts/arm paints both.
const skins=new Map<boolean,{relief:T.Texture;tint:T.Texture;mask:T.Texture}>()
export const loadSkin=once(async(female:boolean)=>{
 const prefix=female?'female-':''
 const [relief,tint,mask]=await Promise.all(['normal','tint','mask'].map(file=>map(prefix+file)))
 skins.set(female,{relief,tint,mask})
})

export interface Shade {value:number}

/** Skin of any tone. `contact` darkens the skin under the bracelet, `cuff` the skin inside the sleeve. */
export function skinMaterial(tone:string,contact:Shade,cuff:number|null,female:boolean,polish?:string){
 const {relief,tint,mask}=skins.get(female)!
 const base=new T.Color(tone),mixed=(to:number,amount:number)=>({value:base.clone().lerp(new T.Color(to),amount)})
 const material=new T.MeshPhysicalMaterial({
  color:tone,normalMap:relief,normalScale:new T.Vector2(1,1).multiplyScalar(female ? .68:1),
  roughness:.5,ior:1.42,envMapIntensity:.9
 })
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   tintMap:{value:tint},maskMap:{value:mask},contact,cuff:{value:cuff??-1e4},
   // Palms and nails carry little melanin, whatever the tone of the arm.
   palmTone:mixed(0xe3a68c,.42),
   nailTone:polish?{value:new T.Color(polish)}:mixed(0xe8b3a2,.5),
   edgeTone:polish?{value:new T.Color(polish)}:mixed(0xf1e3d2,.72),
   nailGloss:{value:polish ? .14:.24}
  })
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 restPosition;\nvarying vec2 skinUv;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nrestPosition=position;\nskinUv=uv;')
  if(female){
   // Only the separate nail plates carry polish. The old atlas includes
   // painted nails on the skin, which can extend past a plate's edge.
   shader.vertexShader='attribute float _nail; varying float plate;\n'+shader.vertexShader
    .replace('skinUv=uv;', 'skinUv=uv; plate=_nail;')
   shader.fragmentShader='varying float plate;\n'+shader.fragmentShader
  }
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec3 restPosition;
    varying vec2 skinUv;
    uniform sampler2D tintMap,maskMap;
    uniform vec3 palmTone,nailTone,edgeTone;
    uniform float contact,cuff,nailGloss;`)
   .replace('#include <map_fragment>',`
    vec3 marks=texture2D(tintMap,skinUv).rgb,zones=texture2D(maskMap,skinUv).rgb;
    ${female?'zones.g=plate;':''}
    float blood=(marks.r-.5)*2.,nail=smoothstep(.1,.5,zones.g),edge=smoothstep(.5,1.,zones.g);
    vec3 tone=mix(diffuseColor.rgb,palmTone,zones.r);
    tone*=exp(blood*vec3(.10,-.42,-.36));
    tone*=exp(-(marks.g-.35)*vec3(1.5,2.1,2.5));
    tone*=mix(vec3(1.),vec3(.80,.93,1.),marks.b*.6);
    tone=mix(tone,mix(nailTone,edgeTone,edge),nail);
    // Light cannot reach the skin under the band or up the sleeve.
    float seat=1.-smoothstep(8.,17.,abs(restPosition.x));
    float inside=1.-smoothstep(cuff-9.,cuff+2.5,restPosition.x);
    float reach=(1.-.62*seat*contact)*(1.-.9*inside);
    diffuseColor.rgb=tone*reach;`)
   .replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=mix(.60-.26*(zones.b-.5),nailGloss,nail)+.07*zones.r;`)
   // Light entering skin leaves again a few millimetres away, red furthest.
   // Let it wrap past the terminator, by channel, and fill the finest creases.
   .replace('#include <lights_physical_pars_fragment>',(T.ShaderChunk.lights_physical_pars_fragment as string)
    .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
     float facing=dot(geometryNormal,directLight.direction),dotNL=saturate(facing);
     const vec3 wrap=vec3(.30,.105,.06);
     vec3 lit=max(vec3(0.),(facing+wrap)/(1.+wrap));
     lit*=lit*(1.5-.5*lit)*.35+.65*mix(vec3(1.),lit,.35)+.0;
     vec3 scattered=mix(lit,vec3(dotNL),.12);`)
    .replace(/reflectedLight\.directDiffuse \+= irradiance \*/g,'reflectedLight.directDiffuse += scattered*directLight.color *'))
 }
 material.customProgramCacheKey=()=>female?'skin-plates':'skin'
 return material
}

/** Tapered hairs over the forearm and the back of the hand, as ribbons that face the camera. */
export function buildHair(source:T.BufferGeometry,tone:string,full:boolean,contact:{value:number},cuff:number|null){
 const at=source.attributes.position,joints=source.attributes.skinIndex,weights=source.attributes.skinWeight
 // Hairs are stored in random order, so any share of them is spread evenly.
 const strands=Math.floor(at.count/4*(full?1:.4)),p=new T.Vector3(),q=new T.Vector3()
 const position:number[]=[],along:number[]=[],side:number[]=[],joint:number[]=[],weight:number[]=[],index:number[]=[]
 const vertex=(o:number)=>new T.Vector3().fromBufferAttribute(at,o)
 for(let s=0;s<strands;s++){
  const o=s*4
  if(cuff!==null&&at.getX(o)<cuff+1)continue
  const first=position.length/3
  for(let k=0;k<4;k++){
   p.copy(vertex(o+k)); q.copy(vertex(o+Math.min(3,k+1))).sub(vertex(o+Math.max(0,k-1)))
   for(const edge of [-1,1]){
    position.push(p.x,p.y,p.z); along.push(q.x,q.y,q.z); side.push(edge*[1,.9,.62,.12][k],[.75,1,.85,.25][k])
    for(let c=0;c<4;c++){joint.push(joints.getComponent(o,c)); weight.push(weights.getComponent(o,c))}
   }
   if(k){const i=first+k*2;index.push(i-2,i-1,i,i,i-1,i+1)}
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(along,3))
 g.setAttribute('strand',new T.Float32BufferAttribute(side,2))
 g.setAttribute('skinIndex',new T.Uint8BufferAttribute(joint,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 g.userData={fibres:true} satisfies Shape
 const color=new T.Color(tone).multiply(full?new T.Color(.17,.12,.09):new T.Color(.30,.21,.14))
 const material=new T.MeshLambertMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{viewHeight,contact})
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nattribute vec2 strand;\nuniform float viewHeight,contact;\nvarying float cover;')
   // Hairs are thinner than a pixel. Draw them a pixel wide and fade them to match.
   .replace('#include <project_vertex>',`#include <project_vertex>
    vec3 across=normalize(cross(transformedNormal,mvPosition.xyz));
    float pixel=-mvPosition.z*2./(projectionMatrix[1][1]*viewHeight),thick=${full?'.075':'.045'};
    float width=max(thick,pixel*1.1);
    // The band presses the hairs below it flat. They show again once it is off.
    cover=strand.y*thick/width*(1.-contact*(1.-smoothstep(9.5,12.5,abs(position.x))));
    mvPosition.xyz+=across*strand.x*width*.5;
    gl_Position=projectionMatrix*mvPosition;
    vNormal=normalize(cross(across,transformedNormal));
    vNormal*=sign(vNormal.z);`)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying float cover;')
   .replace('#include <map_fragment>','diffuseColor.a*=cover;')
 }
 material.customProgramCacheKey=()=>'hair'+full
 return {geometry:g,material}
}
/** Height of the picture in pixels. The viewer keeps it current. */
export const viewHeight={value:1000}
