import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {defaultWristCm,radii} from '../src/fit.ts'
import {Fit,fittable} from '../src/arm/rig.ts'
import {Euler,Vector3} from 'three'
import {MAX_TILT,PALM_UP,limitRoll,limitTilt,wristDelta} from '../src/rotation.ts'
import {presets} from '../src/environments.ts'
import {FIRST_WATCH,WATCHES,WIDTHS,brands,byId,findWatches,knownWatch,sizesOf,typesForBrand,watchesFor} from '../src/catalog.ts'
test('catalog organizes watches by brand -> type -> watch',()=>{
 const names=brands()
 assert.deepEqual(names,names.toSorted((a,b)=>a.localeCompare(b,'en')))
 assert.ok(byId(FIRST_WATCH))
 assert.deepEqual(typesForBrand('Rolex'),['Diver','Field','Everyday','Dress','GMT','Chronograph'])
 assert.deepEqual(typesForBrand('Tissot'),['Sport','Everyday','Dress','Diver'])
 assert.deepEqual(typesForBrand('Cartier'),['Dress','Sport'])
 assert.deepEqual(typesForBrand('Omega'),['Chronograph','Diver','Everyday'])
 assert.deepEqual(typesForBrand('Tudor'),['Diver','Chronograph','Field','GMT'])
 assert.equal(watchesFor('Tudor','GMT')[0].reference,'M79830RB-0001')
 assert.equal(watchesFor('Tudor','Field')[0].reference,'M79950-0001')
 assert.deepEqual(typesForBrand('Audemars Piguet'),['Sport','Chronograph'])
 assert.equal(watchesFor('Audemars Piguet','Chronograph')[0].reference,'26240ST.OO.1320ST.05')
 assert.deepEqual(typesForBrand('Grand Seiko'),['Dress','Sport'])
 assert.deepEqual(typesForBrand('Patek Philippe'),['Dress','Sport'])
 assert.equal(watchesFor('Patek Philippe','Dress')[0].reference,'6119R-001')
 assert.equal(watchesFor('Patek Philippe','Sport')[0].reference,'5711/1A-010')
 assert.deepEqual(typesForBrand('Vacheron Constantin'),['Dress','Sport'])
 assert.deepEqual(typesForBrand('Hamilton'),['Field','Dress'])
 assert.equal(new Set(WATCHES.map(w=>w.id)).size,WATCHES.length)
 assert.deepEqual(typesForBrand('Casio'),['Digital','Sport','Diver','Everyday'])
 assert.deepEqual(watchesFor('Rolex','Dress').map(w=>w.reference),[
  '279160-0001','278274-0026','126234-0051','126334-0002','126200-0002','126300-0011','128238-0008','228235-0025'
 ])
 assert.deepEqual(watchesFor('Rolex','GMT').map(w=>[w.reference,w.label.split(' ').at(-1)]),[
  ['126710BLNR','Oyster'],['126710BLRO','Jubilee'],
  ['126711CHNR','Oyster'],['126710GRNR','Jubilee'],
  ['226570-0001','Oyster']
 ])
 assert.deepEqual(watchesFor('Rolex','Chronograph').map(w=>w.reference),['126500LN','126500LN-0002','126506-0001'])
 const ids=new Set()
 for(const w of WATCHES){
  assert.ok(!ids.has(w.id),'duplicate watch id: '+w.id)
  ids.add(w.id)
  for(const field of ['brand','type','name','label','reference','size','material']){
   assert.ok(typeof w[field]==='string'&&w[field].trim().length>0,w.id+' missing '+field)
  }
  assert.ok(Number.isInteger(w.price)&&w.price>0,w.id+' missing price')
  assert.ok(w.pinionHeight>4 && w.pinionHeight<17)
  assert.ok(w.beatRate===null || w.beatRate==='continuous' || w.beatRate===3600 || w.beatRate===19800 || w.beatRate===21600 || w.beatRate===25200 || w.beatRate===28800 || w.beatRate===36000)
 }
 const thumbs=readdirSync('public/watches').filter(f=>f.endsWith('.webp')).sort()
 assert.deepEqual(thumbs,WATCHES.map(w=>w.id+'.webp').sort())
})
test('picker names stay within 18 characters including spaces',()=>{
 for(const {id,caption} of WATCHES)
  assert.ok([...caption].length<=18,`${id} needs a shorter picker name than "${caption}"`)
})
test('case metals read as plain words, not material names from the code',()=>{
 for(const {id,metal} of WATCHES)
  assert.match(metal,/^[a-z -]+$/,`${id} shows "${metal}" under its name`)
})
test('no two watches share a picker name',()=>{
 const taken=new Map()
 for(const {id,caption} of WATCHES){
  const key=caption.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  assert.ok(!taken.has(key),`${id} and ${taken.get(key)} are both called "${caption}": add the size to both, or what sets them apart`)
  taken.set(key,id)
 }
})
test('every watch has a builder, and every builder a watch',()=>{
 const listModels=(dir,prefix='')=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>
  e.isDirectory()?listModels(dir+'/'+e.name,prefix+e.name+'/'):e.name.endsWith('.ts')?[prefix+e.name]:[]
 )
 const built=listModels('src/watches/models').flatMap(file=>{
  const table=readFileSync('src/watches/models/'+file,'utf8').split('export const models:Models={')[1]
  return [...table.matchAll(/^ '([^']+)':/gm)].map(([,id])=>id+' '+file)
 })
 assert.deepEqual(built.sort(),WATCHES.map(w=>w.id+' '+w.model+'.ts').sort())
})
test('sizes lead to each other',()=>{
 const ids=list=>list.map(w=>w.id)
 const white=WATCHES.find(w=>w.id==='tissot-prx-40-white'),titanium=WATCHES.find(w=>w.id==='tissot-prx-38')
 assert.deepEqual(ids(sizesOf(white)),['tissot-prx-35-ice-blue','tissot-prx-38','tissot-prx-40-white'])
 assert.deepEqual(ids(sizesOf(titanium)),['tissot-prx-35-ice-blue','tissot-prx-38','tissot-prx-40-white'])
})
test('the size filter goes by the size in the name, ends included, and works with brand and search',()=>{
 const ids=(...filters)=>findWatches(...filters).map(w=>w.id)
 assert.equal(findWatches('').length,WATCHES.length)
 // Sold as 41 mm, measured at 39.6 mm.
 assert.ok(ids('','Rolex',[41,41]).includes('rolex-datejust-41'))
 assert.ok(!ids('','Rolex',[40,40]).includes('rolex-datejust-41'))
 // A rectangular case counts by its width.
 assert.ok(ids('','',[WIDTHS[0],22]).includes('cartier-tank-small'))
 assert.deepEqual(ids('tank francaise','Cartier',[21,21]),['cartier-tank-francaise'])
 assert.deepEqual(ids('datejust','Rolex',[36,36]),['rolex-datejust-36','rolex-datejust-36-smooth'])
 // Every watch can be found by the caption shown under its thumbnail.
 for(const w of WATCHES)assert.ok(ids(w.caption).includes(w.id),w.id+' not found by caption '+w.caption)
})
test('a saved watch that left the catalogue leads to its replacement',()=>{
 assert.equal(knownWatch('tissot-prx-38'),'tissot-prx-38')
 for(const id of ['tissot-prx-35','tissot-prx-35-white'])assert.equal(knownWatch(id),'tissot-prx-35-ice-blue')
 for(const id of ['tissot-prx-40','tissot-prx-40-ice-blue'])assert.equal(knownWatch(id),'tissot-prx-40-white')
 for(const id of ['no-such-watch','constructor','',undefined])assert.equal(knownWatch(id),undefined)
})
test('a left wrist only turns from the watch to the underside',()=>{
 const rest=-.16
 assert.equal(limitRoll(rest+.5,rest),rest)
 assert.equal(limitRoll(-1,rest),-1)
 assert.equal(limitRoll(-9,rest),PALM_UP)
 assert.equal(limitTilt(2),MAX_TILT)
 assert.equal(limitTilt(-2),-MAX_TILT)
})
test('the dial follows a drag in all four directions',()=>{
 const angle=.32,rest={roll:-.16,tilt:.08}
 const facing=({roll,tilt})=>new Vector3(0,0,1)
  .applyEuler(new Euler(rest.roll+roll,0,0))
  .applyEuler(new Euler(0,rest.tilt+tilt,angle,'ZYX'))
 for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const motion=facing(wristDelta(x*.25,y*.25,angle)).sub(facing(wristDelta(0,0,angle)))
  assert.ok(motion.x*x-motion.y*y>.2)
  assert.ok(Math.abs(motion.x*y+motion.y*x)<.05)
 }
})
test('wrist cross section preserves requested circumference',()=>{
 for(const cm of [13,17,22]){
 const {a,b}=radii(cm)
 let perimeter=0
 for(let i=0;i<4096;i++){
 const t=i*Math.PI/2048
 perimeter+=Math.hypot(a*Math.sin(t),b*Math.cos(t))*Math.PI/2048
 }
 assert.ok(Math.abs(perimeter-cm*10)<.01)
 }
})
test('every scene has a photo, thumbnail, and lighting group',()=>{
 assert.equal(presets[0].title,'Studio')
 const seen=new Set()
 for(const {title,image,light} of presets){
  assert.ok(['day','evening','night'].includes(light),title+' has invalid light: '+light)
  seen.add(light)
  if(image){
   assert.ok(existsSync('public/'+image),title+' has no photo')
   assert.ok(existsSync('public/scenes/'+image.replace(/\.\w+$/,'')+'.webp'),title+' has no thumbnail: run node scripts/scene-thumbnails.mjs')
  }
 }
 assert.equal(seen.size,3)
})

async function armSkin(female=true){
 const bytes=gunzipSync(readFileSync(female?'public/arm-female.bin':'public/arm.bin'))
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 return scene.getObjectByName('skin')
}

test('both hands follow wrist size without pinching the palm or stretching the watch seat',async()=>{
 for(const female of [true,false]){
  const {geometry}=await armSkin(female),fitted=fittable(geometry)
  geometry.computeBoundingBox()
  const base=defaultWristCm(female)
  const sizes=female?[12,base,20]:[13,base,22]
  const lengths=sizes.map(cm=>{
   const fit=new Fit(cm,female),{a,b}=radii(cm)
   fit.apply(geometry,fitted)
   const p=fitted.attributes.position
   let lo=Infinity,hi=-Infinity,tip=0
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    if(Math.abs(x)<1.5)assert.ok(Math.abs(Math.hypot(y/a,p.getZ(i)/b)-1)<.01)
    if(Math.abs(geometry.attributes.position.getX(i)-78)<2){
     lo=Math.min(lo,y)
     hi=Math.max(hi,y)
    }
    tip=Math.max(tip,x)
   }
   assert.ok(hi-lo>2*a*1.15,'palm too narrow for wrist')
   assert.ok(Math.abs(tip-fit.point(new Vector3(geometry.boundingBox.max.x,0,0)).x)<.1)
   return tip
  })
  assert.ok(lengths[0]<lengths[1] && lengths[1]<lengths[2])
 }
})

test('the female wrist tapers gradually beyond the bracelet',async()=>{
 const {geometry}=await armSkin(),p=geometry.attributes.position
 const edges=x=>{
  const ys=[]
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<1.75)ys.push(p.getY(i))
  return {thumb:Math.min(...ys),outer:Math.max(...ys)}
 }
 const width=x=>edges(x).outer-edges(x).thumb
 assert.ok(Math.abs(width(0)-59)<.1)
 // Total width alone hides a hollow on one side as the thumb fans out.
 for(let x=12;x<=60;x+=4){
  const {thumb,outer}=edges(x)
  assert.ok(outer>26.5 && thumb< -28.5,`inward pinch at ${x} mm`)
 }
 // The old shoulder lost nearly 3 mm of width in one 3 mm slice.
 for(let x=12;x<=30;x+=3)assert.ok(Math.abs(width(x)-width(x-3))<1.5,`wrist step at ${x} mm`)
})

test('polish is isolated to five nail plates bound to the last finger joints',async()=>{
 const {geometry,skeleton}=await armSkin()
 const {_nail,skinIndex,skinWeight}=geometry.attributes
 const fingers=new Set(),triangles=geometry.index.array
 for(let i=0;i<triangles.length;i+=3){
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
  const onPlate=_nail.getX(a)>0
  assert.equal(_nail.getX(b)>0,onPlate)
  assert.equal(_nail.getX(c)>0,onPlate)
  if(!onPlate)continue
  const joint=skinIndex.getX(a)
  for(const v of [a,b,c]){
   assert.equal(skinIndex.getX(v),joint)
   assert.equal(skinWeight.getX(v),1)
   assert.ok(_nail.getX(v)>=.5&&_nail.getX(v)<=1)
  }
  fingers.add(skeleton.bones[joint].name)
 }
 assert.deepEqual(fingers,new Set(['thumb','index-finger','middle-finger','ring-finger','pinky-finger'].map(f=>f+'-phalanx-distal')))
})
