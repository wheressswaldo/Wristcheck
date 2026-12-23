import * as T from 'three'
import type {Pair} from './geometry.ts'

// The Audemars Piguet monogram, traced from a dial. Its origin lies between
// the stems at half height, and it is 2.4 mm tall like the applied one.
const K=1/206,X=434,Y=1640
const outer:Pair[]=[
 [305,1395],[636,1395],[656,1403],[665,1424],[665,1632],[656,1652],[636,1660],[535,1660],[535,1856],[575,1885],[460,1885],[485,1856],
 [475,1850],[475,1436],[466,1416],[448,1408],[422,1408],[404,1416],[395,1436],[395,1856],[415,1885],[305,1885],[345,1856],
 [345,1730],[227,1730],[180,1860],[196,1885],[120,1885],[158,1860],[325,1462],[325,1416]
]
const holes:Pair[][]=[
 [[236,1712],[345,1712],[345,1478],[338,1470]],
 [[535,1415],[600,1415],[614,1428],[614,1632],[602,1644],[535,1644]]
]
const place=(points:Pair[],size:number)=>points.map(([x,y])=>new T.Vector2((x-X)*K*size,(Y-y)*K*size))

export function monogram(size=1){
 const shape=new T.Shape(place(outer,size))
 shape.holes=holes.map(hole=>new T.Path(place(hole,size)))
 return shape
}
/** Fill the monogram on a canvas in millimetres, with Y down. */
export function paintMonogram(c:CanvasRenderingContext2D,size:number){
 c.beginPath()
 for(const points of [outer,...holes]){
  place(points,size).forEach((p,i)=>i?c.lineTo(p.x,-p.y):c.moveTo(p.x,-p.y))
  c.closePath()
 }
 c.fill('evenodd')
}
