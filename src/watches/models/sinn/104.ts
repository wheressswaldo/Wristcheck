import * as T from 'three'
import {windowTex} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {around,discRecess,engravedInsert} from '../../engraving.ts'
import {coin,crownRib,facing,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,smooth,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {AUTOMATIK,BEZEL,SINN} from '../../print/sinn-104-print.ts'
import {buildStrap,roundEnds} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Sinn 104 St Sa I, 104.010. Plan sizes come from Sinn's front picture at 27.45 px/mm,
// heights from Sinn's two side pictures at 15.9 px/mm.
const {sin,cos,max,round,sqrt,PI:pi}=Math
const {steel}=MAT
const turned=metal('steel','turned'),soft=metal('steel','soft'),blued=metal('blued','polish')
const DIAL_Z=8.35,DIAL=15.05,FLANK=19.85

const wordmark=(c:CanvasRenderingContext2D,width:number)=>{
 // Centred on its own middle.
 c.save();c.scale(width/6.35,width/6.35);c.translate(.48,6.95);c.fill(new Path2D(SINN),'evenodd');c.restore()
}

/* ---------- Case ---------- */

const outer=traced([[13,14.98],[14.5,14.72],[18,13.94],[21.9,13.05],[23.4,12.7]])
const edge=(y:number)=>y<13?sqrt(FLANK**2-y*y):outer(y)
const straight=(points:Pair[])=>(y:number)=>{
 let i=0
 while(i<points.length-2&&y>points[i+1][0])i++
 const [y0,z0]=points[i],[y1,z1]=points[i+1]
 return z0+(z1-z0)*(y-y0)/(y1-y0)
}

const crownMark=once(()=>engraving(4,4,c=>{
 // The angular S of the crown.
 c.lineWidth=.42;c.lineCap='butt';c.lineJoin='round';c.strokeStyle='#77777a'
 c.stroke(new Path2D('M.85 -.62V-.95Q.85 -1.15 .65 -1.15H-.65Q-.85 -1.15 -.85 -.95V-.2Q-.85 0 -.65 0H.65Q.85 0 .85 .2V.95Q.85 1.15 .65 1.15H-.65Q-.85 1.15 -.85 .95V.62'))
}))

function housing(root:T.Group){
 put(root,polar([[17,7.75],[19.45,7.75],[19.45,7.2]]),steel)
 put(root,polar([[19.45,7.2],[19.72,7.18],[FLANK,7.05],[FLANK,2.25],[19.72,2.1],[19.2,2.06]]),steel)
 buildLugs(root,{
  inner:10.04,length:23.4,clip:19.4,edge,
  top:straight([[0,7.15],[12.6,7.15],[23.4,3.05]]),
  bottom:straight([[0,2.12],[13,2.12],[19.8,-.14],[23.4,-.14]]),
  guard:squareGuard(edge,21.1,3.25,4.9,6.3,1),
  tip:.35,rake:1.42,bevel:.32,fall:.12,belly:.03,face:steel,flank:steel
 })
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.42,.42,20.3,24).rotateZ(pi/2),soft,0,sy*(BAR.y-1.1),BAR.z-.1)

 const crown=groupAt(root,20,0,4.4)
 crown.rotation.y=pi/2
 put(crown,polar([[2.45,.62],[1.95,.6],[1.95,-.6]]),steel)
 flutes(crown,22,[crownRib(2.45,.6,.02),crownRib(2.92,.82,.3),crownRib(2.92,3.2,.3),crownRib(2.6,3.46,.02)],steel)
 put(crown,polar([[0,4.5],[.9,4.42],[1.7,4.18],[2.3,3.82],[2.62,3.44]]),steel)
 const mark=grid(12,12,(u,v)=>{const x=(u-.5)*4,y=(v-.5)*4;return [x,y,4.53-.1*(x*x+y*y)]})
 put(crown,mark,crownMark())
}

/* ---------- Bezel ---------- */

/** Twelve polished lands with seven grooves between each two. */
function rim(){
 const cuts:Pair[]=[[-15,0],[-12,0],[-8.8,0]]
 for(let i=-3;i<=3;i++)for(const [at,cut] of [[-.75,0],[-.45,.72],[-.2,1],[.2,1],[.45,.72],[.75,0]] as Pair[])cuts.push([i*2.62+at,cut])
 const rows:[number,number,number][]=[[19.72,10.22,0],[20.02,10.24,0],[20.05,10.24,.02],[20.4,10.12,.3],[20.5,9.95,.32],[20.5,8,.32],[20.42,7.86,.26],[20.1,7.8,0],[19,7.8,0]]
 // Extra points keep the lands round.
 for(const at of [8.8,10.8,12.9])cuts.push([at,0])
 const n=12*cuts.length
 return grid(n,rows.length-1,(u,v)=>{
  const i=round(u*n),[at,cut]=cuts[i%cuts.length],t=(Math.floor(i/cuts.length)*30+15+at)*pi/180
  const [r,z,depth]=rows[round(v*(rows.length-1))],q=r-depth*cut
  return [q*sin(t),q*cos(t),z]
 })
}
const IN=16.48,OUT=19.72,HIGH=10.72,LOW=10.26
const insertZ=(r:number)=>HIGH+(LOW-HIGH)*(r-IN)/(OUT-IN)

const bezelFaces=once(()=>({
 insert:sharedStd({map:dialCanvas(2048,20,c=>{
  c.fillStyle='#0c0c0d';c.fillRect(-20,-20,40,40)
  c.fillStyle='#c9cacd'
  c.fill(new Path2D(BEZEL),'evenodd')
  for(let i=1;i<60;i++)if(i%5){c.save();c.rotate(i*tau/60);c.fillRect(-.155,-17.72,.31,.98);c.restore()}
 }),roughness:.34,metalness:.05,envMapIntensity:.42}),
 // The polished wall round the dial mirrors black.
 wall:sharedStd({color:0x2a2b2e,roughness:.24,metalness:.75,envMapIntensity:.5})
}))

function bezel(root:T.Group){
 const {insert,wall}=bezelFaces()
 put(root,rim(),steel)
 const ring=polar([[IN,HIGH],[OUT,LOW]])
 const {uv,position}=ring.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/40,.5+position.getY(i)/40)
 put(root,ring,insert)
 put(root,polar([[DIAL-.05,DIAL_Z-.05],[15.5,10.45]]),wall)
 put(root,polar([[15.5,10.45],[15.56,10.66],[15.7,10.8],[15.95,10.88],[16.2,10.87],[16.4,10.8],[IN+.02,10.6]]),steel)
 // The luminous key mark lies on the slope of the insert.
 const pip=groupAt(root,0,18.1,insertZ(18.1)-.02)
 pip.rotation.x=-Math.atan((HIGH-LOW)/(OUT-IN))
 slab(pip,[[-1.62,1.08],[-1.72,.98],[-.1,-1.08],[.1,-1.08],[1.72,.98],[1.62,1.08]],MAT.lumeGreen,0,.03,.015)
 // Three screws hold the bezel.
 for(const at of [60,180,300]){
  const a=at*pi/180,screw=groupAt(root,20.5*sin(a),20.5*cos(a),8.55)
  screw.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sin(a),cos(a),0))
  coin(screw,MAT.darkVoid,.62,-.03,.05);coin(screw,soft,.5,0,.05)
  put(screw,new T.PlaneGeometry(.16,.94),MAT.darkVoid,0,0,.076).rotation.z=.6
 }
 put(root,polar([[.001,11.9],[4,11.83],[8,11.61],[12,11.24],[14.5,10.93],[15.35,10.8],[15.58,10.68]]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

// Skeletons of the wide square letters and figures on both wheels, inside a square of 1.
const BOWL='M.28 0H.72C.93 0 1 .08 1 .28V.72C1 .92 .93 1 .72 1H.28C.07 1 0 .92 0 .72V.28C0 .08 .07 0 .28 0Z'
const TYPE:Record<string,string>={
 A:'M0 1L.44 0H.56L1 1M.17 .66H.83',D:'M0 0H.68C.92 0 1 .1 1 .3V.7C1 .9 .92 1 .68 1H0Z',E:'M1 0H0V1H1M0 .48H.92',F:'M1 0H0V1M0 .48H.88',
 H:'M0 0V1M1 0V1M0 .48H1',I:'M.5 0V1',M:'M0 1V0L.5 .62L1 0V1',N:'M0 1V0L1 1V0',O:BOWL,
 R:'M0 1V0H.72C.92 0 1 .07 1 .25V.3C1 .48 .92 .55 .72 .55H0M.6 .55L1 1',
 S:'M.97 .22C.97 .06 .88 0 .7 0H.28C.09 0 .02 .07 .02 .24S.09 .48 .28 .48H.72C.92 .48 1 .56 1 .74S.92 1 .72 1H.28C.09 1 0 .94 0 .76',
 T:'M0 0H1M.5 0V1',U:'M0 0V.72C0 .92 .07 1 .28 1H.72C.93 1 1 .92 1 .72V0',W:'M0 0L.25 1L.5 .1L.75 1L1 0',
 0:BOWL,1:'M0 .24L.6 0V1',2:'M.02 .24C.02 .06 .1 0 .28 0H.72C.91 0 .98 .08 .98 .25S.9 .48 .7 .5L.3 .53C.09 .55 0 .63 0 .8V1H1',
 3:'M.02 .2C.04 .05 .12 0 .3 0H.7C.9 0 .97 .07 .97 .24S.89 .48 .7 .48H.33M.7 .48C.92 .48 1 .56 1 .74S.92 1 .7 1H.28C.09 1 0 .95 0 .78',
 4:'M.76 1V0L0 .71H1',5:'M.95 0H.08V.42H.72C.92 .42 1 .5 1 .71S.92 1 .7 1H.28C.09 1 0 .95 0 .78',
 6:'M.95 .2C.93 .05 .86 0 .7 0H.28C.07 0 0 .08 0 .28V.72C0 .92 .07 1 .28 1H.72C.93 1 1 .92 1 .72S.93 .44 .72 .44H0',
 7:'M0 0H1L.36 1',8:'M.3 .48C.12 .48 .05 .41 .05 .24S.12 0 .3 0H.7C.88 0 .95 .07 .95 .24S.88 .48 .7 .48H.3C.08 .48 0 .56 0 .74S.08 1 .3 1H.7C.92 1 1 .92 1 .74S.92 .48 .7 .48',
 9:'M.05 .8C.07 .95 .14 1 .3 1H.72C.93 1 1 .92 1 .72V.28C1 .08 .93 0 .72 0H.28C.07 0 0 .08 0 .28S.07 .56 .28 .56H1'
}
/** Prints characters of the given widths, centred on X. */
function squares(c:CanvasRenderingContext2D,text:string,widths:number[],x:number,height:number,pen:number,gap:number){
 let at=x-(widths.reduce((a,b)=>a+b,0)+gap*(text.length-1))/2
 const line=new Path2D()
 for(const [i,letter] of [...text].entries()){
  line.addPath(new Path2D(TYPE[letter]),new DOMMatrix([max(.001,widths[i]-pen),0,0,height-pen,at+pen/2,-(height-pen)/2]))
  at+=widths[i]+gap
 }
 c.lineWidth=pen;c.lineJoin='round';c.lineCap='butt';c.stroke(line)
}
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']
const WIDE:Record<string,number>={M:1.4,W:1.6,I:.2,E:1.08,F:1.08}
const DAY:Pair=[3.72,8.42],DATE:Pair=[8.8,11.6],TALL=1.06
const MID=7.66,SPAN=8.1

const faces=once(()=>({
 dial:sharedStd({map:dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#090808';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  const ink='#eceded'
  c.fillStyle=ink
  for(let i=0;i<300;i++){
   c.save();c.rotate(i*tau/300)
   if(i%25===0)c.fillRect(-.26,-14.42,.52,1)
   else if(i%5===0)c.fillRect(-.055,-14.42,.11,2.2)
   else c.fillRect(-.055,-14.42,.11,1.04)
   c.restore()
  }
  c.fill(new Path2D(SINN),'evenodd');c.fill(new Path2D(AUTOMATIK),'evenodd')
  // Text along the lower edge reads from left to right, with its feet outward.
  const arc=(text:string,from:number,to:number)=>{
   c.font='600 .8px Arial, Helvetica, sans-serif';c.textAlign='left';c.textBaseline='alphabetic'
   const width=c.measureText(text).width
   for(let i=0;i<text.length;i++){
    const at=c.measureText(text.slice(0,i)).width+c.measureText(text[i]).width/2
    c.save();c.rotate(-(from+(to-from)*at/width)*pi/180);c.textAlign='center';c.fillText(text[i],0,11.42);c.textAlign='left';c.restore()
   }
  }
  arc('Made in',-19.3,-6.3);arc('Germany',6.6,21.6)
  c.strokeStyle=ink;c.lineWidth=.115
  c.strokeRect(3.44,-1.34,8.42,2.68)
  c.beginPath();c.moveTo(8.61,-1.34);c.lineTo(8.61,1.34);c.stroke()
  for(const [l,r] of [DAY,DATE])c.clearRect(l,-TALL,r-l,2*TALL)
 }),alphaTest:.5,roughness:.66,metalness:0,envMapIntensity:.12}),
 wheels:sharedStd({map:windowTex(SPAN,2.3,{date:8,weekday:1},(c,roll)=>{
  c.fillStyle='#101011';c.fillRect(-SPAN/2,-1.2,SPAN,2.4)
  c.translate(-MID,0);c.strokeStyle='#e6e7e8'
  roll('weekday',[DAY[0]-.02,-1.15,DAY[1]-DAY[0]+.04,2.3],value=>squares(c,DAYS[value],[...DAYS[value]].map(l=>WIDE[l]??1.2),6.12,1.36,.15,.25))
  roll('date',[DATE[0]-.02,-1.15,DATE[1]-DATE[0]+.04,2.3],value=>{
   const text=String(value)
   squares(c,text,[...text].map(l=>l==='1'?.55:text.length>1?1.05:1.52),10.18,1.38,.15,.2)
  })
 }),roughness:.6,envMapIntensity:.3}),
 cut:sharedStd({color:0x17171a,roughness:.55,envMapIntensity:.4,side:T.DoubleSide}),
 // The hands are lacquered white.
 white:sharedStd({color:0xf0f0ef,roughness:.42,metalness:0,envMapIntensity:.45})
}))

function dial(root:T.Group){
 const {dial:face,wheels,cut}=faces(),p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,160),face).castShadow=false
 const deep=.24
 put(p,new T.PlaneGeometry(SPAN,2.3),wheels,MID,0,-deep).castShadow=false
 for(const [l,r] of [DAY,DATE])for(const [a,b,out] of [[[l,-TALL],[r,-TALL],[0,1,0]],[[r,-TALL],[r,TALL],[-1,0,0]],[[r,TALL],[l,TALL],[0,-1,0]],[[l,TALL],[l,-TALL],[1,0,0]]] as [Pair,Pair,[number,number,number]][])
  put(p,facing(grid(1,1,(u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,-v*deep]),out),cut).castShadow=false
 for(let i=0;i<12;i++){
  const from=i===3?12.2:10.68
  slab(groupAt(p,0,0,0,-i*tau/12),[[-.51,from],[.51,from],[.51,13.3],[-.51,13.3]],MAT.lumeGreen,.005,.05,.01)
 }
 hands(p)
}

function hands(p:T.Object3D){
 const {white}=faces()
 // Syringe hands: a broad lit body between a waisted neck and a needle.
 for(const [name,z,angle,shoulder,tip,half,glass] of [['hour',.42,57.8,6.72,10.2,.8,.53],['minute',.78,-46,9.4,13.55,.74,.49]] as const){
  const g=handAt(p,name,z,angle*pi/180)
  const outline=mirror([[.4,.4],...smooth([[.4,1.3],[.42,1.78],[half,2.05]],5),[half,shoulder],...smooth([[half-.1,shoulder+.1],[.22,shoulder+.32],[.13,shoulder+.75]],5),[.11,tip]])
  const slot=mirror([[glass,2.42],[glass,shoulder-.1],[.12,shoulder+.22]])
  put(g,shapeWithHoles(outline,[slot],.11,.025),white)
  slab(g,slot,MAT.mintLume,.02,.1,.004)
  coin(g,white,name==='hour'?1.52:1.14,-.04,.17)
 }
 const g=handAt(p,'seconds',1.14,-224.1*pi/180)
 // A leaf-shaped tail, a needle and a lit lance.
 const outline=mirror([[.03,-4.9],[.36,-3.95],[.13,-1.6],[.115,1],[.1,9],[.8,9.72],[.13,11.65],[.09,13.62]])
 const slot=mirror([[.1,9.28],[.52,9.78],[.06,11.2]])
 put(g,shapeWithHoles(outline,[slot],.07,.02),white)
 slab(g,slot,MAT.mintLume,.01,.065,.004)
 coin(g,white,.74,-.1,.24)
 coin(g,soft,.19,.13,.03);coin(g,MAT.darkVoid,.09,.16,.012)
}

/* ---------- Back ---------- */

const cone=(r:number)=>r<15.6?0:-(r-15.6)*.34
const backFaces=once(()=>({
 text:engraving(39,39,c=>{
  c.fillStyle='#626264'
  c.save();c.translate(0,-17.05);wordmark(c,6);c.restore()
  c.font='300 1.7px "Arial Narrow", Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  // Clockwise with the tops outward, between the measured ends in degrees. Each letter takes its own width.
  for(const [text,from,to] of [['EDELSTAHL',35,67],['WASSERDICHT',96,134],['20 BAR',171,189],['AUTOMATIK',228,260],['104.00000',290,320]] as const){
   const all=c.measureText(text).width
   for(let i=0;i<text.length;i++){
    const at=c.measureText(text.slice(0,i)).width+c.measureText(text[i]).width/2
    c.save();c.rotate((from+(to-from)*at/all)*pi/180);c.scale(.86,1);c.fillText(text[i],0,-17.1);c.restore()
   }
  }
 }),
 plate:sharedStd({map:canvasTex(1024,1024,c=>{
  c.scale(1024/26,1024/26);c.translate(13,13)
  const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  disc(0,0,13,'#6d6e70');disc(0,0,12.3,'#b9babc')
  // Overlapping pearls on the plate.
  c.strokeStyle='rgba(240,240,240,.28)';c.lineWidth=.07
  for(let y=-12;y<12;y+=1.5)for(let x=-12;x<12;x+=1.5)for(const r of [.35,.65,.95]){c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}
  // Balance under its cock, as seen above the rotor.
  disc(0,-6.3,5.3,'#4a4a4c')
  c.strokeStyle='#c39a42';c.lineWidth=.45;c.beginPath();c.arc(0,-6.3,4.8,0,tau);c.stroke()
  c.lineWidth=.3;c.beginPath();c.moveTo(-3.3,-9.6);c.lineTo(3.3,-3);c.moveTo(3.3,-9.6);c.lineTo(-3.3,-3);c.stroke()
  c.fillStyle='#d3d4d5';c.strokeStyle='#56575a';c.lineWidth=.1
  for(const d of ['M-11 -4.8L-6 -7.4L-2 -7.6Q1.8 -8.4 2.1 -6.2Q2 -3.9 -1.5 -4.2L-6.8 -4.4L-9.6 -.4L-12.4 -.4Z','M-7.2 1V-2.4Q-6.8 -4.2 -4.5 -4.2H3.2Q5.8 -4.6 7.4 -2.6L8 1Z']){const s=new Path2D(d);c.fill(s);c.stroke(s)}
  disc(0,-6.3,1.6,'#e4e4e2');disc(0,-6.3,.95,'#b9a24c');disc(0,-6.3,.55,'#8c1f4f')
  c.strokeStyle='#a5762c';c.lineWidth=.5;c.beginPath();c.arc(3.2,-1.6,2.7,-1.2,.5);c.stroke()
  for(const [x,y] of [[-7.7,-6.2],[-7.4,-4.1],[-4.3,-3.1],[7.4,-5.8],[7.5,-.5]] as Pair[]){
   disc(x,y,.72,'#e8e8e8');disc(x,y,.6,'#33479b');c.save();c.translate(x,y);c.rotate(x*2);c.fillStyle='#10131f';c.fillRect(-.6,-.09,1.2,.18);c.restore()
  }
 }),metalness:.45,roughness:.42,envMapIntensity:.6}),
 rotor:sharedStd({map:canvasTex(1024,1024,c=>{
  c.scale(1024/26,1024/26);c.translate(13,13)
  c.fillStyle='#c79a3d';c.fillRect(-13,-13,26,26)
  // Striped bridge inside, rays on the weight.
  for(let x=-7;x<7;x+=1.6){const s=c.createLinearGradient(x,0,x+1.6,0);s.addColorStop(0,'#a97d2c');s.addColorStop(.7,'#d9b157');s.addColorStop(1,'#e6c67a');c.fillStyle=s;c.fillRect(x,-13,1.61,26)}
  const random=seeded(104),ring=(r0:number,r1:number,base:string,light:number)=>{
   c.save();c.beginPath();c.arc(0,0,r1,0,tau);c.arc(0,0,r0,0,tau,true);c.clip()
   c.fillStyle=base;c.fillRect(-13,-13,26,26);c.lineWidth=.05
   for(let i=0;i<900;i++){const a=random()*tau;c.strokeStyle=random()<.5?`rgba(255,232,165,${light})`:'rgba(95,60,8,.22)';c.beginPath();c.moveTo(0,0);c.lineTo(13*cos(a),13*sin(a));c.stroke()}
   c.restore()
  }
  ring(7.3,9.7,'#b8872f',.3);ring(9.7,13,'#d3a546',.35)
  c.strokeStyle='#7d5a1b';c.lineWidth=.08
  for(const r of [7.3,9.7]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.fillStyle='#1d1712';c.save();c.translate(0,5.05);wordmark(c,5.7);c.restore()
 }),metalness:.6,roughness:.36,envMapIntensity:.75})
}))

function back(root:T.Group){
 const b=groupAt(root)
 b.rotation.y=pi
 const {text,plate,rotor}=backFaces()
 // Rows of the lathe: a step at the glass, a flat inner ring and the sloping ring with the words.
 put(b,polar([[12.4,-1.4],[12.45,-.2],[12.65,-.04]]),steel)
 const notches=Array.from({length:6},(_,i)=>around(discRecess(.8),14.15,(i*60+30)*pi/180,true))
 engravedInsert(b,[[12.65,-.04],[15.55,-.01]],notches,turned,soft,{depth:.4,draft:.25})
 put(b,polar([[15.55,-.01],[15.65,-.1],[19,cone(19)]]),turned)
 put(b,polar([[19,cone(19)],[19.2,cone(19)-.2],[19.2,-2.1]]),steel)
 const g=grid(120,16,(u,v)=>{const r=15.7+v*3.2;return [r*sin(u*tau),r*cos(u*tau),cone(r)+.012]})
 const {uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/39,.5+position.getY(i)/39)
 put(b,facing(g,[0,0,1]),text)
 put(b,new T.PlaneGeometry(26,26),plate,0,0,-1.38)
 const weight=new T.Shape()
 weight.absarc(0,0,11.95,pi,tau,false)
 weight.lineTo(5.6,-.2);weight.bezierCurveTo(5.6,2.6,4,4.1,2.2,4.1);weight.lineTo(-2.2,4.1);weight.bezierCurveTo(-4,4.1,-5.6,2.6,-5.6,-.2);weight.lineTo(-11.95,-.2)
 const half=new T.ExtrudeGeometry(weight,{depth:.4,bevelThickness:.04,bevelSize:.04,bevelSegments:2,curveSegments:60})
 const map=half.attributes.uv,at=half.attributes.position
 for(let i=0;i<map.count;i++)map.setXY(i,.5+at.getX(i)/26,.5+at.getY(i)/26)
 put(b,half,rotor,0,0,-1.1)
 // The bearing of the rotor, with its toothed ring and blued screw.
 coin(b,soft,2.45,-.68,.1);put(b,new T.RingGeometry(1.95,2.08,96),MAT.darkVoid,0,0,-.555)
 flutes(b,30,[{valley:[1.72,-.6],ridge:[2.05,-.6]},{valley:[1.7,-.5],ridge:[2.02,-.5]}],soft)
 coin(b,soft,1.72,-.6,.1)
 coin(b,blued,.95,-.5,.05)
 put(b,new T.PlaneGeometry(1.8,.2),MAT.darkVoid,0,0,-.435).rotation.z=-.8
 put(b,new T.CircleGeometry(12.44,96),MAT.crystal,0,0,-.17).renderOrder=1
}

/* ---------- Strap ---------- */

const BAR={y:21.3,z:2.2}
const WIDTH=512,LONG=2048
const leather=once(()=>{
 // Oiled cowhide: a fine crackled grain, darker toward the edges, with thick cream thread.
 const paint=(c:CanvasRenderingContext2D,relief:boolean,sewn:boolean)=>{
  const random=seeded(1040)
  if(relief){c.fillStyle='#a8a8a8';c.fillRect(0,0,WIDTH,LONG)}
  else{
   const s=c.createLinearGradient(0,0,WIDTH,0)
   for(const [at,color] of [[0,'#22120e'],[.12,'#35201a'],[.5,'#3d261f'],[.88,'#35201a'],[1,'#22120e']] as const)s.addColorStop(at,color)
   c.fillStyle=s;c.fillRect(0,0,WIDTH,LONG)
   for(let i=0;i<70;i++){
    const x=random()*WIDTH,y=random()*LONG,r=40+random()*110,warm=random()<.5
    for(const oy of [0,y<150?LONG:-LONG]){
     const glow=c.createRadialGradient(x,y+oy,0,x,y+oy,r)
     glow.addColorStop(0,warm?'rgba(84,48,36,.2)':'rgba(16,8,6,.22)');glow.addColorStop(1,'rgba(40,20,15,0)')
     c.fillStyle=glow;c.fillRect(x-r,y+oy-r,2*r,2*r)
    }
   }
  }
  for(let i=0;i<15000;i++){
   // Short creases that run mostly across.
   const x=random()*WIDTH,y=random()*LONG,l=3+random()*7,a=(random()-.5)*2
   c.strokeStyle=relief?`rgba(${random()<.7?40:235},${40},${40},.4)`:random()<.6?'rgba(14,7,5,.3)':'rgba(112,72,58,.2)'
   if(relief){const v=random()<.7?50:225;c.strokeStyle=`rgba(${v},${v},${v},.4)`}
   c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke()
  }
  if(!sewn)return
  for(const x of [WIDTH*.125,WIDTH*.875]){
   c.fillStyle=relief?'rgba(40,40,40,.7)':'rgba(12,6,4,.55)';c.fillRect(x-9,0,18,LONG)
   for(let y=0;y<LONG;y+=64){
    c.save();c.translate(x,y+32);c.rotate(x<WIDTH/2?.09:-.09)
    c.fillStyle=relief?'#f4f4f4':'#d6caac';c.beginPath();c.roundRect(-8,-25,16,50,8);c.fill()
    if(!relief){c.fillStyle='rgba(120,100,70,.35)';for(let k=-2;k<3;k++){c.beginPath();c.ellipse(0,k*10,7,1.6,.5,0,tau);c.fill()}}
    c.restore()
   }
  }
 }
 const make=(sewn:boolean)=>{
  const map=canvasTex(WIDTH,LONG,c=>paint(c,false,sewn)),bumpMap=canvasTex(WIDTH,LONG,c=>paint(c,true,sewn))
  bumpMap.colorSpace=T.NoColorSpace
  for(const t of [map,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1)}
  return sharedStd({map,bumpMap,bumpScale:.8,roughness:.5,envMapIntensity:.5})
 }
 // Pale lining. The brown leather is folded round the bar and ends under it.
 const lining=canvasTex(256,1536,c=>{
  c.fillStyle='#d0a179';c.fillRect(0,0,256,1536)
  c.fillStyle='#2f1a15';c.fillRect(0,1536-7*16,256,7*16)
  c.fillStyle='#d9ccb0'
  for(const x of [32,224])for(let y=0;y<1424;y+=46)c.fillRect(x-2,y+5,4,36)
 })
 lining.wrapT=T.ClampToEdgeWrapping
 lining.repeat.set(1,12/96)
 return {
  strap:make(true),loop:make(false),lining:sharedStd({map:lining,roughness:.75,envMapIntensity:.35,side:T.DoubleSide}),
  mark:engraving(9,3.6,c=>{c.fillStyle='#343436';wordmark(c,7.4)})
 }
})
/** Sinn's polished buckle: a broad arched bar, rounded all over, with the name, on two slim arms. */
function arch(cover:Piece,inner:number,base:number){
 const out=inner+1.2,seat=cover.mount(0,base-.5)
 for(const side of [-1,1]){
  // Round rods that turn on the bar at the end of the strap.
  put(seat,new T.CapsuleGeometry(.6,11.8,8,20).scale(1.08,1,1.3),steel,side*(inner+.58),-.2,.75)
 }
 const near=(x:number)=>6.3-1.7*(x/out)**2,far=(x:number)=>11-3.1*(x/out)**2,sink=(y:number)=>.028*max(0,y-6)**2
 const height=(x:number,y:number)=>{
  const q=(2*y-near(x)-far(x))/(far(x)-near(x))
  return .35+1.4*sqrt(max(0,1-q*q))*sqrt(max(0,1-(x/out)**6))-sink(y)
 }
 const at=(u:number,v:number):[number,number]=>{
  const x=-out*cos(u*pi),q=-cos(v*pi)
  return [x,(near(x)+far(x)+q*(far(x)-near(x)))/2]
 }
 put(seat,facing(grid(72,28,(u,v)=>{const [x,y]=at(u,v);return [x,y,height(x,y)]}),[0,0,1]),steel)
 put(seat,facing(grid(36,8,(u,v)=>{const [x,y]=at(u,v);return [x,y,-.1-sink(y)]}),[0,0,-1]),soft)
 for(const [v,way] of [[0,-1],[1,1]])put(seat,facing(grid(72,1,(u,w)=>{const [x,y]=at(u,v);return [x,y,-.1-sink(y)+.45*w]}),[0,way,0]),steel)
 for(const u of [0,1])put(seat,facing(grid(12,1,(v,w)=>{const [x,y]=at(u,v);return [x,y,-.1-sink(y)+.45*w]}),[u?1:-1,0,0]),steel)
 put(seat,facing(grid(40,16,(u,v)=>{const x=(u-.5)*9,y=8.85+(v-.5)*3.6;return [x,y,height(x,y)+.012]}),[0,0,1]),leather().mark)
}
function prong(pin:Piece,base:number){
 const line=new T.CatmullRomCurve3([[-1.2,.7],[.2,1.9],[2.4,2.1],[5,1.85],[6.45,1.3]].map(([y,z])=>new T.Vector3(0,y,z))),seat=pin.mount(0,base)
 put(seat,new T.TubeGeometry(line,32,.58,16),steel)
 put(seat,new T.SphereGeometry(.58,20,14),steel,0,6.45,1.3)
}

function sinn104(a:number,b:number){
 const root=new T.Group()
 housing(root);back(root);bezel(root);dial(root)
 const {strap,loop,lining}=leather()
 fitBand(root,a,b,(band,a,b)=>{
  let height=0
  buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.95)),width:19.9,buckleWidth:18,thick:3.2,padding:1,rolled:true,material:strap,lining,
  holes:{pitch:6.5,before:4,after:2,shape:()=>new T.CircleGeometry(.95,24)},
  keepers:[{at:14.5,length:6},{at:23,length:6}],
  buckle:{metal:steel,bow:()=>0,bar:4.4,depth:1.8,loop,bent:{at:0,build(cover,inner,base){height=base;arch(cover,inner,base)},tongue:pin=>prong(pin,height)}}
  })
  // The rolled end lies close to the round case.
  roundEnds(band,20.8,.7)
 })
 return root
}

export const models:Models={
 'sinn-104':sinn104
}
