import * as T from 'three'
import {riveted} from '../bracelet-styles.ts'
import {buildLugs,traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {box,chamfered,coin,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau,wire} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,dialCanvas,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math

// Black Bay 54 (M79000N), measured on Tudor's front picture at 19.1 px/mm. The
// Black Bay 58 (M79030N) has the same dial at 39/37 of the size.
interface GMT {
 clasp:import('../clasp.ts').ClaspStyle
 insert:T.Material
 dial:T.Material
 details:(face:T.Group,root:T.Group)=>void
}
interface Size {
 gmt?:GMT
 width:number
 length:number
 thickness:number
 /** Inner and outer radius of the bezel insert. */
 insert:Pair
 scale:number
 gilt:boolean
 burgundy?:boolean
}
const SIZES:Record<'58'|'54'|'41',Size>={
 41:{width:41,length:49,thickness:13.6,insert:[16.1,19.7],scale:1.056,gilt:false,burgundy:true},
 54:{width:37,length:45.8,thickness:11.2,insert:[14.65,18.05],scale:1,gilt:false},
 58:{width:39,length:47.75,thickness:11.9,insert:[15.5,19.05],scale:39/37,gilt:true}
}
const half41=traced([[0,20.45],[6,19.55],[10,18.25],[14,16.75],[18,15.32],[21,14.02],[23,12.94],[24,12.45],[24.5,12.05]])
const half=traced([[0,18.45],[2,18.42],[4,18.24],[5.2,18],[7.3,17.4],[9.45,16.72],[11.6,16.03],[13.7,15.36],[15.8,14.66],[18,14.03],[20.1,13.33],[22.2,12.5],[23,11.9]])
const half58=traced([[0,19.48],[2,19.44],[4,19.24],[6,18.7],[8,17.98],[10,17.2],[12,16.43],[14,15.68],[16,14.95],[18,14.19],[20,13.34],[21,12.87],[22,12.25],[23,11.68],[23.875,11.15]])

const DIAL=13.7,GILT='#dcb873'
const dials=new Map<number,T.Material>()
function dialMaterial({scale,burgundy}:Size){
 const cached=dials.get(scale)
 if(cached)return cached
 const map=dialCanvas(2048,DIAL,c=>{
  const ground=c.createRadialGradient(-3,-4,0,0,0,DIAL)
  ground.addColorStop(0,'#141416');ground.addColorStop(1,'#08080a')
  c.fillStyle=ground;c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)
  if(burgundy){
   const sun=c.createConicGradient(0,0,0)
   for(let i=0;i<=8;i++)sun.addColorStop(i/8,i%2?'#19191d':'#060608')
   c.fillStyle=sun;c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)
  }
  c.fillStyle=c.strokeStyle=burgundy?'#d8b18b':GILT
  c.lineWidth=.09;c.beginPath();c.arc(0,0,12.86,0,tau);c.stroke()
  for(let i=0;i<60;i++){
   if(i%5)c.fillRect(-.04,-12.86,.08,burgundy?1.15:.88)
   else c.fillRect(-.28,-12.9,.56,.92)
   c.rotate(pi/30)
  }
  // Outer sizes of the lines include the stroke.
  const line=(text:string,y:number,w:number,h:number,weight:number,x=0,slant=0)=>{
   const stroke=h*weight/(100+weight)
   inscription(c,text,y,w-stroke,h-stroke,weight,x,slant)
  }
  // Shield with a cross bar below its chief.
  c.save();c.translate(0,burgundy?-5.24:-5.57);c.lineWidth=.13;c.lineJoin='round'
  c.beginPath();c.moveTo(-.52,-.72);c.quadraticCurveTo(-.26,-.62,0,-.74);c.quadraticCurveTo(.26,-.62,.52,-.72)
  c.bezierCurveTo(.56,.1,.5,.5,0,.74);c.bezierCurveTo(-.5,.5,-.56,.1,-.52,-.72);c.stroke()
  c.fillRect(-.5,-.22,1,.13);c.fillRect(-.065,-.7,.13,1.4);c.restore()
  signature(c,'TUDOR',0,burgundy?-3.73:-4.02,5.39,.93,4)
  line('GENEVE',burgundy?-2.72:-3.02,3.76,.6,15)
  if(burgundy)c.translate(0,.36)
  line('200',4.27,1.75,.68,14,-1.82)
  line('m',4.36,.72,.5,10,-.56,.2)
  line(':',4.3,.1,.42,20,.03)
  line('660',4.27,1.62,.68,14,1.02)
  line('ft',4.27,.62,.72,14,2.36,.2)
  if(burgundy){
   line('MASTER CHRONOMETER',5.32,9.9,.59,13)
   c.translate(0,-.36)
  }else{
   line('CHRONOMETER',5.21,7.28,.58,15)
   line('OFFICIALLY CERTIFIED',6.12,10.24,.6,14)
  }
  for(const side of [-1,1]){c.save();c.rotate(-side*.097);line(side<0?'SWISS':'MADE',13.24,2.03,.5,15);c.restore()}
 })
 const material=sharedStd({map,roughness:.62,metalness:.12,envMapIntensity:.32})
 dials.set(scale,material)
 return material
}

// Numerals of the insert, drawn with one stroke on a field 70 wide and 100 high.
const DIGITS:Record<string,string>={
 0:'M35 0Q70 0 70 33V67Q70 100 35 100Q0 100 0 67V33Q0 0 35 0Z',1:'M0 24L26 0V100',
 2:'M2 30Q2 0 35 0Q68 0 68 28Q68 44 52 60L4 100H72',3:'M2 22Q6 0 35 0Q66 0 66 25Q66 46 38 47Q70 48 70 74Q70 100 35 100Q3 100 1 74',
 4:'M50 100V0L0 72H72',5:'M64 0H9L5 47Q17 36 36 36Q70 36 70 67Q70 100 35 100Q4 100 1 76'
}
const inserts=new Map<number,T.Material>()
function insertMaterial({insert:[inner,outer],gilt,burgundy}:Size){
 const cached=inserts.get(outer)
 if(cached)return cached
 const ink=gilt?'#dcb67a':'#dfe2e5',middle=(inner+outer)/2+(gilt||burgundy?0:.2)
 const map=dialCanvas(2048,outer,c=>{
  c.fillStyle=burgundy?'#921c28':'#0d0e10';c.fillRect(-outer,-outer,outer*2,outer*2)
  c.fillStyle=gilt?'#b01f2b':'#c9ccd0'
  c.beginPath();c.moveTo(-2.07,-outer+.3);c.lineTo(2.07,-outer+.3);c.lineTo(0,-inner-.55);c.fill()
  c.fillStyle=c.strokeStyle=ink
  for(let i=1;i<60;i++){
   if(i%5&&(!(gilt||burgundy)||i>15))continue
   c.save();c.rotate(i*tau/60);c.translate(0,-middle)
   if(burgundy&&(i===9||i===11))c.translate((i-10)*.24,0)
   if(burgundy&&i%5)c.fillRect(-.14,.17,.28,1.38)
   else if(i%5)c.fillRect(-.15,-.7,.3,1.4)
   else if(burgundy&&i%10)c.fillRect(-.36,-1.45,.72,2.9)
   else if(i%10)c.fillRect(-.54,-1.3,1.08,2.6)
   else{
    const h=burgundy?2.48:gilt?2.4:2.16,k=h/100,[tens,zero]=String(i),narrow=burgundy?(i===10?.68:.76):.72,first=(tens==='1'?26:70)*narrow,gap=burgundy?30:36
    const digit=(name:string)=>{const path=new Path2D();path.addPath(new Path2D(DIGITS[name]),{a:narrow});return path}
    c.lineWidth=(gilt?.38:.32)/k;c.scale(k,k);c.translate(-(first+gap+70*narrow)/2,-50)
    c.stroke(digit(tens));c.translate(first+gap,0);c.stroke(digit(zero))
   }
   c.restore()
  }
 })
 const material=sharedStd({map,roughness:.42,metalness:.2,envMapIntensity:.45})
 inserts.set(outer,material)
 return material
}

// Gilt hands stay bright from every side, which a mirror does not.
const handGilt=sharedStd({color:0xe3bb68,metalness:.62,roughness:.34,emissive:0x2c2110,envMapIntensity:1.1})
const crystalWall=sharedStd({color:0x4c5054,metalness:.55,roughness:.3,envMapIntensity:.7})
const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]

function dialAssembly(root:T.Group,size:Size,seat:number){
 const {thickness,scale,gilt,burgundy,gmt}=size,z=thickness-3
 const p=groupAt(root,0,0,z),rim=gmt?MAT.steelHand:MAT.gilt,hands=gmt?rim:handGilt,lume=gmt?MAT.whiteLume:MAT.creamLume
 // Everything on the dial grows with it, but not its height.
 const face=groupAt(p);face.scale.set(scale,scale,1)
 put(face,new T.CircleGeometry(DIAL,256),gmt?.dial??dialMaterial(size)).receiveShadow=true
 put(p,polar([[13.55*scale,.01],[seat-.25,2.1]]),gmt?MAT.steel:crystalWall)

 gmt?.details(face,root)
 for(let i=0;i<12;i++){
  if(gmt&&i===3)continue
  const holder=groupAt(face,0,0,0,-i*pi/6)
  if(!i){
   if(burgundy)holder.position.y=-.28
   if(gmt){holder.scale.y=.76;holder.position.y=3.57}
   slab(holder,[[-1.31,11.4],[1.31,11.4],[0,6.86]],rim,.02,.32,.06)
   slab(holder,[[-1.09,11.26],[1.09,11.26],[0,7.4]],lume,.35,.06,.02)
  }else if(i%3===0){
   if(gmt)holder.translateY(1.06)
   chamfered(holder,rim,9.64,1.17,3.78,.34,.08)
   box(holder,lume,0,9.64,.33,.95,3.56,.08,.02)
  }else{
   const radius=gmt?10.38:burgundy?10.12:10.4
   coin(holder,rim,gmt?1:burgundy?1.14:1.07,.02,.32,0,radius)
   coin(holder,lume,gmt?.87:burgundy?1.02:.95,.33,.07,0,radius)
  }
 }

 const hour=handAt(face,'hour',.72,(gmt?56.5:burgundy?56:58.5)*pi/180)
 const blade=(hand:T.Group,outer:Pair[],fill:Pair[],depth:number)=>{
  if(burgundy||gmt)put(hand,shapeWithHoles(outer,[fill],depth,.018),hands)
  else slab(hand,outer,hands,0,depth,.04)
  slab(hand,fill,lume,depth-.01,.05,.01)
 }
 blade(hour,outline([[.5,.6],[.5,4.36],[1.98,5.82],[.52,7.3],[.46,8.37]]),
  outline([[.3,1.65],[.3,4.45],[1.6,5.82],[.3,7.12],[.25,8.14]]),.14)
 const minute=handAt(face,'minute',1.16,(gmt?-63.3:burgundy?-63.4:-61.5)*pi/180)
 blade(minute,outline([[.12,1],[.39,2.2],[.39,11.8],[0,12.4]]),
  outline([[.22,2.35],[.22,11.72],[0,12.05]]),.13)

 const seconds=handAt(face,'seconds',1.6,gmt?174.4*pi/180:gilt?2.3:2.42)
 slab(seconds,outline([[.13,-4.3],[.05,12.3]]),hands,.02,.08,.02)
 if(gilt||gmt){
  slab(seconds,outline([[.26,-4.35],[.18,0]]),hands,.02,.09,.02)
  const diamond=gmt?groupAt(seconds,0,.66):seconds
  slab(diamond,[[-1.14,7.95],[0,9.09],[1.14,7.95],[0,6.81]],hands,.02,.1,.03)
  slab(diamond,[[-.82,7.95],[0,8.77],[.82,7.95],[0,7.13]],lume,.11,.05,.01)
 }else{
  coin(seconds,hands,.46,.02,.11,0,-4.6)
  coin(seconds,hands,burgundy?.81:.73,.02,.11,0,7.08)
  coin(seconds,lume,burgundy?.62:.55,.12,.05,0,7.08)
 }
 coin(face,hands,1.33,.4,.44)
 coin(face,hands,1,.84,.6)
 coin(face,hands,.7,1.44,.3)
 coin(face,MAT.steelHand,.2,1.74,.06)
 coin(face,MAT.darkVoid,.09,1.8,.02)

 // Domed sapphire that stands proud of the insert.
 const dome=grid(320,32,(u,v)=>{
  const t=u*tau,r=(seat-.05)*v
  return [sin(t)*r,cos(t)*r,thickness-z-.42*v*v-.24*v**14]
 })
 put(p,dome,MAT.crystal).renderOrder=1
}

function crown(root:T.Group,{width,thickness,gilt,burgundy,gmt}:Size){
 const m=MAT.steel,r=gmt||burgundy?3.74:gilt?3.1:2.95,long=gmt?3.38:burgundy?3.12:gilt?2.7:2.3
 const p=groupAt(root,width/2-.2,0,thickness*.48);p.rotation.y=pi/2
 put(p,polar([[.01,-.6],[r-.75,-.6],[r-.75,.7]]),m)
 const rib=(edge:number,z:number,rise:number)=>({valley:[edge-.28,z+rise] as Pair,ridge:[edge,z] as Pair})
 flutes(p,gmt?48:gilt?30:24,[rib(r-.55,.35,-.1),rib(r,.75,-.2),rib(r,long-.35,.2),rib(r-.45,long,.1)],m)
 // The Tudor rose stands in a shallow dish.
 const end=long+.05
 put(p,polar([[r-.65,long-.15],[r-.7,end+.1],[r-.9,end+.2],[r-1.05,end+.08],[0,end+.08]]),m)
 for(let i=0;i<5;i++){
  const petal=groupAt(p,0,0,end+.12,i*tau/5)
  if(gmt){
   put(petal,new T.TorusGeometry(.87,.095,8,32),m,0,1.48).scale.y=1.08
   put(petal,new T.TorusGeometry(.49,.085,8,24),m,0,.89)
  }else put(petal,new T.TorusGeometry(.48,.08,8,28),m,0,.95).scale.y=1.2
 }
 coin(p,m,.4,end+.08,.12)
}

const coinEdge=metal('steel','polish')
export function blackbay(a:number,b:number,variant:keyof typeof SIZES|GMT){
 const size:Size=typeof variant==='string'?SIZES[variant]:{
  width:41,length:48.4,thickness:14.6,insert:[16.28,19.88],scale:1.055,gilt:false,gmt:variant
 }
 const wide=size.burgundy||size.gmt
 const {width,length,thickness,insert:[inner,outer]}=size
 const root=new T.Group(),W=width/2,L=length/2,steel=MAT.steel
 const top=thickness-3.3,lugWidth=size.gmt?22:size.burgundy?21:20
 const back:Pair[]=wide?[[16.9,1.65],[17.65,1.65]]:[[.01,0],[W*.68,0],[W*.84,1.2]]
 if(wide){
  put(root,polar([[14.6,.04],[14.4,0],[0,0]]),metal('steel','turned'))
  put(root,polar([[17.2,1.7],[17.2,1.14],[16.98,.95]],168,.12),steel)
  put(root,polar([[17,.97],[16.88,.82],[14.6,.04]]),steel)
 }
 put(root,polar([...back,[W*.96,2.4],[W-.05,4.8],[W-.3,top],[.01,top]]),steel)

 const lugTop=(y:number)=>{
  const t=Math.min(1,y/L)
  return thickness-3.4-3.8*t**2.1-.45*t**14
 }
 const kx=width/37,ky=length/45.8
 buildLugs(root,{
  inner:lugWidth/2,length:L,clip:W-.4,edge:wide?half41:variant==='58'?half58:y=>half(y/ky)*kx,
  top:lugTop,bottom:y=>2.5-1.2*(y/L)**2,
  tip:size.gmt?1.95:.7,bevel:.55,fall:0,belly:.05,face:MAT.steelSatin,flank:steel
 })
 crown(root,size)

 // Fine coin edge, a polished lip and the printed aluminium insert.
 put(root,polar([[W-.42,top],[W-.08,top+.2],[W,top+.36],[W,top+1.78],[W-.08,top+1.92],[W-.2,top+2]],wide?140:132,wide?.28:.13),coinEdge)
 put(root,polar([[W-.24,top+1.9],[W-.24,top+2.08],[W-.34,top+2.26],[outer+.02,top+2.32],[outer,top+2.26]]),steel)
 const ring=polar([[inner,top+2.62],[outer,top+2.3]]),{position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/(outer*2)+.5,position.getY(i)/(outer*2)+.5)
 put(root,ring,size.gmt?.insert??insertMaterial(size))
 put(root,polar([[inner,top+2.6],[inner-.02,top+2.72],[inner-.12,top+2.74],[inner-.2,top+2.66],[inner-.2,top+2.2]]),steel)
 if(!size.gmt){
  const pip=outer-(size.burgundy?1.48:size.gilt?1.35:1.25)
  coin(root,size.gilt?MAT.gilt:steel,.86,top+2.3,.4,0,pip)
  wire(root,size.gilt?MAT.gilt:steel,.76,.1,top+2.7,0,pip)
  coin(root,MAT.creamLume,.66,top+2.62,.16,0,pip)
 }

 dialAssembly(root,size,inner-.2)
 fitBand(root,a,b,(band,a,b)=>riveted(band,a,b,{top:lugTop,startY:L-.7,startZ:2.1,width:lugWidth-1.1,claspWidth:size.gmt?18:16},size.gmt?.clasp))
 return root
}

export const models:Models={
 'tudor-bb41':(a,b)=>blackbay(a,b,'41'),
 'tudor-bb58':(a,b)=>blackbay(a,b,'58'),
 'tudor-bb54':(a,b)=>blackbay(a,b,'54')
}
