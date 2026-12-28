import {smooth} from '../geometry.ts'
import type {Pair} from '../geometry.ts'

// The emblem and the wordmark, shared by the watches of the brand.

/** The letter omega, W wide, with its foot a little below Y. */
export function omega(c:CanvasRenderingContext2D,x:number,y:number,w:number){
 c.save();c.translate(x-w/2,y-w*.44);c.scale(w/100,w/100)
 c.fill(new Path2D('M0 70H10V77H29C-16 54 2 0 50 0S116 54 71 77H90V70H100L96 88H58V74C93 53 82 10 50 10S7 53 42 74V88H4Z'))
 c.restore()
}

const WORD='M-2.88 0A.51 .53 0 1 0 -1.86 0A.51 .53 0 1 0 -2.88 0ZM-1.6 .52L-1.29 -.5L-.98 .5L-.65 -.5L-.35 .52M.52 -.52H-.05V.52H.52M-.05 0H.5M1.74 -.33A.55 .53 0 1 0 1.8 .02H1.32M1.99 .53L2.47 -.5L2.96 .53M2.16 .24H2.78'
/** The capitals of the brand, 6 wide and 1.23 high for a width of 6. */
export function wordmark(c:CanvasRenderingContext2D,x:number,y:number,w:number){
 c.save();c.translate(x,y);c.scale(w/6,w/6)
 c.strokeStyle=c.fillStyle;c.lineWidth=.17;c.lineJoin='round';c.lineCap='round'
 c.stroke(new Path2D(WORD))
 c.restore()
}

// Centre line of the script on the Seamaster, traced in mm. Y points up.
const S:Pair[]=[[-2.18,4.45],[-2.22,4.65],[-2.45,4.8],[-2.75,4.79],[-3.02,4.66],[-3.09,4.48],[-2.95,4.32],[-2.62,4.22],[-2.45,4.05],[-2.47,3.84],[-2.66,3.7],[-2.95,3.67],[-3.25,3.76],[-3.4,3.92],[-3.4,4.06]]
const E:Pair[]=[[-2.2,3.97],[-1.75,4.18],[-1.55,4.38],[-1.7,4.47],[-1.95,4.35],[-2.07,4.1],[-1.95,3.91],[-1.7,3.92],[-1.38,4.12]]
const A:Pair[]=[[-.85,4.42],[-1.05,4.47],[-1.3,4.28],[-1.35,4.02],[-1.22,3.9],[-1.02,4.03],[-.78,4.46],[-.9,4.1],[-.83,3.91],[-.65,3.97],[-.42,4.3]]
const M:Pair[][]=[[[-.25,4.47],[-.42,3.9]],[[-.36,4.08],[-.12,4.42],[0,4.4],[0,4.25],[-.1,3.9]],[[-.06,4.05],[.2,4.42],[.32,4.4],[.3,4.2],[.2,3.98],[.28,3.86],[.45,3.95],[.62,4.12]]]
const T:Pair[][]=[[[1.2,3.98],[1.52,4.5],[1.5,4.25],[1.62,4.02],[1.48,3.87],[1.28,3.93]],[[2.2,4.82],[1.86,4.05],[1.92,3.88],[2.12,3.98]],[[1.62,4.02],[1.98,4.35]],[[1.86,4.56],[2.3,4.57]]]
const R:Pair[]=[[2.85,4.08],[3.12,4.54],[3.16,4.42],[3.32,4.32],[3.2,4.02],[3.27,3.87],[3.5,4.02]]
const shift=(line:Pair[],by:number)=>line.map(([x,y]):Pair=>[x+by,y])
/** The word Seamaster in connected script, at its place on the dial. */
export function seamaster(c:CanvasRenderingContext2D,pen:number){
 c.save();c.strokeStyle=c.fillStyle;c.lineWidth=pen;c.lineJoin=c.lineCap='round'
 for(const line of [S,E,A,...M,shift(A,1.86),...T,shift(E,4.25),R]){
  c.beginPath()
  for(const [x,y] of smooth(line))c.lineTo(x,-y)
  c.stroke()
 }
 c.restore()
}
