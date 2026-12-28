import * as T from 'three'
import {oyster} from '../bracelet-styles.ts'
import {buildLugs,traced} from '../case.ts'
import {base,engraving,foldTwice} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {box,coin,facets,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Point} from '../geometry.ts'
import type {Models} from '../index.ts'
import {MAT,canvasTex,once} from '../materials.ts'
import {sunray} from '../sunray.ts'
import {buildDate,powermatic80,TISSOT} from '../brands/tissot.ts'
import {fitBand} from '../wrist.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelSatin:satin,steelHand:silver,lumeCyan:lume}=MAT
const radius=16.65
const dial=once(()=>sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024)
 c.scale(1024/radius,1024/radius)
 c.fillStyle=c.strokeStyle='white'
 for(let i=0;i<180;i++){
  if(i%15===0||Math.abs(i-90)<7)continue
  c.save(); c.rotate(i*tau/180)
  c.fillRect(i%3?-.04:-.065,-14.98,i%3 ? .08:.13,i%3 ? .43:1.04)
  c.restore()
 }
 c.save(); c.translate(-4.065,-7.805); c.scale(8.13/5.97,1.35)
 for(const letter of TISSOT)c.fill(letter,'evenodd')
 c.restore()
 inscription(c,'1853',-5.4,3.3,1.04,13)
 inscription(c,'POWERMATIC 80',6.97,9.88,.67,17)
 inscription(c,'SILICIUM',8.2,4.82,.67,16)
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*.175)
  inscription(c,sign<0?'SWISS':'MADE',15.35,2.84,.5,13)
  c.restore()
 }
}),{shade:new T.Color(0x0b1b33),highlight:new T.Color(0x284970),lettering:new T.Color(0xf1f2f3)}))

// The two polished slopes meet at a ridge. The short baton clears the calendar.
function markers(p:T.Group){
 for(let i=0;i<12;i++){
  const g=groupAt(p,0,0,0,-i*tau/12),r=i===3?12.53:10.86
  const row=(y:number,w:number):Point[]=>[[-w,y,.02],[-w,y,.22],[-w*.66,y,.39],[0,y,.48],[w*.66,y,.39],[w,y,.22],[w,y,.02]]
  const a=row(r,.45),b=row(15.01,.78)
  facets(g,[a,b.slice().reverse(),...[0,1,2,3,4,5].map(j=>[a[j],a[j+1],b[j+1],b[j]])],silver)
  coin(g,lume,.32,.01,.12,0,15.56)
 }
}

function hands(p:T.Group){
 for(const name of ['hour','minute'] as const){
  const h=name==='hour',hand=handAt(p,name,h ? .61:.92,(h?55:-51)*pi/180)
  const tip=h?9.65:14.6,tail=h?3.15:4.15,w=h ? .8:.62
  const outline:Point[][]=[]
  for(const side of [-1,1]){
   const a:Point=[0,-tail,0],b:Point=[side*w,-tail+1,0],c:Point=[side*.34,tip-.91,0],d:Point=[0,tip,0]
   const e:Point=[0,-tail+1,.17],f:Point=[0,tip-.91,.12]
   for(const face of [[a,b,e],[b,c,f,e],[c,d,f]])outline.push(side<0?face.reverse():face)
  }
  facets(hand,outline,silver)
  const start=h?4.25:6.1,end=h?8.25:12.9
  slab(hand,[[-.19,start],[.19,start],[.12,end],[-.12,end]],lume,.115,.04,.008)
  coin(hand,silver,.73,-.04,.24)
 }
 const seconds=handAt(p,'seconds',1.25,-214*pi/180)
 slab(seconds,[[.18,-4.55],[.35,-4.31],[.22,-.5],[.105,15.32],[-.105,15.32],[-.22,-.5],[-.35,-4.31],[-.18,-4.55]],silver,0,.055,.012)
 coin(seconds,silver,.51,-.06,.2)
 coin(seconds,steel,.21,.14,.055)
 coin(seconds,MAT.darkVoid,.1,.195,.01)
}

const logo=once(()=>engraving(13,3,c=>inscription(c,'TISSOT',0,12,2.16,13)))
const year=once(()=>engraving(7,3,c=>inscription(c,'1853',0,6,1.9,11)))
const clasp:ClaspStyle={half:7,build(space){
 const {top,low}=space,w=space.width/2
 for(const side of [-1,1]){
  const upper=side>0,piece=space.piece(upper?'clasp-lock':'clasp-link',upper?6:12)
  const plate={top,low,face:satin,edge:steel,bevel:.1}
  piece.tile({...plate,x:[-w,w],s:upper?[.05,4.45]:[-4.45,-.05]})
  for(const x of [-1,1])piece.tile({...plate,x:x<0?[-w,-3.88]:[3.88,w],s:upper?[4.45,6.95]:[-6.95,-4.45]})
  piece.tile({...plate,face:steel,x:[-3.79,3.79],s:upper?[4.55,6.95]:[-6.95,-4.55]})
  piece.decal(upper?logo():year(),upper?13:7,3,side*2.25,top)
  piece.done()
 }
 base(space,0,w+.05,[.9,7,1.7],steel)
 foldTwice(space)
}}

const deck=traced([[0,8.3],[10,8.27],[16,7.95],[20,6.94],[23,5.03],[24.15,3.5]])
const backText=once(()=>engraving(34,34,c=>{
 for(const [i,text] of ['T127407','SAPPHIRE CRYSTAL','TISSOT','STAINLESS STEEL','WATER-RESISTANT 10 bar'].entries()){
  c.save(); c.rotate(i*tau/5)
  for(let j=0;j<text.length;j++){
   c.save(); c.rotate((j-(text.length-1)/2)*.05)
   c.font='1px Arial'; c.textAlign='center'; c.fillText(text[j],0,-14.6)
   c.restore()
  }
  c.restore()
 }
}))

function gentleman(a:number,b:number){
 const root=new T.Group()
 const back=groupAt(root)
 back.rotation.x=pi
 put(back,polar([[11.74,-.32],[12.1,0],[16.1,0],[16.6,-.55],[17,-3]]),satin)
 put(back,new T.CircleGeometry(11.75,144),powermatic80(),0,0,-.33)
 put(back,new T.PlaneGeometry(34,34),backText(),0,0,.006)
 put(root,polar([[.01,8.36],[19.7,8.36],[19.94,8.18],[19.94,3.1],[19.6,2.7],[17,2],[12,2]]),steel)
 buildLugs(root,{
  inner:10.54,length:24.15,clip:19.65,top:deck,bottom:y=>2.85-2.08*(y/24.15)**3,
  edge:traced([[0,20],[7,18.86],[10,17.89],[12.5,16.97],[15.6,15.82],[17.7,15.06],[20.2,14.1],[22.8,13.1],[24.15,12.35]]),
  bevel:.27,fall:.28,face:satin,flank:steel
 })
 const crown=groupAt(root,19.7,0,5.47)
 crown.rotation.y=pi/2
 put(crown,polar([[2.91,3.12],[3.2,2.85],[3.2,.8],[2.76,.46],[2.76,0],[0,0]],24,.29),steel)
 put(crown,polar([[0,3.31],[2.7,3.24],[2.91,3.12],[2.9,2.9]]),satin)
 box(crown,steel,0,.98,3.31,3.2,.6,.13)
 box(crown,steel,0,-.42,3.31,.68,2.3,.13)
 put(root,polar([[16.62,8.61],[17.18,10.43],[17.28,10.55]]),satin)
 put(root,polar([[17,8.34],[19.85,8.34],[20,8.49],[20,9.16],[19.9,9.27],[17.4,10.61],[17.26,10.58],[17.25,10.46]]),steel)
 const p=groupAt(root,0,0,8.64)
 put(p,new T.CircleGeometry(radius,256),dial())
 markers(p)
 buildDate(p,false,1.055)
 hands(p)
 put(root,grid(192,30,(u,v)=>[17.32*v*sin(tau*u),17.32*v*cos(tau*u),11.5-.52*v*v-.45*v**16]),MAT.crystal).renderOrder=1
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{
  top:deck,startY:24.15,startZ:2,width:21,claspWidth:18,from:15.6,bend:20
 },clasp,true))
 return root
}

export const models:Models={
 'tissot-gentleman':gentleman
}
