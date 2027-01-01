import * as T from 'three'
import {seikoMark} from '../../brands/seiko-diver.ts'
import {buildBracelet} from '../../bracelet.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {RULE,SCRIPT} from '../../print/flightmaster-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos}=Math
const {steel,steelHand,steelSatin:satin}=MAT
const turned=metal('steel','turned')
const yellow=sharedStd({color:0xffd612,roughness:.38})
const top=traced([[-4,8.4],[14,8.25],[17,7.75],[20,6.1],[22,3.9]])
const back=once(()=>engraving(29,29,c=>{
 seikoMark(c,0,0,9.8)
 c.font='1px Arial';c.textAlign='center'
 for(const [r,line] of [[13,'STAINLESS STEEL    7T62-0EB0    A4'],[11.6,'WATER RESISTANT    20 BAR    JAPAN'],[9.7,'1  5  0  4  9  6']] as const)
  Array.from(line).forEach((ch,i)=>{
   c.save();c.rotate((i-(line.length-1)/2)*.69/r)
   c.fillText(ch,0,-r);c.restore()
  })
},0x777779))

function housing(root:T.Group){
 const edge=traced([[-4,20.35],[0,20.35],[6,19.5],[11,17.4],[14,15.4],[16,15.05],[20.9,14.1],[22,13.65]])
 buildLugs(root,{inner:10.54,length:22,clip:19.6,edge,top,bottom:y=>2.6-.075*y,
  face:satin,flank:steel,edgeFinish:steel,bevel:.22,tip:.38})
 put(root,polar([[0,8.45],[20.3,8.45],[20.35,8.15],[20.35,3],[20,2.6],[17.7,2.3],[0,2.3]]),steel)
 const base=groupAt(root);base.rotation.y=pi
 put(base,polar([[0,0],[14.6,0],[16.45,-.6],[17.1,-1],[17.6,-1.9],[18,-2.6]]),turned)
 put(base,new T.PlaneGeometry(29,29),back(),0,0,.01)
 for(let i=0;i<6;i++){
  const g=groupAt(groupAt(base,0,0,0,i*pi/3),0,15.8,-.34)
  slab(g,[[-1,-.7],[1,-.7],[1,.7],[-1,.7]],steel,-.08,.12,.04).rotation.x=-.32
 }
 const crown=flutedCrown(root,{x:20.1,z:5.3,radius:2.9,length:4.85,flutes:18,cut:.36,dome:.65,body:steel})
 coin(crown,turned,1.89,4.76,.1)
 for(const sign of [-1,1]){
  const at=groupAt(root,0,0,0,sign*pi/6)
  const collar=flutedCrown(at,{x:20,z:5.3,radius:2.68,length:3.3,flutes:16,cut:.33,dome:.25,body:steel})
  put(collar,polar([[0,4.6],[1.75,4.6],[1.98,4.41],[1.98,3.5],[1.83,3.36],[1.83,3]]),steel)
 }
 put(root,polar([[20.45,11.69],[20.8,11.56],[21,11.33],[21,8.96],[20.62,8.6],[20,8.5]],72,.44),steel)
 put(root,polar([[20.14,11.77],[20.28,11.83],[20.49,11.78],[20.56,11.63],[20.56,11.3]]),steel)
 put(root,polar([[16.57,11.62],[16.65,12],[16.72,12],[16.78,11.96]]),MAT.darkVoid)
 put(root,grid(192,24,(u,v)=>[16.6*v*cos(tau*u),16.6*v*sin(tau*u),13-.78*v*v-.18*v**14]),MAT.crystal).renderOrder=1
}

const ink='#faf9f4',gold='#f6ca4a'
type Canvas=CanvasRenderingContext2D
function radial(c:Canvas,a:number,draw:()=>void){
 c.save();c.rotate(a);draw();c.restore()
}
function label(c:Canvas,s:string,r:number,h:number,color=ink,w=1){
 c.save();c.scale(w,1);c.fillStyle=color
 c.font='bold '+h+'px Arial';c.textBaseline='middle';c.textAlign='center'
 c.fillText(s,0,-r);c.restore()
}
function tick(c:Canvas,r:number,length:number,width=.065){
 c.fillStyle=ink;c.fillRect(-width/2,-r,width,length)
}

// Both logarithmic scales share the 60 index. Split the trace at the crystal.
function rule(c:Canvas,outer:boolean){
 const print=new Path2D(RULE)
 c.save()
 c.beginPath()
 if(outer)c.rect(-21,-21,42,42)
 c.arc(0,0,16.71,0,tau)
 c.clip('evenodd')
 c.fillStyle=ink;c.fill(print,'evenodd')
 if(outer){
  c.fillStyle='#aa1a20';c.fillRect(-.31,-20.04,.82,.78)
  c.fillStyle=ink;c.fill(print,'evenodd')
  c.clip(print,'evenodd')
  c.fillStyle=gold
  for(let i=1;i<8;i++)radial(c,i*pi/4,()=>c.fillRect(-1,-20.2,2,.98))
  for(const deg of [14,35,37,70,88,114,157,285,293,326])
   radial(c,deg*pi/180,()=>c.fillRect(-.42,-18,.84,.86))
 }
 c.restore()
}

const registers=[[0,7.68,4.23],[-7.42,0,4.17],[0,-7.6,4.1]] as const
const scale=once(()=>sharedStd({metalness:.23,roughness:.38,map:dialCanvas(2048,20.4,c=>{
 c.fillStyle='#08080b';c.fillRect(-21,-21,42,42);rule(c,true)
})}))
const dial=once(()=>sharedStd({roughness:.56,map:dialCanvas(2048,16.8,c=>{
 c.fillStyle='#07070c';c.fillRect(-17,-17,34,34)
 rule(c,false)
 c.strokeStyle=ink;c.lineWidth=.075
 c.beginPath();c.arc(0,0,12.1,0,tau);c.stroke()
 for(let i=0;i<60;i++)radial(c,i*tau/60,()=>tick(c,12.24,.59,.1))
 for(const v of [500,300,200,160,100,70])
  radial(c,tau*60/v,()=>label(c,String(v),11.12,.69,ink,1.16))
 radial(c,.66,()=>tick(c,12.04,1.96,.065))
 radial(c,.84,()=>label(c,'TACHYMETER',9.7,.57))
 for(const [angle,word] of [[.66,'JAPAN'],[.31,'7T62-'],[-.32,'0EY8'],[-.64,'R 2']] as const)
  radial(c,angle,()=>label(c,word,-11.51,.43))
 c.fillStyle=ink;seikoMark(c,6.1,-1.68,5.54)
 c.fillStyle=ink;c.fill(new Path2D(SCRIPT),'evenodd')
 c.fillStyle='#77777a';c.fillRect(9.8,-1.15,2.67,2.3)
 for(const [i,[x,y,r]] of registers.entries()){
  c.save();c.translate(x,-y);c.lineWidth=i===2?.14:.085
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle='#09090e';c.fill();c.stroke()
  for(let k=0;k<60;k++)radial(c,k*tau/60,()=>tick(c,r-.18,k%5?.33:i<2&&k%15===0?.39:.86,k%5?.055:.125))
  label(c,['MIN.','SEC.','ALARM'][i],-2.18,.92)
  if(i<2){
   label(c,'60',3.01,1.06,ink,1.4)
   for(const s of [-1,1]){c.save();c.translate(2.41*s,0);label(c,s<0?'45':'15',0,1.04,ink,1.31);c.restore()}
  }else{
   label(c,'12',4.61,1.02)
   for(const s of [-1,1]){c.save();c.translate(5.14*s,0);label(c,s<0?'9':'3',0,1.12,ink,1.32);c.restore()}
  }
  c.restore()
 }
})}))
const date=once(()=>sharedStd({roughness:.62,map:windowTex(2.34,1.94,{date:30},(c,roll)=>{
 c.fillStyle=ink;c.fillRect(-2,-2,4,4);c.strokeStyle='#141418'
 roll('date',[-1.17,-.97,2.34,1.94],v=>figures(c,v,{x:0,y:0,height:1.35,pen:.19,one:1.18,two:1.94,gap:.11}))
})}))

function face(root:T.Group){
 const rim=polar([[16.71,12],[18.5,11.98],[20.18,11.79]])
 const {position,uv}=rim.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/40.8,.5+position.getY(i)/40.8)
 put(root,rim,scale())
 const p=groupAt(root,0,0,9.2)
 // The fixed logarithmic scale climbs from the seconds track to the glass.
 const chapter=polar([[0,0],[12.86,0],[12.86,0],[14.1,.62],[16.67,2.59]])
 const a=chapter.attributes
 for(let i=0;i<a.position.count;i++)a.uv.setXY(i,.5+a.position.getX(i)/33.6,.5+a.position.getY(i)/33.6)
 put(p,chapter,dial())
 put(p,new T.PlaneGeometry(2.34,1.94),date(),11.13,0,.02)
 for(let i=1;i<12;i++)if(i%3){
  const at=groupAt(p,0,0,0,-i*pi/6)
  wire(at,steel,.79,.082,.22,0,10.94)
  coin(at,MAT.whiteLume,.732,0,.31,0,10.94)
 }
 for(const [i,[x,y]] of registers.entries()){
  const small=i===1?handAt(p,'seconds',.15,-167*pi/180,x,y):groupAt(p,x,y,.15,i===2?1.95:0)
  const m=i===0?yellow:steelHand
  if(i===0){
   slab(small,mirror([[.16,-1.58],[.47,.2],[.04,3.65]]),m,0,.08,.01)
   slab(small,mirror([[.3,.47],[.03,2.25]]),MAT.whiteLume,.09,.03,.005)
  }
  else slab(small,mirror([[.26,-1.42],[.15,0],[.05,3.56]]),m,0,.08,.01)
  if(i===2){
   const alarm=groupAt(p,x,y,.29,-.86)
   slab(alarm,mirror([[.16,-.5],[.16,1.25],[.44,1.35],[.02,2.93]]),m,0,.08,.01)
  }
  coin(p,m,.54,.1,.31,x,y);wire(p,steel,.46,.055,.41,x,y);coin(p,MAT.darkVoid,.135,.4,.08,x,y)
 }
 for(const hour of [true,false]){
  const hand=handAt(p,hour?'hour':'minute',hour?.66:.99,(hour?55:-57)*pi/180)
  const w=hour?.86:.56,l=hour?7.36:11.09
  const hole=mirror([[w-.18,2.14],[w-.18,l-.12]])
  const body=mirror([[.26,0],[.26,1.73],[w,1.86],[w,l],[.02,l+(hour?1.24:.98)]])
  put(hand,shapeWithHoles(body,[hole.slice().reverse()],.13,.02),steelHand)
  slab(hand,hole,MAT.whiteLume,.01,.11,.01)
  coin(hand,steelHand,.99,0,.14)
 }
 const sweep=groupAt(p,0,0,1.34)
 slab(sweep,mirror([[1,-4.12],[.15,-1.04],[.105,0],[.072,12.82]]),yellow,0,.11,.01)
 coin(sweep,yellow,.65,0,.16);coin(sweep,steel,.26,.16,.13);coin(sweep,MAT.darkVoid,.12,.29,.02)
}

const signature=once(()=>engraving(12,3.5,c=>seikoMark(c,0,0,10.4)))
const clasp:ClaspStyle={half:17,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,end=18
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 for(const span of [[-end,-10.05],[-9.95,end-.5]] as const)
  cover.tile({x:[-w,w],s:[...span],top:top+.55,low,face:satin,edge:steel,bevel:.18})
 cover.pushers(9,(top+low)/2+.05,w+.1,[.8,4.6,1.5],steel)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.6,-1.9)
 lock.tile({x:[-3.6,3.6],s:[x=>3+1.2*(x/3.6)**4,6.6],top:top+1.24,low:top+.6,face:satin,edge:steel,bevel:.18})
 lock.tile({x:[-w,w],s:[x=>6+1.7*(x/w)**4,end],top:top+1.35,low:top+.6,face:satin,edge:steel,bevel:.24})
 lock.decal(signature(),12,3.5,12.3,top+1.35)
 lock.done()
 foldOver(space,end)
}}

function flightmaster(a:number,b:number){
 const root=new T.Group()
 housing(root);face(root)
 fitBand(root,a,b,(band,a,b)=>{
  const side={width:5.1,face:satin,edge:steel,side:steel,bevel:.16}
  const middle={width:5.29,face:steel,edge:steel,phase:.48,bevel:.1}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,23,2.65,2.1)),pitch:8.4,thick:3.45,arch:.47,roll:1,taper:19/21,
   columns:[{...side,x:-7.9},{...middle,x:-2.67},{...middle,x:2.67},{...side,x:7.9}],
   detail(links,frame,{column,x,width,length}){
    if(column!==0&&column!==3)return
    const sign=Math.sign(x),at=x+sign*width/2
    links.part(frame,new T.CircleGeometry(.39,16).rotateY(sign*pi/2).translate(0,length*.24,0),MAT.darkVoid,at+sign*.012)
   },
   endLink:{from:16.7,top:y=>top(y)-.28,bend:20.2,joint:22.6,half:10.46},clasp
  })
 })
 return root
}

export const models:Models={
 'seiko-sna411':flightmaster
}
