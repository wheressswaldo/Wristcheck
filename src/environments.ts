import * as T from 'three'
import {reflection,locationMix} from './watches/submariner'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const loader=new GLTFLoader()
export const poses=await Promise.all(['curl','grip','relaxed'].map(async name=>{
 const gltf=await loader.loadAsync('./'+name+'.glb')
 return (gltf.scene.children[0] as T.Mesh).geometry.scale(1000,1000,1000)
}))
export const presets=[
 {title:'Studio',pose:0,height:154,width:134,angle:.32,roll:-.16,tilt:.08,sun:0,power:2.16,color:0xfff3e8,fill:1.25,softness:6},
 {title:'Behind the wheel',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,sun:-.52,power:2.21,color:0xd9e9ff,fill:1.12,softness:8},
 {title:'Outdoor sun',pose:2,height:134,width:132,angle:.36,roll:-.1,tilt:.22,sun:1.08,power:3.28,color:0xffedd0,fill:1.35,softness:1.6},
 {title:'Looking down',pose:0,height:140,width:119,angle:-.13,roll:.06,tilt:.07,sun:.55,power:2.2,color:0xf0f5ff,fill:1.48,softness:9}
]
const textures=new T.TextureLoader()
const panoramas=new Map<string,Promise<T.Texture>>()
function panorama(name:string){
 if(!panoramas.has(name))panoramas.set(name,textures.loadAsync('./'+name+'.jpg').then(tex=>{
  tex.colorSpace=T.SRGBColorSpace
  tex.mapping=T.EquirectangularReflectionMapping
  return tex
 }))
 return panoramas.get(name)!
}
// Project the captured surroundings onto a sphere. Sphere and watch use
// the same panorama. The camera always points along the negative Z axis.
const surround=new T.Mesh(new T.SphereGeometry(2000,128,64),new T.ShaderMaterial({
 uniforms:{photo:reflection,heading:{value:0},pitch:{value:0},cabin:{value:false}},
 depthWrite:false,side:T.BackSide,
 vertexShader:`
 varying vec3 ray;
 void main(){
  ray=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 ray;
 uniform sampler2D photo;
 uniform float heading,pitch;
 uniform bool cabin;
 void main(){
  vec3 d=normalize(ray);
  d.xy*=cabin?1.49:1.16;
  d.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*d.yz;
  d=normalize(d);
  vec2 uv=vec2(atan(d.z,d.x)/6.283185+heading,asin(d.y)/3.141593+.5);
  vec3 rgb=textureLod(photo,uv,cabin?1.05:2.15).rgb;
  if(cabin)rgb=pow(rgb,vec3(1.19))*vec3(.73,.89,1.03);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
 }`
}))
surround.renderOrder=-10
const paving=textures.load('./pavement.jpg')
paving.colorSpace=T.SRGBColorSpace
paving.wrapS=paving.wrapT=T.RepeatWrapping
paving.repeat.set(2.1,2.1)
const ground=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshStandardMaterial({map:paving,bumpMap:paving,bumpScale:3.7,roughness:.94}))
ground.rotation.z=-.24
ground.position.z=-980
export function surroundings(scene:T.Scene,id:number,studio:T.Texture,draw:()=>void){
 surround.removeFromParent()
 ground.removeFromParent()
 scene.environment=studio
 scene.userData.setting=id
 locationMix.value=0
 if(!id)return
 if(id===3) scene.add(ground)
 panorama(id===1?'cabin':'park').then(tex=>{
  if(scene.userData.setting!==id)return
  scene.environment=tex
  reflection.value=tex
  locationMix.value=1
  const u=surround.material.uniforms
  u.cabin.value=id===1
  u.heading.value=id===1?.886:.5
  u.pitch.value=id===1?-.645:-.043
  if(id!==3)scene.add(surround)
  draw()
 })
}
