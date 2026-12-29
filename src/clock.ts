// What time the hands show: ten past ten, as in every watch photo, or the time where the viewer is.
// One clock turns the hands of every watch and sets every screen, so the next watch carries on from the same second.

/** The names of the parts that turn. Not every watch has them all. */
export const HANDS=['hour-hand','minute-hand','seconds-hand','gmt-hand','day-hand','date-hand'] as const
export type HandName=typeof HANDS[number]

const TAU=2*Math.PI,HALF_DAY=43200,DAY=86400
/** Ten past ten, in seconds since midnight, and where its seconds hand starts out: clear of the date and the lettering on most dials. */
const POSED=(10*60+10)*60,FIRST=37
/** The day that screens show at ten past ten, a Sunday as in Casio's photos. */
const POSED_DAY=new Date(2024,5,30)
/** What a digital watch reads. */
export interface Reading {/** From 0 to 23. */hours:number;minutes:number;seconds:number;day:Date;/** How far date and weekday wheels are on their way from the maker's picture, 0, to `today`, 1. */turn:number;today:Date}
/** What it reads at first, for thumbnails and photos. */
export const POSED_READING:Reading={hours:10,minutes:10,seconds:FIRST,day:POSED_DAY,turn:0,today:POSED_DAY}
const mod=(a:number,b:number)=>((a%b)+b)%b
/** The same place on a circle of `b`, from -b/2 to b/2. */
const nearest=(a:number,b:number)=>mod(a+b/2,b)-b/2
const ease=(t:number)=>t*t*t*(t*(t*6-15)+10)

/** Seconds since midnight on the viewer's own clock. */
export function secondsToday(time:number){
 const at=new Date(time)
 return (at.getHours()*60+at.getMinutes())*60+at.getSeconds()+at.getMilliseconds()/1000
}

/** Date 1 sits at noon on a 31-day chapter ring. */
export function pointerAngle(base:number,{today,turn}:Pick<Reading,'today'|'turn'>){
 return base+turn*nearest(-(today.getDate()-1)*TAU/31-base,TAU)
}

export class Clock {
 /** Milliseconds that the device's clock is behind the exact time. */
 offset=0
 /** Whether the hands show the viewer's time, or are on their way there. */
 local=false
 private read:()=>number
 private since:number
 /** The way between the two times, from 0 (posed) to 1 (local). */
 private from=0
 private start=0
 private length=0
 /** Whole turns that the hands make on the way, fixed when they set off. */
 private halfDays=0
 private lag=0

 constructor(now:number,read=()=>Date.now()){
  this.since=now
  this.read=read
 }
 private today(){return secondsToday(this.read()+this.offset)}
 /** Seconds that the posed watch has run. */
 private posed(now:number){return FIRST+(now-this.since)/1000}
 private share(now:number){
  const to=Number(this.local)
  if(!this.turning(now))return to
  const t=Math.max(0,(now-this.start)/this.length)
  return this.from+(to-this.from)*ease(t)
 }
 /** Whether the hands are on their way to the other time. */
 turning(now:number){return now<this.start+this.length}

 /** Show the viewer's time or ten past ten. With `turn` the hands wind there, the hour hand geared to the minute hand. */
 set(local:boolean,now:number,turn:boolean){
  if(local===this.local)return
  const from=this.share(now)
  if(from===0||from===1){
   const today=this.today()
   // The short way round is six hours at most.
   this.halfDays=Math.round((today-POSED)/HALF_DAY)
   // The seconds hand makes one more turn than it needs, so there is something to see at ten past ten too.
   this.lag=mod(today-this.posed(now),60)+60
  }
  const hours=Math.abs(this.today()-POSED-this.halfDays*HALF_DAY)/3600
  this.local=local
  this.from=from
  this.start=now
  this.length=turn?(1500+300*hours)*Math.abs(Number(local)-from):0
 }

 /** Where a hand stands, in radians. A weekday hand moves on by `step` each day after Sunday. `base` is its place at ten past ten, and `rate` the beats of the watch per hour. */
 angle(name:HandName,base:number,rate:number|'continuous'|null,now:number,step=0){
  const share=this.share(now),still=share===0||share===1
  if(name==='seconds-hand'){
   const posed=this.posed(now),at=share===1?this.today():posed+share*this.lag
   const beats=typeof rate==='number'&&still?rate/3600:0
   return -mod(beats?Math.floor(at*beats+1e-6)/beats:at,60)/60*TAU
  }
  if(!share)return base
  if(name==='date-hand')return pointerAngle(base,{today:new Date(this.read()+this.offset),turn:share})
  if(name==='day-hand')return base-share*step*new Date(this.read()+this.offset).getDay()
  // Once a second is often enough for these. It moves the tip of a minute hand by a fortieth of a millimeter.
  const today=still?Math.floor(this.today()):this.today()
  // The 24-hour hand is set by itself. It shows the same time as the others.
  if(name==='gmt-hand')return base+share*nearest(-today/DAY*TAU-base,TAU)
  const turn=name==='hour-hand'?HALF_DAY:3600,way=-(today-POSED-this.halfDays*HALF_DAY)/turn*TAU
  // In photos the hands stand a little off ten past ten.
  return base+share*(way+nearest(-today/turn*TAU-base-way,TAU))
 }

 /** What a screen reads. Between the two times the digits run through the minutes, as when a button is held to set them. */
 reading(now:number):Reading{
  const share=this.share(now),posed=this.posed(now),date=new Date(this.read()+this.offset),day=share<.5?POSED_DAY:date
  if(!share)return {...POSED_READING,seconds:Math.floor(mod(posed,60))}
  const today=this.today(),seconds=Math.floor(share===1?mod(today,60):mod(posed+share*this.lag,60))
  // The digits take the short way round, as the hands do. Morning turns into afternoon halfway.
  const time=share===1?today:mod(POSED+share*(today-POSED-this.halfDays*HALF_DAY)+(share<.5?0:this.halfDays*HALF_DAY),DAY)
  return {hours:Math.floor(time/3600),minutes:Math.floor(time/60)%60,seconds,day,turn:share,today:date}
 }
}
