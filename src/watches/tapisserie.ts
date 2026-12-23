import {canvasTex} from './materials.ts'

/** Visit every raised square of a tapisserie dial. */
export function eachSquare(step:number,limit:number,visit:(x:number,y:number)=>void){
 const reach=Math.ceil(limit/step)
 for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++)
  if(Math.hypot(i,j)*step<=limit)visit(i*step,j*step)
}

/** Height map of raised squares, for a dial of radius R drawn to its edge. */
export function squareRelief(R:number,step:number,groove:number,limit:number){
 return canvasTex(1024,1024,c=>{
  c.translate(512,512); c.scale(512/(R*1.03),512/(R*1.03))
  c.fillStyle='#808080'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  const inner=step-2*groove
  eachSquare(step,limit,(x,y)=>{
   c.fillStyle='#202020'; c.fillRect(x-step/2,y-step/2,step,step)
   c.fillStyle='#f0f0f0'; c.fillRect(x-inner/2,y-inner/2,inner,inner)
  })
 })
}
