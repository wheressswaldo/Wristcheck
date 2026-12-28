import {tau} from '../geometry.ts'

/** Main plate, ratchet wheel, bridge and balance of Seiko's 4R36 and 6R35, on a disc of 13.4 mm. */
export function movementPlate(c:CanvasRenderingContext2D){
 const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 disc(0,0,13.4,'#c2c4c6');disc(0,0,11.75,'#5e6063')
 // Ratchet wheel, train bridge and balance.
 c.fillStyle='#b9babc'
 for(let i=0;i<60;i++){c.save();c.translate(-5.2,-5.4);c.rotate(i*tau/60);c.fillRect(-.12,-4.75,.24,.5);c.restore()}
 disc(-5.2,-5.4,4.4,'#a7a9ab');disc(-5.2,-5.4,1.7,'#2c2d30');disc(-5.2,-5.4,1,'#c9cacb')
 c.fillStyle='#c3c4c5';c.strokeStyle='#4b4c4e';c.lineWidth=.14
 const bridge=new Path2D('M-1.6 -2.5L-3.4 -8.6Q-3.4 -10.6 -1 -11.2L2.2 -11.4Q3.6 -10 2.6 -8.4L3.2 -2.5Z');c.fill(bridge);c.stroke(bridge)
 disc(6.4,-3.7,3.5,'#3a3b3d');c.lineWidth=.5;c.strokeStyle='#d8c58c';c.beginPath();c.arc(6.4,-3.7,2.9,0,tau);c.stroke()
 c.lineWidth=.3;c.beginPath();c.moveTo(3.6,-3.7);c.lineTo(9.2,-3.7);c.stroke();disc(6.4,-3.7,.7,'#c9cacb');disc(6.4,-3.7,.25,'#c01f4e')
 for(const [x,y] of [[-.9,-9.6],[1.4,-8.9],[-9.6,-1.2],[-1.8,-3.4]]){disc(x,y,.72,'#dcdddd');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#3c3d3f';c.fillRect(-.62,-.1,1.24,.2);c.restore()}
}
