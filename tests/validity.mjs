import {readFileSync} from 'node:fs'
import {openStudio} from '../scripts/studio.mjs'

// Do the checks of scripts/validate-watch.mjs still catch a fault? Each one here is planted in a good watch, and has
// to be found. No photo is needed: a picture of the untouched model stands in for it.
const facts=id=>JSON.parse(readFileSync(`facts/${id}.json`,'utf8'))

/** Runs in the page. */
async function plant({id,ticking,facts,only}){
 const load=path=>import(path),[M,P,{Report}]=await Promise.all(['/scripts/checks/mesh.ts','/scripts/checks/photo.ts','/scripts/checks/report.ts'].map(load))
 const {viewer,show}=window.wristchecker,SPAN=60,front={...facts.front,x:600,y:600,scale:20,cutout:false,hands:undefined,skip:undefined}
 viewer.pause()
 await show(id,17)
 const watch=viewer.scene.getObjectByName('watch'),named=name=>watch.getObjectByName(name)
 const crystal=()=>{
  let glass
  watch.traverse(o=>{if(o.isMesh&&[o.material].flat().every(m=>m.transparent)&&!glass)glass=o})
  return glass
 }
 const move=(o,axis,by)=>{o.position[axis]+=by;return ()=>{o.position[axis]-=by}}
 const loose=(x,y,z)=>{
  const o=crystal().clone()
  o.position.set(x,y,z); o.scale.setScalar(.05)
  watch.add(o)
  return ()=>watch.remove(o)
 }
 // Every new wrist size builds the band and clasp again.
 const built=change=>{
  const {refit}=watch.userData
  watch.userData.refit=(a,b)=>{refit(a,b);change()}
  return ()=>{watch.userData.refit=refit}
 }
 const faults={
  'case too wide':['case width',()=>{facts.size.width-=1.2;return ()=>{facts.size.width+=1.2}}],
  'crystal too low':['crystal|seconds hand|flicker',()=>move(crystal(),'z',-1)],
  'seconds hand too low':['seconds hand',()=>move(named('seconds-hand'),'z',-.8)],
  'lume under metal':['lume',()=>{
   let lume
   watch.traverse(o=>{if(o.isMesh&&o.material.name==='lume'&&o.geometry.attributes.position.count>(lume?.geometry.attributes.position.count??0))lume=o})
   const lid=lume.clone()
   lid.material=lume.material.clone()
   lid.material.name='metal'
   lid.position.z+=.05
   lume.parent.add(lid)
   return ()=>lid.removeFromParent()
  }],
  'digits under the frame':['screen',()=>move(named('screen-seconds'),'x',3)],
  'loose part':['floating',()=>loose(0,34,14)],
  'band away from the case':['gap|joint',()=>built(()=>move(named('band-12'),'y',5))],
  'coil detached from case':['joint|gap',()=>built(()=>move(named('band-coil'),'y',-5))],
  'coil listed with buckle':['clasp',()=>{const {clasp}=facts;facts.clasp={kind:'buckle'};return ()=>{facts.clasp=clasp}}],
  'clasp in the wrist':['wrist',()=>built(()=>move(named('clasp'),'z',2))],
  'pin buckle for a deployant':['clasp',()=>{const {clasp}=facts;facts.clasp={kind:'deployant'};return ()=>{facts.clasp=clasp}}],
  'mirrored clasp':['structure',()=>{named('clasp').scale.x=-1;return ()=>{named('clasp').scale.x=1}}],
  'small hand outside its scale':['small hand',()=>{const [hand]=M.smallHands(watch);return M.turnHand(watch,hand,200)}]
 }
 const judge=()=>{const report=new Report();M.checkMesh(watch,ticking,facts,report);return report.findings.filter(f=>f.level!=='pass')}
 const clean=judge(),results=[]
 for(const name of only){
  const [check,start]=faults[name],undo=start(),found=judge()
  undo()
  results.push({name,caught:found.some(f=>check.split('|').includes(f.check)&&!clean.some(c=>c.text===f.text)),found:found.map(f=>f.text)})
 }
 // Faults of the dial are painted on the picture that stands in for the photo.
 const model=await P.renderFront(viewer,undefined,SPAN),mm=20
 const compare=paint=>{
  const photo=document.createElement('canvas'),c=photo.getContext('2d',{willReadFrequently:true}),report=new Report()
  photo.width=photo.height=model.width
  c.drawImage(model,0,0)
  paint?.(c)
  P.comparePhoto(photo,model,SPAN,front,facts.size,report)
  return report.findings.filter(f=>f.level!=='pass')
 }
 /** Put a copy of one part of the dial elsewhere. Positions are the middle and half sizes in mm. */
 const copy=(x,y,w,h,toX,toY)=>c=>c.drawImage(model,600+(x-w)*mm,600-(y+h)*mm,2*w*mm,2*h*mm,600+(toX-w)*mm,600-(toY+h)*mm,2*w*mm,2*h*mm)
 const painted={
  'mirrored dial':['face|detail',c=>{c.setTransform(-1,0,0,1,model.width,0);c.drawImage(model,0,0)}],
  'marker missing':['detail|print',copy(-7.2,-8.2,1.1,1.1,-5,-10)],
  'digit missing':['lone mark',copy(-17,4.2,1.5,1.5,-14.3,9.5)],
  'print moved 0.5 mm':['position',copy(0,6,4,1.6,.5,6)]
 }
 return {clean:[...clean,...compare()].map(f=>f.check+': '+f.text),results:[...results,...only.includes('case too wide')?Object.entries(painted).map(([name,[check,paint]])=>{
  const found=compare(paint)
  return {name,caught:found.some(f=>check.split('|').includes(f.check)),found:found.map(f=>f.text)}
 }):[]]}
}

const studio=await openStudio(),failed=[]
try{
 const mesh=['case too wide','crystal too low','seconds hand too low','loose part','lume under metal','band away from the case','clasp in the wrist','mirrored clasp']
 await Promise.all([['rolex-submariner-date',mesh.slice(0,5)],['cartier-tank-large',['band away from the case','pin buckle for a deployant']],['tissot-prx-38',mesh.slice(6)],['gs-snowflake',['small hand outside its scale']],['casio-f91w',['digits under the frame']],['bulgari-serpenti',['coil detached from case','coil listed with buckle']]].map(async([id,only])=>{
  const page=await studio.open(),{clean,results}=await page.evaluate(plant,{id,ticking:!['cartier-tank-large','bulgari-serpenti'].includes(id),facts:facts(id),only})
  // What is wrong with the watch itself is not the business of this test, except on the one that is known to be good.
  if(id==='rolex-submariner-date'&&clean.length)failed.push('False alarm: '+clean.join(', '))
  for(const {name,caught,found} of results){
   console.log(caught?'caught':'MISSED',name)
   if(!caught)failed.push(`${name}: ${found.join(', ')||'nothing found'}`)
  }
  await page.close()
 }))
}finally{await studio.close()}
if(studio.errors.length||failed.length)throw Error([...studio.errors,...failed].join('\n'))
console.log('The checks catch every planted fault')
