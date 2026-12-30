import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {buildLugs,traced} from '../../case.ts'
import {foldOver,type ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {around,discRecess,engravedInsert,plainRecess} from '../../engraving.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {BRAND,TWENTY,THIRTY,FORTY,FIFTY} from '../../print/pelagos-print.ts'
import {fitBand} from '../../wrist.ts'

const satin=metal('titanium','satin'),turned=metal('titanium','turned'),lume=MAT.lumeBlue
const black=sharedStd({color:0x101014,roughness:.58})
const white=sharedStd({color:0xffffff,roughness:.45,emissive:0x555555})
const edge=traced([[0,19.5],[4,19.15],[8,18.1],[12,16.35],[16,14.8],[20,13.4],[22,12.5],[23,11.9],[23.5,11.25]])
const top=(y:number)=>8.55-3.65*(y/23.5)**2-.45*(y/23.5)**12

function shield(parent:T.Group,z:number){
 put(parent,shapeWithHoles([[-1.53,1.75],[-1.47,-.6],[-1,-1.34],[0,-2],[1,-1.34],[1.47,-.6],[1.53,1.75],[0,1.58]],
  [[[-1.18,.1],[-1.13,-.55],[-.76,-1.1],[0,-1.6],[.76,-1.1],[1.13,-.55],[1.18,.1]],
   ...[-1,1].map(s=>[[.16*s,.42],[1.18*s,.42],[1.18*s,1.36],[.16*s,1.25]] as Pair[])],.18,.035),turned,0,0,z)
}

// The diver's extension stays folded inside the long titanium cover.
const tFit:ClaspStyle={half:20.4,build(space){
 const {top}=space,low=space.low+.5,end=21,joint=14
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-9,9],s:[-end,joint-.06],top:top+.6,low,face:satin,bevel:.22})
 cover.tile({x:[-5,5],s:[-end+.04,joint-2.25],top:top+.79,low:top+.45,face:satin,bevel:.13})
 cover.done()
 const lock=space.piece('clasp-lock',6,end-.65,top+.54,-1.75)
 lock.tile({x:[-9,9],s:[joint+.06,end],top:top+.6,low,face:satin,bevel:.2})
 lock.tile({x:[-5,5],s:[joint-2.12,end-.08],top:top+.96,low:top+.64,face:satin,bevel:.12})
 const badge=lock.mount(joint+.86,top+.96)
 badge.scale.set(1.24,1.23,1)
 shield(badge,0)
 lock.done()
 // The plate under the catch stays on the bracelet. It reaches the blades when the catch is up.
 const under=space.piece('clasp-link',6,end,top)
 under.tile({x:[-8.75,8.75],s:[joint-.6,end],top:top+.3,low,face:satin,bevel:.2})
 under.done()
 // The blades fold as on a shorter clasp. As long as this cover, they lift the far half off the wrist.
 foldOver(space,15.6)
}}

const ceramic=once(()=>{
 const map=dialCanvas(2048,19,c=>{
  const grain=seeded(25407),sun=c.createConicGradient(-.4,0,0)
  for(let i=0;i<=8;i++)sun.addColorStop(i/8,i%2?'#404044':'#0b0b0e')
  c.fillStyle=sun;c.fillRect(-19,-19,38,38)
  for(let i=0;i<5000;i++){
   c.rotate(tau/5000)
   c.fillStyle=grain()>.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.24)'
   c.fillRect(0,14,.008+grain()*.018,6)
  }
 })
 return sharedStd({map,metalness:.56,roughness:.42,envMapIntensity:.45})
})

function bezel(root:T.Group){
 // The toothed edge overhangs the 39 mm midcase by half a millimetre.
 put(root,polar([[19.1,8.6],[19.76,8.83],[20,9.05],[20,10.61],[19.75,10.9]],132,.34),satin)
 put(root,polar([[19.46,10.52],[19.46,10.93],[19.35,11],[18.92,11],[18.92,10.7]]),turned)
 const marks=[...TWENTY,...THIRTY,...FORTY,...FIFTY].map(({outer,holes})=>({outline:outer,islands:holes}))
 const triangle=plainRecess([[-2.18,1.04],[-.12,-1.67],[.12,-1.67],[2.18,1.04]])
 triangle.islands.push(discRecess(.8).outline.reverse())
 marks.push(around(triangle,17.34,0,true))
 for(let i=1;i<60;i++){
  if(i>15&&i%10!==5)continue
  const w=i%5?.19:.39,h=i%5?(i===1||i===14?.71:.91):1.48
  const tick:Pair[]=[]
  for(let j=0;j<4;j++)for(let k=0;k<=3;k++){
   const t=(j+k/3)*tau/4
   tick.push([(j===0||j===3?w-.1:.1-w)+.1*Math.cos(t),(j<2?h-.1:.1-h)+.1*Math.sin(t)])
  }
  marks.push(around(plainRecess(tick),i%5?15.55+h:17,i*tau/60,true))
 }
 const insert=groupAt(root)
 engravedInsert(insert,[[15,11.46],[18.94,10.96]],marks,ceramic(),lume,{depth:.055,draft:.012})
 for(const mesh of insert.children)if(mesh instanceof T.Mesh&&mesh.material===ceramic()){
  const g=mesh.geometry,p=g.getAttribute('position'),uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/38,.5+p.getY(i)/38)
  g.setAttribute('uv',uv)
 }
 coin(root,lume,.54,11.06,.16,0,17.34)
 put(root,polar([[15,11.35],[14.92,11.52],[14.65,11.52],[14.49,11.35],[14.49,10.6]]),turned)
}

const dial=once(()=>{
 const map=dialCanvas(2048,14.5,c=>{
  const sun=c.createConicGradient(.2,0,0)
  for(let i=0;i<=8;i++)sun.addColorStop(i/8,i%2?'#1e1e22':'#050507')
  c.fillStyle=sun;c.fillRect(-15,-15,30,30)
  c.fillStyle='#ffffff';c.fill(new Path2D(BRAND),'evenodd')
  c.fillStyle='#df1428';inscription(c,'PELAGOS',4.66,4.52,.6,15)
  c.fillStyle='#ffffff'
  inscription(c,'200',5.72,1.4,.55,12,-1.61)
  inscription(c,'m',5.8,.53,.4,12,-.55,.2)
  inscription(c,'-',5.74,.28,.06,12)
  inscription(c,'660',5.72,1.4,.55,12,1.02)
  inscription(c,'ft',5.72,.51,.58,12,2.07,.2)
  inscription(c,'CHRONOMETER',6.78,6.32,.45,13)
  inscription(c,'OFFICIALLY CERTIFIED',7.76,8.86,.48,13)
  for(const s of [-1,1]){
   c.save();c.rotate(-s*.2);inscription(c,s<0?'SWISS':'MADE',12.26,2.06,.45,13);c.restore()
  }
 })
 return sharedStd({map,roughness:.6,envMapIntensity:.035})
})

function face(root:T.Group){
 const p=groupAt(root,0,0,8.8)
 put(p,new T.CircleGeometry(14.5,256),dial()).receiveShadow=true
 // White track on the sloping black flange, outside the ceramic blocks.
 put(p,polar([[13.02,.01],[14.34,1.92],[14.53,2.07]]),black)
 for(let i=0;i<60;i++){
  const g=groupAt(p,0,0,0,-i*tau/60)
  box(g,white,0,13.63,.93,i%5?.15:.33,.84,.035,.008).rotation.x=.966
  if(i===0)slab(g,[[-1.55,12.53],[0,8.9],[1.55,12.53]],lume,.05,.45,.055)
  else if(i%5===0)box(g,lume,0,i%15?11.65:10.84,.27,1.81,i%15?1.81:3.65,.52,.075)
 }
 const blade=(g:T.Group,outer:Pair[],fill:Pair[])=>{
  put(g,shapeWithHoles(outer,[fill],.12,.012),white)
  slab(g,fill,lume,.02,.09,.008)
 }
 const hour=handAt(p,'hour',.72,56*tau/360)
 slab(hour,mirror([[.54,.4],[.54,2.04]]),black,-.025,.1)
 blade(hour,mirror([[.55,1.95],[.55,4.69],[2.08,6.22],[.55,7.75],[.55,8.54]]),
  mirror([[.34,2.22],[.34,4.8],[1.76,6.22],[.34,7.64],[.34,8.32]]))
 const minute=handAt(p,'minute',1.12,-63*tau/360)
 slab(minute,mirror([[.48,.4],[.48,1.92]]),black,-.025,.1)
 blade(minute,mirror([[.49,1.79],[.49,12.25],[.05,12.9]]),mirror([[.29,2],[.29,12.2],[.03,12.62]]))
 const seconds=handAt(p,'seconds',1.52,174*tau/360)
 slab(seconds,mirror([[.32,-4.2],[.16,1.85]]),black,0,.08)
 for(const [a,b] of [[1.8,6.87],[8.62,12.86]])slab(seconds,mirror([[.13,a],[.13,b]]),white,0,.08)
 const diamond=(r:number):Pair[]=>[[0,7.75-r],[r,7.75],[0,7.75+r],[-r,7.75]]
 blade(seconds,diamond(1.12),diamond(.87))
 coin(p,black,1.49,.55,.37)
 coin(p,black,1.34,.92,.44)
 coin(p,black,1.06,1.36,.37)
 coin(p,turned,.22,1.73,.09)
 put(p,new T.CircleGeometry(14.63,256),MAT.crystal,0,0,3).renderOrder=1
}

function pelagos(a:number,b:number){
 const root=new T.Group()
 put(root,polar([[13.4,.03],[13.15,0],[0,0]]),turned)
 put(root,polar([[16.6,1.83],[16.6,1.15],[16.35,1.02]],160,.14),satin)
 put(root,polar([[16.4,1.04],[15.7,.74],[13.4,.03]]),turned)
 put(root,polar([[0,1.7],[16.8,1.7],[19.28,2.48],[19.48,3.1],[19.42,8.34],[19.15,8.65],[0,8.65]]),satin)
 buildLugs(root,{inner:10.5,length:23.5,clip:19,edge,top,bottom:y=>2.6-1.34*(y/23.5)**2,
  bevel:.77,fall:0,belly:.04,face:satin,flank:metal('titanium','satinAcross')})
 for(const s of [-1,1])slab(root,[[17.3,3.68*s],[21.01,3.68*s],[20.77,5.1*s],[20.55,5.38*s],[19.6,5.72*s],[18.96,6.13*s],[18.43,6.8*s],[17.5,8.74*s]],satin,3.85,3.44,.24)
 const crown=flutedCrown(root,{x:19.18,z:5.58,radius:3.43,length:3.85,flutes:28,cut:.34,dome:.44,body:satin,cap:turned})
 shield(crown,3.79)
 bezel(root)
 face(root)
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{top,startY:23.1,startZ:2.5,width:20.9,claspWidth:16,alloy:'titanium'},tFit,false,{centreShare:.48,pitch:6.25}))
 return root
}

export const models:Models={
 'tudor-pelagos-39':pelagos
}
