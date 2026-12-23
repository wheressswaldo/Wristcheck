import * as T from 'three'
import {sceneLight} from './materials.ts'
import {metalLight} from './metal.ts'

// Forged carbon: long tows of fibre pressed into resin. They swirl over the
// case like the grain of wood, and the lighter ones catch the studio lights.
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
  void main(){
   vec3 v=normalize(-P),n=normalize(N),r=reflect(-v,n);
   vec3 sp=L+vec3(17.3,-9.1,4.7);
   // The tows flow like the grain of wood: lines of equal height in a smooth field, broken where two chips meet.
   float chip=smoothstep(.485,.515,noise3(sp*vec3(.3,.19,.3)+vec3(2.1,6.4,3.3)));
   vec3 q=mix(sp,sp.yxz*vec3(.8,1.2,1.)+vec3(5.7,1.3,8.8),chip);
   float field=q.x*.42+noise3(q*vec3(.1,.075,.1))*9.+noise3(q*vec3(.34,.2,.3))*1.6+noise3(q*vec3(1.1,.5,1.))*.22;
   float tone=noise3(vec3(field*1.3,sp.xy*.16));
   float strand=noise3(vec3(field*7.,sp.yx*.3));
   float fine=noise3(vec3(field*26.,sp.xy*.8));
   float hair=pow(noise3(vec3(field*15.,sp.xy*.45)+9.),7.);
   vec3 light=textureLod(studio,inverseTransformDirection(r,viewMatrix),studioLods*.72).rgb;
   float rim=pow(max(0.,1.-abs(dot(n,v))),2.6)*.06;
   vec3 color=vec3(1.,1.01,1.03)*(.007+.012*tone+.009*strand+.006*fine+.05*hair);
   color*=.75;
   color+=light*(.04+.045*tone+.04*strand+.02*fine+.13*hair+rim);
   gl_FragColor=vec4(color*tint,1.);
   #include <colorspace_fragment>
  }`
})
forgedCarbon.userData.shared=true
