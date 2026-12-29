import assert from 'node:assert/strict'
import test from 'node:test'
import {wheelAt} from '../src/watches/calendar.ts'
import {Clock,HANDS,POSED_READING,secondsToday} from '../src/clock.ts'
import {correction,narrow,untilChange} from '../src/time.ts'

const TAU=2*Math.PI
/** A clock whose device says it is this time of day at 0 ms. */
function clockAt(...time){
 const start=new Date(2026,5,1,...time).getTime(),at={now:0}
 return {clock:new Clock(0,()=>start+at.now),at}
}
/** How far a hand is past 12, as a share of a full turn. */
const turn=(clock,name,now,base=0,rate=null)=>(((-clock.angle(name,base,rate,now)/TAU)%1)+1)%1
const close=(a,b,most=1e-4)=>assert.ok(Math.abs((a-b+1.5)%1-.5)<most,`${a} is not ${b}`)

test('the Vostok 2416B takes eleven steps in two seconds',()=>{
 const {clock,at}=clockAt(12,0,0)
 clock.set(true,0,false)
 for(let n=0;n<=11;n++){
  at.now=Math.ceil(n*2000/11)
  close(turn(clock,'seconds-hand',at.now,0,19800),n/330)
 }
})
test('the hands show the local time',()=>{
 const {clock}=clockAt(18,22,30)
 clock.set(true,0,false)
 close(turn(clock,'hour-hand',0,.96),(6+22.5/60)/12)
 close(turn(clock,'minute-hand',0,-1.05),22.5/60)
 close(turn(clock,'seconds-hand',0,2.4),.5)
 close(turn(clock,'gmt-hand',0,-2.4),(18+22.5/60)/24)
})
test('without it they stay as in the photos, and only the seconds run',()=>{
 const {clock}=clockAt(18,22,30)
 for(const name of ['hour-hand','minute-hand','gmt-hand'])assert.equal(clock.angle(name,.7,28800,5000),.7)
 close(turn(clock,'seconds-hand',5000)-turn(clock,'seconds-hand',0),5/60)
})
test('watches of any beat show the same second',()=>{
 for(const local of [false,true]){
  const {clock,at}=clockAt(9,0,12,340)
  clock.set(local,0,false)
  for(at.now=0;at.now<61000;at.now+=977){
   const exact=turn(clock,'seconds-hand',at.now,1,'continuous')
   for(const rate of [21600,28800])close(turn(clock,'seconds-hand',at.now,-1,rate),exact,1/60/5.9)
  }
 }
})
test('a weekday hand points to Sunday at ten past ten, and to today in local time',()=>{
 const thursday=new Date(2026,11,24,9).getTime(),clock=new Clock(0,()=>thursday),step=TAU/15
 assert.equal(clock.angle('day-hand',-.3,3600,0,step),-.3)
 clock.set(true,0,false)
 close(clock.angle('day-hand',-.3,3600,0,step),-.3-4*step)
})

test('the hands wind there and back without a jump, and turn around on the way',()=>{
 for(const time of [[0,0,1],[4,11],[10,10,20],[16,9],[23,59,50]]){
  const {clock,at}=clockAt(...time),before={}
  const step=()=>{
   for(const name of HANDS){
    const next=turn(clock,name,at.now,.5)
    if(name in before)close(next,before[name],.12)
    before[name]=next
   }
   at.now+=16
  }
  const run=ms=>{for(const end=at.now+ms;at.now<end;)step()}
  run(100)
  clock.set(true,at.now,true); run(5000)
  assert.ok(!clock.turning(at.now))
  clock.set(false,at.now,true); run(600)
  clock.set(true,at.now,true); run(300)
  clock.set(false,at.now,true); run(5000)
  close(turn(clock,'minute-hand',at.now,.5),-.5/TAU)
 }
})
test('the hour hand is geared to the minute hand while they wind',()=>{
 const {clock,at}=clockAt(14,40)
 clock.set(true,0,true)
 // Exactly ten past ten.
 const angles=()=>[clock.angle('hour-hand',-61/72*TAU,null,at.now),clock.angle('minute-hand',-TAU/6,null,at.now)]
 at.now=1000
 const a=angles()
 at.now=1500
 const b=angles()
 assert.ok(Math.abs((b[1]-a[1])/(b[0]-a[0])-12)<.3)
})
test('a few answers in whole seconds find how far a clock is off',()=>{
 for(const off of [0,37,-4200,951,86400000]){
  let now=1.7e12+123,range=[-Infinity,Infinity]
  for(let i=0;i<6;i++){
   if(i)now+=untilChange(range,now,30)
   const sent=now,stamp=Math.floor((now+25+off)/1000)*1000
   now+=60
   range=narrow(range,stamp,sent,now)
  }
  assert.ok(range[0]<=off&&range[1]>=off)
  assert.ok(Math.abs(correction(range)-off)<100,`${off}: ${range}`)
 }
 assert.equal(correction([-80,40]),0)
})
test('midnight is zero',()=>assert.equal(secondsToday(new Date(2026,0,2).getTime()),0))

test('a screen reads ten past ten, runs to the time of the viewer and stays there',()=>{
 const {clock,at}=clockAt(22,58,30),read=()=>{const {hours,minutes,seconds}=clock.reading(at.now);return [hours,minutes,seconds]}
 assert.deepEqual(clock.reading(0),POSED_READING)
 at.now=30000
 assert.deepEqual(read(),[10,10,7])
 clock.set(true,at.now,true)
 let before=read()
 while(clock.turning(at.now)){
  at.now+=16
  const now=read(),step=((now[0]-before[0])*60+now[1]-before[1]+360*3)%720-360
  assert.ok(step>=0&&step<12,'the digits jump by '+step+' minutes')
  before=now
 }
 assert.deepEqual(read(),[22,58,Math.floor(30+at.now/1000)%60].map((v,i)=>i===1?58+Math.floor((30+at.now/1000)/60):v))
 clock.set(false,at.now,false)
 assert.deepEqual(read().slice(0,2),[10,10])
})

test('date and weekday wheels go the short way to today, place by place, and back',()=>{
 for(const [day,date,weekday] of [[28,28,1],[1,28,1],[31,1,0],[14,6,6]]){
  const today=new Date(2026,11,day)
  for(const [wheel,posed,places,from,to] of [['date',date,31,date-1,day-1],['weekday',weekday,7,weekday,today.getDay()]]){
   const at=turn=>wheelAt(wheel,posed,{turn,today})
   assert.equal(at(0),from)
   assert.equal(at(1),to)
   let before=from,way=0
   for(let i=1;i<=4000;i++){
    const now=at(i/4000),step=((now-before+1.5*places)%places)-places/2
    assert.ok(Math.abs(step)<=.5,`${wheel} jumps by ${step}`)
    way+=step
    before=now
   }
   assert.ok(Math.abs(way)<=places/2+.01)
  }
 }
})

test('pointer date starts at the photo date and follows local midnight',()=>{
 let at=new Date(2026,0,31,23,59,59).getTime()
 const clock=new Clock(0,()=>at),date=()=>turn(clock,'date-hand',0,-11*TAU/31)
 close(date(),11/31)
 clock.set(true,0,false)
 close(date(),30/31)
 at+=1000
 close(date(),0)
 clock.set(false,0,false)
 close(date(),11/31)
})
