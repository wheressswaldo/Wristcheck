// The exact time, from the server that the site comes from. Its clock follows atomic time.
// Every answer says when it was sent, though only in whole seconds. By asking around
// the moment that a second changes, a few answers find the time to a few hundredths.

/** The least and the most that a clock can be behind, in ms. */
export type Range=readonly [number,number]
const ANYTHING:Range=[-Infinity,Infinity]
/** Six answers halve a second down to the time that an answer takes. */
const ASKS=6

/** What an answer that was stamped in the second `stamp`, somewhere between `sent` and `got`, leaves of a range. */
export const narrow=([low,high]:Range,stamp:number,sent:number,got:number):Range=>[Math.max(low,stamp-got),Math.min(high,stamp+1000-sent)]
/** How far to correct a clock. One that may well be right is left alone. */
export const correction=([low,high]:Range)=>low<=0&&high>=0?0:(low+high)/2
/** How long to wait so that a question arrives as a second changes, if the clock is behind by the middle of the range. */
export function untilChange([low,high]:Range,now:number,travel:number){
 const time=now+(low+high)/2+travel
 return Math.ceil(time/1000)*1000-time
}

/** Find out how many ms this device's clock is behind the exact time. `tell` hears it after each answer. */
export async function findOffset(tell:(offset:number)=>void){
 let range=ANYTHING,travel=0
 for(let i=0;i<ASKS;i++){
  if(i)await new Promise(done=>setTimeout(done,untilChange(range,Date.now(),travel)))
  const sent=Date.now(),answer=await fetch('./',{method:'HEAD',cache:'no-store'}),got=Date.now()
  const stamp=Date.parse(answer.headers.get('date')??'')
  if(!stamp)return
  range=narrow(range,stamp,sent,got)
  // The clock was changed on the way.
  if(range[0]>range[1])return
  travel=(got-sent)/2
  tell(correction(range))
 }
}
