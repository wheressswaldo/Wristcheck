import * as T from 'three'
import {buildLugs,traced} from '../case.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {BandPath} from '../links.ts'
import {buildNato,natoLift,overBar,squareFrame,strapLeather,webbing} from '../nato.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math

// Everything in the plane of the dial is measured on Hamilton's front picture at 24.16 px/mm.
const matt=metal('steel','blasted')

const wall=sharedStd({color:0x323233,roughness:.34,metalness:.5,envMapIntensity:.55})

/** The wordmark, traced: letters of one even pen, 8.7 mm wide and .77 high on the dial. */
function wordmark(c:CanvasRenderingContext2D){
 c.lineWidth=.17;c.lineCap='butt';c.lineJoin='round'
 c.stroke(new Path2D(`M-4.34 -.385V.385M-3.55 -.385V.385M-4.34 0H-3.55
 M-3.04 .385V0Q-3.04 -.3 -2.74 -.3H-2.57Q-2.27 -.3 -2.27 0V.385M-3.04 .09H-2.27
 M-1.75 .385V-.06Q-1.75 -.3 -1.5 -.3H-1.42Q-1.2 -.3 -1.2 -.06V.385M-1.2 -.06Q-1.2 -.3 -.95 -.3H-.86Q-.62 -.3 -.62 -.06V.385
 M-.12 -.385V.385M.39 -.385V.3H1.03M1.02 -.3H2.03M1.51 -.3V.385
 M2.57 -.3H2.75Q3.06 -.3 3.06 0T2.75 .3H2.57Q2.26 .3 2.26 0T2.57 -.3Z
 M3.52 .385V0Q3.52 -.3 3.8 -.3H3.94Q4.22 -.3 4.22 0V.385`))
}

// Skeletons of the numerals in a box of 1 by 1, drawn with a round pen.
const FIGURES:Record<string,string>={
 0:'M.5 0C.14 0 0 .2 0 .5S.14 1 .5 1 1 .8 1 .5.86 0 .5 0Z',
 1:'M0 0V1',
 2:'M0 .25C.05 .08 .24 0 .47 0C.78 0 .95 .12 .95 .29C.95 .56 .06 .68 .02 1H1',
 3:'M.06 0H.9L.46 .39C.82 .39 1 .52 1 .69C1 .89 .8 1 .5 1C.25 1 .07 .93 0 .8',
 4:'M.74 1V0H.7L0 .7H1',
 5:'M.88 0H.2L.1 .47C.26 .4 .38 .37 .52 .37C.82 .37 1 .5 1 .68C1 .88 .8 1 .5 1C.25 1 .07 .93 0 .81',
 6:'M.91 .17C.83 .06 .7 0 .53 0C.16 0 0 .28 0 .62C0 .87 .2 1 .5 1S1 .87 1 .68 .8 .37 .52 .37C.25 .37 .06 .48 .01 .66',
 7:'M0 0H1C.76 .24 .5 .6 .43 1',
 8:'M.5 .45C.2 .45 .07 .35 .07 .22C.07 .08 .23 0 .5 0S.93 .08 .93 .22C.93 .35 .8 .45 .5 .45C.18 .45 0 .56 0 .73C0 .9 .2 1 .5 1S1 .9 1 .73C1 .56 .82 .45 .5 .45Z',
 9:'M.09 .83C.17 .94 .3 1 .47 1C.84 1 1 .72 1 .38C1 .13 .8 0 .5 0S0 .13 0 .32 .2 .63 .48 .63C.75 .63 .94 .52 .99 .34'
}
type Figure=[digit:number,from:number,to:number]
/** Outer edges of every digit, and the top and bottom of its line. */
const LARGE:[Figure[],number,number][]=[
 [[[1,-1.48,-.93],[2,-.55,1.6]],12.15,9.18],[[[1,5.17,5.73]],10.74,7.9],[[[2,8.35,10.45]],7.05,4.2],
 [[[3,9.95,12.07]],1.42,-1.48],[[[4,8.17,10.57]],-3.75,-6.67],[[[5,4.33,6.47]],-7.75,-10.67],
 [[[6,-1.1,1.02]],-9.15,-12.05],[[[7,-6.45,-4.4]],-7.7,-10.55],[[[8,-10.42,-8.3]],-3.75,-6.7],
 [[[9,-12.13,-10]],1.62,-1.27],[[[1,-10.83,-10.27],[0,-9.95,-7.6]],6.98,4.12],[[[1,-6.4,-5.83],[1,-4.95,-4.4]],10.75,7.9]
]
const SMALL:[Figure[],number,number][]=[
 [[[2,-1.27,-.18],[4,-.13,1.12]],8.37,6.87],[[[1,3.02,3.27],[3,3.62,4.67]],7.47,6],[[[1,5.87,6.12],[4,6.42,7.67]],4.52,3.04],
 [[[1,6.85,7.1],[5,7.43,8.55]],.77,-.7],[[[1,5.95,6.2],[6,6.52,7.65]],-3.07,-4.52],[[[1,3.17,3.42],[7,3.75,4.82]],-5.9,-7.35],
 [[[1,-.9,-.65],[8,-.38,.82]],-6.72,-8.2],[[[1,-4.8,-4.55],[9,-4.25,-3.1]],-5.7,-7.17],[[[2,-7.95,-6.87],[0,-6.73,-5.53]],-3.02,-4.5],
 [[[2,-8.7,-7.62],[1,-7.22,-6.97]],.82,-.65],[[[2,-7.85,-6.78],[2,-6.62,-5.52]],4.5,3.05],[[[2,-5.42,-4.35],[3,-4.18,-3.05]],7.32,5.84]
]
function numerals(c:CanvasRenderingContext2D,list:typeof LARGE,pen:number){
 c.lineWidth=pen;c.lineCap=c.lineJoin='round'
 for(const [figures,top,bottom] of list)for(const [digit,from,to] of figures){
  const w=Math.max(.001,to-from-pen),line=new Path2D()
  line.addPath(new Path2D(FIGURES[digit]),new DOMMatrix([w,0,0,top-bottom-pen,digit===1?(from+to)/2:from+pen/2,-top+pen/2]))
  c.stroke(line)
 }
}

const DIAL=15.2
// Triangles: base and tip from the centre, and half of the base. Longer at 12, 3, 6 and 9.
const triangle=(i:number):[number,number,number]=>i%3?[14.47,13.12,.7]:[14.62,12.85,.6]
let faces:{dial:T.Material;mark:T.Material}|undefined
function finishes(){
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
  c.fillStyle='#141415';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle='#f0f1ef'
  numerals(c,LARGE,.55);numerals(c,SMALL,.27)
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5){c.lineWidth=.25;c.lineCap='round';c.beginPath();c.moveTo(0,-12.92);c.lineTo(0,-14.24);c.stroke()}
   else{
    // The tan paint sits on a white one that shows around it.
    const [base,tip,w]=triangle(i/5)
    c.beginPath();c.moveTo(-w,-base);c.lineTo(w,-base);c.lineTo(0,-tip);c.closePath();c.fill()
   }
   c.restore()
  }
  c.save();c.translate(0,-3.97);wordmark(c);c.restore()
  c.font='600 .66px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  // Upright letters along the edge, by their angle from 6 o'clock.
  for(const [letter,at] of [['S',-11.95],['W',-9.95],['I',-8.3],['S',-6.95],['S',-5.2],['M',4.95],['A',7.05],['D',9.05],['E',10.95]] as const){
   const t=at*pi/180
   c.save();c.translate(14.72*sin(t),14.72*cos(t));c.rotate(-t);c.fillText(letter,0,0);c.restore()
  }
 })
 const logo=canvasTex(1024,128,c=>{
  c.translate(512,64);c.scale(1024/9,1024/9)
  c.strokeStyle='#3f4245';wordmark(c)
 })
 const mark=new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false})
 Object.assign(mark.userData,{shared:true,noShadow:true})
 return {dial:sharedStd({map,roughness:.82,metalness:0,envMapIntensity:.22}),mark}
}

const edge=traced([[-3.5,18.8],[0,19],[3.5,18.8],[5,18.47],[6,18.15],[7,17.79],[8,17.35],[9,16.88],[10,16.39],[11,15.93],[12,15.48],[13,15.07],[14,14.69],
 [15,14.34],[16,14.02],[17,13.72],[18,13.48],[19,13.22],[20,13.01],[21,12.82],[22,12.65],[23.45,12.47]])
// Top and bottom of the flank, read from a side view.
const top=traced([[-4,7.62],[0,7.66],[5,7.6],[10,7.1],[15,5.95],[20,4.45],[23.45,3.2]])
const bottom=traced([[-4,2.72],[0,2.75],[5,2.6],[10,1.95],[15,.85],[20,-.25],[23.45,-.7]])
const BAR={y:21.6,z:1.25,r:.7}

function casework(root:T.Object3D){
 put(root,polar([[.01,0],[14.4,0],[14.7,.12],[16.2,.75],[16.7,.95],[16.75,1.7],[18.1,2.35],[18.75,2.75],[18.98,3.1],[19,3.5],[19,7.3],[18.93,7.52],[18.75,7.6],
  [18.36,7.62],[18.3,7.5],[18.24,7.62],[18.24,8.02],[18.21,8.1],[18.12,8.18],[16.9,8.8],[16.78,8.83],[16.66,8.8],[16.58,8.74],[16.2,8.45],[16.1,8.4]]),matt)
 buildLugs(root,{inner:10.05,length:23.45,clip:18.4,edge,top,bottom,fall:.12,belly:.03,bevel:.16,tip:.4,face:matt,flank:matt})
 for(const sx of [-1,1])for(const sy of [-1,1]){
  // The bars sit in holes drilled through the lugs.
  const hole=groupAt(root,sx*11.6,sy*BAR.y,BAR.z)
  put(hole,new T.CylinderGeometry(.42,.42,2.32,24).rotateZ(pi/2),MAT.darkVoid)
 }
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.5,.5,20.2,24).rotateZ(pi/2),MAT.steel,0,sy*BAR.y,BAR.z)
 // Polished wall down to the dial, which mirrors the minute track.
 put(root,polar([[16.1,8.4],[16.02,8.1],[15.25,7],[15.12,6.9]]),wall).receiveShadow=false
 put(root,grid(256,24,(u,v)=>[sin(u*tau)*16.3*v,cos(u*tau)*16.3*v,9.5-.85*v*v]),MAT.crystal).renderOrder=1

 const crown=groupAt(root,18.9,0,5.2)
 crown.rotation.y=pi/2
 put(crown,polar([[1.9,0],[1.9,.5],[2.7,.52]]),matt)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,36,[rib(2.72,.45,.02),rib(3.18,.75,.3),rib(3.18,3.3,.3),rib(2.86,3.72,.02)],matt)
 put(crown,polar([[2.86,3.7],[2.72,3.8],[2.4,3.86],[0,3.98]]),matt)
 // Two stars joined into an H.
 const star:Pair[]=[[.12,-.16],[.42,-.38],[.62,-1.55],[.9,-.42],[1.95,-.02],[.98,.3],[.78,1.55],[.46,.42],[.12,.16]]
 slab(crown,[...star,...[...star].reverse().map(([x,y]):Pair=>[-x,y])],matt,3.9,.1,.03)
}

const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().map(([x,y]):Pair=>[-x,y])]
const white=sharedStd({color:0xf2f3f1,roughness:.42,metalness:0,envMapIntensity:.45})

function dialwork(root:T.Object3D){
 const {dial:face}=faces??=finishes(),dial=groupAt(root,0,0,6.9)
 put(dial,new T.CircleGeometry(DIAL,160),face).castShadow=false
 const lume=MAT.sandLume
 for(let i=0;i<12;i++){
  const [base,tip,w]=triangle(i)
  slab(groupAt(dial,0,0,0,-i*pi/6),[[-w+.12,base-.07],[0,tip+.17],[w-.12,base-.07]],lume,.02,.04,.01)
 }
 // White sword hands with a drawn-out point. Lume fills the blade.
 const hour=handAt(dial,'hour',.4,53.9*pi/180)
 slab(hour,outline([[.42,.4],[.5,1.6],[.71,6.75],[.27,7.55],[.1,8.5]]),white,0,.12,.015)
 slab(hour,outline([[.27,2],[.44,6.65],[.13,7.4]]),lume,.13,.02,.006)
 coin(hour,white,1.1,0,.16)
 const minute=handAt(dial,'minute',.72,-54.2*pi/180)
 slab(minute,outline([[.38,.4],[.41,1.6],[.58,10.35],[.22,11.2],[.08,12.55]]),white,0,.12,.015)
 slab(minute,outline([[.19,1.95],[.34,10.25],[.1,11]]),lume,.13,.02,.006)
 coin(minute,white,.98,0,.15)
 const seconds=handAt(dial,'seconds',1.04,139.9*pi/180)
 slab(seconds,outline([[.13,-4.6],[.1,10.7]]),white,0,.07,.012)
 slab(seconds,[[-.4,10.75],[-.1,10.45],[.1,10.45],[.4,10.75],[.05,13],[-.05,13]],lume,.01,.06,.01)
 coin(seconds,white,.97,0,.095,0,-5.35)
 coin(seconds,white,.74,-.04,.2);coin(seconds,MAT.steelHand,.5,.16,.03)
 coin(dial,MAT.steel,.24,1.2,.05);coin(dial,MAT.darkVoid,.08,1.25,.01)
}

const THICK=1.2,LIFT=natoLift(THICK)
let strap:ReturnType<typeof strapLeather>&{webbing:T.Material}|undefined
export function khakiField(a:number,b:number){
 const root=new T.Group(),watch=groupAt(root,0,0,LIFT)
 casework(watch)
 dialwork(watch)
 strap??={webbing:webbing(20.2,'#77724e','#211f0f'),...strapLeather(0x5c3626,'#7d4a35','#5c3626')}
 const bar={...BAR,z:BAR.z+LIFT},{webbing:web,...leather}=strap,{mark}=faces!
 fitBand(root,a,b,(band,a,b)=>buildNato(band,{
  path:new BandPath(wristCurve(a,b,...overBar(bar,THICK),1.25)),a,b,width:19.9,thick:THICK,bar,lift:LIFT,
  webbing:web,...leather,seam:13.5,keepers:[17.8,19.6],
  buckle:{metal:metal('steel','satin'),bow:()=>0,bar:4.2,depth:1.9,square:true,prong:2.9,frame:{shape:squareFrame(4.2,2.5),reach:6.3},mark:{material:mark,w:14.6,h:1.83}}
 }))
 return root
}

export const models:Models={
 'hamilton-khaki-field-38':khakiField
}
