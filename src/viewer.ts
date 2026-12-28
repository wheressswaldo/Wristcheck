import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {loadPhoto,presets,releasePhoto,showBackdrop,updateBackdrop} from './environments.ts'
import {Clock,HANDS,type HandName,type Reading} from './clock.ts'
import {Pace} from './pace.ts'
import {keyDirection,lightMetals} from './reflections.ts'
import {PALM_UP,limitRoll,limitTilt,turned,wristDelta} from './rotation.ts'
import {wheelsOf} from './watches/calendar.ts'
import {holdTextures,painted,sceneLight,setLumePower,setSceneTint} from './watches/materials.ts'
import {viewHeight} from './arm/skin.ts'
import type {Arm} from './arm/index.ts'
import type {WatchEntry} from './catalog.ts'

// A still averages several slightly shifted pictures, so textures can be read finer than one picture could show.
T.ShaderChunk.map_fragment=T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -1. )')
// The soft shadow of three.js compares every sample with the depth of its centre,
// so a dial that is tilted toward the light shades itself in a dot pattern.
// Follow the slope of the surface instead, as the metal shader does.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
 /bool inFrustum = shadowCoord\.x[\s\S]*?return mix\( 1\.0, shadow, shadowIntensity \);/,
 `vec3 dx=dFdx(shadowCoord.xyz),dy=dFdy(shadowCoord.xyz);
 if(all(greaterThanEqual(shadowCoord.xy,vec2(0.)))&&all(lessThanEqual(shadowCoord.xyz,vec3(1.)))){
  float area=dx.x*dy.y-dx.y*dy.x;
  vec2 slope=abs(area)<1e-14?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/area;
  slope=clamp(slope,-2.5,2.5);
  float turn=interleavedGradientNoise(gl_FragCoord.xy)*PI2;
  shadow=0.;
  for(int i=0;i<8;i++){
   vec2 o=vogelDiskSample(i,8,turn)*shadowRadius/shadowMapSize;
   shadow+=texture(shadowMap,vec3(shadowCoord.xy+o,shadowCoord.z+dot(slope,o)));
  }
  shadow/=8.;
 }
 return mix(1.,shadow,shadowIntensity);`
)
export const DEFAULT_ZOOM=.78
const AMBIENT=.36
// Behind saved pictures of the studio, which has no photo. Matches the page.
const STUDIO_GREY=0xc3c5c8
// One slow turn of the wrist to the clasp and back.
const PLAY_SECONDS=11
// Keep the shadow map on the part of the arm that can be on screen. Links are
// only a few millimetres long, so each texel has to stay near a tenth of one.
const SHADOW_REACH=190
/** Milliseconds without a change before the picture counts as still, and while a finger holds it. */
const STILL=180,HELD=400
/** A sweeping hand moves a fraction of a pixel per picture, so a still needs it less often. In ms. */
const SWEEP=50

// MSAA covers silhouettes, but a narrow polished bevel can still sample a
// different light strip in every pixel. Average several subpixel views, ordered
// in opposite pairs so every intermediate frame stays centred at (0, 0).
type Offsets=[number,number][]
const FOUR:Offsets=[[-.375,-.125],[.375,.125],[.125,-.375],[-.125,.375]]
const EIGHT:Offsets=[
 [-.4375,-.1875],[.4375,.1875],[.0625,-.4375],[-.0625,.4375],
 [-.3125,.1875],[.3125,-.1875],[.1875,.1875],[-.1875,-.1875]
]

export interface Inset {top:number;right:number;bottom:number;left:number}
const NO_INSET:Inset={top:0,right:0,bottom:0,left:0}
const SCRATCH_DIAL=new T.Vector3(),SCRATCH_V3=new T.Vector3(),SCRATCH_V2=new T.Vector2(),SCRATCH_LIMIT=new T.Vector2(),SCRATCH_RECT=new T.Box2(),SCRATCH_SIZE=new T.Vector2()

/** A hand of the watch, or a row of digits on its screen: its box in its own space, where it was last drawn, and whether it has moved since. */
interface Hand {name?:HandName;part:T.Object3D;size:T.Box3;at:T.Box2|null;moved:boolean}

const handOf=(part:T.Object3D,name?:HandName):Hand=>({name,part,size:new T.Box3(),at:null,moved:false})

/** Takes over the wrist for a while, one frame at a time. */
export interface Drive {
 /** `swing` raises the hand in the picture, by an angle on top of the one the arm lies at. */
 pose(now:number):{roll:number;tilt:number;zoom:number;pinion:number;swing?:number}
 /** Runs after the arm and the watch have their place, before the frame is drawn. */
 settle():void
}

export class Viewer {
 readonly scene=new T.Scene()
 readonly camera=new T.PerspectiveCamera(27,1,20,1200)
 readonly renderer:T.WebGLRenderer
 preset=presets[0]
 zoom=DEFAULT_ZOOM
 roll=this.preset.roll
 tilt=this.preset.tilt
 playing=false
 /** Set while fingers or the mouse hold the watch. */
 held=false
 /** Pixels at the window's edges that controls cover. The watch is centred in the rest. */
 inset:Inset={top:0,right:0,bottom:0,left:0}
 private playFrom=0

 drive:Drive|null=null
 /** Counts the pictures drawn while something moves. */
 pictures=0

 private key=new T.DirectionalLight()
 private hemi=new T.HemisphereLight()
 // The pivot points the forearm. The wrist turns about the forearm's own axis
 // inside it, carrying the watch, while the arm twists along its length.
 readonly pivot=new T.Group()
 private wrist=new T.Group()
 /** Holds the watch. Its origin is the top of the wrist, under the caseback. */
 readonly mount=new T.Group()
 private arm:Arm|null=null
 private watch:T.Object3D|null=null
 private entry:WatchEntry|null=null
 private hands:Hand[]=[]
 /** Set the date and weekday wheels. */
 private wheels:((now:Reading)=>boolean)[]=[]
 private retired:T.Object3D[]=[]
 private canvas:HTMLCanvasElement
 private fade=document.createElement('canvas')
 private software:boolean
 private frame=0
 private dirty=true
 private touched=0
 private moving=false
 private pace:Pace|null
 /** Drawn pixels per page pixel for a still. */
 private ratio=1
 private share=1
 /** How many pictures the still on screen is made of so far. */
 private passes=0
 private swept=0
 /** Turns the hands of every watch, so the next one carries on where the last one was. */
 readonly clock=new Clock(performance.now())
 private sceneRequest=0
 private fadeId=0
 // Keep the framebuffer's display colours and premultiplied alpha intact.
 private blend=new T.ShaderMaterial({
  uniforms:{previous:{value:null as T.FramebufferTexture|null}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D previous;
  void main(){gl_FragColor=texelFetch(previous,ivec2(gl_FragCoord.xy),0);}`,
  transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor
 })
 private quad=new FullScreenQuad(this.blend)

 constructor(canvas:HTMLCanvasElement){
  this.canvas=canvas
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=/SwiftShader|llvmpipe|Software/i.test(info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'')
  // Without a graphics card there is nothing to gain.
  this.pace=this.software?null:new Pace(gl as WebGL2RenderingContext)
  const {renderer,key,scene}=this
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  const size=this.software?2048:Math.min(4096,renderer.capabilities.maxTextureSize)
  key.shadow.mapSize.setScalar(size)
  // Only the depth is read. Left to itself, three.js adds a full-colour picture of the same size, 67 MB of nothing.
  key.shadow.map=new T.WebGLRenderTarget(size,size,{format:T.RedFormat})
  const depth=key.shadow.map.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  Object.assign(key.shadow.camera,{left:-SHADOW_REACH,right:SHADOW_REACH,bottom:-SHADOW_REACH,top:SHADOW_REACH,near:60,far:560})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.28
  this.wrist.add(this.mount)
  this.pivot.add(this.wrist)
  scene.add(key,this.hemi,this.pivot)
  this.fade.id='fade'
  canvas.after(this.fade)
  this.fade.ontransitionend=()=>this.clearFade()
  this.light(null)
  addEventListener('resize',()=>this.resize())
  this.resize()
 }

 /** Show an arm, a watch, or both. Whatever is left out stays. */
 show({arm,watch,entry}:{arm?:Arm;watch?:T.Object3D;entry?:WatchEntry}){
  if(arm){
   this.retire(this.arm)
   this.pivot.add(this.arm=arm)
   this.mount.position.z=arm.depth
  }
  if(watch&&entry){
   this.retire(this.watch)
   this.mount.add(this.watch=watch)
   holdTextures(watch)
   this.entry=entry
   this.hands=HANDS.flatMap(name=>{
    const part=watch.getObjectByName(name)
    return part?handOf(part,name):[]
   })
   for(const part of watch.getObjectByName('screen')?.children??[])this.hands.push(handOf(part))
   this.wheels=wheelsOf(painted(watch))
   this.moveHands(performance.now())
  }
  this.queue()
 }

 /** Take something away, but keep its shaders until the next picture. What replaces it often needs the same ones, and compiling them takes long. */
 private retire(old:T.Object3D|null){
  if(!old)return
  old.removeFromParent()
  this.retired.push(old)
 }
 /** Fit the arm to another wrist, in centimetres. Quick enough to follow the tape. */
 resizeArm(cm:number){
  if(!this.arm)return
  this.arm.resize(cm)
  this.mount.position.z=this.arm.depth
  this.queue()
 }

 /** Switch location. Resolves to false when a later request overtook this one. */
 async setScene(index:number){
  const request=++this.sceneRequest,next=presets[index]
  const photo=await loadPhoto(next)
  if(request!==this.sceneRequest)return false
  this.preset=next
  showBackdrop(this.renderer,this.scene,next,photo)
  this.light(photo)
  // Its blurred copy and the reflections are all that is drawn. Large photos would fill a phone.
  releasePhoto(next,photo)
  this.reset()
  return true
 }

 private light(photo:T.Texture|null){
  const {preset,key,hemi,scene}=this
  key.intensity=preset.power
  key.color.set(preset.color)
  key.position.copy(keyDirection(preset.sun)).multiplyScalar(60)
  key.shadow.radius=preset.softness*.3*key.shadow.mapSize.x/(2*SHADOW_REACH)
  hemi.color.set(preset.hemiSky)
  hemi.groundColor.set(preset.hemiGround)
  hemi.intensity=preset.hemiPower
  sceneLight.angle.value=preset.sun
  setSceneTint(key.color,preset.metalExposure)
  scene.environment=lightMetals(this.renderer,preset,photo)
  // The studio is bright enough for metal. Cloth, skin and dials need less.
  scene.environmentIntensity=preset.fill*AMBIENT
  setLumePower(preset.lume)
 }

 /** Run a change behind a crossfade from the current picture. */
 async crossfade(change:()=>Promise<unknown>|void,wanted=true){
  if(!wanted||matchMedia('(prefers-reduced-motion: reduce)').matches){
   await change()
   return
  }
  const {fade,canvas,renderer}=this,id=++this.fadeId
  renderer.render(this.scene,this.camera)
  fade.width=canvas.width; fade.height=canvas.height
  fade.getContext('2d')?.drawImage(canvas,0,0)
  fade.classList.remove('active')
  fade.style.opacity='1'
  try{
   await change()
  }catch(error){
   if(id===this.fadeId)this.clearFade()
   throw error
  }
  if(id!==this.fadeId)return
  this.draw()
  requestAnimationFrame(()=>{
   if(id!==this.fadeId)return
   // After a quick change the browser has not seen the opaque picture yet, and would skip the fade.
   void fade.offsetWidth
   fade.classList.add('active')
   fade.style.opacity='0'
  })
 }
 clearFade(){
  this.fadeId++
  this.fade.classList.remove('active')
  this.fade.style.opacity='0'
  // An empty canvas gives back up to 40 MB.
  this.fade.width=this.fade.height=0
 }

 /** Something changed. The picture follows, and is refined once nothing moves. */
 queue(){
  this.touched=performance.now()
  this.dirty=true
  if(!this.frame)this.frame=requestAnimationFrame(this.tick)
 }
 /** Stop the render loop, so a script can step through single frames. */
 pause(){
  cancelAnimationFrame(this.frame)
  this.frame=-1
 }
 private tick=(now:number)=>{
  this.frame=requestAnimationFrame(this.tick)
  const {pace}=this,ready=pace?.ready(now)??true
  const busy=this.drive||this.playing||this.clock.turning(now)
  const settled=this.passes>=this.still.length&&!this.dirty
  if(!busy&&(settled||performance.now()-this.touched>(this.held?HELD:STILL))){
   if(this.moving)pace?.idle()
   this.moving=false
   if(ready)this.rest(now)
   return
  }
  if(!this.moving)pace?.start(now)
  this.moving=true
  if(!ready)return
  const ticked=this.moveHands(now)
  if(!busy&&!this.dirty&&!ticked){
   pace?.idle()
   return
  }
  this.draw()
  this.pictures++
  pace?.drew(now)
 }
 /** Nothing moves but the hands. Refine the picture a little each time, so the controls stay quick. */
 private rest(now:number){
  const {still}=this
  if(this.passes>=still.length){
   if(this.entry?.beatRate==='continuous'&&now-this.swept<SWEEP)return
   this.swept=now
   if(this.moveHands(now))this.drawHands()
   return
  }
  if(!this.passes){
   this.dirty=false
   this.size(1)
   this.moveHands(now)
   this.arrange()
  }
  // Draw opposite subpixel offsets together so refinement never shifts the watch off centre.
  const pair=this.software||still.length<2?1:2
  for(let k=0;k<pair&&this.passes<still.length;k++)this.sample(still,this.passes++)
  this.aim()
  if(this.passes===still.length)for(const hand of this.hands){
   hand.at=this.handBox(hand)
   hand.moved=false
  }
 }
 /** The shifts of the pictures that make up a still. */
 private get still(){
  if(!this.entry?.beatRate)return EIGHT
  return this.software?FOUR.slice(0,1):FOUR
 }
 /** Turn the hands and set the screen to the time. Returns whether anything changed. */
 private moveHands(now:number){
  const rate=this.entry?.beatRate??null
  let any=false,reading:Reading|undefined
  for(const hand of this.hands){
   const {name,part}=hand
   if(!name){
    if((part.userData.show as (now:Reading)=>boolean)(reading??=this.clock.reading(now)))hand.moved=any=true
    continue
   }
   const angle=this.clock.angle(name,part.userData.baseAngle as number,rate,now,part.userData.step as number|undefined)
   if(angle===part.rotation.z)continue
   part.rotation.z=angle
   hand.moved=any=true
  }
  if(this.wheels.length&&this.turnWheels(reading??this.clock.reading(now))){
   any=true
   // At midnight nothing else asks for a new picture.
   if(!this.clock.turning(now))this.queue()
  }
  return any
 }
 /** Turn the date and weekday to what the clock reads. Returns whether anything changed. */
 turnWheels(reading:Reading){
  let any=false
  for(const turn of this.wheels)if(turn(reading))any=true
  return any
 }
 /** Show the viewer's own time, or ten past ten. The hands wind there, or jump. */
 showLocalTime(on:boolean,wind:boolean){
  this.clock.set(on,performance.now(),wind)
  this.queue()
 }

 /** Share of the full width and height that moving pictures are drawn with. */
 get movingShare(){return this.pace?.share??1}
 get armModel(){return this.arm}
 get watchModel(){return this.watch}
 /** Height of the hands above the caseback. */
 get pinion(){return this.entry?.pinionHeight??0}
 private get portrait(){return this.camera.aspect<.9}
 /** The angle that the arm lies at in the picture. */
 get angle(){return this.preset.angle+(this.portrait?.18:0)}
 private get frameHeight(){return Math.max(this.preset.height,this.preset.width/this.camera.aspect)}

 /** How much of the picture lies below the wrist, in mm at the zoom of 1. */
 get below(){
  const {top,bottom}=this.inset
  return this.frameHeight*(.5+bottom/Math.max(1,innerHeight-top-bottom))
 }

 /** Frame the free part of the window and let the picture run on under the controls. Shifts are in drawn pixels. */
 private aim(x=0,y=0){
  const {top,right,bottom,left}=this.inset,ratio=this.renderer.getPixelRatio()
  this.camera.setViewOffset(
   Math.max(1,innerWidth-left-right),Math.max(1,innerHeight-top-bottom),
   x/ratio-left,y/ratio-top,innerWidth,innerHeight
  )
 }

 draw(still=false){
  this.dirty=false
  this.passes=0
  this.size(still?1:this.pace?.share??1)
  this.arrange()
  if(still){
   this.clearFade()
   EIGHT.forEach((_,i)=>this.sample(EIGHT,i))
   this.aim()
  }else this.renderer.render(this.scene,this.camera)
  this.retired.splice(0).forEach(discard)
 }
 /** Put the camera, the arm and the watch in place for a picture. */
 private arrange(){
  const {camera}=this
  this.aim()
  const {roll,tilt,zoom,pinion,swing}=this.drive?.pose(performance.now())
   ??{swing:0,roll:this.playing?this.playRoll():this.roll,tilt:this.tilt,zoom:this.zoom,pinion:this.pinion}
  camera.position.z=this.frameHeight/zoom/.48
  // Keep the near plane proportional to viewing distance so flush bezel/dial details don't Z-fight when zoomed out.
  camera.near=Math.max(10,camera.position.z*.2)
  camera.far=camera.position.z+2600
  camera.updateProjectionMatrix()
  this.place(roll,tilt,pinion,swing)
  updateBackdrop(innerWidth/innerHeight,roll,tilt,zoom)
  this.scene.updateMatrixWorld()
  this.arm?.frame(camera)
  this.drive?.settle()
 }
 /** Pose the arm. The dial is centred at rest, and the middle of the wrist once it has turned. */
 place(roll:number,tilt:number,pinion:number,swing=0){
  const {pivot,wrist,arm}=this,height=(arm?.depth??0)+pinion
  this.placed={tilt,pinion}
  pivot.rotation.set(0,tilt,this.angle+swing,'ZYX')
  wrist.rotation.x=roll
  arm?.turn(roll)
  const dial=SCRATCH_DIAL.set(0,0,height).applyEuler(wrist.rotation).applyEuler(pivot.rotation)
  const away=turned(roll)
  pivot.position.set(-dial.x*(1-away),-dial.y*(1-away),T.MathUtils.lerp(-dial.z,-height,away))
 }
 private placed={tilt:0,pinion:0}
 /** Where the watch would sit if the wrist were turned and raised like this. */
 seat(roll:number,swing:number){
  const {tilt,pinion}=this.placed,{z}=this.mount.position,height=z+pinion,away=turned(roll)
  const turn=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,tilt,this.angle+swing,'ZYX')).multiply(new T.Matrix4().makeRotationX(roll))
  const dial=new T.Vector3(0,0,height).applyMatrix4(turn),axis=new T.Vector3(0,0,z).applyMatrix4(turn)
  return turn.setPosition(axis.x-dial.x*(1-away),axis.y-dial.y*(1-away),axis.z+T.MathUtils.lerp(-dial.z,-height,away))
 }
 private playRoll(){
  const phase=(performance.now()-this.playFrom)/1000/PLAY_SECONDS*2*Math.PI
  return T.MathUtils.lerp(this.preset.roll,PALM_UP,(1-Math.cos(phase))/2)
 }
 /** Draw picture `i` of a still, average it with the ones before, and keep the result. Only `part` of the picture, if given. */
 private sample(offsets:Offsets,i:number,part?:T.Box2){
  const {renderer,camera,scene}=this,[x,y]=offsets[i],shadows=renderer.shadowMap.autoUpdate
  try{
   // The first one draws the shadows for all of them.
   renderer.shadowMap.autoUpdate=!i&&shadows
   this.aim(x,y)
   renderer.render(scene,camera)
   if(i)this.showKept(i/(i+1))
   this.keep(part)
  }finally{
   renderer.shadowMap.autoUpdate=shadows
  }
 }
 /** Lay the kept picture over the canvas. */
 private showKept(alpha:number){
  const {renderer,blend}=this
  renderer.autoClear=false
  blend.blendAlpha=alpha
  this.quad.render(renderer)
  renderer.autoClear=true
 }
 /** Copy the canvas, or a part of it, to the kept picture. */
 private keep(part?:T.Box2){
  const {renderer,canvas:{width,height}}=this,kept=this.blend.uniforms.previous
  if(kept.value?.image.width!==width||kept.value.image.height!==height){
   kept.value?.dispose()
   kept.value=new T.FramebufferTexture(width,height)
  }
  if(!part){
   renderer.copyFramebufferToTexture(kept.value)
   return
  }
  const gl=renderer.getContext(),{min:{x,y},max}=part
  const {__webglTexture:texture}=renderer.properties.get(kept.value) as {__webglTexture:WebGLTexture}
  renderer.state.bindTexture(gl.TEXTURE_2D,texture)
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,x,y,x,y,max.x-x,max.y-y)
  renderer.state.unbindTexture()
 }
 /** Where a hand and its shadow are on the canvas, in drawn pixels from the bottom left. */
 private handBox({part,size}:Hand){
  const {canvas:{width,height}}=this
  part.updateWorldMatrix(true,true)
  if(size.isEmpty()){
   const into=part.matrixWorld.clone().invert(),piece=new T.Box3()
   part.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.geometry.computeBoundingBox()
    size.union(piece.copy(o.geometry.boundingBox!).applyMatrix4(into.clone().multiply(o.matrixWorld)))
   })
   // The shadow falls a little to the side and below.
   size.min.addScalar(-3)
   size.max.x+=3
   size.max.y+=3
  }
  const box=new T.Box2(),{min,max}=size
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
   const p=SCRATCH_V3.set(x,y,z).applyMatrix4(part.matrixWorld).project(this.camera)
   box.expandByPoint(SCRATCH_V2.set((p.x+1)/2*width,(p.y+1)/2*height))
  }
  box.min.floor().subScalar(1).clampScalar(0,Infinity)
  box.max.ceil().addScalar(1).min(SCRATCH_LIMIT.set(width,height))
  return box
 }
 /** Draw only the parts of a still that the hands leave and the parts they enter. */
 private drawHands(){
  const {renderer,still}=this,box=SCRATCH_RECT.makeEmpty()
  for(const hand of this.hands){
   if(!hand.moved)continue
   const to=this.handBox(hand)
   box.union(to).union(hand.at??to)
   hand.at=to
   hand.moved=false
  }
  const size=box.getSize(SCRATCH_SIZE)
  if(size.x>0&&size.y>0){
   // three.js multiplies by the ratio again and rounds down. A hair less than a whole pixel would lose
   // the last row or column, and that empty line stays on the watch. A quarter pixel keeps clear of that.
   const page=(pixels:number)=>(pixels+.25)/renderer.getPixelRatio()
   renderer.setScissor(page(box.min.x),page(box.min.y),page(size.x),page(size.y))
   renderer.setScissorTest(true)
   still.forEach((_,i)=>this.sample(still,i,box))
   renderer.setScissorTest(false)
   this.aim()
  }
  // The browser empties the canvas after showing it, so all of it has to be laid down again.
  this.showKept(1)
 }
 private resize(){
  if(!innerWidth||!innerHeight)return
  // Draw more pixels than the screen shows where the graphics card can afford it.
  // A little more only blurs the picture when it is scaled down, so then match the screen exactly.
  const budget=this.software?5.2e6:10.5e6,screen=innerWidth*innerHeight*devicePixelRatio**2
  const extra=Math.min(2,3/devicePixelRatio,Math.sqrt(budget/screen))
  this.ratio=devicePixelRatio*(extra<1.5?1:extra)
  this.share=1
  this.renderer.setDrawingBufferSize(innerWidth,innerHeight,this.ratio)
  viewHeight.value=this.canvas.height
  // Moving pictures may leave out the extra pixels, never the screen's own.
  this.pace?.limit(devicePixelRatio/this.ratio)
  this.queue()
 }
 /** Draw with a share of the full number of pixels each way. */
 private size(share:number){
  if(share===this.share)return
  this.share=share
  this.renderer.setPixelRatio(this.ratio*share)
  viewHeight.value=this.canvas.height
 }

 turn(x:number,y:number){
  const delta=wristDelta(x,y,this.angle)
  this.roll=limitRoll(this.roll+delta.roll,this.preset.roll)
  this.tilt=limitTilt(this.tilt+delta.tilt)
  this.queue()
 }
 scale(factor:number){
  this.zoom=T.MathUtils.clamp(this.zoom*factor,.7,this.frameHeight/46)
  this.queue()
 }
 reset(){
  this.zoom=DEFAULT_ZOOM
  this.roll=this.preset.roll
  this.tilt=this.preset.tilt
  this.playing=false
  this.queue()
 }
 play(on:boolean){
  if(on===this.playing)return
  // Start from the pose on screen, and stay where the wrist is when stopped.
  if(on){
   const {roll:rest}=this.preset,done=T.MathUtils.clamp((this.roll-rest)/(PALM_UP-rest),0,1)
   this.playFrom=performance.now()-Math.acos(1-2*done)/(2*Math.PI)*PLAY_SECONDS*1000
  }else this.roll=this.playRoll()
  this.playing=on
  this.queue()
 }
 /** The current view as a PNG, framed for the whole window without the controls. */
 async capture(){
  const {inset}=this
  this.inset=NO_INSET
  this.renderer.setClearColor(STUDIO_GREY,1)
  this.draw(true)
  const picture=new Promise<Blob|null>(done=>this.canvas.toBlob(done))
  this.renderer.setClearColor(0,0)
  this.inset=inset
  this.draw()
  return picture
 }
}

// Shared materials and their textures outlive the watch that used them.
export function discard(root:T.Object3D){
 root.traverse(o=>{
  if(!(o instanceof T.Mesh||o instanceof T.LineSegments))return
  o.geometry.dispose()
  if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
  for(const m of [o.material].flat() as T.Material[]){
   if(m.userData.shared)continue
   const uniforms=m instanceof T.ShaderMaterial?Object.values(m.uniforms).map(u=>u.value as unknown):[]
   for(const value of [...Object.values(m),...uniforms])if(value instanceof T.Texture&&!value.userData.shared)value.dispose()
   m.dispose()
  }
 })
}
