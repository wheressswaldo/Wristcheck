import {canvasTex,once,sharedStd} from '../materials.ts'
import {tau} from '../geometry.ts'

export const b01Movement=once(()=>sharedStd({roughness:.46,metalness:.56,map:canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(768/14,768/14)
 c.fillStyle='#57575a';c.fillRect(-14,-14,28,28)
 const circle=(x:number,y:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 for(const [x,y,r] of [[-5,7.5,4.5],[6,6.2,3.6],[1,-7,3.2],[-8,-2,3.1],[8,-3,2.1]]){
  c.save();c.translate(x,y)
  for(let i=0;i<56;i++){
   c.fillStyle='#caa461';c.fillRect(-.084,r-.55,.17,.65);c.rotate(tau/56)
  }
  circle(0,0,r-.15,'#d2ae65');circle(0,0,r-.59,'#29282a')
  for(let i=0;i<5;i++){c.fillStyle='#d2ae65';c.fillRect(-.15,0,.3,r-.4);c.rotate(tau/5)}
  circle(0,0,.82,'#cbc7bc');c.restore()
 }
 const bridge=new Path2D('M-12 4Q-10 11 -5 10L-3 8Q-1 4 4 4L9 1Q12 -5 9 -8L6 -10Q7 -5 4 -4L-1 -2Q-4 -5 -8 -7Q-11 -8 -12 -4L-7 1Z')
 c.save();c.clip(bridge);c.rotate(-.69)
 for(let x=-20;x<20;x+=1.96){
  const g=c.createLinearGradient(x,0,x+1.96,0);g.addColorStop(0,'#67676a');g.addColorStop(.72,'#efefec');g.addColorStop(1,'#a6a6a7')
  c.fillStyle=g;c.fillRect(x,-19,2,38)
 }
 c.restore()
 for(const [x,y] of [[-8,6],[3,2],[8,-6],[5,-4],[-4,5],[-6,-3]]){
  circle(x,y,.83,'#838085');circle(x,y,.59,'#63205b');circle(x-.15,y-.16,.19,'#f59edc')
 }
 for(let i=0;i<11;i++){
  circle(0,11.78,.91,'#343335');circle(0,11.78,.79,'#dad9d7')
  c.fillStyle='#252529';c.fillRect(-.8,11.66,1.6,.17);c.rotate(tau/11)
 }
})}))
