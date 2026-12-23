import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.matchMedia=()=>({matches:globalThis.touch})
globalThis.localStorage={store:{},getItem(k){return this.store[k]??null},setItem(k,v){this.store[k]=v}}
const {Pace}=await import('../src/pace.ts')

/** A graphics card that needs `cost` ms for a full picture and `fixed` ms whatever its size, on a 60 Hz screen. */
function play({touch=false,cost,fixed=0,seconds=12,limit=.5,moves=1}){
 globalThis.touch=touch
 localStorage.store={}
 let now=1000,free=0
 const gl={
  SIGNALED:1,
  fenceSync(){free=Math.max(free,now)+fixed+cost*pace.share**2;return {done:free}},
  getSyncParameter:sync=>sync.done<=now?1:0,deleteSync(){},flush(){}
 }
 const pace=new Pace(gl),drawn=[]
 pace.limit(limit)
 for(let move=0;move<moves;move++){
  pace.start(now)
  for(const end=now+seconds*1000;now<end;now+=1000/60)if(pace.ready(now)){drawn.push(now);pace.drew(now)}
  pace.idle()
  now+=1000
 }
 const end=drawn.at(-1),last=drawn.filter(t=>t>end-2000)
 return {share:pace.share,fps:(last.length-1)/(end-last[0])*1000,delay:Math.max(0,free-end)}
}

test('a fast card keeps every pixel',()=>{
 const {share,fps}=play({cost:9})
 assert.equal(share,1)
 assert.ok(fps>58)
})
test('a card that is too slow gets fewer pixels until it keeps up',()=>{
 for(const cost of [22,30,45]){
  const {share,fps}=play({cost})
  assert.ok(share<1&&fps>54,`${cost}: ${share} ${fps}`)
 }
})
test('pixels are only given up where that helps',()=>{
 const {share,fps}=play({cost:1,fixed:30})
 assert.equal(share,1)
 assert.ok(fps>30)
})
test('pictures never pile up',()=>assert.ok(play({cost:200}).delay<200))
test('it never goes below the limit',()=>assert.equal(play({cost:200,limit:.72}).share,.72))
test('a quick phone works its way up from a low start',()=>{
 assert.equal(play({touch:true,cost:8}).share,.72)
 assert.equal(play({touch:true,cost:8,seconds:4,moves:6}).share,1)
})
