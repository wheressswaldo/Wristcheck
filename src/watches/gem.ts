import type * as T from 'three'
import {facets,tau} from './geometry.ts'
import type {Point} from './geometry.ts'

const {sin,cos}=Math

/** A brilliant seen from above: table, star, kites and girdle as mirrors that lean different ways. */
export function gem(parent:T.Object3D,r:number,material:T.Material,turn:number){
 const rings=[[.3,.13,.02],[.58,.02,.15],[.8,.13,.01],[1,0,.05]],faces:Point[][]=[]
 const p=(ring:number,i:number):Point=>{
  const [q,odd,even]=rings[ring],t=turn+(i+(ring%2?.5:0))*tau/16
  // No two facets lean quite alike, or the stone looks painted.
  return [r*q*sin(t),r*q*cos(t),r*(.9*(i%2?odd:even)+(ring<3?.045*sin(i%16*7.3+ring*2.1+turn*5):0))]
 }
 for(let i=0;i<16;i++){
  faces.push([[0,0,r*.06],p(0,i+1),p(0,i)])
  for(let k=0;k<3;k++)faces.push(k%2?[p(k,i),p(k+1,i+1),p(k+1,i)]:[p(k,i),p(k,i+1),p(k+1,i)],k%2?[p(k,i),p(k,i+1),p(k+1,i+1)]:[p(k,i+1),p(k+1,i+1),p(k+1,i)])
 }
 return facets(parent,faces,material)
}
