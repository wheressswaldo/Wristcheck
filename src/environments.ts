import * as T from 'three'
import {reflection,locationMix} from './watches/watch-kit'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const loader=new GLTFLoader()
export const poses=await Promise.all(['curl','grip','relaxed'].map(async name=>{
 const gltf=await loader.loadAsync('./'+name+'.glb')
 return (gltf.scene.children[0] as T.Mesh).geometry.scale(1000,1000,1000)
}))

export interface ScenePreset {
 title: string
 pose: number
 height: number
 width: number
 angle: number
 roll: number
 tilt: number
 sun: number
 power: number
 color: number
 fill: number
 softness: number
 hemiSky: number
 hemiGround: number
 hemiPower: number
 metalExposure: number
 lume: number
 image?: string
 blur?: number
 brightness?: number
}

export const presets:ScenePreset[]=[
 {
  title:'Studio',pose:0,height:154,width:134,angle:.32,roll:-.16,tilt:.08,
  sun:0,power:2.16,color:0xfff3e8,fill:1.25,softness:6,
  hemiSky:0xfff4ea,hemiGround:0x695038,hemiPower:.42,metalExposure:1,lume:0
 },
 {
  title:'Porsche 911',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:-.48,power:2.35,color:0xe6f0ff,fill:1.18,softness:5.5,
  hemiSky:0xdce8ff,hemiGround:0x2a2b30,hemiPower:.44,metalExposure:.98,lume:0,
  image:'porsche.jpg',blur:.0022,brightness:.94
 },
 {
  title:'Bright daylight',pose:2,height:134,width:132,angle:.36,roll:-.1,tilt:.22,
  sun:1.08,power:3.35,color:0xfff3de,fill:1.38,softness:1.5,
  hemiSky:0xdceeff,hemiGround:0x7c6f5d,hemiPower:.56,metalExposure:1.06,lume:0,
  image:'park.jpg',blur:.0065,brightness:.94
 },
 {
  title:'Golden hour',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.16,
  sun:-1.15,power:2.95,color:0xffbe76,fill:1.22,softness:2.8,
  hemiSky:0xffd5a0,hemiGround:0x5c3e26,hemiPower:.48,metalExposure:1.02,lume:0,
  image:'golden.jpg',blur:.0032,brightness:.92
 },
 {
  title:'Evening lounge',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.65,power:1.32,color:0xffc482,fill:.70,softness:8.5,
  hemiSky:0x8a5b32,hemiGround:0x1a120d,hemiPower:.28,metalExposure:.50,lume:.30,
  image:'lounge.jpg',blur:.0034,brightness:.82
 },
 {
  title:'Night (Lume)',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.35,power:.32,color:0x7aa4e8,fill:.22,softness:10,
  hemiSky:0x263a66,hemiGround:0x070910,hemiPower:.14,metalExposure:.17,lume:1.0,
  image:'night.jpg',blur:.0026,brightness:.78
 }
]

const textures=new T.TextureLoader()
const backdrops=new Map<string,Promise<T.Texture>>()
function loadBackdrop(name:string){
 if(!backdrops.has(name))backdrops.set(name,textures.loadAsync('./'+name).then(tex=>{
  tex.colorSpace=T.SRGBColorSpace
  tex.mapping=T.EquirectangularReflectionMapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  return tex
 }))
 return backdrops.get(name)!
}

// Screen-space parallax backdrop with natural lens bokeh and aspect-preserving cover fit.
// Moves smoothly with wrist roll/tilt/zoom so environments feel grounded in 3D space.
const backdropMat=new T.ShaderMaterial({
 uniforms:{
  photo:reflection,
  screenAspect:{value:16/9},
  imageAspect:{value:16/9},
  parallax:{value:new T.Vector2()},
  zoomScale:{value:.78},
  blur:{value:.003},
  brightness:{value:1}
 },
 depthTest:false,
 depthWrite:false,
 vertexShader:`
  varying vec2 vUv;
  void main(){
   vUv=uv;
   gl_Position=vec4(position.xy,.9999,1.);
  }`,
 fragmentShader:`
  varying vec2 vUv;
  uniform sampler2D photo;
  uniform float screenAspect,imageAspect,zoomScale,blur,brightness;
  uniform vec2 parallax;
  void main(){
   vec2 p=vUv-.5;
   float ratio=screenAspect/max(.001,imageAspect);
   if(ratio>1.) p.y/=ratio;
   else p.x*=ratio;
   float scale=clamp(.85-(zoomScale-.78)*.06,.75,.90);
   vec2 uv=clamp(p*scale+.5+parallax,vec2(.003),vec2(.997));
   // Smooth 24-tap Vogel-spiral optical disc bokeh with mip-matched sampling (no ghosting or pixelation).
   const float GOLDEN=2.39996323;
   vec2 radius=vec2(blur,blur*imageAspect);
   float lod=clamp(blur*260.,0.,2.2);
   vec3 acc=vec3(0.);
   float wSum=0.;
   for(int i=0;i<24;i++){
    float fi=float(i)+.5;
    float r=sqrt(fi/24.);
    float a=fi*GOLDEN;
    vec2 off=vec2(cos(a),sin(a))*r*radius;
    float w=1.-.35*r*r;
    acc+=textureLod(photo,clamp(uv+off,vec2(.003),vec2(.997)),lod).rgb*w;
    wSum+=w;
   }
   vec3 rgb=acc/wSum;
   float vig=1.-.26*dot(vUv-.5,vUv-.5);
   gl_FragColor=vec4(rgb*brightness*vig,1.);
   #include <colorspace_fragment>
  }`
})
const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),backdropMat)
backdrop.frustumCulled=false
backdrop.renderOrder=-10

export function updateBackdrop(aspect:number,roll:number,tilt:number,zoom:number){
 const u=backdropMat.uniforms
 u.screenAspect.value=aspect
 u.parallax.value.set(
  T.MathUtils.clamp(-roll*.055,-.068,.068),
  T.MathUtils.clamp(tilt*.055,-.058,.058)
 )
 u.zoomScale.value=zoom
}

export async function surroundings(scene:T.Scene,id:number,studio:T.Texture,beforeSwap?:()=>void){
 scene.userData.setting=id
 const preset=presets[id]
 if(!preset?.image){
  beforeSwap?.()
  backdrop.removeFromParent()
  scene.environment=studio
  locationMix.value=0
  return true
 }
 const tex=await loadBackdrop(preset.image)
 if(scene.userData.setting!==id)return false
 beforeSwap?.()
 scene.environment=tex
 reflection.value=tex
 locationMix.value=1
 const img=tex.image as {width?:number;height?:number}|undefined
 const u=backdropMat.uniforms
 u.imageAspect.value=img?.width&&img?.height?img.width/img.height:16/9
 u.blur.value=preset.blur??.003
 u.brightness.value=preset.brightness??1
 if(!backdrop.parent)scene.add(backdrop)
 return true
}
