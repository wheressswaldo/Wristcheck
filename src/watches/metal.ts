import * as T from 'three'

// Every polished, brushed, ceramic and sapphire part on every watch uses this
// one physically based shader. The reflections come from a prefiltered studio
// (see reflections.ts), so a surface only looks bright when it faces a light.

/** Shared by all metals. reflections.ts writes them when the scene changes. */
export const metalLight={
 studio:{value:null as T.Texture|null},
 studioLods:{value:5},
 exposure:{value:1}
}

/** Reflectance at normal incidence, as sRGB. */
export const ALLOYS={
 steel:0xdadbdb,
 whiteGold:0xdcd9d2,
 platinum:0xe2e0dc,
 diamond:0xf4f7fb,
 titanium:0xc4bfb9,
 tantalum:0xbdc0c6,
 yellowGold:0xf3cf8a,
 dayDateYellow:0xf9ce94,
 dayDateEverose:0xf4bfa9,
 everose:0xf0c3a9,
 roseGold:0xecb58c,
 gilt:0xe9c888,
 blued:0x183f78,
 violet:0x2f2b86,
 pvd:0x1d1d1f
} as const
export type Alloy=keyof typeof ALLOYS

interface Finish {
 /** GGX roughness of the surface between the scratches. */
 roughness:number
 /** How far brushing spreads a reflection across the grain, in radians. */
 spread?:number
 /** Brush along X instead of along the bracelet. */
 across?:boolean
 /** Turned on a lathe: the brush lines run in circles around the middle of the mesh. */
 turned?:boolean
 /** Brush lines that run straight out from the middle of the mesh. */
 radial?:boolean
 /** Tilt normals outward, so flat dial furniture catches light like a faceted part. */
 crowned?:boolean
 /** Blasted with fine beads: matt, with a grain of about a tenth of a millimetre. */
 blasted?:boolean
}
const FINISHES={
 polish:{roughness:.07},
 soft:{roughness:.2},
 satin:{roughness:.21,spread:.36},
 satinAcross:{roughness:.21,spread:.36,across:true},
 turned:{roughness:.21,spread:.3,turned:true},
 radial:{roughness:.21,spread:.3,radial:true},
 frosted:{roughness:.44},
 coated:{roughness:.5},
 /** Metal sputtered into a moulded recess: a fine grain that still flashes. */
 sputtered:{roughness:.4},
 blasted:{roughness:.5,blasted:true},
 hand:{roughness:.1,crowned:true}
} satisfies Record<string,Finish>
type FinishName=keyof typeof FINISHES

const vertexShader=`
 #include <common>
 #include <shadowmap_pars_vertex>
 #include <skinning_pars_vertex>
 // Bracelet geometry carries both. Other parts use the defaults below.
 attribute vec3 outward;
 attribute float occlusion;
 centroid varying vec3 vN;
 varying vec3 vP,vLocal,vOut,vGrain,vGrainLocal;
 varying float vOcclusion;
 #ifdef PRINT
  varying vec2 vUv;
 #endif
 void main(){
  #ifdef PRINT
   vUv=uv;
  #endif
  vec3 n=normal;
  #ifdef CROWNED
   n=normalize(n+vec3(position.x*.18,position.y*.042,0.));
  #endif
  vec3 transformed=position,objectNormal=n,away=outward;
  // Bands bend link by link while a watch is taken off.
  #ifdef USE_SKINNING
   #include <skinbase_vertex>
   #include <skinnormal_vertex>
   #include <skinning_vertex>
   mat4 bend=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;
   away=mat3(bend)*away;
  #endif
  vec3 transformedNormal=normalMatrix*objectNormal;
  vN=transformedNormal;
  vLocal=position;
  vOut=normalMatrix*away;
  // Links turn about the X axis only, so their length is square to X and outward.
  #ifdef ACROSS
   vGrainLocal=vec3(1.,0.,0.);
  #else
   vGrainLocal=cross(outward,vec3(1.,0.,0.));
  #endif
  #ifdef ACROSS
   vGrain=mat3(modelViewMatrix)*vGrainLocal;
  #else
   vGrain=mat3(modelViewMatrix)*cross(away,vec3(1.,0.,0.));
  #endif
  vOcclusion=occlusion;
  vec4 worldPosition=modelMatrix*vec4(transformed,1.);
  vec4 mvPosition=viewMatrix*worldPosition;
  vP=mvPosition.xyz;
  gl_Position=projectionMatrix*mvPosition;
  #include <shadowmap_vertex>
 }`

const fragmentShader=`
 #include <common>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 centroid varying vec3 vN;
 varying vec3 vP,vLocal,vOut,vGrain,vGrainLocal;
 varying float vOcclusion;
 uniform vec3 alloy,upper;
 uniform float roughness,spread,studioLods,exposure;
 uniform samplerCube studio;
 #ifdef PRINT
  uniform sampler2D print;
  varying vec2 vUv;
 #endif
 #if defined(TURNED) || defined(RADIAL)
  uniform mat3 normalMatrix;
 #endif

 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
 }
 // Two scales of brush line. Each fades once it is finer than a pixel.
 vec2 brush(float across,float along){
  vec2 lines=vec2(noise(vec2(across*26.,along*.55)),noise(vec2(across*9.,along*.32)+7.))-.5;
  return lines*(1.-smoothstep(vec2(.012,.04),vec2(.05,.16),vec2(fwidth(across))));
 }
 vec3 reflected(vec3 v,vec3 n,vec3 out_,float r){
  vec3 d=reflect(-v,n);
  // Rays that dive below the part meet skin or a neighbouring link.
  float open=mix(.3,1.,smoothstep(-.55,.12,dot(d,out_)));
  d=inverseTransformDirection(d,viewMatrix);
  return textureLod(studio,d,studioLods*r*(2.-r)).rgb*open;
 }
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 // Follow the slope of the surface across the blur, or small parts shade themselves.
 float contactShadow(vec3 at,float radius){
  vec3 dx=dFdx(at),dy=dFdy(at);
  if(at.x<0.||at.x>1.||at.y<0.||at.y>1.||at.z>1.)return 1.;
  float area=dx.x*dy.y-dx.y*dy.x;
  vec2 slope=abs(area)<1e-14?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/area;
  slope=clamp(slope,-2.5,2.5);
  float turn=interleavedGradientNoise(gl_FragCoord.xy)*6.2832,sum=0.;
  for(int i=0;i<8;i++){
   vec2 o=vogelDiskSample(i,8,turn)*radius;
   sum+=textureLod(directionalShadowMap[0],vec3(at.xy+o,at.z+dot(slope,o)-.0006),0.);
  }
  return sum/8.;
 }
 #endif
 void main(){
  vec3 v=normalize(-vP),n=normalize(vN),up=normalize(vOut);
  if(dot(n,v)<0.)n=-n;
  float nv=max(dot(n,v),.02);
  // Curvature within one pixel widens the lobe instead of sparkling.
  vec3 dx=dFdx(n),dy=dFdy(n);
  float r=sqrt(min(1.,roughness*roughness+min(.12,.5*(dot(dx,dx)+dot(dy,dy)))));
  vec3 light;
  float ax=r*r,ay=r*r;
  vec3 grain=vec3(0.),across=vec3(0.);
  #ifdef SATIN
   #ifdef TURNED
    vec3 ring=normalMatrix*vec3(-vLocal.y,vLocal.x,0.);
    grain=normalize(ring-n*dot(ring,n)+1e-5);
   #elif defined(RADIAL)
    vec3 ray=normalMatrix*vec3(vLocal.xy,0.);
    grain=normalize(ray-n*dot(ray,n)+1e-5);
   #else
    grain=normalize(vGrain-n*dot(vGrain,n)+1e-5);
   #endif
   across=cross(n,grain);
   // The lines run along the grain on every face, so a flank needs the
   // coordinate that crosses its own grain. Rounded faces blend the two.
   #ifdef TURNED
    // Seen from the middle, the lines are arcs, long on the outside and short on the inside.
    vec2 lines=brush(length(vLocal.xy)+.6*vLocal.z,atan(vLocal.y,abs(vLocal.x))*9.);
   #elif defined(RADIAL)
    float across_=atan(vLocal.y,abs(vLocal.x))*length(vLocal.xy);
    vec2 lines=brush(across_,length(vLocal.xy));
   #else
   vec3 lie=abs(cross(dFdx(vLocal),dFdy(vLocal)));
   #ifdef ACROSS
    vec3 fibre=vec3(1.,0.,0.),flat_=vec3(0.,1.,0.),flank=vec3(0.,0.,1.);
    float turn=lie.y/(lie.y+lie.z+1e-12);
   #else
    vec3 fibre=normalize(vGrainLocal),flat_=vec3(1.,0.,0.),flank=cross(flat_,fibre);
    float turn=lie.x/(lie.x+length(lie.yz)+1e-12);
   #endif
   float along=dot(vLocal,fibre);
   vec2 lines=mix(brush(dot(vLocal,flat_),along),brush(dot(vLocal,flank),along),smoothstep(.4,.6,turn));
   #endif
   float fine=lines.x,coarse=lines.y;
   n=normalize(n+grain*(.05*fine+.035*coarse));
   // Gaussian fan of mirror facets around the grain.
   light=reflected(v,n,up,r)*.2;
   light+=(reflected(v,normalize(n+across*spread*.38),up,r)+reflected(v,normalize(n-across*spread*.38),up,r))*.17;
   light+=(reflected(v,normalize(n+across*spread*.85),up,r)+reflected(v,normalize(n-across*spread*.85),up,r))*.125;
   light+=(reflected(v,normalize(n+across*spread*1.5),up,r)+reflected(v,normalize(n-across*spread*1.5),up,r))*.07;
   light+=(reflected(v,normalize(n+across*spread*2.3),up,r)+reflected(v,normalize(n-across*spread*2.3),up,r))*.035;
   light*=1.+.16*fine+.12*coarse;
   ax=spread*.8;
  #elif defined(BLASTED)
   // Tiny dents face every way, so each point gathers light from a wide cone.
   vec3 side=normalize(cross(n,abs(n.z)<.8?vec3(0.,0.,1.):vec3(1.,0.,0.))),rise=cross(n,side);
   light=reflected(v,n,up,r)*.28;
   for(int i=0;i<6;i++){
    float turn=float(i)*1.0472;
    light+=reflected(v,normalize(n+(side*cos(turn)+rise*sin(turn))*.42),up,r)*.12;
   }
   vec2 spot=vLocal.xy*vec2(9.,9.7)+vLocal.z*vec2(8.3,-3.);
   float size=length(fwidth(vLocal));
   light*=1.+(noise(spot)-.5)*.3*(1.-smoothstep(.05,.16,size))+(noise(spot*2.3+5.)-.5)*.22*(1.-smoothstep(.02,.07,size));
  #else
   light=reflected(v,n,up,r);
  #endif
  light*=exposure;
  float shadow=1.;
  #if NUM_DIR_LIGHTS > 0
   vec3 l=directionalLights[0].direction,h=normalize(l+v);
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s=directionalLightShadows[0];
    if(receiveShadow)shadow=contactShadow(vDirectionalShadowCoord[0].xyz,s.shadowRadius*.45/s.shadowMapSize.x);
   #endif
   float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.);
   #ifdef SATIN
    float x=dot(h,across)/ax,y=dot(h,grain)/ay;
    float d=x*x+y*y+nh*nh;
   #else
    float k=ax*ax,d=(nh*nh*(k-1.)+1.)/k;
   #endif
   float lobe=min(1./(PI*ax*ay*d*d),7.);
   light*=mix(.66,1.,shadow);
   light+=directionalLights[0].color*lobe*.07*nl*shadow;
  #endif
  light*=1.-vOcclusion;
  #ifdef CRYSTAL
   // Coated sapphire: nearly invisible face on, a full mirror at a grazing angle.
   float glass=.006+.6*pow(1.-nv,4.);
   gl_FragColor=vec4(min(light*glass,1.),glass*.75);
   #include <colorspace_fragment>
   return;
  #endif
  #ifdef CERAMIC
   #ifdef PRINT
    vec3 paint=texture2D(print,vUv).rgb;
   #else
    vec3 paint=mix(alloy,upper,smoothstep(-fwidth(vLocal.y),fwidth(vLocal.y),vLocal.y));
   #endif
   #ifdef GLOSS
    // Polished zirconia mirrors more than lacquer or anodising does. The dim room
    // hardly shows in it, so the colour stays deep and each lamp stands out.
    float seen=dot(light,vec3(.2126,.7152,.0722));
    vec3 shine=light*seen*seen/(seen*seen+.35)*(.12+.88*pow(1.-nv,5.));
   #else
    vec3 shine=light*(.045+.6*pow(1.-nv,5.));
   #endif
   gl_FragColor=vec4(paint*exposure*(.8+.3*shadow)+shine,1.);
   #include <colorspace_fragment>
   return;
  #endif
  vec3 f=alloy+(1.-alloy)*pow(1.-nv,5.)*(1.-vOcclusion);
  // What looks dark in gold is mostly gold that mirrors itself, so it turns deeper in colour.
  float lit=smoothstep(0.,.6,dot(light,vec3(.333)));
  vec3 color=light*f*mix(f/max(f.r,max(f.g,f.b)),vec3(1.),.45+.55*lit);
  // A soft shoulder holds colour in bright gold instead of clipping it to white.
  vec3 high=max(color-.62,0.);
  color=min(color,.62)+.38*(1.-exp(-high/.38));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`

const cache=new Map<string,T.ShaderMaterial>()
function surface(id:string,finish:Finish,color:T.ColorRepresentation,defines:Record<string,number>={},upper=color){
 const cached=cache.get(id)
 if(cached)return cached
 const {roughness,spread=0,across=false,turned=false,radial=false,crowned=false,blasted=false}=finish
 const material=new T.ShaderMaterial({
  uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.lights),
   ...metalLight,
   alloy:{value:new T.Color(color)},
   upper:{value:new T.Color(upper)},
   roughness:{value:roughness},
   spread:{value:spread}
  },
  defines:{...defines,...(spread&&{SATIN:1}),...(across&&{ACROSS:1}),...(turned&&{TURNED:1}),...(radial&&{RADIAL:1}),...(crowned&&{CROWNED:1}),...(blasted&&{BLASTED:1})},
  lights:true,side:T.DoubleSide,vertexShader,fragmentShader
 })
 material.name=id
 Object.assign(material.defaultAttributeValues,{outward:[0,0,1],occlusion:[0]})
 material.userData.shared=true
 cache.set(id,material)
 return material
}

export function metal(alloy:Alloy,finish:FinishName){
 return surface(alloy+' '+finish,FINISHES[finish],ALLOYS[alloy])
}

/** Glossy ceramic or anodised aluminium. A second colour covers the half above Y = 0. */
export function ceramic(color:number,upper=color){
 return surface('ceramic '+color+' '+upper,{roughness:.16},color,{CERAMIC:1},upper)
}

const POLISHED={roughness:.035}
/** Ceramic polished to a mirror, unlike the satin of an aluminium insert. */
export function polishedCeramic(color:number,upper=color){
 return surface('polished ceramic '+color+' '+upper,POLISHED,color,{CERAMIC:1,GLOSS:1},upper)
}

/** The same polish over a painted insert, whose scale lies flush under it. Needs UVs. */
export function printedCeramic(map:T.Texture){
 const material=surface('printed ceramic '+map.uuid,POLISHED,0xffffff,{CERAMIC:1,GLOSS:1,PRINT:1})
 material.uniforms.print={value:map}
 return material
}

export const crystal=surface('crystal',{roughness:.05},0xffffff,{CRYSTAL:1})
Object.assign(crystal,{
 transparent:true,depthWrite:false,premultipliedAlpha:true,
 blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor
})
crystal.userData.noShadow=true
