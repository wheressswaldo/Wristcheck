// Keeps movement smooth. It watches how many pictures the graphics card really
// finishes, and draws moving pictures with fewer pixels when it falls behind.
// A wrist at rest is always drawn in full.

/** Share of the full width and height for moving pictures. */
const SHARES=[1,.85,.72,.6,.5]
/** Milliseconds for one picture at 60 a second. */
const GOAL=1000/60
/** Pictures to time before judging, and how many may wait for the card at once. */
const SAMPLE=12,WAITING=3
/** How long to trust a finding before trying again, in ms. */
const PATIENCE=45000
const KEY='wristcheck-pace'

export class Pace {
 private gl:WebGL2RenderingContext
 private level:number
 /** The coarsest level that still looks right in this window. */
 private last=SHARES.length-1
 private sent:{sync:WebGLSync;at:number;run:number}[]=[]
 /** Counts movements, so that pictures of an earlier one are left out. */
 private run=0
 private from=0
 private done=0
 private smooth=0
 private stayUp=0
 private stayDown=0
 private before:{level:number;time:number}|null=null

 constructor(gl:WebGL2RenderingContext){
  this.gl=gl
  // Phones have many small pixels and warm up quickly, so they start lower.
  let level=matchMedia('(pointer:coarse)').matches?2:0
  try{level=Number(localStorage.getItem(KEY)??level)}catch{/* Private windows may refuse. */}
  this.level=SHARES[level]?level:0
 }
 get share(){return SHARES[this.level]}
 /** Never go below this share of the full size. */
 limit(share:number){
  this.last=Math.max(0,SHARES.filter(s=>s>=share-1e-6).length-1)
  this.level=Math.min(this.level,this.last)
  this.idle()
 }
 /** Whether the card can take another picture. Pictures that pile up would show old movements late. */
 ready(now:number){
  const {gl,sent}=this
  while(sent.length&&(gl.getSyncParameter(sent[0].sync,gl.SYNC_STATUS)===gl.SIGNALED||now-sent[0].at>500)){
   const {sync,run}=sent.shift()!
   gl.deleteSync(sync)
   if(run!==this.run)continue
   if(this.from)this.done++
   else this.from=now
  }
  if(this.done>=SAMPLE)this.judge(now)
  return sent.length<WAITING
 }
 /** Call after every moving picture. */
 drew(now:number){
  const {gl,run}=this,sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(sync)this.sent.push({sync,at:now,run})
  gl.flush()
 }
 /** Movement paused, so the time until the next picture says nothing. */
 idle(){
  this.run++
  this.from=this.done=0
 }
 /** A movement begins. After a long smooth time, try a finer picture. */
 start(now:number){
  this.idle()
  if(this.smooth<10||!this.level||now<this.stayDown)return
  this.move(this.level-1)
 }
 private judge(now:number){
  const time=(now-this.from)/this.done,{before,level}=this
  this.idle()
  this.before=null
  if(before&&time>before.time*.9){
   // Fewer pixels did not help, so something else sets the speed.
   this.stayUp=now+PATIENCE
   this.move(before.level)
  }else if(time<GOAL*1.12)this.smooth++
  else if(level<this.last&&now>this.stayUp){
   const enough=SHARES.findIndex((s,i)=>i>level&&s*s<=SHARES[level]**2*GOAL/time)
   this.before={level,time}
   this.stayDown=now+PATIENCE
   this.move(enough<0?this.last:Math.min(enough,this.last))
  }
 }
 private move(level:number){
  this.level=level
  this.smooth=0
  try{localStorage.setItem(KEY,String(level))}catch{/* Private windows may refuse. */}
 }
}
