import {canvasTex} from './materials.ts'

/** Visit every raised square of a tapisserie dial. */
export function eachSquare(step:number,limit:number,visit:(x:number,y:number)=>void,shift=0){
 const reach=Math.ceil(limit/step)
 // With a shift of a half, the hands turn over the crossing of two grooves.
 for(let i=-reach-shift;i<=reach;i++)for(let j=-reach-shift;j<=reach;j++)
  if(Math.hypot(i,j)*step<=limit)visit(i*step,j*step)
}

/** Height map of raised squares, for a dial of radius R drawn to its edge. A plate stays flat: left, bottom, right and top. */
export function squareRelief(R:number,step:number,groove:number,limit:number,shift=0,plate?:[number,number,number,number]){
 return canvasTex(1024,1024,c=>{
  c.translate(512,512); c.scale(512/(R*1.03),512/(R*1.03))
  c.fillStyle='#808080'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  const inner=step-2*groove
  eachSquare(step,limit,(x,y)=>{
   c.fillStyle='#202020'; c.fillRect(x-step/2,y-step/2,step,step)
   c.fillStyle='#f0f0f0'; c.fillRect(x-inner/2,y-inner/2,inner,inner)
  },shift)
  if(plate){const [left,bottom,right,top]=plate;c.fillStyle='#f0f0f0';c.fillRect(left,-top,right-left,top-bottom)}
 })
}
