import * as T from 'three'
import {engraving} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {around,discRecess,engravedInsert,plainRecess} from '../engraving.ts'
import {box,coin,groupAt,polar,put,tau,wire} from '../geometry.ts'
import {MAT,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'

const pi=Math.PI
const {steel,steelSatin:satin}=MAT
const turned=metal('steel','turned')
const red=sharedStd({color:0xb20c20,metalness:.32,roughness:.4})
const rear:Record<string,T.Material>={}
export function orisBack(root:T.Group,model:'AQUIS'|'7741'){
 const pilot=model==='7741'
 const p=groupAt(root)
 p.rotation.y=pi
 put(p,polar([[11.5,-.52],[12,-.12],[12.4,0]]),turned)
 put(p,polar([[15.9,0],[16.18,-.18],[17.3,-1.4],[17.65,-2.68],[11.5,-2.68]],pilot?160:0,pilot?.19:0, pilot?1280:256),turned)
 const socket=pilot?plainRecess([[-.94,-.72],[.94,-.72],[.94,.72],[-.94,.72]]):discRecess(.86)
 const sockets=Array.from({length:6},(_,i)=>around(socket,pilot?15:14.25,tau*(i+.5)/6,true))
 engravedInsert(p,[[12.4,0],[15.9,0]],sockets,turned,satin,{depth:.45,draft:.12})
 coin(p,satin,11.65,-2.92,1.08)
 for(const [x,y,r] of [[-5.35,3.8,4.16],[.35,5.1,2.2],[4.4,2.7,2.36]]){
  put(p,polar([[0,-1.61],[r,-1.61],[r,-1.82]],48,.12),turned,x,y,0)
  wire(p,metal('gilt','soft'),r-.35,.16,-1.54,x,y)
  const wheel=new T.Shape()
  wheel.absarc(0,0,r-.31,0,tau,false)
  for(let i=0;i<6;i++){
   const angle=i*pi/3,hole=new T.Path()
   hole.absarc(0,0,r-.52,angle+.065,angle+pi/3-.065,false)
   hole.absarc(0,0,.76,angle+pi/3-.19,angle+.19,true)
   hole.closePath()
   wheel.holes.push(hole)
  }
  put(p,new T.ExtrudeGeometry(wheel,{depth:.1,bevelEnabled:false}),steel,x,y,-1.58)
  coin(p,steel,.59,-1.6,.26,x,y)
  coin(p,red,.31,-1.35,.06,x,y)
 }
 const bridge=new T.Shape()
 bridge.absarc(0,0,9.8,-.11,1.64,false)
 bridge.lineTo(-1,7.2)
 bridge.absarc(0,0,7.14,1.71,-.11,true)
 bridge.closePath()
 put(p,new T.ExtrudeGeometry(bridge,{depth:.15,bevelSize:.06,bevelThickness:.04}),satin,0,0,-1.49)
 for(const [x,y] of [[.5,8.46],[4.25,7.24],[8.54,1.45],[-8.7,.53]]){
  coin(p,turned,.72,-1.37,.16,x,y)
  box(p,MAT.darkVoid,x,y,-1.2,1.17,.12,.026,.01)
 }
 const rotor=new T.Shape()
 rotor.absarc(0,0,11.17,pi,tau,false)
 rotor.lineTo(3.5,0);rotor.absarc(0,0,3.5,0,pi,false);rotor.closePath()
 put(p,new T.ExtrudeGeometry(rotor,{depth:.24,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:80}),red,0,0,-1.13)
 put(p,new T.RingGeometry(6.85,11.15,128,1,pi,pi),turned,0,0,-.8)
 wire(p,steel,11.22,.09,-.72)
 coin(p,turned,2.45,-.88,.31)
 wire(p,steel,1.74,.14,-.53)
 coin(p,steel,.96,-.62,.19)
 rear[model]??=engraving(32,32,c=>{
  const rim=pilot?
   [['SAPPHIRE CRYSTAL',13.48,-1,-.62],['WATER RESISTANT 5 BAR',13.48,-1,.72],['STAINLESS STEEL',13.48,1,-.72],['ORIS SWISS 7741',13.48,1,.72]] as const:
   [['STAINLESS STEEL',14.25,-1,0],['WASSERDICHT',14.25,-1,-pi/3],[model,14.25,-1,pi/3],['SAPPHIRE',14.25,1,pi/3],['SWISS MADE',14.25,1,-pi/3]] as const
  for(const [text,r,sign,angle] of [...rim,['SWISS MADE ORIS HIGH MECH',8.3,1,0]] as const){
   Array.from(text).forEach((ch,i)=>{
    if(ch===' ')return
    c.save();c.rotate(angle-sign*(i-(text.length-1)/2)*(r>12?.74:.96)/r)
    c.fillStyle=r>12?'#858482':'#26272a'
    inscription(c,ch,sign*r,ch==='I'?.14:r>12?.47:.61,r>12?.81:1.12,13)
    c.restore()
   })
  }
 })
 put(p,new T.PlaneGeometry(32,32),rear[model],0,0,.009)
 put(p,new T.CircleGeometry(11.7,128),MAT.crystal,0,0,-.25).renderOrder=1
}
