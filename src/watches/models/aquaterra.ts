import * as T from 'three'
import {figures,windowTex} from '../calendar.ts'
import {buildBracelet} from '../bracelet.ts'
import {buildLugs,traced} from '../case.ts'
import {base,engraving,foldTwice} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {coin,facets,flutes,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,seeded,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {omega,seamaster,wordmark} from '../brands/omega.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import {calibre8800} from './seamaster.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelSatin:satin,steelHand:hand,lumeBlue:lume}=MAT
interface Hand {tail:number;end:number;wide:number;at:number;length:number;tip:number}
/** Everything on the dial that differs between the two sizes, in mm from the pinion. */
interface Face {
 face:number;z:number
 /** Lightest tone of the sunburst. */
 shine:string
 /** Height of the ridge on a marker. */
 ridge:number
 /** Cuts of the teak pattern: Y downward, half the gap in its middle, and the width of a broad slot. */
 cuts:[number,number,number?][]
 /** Radius where the teak ends, and of the line around it. */
 teak:number;ring:number
 /** Minute marks from the outside, and the numerals: radius, width, height and pen. */
 marks:[number,number,number];numerals:[number,number,number,number]
 /** Angle, radius, width, height and pen of SWISS and MADE. */
 swiss:[number,number,number,number,number]
 /** Window: middle, width and height. */
 date:[number,number,number]
 numeral:{x:number;y:number;height:number;pen:number;one:number;two:number}
 frame:{top:Pair;bottom:Pair;outerTop:Pair;outerBottom:Pair}
 /** Marker: start, end and half widths there, then the same for its lume. */
 marker:[number,number,number,number];lume:[number,number,number,number]
 hour:Hand&{angle:number;lume:Pair[]}
 minute:Hand&{angle:number;neck:number;head:Pair[];lume:Pair[]}
 seconds:{angle:number;shaft:Pair[];arrow:Pair[];lume:Pair[]}
}
// 220.10.41.21.01.001. Coordinates measured from Omega's front, 25.55 px/mm.
const LINES=[-13.63,-12.89,-12.58,-11.76,-10.78,-10.04,-9.69,-8.95,-7.93,-7.15,-6.8,-6.05,-5.12,-4.26,-3.95,-3.2,-2.27,-1.45,-1.09,-.27,
 .62,1.45,1.76,2.58,3.55,4.3,4.65,5.39,5.98,6.64,7.19,7.5,8.32,9.22,10.04,10.39,11.17,12.11,12.93,13.24,14.02]
const FACE41:Face={
 face:16.5,z:9.25,shine:'#424347',ridge:.29,teak:14.52,ring:14.66,
 cuts:LINES.map(y=>[y,y< -8.6?0:y< -6.4?1.36:y< -5?3.26:y< -3.4?3.78:y>10?1.86:y>5.8&&y<7?4.5:y>4.8&&y<5.8?2.28:0]),
 marks:[16.27,1.08,.092],numerals:[15.62,1.99,1.04,16],swiss:[.193,16,2,.36,17],
 date:[11.855,2.62,3.03],numeral:{x:.05,y:11.94,height:2.2,pen:.32,one:1.25,two:2},
 frame:{top:[1.18,10.33],bottom:[1.36,13.32],outerTop:[1.38,10.15],outerBottom:[1.62,13.52]},
 marker:[9.91,14.41,.23,.94],lume:[12.03,14.38,.07,.49],
 hour:{angle:-56,tail:-2,end:.33,wide:.81,at:0,length:9.3,tip:.2,lume:[[.35,1.6],[.065,6]]},
 minute:{angle:47.4,tail:-2,end:.24,wide:.71,at:0,length:14.25,neck:11.31,tip:.19,
  head:[[1.05,11.1],[0,14.25],[-1.05,11.1]],lume:[[-.61,11.5],[.61,11.5],[0,13.68]]},
 seconds:{angle:222.5,shaft:[[-.07,-4.8],[.07,-4.8],[.47,-3.95],[.13,0],[.045,16.28],[-.045,16.28],[-.13,0],[-.47,-3.95]],
  arrow:[[-.69,10.1],[0,13.28],[.69,10.1]],lume:[[-.42,10.36],[.42,10.36],[0,12.42]]}
}
// 220.10.38.20.01.005, measured on its own front, 24.28 px/mm. The print has the same size as on the 41.
const FACE38:Face={
 face:14.95,z:8.66,shine:'#28292c',ridge:.12,teak:13.6,ring:13.7,
 cuts:[[-13.03,0,.3],[-12.1,0],[-11.1,0],[-10.14,0,.3],[-9.18,0],[-8.22,1.25],[-7.22,1.4,.3],[-6.3,2.9],[-5.34,3.1],[-4.34,3.75,.3],
  [-3.4,0],[-2.42,0],[-1.46,0,.3],[-.5,0],[.5,0],[1.42,0,.3],[2.42,0],[3.34,0],[4.34,0,.3],[5.26,2.25],[6.22,4.45],
  [7.22,0,.3],[8.14,0],[9.1,1.55],[10.12,1.65,.3],[11.1,1.7],[12.02,1.75],[13.02,0,.3]],
 marks:[14.7,.8,.085],numerals:[14.34,1.66,.84,15],swiss:[.212,14.56,2.12,.4,17],
 date:[10.33,2.3,2.87],numeral:{x:-.06,y:10.5,height:2.05,pen:.29,one:1.27,two:1.9},
 frame:{top:[1.03,8.92],bottom:[1.18,11.74],outerTop:[1.19,8.74],outerBottom:[1.42,11.95]},
 marker:[9.5,13.64,.27,.78],lume:[11.45,13.61,.09,.42],
 hour:{angle:-56.8,tail:-2.1,end:.25,wide:1.05,at:.35,length:8.55,tip:.23,lume:[[.33,1.5],[.06,5.25]]},
 minute:{angle:47.3,tail:-2.4,end:.24,wide:.95,at:.4,length:13.12,neck:10.28,tip:.33,
  head:[[.4,10.28],[1.12,10.06],[1.19,10.16],[.07,13.1],[-.07,13.1],[-1.19,10.16],[-1.12,10.06],[-.4,10.28]],lume:[[-.79,10.5],[.79,10.5],[0,12.7]]},
 seconds:{angle:222,shaft:[[-.29,-4.42],[.29,-4.42],[.63,-4.1],[.36,-.6],[.13,0],[.05,14.27],[-.05,14.27],[-.13,0],[-.36,-.6],[-.63,-4.1]],
  arrow:[[-.6,9.3],[-.42,9.12],[.42,9.12],[.6,9.3],[.05,12.2],[-.05,12.2]],lume:[[-.4,9.45],[.4,9.45],[0,11.35]]}
}
const paintings=(f:Face)=>({
 dial:sharedStd({roughness:.39,metalness:.22,envMapIntensity:.38,map:canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/f.face,1024/f.face)
  const sun=c.createConicGradient(.2,0,0),random=seeded(8900)
  for(let i=0;i<=8;i++)sun.addColorStop(i/8,i%2?f.shine:'#131416')
  c.fillStyle=sun;c.fillRect(-17,-17,34,34)
  for(let i=0;i<7500;i++){
   c.rotate(tau/7500);c.fillStyle='rgba(255,255,255,'+random()*.048+')';c.fillRect(0,0,.012,16)
  }
  // Horizontal teak cuts stop at the lettering, date and chapter ring.
  c.save();c.beginPath();c.arc(0,0,f.teak,0,tau);c.clip()
  for(const [y,gap,broad] of f.cuts)for(const side of [-1,1]){
   c.save();c.scale(side,1)
   if(broad){
    // A broad slot shows both of its edges and ends in a half round.
    const end=gap?broad/2:0,x=gap+end
    c.beginPath();c.moveTo(16,y-broad/2);c.lineTo(x,y-broad/2)
    if(gap)c.arc(x,y,end,-pi/2,pi/2,true)
    else c.lineTo(x,y+broad/2)
    c.lineTo(16,y+broad/2);c.closePath()
    c.fillStyle='#26272a';c.fill()
    c.fillStyle='#08090a';c.fillRect(x,y-broad/2-.05,16-x,.12)
    c.fillStyle='#18191b';c.fillRect(x,y+broad/2-.05,16-x,.07)
    c.fillStyle='#5c5d60';c.fillRect(x,y+broad/2+.02,16-x,.035)
    if(gap){c.lineWidth=.07;c.strokeStyle='#08090a';c.beginPath();c.arc(x,y,end,-pi/2,pi/2,true);c.stroke()}
   }else{
    c.fillStyle='#08090a';c.fillRect(gap,y-.06,16-gap,.12)
    c.fillStyle='#5c5d60';c.fillRect(gap,y+.06,16-gap,.04)
   }
   c.restore()
  }
  c.restore()
  c.strokeStyle='#0a0b0c';c.lineWidth=.12;c.beginPath();c.arc(0,0,f.ring,0,tau);c.stroke()
  c.fillStyle='#fff'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   // SWISS and MADE leave only the inner end of the marks beside them.
   if(f===FACE38&&(i===28||i===32))c.fillRect(-.04,-14.2,.08,.3)
   else if(i%5)c.fillRect(-f.marks[2]/2,-f.marks[0],f.marks[2],f.marks[1])
   else{
    const below=i>=20&&i<=40
    if(below)c.rotate(pi)
    inscription(c,String(i||60).padStart(2,'0'),below?f.numerals[0]:-f.numerals[0],f.numerals[1],f.numerals[2],f.numerals[3])
   }
   c.restore()
  }
  for(const side of [-1,1]){
   c.save();c.rotate(side*f.swiss[0]);inscription(c,side>0?'SWISS':'MADE',f.swiss[1],f.swiss[2]*(side<0?.94:1),f.swiss[3],f.swiss[4]);c.restore()
  }
  seamaster(c,.15)
  c.fill(new Path2D(CERT),'evenodd')
  c.fillStyle='#000';c.fillRect(-f.date[1]/2,f.date[0]-f.date[2]/2,f.date[1],f.date[2])
 })}),
 date:sharedStd({roughness:.39,metalness:.22,envMapIntensity:.38,map:windowTex(f.date[1],f.date[2],{date:8},(c,roll)=>{
  const [y,w,h]=f.date,n=f.numeral,size=n.height/2.2
  c.fillStyle='#000';c.fillRect(-2,-2,4,4)
  c.translate(0,-y);c.fillStyle=c.strokeStyle='#fff'
  roll('date',[-w/2,y-h/2,w,h],(value,posed)=>{
   if(!posed){figures(c,value,{...n,gap:.2});return}
   c.save();c.translate(n.x-.05*size,n.y);c.scale(size,size);c.translate(0,-11.94);c.fill(new Path2D(DATE),'evenodd');c.restore()
  },'left')
 })}),
 logo:sharedStd({metalness:.65,roughness:.22,transparent:true,map:canvasTex(768,512,c=>{
  c.translate(384,1024);c.scale(112,112);c.fillStyle='#fff';c.fill(new Path2D(LOGO),'evenodd')
 })}),
 frame:sharedStd({color:0x202126,metalness:.52,roughness:.34}),
 crown:engraving(3,3,c=>{c.fillStyle='#53555a';omega(c,0,0,2.2)}),
 clasp:f===FACE41?engraving(14,8,c=>{c.fillStyle='#77787b';omega(c,0,-1.3,3.4);wordmark(c,0,1.9,12)})
  :engraving(15,8,c=>{c.fillStyle='#66676a';omega(c,0,-1.95,3.35);wordmark(c,0,1.42,12.4)}),
 movement:f===FACE41?movement():calibre8800(),
 back:f===FACE41?backMark41():backMark38()
})
const finishes=new Map<Face,ReturnType<typeof paintings>>()
function finish(f:Face){
 let made=finishes.get(f)
 if(!made)finishes.set(f,made=paintings(f))
 return made
}

// Diamond-cut ridge with two independently reflecting slopes.
function ridge(p:T.Object3D,start:number,end:number,a:number,b:number,h:number){
 const lo:Point=[0,start,h],hi:Point=[0,end,h]
 facets(p,[[[-a,start,0],lo,hi,[-b,end,0]],[lo,[a,start,0],[b,end,0],hi]],hand)
}
/** Two slopes of a hand, broadest at `at`. */
function blade(p:T.Object3D,h:Hand,to:number,height:number,low:number,thick:number){
 ridge(p,h.tail,h.at,h.end,h.wide,height)
 ridge(p,h.at,to,h.wide,h.tip,height)
 slab(p,[[-h.end,h.tail],[h.end,h.tail],[h.wide,h.at],[h.tip,to],[-h.tip,to],[-h.wide,h.at]],hand,low,thick)
}
function dial(root:T.Object3D,f:Face){
 const p=groupAt(root,0,0,f.z),look=finish(f),turn=pi/180
 put(p,new T.CircleGeometry(f.face,192),look.dial)
 put(p,new T.PlaneGeometry(f.date[1],f.date[2]),look.date,0,-f.date[0],.006).castShadow=false
 put(p,new T.PlaneGeometry(768/112,512/112),look.logo,0,768/112,.15).castShadow=false
 const [start,end,narrow,wide]=f.marker,[from,to,fine,broad]=f.lume
 for(let i=0;i<12;i++){
  if(i===6)continue
  const m=groupAt(p,0,0,.24,i*tau/12)
  slab(m,[[-narrow,start],[narrow,start],[wide,end],[-wide,end]],steel,-.18,.15)
  ridge(m,start,end,narrow,wide,f.ridge)
  slab(m,[[-fine,from],[fine,from],[broad,to],[-broad,to]],lume,f.ridge+.001,.025,.01)
 }
 // Bevel around the trapezoidal date aperture.
 const {top,bottom,outerTop,outerBottom}=f.frame,rim:Point[][]=[]
 const at=([x,y]:Pair,z:number,s=1):Point=>[s*x,-y,z]
 for(const s of [-1,1]){
  const wall:Point[]=[at(top,.01,s),at(bottom,.01,s),at(outerBottom,.14,s),at(outerTop,.14,s)]
  rim.push(s>0?wall:wall.reverse())
 }
 rim.push([at(top,.01,-1),at(top,.01),at(outerTop,.14),at(outerTop,.14,-1)],
  [at(outerBottom,.14,-1),at(outerBottom,.14),at(bottom,.01),at(bottom,.01,-1)])
 facets(p,rim,look.frame)
 const hour=handAt(p,'hour',.77,-f.hour.angle*turn),[inner,outer]=f.hour.lume
 blade(hour,f.hour,f.hour.length,.205,-.11,.07)
 slab(hour,[[-inner[0],inner[1]],[inner[0],inner[1]],[outer[0],outer[1]],[-outer[0],outer[1]]],lume,.21,.025)
 const m=f.minute,minute=handAt(p,'minute',1.19,-m.angle*turn)
 blade(minute,m,m.neck+.07,.17,-.08,.07)
 slab(minute,m.head,hand,-.08,.07)
 slab(minute,m.lume,lume,.04,.04)
 const seconds=handAt(p,'seconds',1.61,-f.seconds.angle*turn)
 slab(seconds,f.seconds.shaft,hand,0,.05)
 slab(seconds,f.seconds.arrow,hand,.06,.045)
 slab(seconds,f.seconds.lume,lume,.12,.02)
 coin(seconds,steel,.6,.05,.16);coin(seconds,satin,.22,.21,.13);wire(seconds,steel,.19,.035,.34)
}

// Sapphire display back. The rotor is shown at rest, with the balance on the left.
function movement(){
 return sharedStd({metalness:.55,roughness:.36,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(38,38)
  const disc=(x:number,y:number,r:number,color:string)=>{
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();c.lineWidth=.09;c.strokeStyle='#494949';c.stroke()
  }
  const stripes=(n:number)=>{
   const g=c.createConicGradient(0,0,0)
   for(let i=0;i<n;i++){
    g.addColorStop(i/n,'#adb0b3');g.addColorStop((i+.8)/n,'#faf9f5')
   }
   c.fillStyle=g;c.fillRect(-14,-14,28,28)
  }
  stripes(44)
  c.lineWidth=.1;c.strokeStyle='#555'
  c.stroke(new Path2D('M-10 -8Q-2 -8 -4 -13M-6 0Q-3 -4 -4 -7Q0 -11 6 -9Q11 -7 12 0M0 -13Q2 -11 2 -9'))
  disc(-8,-3.45,3.85,'#202124');disc(-8,-3.45,3.12,'#bda574')
  c.fillStyle='#dbdada';c.fillRect(-9,-6.95,2,7)
  for(const [x,y] of [[-8,-3.45],[-2,-6],[2,-4],[3,-7],[6,-4.4],[7,-2],[1,-10]]){
   disc(x,y,.87,'#ddd');disc(x,y,.44,'#a31e54')
  }
  for(const [x,y] of [[-6,-9],[-4,-2],[4,-11],[9,-5],[10,-1]]){
   disc(x,y,.84,'#39393e');c.fillStyle='#111';c.fillRect(x-.83,y-.11,1.66,.22)
  }
  c.save();c.beginPath();c.arc(0,0,13.1,0,pi);c.closePath();c.clip();stripes(52);c.stroke();c.restore()
  disc(0,0,2.3,'#c5c5c6');disc(0,0,1.35,'#555');disc(0,0,.9,'#ddd')
  c.fillStyle='#9e1923';c.textAlign='center';c.font='1.12px Arial'
  const name='OMEGA MASTER CO-AXIAL 8900'
  for(const [i,ch] of [...name].entries()){
   c.save();c.rotate((name.length/2-i)*.086);c.fillText(ch,0,9.9);c.restore()
  }
  c.save();c.rotate(1.27);omega(c,0,9.4,1.12);c.restore()
 })})
}
const backMark41=()=>engraving(33,33,c=>{
 c.fillStyle='#48494a';c.font='1.33px Arial';c.textAlign='center'
 for(const [i,ch] of [...'150m / 500ft'].entries()){
  c.save();c.rotate((i-5.5)*.074-pi/2);c.fillText(ch,0,-14.56);c.restore()
 }
})
const backMark38=()=>engraving(33,33,c=>{
 c.fillStyle='#6a6a6b';c.textAlign='center';c.textBaseline='middle'
 const arc=(text:string,below:boolean,step:number)=>{
  c.font='500 1.5px "Eurostile Extended","Microgramma",Verdana,sans-serif'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate((i-(text.length-1)/2)*step+(below?pi:0));c.fillText(ch,0,-14.75);c.restore()
  }
 }
 arc('AQUA TERRA',false,.093);arc('150m / 500ft',true,.075)
})
const edge=traced([[0,20.46],[2,20.38],[4,20.1],[6,19.65],[8,19.09],[10,18.41],[12,17.69],[16,16],[20,14.2],[21.5,13.4],[22.7,12.3],[23.95,10.1]])
const facet=traced([[5,19.8],[9,17.86],[12,16.04],[16,13.83],[20,11.92],[23.95,10.05]])
const top=(y:number)=>9.05-4.67*(y/23.95)**2
function housing(root:T.Object3D){
 put(root,polar([[13.48,.53],[13.48,.28],[13.8,.04],[14,0],[16.6,.03],[17,.16],[19.24,2.74],[20.28,3.14],[20.46,3.35],[20.46,8.95],[20.3,9.12],[16.5,9.12]]),satin)
 put(root,new T.CircleGeometry(13.5,128).rotateY(pi),finish(FACE41).movement,0,0,.44)
 put(root,new T.RingGeometry(14,16.5,128).rotateY(pi),finish(FACE41).back,0,0,-.015).castShadow=false
 wire(root,steel,13.73,.14,.17)
 buildLugs(root,{inner:10.04,length:23.95,clip:20.22,edge,top,
  bottom:y=>3.22-2.45*(y/23.95)**2,fall:.1,rake:1.85,tip:.68,
  face:satin,flank:satin,edgeFinish:steel,lyre:{from:facet,slope:.4,finish:steel}})
 put(root,polar([[19.98,9],[20.17,9.13],[20.17,9.53],[20.08,9.75],[18.31,11.84],[18.1,11.96],[17.93,11.96],[17.89,11.66]]),steel)
 put(root,polar([[17.9,11.7],[16.58,9.3],[16.45,9.21]]),satin)
 put(root,grid(224,28,(u,v)=>[17.98*v*sin(u*tau),17.98*v*cos(u*tau),13.2-.94*v*v-.45*v**18]),MAT.crystal).renderOrder=1
 const crown=groupAt(root,20.22,0,6.1)
 crown.rotation.y=pi/2
 const rib=(r:number,z:number)=>({valley:[r-.27,z] as Pair,ridge:[r,z] as Pair})
 put(crown,polar([[.02,-.66],[2.48,-.66],[2.54,.38],[2.91,.46]]),steel)
 flutes(crown,16,[rib(3.06,.41),rib(3.28,1.97),rib(3.18,2.21),rib(2.7,2.62)],steel)
 put(crown,polar([[2.68,2.55],[2.61,2.74],[2.27,2.89],[1.96,3.04],[0,3.04]]),steel)
 put(crown,new T.PlaneGeometry(3,3),finish(FACE41).crown,0,0,3.06).castShadow=false
}

function aquaTerra(a:number,b:number){
 const root=new T.Group()
 housing(root);dial(root,FACE41)
 fitBand(root,a,b,(band,a,b)=>{
  const path=new BandPath(wristCurve(a,b,24.1,2.92,1.87))
  const outer={face:satin,edge:steel,side:satin,width:4.45,bevel:.18}
  buildBracelet(band,{
   path,pitch:6.55,thick:3.18,arch:.4,roll:1.02,taper:.9,gap:.085,
   columns:[{...outer,x:-7.775},{x:0,width:11.1,face:steel,phase:.5,lift:.16,bevel:.16},{...outer,x:7.775}],
   endLink:{from:17.3,top:y=>top(y)-.15,bend:22.6,joint:21.63},
   detail:(links,frame,{column,x,width,length})=>{
    if(column===1)return
    const side=column?1:-1,at=x+side*(width/2+.025),y=length/2-1.51
    links.part(frame,new T.TorusGeometry(.73,.05,6,24).rotateY(pi/2).translate(0,y,0),steel,at)
    links.part(frame,new T.BoxGeometry(.04,1.33,.13).rotateX(.7).translate(0,y,0),MAT.darkVoid,at)
   },
   clasp:{half:5.55,build(space){
    const w=space.width/2,{top,low}=space
    const lock=space.piece('clasp-cover',12,-5.55,top,-1.45)
    lock.tile({x:[-w,w],s:[-5.57,5.57],top:top+.69,low,face:satin,edge:steel,bevel:.24})
    lock.decal(finish(FACE41).clasp,14,8,0,top+.69);lock.done()
    base(space,.2,w+.08,[1.06,5.8,1.92],steel);foldTwice(space,5.55)
   }}
  })
 })
 return root
}

// The 38 has its own proportions, a lobed crown, a caseback with sixteen facets and the
// bracelet of 2026, which tapers and has rounder links under a longer cover.
const edge38=traced([[0,19],[2,18.85],[4,18.52],[6,17.97],[8,17.33],[10.1,16.6],[12.1,15.88],[14.2,15.15],[16.3,14.38],[18.4,13.52],[20.6,12.4],[21.5,11.4],[22.46,9.6]])
const facet38=traced([[5,18.35],[8,17],[10.2,15.9],[13.3,14.3],[16,12.9],[19,11.35],[22.46,9.55]])
const top38=(y:number)=>8.47-4.37*(y/22.46)**3.4
const BACK=12.9,LENS=17.9
function back38(root:T.Object3D){
 put(root,polar([[16.4,.18],[16.2,.1],[13.3,0],[13.1,0]]),metal('steel','turned'))
 put(root,polar([[13.1,0],[BACK,.1],[12.6,.35],[12.6,.6]]),steel)
 put(root,new T.CircleGeometry(12.7,96).rotateY(pi),finish(FACE38).movement,0,0,.5)
 put(root,new T.RingGeometry(13.4,16.1,128).rotateY(pi),finish(FACE38).back,0,0,-.015).castShadow=false
 // Polished slope with sixteen frosted lenses, one of them at 6 o'clock.
 const count=16,bow=(u:number)=>{const k=u*count+.5,q=2*(k-Math.floor(k))-1;return LENS-.95*(1-q*q)}
 const cone=(r:number)=>.18+(r-16.4)*.9
 const zone=(from:(u:number)=>number,to:(u:number)=>number,lift:number,m:T.Material)=>put(root,grid(count*20,3,(u,v)=>{
  const r=from(u)+(to(u)-from(u))*v
  return [r*sin(-u*tau),r*cos(u*tau),cone(r)+lift*(r-from(u))]
 }),m)
 zone(()=>16.4,bow,0,steel)
 zone(bow,()=>LENS,.35,metal('steel','frosted'))
}
function housing38(root:T.Object3D){
 back38(root)
 put(root,polar([[LENS,1.53],[18.2,2.3],[18.6,2.94],[18.76,3.14],[18.76,8.38],[18.6,8.53],[15.1,8.53]]),metal('steel','turned'))
 buildLugs(root,{inner:9.54,length:22.46,clip:18.72,edge:edge38,top:top38,
  bottom:y=>3.01-2.29*(y/22.46)**2,fall:.1,rake:1.85,tip:.62,
  face:satin,flank:satin,edgeFinish:steel,lyre:{from:facet38,slope:.4,finish:steel}})
 put(root,polar([[18.44,8.42],[18.62,8.55],[18.62,9.35],[18.57,9.6],[18.42,9.8],[18.1,10.06],[17.4,10.55],[16.9,10.88],[16.72,10.96],[16.55,10.98],[16.5,10.8]]),steel)
 put(root,polar([[16.5,10.82],[16.05,10.6],[15.02,8.72],[14.9,8.62]]),satin)
 put(root,grid(224,28,(u,v)=>[16.6*v*sin(u*tau),16.6*v*cos(u*tau),12.36-.88*v*v-.42*v**18]),MAT.crystal).renderOrder=1
 const crown=groupAt(root,18.75,0,5.7)
 crown.rotation.y=pi/2
 // Ten soft lobes under a smooth domed end.
 put(crown,polar([[2.72,2.22],[2.98,1.9],[2.98,.32],[2.8,.12],[2.3,0]],10,.42,240,.8),steel)
 put(crown,polar([[0,2.72],[1.62,2.72],[1.95,2.66],[2.3,2.46],[2.58,2.12],[2.6,1.7]]),steel)
 coin(crown,metal('steel','frosted'),1.62,.1,2.7)
 put(crown,new T.PlaneGeometry(3,3),finish(FACE38).crown,0,0,2.83).castShadow=false
}
function aquaTerra38(a:number,b:number){
 const root=new T.Group()
 housing38(root);dial(root,FACE38)
 fitBand(root,a,b,(band,a,b)=>{
  const path=new BandPath(wristCurve(a,b,22.6,2.75,1.87))
  const outer={face:satin,edge:steel,side:steel,width:4.38,bevel:.16}
  buildBracelet(band,{
   path,pitch:7.9,thick:3.3,arch:.75,roll:1.2,taper:.895,gap:.085,
   columns:[{...outer,x:-7.31},{x:0,width:10.2,face:steel,phase:.5,lift:.16,bevel:.12},{...outer,x:7.31}],
   endLink:{from:16,top:y=>top38(y)-.15,bend:21.1,joint:20.9},
   detail:(links,frame,{column,x,width,length})=>{
    if(column===1)return
    const side=column?1:-1,at=x+side*(width/2+.025),y=length/2-1.75
    links.part(frame,new T.TorusGeometry(.78,.05,6,24).rotateY(pi/2).translate(0,y,0),steel,at)
    links.part(frame,new T.BoxGeometry(.04,1.42,.15).rotateX(.7).translate(0,y,0),MAT.darkVoid,at)
   },
   clasp:{half:8.2,build(space){
    const w=space.width/2,{top,low}=space
    const lock=space.piece('clasp-cover',12,-8.2,top,-1.45)
    lock.tile({x:[-w,w],s:[-8.22,8.22],top:top+.45,low,face:satin,edge:steel,bevel:.2})
    lock.decal(finish(FACE38).clasp,15,8,0,top+.45);lock.done()
    // The buttons lie nearer to the 12 o'clock end of the cover.
    const buttons=space.piece('clasp-base',6)
    buttons.pushers(-1.55,.2,w+.05,[1.6,6.4,2],steel);buttons.done()
    foldTwice(space,8.2)
   }}
  })
 })
 return root
}

export const models:Models={
 'omega-aqua-terra-38':aquaTerra38,
 'omega-aqua-terra-41':aquaTerra
}

// Outlines traced from the front photograph in the facts file.
const LOGO='M0.939 -6.840L0.900 -6.827L0.274 -6.826L0.235 -6.827L0.195 -6.849L0.178 -6.888L0.180 -6.967L0.208 -7.006L0.302 -7.084L0.446 -7.241L0.558 -7.436L0.617 -7.632L0.631 -7.710L0.629 -7.828L0.605 -7.945L0.556 -8.063L0.474 -8.180L0.431 -8.225L0.313 -8.316L0.235 -8.355L0.117 -8.392L0.000 -8.404L-0.157 -8.391L-0.274 -8.350L-0.352 -8.308L-0.466 -8.219L-0.564 -8.102L-0.626 -7.984L-0.665 -7.828L-0.660 -7.671L-0.637 -7.554L-0.558 -7.358L-0.487 -7.241L-0.431 -7.173L-0.342 -7.084L-0.243 -7.006L-0.212 -6.967L-0.219 -6.849L-0.235 -6.832L-0.274 -6.823L-0.900 -6.828L-0.939 -6.830L-0.973 -6.849L-1.075 -7.006L-1.085 -7.045L-1.071 -7.084L-1.057 -7.097L-1.018 -7.105L-0.783 -7.097L-0.739 -7.123L-0.744 -7.162L-0.877 -7.319L-0.951 -7.436L-0.997 -7.554L-1.029 -7.710L-1.027 -7.828L-0.992 -8.023L-0.956 -8.102L-0.877 -8.219L-0.744 -8.350L-0.626 -8.433L-0.509 -8.495L-0.391 -8.542L-0.196 -8.590L0.039 -8.601L0.235 -8.575L0.352 -8.544L0.470 -8.498L0.665 -8.386L0.808 -8.258L0.907 -8.141L0.960 -8.023L0.985 -7.906L0.994 -7.710L0.953 -7.515L0.879 -7.358L0.794 -7.241L0.713 -7.162L0.713 -7.123L0.744 -7.100L0.978 -7.105L1.018 -7.098L1.034 -7.084L1.050 -7.045L1.039 -7.006ZM1.996 -5.321L1.879 -5.317L1.840 -5.333L1.815 -5.362L1.817 -5.401L1.900 -5.558L1.952 -5.636L1.959 -5.675L1.918 -5.700L1.800 -5.699L1.752 -5.636L1.659 -5.479L1.566 -5.397L1.370 -5.311L1.213 -5.302L1.096 -5.317L1.018 -5.344L0.916 -5.401L0.822 -5.488L0.783 -5.538L0.698 -5.714L0.665 -5.746L0.626 -5.758L0.157 -5.753L0.117 -5.747L0.084 -5.714L0.080 -5.597L0.089 -5.558L0.117 -5.533L0.352 -5.527L0.431 -5.535L0.470 -5.531L0.490 -5.519L0.514 -5.479L0.510 -5.362L0.470 -5.316L-0.431 -5.321L-0.480 -5.362L-0.500 -5.440L-0.550 -5.558L-0.629 -5.793L-0.646 -5.832L-0.665 -5.850L-0.712 -5.832L-0.735 -5.753L-0.832 -5.519L-0.882 -5.362L-0.900 -5.341L-0.939 -5.341L-0.961 -5.362L-0.978 -5.402L-1.128 -5.832L-1.174 -5.853L-1.198 -5.832L-1.217 -5.793L-1.235 -5.714L-1.350 -5.440L-1.370 -5.365L-1.409 -5.329L-1.487 -5.331L-1.526 -5.322L-1.566 -5.338L-1.586 -5.362L-1.585 -5.401L-1.526 -5.557L-1.469 -5.675L-1.463 -5.714L-1.487 -5.758L-1.605 -5.766L-1.644 -5.741L-1.683 -5.636L-1.754 -5.519L-1.800 -5.468L-1.886 -5.401L-2.035 -5.328L-2.114 -5.325L-2.192 -5.310L-2.270 -5.315L-2.426 -5.362L-2.544 -5.432L-2.632 -5.519L-2.681 -5.597L-2.740 -5.753L-2.754 -5.871L-2.748 -5.949L-2.708 -6.106L-2.665 -6.184L-2.583 -6.285L-2.466 -6.362L-2.309 -6.422L-2.231 -6.433L-2.074 -6.425L-1.918 -6.365L-1.828 -6.301L-1.748 -6.223L-1.670 -6.106L-1.651 -6.027L-1.628 -5.988L-1.605 -5.974L-1.409 -5.966L-1.368 -5.988L-1.213 -6.405L-1.174 -6.458L-1.135 -6.446L-1.114 -6.419L-0.964 -5.988L-0.939 -5.946L-0.900 -5.943L-0.877 -5.988L-0.725 -6.419L-0.705 -6.443L-0.665 -6.448L-0.636 -6.419L-0.617 -6.380L-0.473 -5.949L-0.324 -5.558L-0.274 -5.518L-0.196 -5.520L-0.157 -5.530L-0.137 -5.558L-0.139 -6.341L-0.117 -6.383L-0.078 -6.394L0.470 -6.398L0.500 -6.380L0.519 -6.341L0.509 -6.211L0.470 -6.179L0.431 -6.174L0.313 -6.181L0.117 -6.173L0.083 -6.145L0.078 -6.027L0.089 -5.988L0.117 -5.964L0.157 -5.959L0.626 -5.960L0.665 -5.965L0.694 -5.988L0.783 -6.181L0.861 -6.269L0.952 -6.341L1.057 -6.391L1.174 -6.417L1.331 -6.412L1.409 -6.396L1.566 -6.316L1.670 -6.223L1.674 -6.184L1.624 -6.145L1.526 -6.092L1.487 -6.103L1.409 -6.158L1.292 -6.200L1.252 -6.204L1.174 -6.195L1.096 -6.168L1.018 -6.116L0.967 -6.067L0.918 -5.988L0.886 -5.871L0.891 -5.793L0.920 -5.714L1.011 -5.597L1.096 -5.534L1.135 -5.520L1.213 -5.503L1.292 -5.506L1.370 -5.536L1.448 -5.583L1.506 -5.636L1.500 -5.675L1.487 -5.686L1.292 -5.692L1.244 -5.714L1.228 -5.753L1.224 -5.832L1.226 -5.871L1.248 -5.910L1.292 -5.922L2.074 -5.921L2.114 -5.969L2.343 -6.419L2.387 -6.469L2.427 -6.454L2.481 -6.380L2.656 -6.027L2.709 -5.949L2.763 -5.832L2.994 -5.401L2.998 -5.362L2.975 -5.338L2.818 -5.330L2.770 -5.362L2.708 -5.479L2.661 -5.536L2.622 -5.542L2.270 -5.528L2.192 -5.536L2.153 -5.534L2.131 -5.519L2.054 -5.362L2.035 -5.338ZM-2.210 -5.519L-2.114 -5.524L-1.996 -5.587L-1.913 -5.675L-1.870 -5.753L-1.850 -5.832L-1.856 -5.949L-1.865 -5.988L-1.906 -6.067L-1.996 -6.163L-2.153 -6.229L-2.270 -6.210L-2.387 -6.163L-2.485 -6.067L-2.522 -5.988L-2.538 -5.910L-2.534 -5.832L-2.518 -5.753L-2.450 -5.636L-2.348 -5.549L-2.231 -5.516ZM2.461 -5.753L2.505 -5.754L2.543 -5.793L2.437 -5.988L2.427 -5.999L2.387 -6.001L2.288 -5.832L2.274 -5.793L2.296 -5.753L2.309 -5.747Z'
const CERT='M-1.644 5.682L-1.722 5.695L-1.840 5.687L-1.918 5.650L-1.972 5.597L-2.016 5.479L-2.021 5.401L-2.011 5.323L-2.003 5.284L-1.980 5.245L-1.918 5.185L-1.879 5.164L-1.761 5.141L-1.683 5.145L-1.644 5.157L-1.605 5.183L-1.548 5.245L-1.547 5.284L-1.566 5.305L-1.605 5.307L-1.683 5.257L-1.722 5.241L-1.761 5.238L-1.840 5.269L-1.879 5.300L-1.929 5.362L-1.936 5.401L-1.931 5.479L-1.906 5.519L-1.840 5.582L-1.761 5.606L-1.722 5.600L-1.644 5.545L-1.605 5.530L-1.566 5.542L-1.551 5.558L-1.546 5.597L-1.566 5.631L-1.605 5.666ZM-1.018 5.680L-1.057 5.695L-1.096 5.698L-1.213 5.690L-1.315 5.636L-1.385 5.558L-1.417 5.440L-1.408 5.323L-1.366 5.245L-1.252 5.154L-1.174 5.139L-1.057 5.145L-1.018 5.159L-0.953 5.205L-0.917 5.245L-0.897 5.284L-0.870 5.401L-0.884 5.519L-0.939 5.622ZM-1.104 5.597L-1.057 5.576L-1.037 5.558L-0.978 5.479L-0.967 5.440L-0.970 5.362L-0.991 5.323L-1.057 5.256L-1.135 5.233L-1.174 5.236L-1.213 5.259L-1.279 5.323L-1.319 5.401L-1.321 5.440L-1.293 5.519L-1.252 5.560L-1.174 5.604ZM0.157 5.691L0.117 5.679L0.039 5.584L-0.157 5.583L-0.196 5.592L-0.274 5.684L-0.313 5.672L-0.334 5.636L-0.333 5.597L-0.317 5.558L-0.271 5.479L-0.162 5.245L-0.117 5.170L-0.078 5.149L-0.039 5.169L0.006 5.245L0.178 5.597L0.185 5.636L0.175 5.675ZM-0.023 5.479L-0.013 5.440L-0.026 5.401L-0.078 5.346L-0.117 5.399L-0.134 5.440L-0.124 5.479L-0.078 5.490L-0.039 5.490ZM0.665 5.680L0.626 5.691L0.603 5.675L0.548 5.614L0.509 5.544L0.470 5.538L0.377 5.675L0.352 5.692L0.311 5.675L0.292 5.636L0.296 5.597L0.401 5.440L0.411 5.401L0.300 5.205L0.302 5.166L0.313 5.154L0.352 5.145L0.380 5.166L0.470 5.287L0.509 5.265L0.535 5.205L0.587 5.149L0.626 5.143L0.655 5.166L0.666 5.205L0.650 5.245L0.556 5.401L0.559 5.440L0.639 5.558L0.677 5.636ZM0.861 5.683L0.812 5.636L0.804 5.440L0.806 5.205L0.822 5.162L0.861 5.144L0.900 5.178L0.914 5.205L0.916 5.245L0.913 5.597L0.900 5.647ZM1.526 5.691L1.487 5.667L1.409 5.578L1.213 5.576L1.174 5.609L1.135 5.671L1.096 5.691L1.072 5.675L1.048 5.636L1.055 5.597L1.242 5.205L1.292 5.146L1.331 5.152L1.344 5.166L1.391 5.245L1.539 5.558L1.567 5.636L1.556 5.675ZM1.333 5.479L1.363 5.440L1.351 5.401L1.331 5.367L1.292 5.358L1.266 5.401L1.252 5.451L1.278 5.479ZM1.996 5.684L1.918 5.692L1.761 5.686L1.713 5.636L1.705 5.597L1.703 5.245L1.705 5.205L1.722 5.153L1.761 5.137L1.793 5.166L1.808 5.205L1.806 5.479L1.814 5.558L1.840 5.586L1.957 5.584L1.996 5.598L2.021 5.636L2.008 5.675ZM-0.509 5.529L-0.665 5.530L-0.705 5.505L-0.721 5.479L-0.705 5.440L-0.665 5.425L-0.509 5.427L-0.462 5.479L-0.489 5.519ZM-2.740 6.575L-2.818 6.610L-2.896 6.594L-2.935 6.575L-2.973 6.536L-2.994 6.497L-2.975 6.447L-2.935 6.441L-2.857 6.503L-2.818 6.499L-2.789 6.458L-2.790 6.419L-2.818 6.388L-2.896 6.351L-2.961 6.301L-2.992 6.262L-3.000 6.223L-2.991 6.145L-2.975 6.120L-2.935 6.086L-2.857 6.057L-2.818 6.051L-2.779 6.066L-2.740 6.095L-2.704 6.145L-2.697 6.184L-2.740 6.213L-2.818 6.166L-2.857 6.168L-2.876 6.184L-2.896 6.223L-2.857 6.270L-2.740 6.313L-2.686 6.380L-2.677 6.419L-2.680 6.497L-2.697 6.536ZM-3.092 6.513L-3.107 6.497L-3.102 6.458L-3.092 6.448L-3.077 6.458L-3.062 6.497ZM-3.053 6.544L-3.060 6.536L-3.053 6.515L-3.040 6.536ZM-2.427 6.585L-2.466 6.580L-2.491 6.536L-2.498 6.497L-2.495 6.223L-2.512 6.184L-2.544 6.168L-2.583 6.162L-2.603 6.145L-2.614 6.106L-2.583 6.066L-2.309 6.067L-2.270 6.089L-2.259 6.106L-2.270 6.148L-2.309 6.169L-2.385 6.184L-2.401 6.223L-2.402 6.536ZM-2.192 6.186L-2.194 6.145L-2.181 6.106L-2.153 6.093L-2.140 6.106L-2.136 6.145ZM-1.487 6.588L-1.549 6.536L-1.644 6.417L-1.679 6.458L-1.674 6.536L-1.696 6.575L-1.722 6.590L-1.773 6.536L-1.780 6.419L-1.776 6.145L-1.761 6.098L-1.722 6.075L-1.566 6.060L-1.487 6.094L-1.442 6.145L-1.424 6.223L-1.437 6.301L-1.466 6.341L-1.517 6.380L-1.514 6.419L-1.478 6.458L-1.440 6.536L-1.457 6.575ZM-1.879 6.157L-1.887 6.106L-1.879 6.097L-1.867 6.106L-1.868 6.145ZM-1.526 6.262L-1.513 6.223L-1.526 6.198L-1.566 6.171L-1.644 6.173L-1.660 6.184L-1.678 6.223L-1.672 6.262L-1.644 6.295L-1.605 6.297L-1.566 6.286ZM-1.879 6.354L-1.887 6.341L-1.879 6.305L-1.868 6.341ZM-1.879 6.547L-1.889 6.536L-1.879 6.511L-1.864 6.536ZM-0.783 6.579L-0.861 6.601L-0.978 6.580L-1.058 6.536L-1.097 6.497L-1.145 6.419L-1.161 6.341L-1.147 6.223L-1.099 6.145L-1.018 6.090L-0.939 6.064L-0.861 6.058L-0.744 6.097L-0.695 6.145L-0.685 6.184L-0.705 6.228L-0.744 6.229L-0.822 6.175L-0.861 6.161L-0.939 6.170L-1.018 6.230L-1.041 6.262L-1.057 6.312L-1.062 6.341L-1.030 6.419L-0.978 6.471L-0.939 6.490L-0.900 6.502L-0.861 6.497L-0.744 6.424L-0.705 6.435L-0.688 6.458L-0.688 6.497L-0.717 6.536ZM-0.587 6.235L-0.604 6.223L-0.607 6.145L-0.587 6.132L-0.574 6.145L-0.575 6.223ZM-0.587 6.510L-0.604 6.497L-0.604 6.458L-0.587 6.445L-0.574 6.458L-0.574 6.497ZM0.196 6.583L0.157 6.570L0.039 6.416L0.000 6.408L-0.010 6.458L-0.003 6.536L-0.020 6.575L-0.039 6.589L-0.069 6.575L-0.096 6.536L-0.103 6.145L-0.096 6.106L-0.078 6.082L-0.039 6.067L0.117 6.062L0.157 6.075L0.200 6.106L0.232 6.184L0.235 6.262L0.224 6.301L0.152 6.380L0.159 6.419L0.213 6.497L0.224 6.536ZM0.137 6.262L0.157 6.223L0.136 6.184L0.117 6.170L0.039 6.165L0.000 6.193L-0.010 6.223L-0.004 6.262L0.039 6.293L0.117 6.277ZM0.313 6.318L0.275 6.301L0.290 6.223L0.313 6.179L0.369 6.223L0.329 6.262L0.329 6.301ZM0.665 6.576L0.548 6.595L0.470 6.582L0.391 6.549L0.311 6.458L0.292 6.419L0.275 6.341L0.279 6.262L0.290 6.223L0.335 6.145L0.391 6.094L0.470 6.064L0.548 6.047L0.705 6.094L0.757 6.145L0.804 6.262L0.811 6.341L0.805 6.380L0.783 6.454L0.758 6.497L0.705 6.554ZM0.196 6.339L0.182 6.301L0.180 6.184L0.196 6.168L0.232 6.184L0.238 6.223L0.224 6.301ZM0.640 6.458L0.710 6.380L0.721 6.341L0.713 6.262L0.665 6.202L0.626 6.172L0.548 6.159L0.470 6.182L0.420 6.223L0.391 6.264L0.375 6.301L0.373 6.341L0.384 6.380L0.446 6.458L0.470 6.476L0.509 6.488L0.548 6.496L0.587 6.489ZM0.900 6.430L0.886 6.419L0.886 6.223L0.900 6.212L0.911 6.223L0.911 6.419ZM1.722 6.580L1.683 6.590L1.605 6.591L1.487 6.546L1.432 6.497L1.403 6.458L1.367 6.341L1.367 6.301L1.386 6.223L1.399 6.184L1.426 6.145L1.487 6.091L1.605 6.046L1.722 6.056L1.800 6.094L1.851 6.145L1.898 6.262L1.905 6.341L1.885 6.419L1.845 6.497L1.800 6.549ZM1.731 6.458L1.772 6.419L1.816 6.341L1.811 6.262L1.761 6.195L1.722 6.168L1.644 6.148L1.566 6.174L1.507 6.223L1.484 6.262L1.467 6.341L1.477 6.380L1.526 6.438L1.566 6.469L1.605 6.486L1.644 6.489ZM1.957 6.511L1.937 6.497L1.996 6.251L2.012 6.419L1.966 6.458L1.971 6.497ZM1.252 6.355L1.238 6.341L1.237 6.301L1.252 6.286L1.289 6.301L1.289 6.341ZM2.505 6.578L2.466 6.566L2.443 6.536L2.387 6.348L2.348 6.370L2.287 6.536L2.270 6.559L2.231 6.569L2.180 6.497L2.140 6.380L2.114 6.331L2.074 6.350L2.044 6.497L2.027 6.536L1.996 6.572L1.957 6.558L1.941 6.536L1.944 6.458L2.025 6.145L2.040 6.106L2.070 6.067L2.114 6.080L2.132 6.106L2.190 6.262L2.231 6.336L2.270 6.306L2.348 6.096L2.387 6.063L2.427 6.104L2.530 6.497L2.532 6.536ZM1.840 6.506L1.823 6.419L1.867 6.380L1.865 6.262L1.879 6.249L1.898 6.262L1.905 6.341L1.885 6.419ZM2.622 6.548L2.607 6.497L2.604 6.419L2.622 6.405L2.636 6.419L2.634 6.497ZM2.896 6.576L2.661 6.582L2.615 6.536L2.604 6.458L2.600 6.145L2.601 6.106L2.622 6.064L2.661 6.047L2.701 6.046L2.857 6.051L2.905 6.067L2.924 6.106L2.910 6.145L2.896 6.155L2.740 6.158L2.705 6.184L2.695 6.223L2.717 6.262L2.740 6.274L2.857 6.272L2.896 6.282L2.915 6.301L2.916 6.341L2.896 6.359L2.740 6.362L2.707 6.380L2.694 6.419L2.708 6.458L2.740 6.478L2.896 6.477L2.920 6.497L2.934 6.536ZM3.014 6.136L2.990 6.106L2.999 6.067L3.014 6.057L3.023 6.067L3.028 6.106ZM2.505 6.551L2.490 6.536L2.490 6.497L2.505 6.394L2.532 6.536ZM2.896 6.121L2.881 6.106L2.896 6.061L2.924 6.106ZM3.209 6.560L3.170 6.571L3.138 6.536L3.127 6.497L3.122 6.184L3.092 6.155L3.053 6.152L3.014 6.136L2.990 6.106L2.999 6.067L3.014 6.051L3.288 6.049L3.327 6.057L3.366 6.106L3.327 6.151L3.288 6.150L3.249 6.164L3.234 6.184L3.231 6.497L3.225 6.536ZM3.444 6.154L3.431 6.145L3.444 6.086L3.454 6.145ZM3.523 6.577L3.483 6.569L3.451 6.536L3.436 6.497L3.434 6.106L3.463 6.067L3.483 6.055L3.679 6.048L3.718 6.058L3.755 6.106L3.729 6.145L3.679 6.153L3.562 6.153L3.523 6.184L3.513 6.223L3.538 6.262L3.562 6.273L3.679 6.267L3.718 6.281L3.736 6.301L3.735 6.341L3.718 6.355L3.679 6.360L3.562 6.361L3.531 6.380L3.519 6.419L3.536 6.458L3.562 6.473L3.718 6.480L3.738 6.497L3.749 6.536L3.718 6.563ZM3.327 6.151L3.311 6.106L3.327 6.090L3.366 6.106ZM3.914 6.577L3.875 6.563L3.857 6.536L3.852 6.497L3.852 6.106L3.865 6.067L3.914 6.046L4.070 6.049L4.110 6.058L4.165 6.106L4.188 6.146L4.206 6.223L4.171 6.301L4.092 6.380L4.111 6.419L4.154 6.458L4.174 6.497L4.174 6.536L4.149 6.561L4.110 6.559L4.047 6.497L3.992 6.401L3.953 6.415L3.954 6.536ZM4.057 6.262L4.091 6.223L4.084 6.184L4.031 6.152L3.992 6.150L3.958 6.184L3.951 6.223L3.969 6.262L3.992 6.274ZM-3.640 6.586L-3.690 6.497L-3.718 6.354L-3.757 6.341L-3.827 6.536L-3.875 6.589L-3.914 6.569L-3.937 6.536L-3.992 6.374L-4.031 6.333L-4.110 6.573L-4.149 6.592L-4.171 6.575L-4.182 6.536L-4.167 6.419L-4.092 6.145L-4.070 6.098L-4.031 6.077L-4.000 6.106L-3.924 6.301L-3.875 6.353L-3.768 6.106L-3.757 6.093L-3.718 6.086L-3.699 6.106L-3.666 6.184L-3.601 6.506L-3.563 6.536L-3.612 6.575ZM-3.523 6.587L-3.546 6.575L-3.561 6.536L-3.523 6.448L-3.509 6.497L-3.467 6.536ZM-3.053 6.590L-3.092 6.591L-3.170 6.498L-3.209 6.488L-3.405 6.491L-3.483 6.592L-3.523 6.594L-3.546 6.575L-3.561 6.536L-3.548 6.497L-3.451 6.301L-3.398 6.223L-3.327 6.085L-3.288 6.071L-3.243 6.106L-3.209 6.183L-3.119 6.341L-3.040 6.536L-3.038 6.575ZM-3.231 6.380L-3.231 6.341L-3.288 6.267L-3.327 6.296L-3.350 6.341L-3.356 6.380L-3.327 6.397L-3.288 6.398L-3.249 6.394ZM-3.640 6.582L-3.655 6.536L-3.656 6.497L-3.656 6.458L-3.640 6.442L-3.612 6.458L-3.601 6.506L-3.563 6.536L-3.612 6.575ZM-2.975 6.534L-2.994 6.497L-2.975 6.452L-2.963 6.497ZM-2.935 6.575L-2.973 6.536L-2.935 6.521L-2.920 6.536ZM-2.270 6.148L-2.309 6.169L-2.324 6.145L-2.270 6.098L-2.259 6.106ZM-1.918 6.592L-2.114 6.590L-2.153 6.580L-2.191 6.536L-2.199 6.458L-2.194 6.145L-2.181 6.106L-2.153 6.080L-1.918 6.072L-1.879 6.091L-1.867 6.106L-1.868 6.145L-1.879 6.157L-1.918 6.172L-2.035 6.171L-2.074 6.185L-2.092 6.223L-2.087 6.262L-2.074 6.279L-1.918 6.283L-1.879 6.305L-1.868 6.341L-1.879 6.354L-1.918 6.370L-2.035 6.372L-2.074 6.388L-2.090 6.419L-2.090 6.458L-2.074 6.487L-2.035 6.497L-1.918 6.487L-1.879 6.511L-1.864 6.536L-1.879 6.573ZM-1.761 6.155L-1.776 6.145L-1.761 6.102L-1.751 6.145ZM-1.761 6.352L-1.777 6.341L-1.761 6.329L-1.749 6.341ZM-1.761 6.545L-1.773 6.536L-1.761 6.527L-1.752 6.536ZM-0.235 6.585L-0.274 6.574L-0.298 6.536L-0.299 6.419L-0.313 6.382L-0.352 6.367L-0.431 6.365L-0.480 6.380L-0.501 6.419L-0.497 6.536L-0.508 6.575L-0.548 6.595L-0.587 6.566L-0.602 6.536L-0.604 6.497L-0.607 6.145L-0.606 6.106L-0.587 6.077L-0.548 6.069L-0.511 6.106L-0.497 6.145L-0.494 6.262L-0.470 6.285L-0.352 6.287L-0.313 6.276L-0.299 6.223L-0.295 6.106L-0.274 6.079L-0.235 6.078L-0.211 6.106L-0.203 6.145L-0.205 6.536ZM-0.705 6.228L-0.718 6.184L-0.705 6.132L-0.685 6.184ZM-0.705 6.524L-0.717 6.497L-0.716 6.458L-0.705 6.435L-0.688 6.458L-0.688 6.497ZM0.939 6.585L0.900 6.553L0.886 6.497L0.882 6.145L0.886 6.106L0.900 6.080L0.939 6.068L0.978 6.095L1.174 6.340L1.213 6.302L1.204 6.106L1.213 6.090L1.252 6.070L1.290 6.106L1.297 6.145L1.290 6.536L1.252 6.570L1.213 6.545L1.057 6.343L1.018 6.307L0.983 6.341L0.990 6.419L0.984 6.536L0.957 6.575ZM1.409 6.238L1.386 6.223L1.409 6.168L1.424 6.223ZM0.783 6.454L0.767 6.341L0.769 6.262L0.783 6.198L0.804 6.262L0.811 6.341Z'
const DATE='M0.196 13.041L-0.078 13.040L-0.196 13.011L-0.313 12.935L-0.377 12.877L-0.443 12.798L-0.517 12.642L-0.537 12.564L-0.558 12.524L-0.561 12.485L-0.569 12.250L-0.558 12.172L-0.493 12.016L-0.444 11.937L-0.366 11.859L-0.360 11.820L-0.445 11.703L-0.510 11.546L-0.515 11.311L-0.482 11.155L-0.411 11.037L-0.313 10.939L-0.235 10.900L-0.157 10.875L0.039 10.839L0.169 10.841L0.274 10.873L0.352 10.914L0.487 11.037L0.561 11.155L0.593 11.272L0.588 11.624L0.528 11.742L0.468 11.820L0.464 11.859L0.509 11.900L0.590 12.016L0.665 12.234L0.676 12.329L0.679 12.485L0.665 12.600L0.640 12.681L0.576 12.798L0.509 12.880L0.391 12.973L0.313 13.010ZM0.098 11.703L0.175 11.663L0.268 11.585L0.296 11.546L0.328 11.468L0.333 11.350L0.329 11.272L0.274 11.196L0.157 11.124L0.078 11.113L-0.039 11.137L-0.157 11.207L-0.186 11.233L-0.208 11.272L-0.247 11.389L-0.218 11.546L-0.198 11.585L-0.120 11.663L0.000 11.714L0.039 11.717ZM0.135 12.759L0.235 12.704L0.369 12.564L0.401 12.485L0.417 12.407L0.410 12.250L0.375 12.172L0.346 12.133L0.308 12.094L0.235 12.048L0.196 12.028L0.117 12.011L0.000 12.011L-0.078 12.037L-0.107 12.055L-0.237 12.172L-0.289 12.250L-0.320 12.329L-0.329 12.368L-0.327 12.407L-0.245 12.603L-0.196 12.673L-0.147 12.720L-0.039 12.775L0.078 12.777Z'
