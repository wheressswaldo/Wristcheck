import './style.css'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import * as T from 'three'
import {createIcons,Camera,Maximize,Move,RotateCcw,Plus,Minus,Play,Pause,Watch,Ruler,Shirt,Search,X} from 'lucide'
import {build,studio} from './model'
import type {OutfitSpec} from './model'
import {WATCHES,brands,typesForBrand,findWatches} from './catalog'
import {studioAngle,lightColor,setLumePower} from './watches/watch-kit'
import {wristDelta,centerDial} from './rotation'
import {poses,presets,surroundings,updateBackdrop} from './environments'
import {Mountain} from 'lucide'
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
const canvas=$('#view') as HTMLCanvasElement
const icons=()=>createIcons({icons:{Mountain,Camera,Maximize,Move,RotateCcw,Plus,Minus,Play,Pause,Watch,Ruler,Shirt,Search,X}})
icons()
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,1,1200)
const softbox=studio()
scene.environment=softbox
const key=new T.DirectionalLight()
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-600,right:300,bottom:-320,top:320,far:1200})
key.shadow.normalBias=.045
key.shadow.camera.updateProjectionMatrix()
const hemi=new T.HemisphereLight(0xfff4ea,0x695038,.42)
scene.add(key,hemi)
const arm=new T.Group()
scene.add(arm)
const DEFAULT_ZOOM=.78
let view=presets[0]
let current=WATCHES[0],outfitStyle=0,outfitColor=0,tone=2,hairType=1,zoom=DEFAULT_ZOOM,roll=view.roll,tilt=view.tilt,auto=false
const tones=['#ffe0cc','#efbf9f','#d6a07e','#ad7053','#78462c','#4b2b21']
const knitColors=[
 {name:'Black',color:'#141518',swatch:'#202226'},
 {name:'Navy',color:'#182840',swatch:'#1e3252'},
 {name:'Heather grey',color:'#8f9296',swatch:'#8f9296'},
 {name:'Ivory',color:'#ebe2d0',swatch:'#ebe2d0'},
 {name:'Camel',color:'#b68a5c',swatch:'#b68a5c'}
]
const shirtColors=[
 {name:'White',color:'#f6f5f1',swatch:'#f6f5f1'},
 {name:'Black',color:'#18191d',swatch:'#202226'}
]
function currentOutfit():OutfitSpec{
 if(outfitStyle===3)return null
 if(outfitStyle===2)return {kind:'shirt',color:(shirtColors[outfitColor]??shirtColors[0]).color}
 const c=(knitColors[outfitColor]??knitColors[0]).color
 return outfitStyle===1?{kind:'layered',color:c,shirt:'#f6f5f1'}:{kind:'knit',color:c}
}
const size=$('#Wrist input') as HTMLInputElement
// MSAA covers silhouettes, but a narrow polished bevel can still sample a
// different light strip in every pixel. Average four subpixel views on the GPU.
// Keep the framebuffer's display colours and premultiplied alpha intact.
const blend=new T.ShaderMaterial({
 uniforms:{previous:{value:null as T.FramebufferTexture|null}},
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D previous;
 void main(){gl_FragColor=texelFetch(previous,ivec2(gl_FragCoord.xy),0);}`,
 transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
 blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor
})
const gl=renderer.getContext()
const debugInfo=gl.getExtension('WEBGL_debug_renderer_info')
const gpuName=debugInfo?String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)):''
const isSoftware=/SwiftShader|llvmpipe|Software/i.test(gpuName)
const maxDim=Math.min(4096,renderer.capabilities.maxTextureSize)
const quad=new FullScreenQuad(blend)
const offsets4:[number,number][]=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]]
const offsets8:[number,number][]=[
 [-.4375,-.1875],[.0625,-.4375],[.4375,-.0625],[-.0625,.4375],
 [-.3125,.1875],[.1875,.1875],[.3125,-.3125],[-.1875,-.0625]
]
function renderStill(samples=offsets8){
 const {width,height}=canvas
 const history=blend.uniforms.previous
 if(history.value?.image.width!==width||history.value.image.height!==height){
  history.value?.dispose()
  history.value=new T.FramebufferTexture(width,height)
 }
 const aspect=camera.aspect
 const shadows=renderer.shadowMap.autoUpdate
 try{
  for(const [i,[x,y]] of samples.entries()){
   camera.setViewOffset(width,height,x,y,width,height)
   renderer.render(scene,camera)
   renderer.shadowMap.autoUpdate=false
   if(i){
    renderer.autoClear=false
    blend.blendAlpha=i/(i+1)
    quad.render(renderer)
    renderer.autoClear=true
   }
   if(i<samples.length-1)renderer.copyFramebufferToTexture(history.value)
  }
 }finally{
  renderer.autoClear=true
  renderer.shadowMap.autoUpdate=shadows
  camera.aspect=aspect
  camera.clearViewOffset()
 }
}
const points=new Map<number,PointerEvent>()
let frame=0,settle=0,secondsHand:T.Object3D|null=null,lastBeat=-1,dirty=true,lastInteract=0
const clockStart=performance.now()
function updateSeconds(now:number){
 if(!secondsHand||!current.beatRate)return false
 const base=(secondsHand.userData.baseAngle as number)??0
 const elapsed=(now-clockStart)/1000
 if(current.beatRate==='continuous'){
  secondsHand.rotation.z=base-(elapsed/60)*Math.PI*2
  return true
 }
 const hz=current.beatRate/3600
 const beat=Math.floor(elapsed*hz)
 if(beat===lastBeat)return false
 lastBeat=beat
 secondsHand.rotation.z=base-((beat/hz)/60)*Math.PI*2
 return true
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const fade=document.createElement('canvas')
fade.id='fade'
canvas.after(fade)
let lastWatchId=''
function clearFade(){fade.classList.remove('active');fade.style.opacity='0'}
function draw(still=false){
 dirty=false
 camera.aspect=innerWidth/innerHeight
 const portrait=camera.aspect<.9
 const angle=view.angle+(portrait?.18:0)
 const span=Math.max(view.height,view.width/camera.aspect)/zoom
 camera.position.z=span/.48
 camera.far=camera.position.z+2600
 camera.updateProjectionMatrix()
 const curRoll=roll+(auto?.49*Math.sin(performance.now()/1050):0)
 arm.rotation.set(curRoll,tilt,angle,'ZXY')
 updateBackdrop(camera.aspect,curRoll,tilt,zoom)
 // The pinion sits above the wrist surface. Compensate for its full rotated offset.
 centerDial(arm,current.pinionHeight)
 if(still){clearFade();return renderStill(offsets8)}
 const settled=!auto&&!points.size&&performance.now()-lastInteract>180
 if(settled&&!isSoftware&&current.beatRate&&current.beatRate!=='continuous'){
  return renderStill(offsets4)
 }
 renderer.render(scene,camera)
 if(!auto&&!current.beatRate)settle=window.setTimeout(()=>renderStill(offsets8),150)
}
function tick(now:number){
 frame=requestAnimationFrame(tick)
 const moved=updateSeconds(now)
 if(auto||dirty||moved)draw()
}
function queue(){clearTimeout(settle);dirty=true;if(!frame)frame=requestAnimationFrame(tick)}
function resize(){
 const targetPx=isSoftware?5200000:10500000
 const capRatio=isSoftware?2:Math.min(3,maxDim/Math.max(innerWidth,innerHeight,1))
 const ideal=Math.max(devicePixelRatio*(isSoftware?1:1.5),Math.sqrt(targetPx/(innerWidth*innerHeight)))
 renderer.setPixelRatio(Math.min(capRatio,ideal))
 renderer.setSize(innerWidth,innerHeight,false);queue()
}
window.onresize=resize;resize()
function disposeObject(root:T.Object3D){
 root.traverse(o=>{
  if(!(o instanceof T.Mesh||o instanceof T.LineSegments))return
  o.geometry.dispose()
  const materials=Array.isArray(o.material)?o.material:[o.material]
  for(const m of materials){
   if(m.userData.shared)continue
   for(const key of ['map','bumpMap','alphaMap','roughnessMap','metalnessMap','emissiveMap'] as const){
    const tex=(m as unknown as Record<string,unknown>)[key]
    if(tex instanceof T.Texture&&!tex.userData?.shared)tex.dispose()
   }
   if(m instanceof T.ShaderMaterial){
    for(const u of Object.values(m.uniforms)){
     if(u?.value instanceof T.Texture&&!u.value.userData?.shared)u.value.dispose()
    }
   }
   m.dispose()
  }
 })
}
let lastWatch='', buildSeq=0
async function update(animateSwap=false){
 const seq=++buildSeq
 const entry=current, wristCm=+size.value
 const signature=entry.id+'-'+size.value
 const changedWatch=animateSwap&&!reducedMotion&&!!lastWatchId&&lastWatchId!==entry.id
 $('output').textContent=wristCm.toFixed(1)+' cm · '+(wristCm/2.54).toFixed(2)+' in'
 $('#make').textContent=entry.brand.toUpperCase()
 $('#name').textContent=entry.name
 $('#details').textContent=entry.reference+'   ·   '+entry.size+'   ·   '+entry.material
 if(changedWatch){
  renderer.render(scene,camera)
  fade.width=canvas.width; fade.height=canvas.height
  fade.getContext('2d')?.drawImage(canvas,0,0)
  fade.classList.remove('active')
  fade.style.opacity='1'
  const card=$('article')
  card.classList.remove('swap')
  void card.offsetWidth
  card.classList.add('swap')
 }
 const reused=lastWatch===signature?arm.getObjectByName('watch') as T.Group:undefined
 const built=await build(wristCm,tones[tone],currentOutfit(),entry,poses[view.pose],reused,hairType)
 if(seq!==buildSeq){
  if(reused&&reused.parent===built)arm.add(reused)
  disposeObject(built)
  return
 }
 lastWatch=signature
 lastWatchId=entry.id
 disposeObject(arm)
 arm.clear()
 arm.add(built)
 secondsHand=arm.getObjectByName('seconds-hand')??null
 lastBeat=-1
 if(changedWatch){
  draw()
  requestAnimationFrame(()=>{
   fade.classList.add('active')
   fade.style.opacity='0'
  })
 }else queue()
}
let sliderRaf=0
size.oninput=()=>{if(!sliderRaf)sliderRaf=requestAnimationFrame(()=>{sliderRaf=0;update()})}
tones.forEach((color,i)=>{
 const btn=document.createElement('button');btn.style.background=color;btn.title='Skin tone '+(i+1);$('#tones').append(btn)
})
function options(q:string,initial:number,fn:(i:number)=>void){
 const buttons=document.querySelectorAll<HTMLButtonElement>(q+' button')
 buttons.forEach((btn,i)=>{
 btn.classList.toggle('active',i===initial)
 btn.onclick=()=>{buttons.forEach(b=>b.classList.toggle('active',b===btn));fn(i)}
 })
}
const brand=$('#brands') as HTMLSelectElement
const type=$('#types') as HTMLSelectElement
const query=$('#query') as HTMLInputElement
const models=$('#models')
brand.add(new Option('All brands',''))
for(const b of brands())brand.add(new Option(b,b))
function updateTypes(){
 const previous=type.value
 const choices=brand.value?typesForBrand(brand.value):[...new Set(WATCHES.map(w=>w.type))]
 type.replaceChildren(new Option('All types',''),...choices.map(t=>new Option(t,t)))
 if(choices.includes(previous))type.value=previous
}
function renderWatchPicker(){
 const results=findWatches(query.value,brand.value,type.value)
 $('#count').textContent=results.length+(results.length===1?' watch':' watches')
 $('#clear').hidden=!(query.value||brand.value||type.value)
 models.replaceChildren()
 for(const w of results){
  const btn=document.createElement('button')
  btn.dataset.model=w.id
  btn.setAttribute('aria-pressed',String(w.id===current.id))
  const image=new Image()
  image.alt=''
  image.loading='lazy'
  image.decoding='async'
  image.src='./watches/'+w.id+'.webp'
  const [name,...details]=w.label.split(' · ')
  const copy=document.createElement('span')
  const title=document.createElement('strong')
  title.textContent=name
  const meta=document.createElement('span')
  meta.textContent=details.join(' · ')
  const make=document.createElement('span')
  make.textContent=w.brand+' · '+w.reference
  copy.append(make,title,meta)
  btn.append(image,copy)
  btn.onclick=()=>{current=w;update(true);closePanel();tabs[0].focus()}
  models.append(btn)
 }
 if(!results.length)models.textContent='No matches. Try another search or reset the filters.'
 models.scrollTop=0
}
brand.onchange=()=>{updateTypes();renderWatchPicker()}
type.onchange=query.oninput=renderWatchPicker
$('#clear').onclick=()=>{
 query.value=brand.value=type.value=''
 updateTypes()
 renderWatchPicker()
 brand.focus()
}
updateTypes()
const outfitColorsEl=$('#outfit-colors'), outfitColorsWrap=$('#outfit-colors-wrap')
function renderOutfitColors(){
 const palette=outfitStyle===3?[]:outfitStyle===2?shirtColors:knitColors
 outfitColorsWrap.hidden=palette.length===0
 if(!palette.length)return
 if(outfitColor>=palette.length)outfitColor=0
 outfitColorsEl.replaceChildren()
 palette.forEach((item,i)=>{
  const btn=document.createElement('button')
  btn.style.background=item.swatch
  btn.title=item.name
  btn.setAttribute('aria-label',item.name)
  btn.classList.toggle('active',i===outfitColor)
  btn.onclick=()=>{outfitColor=i;renderOutfitColors();update()}
  outfitColorsEl.append(btn)
 })
}
renderOutfitColors()
options('#tones',tone,i=>{tone=i;update()})
options('#hair',hairType,i=>{hairType=i;update()})
options('#outfit-style',outfitStyle,i=>{outfitStyle=i;renderOutfitColors();update()})
const sceneLoad=$('#scene-load')
options('#Scene',0,async i=>{
 closePanel()
 const next=presets[i]
 const useFade=!reducedMotion
 if(next.image){
  sceneLoad.querySelector('span')!.textContent='Loading '+next.title+'…'
  sceneLoad.hidden=false
 }
 const ok=await surroundings(scene,i,softbox,()=>{
  if(!useFade)return
  renderer.render(scene,camera)
  fade.width=canvas.width; fade.height=canvas.height
  fade.getContext('2d')?.drawImage(canvas,0,0)
  fade.classList.remove('active')
  fade.style.opacity='1'
 })
 if(!ok)return
 sceneLoad.hidden=true
 view=next
 $('footer').textContent=view.title+'   /   Estimated fit'
 applyLighting()
 reset()
 await update()
 if(useFade){
  draw()
  requestAnimationFrame(()=>{
   fade.classList.add('active')
   fade.style.opacity='0'
  })
 }
})
function applyLighting(){
 const a=view.sun
 scene.environmentRotation.y=a
 scene.environmentIntensity=view.fill
 studioAngle.value=a
 key.intensity=view.power
 key.color.set(view.color)
 lightColor.value.copy(key.color).lerp(new T.Color(0xffffff),.68).multiplyScalar(view.metalExposure)
 hemi.color.set(view.hemiSky)
 hemi.groundColor.set(view.hemiGround)
 hemi.intensity=view.hemiPower
 key.shadow.radius=view.softness
 key.position.set(-1+3*Math.sin(a),3*Math.cos(a),3).multiplyScalar(60)
 setLumePower(view.lume)
}
applyLighting()
await update()
draw()
const loader=document.getElementById('loader')
if(loader){loader.classList.add('ready');loader.ontransitionend=()=>loader.remove()}
const panel=$('section'),tabs=document.querySelectorAll<HTMLButtonElement>('nav button')
function closePanel(){panel.hidden=true;tabs.forEach(b=>b.classList.remove('active'))}
function hideHint(){$('#hint').style.display='none'}
tabs.forEach(b=>b.onclick=()=>{
 const active=b.classList.contains('active')
 closePanel();hideHint()
 if(active)return
 panel.hidden=false;b.classList.add('active')
 $('h2').textContent=b.textContent
 panel.querySelectorAll<HTMLElement>(':scope > div').forEach(d=>d.hidden=d.id!==b.textContent)
 if(b.textContent==='Watch'){
  $('h2').textContent='Watches'
  renderWatchPicker()
  models.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
})
$('#close').onclick=closePanel
function animate(on:boolean){
 auto=on;$('#play').innerHTML=on?'<i data-lucide="pause"></i>':'<i data-lucide="play"></i>';icons();queue()
}
$('#play').onclick=()=>{hideHint();animate(!auto)}
function scale(f:number){lastInteract=performance.now();zoom=T.MathUtils.clamp(zoom*f,.60,Math.max(view.height,view.width/camera.aspect)/46);queue()}
$('#plus').onclick=()=>scale(1.15)
$('#minus').onclick=()=>scale(1/1.15)
function reset(){zoom=DEFAULT_ZOOM;roll=view.roll;tilt=view.tilt;animate(false)}
$('#reset').onclick=reset
$('#full').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
 else document.body.classList.toggle('focus')
}
$('#save').onclick=()=>{
 renderer.setClearColor(0x35302c,1)
 renderStill()
 const a=document.createElement('a');a.download='Wristcheck-'+$('#make').textContent+'.png';a.href=canvas.toDataURL();a.click()
 renderer.setClearColor(0,0);queue()
}
function distance(){const [a,b]=[...points.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
function turn(x:number,y:number){
 lastInteract=performance.now()
 const delta=wristDelta(x,y,view.angle+(camera.aspect<.9?.18:0))
 roll=T.MathUtils.clamp(roll+delta.roll,-1.37,1.37)
 tilt=T.MathUtils.clamp(tilt+delta.tilt,-.68,.68)
 queue()
}
canvas.onpointerdown=e=>{
 clearFade()
 hideHint();closePanel();if(auto)animate(false)
 canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
}
canvas.onlostpointercapture=e=>points.delete(e.pointerId)
canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId);if(!prev)return
 const d=points.size===2?distance():0
 points.set(e.pointerId,e)
 if(d)scale(distance()/d)
 else turn((e.clientX-prev.clientX)*.005,(e.clientY-prev.clientY)*.005)
}
canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))}
canvas.ondblclick=()=>$('#reset').click()
window.onkeydown=e=>{
 if(e.key==='Escape')closePanel()
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
 if(e.key.startsWith('Arrow'))turn(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0,e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0)
}
