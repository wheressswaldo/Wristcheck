import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {AUTOMATIC,CREST,NAME,RED,RESIST,SHADE} from '../../print/orient-print.ts'
import {NINE,SIX,TWELVE} from '../../print/mako-print.ts'
import type {Models} from '../../index.ts'
import {buildDayDate,orientDiver} from './kamasu.ts'

const steel=metal('steel','hand'),shine=metal('steel','polish'),lume=MAT.whiteLume
const dialR=14.7,glassR=15.05*41.5/41.8

// On the US cutout the last minute hash sits just before 10.
const insert=once(()=>sharedStd({roughness:.32,metalness:.12,envMapIntensity:.32,map:dialCanvas(2048,18.86,c=>{
 c.fillStyle='#101114'
 c.fillRect(-19,-19,38,38)
 c.fillStyle='#f6f6f6'
 c.beginPath();c.moveTo(-1.85,-18.57);c.lineTo(1.85,-18.57);c.lineTo(0,-16.18);c.fill()
 c.font='900 2.85px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%10===0)c.fillText(String(i),0,-17.32,i===10?2.87:3.4)
  else if(i%5===0)c.fillRect(-.37,-17.92,.74,1.53)
  else if(i<10)c.fillRect(-.075,-17.09,.15,.83)
  c.restore()
 }
})}))

const dial=once(()=>sharedStd({roughness:.92,metalness:0,envMapIntensity:.02,map:dialCanvas(2048,dialR,c=>{
 c.fillStyle='#030303';c.fillRect(-15,-15,30,30)
 c.fillStyle='#eeeeee'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  const w=i%5?.09:.36
  c.fillRect(-w/2,-14.21,w,.64)
  c.restore()
 }
 c.save();c.translate(.03,.94)
 c.fill(new Path2D(CREST),'evenodd')
 c.fillStyle='#383839';c.fill(new Path2D(SHADE),'evenodd')
 c.fillStyle='#8e2424';c.fill(new Path2D(RED),'evenodd')
 c.fillStyle='#f5f5f5'
 for(const path of [NAME,AUTOMATIC])c.fill(new Path2D(path),'evenodd')
 c.restore()
 c.save();c.translate(.03,.36);c.scale(.87,.80)
 c.fill(new Path2D(RESIST),'evenodd')
 c.restore()
 c.textAlign='center';c.textBaseline='middle'
 c.save();c.translate(0,6.54)
 c.strokeStyle=c.fillStyle;c.lineWidth=.125
 for(const x of [-.76,.02]){c.beginPath();c.roundRect(x,-.21,.59,.42,.09);c.stroke()}
 c.beginPath();c.moveTo(-1.54,-.13);c.quadraticCurveTo(-1.54,-.21,-1.42,-.21)
 c.lineTo(-1.05,-.21);c.bezierCurveTo(-.9,-.21,-.91,-.01,-1.05,-.01)
 c.lineTo(-1.43,.01);c.quadraticCurveTo(-1.54,.01,-1.54,.21);c.lineTo(-.93,.21);c.stroke()
 c.font='bold .74px Arial,sans-serif';c.fillText('m',1.04,.03);c.restore()
 c.font='bold .36px Arial,sans-serif'
 const code='BK AA02-A00-R T'
 for(let i=0;i<code.length;i++){
  c.save();c.rotate(.033-i*.0285);c.fillText(code[i],0,13.31);c.restore()
 }
})}))

// The wall under the crystal is a dark mirror that shows the minute track.
const wall=once(()=>sharedStd({color:0x55585d,metalness:1,roughness:.14,envMapIntensity:.4}))

// The smooth ring of the insert's rim, with 60 oval scoops in its sloping face.
const RING:Pair[]=[[19.30,8.60],[19.82,8.72],[20.10,9.35],[20.14,10.30],[20.00,11.00],[19.62,11.55],[19.14,12.10],[18.82,12.48]]
const LENGTHS=RING.map((_,i)=>RING.slice(1,i+1).reduce((sum,[r,z],j)=>sum+Math.hypot(r-RING[j][0],z-RING[j][1]),0))
function grip(root:T.Group){
 const per=16,around=60*per,total=LENGTHS[LENGTHS.length-1]
 const ring=grid(around,48,(u,v)=>{
  // Top down, so that the normals point outward.
  const s=(1-v)*total
  let i=0
  while(i<RING.length-2&&s>LENGTHS[i+1])i++
  const f=(s-LENGTHS[i])/(LENGTHS[i+1]-LENGTHS[i]),[r0,z0]=RING[i],[r1,z1]=RING[i+1]
  const scoop=Math.round(u*60),across=(u*60-scoop)*2
  // Every tenth scoop, under a shoulder of the insert, is larger.
  const big=scoop%10===5
  const du=across/(big?.9:.78),dv=(s-(big?3.55:3.25))/(big?1.55:1.15)
  const d=du*du+dv*dv
  const cut=d<1?(big?.5:.4)*Math.sqrt(1-d):0
  const l=Math.hypot(r1-r0,z1-z0),r=r0+(r1-r0)*f-cut*(z1-z0)/l,z=z0+(z1-z0)*f+cut*(r1-r0)/l
  const a=u*tau
  return [r*Math.sin(a),r*Math.cos(a),z]
 })
 put(root,ring,metal('steel','frosted'))
}

function markers(p:T.Group){
 // A wider bevel on the steel base leaves a narrow rim around each luminous inlay.
 for(const {outer,holes} of [...TWELVE,...SIX,...NINE]){
  put(p,shapeWithHoles(outer,holes,.12,.093),steel,0,0,.10)
  put(p,shapeWithHoles(outer,holes,.07,.012),lume,0,0,.29)
 }
 for(const hour of [1,2,4,5,7,8,10,11]){
  const g=groupAt(p,0,0,0,-hour*tau/12)
  const outer=mirror([[.23,9.65],[.57,10.01],[.57,12.95],[.48,13.06]])
  const hole=mirror([[.16,9.81],[.41,10.10],[.41,12.89]])
  put(g,shapeWithHoles(outer,[hole],.31,.035),steel,0,0,.04)
  slab(g,hole,lume,.07,.28,.012)
 }
}

function hands(p:T.Group){
 function sword(kind:'minute'|'hour',z:number,angle:number,outline:Pair[],inlay:Pair[]){
  const g=handAt(p,kind,z,angle*tau/360),hole=mirror(inlay)
  put(g,shapeWithHoles(mirror(outline),[hole],.16,.05),steel)
  slab(g,hole,lume,.025,.135,.01)
  const r=kind==='hour'?.98:.84
  put(g,polar([[r,0],[r,.13],[r-.08,.19],[r-.24,.19],[r-.3,.14],[r-.4,.2],[0,.22]]),shine)
 }
 sword('hour',.48,55,[[.4,0],[.54,2.1],[1.18,5.85],[.025,8.46]],
  [[.37,2.35],[.99,5.84],[.04,7.14]])
 sword('minute',.86,-50.6,[[.32,0],[.43,2.25],[.9,10.07],[.025,12.66]],
  [[.28,2.48],[.72,10.03],[.04,11.35]])
 const sec=handAt(p,'seconds',1.24,142*tau/360)
 slab(sec,mirror([[.27,-3.58],[.44,-3.4],[.12,.8],[.10,7.68]]),shine,0,.09,.035)
 const red=sharedStd({color:0xf0161b,roughness:.4})
 slab(sec,mirror([[.37,7.51],[.54,7.83],[.11,9.50],[.09,12.35]]),red,0,.10,.01)
 put(sec,polar([[.65,0],[.65,.1],[.57,.16],[.46,.13],[.42,.21],[.2,.23],[0,.23]]),shine)
 coin(sec,MAT.darkVoid,.16,.22,.02)
}

// Long Island Watch's AA02 back has a signed centre inside two fine rings.
const back=once(()=>engraving(28.4,28.4,c=>{
 c.fillStyle=c.strokeStyle='rgba(72,74,78,.73)'
 c.lineWidth=.11
 for(const r of [7.55,7.94]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.save();c.translate(0,7.8);c.scale(1.45,1.45)
 for(const path of [CREST,NAME,AUTOMATIC])c.fill(new Path2D(path),'evenodd')
 c.restore()
 c.font='600 .87px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 function arc(text:string,r:number,step:number){
  for(let i=0;i<text.length;i++){
   c.save();c.rotate((i-(text.length-1)/2)*step);c.fillText(text[i],0,r);c.restore()
  }
 }
 arc('STAINLESS STEEL',-8.65,.082)
 arc('ORIENT WATCH CO., LTD.',8.65,-.072)
 arc('KY    AA02-C   JAPAN   R8',10.07,-.071)
 c.lineWidth=.09;c.save();c.rotate(.816);c.strokeRect(-.85,9.57,1.7,1);c.restore()
 c.font='600 .68px Arial,sans-serif';c.fillText('WATER RESISTANT 200m',0,3.6)
},0xf0f1f3))

function mako(a:number,b:number){
 const root=orientDiver(a,b,{insert:insert(),back:back(),grip}),p=groupAt(root,0,0,10)
 // Six steel shoulders interrupt the otherwise circular edge of the insert.
 for(let i=5;i<60;i+=10){
  const tab=groupAt(root,0,0,0,-i*tau/60)
  slab(tab,mirror([[1.17,18.12],[1.39,18.19],[1.78,18.58],[2.02,18.63],[2.02,18.77],[.82,18.89],[.78,18.62],[.56,18.38],[.03,18.30]]),shine,12.50,.23,.055)
 }
 put(p,new T.CircleGeometry(dialR,256),dial()).receiveShadow=true
 put(p,polar([[dialR-.03,-.04],[glassR,2.30]]),wall())
 markers(p)
 buildDayDate(p,true)
 hands(p)
 put(p,polar([[glassR,2.30],[glassR,2.82],[glassR-.08,2.94],[glassR-.2,3],[0,3]]),MAT.crystal).renderOrder=1
 return root
}

export const models:Models={
 'orient-mako-ii':mako
}
