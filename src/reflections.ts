import * as T from 'three'
import {metalLight} from './watches/metal.ts'
import type {ScenePreset} from './environments.ts'

// The studio the metal parts reflect. Product photographers light watches with
// one large softbox, a few strip cards and black flags between them. The cards
// are drawn analytically, so their edges stay sharp in a polished bevel.
const studio=new T.ShaderMaterial({
 side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false,
 uniforms:{
  key:{value:new T.Vector3()},
  keyTint:{value:new T.Color()},
  sky:{value:new T.Color()},
  ground:{value:new T.Color()},
  photo:{value:null as T.Texture|null},
  location:{value:0}
 },
 vertexShader:`
  varying vec3 d;
  void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
  varying vec3 d;
  uniform vec3 key,keyTint,sky,ground;
  uniform sampler2D photo;
  uniform float location;
  // Rectangular card facing the watch. Returns coverage and position on the card.
  vec3 card(vec3 r,vec3 at,vec2 size,float feather){
   vec3 c=normalize(at),right=normalize(cross(vec3(0.,1.,0.),c)),up=cross(c,right);
   float facing=dot(r,c);
   if(facing<.05)return vec3(0.);
   vec2 p=vec2(dot(r,right),dot(r,up))/facing;
   vec2 edge=1.-smoothstep(size-feather,size+feather,abs(p));
   return vec3(edge.x*edge.y,p/size);
  }
  void main(){
   vec3 r=normalize(d);
   // Neutral room, darker toward the floor, with a grey card around the lens.
   vec3 room=mix(ground*.10,sky*.27,smoothstep(-.75,.9,r.y));
   room+=sky*.24*smoothstep(.35,1.,r.z);
   if(location>.5){
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
    vec3 scene=textureLod(photo,uv,2.).rgb;
    float l=dot(scene,vec3(.2126,.7152,.0722));
    // An 8-bit photo clips its lamps and sky. Restore some of that range.
    scene=mix(vec3(l),scene,.6)*(.75+3.2*l*l);
    room=mix(room,scene,.62);
   }
   vec3 c=card(r,key,vec2(.95,.42),.07);
   vec3 light=keyTint*c.x*(1.55+.9*c.z);
   c=card(r,vec3(-.95,.02,.42),vec2(.17,1.05),.035);
   light+=mix(keyTint,vec3(1.),.6)*c.x*(1.5+.35*c.z);
   c=card(r,vec3(.92,.10,.30),vec2(.36,.85),.09);
   light+=sky*c.x*(1.05-.3*c.y);
   c=card(r,vec3(.12,-.86,.50),vec2(1.1,.20),.05);
   light+=mix(ground,vec3(1.),.7)*c.x*.95;
   // Rim cards behind the wrist outline the case at grazing angles.
   c=card(r,vec3(-.55,.35,-.8),vec2(.28,.8),.1);
   light+=sky*c.x*.9;
   c=card(r,vec3(.65,-.1,-.75),vec2(.2,.9),.1);
   light+=sky*c.x*.8;
   // The softbox hangs in front of a dark flag, which gives polish its contrast.
   float flag=card(r,key,vec2(1.15,.72),.16).x;
   room*=1.-.6*flag;
   gl_FragColor=vec4(room+light*mix(1.,.72,location),1.);
  }`
})
const room=new T.Scene()
room.add(new T.Mesh(new T.SphereGeometry(5,48,24),studio))
let generator:T.PMREMGenerator|undefined
let target:T.WebGLRenderTarget|undefined

/** Direction of the main light for a preset. The shadow light uses it too. */
export function keyDirection(sun:number){
 return new T.Vector3(-1+3*Math.sin(sun),3*Math.cos(sun),3)
}

export function lightMetals(renderer:T.WebGLRenderer,preset:ScenePreset,photo:T.Texture|null){
 generator??=new T.PMREMGenerator(renderer)
 const u=studio.uniforms
 // Bounced light in a studio is a little cooler than the lamp.
 const white=new T.Color(0xf1f5fb)
 // Hang the softbox a little higher than the lamp. Faces that look straight at
 // the camera then mirror the grey room and keep their shape.
 const lamp=keyDirection(preset.sun)
 u.key.value.set(lamp.x*1.25,lamp.y*1.25,lamp.z*.72)
 u.keyTint.value.set(preset.color).lerp(white,.8)
 u.sky.value.set(preset.hemiSky).lerp(white,.85)
 u.ground.value.set(preset.hemiGround).lerp(white,.85)
 u.photo.value=photo
 u.location.value=photo?1:0
 target?.dispose()
 target=generator.fromScene(room,0,.1,20,{size:256}) as T.WebGLRenderTarget
 u.photo.value=null
 metalLight.studio.value=target.texture
 metalLight.studioLods.value=target.texture.mipmaps!.length-1
 metalLight.exposure.value=preset.metalExposure
 return target.texture
}
