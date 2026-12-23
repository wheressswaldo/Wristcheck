import * as T from 'three'
import {sceneLight} from './materials.ts'

/** Colours across the light, along it, and of the print. */
export interface Sunray {shade:T.Color;highlight:T.Color;lettering:T.Color}

/**
 * A lacquered dial with radial brushing that follows the light in the dial plane. The print, painted white
 * on a clear texture, stays diffuse. Inside `plain`, a share of the radius, the dial is grained and shines evenly.
 */
export function sunray(print:T.Texture,{shade,highlight,lettering}:Sunray,plain=0){
 const m=new T.ShaderMaterial({
  uniforms:{printMap:{value:print},angle:sceneLight.angle,tint:sceneLight.tint,plain:{value:plain},
   shade:{value:shade},highlight:{value:highlight},lettering:{value:lettering}},
  vertexShader:`
   varying vec2 coord,axis;
   uniform float angle;
   void main(){
    coord=uv;
    vec3 light=normalize(vec3(-.55+sin(angle),.76,1.));
    axis=(light*normalMatrix).xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord,axis;
   uniform sampler2D printMap;
   uniform float plain;
   uniform vec3 tint,shade,highlight,lettering;
   float hash(float n){return fract(sin(n*127.1)*43758.5453);}
   float brushed(vec2 p){
    float a=atan(p.y,p.x)*210.,i=floor(a),f=a-i;
    return mix(hash(i),hash(i+1.),f*f*(3.-2.*f))-.5;
   }
   void main(){
    vec2 p=2.*coord-1.;
    float r=length(p);
    float shine=abs(dot(p,axis))/max(.001,r*length(axis));
    float ray=.2*shine+.8*pow(min(1.,shine),15.);
    // Fine lines of the sunray. They fade out before they are finer than a pixel.
    float fine=1.-smoothstep(.25,1.2,210./max(r,.02)*max(fwidth(p.x),fwidth(p.y)));
    ray=clamp(ray+brushed(p)*.08*fine*(.3+shine),0.,1.);
    if(plain>0.)ray=mix(.42+.1*dot(p,normalize(axis+1e-4)),ray,smoothstep(plain-fwidth(r),plain+fwidth(r),r));
    vec3 base=mix(shade,highlight,ray);
    base*=1.10-.35*r*r;
    float ink=texture2D(printMap,coord,-1.).a;
    gl_FragColor=vec4(mix(base,lettering,ink)*tint,1.);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 return m
}
