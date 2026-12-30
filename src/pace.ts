// Keeps movement smooth. It watches how many pictures the graphics card really
// finishes. Where pictures have more pixels than the screen, it leaves out the
// extra ones when the card falls behind. It never goes below the screen's own
// pixels: a moving watch has to stay sharp, so then the frame rate gives way.
// A wrist at rest is always drawn in full.

/** Milliseconds for one picture at 60 a second. */
const GOAL=1000/60
/** Pictures to time before judging, and how many may wait for the card at once. */
const SAMPLE=12,WAITING=3
/** How long to trust a finding before trying again, in ms. */
const PATIENCE=45000
const KEY='wristchecker-pace'

export class Pace {
 private gl:WebGL2RenderingContext
 /** Whether moving pictures leave out the extra pixels. */
 private lean:boolean
 /** The share of the full width and height that fills every pixel of the screen. */
 private least=1
 private sent:{sync:WebGLSync;at:number;run:number}[]=[]
 /** Counts movements, so that pictures of an earlier one are left out. */
 private run=0
 private from=0
 private done=0
 private smooth=0
 private stayUp=0
 private stayDown=0
 /** Time for one picture before the extra pixels were left out, until it is known whether that helped. */
 private before=0

 constructor(gl:WebGL2RenderingContext){
  this.gl=gl
  // Phones have many small pixels and warm up quickly, so they start lower.
  let lean=matchMedia('(pointer:coarse)').matches
  try{lean=Boolean(Number(localStorage.getItem(KEY)??lean))}catch{/* Private windows may refuse. */}
  this.lean=lean
 }
 /** Share of the full width and height for moving pictures. */
 get share(){return this.lean?this.least:1}
 /** Set the share that matches the screen pixel for pixel. Nothing is drawn with less. */
 limit(share:number){
  this.least=Math.min(1,share)
  this.before=0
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
  if(this.smooth<10||!this.lean||now<this.stayDown)return
  this.move(false)
 }
 private judge(now:number){
  const time=(now-this.from)/this.done,{before}=this
  this.idle()
  this.before=0
  if(before&&time>before*.9){
   // Fewer pixels did not help, so something else sets the speed.
   this.stayUp=now+PATIENCE
   this.move(false)
  }else if(time<GOAL*1.12)this.smooth++
  else if(!this.lean&&this.least<1&&now>this.stayUp){
   this.before=time
   this.stayDown=now+PATIENCE
   this.move(true)
  }
 }
 private move(lean:boolean){
  this.lean=lean
  this.smooth=0
  try{localStorage.setItem(KEY,String(Number(lean)))}catch{/* Private windows may refuse. */}
 }
}
