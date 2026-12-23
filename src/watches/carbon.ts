import * as T from 'three'
import {sceneLight} from './materials.ts'
import {metalLight} from './metal.ts'

// Forged carbon: chopped fibre pressed into resin. Every flake has its own
// direction and catches the studio lights like a tiny brushed surface.
export const forgedCarbon=new T.ShaderMaterial({
 uniforms:{tint:sceneLight.tint,...metalLight},
 side:T.DoubleSide,
 vertexShader:`
  centroid varying vec3 N;
  varying vec3 P,L;
  void main(){
   N=normalMatrix*normal;
   L=position;
   P=(modelViewMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*vec4(P,1.);
  }`,
 fragmentShader:`
  centroid varying vec3 N;
  varying vec3 P,L;
  uniform vec3 tint;
  uniform samplerCube studio;
  uniform float studioLods;
  #include <common>
  vec3 hash33(vec3 p){
   p=fract(p*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yxz+33.33);
   return fract((p.xxy+p.yxx)*p.zyx);
  }
  float noise3(vec3 p){
   vec3 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(
    mix(mix(hash33(i).x,hash33(i+vec3(1,0,0)).x,f.x),mix(hash33(i+vec3(0,1,0)).x,hash33(i+vec3(1,1,0)).x,f.x),f.y),
    mix(mix(hash33(i+vec3(0,0,1)).x,hash33(i+vec3(1,0,1)).x,f.x),mix(hash33(i+vec3(0,1,1)).x,hash33(i+vec3(1,1,1)).x,f.x),f.y),
    f.z
   );
  }
  vec2 voronoiCarbon(vec3 p){
   vec3 i=floor(p), f=fract(p);
   float d1=8.;
   vec3 bestId=vec3(0.);
   for(int z=-1;z<=1;z++)
    for(int y=-1;y<=1;y++)
     for(int x=-1;x<=1;x++){
      vec3 o=vec3(float(x),float(y),float(z));
      vec3 h=hash33(i+o);
      vec3 r=o+h-f;
      float d=dot(r,r);
      if(d<d1){d1=d;bestId=i+o;}
     }
   vec3 cellH=hash33(bestId);
   return vec2(cellH.x,cellH.y);
  }
  void main(){
   vec3 v=normalize(-P),n=normalize(N),r=reflect(-v,n);
   vec3 sp=L+vec3(17.3,-9.1,4.7);
   vec3 warp=vec3(noise3(sp*.28),noise3(sp*.28+vec3(7.1,2.3,5.9)),noise3(sp*.28+vec3(3.4,9.2,1.7)))*2.4-1.2;
   vec3 wp=sp+warp;
   vec2 c1=voronoiCarbon(wp*vec3(.36,.58,.45));
   vec2 c2=voronoiCarbon(wp*vec3(.74,.42,.55)+vec3(4.2,8.1,1.9));
   float wMix=smoothstep(.30,.70,noise3(wp*.48+vec3(2.1,6.4,3.3)));
   float tone=mix(c1.x,c2.y,wMix);
   float phi=mix(c1.y,c2.x,wMix)*6.28318;
   vec2 fDir=vec2(cos(phi),sin(phi));
   float fiber=sin(dot(wp.xy,fDir)*14.+tone*10.)*.5+.5;
   vec3 light=textureLod(studio,inverseTransformDirection(r,viewMatrix),studioLods*.8).rgb;
   float aniso=pow(abs(dot(fDir,normalize(r.xy+vec2(.001)))),2.8);
   float rim=pow(max(0.,1.-abs(dot(n,v))),2.6)*.06;
   vec3 color=vec3(1.,1.01,1.04)*mix(.012,.036,tone)*(.86+.24*fiber);
   color+=light*(.012+.07*aniso*(.35+.65*tone)+rim);
   gl_FragColor=vec4(color*tint,1.);
   #include <colorspace_fragment>
  }`
})
forgedCarbon.userData.shared=true
