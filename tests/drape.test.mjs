import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Drape,Wall} from '../src/watches/drape.ts'

const FRAME=1/60,FASTEST=600
/** Two halves of links that hang from a dial, joined at the bottom. */
function loop(){
 const drape=new Drape(),ends=[1,-1].map(side=>{
  let last=drape.add(side*18,0,0,true)
  for(let k=1;k<=12;k++){
   const next=drape.add(side*18,-6*k,1.9,k===1)
   if(k>1)drape.rod(last,next)
   last=next
  }
  return last
 })
 drape.rod(...ends)
 return drape
}
/** The highest speed of any point over some frames. */
function run(drape,frames,wall,shift=[0,0]){
 let most=0
 for(let i=0;i<frames;i++){
  const y=[...drape.y],z=[...drape.z]
  drape.move({seconds:FRAME,turn:0,shift,fall:[0,-9800],wall,follow:0,holds:[]})
  drape.y.forEach((v,k)=>{most=Math.max(most,Math.hypot(v-y[k],drape.z[k]-z[k])/FRAME)})
 }
 return most
}
test('a band hangs still once it has settled',()=>{
 const drape=loop()
 run(drape,180,null)
 assert.ok(run(drape,30,null)<5)
})
test('a band never shoots away from a hand that comes up under it',()=>{
 // The ring starts right across the band, which is what once threw it over the fingers.
 for(const [y,z,r] of [[0,-28,20],[12,-40,20],[-14,-60,24],[0,-70,30]]){
  const drape=loop()
  run(drape,120,null)
  const speed=run(drape,30,new Wall(y,z,Array(48).fill(r)))
  assert.ok(speed<FASTEST,`${speed.toFixed(0)} mm/s from a ring at ${y}, ${z}`)
 }
})
