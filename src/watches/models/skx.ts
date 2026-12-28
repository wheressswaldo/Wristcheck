import * as T from 'three'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,sharedStd} from '../materials.ts'
import {BAR,automatic,dialCode,divers200,diverBezel,diverCase,diverDial,minuteInsert,seikoMark} from '../brands/seiko-diver.ts'
import type {DiverDial} from '../brands/seiko-diver.ts'
import {blackResin,buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {cos,PI:pi,min,max,floor}=Math
const {smoothstep,clamp,lerp}=T.MathUtils

let insert:T.Material|undefined
const white=sharedStd({color:0xf0f3f3,roughness:.5,envMapIntensity:.5})
const dial:DiverDial={
 ground:'#141517',day:'SAT',dayColor:'#0b93d1',date:'22',seconds:white,
 print:c=>{
  c.fillStyle=c.strokeStyle='#e9f0f3'
  seikoMark(c);automatic(c)
  dialCode(c,[['7',-2.6],['S',-2.31],['2',-2.02],['6',-1.73],['-',-1.46],['0',1.44],['0',1.76],['2',2.06],['R',2.38],['R',2.98],['2',3.56]])
  c.fillStyle=c.strokeStyle='#f0602a';divers200(c)
 }
}

/* The Z22 strap: a plain pad at the case, three waves that let it stretch, and a plain end. */
const START=15.2,FIRST=12.4,PITCH=5.9,BOW=2.7,PLAIN=FIRST+3.5*PITCH+BOW
/** Half of the width beside the lugs, and at points along the strap. */
const WIDTHS:Pair[]=[[6,12.6],[12,12.55],[19,12.1],[26,11.7],[34,11.2],[49,10.5],[74,10],[110,10]]
function widthAt(s:number){
 const found=WIDTHS.findIndex(([v])=>v>s),i=found<0?WIDTHS.length-1:max(1,found),[p,u]=WIDTHS[i-1],[q,v]=WIDTHS[i]
 return lerp(u,v,clamp((s-p)/(q-p),0,1))
}
/** How deep the strap is in a valley, 0 to 1. The valleys bend toward the case in the middle. */
function valley(x:number,s:number){
 const t=(s-FIRST-BOW*(1-cos(pi*clamp(x/12.4,-1,1)))/2)/PITCH
 if(t<-.5||t>3.5)return 0
 return (.5+.5*cos(2*pi*t))**1.25
}
/** The end between the lugs is held by the bar and stays level. Only what follows bends with the wrist. */
function root(a:number,b:number){
 const bent=wristCurve(a,b,BAR.y,BAR.z,1.9).points
 return new T.CatmullRomCurve3([new T.Vector3(0,START,3.6),new T.Vector3(0,(START+BAR.y)/2,3.4),...bent])
}
function z22(band:T.Object3D,a:number,b:number){
 const thick=3,path=new BandPath(root(a,b)),{length}=path
 const pitch=6.2,keeper=clamp(length-PLAIN-6,13,24)
 buildStrap(band,{
  path,width:22,buckleWidth:20,thick,material:blackResin(),tail:clamp(length-PLAIN-2,26,44),
  resin:{
   half:s=>s<7.5?10.95:widthAt(s)-.95*valley(12.4,s),
   relief:(x,s)=>s<.5?0:.75*(1-smoothstep(s,PLAIN-3,PLAIN+3))-2.9*valley(x,s),
   hollow:(x,s)=>1.35*max(0,1-valley(x,s)*1.6)*smoothstep(s,FIRST-1,FIRST+PITCH*.6)*(1-smoothstep(s,PLAIN-PITCH*.55,PLAIN)),
   steps:[7.5],edge:.7
  },
  holes:{pitch,before:max(1,min(4,floor((length+6.5-PLAIN-6)/pitch))),after:4,shape:()=>new T.CircleGeometry(1.05,28)},
  keepers:[{at:keeper,length:11,thick:1.5,dots:{r:1,at:[[-5.4,3],[5.4,3],[0,0],[-5.4,-3],[5.4,-3]]}}],
  buckle:{metal:MAT.steelSatin,bow:()=>0,bar:4.4,depth:2.4,frame:{shape:frame,reach:8.3}}
 })
}
/** A plain steel frame with round corners, wider at the bar than along its arms. */
function frame(inner:number){
 const s=new T.Shape(),out=inner+1.7,far=9,near=5.4
 s.moveTo(inner,-6);s.lineTo(out-.7,-6);s.quadraticCurveTo(out-.1,-6,out-.1,-5);s.lineTo(out+.2,2);s.lineTo(out+.2,far-2.2);s.quadraticCurveTo(out+.2,far,out-2,far)
 s.lineTo(2-out,far);s.quadraticCurveTo(-out-.2,far,-out-.2,far-2.2);s.lineTo(-out-.2,2);s.lineTo(.1-out,-5);s.quadraticCurveTo(.1-out,-6,.7-out,-6);s.lineTo(-inner,-6)
 s.lineTo(-inner,near-1);s.quadraticCurveTo(-inner,near,1-inner,near);s.lineTo(inner-1,near);s.quadraticCurveTo(inner,near,inner,near-1);s.closePath()
 return s
}

function skx007(a:number,b:number){
 const watch=new T.Group()
 insert??=minuteInsert('#0c0d0f','#dadde0')
 diverCase(watch,"SCUBA DIVER'S 200m • ST.STEEL • 7S26-0020 • SEIKO • ")
 diverBezel(watch,insert)
 diverDial(watch,dial)
 fitBand(watch,a,b,z22)
 return watch
}

export const models:Models={
 'seiko-skx007':skx007
}
