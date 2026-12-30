import * as T from 'three'
import {crystal,metal} from './metal.ts'

/** Light of the current scene, for the few hand-written dial shaders. */
export const sceneLight={angle:{value:0},tint:{value:new T.Color()}}

// The eye adapts to a lamp, so a white dial still looks white by a fire. The metals reflect a nearly
// neutral studio for the same reason. Dials, date discs and rehauts take as little of the lamp's
// colour, at the same brightness. Skin, cloth and the scene keep all of it.
const ADAPTED=.85
T.ShaderChunk.lights_pars_begin=`
 #ifdef ADAPTED
  vec3 adapted(vec3 c){return mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),float(ADAPTED));}
 #else
  #define adapted(c) (c)
 #endif
`+T.ShaderChunk.lights_pars_begin
 .replace('light.color = directionalLight.color;','light.color = adapted( directionalLight.color );')
 .replace('vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );','vec3 irradiance = adapted( mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) );')
/** Every lit material of a watch that is not made by metal.ts needs this. Copies of a material lose it. */
export function adaptLight<M extends T.Material>(material:M){
 material.defines={...material.defines,ADAPTED}
 return material
}
/** The same for the hand-written dial shaders. */
export function setSceneTint(color:T.Color,exposure:number){
 const {value}=sceneLight.tint,luma=(c:T.Color)=>.2126*c.r+.7152*c.g+.0722*c.b
 value.copy(color).lerp(new T.Color(0xffffff),.68)
 const grey=luma(value)
 value.lerp(new T.Color(grey,grey,grey),.6).multiplyScalar(exposure)
}

export function sharedStd(opts:T.MeshStandardMaterialParameters){
 const m=adaptLight(new T.MeshStandardMaterial(opts))
 m.userData.shared=true
 return m
}
/** Build a shared value once and reuse it on every later call. */
export function once<V>(make:()=>V){
 let value:V|undefined
 return ()=>value??=make()
}
/** Repeatable Park-Miller LCG in (0, 1), so painted textures never depend on Math.random. */
export function seeded(seed:number){
 return ()=>(seed=seed*16807%2147483647)/2147483647
}
function sharedBasic(color:number){
 const m=new T.MeshBasicMaterial({color})
 m.userData.shared=true
 return m
}

/** Painted textures whose canvas is empty, and how to paint each one. */
const painters=new WeakMap<T.Texture,()=>void>(),freed=new WeakSet<T.Texture>()

const TINY_FONT=/(^|\s)(\d*\.?\d+)px(?=\s|$)/i
const BIG_PX=100

/**
 * Safari/WebKit (CoreText) quantizes and clamps tiny CSS font sizes (< ~10 px)
 * before applying canvas scale transforms, blowing up glyphs and shifting
 * baselines on scaled mm canvases. Draw any sub-24 px font at 100 px scaled
 * down so WebKit and Chrome render identical crisp typography.
 */
const guarded=new WeakMap<CanvasRenderingContext2D,()=>void>()
function guardTinyFonts(ctx:CanvasRenderingContext2D){
 // A canvas that is painted again keeps its context, and only its state starts over.
 const again=guarded.get(ctx)
 if(again){again();return}
 const fontDesc=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font')
 if(!fontDesc?.get||!fontDesc.set)return
 const origSave=ctx.save.bind(ctx)
 const origRestore=ctx.restore.bind(ctx)
 const origFill=ctx.fillText.bind(ctx)
 const origStroke=ctx.strokeText.bind(ctx)
 const origMeasure=ctx.measureText.bind(ctx)
 let scale=1,raw=String(fontDesc.get.call(ctx))
 const stack:[number,string][]=[]
 guarded.set(ctx,()=>{scale=1;raw=String(fontDesc.get!.call(ctx));stack.length=0})
 Object.defineProperty(ctx,'font',{
  configurable:true,
  get:()=>raw,
  set(value:string){
   raw=String(value)
   const m=raw.match(TINY_FONT)
   const px=m?parseFloat(m[2]):0
   if(m&&px>0&&px<24){
    scale=BIG_PX/px
    fontDesc.set!.call(ctx,raw.replace(TINY_FONT,`$1${BIG_PX}px`))
   }else{
    scale=1
    fontDesc.set!.call(ctx,raw)
   }
  }
 })
 ctx.save=()=>{stack.push([scale,raw]);origSave()}
 ctx.restore=()=>{if(stack.length)[scale,raw]=stack.pop()!;origRestore()}
 ctx.fillText=(text:string,x:number,y:number,maxWidth?:number)=>{
  if(scale===1||typeof ctx.fillStyle!=='string'){
   if(maxWidth===undefined)origFill(text,x,y); else origFill(text,x,y,maxWidth)
   return
  }
  origSave()
  ctx.translate(x,y)
  ctx.scale(1/scale,1/scale)
  if(maxWidth===undefined)origFill(text,0,0); else origFill(text,0,0,maxWidth*scale)
  origRestore()
 }
 ctx.strokeText=(text:string,x:number,y:number,maxWidth?:number)=>{
  if(scale===1||typeof ctx.strokeStyle!=='string'){
   if(maxWidth===undefined)origStroke(text,x,y); else origStroke(text,x,y,maxWidth)
   return
  }
  origSave()
  ctx.translate(x,y)
  ctx.scale(1/scale,1/scale)
  ctx.lineWidth*=scale
  if(maxWidth===undefined)origStroke(text,0,0); else origStroke(text,0,0,maxWidth*scale)
  origRestore()
 }
 ctx.measureText=(text:string)=>{
  const m=origMeasure(text)
  if(scale===1)return m
  const k=scale
  return {
   width:m.width/k,
   actualBoundingBoxLeft:m.actualBoundingBoxLeft/k,
   actualBoundingBoxRight:m.actualBoundingBoxRight/k,
   actualBoundingBoxAscent:m.actualBoundingBoxAscent/k,
   actualBoundingBoxDescent:m.actualBoundingBoxDescent/k,
   fontBoundingBoxAscent:m.fontBoundingBoxAscent/k,
   fontBoundingBoxDescent:m.fontBoundingBoxDescent/k,
   emHeightAscent:m.emHeightAscent/k,
   emHeightDescent:m.emHeightDescent/k,
   hangingBaseline:m.hangingBaseline/k,
   alphabeticBaseline:m.alphabeticBaseline/k,
   ideographicBaseline:m.ideographicBaseline/k
  } as TextMetrics
 }
}

/** A painted texture. `paint` runs again when a watch comes back, so it has to give the same picture each time. */
export function canvasTex(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas')
 const fill=()=>{
  el.width=w; el.height=h
  const ctx=el.getContext('2d')!
  guardTinyFonts(ctx)
  paint(ctx)
 }
 fill()
 const tex=new T.CanvasTexture(el)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=16
 painters.set(tex,fill)
 return tex
}

/** Paint a texture again after something on it changed. A freed one waits until its watch comes back. */
export function repaint(tex:T.Texture){
 if(freed.has(tex))return
 painters.get(tex)!()
 tex.needsUpdate=true
}

/** Square dial texture in mm centred on the pinion, matching `CircleGeometry(radius)` UV mapping 1:1. */
export function dialCanvas(size:number,radius:number,paint:(c:CanvasRenderingContext2D)=>void){
 return canvasTex(size,size,c=>{
  const s=size/(2*radius)
  c.translate(size/2,size/2);c.scale(s,s)
  paint(c)
 })
}

/** Whether a texture is not painted yet, or was freed. */
export const needsPaint=(tex?:T.Texture|null)=>!tex||freed.has(tex)

/** The painted textures of a watch. */
export function painted(root:T.Object3D){
 const found=new Set<T.Texture>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  for(const m of [o.material].flat() as T.Material[]){
   const uniforms=m instanceof T.ShaderMaterial?Object.values(m.uniforms).map(u=>u.value as unknown):[]
   for(const value of [...Object.values(m),...uniforms])if(value instanceof T.Texture&&painters.has(value))found.add(value)
  }
 })
 return found
}

/** Textures of the watch on the wrist and the one before it. */
let recent:Set<T.Texture>[]=[]
/**
 * Call when a watch goes on. Paints what it needs again, and frees what neither it nor the
 * watch before it uses. One dial takes up to 90 MB, so a phone can't keep every watch it has shown.
 */
export function holdTextures(watch:T.Object3D){
 const own=painted(watch),before=recent
 recent=[own,...before.slice(0,1)]
 for(const tex of before.flatMap(set=>[...set])){
  if(recent.some(set=>set.has(tex))||freed.has(tex))continue
  const {image}=tex as T.CanvasTexture
  tex.dispose()
  image.width=image.height=0
  freed.add(tex)
 }
 for(const tex of own)if(freed.delete(tex)){
  painters.get(tex)!()
  tex.needsUpdate=true
 }
}

interface Glow {material:T.MeshStandardMaterial;colors:T.Color[];boost:number}
const glows:Glow[]=[]
/** Paint that charges in daylight. Colours: day, day fill, night, night glow. */
function lume(day:number,fill:number,night:number,glow:number,boost:number){
 const material=sharedStd({color:day,emissive:fill,roughness:.56,envMapIntensity:.35})
 material.name='lume'
 glows.push({material,colors:[day,fill,night,glow].map(c=>new T.Color(c)),boost})
 return material
}
/** Blend every lume plot between daylight (0) and full glow (1). */
export function setLumePower(power:number){
 const p=T.MathUtils.clamp(power,0,1)
 for(const {material,colors:[day,fill,night,glow],boost} of glows){
  material.color.lerpColors(day,night,p)
  material.emissive.lerpColors(fill,glow,p)
  material.emissiveIntensity=1+p*boost
 }
}

export const MAT={
 steel:metal('steel','polish'),
 steelSatin:metal('steel','satin'),
 steelHand:metal('steel','hand'),
 titanium:metal('titanium','polish'),
 titaniumSatin:metal('titanium','satin'),
 gilt:metal('gilt','polish'),
 giltHand:metal('gilt','hand'),
 bluedHand:metal('blued','hand'),
 pvd:metal('pvd','soft'),
 crystal,
 chromalight:lume(0xcbd3d3,0x474c4d,0x94f3ff,0x1cd4ff,1.65),
 lumeBlue:lume(0xeaf2f0,0x4b565c,0x94f3ff,0x1cd4ff,1.55),
 lumeCyan:lume(0xeaf1ed,0x545f5b,0x9cf8ff,0x2ce6f0,1.25),
 lumeGreen:lume(0xeef2e6,0x525d54,0xc8ffc4,0x46ff52,1.55),
 whiteLume:lume(0xececee,0x505052,0xc8ffc4,0x46ff52,1.55),
 pointerNumerals:lume(0xececee,0x505052,0x65c6ab,0x257356,.25),
 markXXPlots:lume(0xececee,0x505052,0x338cff,0x06a9fa,1),
 markXXHands:lume(0xececee,0x505052,0x92dfff,0x4cb0ff,1.1),
 // Casio's grey paint, which looks dull by day.
 greyLume:lume(0xa9ada6,0x363b35,0xc8ffc4,0x46ff52,1.55),
 // Omega's plots look pale green in daylight.
 mintLume:lume(0xdde9d0,0x48523f,0xc8ffc4,0x46ff52,1.55),
 creamLume:lume(0xe8e8c8,0x3a3a26,0xc2ffc6,0x48ff62,1.65),
 yellowLume:lume(0xd6dc84,0x33351a,0xc2ffc6,0x48ff62,1.5),
 // Tan paint that imitates aged radium.
 sandLume:lume(0xd3bc8c,0x3c321c,0xc2ffc6,0x48ff62,1.6),
 // The same tan on Omega's 007 Edition, which glows blue but for the minute hand.
 /** Warm ivory of vintage-style Seikos. */
 beigeLume:lume(0xe8d3ae,0x3c321f,0xc2ffc6,0x48ff62,1.6),
 tanLumeBlue:lume(0xdba878,0x3a2716,0x94f3ff,0x1cd4ff,1.55),
 tanLumeGreen:lume(0xdba878,0x3a2716,0xc8ffc4,0x46ff52,1.55),
 // Black Super-LumiNova (matte charcoal-black in daylight, soft legible glow at night).
 blackLume:lume(0x111215,0x040507,0x6ae6d2,0x16bea2,1.05),
 darkVoid:sharedBasic(0x07080a),
 blueCabochon:sharedStd({color:0x102c78,roughness:.18,metalness:.15,envMapIntensity:.95})
}
