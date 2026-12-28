import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {along} from '../dial-print.ts'
import {coin,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {caseSkin,curve} from '../brands/seiko-diver.ts'
import {blackResin,buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,cos,sin,abs,max,min,floor}=Math
const {clamp,smoothstep}=T.MathUtils
const dark=sharedStd({color:0x19191d,roughness:.54,envMapIntensity:.35})
const hub=sharedStd({color:0x34343e,roughness:.5,envMapIntensity:.4})
const white=sharedStd({color:0xf6f6f5,roughness:.46,envMapIntensity:.5})
const orange=sharedStd({color:0xf96b17,roughness:.39,envMapIntensity:.6})
const DIAL=8.65

// The hand covers the first E and DI on the front photo. The other outlines
// come from trace-print.py, simplified to 0.024 mm on the dial and 0.04 on the bezel.
const MARK='M-3.2 -5.24L-3.54 -5.24L-3.81 -5.34L-3.98 -5.51L-4.06 -5.7L-4.09 -5.97L-4.05 -6.2L-3.98 -6.36L-3.77 -6.59L-3.51 -6.69L-3.35 -6.71L-3.12 -6.68L-2.89 -6.61L-2.83 -6.55L-2.8 -6.32L-2.85 -6.24L-2.93 -6.26L-3.0 -6.4L-3.08 -6.47L-3.35 -6.52L-3.54 -6.45L-3.71 -6.2L-3.75 -5.97L-3.72 -5.74L-3.64 -5.55L-3.54 -5.46L-3.39 -5.39L-3.2 -5.4L-3.08 -5.45L-2.89 -5.63L-2.8 -5.59L-2.88 -5.36ZM-2.12 -5.27L-2.62 -5.27L-2.69 -5.32L-2.68 -5.39L-2.54 -5.45L-2.48 -5.59L-2.49 -6.4L-2.54 -6.48L-2.67 -6.51L-2.69 -6.59L-2.65 -6.67L-2.12 -6.67L-2.06 -6.63L-2.08 -6.52L-2.2 -6.47L-2.25 -6.4L-2.25 -5.51L-2.2 -5.44L-2.06 -5.39L-2.06 -5.32ZM-1.08 -5.27L-1.66 -5.28L-1.68 -5.39L-1.54 -5.45L-1.48 -5.55L-1.49 -6.43L-1.54 -6.49L-1.7 -6.48L-1.79 -6.4L-1.82 -6.28L-1.89 -6.26L-1.94 -6.32L-1.93 -6.65L-0.85 -6.67L-0.76 -6.63L-0.76 -6.32L-0.81 -6.26L-0.89 -6.28L-0.91 -6.4L-1.0 -6.48L-1.16 -6.49L-1.21 -6.43L-1.21 -5.51L-1.16 -5.45L-1.03 -5.39L-1.03 -5.32ZM-0.08 -5.26L-0.58 -5.26L-0.64 -5.32L-0.62 -5.42L-0.5 -5.45L-0.44 -5.55L-0.45 -6.4L-0.5 -6.47L-0.62 -6.51L-0.64 -6.55L-0.64 -6.63L-0.58 -6.67L-0.08 -6.67L-0.03 -6.63L-0.04 -6.53L-0.17 -6.47L-0.21 -6.4L-0.2 -5.51L-0.15 -5.44L-0.02 -5.39L-0.02 -5.32ZM1.16 -5.27L0.15 -5.28L0.14 -5.39L0.23 -5.55L0.84 -6.43L0.81 -6.49L0.46 -6.49L0.35 -6.43L0.3 -6.28L0.23 -6.24L0.17 -6.32L0.19 -6.66L1.2 -6.66L1.2 -6.47L0.5 -5.47L0.54 -5.42L0.96 -5.45L1.05 -5.51L1.12 -5.68L1.2 -5.68L1.22 -5.32ZM2.43 -5.27L1.39 -5.29L1.38 -5.39L1.5 -5.45L1.53 -5.51L1.53 -5.97L1.52 -6.43L1.38 -6.51L1.39 -6.65L2.43 -6.67L2.47 -6.65L2.49 -6.32L2.43 -6.26L2.35 -6.27L2.29 -6.4L2.2 -6.48L1.85 -6.49L1.79 -6.4L1.79 -6.13L1.85 -6.08L2.0 -6.08L2.09 -6.13L2.16 -6.26L2.24 -6.24L2.26 -5.78L2.23 -5.72L2.16 -5.71L2.04 -5.88L1.81 -5.88L1.78 -5.47L1.85 -5.42L2.2 -5.43L2.33 -5.51L2.39 -5.68L2.47 -5.68L2.49 -5.36ZM3.81 -5.24L3.66 -5.28L2.97 -6.22L2.97 -5.51L3.01 -5.46L3.12 -5.42L3.14 -5.32L3.08 -5.27L2.7 -5.27L2.66 -5.3L2.65 -5.39L2.77 -5.46L2.81 -5.51L2.81 -5.7L2.81 -6.32L2.78 -6.43L2.64 -6.55L2.68 -6.67L3.04 -6.65L3.62 -5.81L3.68 -5.86L3.66 -6.36L3.62 -6.44L3.5 -6.51L3.5 -6.63L3.54 -6.67L3.98 -6.67L4.0 -6.55L3.85 -6.46L3.83 -6.4L3.86 -5.32Z'
const ECO='M0.31 5.59L-0.18 5.59L0.0 4.72L0.08 4.64L0.5 4.65L0.62 4.73L0.71 4.89L0.71 5.12L0.63 5.32L0.47 5.51ZM0.21 5.43L0.39 5.37L0.54 5.12L0.52 4.89L0.39 4.8L0.19 4.79L0.13 4.86L0.02 5.39L0.08 5.43ZM1.73 4.79L1.66 4.82L1.59 4.78L1.62 4.66L1.7 4.63L1.75 4.66ZM-2.08 5.63L-2.23 5.61L-2.31 5.55L-2.37 5.43L-2.36 5.24L-2.28 5.05L-2.16 4.93L-2.04 4.87L-1.85 4.86L-1.73 4.94L-1.72 5.12L-1.81 5.14L-1.93 5.01L-2.04 5.02L-2.17 5.2L-2.18 5.39L-2.12 5.46L-2.04 5.46L-1.85 5.32L-1.77 5.35L-1.77 5.39L-1.89 5.55ZM-1.31 5.63L-1.46 5.61L-1.59 5.51L-1.63 5.39L-1.6 5.2L-1.54 5.06L-1.43 4.93L-1.16 4.85L-0.96 4.95L-0.91 5.09L-0.91 5.2L-1.04 5.49L-1.2 5.6ZM-1.21 5.43L-1.11 5.32L-1.07 5.12L-1.12 5.03L-1.27 5.0L-1.39 5.08L-1.44 5.16L-1.46 5.36L-1.39 5.45ZM2.89 5.63L2.74 5.63L2.62 5.54L2.57 5.39L2.58 5.28L2.72 4.97L2.85 4.88L3.04 4.85L3.21 4.97L3.25 5.16L3.21 5.28L3.16 5.31L2.75 5.32L2.75 5.39L2.85 5.46L2.93 5.44L3.04 5.33L3.12 5.32L3.17 5.36L3.18 5.43L3.07 5.55ZM3.05 5.12L3.05 5.05L2.97 5.01L2.85 5.05L2.8 5.12ZM0.96 5.6L0.85 5.61L0.83 5.55L0.96 4.92L1.04 4.87L1.16 4.91L1.27 4.86L1.39 4.88L1.4 4.93L1.35 5.02L1.2 5.04L1.1 5.12ZM1.54 5.61L1.43 5.6L1.41 5.55L1.54 4.94L1.62 4.86L1.7 4.88L1.72 4.93L1.59 5.55ZM2.16 5.61L2.04 5.61L1.99 5.55L1.85 4.93L1.93 4.87L2.02 4.89L2.12 5.34L2.17 5.32L2.4 4.93L2.47 4.88L2.54 4.87L2.57 4.89L2.56 4.97ZM-0.35 5.26L-0.73 5.26L-0.74 5.16L-0.66 5.1L-0.35 5.1L-0.29 5.16Z'
const DIVER='M1.23 6.86L0.93 6.84L0.9 6.78L0.96 6.63L1.2 6.43L1.58 6.29L1.61 6.2L1.46 6.14L1.27 6.14L1.16 6.19L1.08 6.29L1.0 6.29L0.94 6.24L0.96 6.15L1.04 6.05L1.23 5.96L1.5 5.95L1.7 6.01L1.82 6.2L1.77 6.38L1.64 6.47L1.21 6.63L1.23 6.67L1.73 6.66L1.79 6.71L1.79 6.82L1.73 6.86ZM2.58 6.86L2.2 6.87L2.04 6.79L1.96 6.71L1.88 6.43L1.91 6.28L1.95 6.17L2.12 5.99L2.35 5.95L2.54 5.97L2.7 6.05L2.83 6.2L2.87 6.4L2.85 6.59L2.74 6.78ZM2.51 6.67L2.61 6.63L2.68 6.51L2.69 6.36L2.63 6.24L2.47 6.15L2.2 6.17L2.07 6.36L2.12 6.59L2.27 6.67ZM3.62 6.87L3.28 6.87L3.14 6.82L3.01 6.69L2.95 6.47L2.97 6.24L3.04 6.1L3.16 6.0L3.39 5.95L3.6 5.97L3.74 6.04L3.88 6.2L3.93 6.43L3.89 6.63L3.79 6.78ZM3.58 6.67L3.72 6.55L3.75 6.43L3.72 6.28L3.54 6.15L3.35 6.14L3.24 6.18L3.15 6.28L3.13 6.36L3.17 6.59L3.31 6.67ZM-3.12 6.86L-3.24 6.86L-3.3 6.82L-3.61 6.09L-3.58 6.0L-3.47 6.01L-3.42 6.05L-3.21 6.55L-3.16 6.57L-2.93 6.05L-2.85 5.99L-2.74 6.01L-2.73 6.05L-3.07 6.82ZM-2.0 6.86L-2.58 6.86L-2.65 6.82L-2.65 6.09L-2.62 6.01L-2.16 5.99L-1.95 6.01L-1.95 6.13L-2.0 6.17L-2.43 6.16L-2.47 6.24L-2.43 6.31L-2.12 6.31L-2.08 6.34L-2.08 6.48L-2.43 6.5L-2.46 6.59L-2.39 6.67L-1.97 6.69L-1.95 6.82ZM-1.04 6.87L-1.16 6.85L-1.46 6.51L-1.58 6.51L-1.61 6.55L-1.62 6.83L-1.7 6.86L-1.77 6.83L-1.78 6.09L-1.76 6.01L-1.2 5.98L-1.08 6.01L-1.01 6.17L-1.02 6.36L-1.17 6.55L-0.99 6.78L-0.98 6.82ZM-1.22 6.32L-1.17 6.24L-1.23 6.17L-1.54 6.17L-1.6 6.2L-1.6 6.28L-1.54 6.32ZM-0.85 6.27L-0.89 6.24L-0.9 6.05L-0.81 5.99L-0.76 6.01L-0.75 6.09L-0.78 6.2ZM-0.08 6.86L-0.5 6.86L-0.62 6.78L-0.65 6.67L-0.58 6.57L-0.5 6.57L-0.42 6.66L-0.35 6.66L-0.08 6.66L-0.04 6.59L-0.08 6.52L-0.42 6.52L-0.58 6.47L-0.64 6.36L-0.65 6.17L-0.54 6.01L-0.04 5.99L0.1 6.09L0.13 6.2L0.08 6.26L0.0 6.27L-0.12 6.17L-0.42 6.17L-0.48 6.2L-0.47 6.28L-0.42 6.31L-0.04 6.3L0.08 6.4L0.13 6.51L0.12 6.71L0.04 6.83ZM4.97 6.87L4.85 6.82L4.84 6.4L4.78 6.29L4.7 6.32L4.65 6.4L4.65 6.78L4.62 6.85L4.55 6.87L4.49 6.82L4.48 6.4L4.46 6.32L4.39 6.29L4.28 6.4L4.26 6.82L4.2 6.86L4.12 6.84L4.08 6.17L4.16 6.12L4.39 6.09L4.59 6.15L4.74 6.09L4.93 6.16L5.02 6.36L5.03 6.78Z'
const TEN='M14.1 -9.82L14.02 -9.83L13.64 -10.33L14.7 -11.18L14.68 -11.24L14.26 -11.39L14.24 -11.45L14.61 -11.69L15.22 -11.46L15.58 -10.94ZM15.95 -6.71L15.8 -6.77L15.59 -7.01L14.87 -8.48L14.82 -8.79L14.95 -8.99L16.22 -9.6L16.49 -9.48L16.61 -9.33L17.13 -8.32L17.39 -7.63L17.22 -7.32ZM15.91 -7.48L16.82 -7.98L16.38 -8.86L15.39 -8.36L15.82 -7.48Z'
const TWENTY='M16.61 8.8L16.34 8.8L15.96 8.59L15.83 8.44L15.86 8.05L16.14 6.82L16.11 6.75L16.02 6.78L15.3 8.22L14.94 8.02L15.99 5.84L16.49 6.08L16.65 6.28L16.62 6.71L16.36 7.9L16.39 7.98L16.61 8.05L16.73 7.86L17.01 7.25L16.83 7.05L17.12 6.43L17.19 6.41L17.38 6.5L17.58 6.71L17.57 6.97L17.24 7.75L16.81 8.59ZM13.18 8.4L13.14 8.36L13.91 7.05L13.92 7.13L13.7 7.55ZM14.84 11.49L14.61 11.5L14.18 11.22L13.49 10.71L13.39 10.48L13.44 10.25L14.4 8.9L14.57 8.71L14.76 8.62L14.91 8.66L15.95 9.39L16.11 9.63L16.07 9.87L15.61 10.6L15.11 11.28ZM14.93 10.79L15.47 9.98L14.61 9.36L14.02 10.17Z'
const FORTY='M-16.49 8.72L-16.68 8.67L-16.92 8.47L-17.52 7.17L-17.64 6.74L-17.58 6.51L-17.5 6.42L-16.15 5.81L-15.95 5.89L-15.79 6.09L-15.09 7.63L-15.04 7.9L-15.18 8.14ZM-16.57 7.94L-15.64 7.51L-16.07 6.6L-17.06 7.09L-16.73 7.86L-16.65 7.96ZM-13.6 11.04L-15.64 10.54L-16.24 9.71L-15.17 8.94L-15.27 8.67L-14.99 8.46L-14.91 8.47L-14.76 8.66L-14.61 8.6L-14.2 9.17L-14.28 9.36L-13.2 10.71ZM-14.04 10.4L-14.72 9.55L-15.42 10.06Z'
const FIFTY='M-14.64 -9.02L-14.84 -9.04L-15.8 -9.7L-16.0 -9.87L-16.06 -10.06L-15.92 -10.44L-15.18 -11.47L-14.94 -11.75L-14.64 -11.87L-13.38 -11.06L-13.29 -10.87L-13.37 -10.6L-14.37 -9.21ZM-14.49 -9.75L-13.95 -10.52L-14.88 -11.16L-15.43 -10.37L-14.68 -9.82ZM-15.99 -6.32L-16.25 -6.36L-16.4 -6.43L-16.42 -6.51L-16.17 -7.09L-15.97 -7.09L-15.57 -7.94L-15.64 -8.02L-15.88 -8.12L-15.95 -8.09L-16.65 -6.62L-17.65 -7.09L-17.16 -8.25L-16.61 -9.28L-16.28 -9.09L-16.93 -7.71L-16.97 -7.59L-16.92 -7.53L-16.7 -7.48L-16.15 -8.63L-15.91 -8.88L-15.72 -8.87L-15.14 -8.61L-14.96 -8.4L-15.03 -8.09L-15.74 -6.55ZM-13.95 -6.5L-13.96 -6.59L-13.46 -7.63L-13.18 -8.04L-13.16 -7.98Z'
const THIRTY='M1.2 18.73L0.66 18.73L0.41 18.54L0.37 18.04L0.5 17.8L0.31 17.5L0.35 16.96L0.62 16.77L2.39 16.61L2.62 16.67L2.75 16.84L2.77 17.24L2.08 17.33L1.97 17.11L1.08 17.21L1.09 17.46L1.16 17.53L1.77 17.51L1.83 17.84L1.77 17.92L1.16 17.99L1.13 18.19L1.2 18.3L1.93 18.24L2.08 18.2L2.16 18.02L2.81 17.95L2.87 18.04L2.82 18.38L2.7 18.51L2.47 18.6ZM-0.73 18.73L-2.54 18.59L-2.8 18.46L-2.92 18.23L-2.78 16.92L-2.7 16.74L-2.62 16.67L-2.31 16.62L-0.66 16.76L-0.35 16.89L-0.26 17.11L-0.41 18.46L-0.56 18.65ZM-1.16 18.27L-1.03 17.19L-2.0 17.08L-2.14 18.15L-2.0 18.22L-1.46 18.29Z'


const backPrint=once(()=>engraving(30,30,c=>{
 c.lineWidth=.1
 for(const r of [6.65,9.65]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 for(const w of [2.6,5.1]){c.beginPath();c.ellipse(0,0,w,6.65,0,0,tau);c.stroke()}
 for(const y of [-4.1,-2,0,2,4.1]){
  const x=Math.sqrt(6.65**2-y*y)
  c.beginPath();c.moveTo(-x,y);c.lineTo(x,y);c.stroke()
 }
 c.fill(new Path2D('M-5 -3L-3 -5L-1 -4L-2 -2L-3 0L-1 1L-3 4L-4 1L-4 -1ZM0 -4L4 -4L6 -2L3 0L1 -1L2 1L1 4L0 3L-1 0L1 -2ZM3 2L5 2L4 4L3 4Z'))
 along(c,'CITIZEN',-47,47,8,'700 2.5px Georgia,serif')
 along(c,'ECO-DRIVE',126,234,8,'2px Georgia,serif')
 along(c,'DO NOT OPEN  SERVICE CENTER REPAIR ONLY',-99,99,10.6,'1.05px Arial')
 along(c,'CITIZEN WATCH CO.    DIVER’S 200M    GN-4-S',-38,90,12.4,'1.1px Arial')
 along(c,'JAPAN MOV’T    E168-S100623    STAINLESS STEEL',108,260,12.4,'1px Arial')
}))
function body(root:T.Group){
 const flank=traced([[0,21.5],[6,20.65],[10,19.02],[14,16.05],[16,15.2],[20,14.06],[22,13.6],[23.4,13.25]])
 const deck=traced([[0,8.84],[10,8.7],[16,8.22],[19,7.54],[22,5.9],[24,3.85]])
 const foot=traced([[0,2],[14,2.1],[19,1.78],[22,1.03],[24,.85]])
 const tip:Pair[]=[[10.04,24],[10.45,24],[12.7,23.48],[13.12,23.31]]
 const edge=(from:number,to:number,n:number)=>Array.from({length:n},(_,i):Pair=>{
  const y=from+(to-from)*i/n
  return [flank(abs(y)),y]
 })
 for(const side of [-1,1] as const){
  const guard=curve([[21.48,-4.5],[22.4,-6],[22.98,-7.05],[22.67,-7.94],[22.37,-8.38],[20.6,-8.4],[18.3,-7.3],[17.6,-7.36],[15.1,-12.16],[15.3,-12.75],[18.81,-14.28],[18.7,-14.92],[18.17,-15.6],[16.05,-15.67],[15,-16.8]],65)
  const outline=[...tip,...(side===1?[...edge(23,-4.5,70),...guard,...edge(-17,-23.31,21)]:edge(23,-23.31,100)),...tip.map(([x,y]):Pair=>[x,-y]).reverse()]
  caseSkin(root,side,outline,{inner:10.04,length:24,clip:18.7,flank,deck:y=>deck(abs(y)),foot:y=>foot(abs(y)),steep:(x,y)=>abs(.5*x+.866*y)<4.4,facet:.14})
 }
 put(root,polar([[17.9,1.52],[18.04,2.06],[19.22,2.17],[19.22,8.6],[20.63,8.72],[20.8,8.94],[15.22,8.97]]),MAT.steelSatin)
 put(root,polar([[0,0],[14.65,0],[15.15,.08],[15.44,.21]]),MAT.steelSatin)
 put(root,polar([[15.44,.21],[17.6,1.09],[17.88,1.43],[17.88,1.57]]),MAT.steel)
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(30,30),backPrint(),0,0,.015)
 for(let i=0;i<6;i++)put(groupAt(back,0,0,0,(i+.5)*pi/3),new T.CircleGeometry(.99,40).rotateX(-.39),dark,0,16.64,-.65)
 const c=groupAt(groupAt(root,0,0,5.28,-pi/6))
 c.rotation.y=pi/2
 put(c,polar([[1.85,18],[1.85,21.9],[3.03,22.1],[3.21,22.33],[3.21,25.19],[3.09,25.45]],10,.23,240,.75),MAT.steel)
 put(c,polar([[2.96,25.35],[2.96,25.47],[2.68,25.6],[0,25.6]],0,0,92),MAT.steelSatin)
 wire(c,MAT.steel,2.37,.075,25.61)
 const mark=groupAt(c,0,0,25.61,-pi/2)
 slab(mark,[[-1.35,-.07],[0,1.38],[0,.64],[-.41,.23],[1.13,.23],[1.13,-.07]],MAT.steel,0,.03)
 slab(mark,[[-.93,-.33],[1.13,-.33],[0,-1.38]],MAT.steel,0,.03)
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.8,.8,20.2,24).rotateZ(pi/2),MAT.steel,0,s*22,3.2)
}

const insert=once(()=>sharedStd({roughness:.42,envMapIntensity:.38,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/19.5,1024/19.5)
 c.fillStyle='#101014';c.fillRect(-20,-20,40,40)
 c.fillStyle='#f2f2f2'
 for(const digits of [TEN,TWENTY,THIRTY,FORTY,FIFTY])c.fill(new Path2D(digits),'evenodd')
 c.fill(new Path2D('M-2.8 -19Q0 -19.28 2.8 -19L.65 -16.08H-.65Z'))
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5){c.beginPath();c.arc(0,-16.31,.37,0,tau);c.fill()}
  else if(i%10)c.fillRect(-.405,-19.06,.81,2.94)
  else c.fillRect(-.53,-16.45,1.06,.5)
  c.restore()
 }
})}))

function bezel(root:T.Group){
 // Five rounded scallops every sixty degrees, with a broad land between clusters.
 const rows:Pair[]=[[20.6,8.87],[21.65,8.94],[21.95,9.08],[22,9.33],[22,10.77],[21.91,11.08],[21.58,11.39],[21.11,11.58],[20.43,11.8],[19.7,11.97],[19.49,12],[19.36,11.84]]
 const rim=grid(1440,rows.length-1,(u,v)=>{
  const [r,z]=rows[Math.round(v*(rows.length-1))],degrees=360*u%60,t=u*tau
  const d=abs(degrees-30),delta=abs(d-min(2,Math.round(d/7.5))*7.5)
  const cut=Math.sqrt(max(0,1-(delta/2.78)**2))*1.33*smoothstep(z,8.94,9.72)
  const radius=r-cut*smoothstep(r,20.35,21.99)
  return [sin(t)*radius,cos(t)*radius,z-.45*cut*smoothstep(r,20.12,21.25)*v]
 })
 put(root,rim,MAT.steelSatin)
 const ring=polar([[15.82,11.98],[19.4,11.86]]),{position,uv}=ring.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/39,.5+position.getY(i)/39)
 put(root,ring,insert())
 put(root,polar([[15.81,11.99],[15.58,11.99],[15.32,11.66],[15.17,11.38],[15.17,9.36]]),dark)
 wire(root,MAT.steel,15.53,.067,11.93)
 wire(root,MAT.steel,1.05,.15,11.99,0,17.6)
 coin(root,MAT.lumeGreen,.94,11.91,.12,0,17.6)
 put(root,polar([[15.37,11.35],[15.23,11.61],[15.06,11.65],[0,11.65]]),MAT.crystal).renderOrder=1
}

const dialFace=once(()=>sharedStd({roughness:.7,envMapIntensity:.35,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/13.6,1024/13.6)
 c.fillStyle='#343437';c.fillRect(-14,-14,28,28)
 c.fillStyle='#fff'
 for(const glyphs of [MARK,ECO,DIVER])c.fill(new Path2D(glyphs),'evenodd')
 c.fill(new Path2D('M-3.19 5.61L-3 4.63H-2.32L-2.35 4.79H-2.84L-2.89 5.02H-2.47L-2.5 5.18H-2.92L-2.97 5.44H-2.48L-2.51 5.61Z'))
 c.fill(new Path2D('M-4.84 5.99H-4.41C-3.84 5.99 -3.84 6.87 -4.41 6.87H-4.84ZM-4.65 6.16V6.7H-4.45C-4.1 6.7 -4.1 6.16 -4.45 6.16Z'),'evenodd')
 c.fillRect(-3.84,5.99,.17,.88)
})}))
const chapter=once(()=>sharedStd({roughness:.56,envMapIntensity:.32,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/15.3,1024/15.3)
 c.fillStyle='#242427';c.fillRect(-16,-16,32,32)
 c.fillStyle='#f3f3f2'
 for(let i=0;i<60;i++){
  const w=i%5?.14:.54
  c.fillRect(-w/2,-14.82,w,1.08);c.rotate(tau/60)
 }
})}))

const mirror=(p:Pair[]):Pair[]=>[...p,...p.slice().reverse().filter(([x])=>x!==0).map(([x,y]):Pair=>[-x,y])]
const polygon=(p:Pair[])=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)))
function frame(root:T.Group,outline:Pair[],holes:Pair[][],material:T.Material,depth=.3){
 const shape=polygon(outline)
 for(const h of holes){
  shape.holes.push(polygon(h))
  slab(root,h,MAT.lumeBlue,.025,depth-.015,.008)
 }
 put(root,new T.ExtrudeGeometry(shape,{depth,bevelThickness:.035,bevelSize:.035,bevelOffset:-.035,bevelSegments:3}),material,0,0,.04)
}

function markers(p:T.Group){
 for(let i=0;i<12;i++){
  const m=groupAt(p,0,0,.01,-i*pi/6)
  if(i===4){
   const half=(r:number):Pair[]=>Array.from({length:41},(_,k)=>[r*cos(pi*k/40),11.04+r*sin(pi*k/40)])
   frame(m,half(1.45),[half(1.14).map(([x,y])=>[x,y+.13])],MAT.steelHand)
  }else if(i%3){
   coin(m,MAT.steelHand,1.445,0,.26,0,11.44)
   wire(m,MAT.steelHand,1.29,.16,.262,0,11.44)
   coin(m,MAT.lumeBlue,1.14,.25,.06,0,11.44)
  }else{
   const wide=i===0?2.28:1.79,neck=i===0?1.94:1.35
   const all=mirror([[0,9.48],[neck,9.91],[wide,12.77],[wide-.08,12.89]])
   const fill=mirror([[0,9.78],[neck-.24,10.16],[wide-.32,12.56],...(!i?[[.67,12.56],[.45,11.19]] as Pair[]:[])])
   frame(m,all,[fill],MAT.steelHand)
   slab(m,mirror([[0,8.51],[neck-.12,8.97],[neck-.05,9.61],[0,9.17]]),MAT.steelHand,.01,.27,.035)
  }
 }
}

const dateDisc=once(()=>sharedStd({roughness:.65,map:calendarTex(384,384,{date:7},(c,roll)=>{
 c.fillStyle='#fbfbfb';c.fillRect(0,0,384,384)
 c.fillStyle='#0e0d0d'

 roll('date',[0,0,384,384],(value,posed)=>{
  if(posed)c.fill(new Path2D('M59 71H324V118Q206 190 183 308H118Q168 192 265 111H77V132H59Z'))
  else{
   // The window is wider than high.
   c.strokeStyle='#0e0d0d';c.scale(1/1.236,1);figures(c,value,{x:237,y:190,height:238,pen:44,one:300,two:400,gap:32})
  }
 })
})}))
function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 const plate=new T.Shape();plate.absarc(0,0,13.6,0,tau)
 const angle=-pi/6
 const aperture=(w:number,h:number):Pair[]=>[[-w,-h],[w,-h],[w,h],[-w,h]]
 const corners=aperture(1.28,1.06)
 plate.holes.push(new T.Path(corners.map(([x,y])=>new T.Vector2(x+9.29,y).rotateAround(new T.Vector2(),angle))))
 const g=new T.ShapeGeometry(plate,144)
 for(const [geo,size,material] of [[g,27.2,dialFace()],[polar([[13.58,.01],[15.18,.78]]),30.6,chapter()]] as const){
  const {position,uv}=geo.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/size+.5,position.getY(i)/size+.5)
  put(p,geo,material).receiveShadow=true
 }
 const at=groupAt(groupAt(p,0,0,0,angle),9.29,0,0)
 const outline=polygon(aperture(1.6,1.3))
 outline.holes.push(polygon(corners))
 put(at,new T.ShapeGeometry(outline),white,0,0,.015)
 const inside=polygon(corners)
 inside.holes.push(polygon(aperture(1.13,.91)))
 put(at,new T.ExtrudeGeometry(inside,{depth:.22,bevelEnabled:false}),dark,0,0,-.22)
 put(at,new T.PlaneGeometry(2.3,1.86),dateDisc(),0,0,-.215)
 markers(p)
 hands(p)
}

function hands(p:T.Group){
 const h=handAt(p,'hour',.64,58*pi/180)
 frame(h,mirror([[1.18,-.73],[1.6,6.12],[.22,7.54],[.09,8.24]]),[
  mirror([[.91,1.72],[1.05,3.52],[0,3.79]]),
  ...[-1,1].map(s=>[[.16*s,4.08],[1.09*s,3.86],[1.18*s,5.88],[.16*s,6.96]] as Pair[])
 ],MAT.steelHand,.11)
 const m=handAt(p,'minute',1.09,-60*pi/180)
 slab(m,mirror([[1.32,1.7],[1.33,-2.06],[.76,-2.3],[0,-2.38]]),hub,.015,.12,.025)
 frame(m,mirror([[1.32,1.61],[.99,7.99],[1.89,7.96],[1.89,8.4],[.13,10.39],[.065,11.48]]),[
  mirror([[.89,1.79],[.79,3.88],[0,3.95]]),
  mirror([[.79,4.21],[.56,7.63],[0,7.69]]),
  mirror([[1.46,8.34],[0,10.08]])
 ],orange,.11)
 const s=handAt(p,'seconds',1.52,-211*pi/180)
 slab(s,mirror([[.31,-4.93],[.41,-4.72],[.34,-1],[.123,-.96],[.112,7.89],[.62,7.89],[0,11.39]]),white,.02,.07,.011)
 slab(s,mirror([[.39,8.17],[0,10.46]]),MAT.lumeBlue,.105,.018,.004)
 coin(p,dark,.66,.64,.92)
 coin(s,white,.71,0,.135)
 coin(s,MAT.steelHand,.26,.13,.05)
 coin(s,dark,.15,.178,.02)
}

function strap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,18.65,3.2),new T.Vector3(0,20.7,3.2),...wristCurve(a,b,22,3.2,1.8).points]))
 const {length}=path
 const wave=(s:number)=>max(0,1-((s-13)/4.9)**2)**2+max(0,1-((s-23)/4.9)**2)**2
 buildStrap(band,{
  path,width:20,buckleWidth:18,thick:2.8,material:blackResin(),tail:clamp(length-25,27,45),
  resin:{
   half:s=>s<5.65?9.96:9+2.43*(1-smoothstep(s,6,43)),
   relief:(_,s)=>.65*(1-smoothstep(s,7,9))+3.9*wave(s),
   hollow:(_,s)=>3.5*wave(s),
   steps:[5.65],edge:.52
  },
  holes:{pitch:7,before:max(1,min(5,floor((length-24)/7))),after:3,shape:()=>new T.CircleGeometry(1.22,36)},
  keepers:[{at:12,length:6,thick:1.6},{at:21.5,length:6,thick:1.6}],
  buckle:{metal:MAT.steelSatin,bow:x=>.5*x*x,bar:3.4,depth:2.1}
 })
}
function promaster(a:number,b:number){
 const root=new T.Group()
 body(root);bezel(root);dial(root)
 fitBand(root,a,b,strap)
 return root
}

export const models:Models={
 'citizen-bn0150':promaster
}
