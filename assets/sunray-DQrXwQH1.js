import{Ht as e,o as t}from"./materials-CaGzgPzD.js";function n(n,{shade:r,highlight:i,lettering:a},o=0){let s=new e({uniforms:{printMap:{value:n},angle:t.angle,tint:t.tint,plain:{value:o},shade:{value:r},highlight:{value:i},lettering:{value:a}},vertexShader:`
   varying vec2 coord,axis;
   uniform float angle;
   void main(){
    coord=uv;
    vec3 light=normalize(vec3(-.55+sin(angle),.76,1.));
    axis=(light*normalMatrix).xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`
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
   }`});return s.userData.shared=!0,s}export{n as t};