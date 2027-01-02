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

export const b31Movement=once(()=>sharedStd({roughness:.38,metalness:.66,map:canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(768/13.6,768/13.6)
 const circle=(x:number,y:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 // Clean satin rhodium baseplate (no lower honeycomb).
 c.fillStyle='#8c8e94';c.fillRect(-14,-14,28,28)
 // Perlage confined strictly to the upper balance-wheel recess (y < -2.5).
 c.save()
 c.beginPath();c.rect(-14,-14,28,11.5);c.clip()
 c.fillStyle='#7c7e84';c.fillRect(-14,-14,28,11.5)
 for(let r=1.4;r<13.2;r+=1.35){
  const n=Math.max(8,Math.round(tau*r/1.35))
  for(let i=0;i<n;i++){
   const a=i*tau/n,px=Math.sin(a)*r,py=Math.cos(a)*r
   if(py>-2.2)continue
   c.strokeStyle='rgba(242,242,246,.34)';c.lineWidth=.17
   c.beginPath();c.arc(px,py,.72,0,tau);c.stroke()
  }
 }
 c.restore()
 // Brass gear train wheels peeking beneath bridges and through the lower rotor cutout.
 for(const [x,y,r] of [[5.2,-1.0,2.9],[1.4,5.6,3.2],[-4.8,2.8,2.5],[7.2,3.4,2.2]]){
  c.save();c.translate(x,y)
  for(let i=0;i<44;i++){c.fillStyle='#cfa85e';c.fillRect(-.075,r-.45,.15,.52);c.rotate(tau/44)}
  circle(0,0,r-.18,'#d9b56c');circle(0,0,r-.58,'#424248')
  for(let i=0;i<5;i++){c.fillStyle='#d9b56c';c.fillRect(-.14,0,.28,r-.35);c.rotate(tau/5)}
  circle(0,0,.72,'#d4d1c8');c.restore()
 }
 // Main rhodium bridges with crisp horizontal Geneva stripes (leaving upper 12h balance wheel open).
 const bridges=new Path2D('M-13.2 4.2L-13.2 -2.6Q-11.5 -5.8 -6.5 -5.6L-5.4 -3.6Q-3.2 -2.4 0 -2.4Q3.2 -2.4 5.4 -3.6L6.6 -5.8Q11.5 -5.8 13.2 -2.6L13.2 4.2Q10 11.5 0 11.8Q-10 11.5 -13.2 4.2Z')
 c.save();c.clip(bridges)
 for(let y=-14;y<14;y+=1.75){
  const g=c.createLinearGradient(0,y,0,y+1.75)
  g.addColorStop(0,'#9c9da3');g.addColorStop(.52,'#f2f2f5');g.addColorStop(1,'#b5b6bc')
  c.fillStyle=g;c.fillRect(-14,y,28,1.78)
 }
 c.restore()
 c.strokeStyle='#5a5b62';c.lineWidth=.20;c.stroke(bridges)
 // Large golden free-sprung balance wheel (~8.2 mm OD) at 12h (top of back view).
 const bx=0,by=-7.85
 circle(bx,by,4.25,'#424349')
 c.strokeStyle='#dcb462';c.lineWidth=.64;c.beginPath();c.arc(bx,by,3.85,0,tau);c.stroke()
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+.35
  circle(bx+Math.cos(a)*3.35,by+Math.sin(a)*3.35,.32,'#f0d088')
 }
 c.strokeStyle='#dcb462';c.lineWidth=.38
 c.beginPath();c.moveTo(bx-3.8,by);c.lineTo(bx+3.8,by);c.stroke()
 // Blued hairspring coil.
 c.strokeStyle='#5d76a0';c.lineWidth=.10
 c.beginPath()
 for(let t=0;t<30;t+=.2){
  const rr=.52+t*.075
  const px=bx+Math.cos(t)*rr,py=by+Math.sin(t)*rr
  if(t===0)c.moveTo(px,py);else c.lineTo(px,py)
 }
 c.stroke()
 // Asymmetric sculpted balance bridge coming from the left side over the balance center.
 c.fillStyle='#dadbe0';c.strokeStyle='#606168';c.lineWidth=.16
 c.beginPath();c.moveTo(-7.8,-8.8);c.lineTo(-2.4,-8.6);c.lineTo(0,-9.0);c.lineTo(2.4,-8.2);c.lineTo(2.4,-7.4);c.lineTo(0,-6.6);c.lineTo(-2.2,-7.1);c.lineTo(-7.8,-6.9);c.closePath()
 c.fill();c.stroke()
 // Shock setting ruby at balance center.
 circle(bx,by,1.02,'#cfa85a');circle(bx,by,.58,'#a82470');circle(bx-.15,by-.15,.18,'#f8a0e2')
 // Jewel bearings & bridge screws.
 for(const [x,y] of [[-7.2,-.8],[6.8,-1.2],[4.6,3.8],[-4.8,4.2],[8.5,1.8],[-8.2,2.4]]){
  circle(x,y,.76,'#a4a3a8');circle(x,y,.48,'#a0226a');circle(x-.13,y-.13,.15,'#f69ee2')
 }
 for(const [x,y] of [[-9.8,-3.2],[9.8,-3.2],[-6.0,-7.8],[6.2,-6.8],[-9.2,4.4],[9.2,4.4],[0,6.8]]){
  circle(x,y,.68,'#424248');circle(x,y,.56,'#e4e4e8')
  c.strokeStyle='#2e2e34';c.lineWidth=.14;c.beginPath();c.moveTo(x-.45,y-.12);c.lineTo(x+.45,y+.12);c.stroke()
 }
 // Movement markings subtly engraved on bridges.
 c.fillStyle='#a88b48';c.font='600 .78px Arial';c.textAlign='center'
 c.save();c.translate(9.0,-.4);c.rotate(Math.PI/2);c.fillText('TWENTY-SIX (26) JEWELS',0,0);c.restore()
 c.save();c.translate(-9.0,-.4);c.rotate(-Math.PI/2);c.fillText('B31 · SWISS',0,0);c.restore()
})}))
