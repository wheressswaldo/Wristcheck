import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {radii} from '../src/fit.ts'
import {Euler,Vector3,Group,PerspectiveCamera} from 'three'
import {wristAngle,wristDelta,centerDial} from '../src/rotation.ts'
import {WATCHES,brands,typesForBrand,watchesFor} from '../src/catalog.ts'
test('catalog organizes watches by brand -> type -> watch',()=>{
 assert.deepEqual(brands(),['Rolex','Tissot','Cartier','Omega','Tudor','Audemars Piguet','Grand Seiko','Patek Philippe'])
 assert.deepEqual(typesForBrand('Rolex'),['Diver','Dress','GMT','Chronograph'])
 assert.deepEqual(typesForBrand('Tissot'),['Sport'])
 assert.deepEqual(typesForBrand('Cartier'),['Dress','Sport'])
 assert.deepEqual(typesForBrand('Omega'),['Chronograph'])
 assert.deepEqual(typesForBrand('Tudor'),['Diver'])
 assert.deepEqual(typesForBrand('Audemars Piguet'),['Sport'])
 assert.deepEqual(typesForBrand('Grand Seiko'),['Dress','Sport'])
 assert.deepEqual(typesForBrand('Patek Philippe'),['Dress'])
 assert.equal(watchesFor('Patek Philippe','Dress')[0].reference,'6119R-001')
 assert.equal(WATCHES.length,31)
 assert.deepEqual(watchesFor('Rolex','Dress').map(w=>w.reference),[
  '126234-0051','126334-0002','126200-0002','126300-0011','128238-0008','228235-0025'
 ])
 assert.deepEqual(watchesFor('Rolex','GMT').map(w=>[w.reference,w.label.split(' ').at(-1)]),[
  ['126710BLNR','Oyster'],['126710BLRO','Jubilee'],
  ['126711CHNR','Oyster'],['126710GRNR','Jubilee']
 ])
 assert.deepEqual(watchesFor('Rolex','Chronograph').map(w=>w.reference),['126500LN','126500LN-0002','126506-0001'])
 const ids=new Set()
 for(const w of WATCHES){
  assert.ok(!ids.has(w.id),'duplicate watch id: '+w.id)
  ids.add(w.id)
  for(const field of ['brand','type','name','label','reference','size','material']){
   assert.ok(typeof w[field]==='string'&&w[field].trim().length>0,w.id+' missing '+field)
  }
  assert.ok(w.pinionHeight>5 && w.pinionHeight<14)
  assert.ok(w.beatRate===null || w.beatRate==='continuous' || w.beatRate===21600 || w.beatRate===28800)
 }
 const thumbs=readdirSync('public/watches').filter(f=>f.endsWith('.webp')).sort()
 assert.deepEqual(thumbs,WATCHES.map(w=>w.id+'.webp').sort())
})
test('dial projects to viewport centre through rotation, aspect and zoom changes',()=>{
 const arm=new Group()
 for(const height of [11.08,9.8,10.05])for(const aspect of [.46,1.6,2.3])for(const z of [100,600,1400]){
  const camera=new PerspectiveCamera(27,aspect,1,4000)
  camera.position.z=z
  camera.updateMatrixWorld()
  for(const roll of [-1.37,.12,1.37]){
   arm.rotation.set(roll,.57,.81,'ZXY')
   centerDial(arm,height)
   const projected=arm.localToWorld(new Vector3(0,0,height)).project(camera)
   assert.ok(Math.hypot(projected.x,projected.y)<1e-10)
  }
 }
})
test('dial follows all four screen directions from the initial pose',()=>{
 const normal=({roll,tilt})=>new Vector3(0,0,1).applyEuler(new Euler(-.16+roll,-.1+tilt,wristAngle,'ZXY'))
 for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const motion=normal(wristDelta(x*.25,y*.25)).sub(normal(wristDelta(0,0)))
  assert.ok(motion.x*x-motion.y*y>.22)
  assert.ok(Math.abs(motion.x*y+motion.y*x)<.02)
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
