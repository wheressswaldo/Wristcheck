import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {loadPhoto,presets,showBackdrop,updateBackdrop} from './environments.ts'
import {keyDirection,lightMetals} from './reflections.ts'
import {PALM_UP,limitRoll,limitTilt,turned,wristDelta} from './rotation.ts'
import {sceneLight,setLumePower} from './watches/materials.ts'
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

// MSAA covers silhouettes, but a narrow polished bevel can still sample a
// different light strip in every pixel. Average several subpixel views.
type Offsets=[number,number][]
const FOUR:Offsets=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]]
const EIGHT:Offsets=[
 [-.4375,-.1875],[.0625,-.4375],[.4375,-.0625],[-.0625,.4375],
 [-.3125,.1875],[.1875,.1875],[.3125,-.3125],[-.1875,-.0625]
]

export interface Inset {top:number;right:number;bottom:number;left:number}
const NO_INSET:Inset={top:0,right:0,bottom:0,left:0}

/** Takes over the wrist for a while, one frame at a time. */
export interface Drive {
 pose(now:number):{roll:number;tilt:number;zoom:number;pinion:number}
 /** Runs after the arm and the watch have their place, before the frame is drawn. */
 settle():void
}

export class Viewer {
 readonly scene=new T.Scene()
 readonly camera=new T.PerspectiveCamera(27,1,1,1200)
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
 private seconds:T.Object3D|null=null
 private canvas:HTMLCanvasElement
 private fade=document.createElement('canvas')
 private software:boolean
 private frame=0
 private settle=0
 private dirty=true
 private touched=0
 private beat=-1
 private started=performance.now()
 private sceneRequest=0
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
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=/SwiftShader|llvmpipe|Software/i.test(info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'')
  const {renderer,key,scene}=this
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  key.shadow.mapSize.setScalar(this.software?2048:Math.min(4096,renderer.capabilities.maxTextureSize))
  Object.assign(key.shadow.camera,{left:-SHADOW_REACH,right:SHADOW_REACH,bottom:-SHADOW_REACH,top:SHADOW_REACH,near:60,far:560})
  key.shadow.normalBias=.28
  this.wrist.add(this.mount)
  this.pivot.add(this.wrist)
  scene.add(key,this.hemi,this.pivot)
  this.fade.id='fade'
  canvas.after(this.fade)
  this.light(null)
  addEventListener('resize',()=>this.resize())
  this.resize()
 }

 /** Show an arm, a watch, or both. Whatever is left out stays. */
 show({arm,watch,entry}:{arm?:Arm;watch?:T.Object3D;entry?:WatchEntry}){
  if(arm){
   if(this.arm)discard(this.arm)
   this.pivot.add(this.arm=arm)
   this.mount.position.z=arm.depth
  }
  if(watch&&entry){
   if(this.watch)discard(this.watch)
   this.mount.add(this.watch=watch)
   this.entry=entry
   this.seconds=watch.getObjectByName('seconds-hand')??null
   this.beat=-1
  }
  this.queue()
 }

 /** Switch location. Resolves to false when a later request overtook this one. */
 async setScene(index:number){
  const request=++this.sceneRequest,next=presets[index]
  const photo=await loadPhoto(next)
  if(request!==this.sceneRequest)return false
  this.preset=next
  showBackdrop(this.scene,next,photo)
  this.light(photo)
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
  sceneLight.tint.value.copy(key.color).lerp(new T.Color(0xffffff),.68).multiplyScalar(preset.metalExposure)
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
  const {fade,canvas,renderer}=this
  renderer.render(this.scene,this.camera)
  fade.width=canvas.width; fade.height=canvas.height
  fade.getContext('2d')?.drawImage(canvas,0,0)
  fade.classList.remove('active')
  fade.style.opacity='1'
  await change()
  this.draw()
  requestAnimationFrame(()=>{
   fade.classList.add('active')
   fade.style.opacity='0'
  })
 }
 clearFade(){
  this.fade.classList.remove('active')
  this.fade.style.opacity='0'
 }

 queue(){
  clearTimeout(this.settle)
  this.dirty=true
  if(!this.frame)this.frame=requestAnimationFrame(this.tick)
 }
 /** Stop the render loop, so a script can step through single frames. */
 pause(){
  cancelAnimationFrame(this.frame)
  clearTimeout(this.settle)
  this.frame=-1
 }
 private tick=(now:number)=>{
  this.frame=requestAnimationFrame(this.tick)
  const moved=this.moveSeconds(now)
  if(this.drive||this.playing||this.dirty||moved)this.draw()
 }
 private moveSeconds(now:number){
  const rate=this.entry?.beatRate
  if(!this.seconds||!rate)return false
  const base=(this.seconds.userData.baseAngle as number)??0,elapsed=(now-this.started)/1000
  if(rate==='continuous'){
   this.seconds.rotation.z=base-elapsed/60*Math.PI*2
   return true
  }
  const beat=Math.floor(elapsed*rate/3600)
  if(beat===this.beat)return false
  this.beat=beat
  this.seconds.rotation.z=base-beat*60/rate*Math.PI*2
  return true
 }

 get armModel(){return this.arm}
 get watchModel(){return this.watch}
 /** Height of the hands above the caseback. */
 get pinion(){return this.entry?.pinionHeight??0}
 private get portrait(){return this.camera.aspect<.9}
 private get angle(){return this.preset.angle+(this.portrait?.18:0)}
 private get frameHeight(){return Math.max(this.preset.height,this.preset.width/this.camera.aspect)}

 /** Frame the free part of the window and let the picture run on under the controls. Shifts are in drawn pixels. */
 private aim(x=0,y=0){
  const {top,right,bottom,left}=this.inset,ratio=this.renderer.getPixelRatio()
  this.camera.setViewOffset(
   Math.max(1,innerWidth-left-right),Math.max(1,innerHeight-top-bottom),
   x/ratio-left,y/ratio-top,innerWidth,innerHeight
  )
 }

 draw(still=false){
  const {camera,preset}=this
  this.dirty=false
  this.aim()
  const {roll,tilt,zoom,pinion}=this.drive?.pose(performance.now())
   ??{roll:this.playing?this.playRoll():this.roll,tilt:this.tilt,zoom:this.zoom,pinion:this.pinion}
  camera.position.z=this.frameHeight/zoom/.48
  camera.far=camera.position.z+2600
  camera.updateProjectionMatrix()
  this.place(roll,tilt,pinion)
  updateBackdrop(innerWidth/innerHeight,roll,tilt,zoom)
  this.scene.updateMatrixWorld()
  this.arm?.frame(camera)
  this.drive?.settle()
  if(still){
   this.clearFade()
   this.drawStill(EIGHT)
   return
  }
  const beats=this.entry?.beatRate
  const resting=!this.drive&&!this.playing&&!this.held&&performance.now()-this.touched>180
  if(resting&&!this.software&&beats&&beats!=='continuous'){
   this.drawStill(FOUR)
   return
  }
  this.renderer.render(this.scene,camera)
  if(!this.drive&&!this.playing&&!beats&&preset)this.settle=window.setTimeout(()=>this.drawStill(EIGHT),150)
 }
 /** Pose the arm. The dial is centred at rest, and the middle of the wrist once it has turned. */
 place(roll:number,tilt:number,pinion:number){
  const {pivot,wrist,arm}=this,depth=arm?.depth??0,height=depth+pinion
  pivot.rotation.set(0,tilt,this.angle,'ZYX')
  wrist.rotation.x=roll
  arm?.turn(roll)
  const dial=new T.Vector3(0,0,height).applyEuler(wrist.rotation).applyEuler(pivot.rotation)
  const away=turned(roll)
  pivot.position.set(-dial.x*(1-away),-dial.y*(1-away),T.MathUtils.lerp(-dial.z,-height,away))
 }
 private playRoll(){
  const phase=(performance.now()-this.playFrom)/1000/PLAY_SECONDS*2*Math.PI
  return T.MathUtils.lerp(this.preset.roll,PALM_UP,(1-Math.cos(phase))/2)
 }
 private drawStill(offsets:Offsets){
  const {renderer,camera,scene,blend,canvas:{width,height}}=this
  const history=blend.uniforms.previous,shadows=renderer.shadowMap.autoUpdate
  if(history.value?.image.width!==width||history.value.image.height!==height){
   history.value?.dispose()
   history.value=new T.FramebufferTexture(width,height)
  }
  try{
   for(const [i,[x,y]] of offsets.entries()){
    this.aim(x,y)
    renderer.render(scene,camera)
    renderer.shadowMap.autoUpdate=false
    if(i){
     renderer.autoClear=false
     blend.blendAlpha=i/(i+1)
     this.quad.render(renderer)
     renderer.autoClear=true
    }
    if(i<offsets.length-1)renderer.copyFramebufferToTexture(history.value)
   }
  }finally{
   renderer.autoClear=true
   renderer.shadowMap.autoUpdate=shadows
   this.aim()
  }
 }
 private resize(){
  // Draw more pixels than the screen shows where the graphics card can afford it.
  // A little more only blurs the picture when it is scaled down, so then match the screen exactly.
  const budget=this.software?5.2e6:10.5e6,screen=innerWidth*innerHeight*devicePixelRatio**2
  const extra=Math.min(2,3/devicePixelRatio,Math.sqrt(budget/screen))
  this.renderer.setPixelRatio(devicePixelRatio*(extra<1.5?1:extra))
  this.renderer.setSize(innerWidth,innerHeight,false)
  viewHeight.value=this.canvas.height
  this.queue()
 }

 turn(x:number,y:number){
  this.touched=performance.now()
  const delta=wristDelta(x,y,this.angle)
  this.roll=limitRoll(this.roll+delta.roll,this.preset.roll)
  this.tilt=limitTilt(this.tilt+delta.tilt)
  this.queue()
 }
 scale(factor:number){
  this.touched=performance.now()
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
function discard(root:T.Object3D){
 root.removeFromParent()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh||o instanceof T.LineSegments))return
  o.geometry.dispose()
  if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
  for(const m of [o.material].flat() as T.Material[]){
   if(m.userData.shared)continue
   for(const value of Object.values(m))if(value instanceof T.Texture&&!value.userData.shared)value.dispose()
   m.dispose()
  }
 })
}
