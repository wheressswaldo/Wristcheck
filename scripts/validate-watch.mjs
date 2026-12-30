import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {WATCHES} from '../src/catalog.ts'
import {MOST,fault,measure} from './checks/swap.mjs'
import {openStudio} from './studio.mjs'

// Says whether a model is right, and why not. Usage:
//  node scripts/validate-watch.mjs <id …>     those watches
//  node scripts/validate-watch.mjs --all      every watch
//  … --no-swap                                leave out the watch change, when tests/swap.mjs runs as well
//  node scripts/validate-watch.mjs --locate <id …>
//                                             find the pinion and scale of the front photo and save them in facts/<id>.json
// The real sizes and the link to the photo stand in facts/<id>.json, see section 6 of docs/WATCH-MODELLING.md.
// The photo itself is kept in reviews.local/photos/, which git ignores. It is downloaded when it is missing.
const PAGES=3
const args=process.argv.slice(2),locating=args.includes('--locate'),changing=!args.includes('--no-swap'),wanted=args.filter(a=>!a.startsWith('--'))
const unknown=wanted.filter(id=>!WATCHES.some(w=>w.id===id))
if(unknown.length)throw Error('Not in the catalogue: '+unknown.join(', '))
if(!wanted.length&&!args.includes('--all'))throw Error('Expected watch ids or --all')
const watches=WATCHES.filter(w=>!wanted.length||wanted.includes(w.id))
const OUT='reviews.local/validation',PHOTOS='reviews.local/photos'
for(const folder of [OUT,PHOTOS])mkdirSync(folder,{recursive:true})

const factsFile=id=>`facts/${id}.json`
const readFacts=id=>existsSync(factsFile(id))?JSON.parse(readFileSync(factsFile(id),'utf8')):null
async function photoOf(id,url){
 for(const kind of ['jpg','png','webp'])if(existsSync(`${PHOTOS}/${id}.${kind}`))return asData(readFileSync(`${PHOTOS}/${id}.${kind}`),kind)
 const answer=await fetch(url,{headers:{'user-agent':'Mozilla/5.0'}})
 if(!answer.ok)throw Error(`The photo answered ${answer.status}`)
 const bytes=Buffer.from(await answer.arrayBuffer())
 // Some shops send a wrong content type, so the first bytes decide.
 const kind=bytes.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff]))?'jpg':bytes.toString('latin1',1,4)==='PNG'?'png':bytes.toString('latin1',8,12)==='WEBP'?'webp':null
 if(!kind)throw Error('The photo link does not lead to a JPEG, PNG or WebP picture')
 writeFileSync(`${PHOTOS}/${id}.${kind}`,bytes)
 return asData(bytes,kind)
}
const asData=(bytes,kind)=>`data:image/${kind==='jpg'?'jpeg':kind};base64,${bytes.toString('base64')}`

/** Runs in the page. */
async function validate({id,ticking,facts,photo,locating,entry}){
 const load=path=>import(path),[{checkMesh,smallHands,turnHand},P,{Report}]=await Promise.all(['mesh','photo','report'].map(f=>load(`/scripts/checks/${f}.ts`)))
 const {viewer,show}=window.wristchecker,report=new Report(),SPAN=60
 viewer.pause()
 // The app paints a watch again after it was put away, so it has to come out the same each time.
 const {random}=Math,callers=new Set()
 Math.random=()=>{
  const line=Error().stack?.split('\n')[2]?.match(/src\/watches\/[\w/-]+\.ts/)
  if(line)callers.add(line[0])
  return random()
 }
 try{await show(id,17)}finally{Math.random=random}
 for(const file of callers)report.fail('random',file+' uses Math.random, so the watch looks different each time it is painted')
 const watch=viewer.scene.getObjectByName('watch')
 // Small hands stand where they do in the photo. Nothing is compared along those whose direction is not known.
 const unknown=[],back=[]
 for(const hand of smallHands(watch)){
  const to=facts?.dials?.find(({at})=>Math.hypot(at[0]-hand.x,at[1]-hand.y)<.8)?.photo
  if(to===undefined)unknown.push({x:hand.x,y:hand.y,length:hand.length,angle:hand.angle})
  else back.push(turnHand(watch,hand,to))
 }
 // A screen says what it says in the photo.
 for(const field of watch.getObjectByName('screen')?.children??[]){
  const text=facts?.front?.reading?.[field.name.replace('screen-','')]
  if(text!==undefined)field.userData.write(text)
 }
 const model=await P.renderFront(viewer,facts?.front?.seconds,SPAN)
 for(const undo of back)undo()
 let picture
 if(photo&&facts?.front){
  const {canvas,shrink,cutout}=await P.readPhoto(photo,facts.front.turn,facts.front.stretch),{width}=facts.size
  let {front}=facts
  if(front.x===undefined||locating){
   const guess=front.scale?front.scale/shrink:2*P.leftReach(canvas)/(width??entry.case[0])
   const at=P.locate(canvas,model,SPAN,guess,front.face)
   if(locating)return {front:{x:+(at.x/shrink).toFixed(1),y:+(at.y/shrink).toFixed(1),scale:+(at.scale/shrink).toFixed(3)},score:at.score}
   report.doubt('photo','The pinion and scale of the photo are not saved. Run --locate')
   front={...front,x:at.x,y:at.y,scale:at.scale}
  }else front={...front,x:front.x*shrink,y:front.y*shrink,scale:front.scale*shrink}
  front.cutout=cutout
  front.small=unknown
  if(width&&!front.tilted){
   const wide=2*P.leftReach(canvas,front.x,front.y,front.rows)/front.scale
   report.measure('photo scale',wide,width,.9,`The case in the photo measures ${wide.toFixed(2)} mm at the saved scale, the real one ${width}`)
  }
  const {marks}=P.comparePhoto(canvas,model,SPAN,front,facts.size,report)
  picture=P.evidence(canvas,model,SPAN,front,marks)
 }else report.doubt('photo','No front photo to compare with')
 checkMesh(watch,ticking,facts,report)
 return {findings:report.findings,picture}
}

/** A finding that someone looked at and accepted, as long as it has not grown. */
const accepted=(facts,f)=>facts?.accepted?.find(a=>a.check===f.check&&f.level!=='pass'&&(!a.near||f.text.includes(a.near))&&(a.upTo===undefined||(f.value??0)<=a.upTo)&&(a.downTo===undefined||(f.value??0)>=a.downTo))
const verdict=findings=>findings.some(f=>f.level==='fail')?'FAIL':findings.some(f=>f.level==='doubt')?'LOOK':'PASS'

const studio=await openStudio(),queue=[...watches],results=[]
try{
 const work=async()=>{
  const page=await studio.open()
  for(let entry=queue.shift();entry;entry=queue.shift()){
   const {id}=entry,facts=readFacts(id),started=Date.now()
   let photo=null,trouble=null
   if(facts?.front)try{photo=await photoOf(id,facts.front.url)}catch(error){trouble='The front photo could not be read: '+error.message}
   const result=await page.evaluate(validate,{id,ticking:entry.beatRate!==null,facts,photo,locating,entry})
   if(locating){
    if(!result.front)console.log(id,trouble??'has no photo')
    else{
     writeFileSync(factsFile(id),JSON.stringify({...facts,front:{...facts.front,...result.front}},null,1)+'\n')
     console.log(id.padEnd(26),result.front,'likeness',result.score.toFixed(2))
    }
    continue
   }
   const {findings,picture}=result
   // A band that is built wrong cannot be animated.
   if(changing&&!findings.some(f=>f.check==='structure'&&f.level==='fail')){
    const found=await page.evaluate(measure,[id,1,17.145]),rise=Math.max(found.off,found.on),bad=fault(found)
    findings.push({check:'animation',level:bad?'fail':'pass',value:rise,text:bad??`The band rises at ${rise.toFixed(0)} mm/s while the watch is changed, and ${MOST} is the most that hands and gravity can do`})
   }
   if(!facts)findings.push({check:'facts',level:'doubt',text:'No facts/'+id+'.json, so the sizes are not checked against the real watch'})
   if(trouble)findings.push({check:'photo',level:'doubt',text:trouble})
   for(const f of findings){
    const known=accepted(facts,f)
    if(known)Object.assign(f,{level:'pass',text:f.text+' (accepted: '+known.why+')'})
   }
   const shown=findings.filter(f=>f.level!=='pass').sort((a,b)=>(b.level==='fail')-(a.level==='fail'))
   results.push({id,verdict:verdict(findings),seconds:(Date.now()-started)/1000,findings})
   if(picture)writeFileSync(`${OUT}/${id}.jpg`,Buffer.from(picture.split(',')[1],'base64'))
   console.log([`${verdict(findings)}  ${id}  ${((Date.now()-started)/1000).toFixed(1)} s`,...shown.map(f=>`      ${f.level==='fail'?'wrong':'check'}  ${f.check}: ${f.text}`)].join('\n'))
  }
  await page.close()
 }
 await Promise.all(Array.from({length:Math.min(PAGES,watches.length)},work))
}finally{await studio.close()}
if(studio.errors.length)throw Error(studio.errors.join('\n'))
if(!locating){
 writeFileSync(OUT+'/results.json',JSON.stringify(results,null,1))
 const count=v=>results.filter(r=>r.verdict===v).length
 console.log(`\n${count('PASS')} passed, ${count('LOOK')} need a look, ${count('FAIL')} failed. Photos beside the models are in ${OUT}/.`)
 process.exitCode=count('FAIL')?1:0
}
