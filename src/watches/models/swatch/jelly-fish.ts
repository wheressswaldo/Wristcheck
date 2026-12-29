import * as T from 'three'
import {box,coin,groupAt,handAt,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {SWATCH} from '../../print/swatch-print.ts'
import {gent} from '../swatch.ts'

const {cos,sin,PI}=Math
function finishes(){
 const paint=(color:number,metalness=0)=>sharedStd({color,metalness,roughness:.39,envMapIntensity:.65})
 const polymer=(opacity:number,roughness:number)=>sharedStd({
  color:0xfffaf4,roughness,transparent:true,opacity,depthWrite:false,side:T.DoubleSide
 })
 const cellFace=sharedStd({metalness:.45,roughness:.48,map:dialCanvas(512,5.05,c=>{
  const g=c.createLinearGradient(-4,-3,4,3)
  for(const [i,v] of ['#8f8e8b','#e5e3dd','#aaa8a6','#d8d7d3','#93918e'].entries())g.addColorStop(i/4,v)
  c.fillStyle=g;c.fillRect(-6,-6,12,12)
  c.fillStyle='#bbb9b6';c.textAlign='center';c.font='bold .8px Arial'
  c.fillText('swatch',0,-2.35)
 })})
 const track=sharedStd({metalness:.28,roughness:.45,map:dialCanvas(1536,13.8,c=>{
  c.fillStyle='#d1d0cf';c.fillRect(-14,-14,28,28)
  c.fillStyle='#100f10'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   const w=i%5?.044:.21
   c.save();c.rotate(i*tau/60);c.fillRect(-w/2,-13.05,w,1.57);c.restore()
  }
  // Set letter by letter round the ring: a trace this small closes the counters of the 9 and the 8.
  c.font='600 .66px Arial';c.textAlign='center'
  const line=[...'SWATCH AG 1985'],widths=line.map(l=>c.measureText(l).width),fit=6.15/widths.reduce((sum,w)=>sum+w,0)
  let along=-2.6
  for(const [i,l] of line.entries()){
   c.save();c.rotate((along+widths[i]*fit/2)/13.25);c.translate(0,-13.2);c.scale(fit,1);c.fillText(l,0,0);c.restore()
   along+=widths[i]*fit
  }
  c.beginPath();c.arc(-3.55,-13,.42,0,tau);c.lineWidth=.055;c.stroke()
  c.beginPath();c.arc(-3.54,-13,.19,.75,tau-.75);c.lineWidth=.08;c.stroke()
  c.save();c.translate(0,12.52);c.scale(1.1,1.08);c.translate(.08,7.32)
  c.fill(new Path2D(SWATCH),'evenodd');c.restore()
  c.font='500 .65px Arial';c.textAlign='center'
  c.scale(3.68/c.measureText('SWISS').width,1);c.fillText('SWISS',0,13.62)
 })})
 return {cellFace,track,shell:polymer(.35,.19),strap:polymer(.39,.48),carrier:polymer(.075,.32),
  frost:sharedStd({color:0xd9d9d6,roughness:.62,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide}),
  tan:paint(0xbca983,.2),
  silver:paint(0xbdbdbf,.27),brass:paint(0xffda91,.24),wire:paint(0xc45528,.37),
  red:paint(0xca0022),blue:paint(0x0064ac),yellow:paint(0xffd50a)}
}
let materials:ReturnType<typeof finishes>
const circle=(x:number,y:number,r:number,n=32):Pair[]=>Array.from({length:n},(_,i)=>[x+r*cos(tau*i/n),y+r*sin(tau*i/n)])

function movement(root:T.Group){
 const {cellFace,track,shell,silver,brass,wire,red,blue,yellow,carrier,frost,tan}=materials
 // Transparent movement carrier and the two cross pins visible through the hood.
 coin(root,carrier,14.6,.65,3.85)
 for(const s of [-1,1]){
  const pin=groupAt(root,-10.6,s*17.1,2.35)
  pin.rotation.y=PI/2
  coin(pin,MAT.steelSatin,.38,0,21.2)
 }
 const cell=groupAt(root,-5.65,-7.8)
 coin(cell,MAT.steel,5.96,.64,2.65)
 coin(cell,brass,5.42,3.29,.2)
 coin(cell,silver,5.06,3.49,.08)
 put(cell,new T.CircleGeometry(5.05,96),cellFace,0,0,3.58)
 put(cell,polar([[4.72,3.57],[4.81,3.63],[4.99,3.55]]),MAT.steel)
 put(cell,polar([[5.45,3.31],[5.68,3.38],[5.88,3.24]]),MAT.steelSatin)
 const contact=groupAt(cell,0,0,3.7,-.22)
 box(contact,MAT.steelSatin,1.56,0,0,8.4,1.6,.16)
 for(const y of [-.76,.76])box(contact,silver,1.56,y,.08,8.4,.08,.05,.01)
 box(contact,silver,1.65,0,.08,.09,1.56,.05,.01)
 coin(contact,MAT.steelSatin,.8,-.08,.16,-2.6)
 coin(contact,MAT.steel,.78,-1.5,1.7,5.3)

 const motor=groupAt(root,-1.55,6.77,2.27,.24)
 box(motor,MAT.steelSatin,0,0,0,17,1.35,1.25)
 const coil=groupAt(motor,-6,0)
 coil.rotation.y=PI/2
 coin(coil,wire,1.04,0,12)
 for(let i=0;i<48;i++)put(coil,new T.CylinderGeometry(1.07,1.07,.14,24,1,true).rotateX(PI/2),wire,0,0,i*.25+.07)
 for(const s of [-1,1]){
  box(motor,silver,s*8.42,-1.36,0,2.94,4.5,1.6,.32)
  coin(motor,MAT.steel,.88,-1,2.1,s*8.42,-1.46)
  coin(motor,MAT.steelSatin,.7,1.1,.18,s*8.42,-1.46)
 }
 const stem=groupAt(root,7.5,.18,2.45)
 stem.rotation.y=PI/2
 coin(stem,MAT.steel,.45,0,10)
 for(let i=0;i<5;i++)coin(stem,MAT.steelSatin,.88,1+i*.67,.42)
 // A frosted tube of the case covers the stem on its way to the crown.
 coin(stem,frost,1.05,6.3,2.6)
 const quartz=groupAt(groupAt(root,7,-7,1.87,PI/4))
 quartz.rotation.y=PI/2
 coin(quartz,MAT.steelSatin,.98,-3.1,6.2)
 coin(root,brass,1.96,1.31,1.8,8.55,-3.25)
 // Contacts run from the button cell to the quartz can and the setting stem.
 const board:Pair[]=[[.3,-10.9],[.3,-6.8],[4.4,-5],[6.3,-1.4],[11.5,-1.4],[10.4,-5.1],[6.2,-9.5],[3.1,-10.9]]
 put(root,shapeWithHoles(board,[circle(3,-9,.48),circle(1.9,-10.1,.38),circle(8,-2,.4)],.38),MAT.steelSatin,0,0,1.13)
 for(const [x,y,l,a] of [[2.2,-8,3.7,.04],[4.1,-8.3,3.3,.86],[5.8,-6.3,4.1,-.8],[8.2,1.7,4.7,-.2]]){
  const pad=groupAt(root,x,y,1.8,a)
  box(pad,silver,0,0,0,.34,l,.7)
  coin(pad,MAT.steel,.46,-.4,.85,0,-l/2)
 }
 box(root,MAT.steelSatin,8.3,1.5,2,4.5,.63,1.22)
 box(root,silver,-.8,-5.3,2.24,1.6,4,1.3)
 // Foot of the left stator pole flares down toward the rim.
 slab(root,[[-11.42,1.05],[-10.85,3.5],[-8.25,4.5],[-7.15,3.3],[-7.55,.2]],silver,2.55,.64,.08)
 coin(root,MAT.steelSatin,.83,3.18,.14,-9.4,3.1)
 const spring=groupAt(root,-7.2,2.94,3.6,-.46)
 box(spring,MAT.steel,0,0,0,.52,3.7,.44)
 box(spring,MAT.steelSatin,0,0,.24,.23,3.66,.07)
 const clip=groupAt(root,6.96,-3.54,3.5,-.5)
 box(clip,MAT.steel,0,0,0,.42,3.42,.42)
 box(clip,MAT.steelSatin,0,0,.22,.15,3.43,.06)
 const edge=groupAt(root,4.33,6.56,3.7,-.63)
 box(edge,MAT.steel,0,0,0,3.84,.38,.4)
 box(edge,MAT.steelSatin,0,0,.2,3.76,.16,.06)
 const tab=groupAt(root,-6.9,.38,4.12,.42)
 box(tab,MAT.steelSatin,0,0,0,1.32,1.23,.3)
 box(root,MAT.steelSatin,1.4,-8.31,2.29,.38,4.9,1.82)

 // The chip sits on the underside, with two silver traces leading to the cell.
 box(root,MAT.darkVoid,5.65,-3.35,.94,3.05,2.85,.34)
 for(const i of [0,1]){
  box(root,MAT.steelSatin,4.33,-3.5-i*.58,.73,4.96,.22,.14)
  box(root,MAT.steelSatin,1.96+i*.49,-4.85-i*.29,.73,.22,2.76-i*.58,.14)
  box(root,MAT.steelSatin,6.8-i*.52,-2.42,.73,.22,2.27+i*.98,.14)
 }
 // Stamped train bridge, with the openings cut through to the wheels.
 const bridge:Pair[]=[[-7.65,.5],[-7.2,3],[-5.9,5.2],[-3.6,7],[-1.5,7.82],[.65,8.04],[3,7.35],[4.65,6.62],[6.42,5.1],[7.46,3.42],[7.2,2],[5.65,1.03],[5.36,-.45],[6.23,-1.34],[7.6,-1.82],[7.06,-3.8],[5,-6.12],[3,-7.27],[.3,-7.97],[.64,-5.3],[.95,-3.9],[2.58,-2.17],[3.8,1.82],[2.47,3.72],[.7,3.46],[.34,2.04],[-2.4,1.4],[-4,-.67],[-6.9,-.16]]
 put(root,shapeWithHoles(bridge,[circle(3.2,-3.94,.85),circle(4,-5.46,.4),[[4.3,-2.1],[4.75,-1.85],[5.5,-3.05],[5.1,-3.3]] as Pair[],circle(-3,4,.47)],.26,.095),[silver,MAT.steel],0,0,3.91)
 for(const [x,y,r,z,n] of [[0,0,3.25,2.6,42],[-3.25,1.3,1.2,3.33,16],[2,2.1,1.25,3.52,18],[6.9,.3,1.33,3,13],[6.35,3.5,1.8,2.42,24]]){
  const wheel=groupAt(root,x,y,z)
  const teeth=circle(0,0,r,n*4).map(([u,v],i):Pair=>i%4<2?[u,v]:[u*.9,v*.9])
  const holes=Array.from({length:6},(_,i)=>{
   const a=i*PI/3
   if(n===13)return circle(0,0,.01,6)
   if(r<3)return circle(r*.56*cos(a),r*.56*sin(a),r*.21,12)
   const at=(d:number,t:number):Pair=>[d*cos(a+t),d*sin(a+t)]
   return [at(1,-.38),...Array.from({length:9},(_,k)=>at(2.53,(k-4)*.118)),at(1,.38)]
  })
  put(wheel,shapeWithHoles(teeth,holes,.24,.008),brass)
  coin(wheel,MAT.steelSatin,r*.3,-.3,.68)
  put(wheel,polar([[r*.79,.24],[r*.83,.3],[r*.88,.24]]),brass)
 }
 for(const [x,y] of [[0,5],[-5.8,3.28],[-1.2,2.6],[.12,-7.32],[9.2,2.84]]){
  coin(root,MAT.steel,.59,3.62,.62,x,y)
  put(root,polar([[0,4.37],[.31,4.34],[.42,4.24]],0,0,32),MAT.steel,x,y)
  put(root,polar([[.4,4.31],[.47,4.34],[.57,4.24]],0,0,32),MAT.steel,x,y)
 }

 // Polished rails along the edge of the bridge.
 for(const [from,to] of [[.42,.98],[-.72,-.14]]){
  const at=(r:number,i:number):Pair=>[r*cos(from+(to-from)*i/12),r*sin(from+(to-from)*i/12)]
  slab(root,[...Array.from({length:13},(_,i)=>at(8.25,i)),...Array.from({length:13},(_,i)=>at(7.8,12-i))],MAT.steel,4.1,.22,.05)
 }

 put(root,polar([[11.42,4.47],[11.42,4.88],[13.8,4.88],[13.8,4.48]]),silver)
 put(root,polar([[13.76,4.88],[14.15,6.26],[15.4,6.72],[15.4,5.92]]),frost)
 // The underside of the ring, seen through the back.
 put(root,polar([[13.8,4.47],[11.42,4.47]]),tan)
 put(root,polar([[14.94,6.59],[15.22,6.71],[15.36,6.6]]),shell)
 put(root,new T.RingGeometry(11.42,13.8,160),track,0,0,4.9)
 for(const [name,z,angle,end,tail,w,mat] of [
  ['hour',5.26,54.7,8.1,2.52,.52,red],['minute',5.62,-63.5,12.2,2.55,.43,blue],['seconds',6,-169.6,12.7,5,.1,yellow]
 ] as const){
  const hand=handAt(root,name,z,angle*PI/180)
  slab(hand,[[-w,-tail],[w,-tail],[w,end],[-w,end]],mat,0,.08,.012)
  coin(hand,mat,name==='seconds'?.61:1.08,-.08,.2)
 }
 coin(root,MAT.steel,.32,3.2,2.97)
 coin(root,MAT.darkVoid,.09,6.17,.02)
}

function jellyFish(a:number,b:number){
 materials??=finishes()
 return gent(a,b,{...materials,movement})
}

export const models:Models={
 'swatch-jelly-fish':jellyFish
}
