import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {DEPTH,FIFTEEN,FORTYFIVE,NAME,THIRTY,TWELVE} from '../../print/aquascaphe-print.ts'
import {buildStrap,roundEnds} from '../../strap.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {steel,steelHand:hand,sandLume:lume}=MAT
const satin=metal('steel','satin'),turned=metal('steel','turned')
const dialZ=8.1
const finish=once(()=>({
 dial:sunray(dialCanvas(2048,14.45,c=>{
  c.fillStyle=c.strokeStyle='#fff'
  for(const path of [NAME,DEPTH])c.fill(new Path2D(path),'evenodd')
  c.lineWidth=.18;c.beginPath();c.arc(0,0,14.08,0,tau);c.stroke()
  for(let i=0;i<60;i++){
   const major=i%5===0
   c.fillRect(major?-.1:-.05,-14.06,major?.2:.1,major?2:.97)
   c.rotate(tau/60)
  }
 }),{shade:new T.Color(0x010517),highlight:new T.Color(0x09395e),lettering:new T.Color(0xd7b47c)}),
 keeper:sharedStd({color:0x1b1b1d,roughness:.8,envMapIntensity:.2}),
 sapphire:sharedStd({color:0x032345,roughness:.21,metalness:.15,envMapIntensity:.45}),
 crown:engraving(5,5,c=>{
  c.fillStyle='#888';c.beginPath();c.arc(0,0,2.25,0,tau);c.fill()
  c.strokeStyle=c.fillStyle='#eee';c.lineWidth=.12;c.beginPath();c.arc(0,0,2.25,0,tau);c.stroke()
  c.font='4px Arial';c.textAlign='center';c.fillText('B',0,1.45)
 }),
 buckle:engraving(10,2,c=>{
  c.fillStyle='#666';c.scale(1.65,1.65);c.translate(0,5);c.fill(new Path2D(NAME),'evenodd')
 }),
 back:engraving(30,30,c=>{
  c.fillStyle='#666'
  along(c,'ASSEMBLED IN FRANCE  •  BALTIC WATCHES  •  STAINLESS STEEL  •  20ATM   SAPPHIRE CRYSTAL  •  AQUASCAPHE  •',-90,270,13.4,'bold 1px Arial')
  c.save();c.beginPath();c.arc(0,0,11.9,0,tau);c.clip()
  c.strokeStyle='#929292';c.lineWidth=.12
  for(let i=-20;i<21;i++) {
   c.beginPath();c.moveTo(i*.75-6,-13);c.bezierCurveTo(i*.75+1,-4,i*.75-1,4,i*.75+6,13);c.stroke()
  }
  c.restore()
  c.save();c.rotate(2.08);c.translate(0,-13.4)
  c.strokeStyle='#676767';c.lineWidth=.1
  c.stroke(new Path2D('M-.95 -.36L-.95 .36L.55 -.42L1 0L.55 .42Z'))
  c.restore()
  // Outline traced in pixels on the 510 x 360 crop of the rear engraving.
  c.translate(-8.2,-8);c.scale(1/26.4,1/26.4)
  c.fillStyle='#bababa';c.strokeStyle='#747474';c.lineWidth=2.4
  for(const d of [
   'M60 88Q48 55 93 61L134 64Q150 68 154 80Q193 50 205 103L237 166L280 207L321 203Q342 162 361 202Q398 218 412 248L377 236L362 247L389 266Q436 274 461 312Q428 307 412 322Q390 266 278 263Q206 278 132 216L130 206Q76 181 63 152Z M312 231Q354 193 369 245Q341 260 312 231Z',
   'M131 206Q157 209 195 188Q156 216 131 211Z',
   'M154 164Q131 145 143 108Q143 86 166 80Q135 128 174 179L116 189Z',
   'M156 148Q141 106 177 119L206 151Q215 139 258 198Q265 215 240 210L214 183Q193 186 156 148Z',
   'M257 216L268 205L289 230L279 228Q263 240 257 216Z',
   'M81 132L103 137L131 125L138 163L120 169L111 153L106 173L92 175Z',
   'M63 86C54 56 111 55 105 80C101 96 71 101 63 86Z M69 83C67 66 101 61 99 78C97 89 71 94 69 83Z',
   'M79 116Q90 109 104 115L95 125Z'
  ]){const p=new Path2D(d);c.fill(p,'evenodd');c.stroke(p)}
  c.fillStyle='#eee'
  for(let i=0;i<16;i++){
   c.beginPath();c.arc(67+i*7.8,108-6*Math.sin(i*.53),i===15?6:3.3,0,tau);c.fill();c.stroke()
  }
 })
}))

function housing(root:T.Group){
 const {back,crown,sapphire}=finish()
 put(root,polar([[14.4,7.7],[18.7,7.7],[19,7.45],[19,2.55],[18.6,2.25],[16,2.1]]),turned)
 const edge=traced([[0,18.95],[8,17.24],[12,15.24],[14,14.4],[16,13.75],[20,12.75],[23.5,12.05]])
 buildLugs(root,{inner:10.03,length:23.5,clip:18.88,edge,
  top:traced([[0,7.45],[13,7.45],[17,7.05],[20,6.3],[22,5.25],[23.5,3.8]]),
  bottom:traced([[0,2.48],[14,2.42],[18,2.05],[21,1.42],[23.5,.65]]),
  bevel:.18,tip:.42,rake:.3,fall:.18,belly:.06,face:satin,flank:satin,edgeFinish:steel})
 for(const x of [-1,1])for(const y of [-1,1]){
  const hole=groupAt(root,x*edge(20.15),y*20.15,3.15)
  hole.rotation.y=x*tau/4
  coin(hole,MAT.darkVoid,.56,-.18,.33);coin(hole,satin,.34,.14,.02)
 }
 const knob=flutedCrown(root,{x:18.8,z:4.65,radius:3.33,length:3.4,flutes:36,cut:.32,dome:.35,body:steel,cap:satin})
 put(knob,new T.PlaneGeometry(5,5),crown,0,0,3.41)
 const lid=groupAt(root,0,0,0);lid.rotation.y=Math.PI
 put(lid,polar([[0,0],[14.55,0],[15,-.14],[16.25,-.88],[16.85,-1.65],[16.85,-2.4]]),steel)
 coin(lid,turned,14.7,-.12,.125)
 put(lid,new T.PlaneGeometry(30,30),back,0,0,.02)
 for(let i=0;i<6;i++)box(groupAt(lid,0,0,0,i*tau/6),satin,0,16,-.94,2.15,1.24,.6,.08)
 put(root,polar([[14.4,7.65],[14.4,8.12],[15.36,10.65],[15.95,10.98],[18.98,10.68],[19.27,10.43],[19.27,7.8],[18.9,7.62],[14.4,7.62]]),turned)
 put(root,polar([[19.14,10.62],[19.5,10.35],[19.5,8.05],[19.18,7.82]],90,.22,900,.48),steel)
 put(root,polar([[15.95,10.94],[16.09,11],[18.72,11],[18.87,10.7]]),sapphire)
 for(const {outer,holes} of [...FIFTEEN,...THIRTY,...FORTYFIVE])put(root,shapeWithHoles(outer,holes,.025,0),lume,0,0,11.005)
 slab(root,[[-1.5,18.35],[0,16.52],[1.5,18.35]],lume,11.005,.025,0)
 for(let i=0;i<12;i++)if(i%3)coin(groupAt(root,0,0,0,i*tau/12),lume,.355,11.005,.025,0,17.5)
 put(root,polar([[0,13],[7,12.92],[12,12.67],[14,12.39],[15,11.98],[15.36,11.38],[15.36,10.6]]),MAT.crystal).renderOrder=1
}

function face(root:T.Group){
 const dial=groupAt(root,0,0,dialZ)
 put(dial,new T.CircleGeometry(14.45,256),finish().dial)
 for(const {outer,holes} of TWELVE)put(dial,shapeWithHoles(outer,holes,.14,.01),lume,0,0,.012)
 for(let i=1;i<12;i++){
  const plot=groupAt(dial,0,0,0,i*tau/12)
  if(i%3){
   coin(plot,MAT.giltHand,.83,.01,.14,0,10.56)
   coin(plot,lume,.68,.14,.06,0,10.56)
  }else{
   const slot=mirror([[.12,8.15],[1,11.22],[.95,11.4]])
   put(plot,shapeWithHoles(mirror([[.2,7.98],[1.14,11.26],[1.05,11.55]]),[slot],.105,0),MAT.darkVoid,0,0,.005)
   slab(plot,slot,lume,.01,.05,0)
  }
 }
 for(const [name,z,angle,end,tip,w] of [['hour',.52,56.4,7.45,9.22,1],['minute',.99,-49,10.95,13.05,.82]] as const){
  const g=handAt(dial,name,z,angle*tau/360)
  const slot=mirror([[w-.37,1.8],[w-.37,end-.35]])
  put(g,shapeWithHoles(mirror([[.66,.4],[w,1.8],[w,end],[.02,tip]]),[slot],.14,.035),hand)
  slab(g,slot,lume,.03,.12,.01)
  coin(g,hand,name==='hour'?1.23:1,-.08,.28)
 }
 const sec=handAt(dial,'seconds',1.54,-224.8*tau/360)
 slab(sec,mirror([[.09,-3.5],[.09,13.42]]),hand,0,.09,.01)
 coin(sec,hand,.42,0,.12,0,-3.38)
 coin(sec,hand,.74,0,.13,0,7.85);coin(sec,lume,.58,.12,.04,0,7.85)
 coin(sec,hand,.69,-.13,.4);coin(sec,MAT.darkVoid,.19,.27,.04)
}

const rubber=once(()=>{
 const map=canvasTex(1024,1024,c=>{
  c.fillStyle='#171719';c.fillRect(0,0,1024,1024)
  c.save();c.translate(512,512);c.rotate(Math.PI/4)
  for(let i=-15;i<=15;i++)for(let j=-15;j<=15;j++){
   c.save();c.translate(i*51.72,j*51.72);if((i+j)%2)c.rotate(Math.PI/2)
   for(let k=-2;k<=2;k++){
    c.fillStyle='#09090a';c.fillRect(-24,k*10,48,5)
    c.fillStyle='#59595b';c.fillRect(-24,k*10-3,48,3)
   }
   c.restore()
  }
  c.restore()
  for(const x of [0,972])for(let y=0;y<1024;y+=32){
   c.fillStyle='#121213';c.fillRect(x,y,52,32)
   c.fillStyle='#525254';c.fillRect(x,y,52,6)
  }
  // Two rows of side vents per tile, halfway between the centre holes.
  c.fillStyle='#010101'
  for(const y of [256,768])for(const x of [294,730]){
   c.beginPath();c.moveTo(x-49,y);c.lineTo(x,y-55);c.lineTo(x+49,y);c.lineTo(x,y+55);c.fill()
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping

 const bumpMap=map.clone();bumpMap.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap,bumpScale:4,roughness:.78,envMapIntensity:.16})
})

const lining=once(()=>{
 const map=canvasTex(512,1024,c=>{
  c.fillStyle='#18181a';c.fillRect(0,0,512,1024)
  c.translate(256,1024);c.scale(28,-28)
  c.strokeStyle='#050506';c.fillStyle='#090909';c.lineWidth=.16
  c.beginPath();c.roundRect(-8,4,16,12,1);c.stroke()
  c.font='2px Arial';c.textAlign='center';c.fillText('20 mm',0,3.5)
  c.scale(2.5,6);c.translate(0,6.65);c.stroke(new Path2D(NAME))
 })
 return sharedStd({map,roughness:.8,envMapIntensity:.22})
})

// A narrow U with radiused shoulders and a broad signed crossbar.
function buckleShape(r:number){
 const s=new T.Shape(),w=r+1.85
 s.moveTo(-r,-5);s.lineTo(-w,-5);s.lineTo(-w,4)
 s.quadraticCurveTo(-w,8.65,-w+4.5,8.65)
 s.lineTo(w-4.5,8.65);s.quadraticCurveTo(w,8.65,w,4)
 s.lineTo(w,-5);s.lineTo(r,-5);s.lineTo(r,2.85)
 s.quadraticCurveTo(r,5.25,r-2.4,5.25)
 s.lineTo(-r+2.4,5.25);s.quadraticCurveTo(-r,5.25,-r,2.85)
 s.closePath()
 return s
}

function aquascaphe(a:number,b:number){
 const root=new T.Group()
 housing(root);face(root)
 fitBand(root,a,b,(band,a,b)=>{
  const path=new BandPath(wristCurve(a,b,20.15,3.15,1.95))
  buildStrap(band,{
   path,width:20,buckleWidth:16,thick:2.85,
   rolled:true,material:rubber(),taper:52,keepers:[{at:13,length:10.5,thick:1}],lining:lining(),
   holes:{pitch:8,before:9,after:3,both:true,shape:()=>new T.CircleGeometry(.96,4)},
   buckle:{metal:steel,loop:finish().keeper,bow:()=>0,frame:{shape:buckleShape,reach:6.1},bar:3.2,depth:1.65,square:true,prong:1.25,
    mark:{material:finish().buckle,w:10,h:2,y:7.1}}
  })
  // Anchor vents to the pin on every wrist. Keep the underside stamp at the lug.
  band.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const uv=o.geometry.attributes.uv
   if(o.material===rubber())for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)*path.length-path.length-6.5)/16)
   if(o.material===lining())for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)/3)
  })
  roundEnds(band,20.15,.74)
 })
 return root
}

export const models:Models={
 'baltic-aquascaphe':aquascaphe
}
