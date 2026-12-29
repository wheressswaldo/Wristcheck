import * as T from 'three'
import {traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,grid,groupAt,handAt,polar,put,slab,smooth,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {omega} from '../../brands/omega.ts'
import {SCRIPT_50,tachymeter} from '../../print/moonwatch-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import {RIM,emblem,face,housing,lugTop,outline,registers,stepped} from '../speedmaster.ts'
import type {Models} from '../../index.ts'

// Speedmaster "Silver Snoopy Award" 50th Anniversary, on the case and dial of the Moonwatch. The dial is
// measured on a 2200 px dealer photo at 34.4 px/mm, the back on another at 35.5. Millimetres.

const {sin,cos,abs,hypot,min,sqrt,PI:pi}=Math
const {steel,steelSatin,whiteLume:lume}=MAT
const BLUE='#16316c',SILVER='#eceef0',NAVY='#17233f'

/* ---------- Dial ---------- */

/** The astronaut on the patch, in a drawing of its own: 137 units to a millimetre, Y down, the pinion at 0. */
function astronaut(c:CanvasRenderingContext2D){
 const part=(points:Pair[],{closed=true,fill=true,pen=6}={})=>{
  const p=new Path2D(),line=smooth(closed?[...points,points[0]]:points)
  line.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
  if(closed)p.closePath()
  c.lineWidth=pen
  if(fill)c.fill(p)
  c.stroke(p)
 }
 const round=(x:number,y:number,rx:number,ry:number,turn=0,fill=true)=>{c.beginPath();c.ellipse(x,y,rx,ry,turn,0,tau);if(fill)c.fill();c.stroke()}
 const block=(x:number,y:number,w:number,h:number,r:number,turn=0)=>{c.save();c.translate(x,y);c.rotate(turn);c.beginPath();c.roundRect(-w/2,-h/2,w,h,r);c.fill();c.stroke();c.restore()}
 c.save();c.scale(1/137,1/137)
 c.fillStyle=SILVER;c.strokeStyle=NAVY;c.lineWidth=6;c.lineJoin=c.lineCap='round'
 // Scarf, blowing back.
 part([[-60,40],[-130,28],[-190,46],[-222,78],[-196,100],[-170,128],[-150,104],[-90,96],[-40,92]])
 part([[-165,82],[-120,66],[-78,64]],{closed:false,fill:false,pen:5})
 // Arm at the front, glove, and the arm that carries the pack.
 block(-10,146,160,42,8,-.05);block(292,112,190,40,8,-.17)
 part([[364,66],[352,30],[378,20],[398,34],[402,64],[436,76],[462,108],[466,140],[446,164],[424,174],[404,138],[380,112]])
 part([[-96,130],[-52,122],[-6,134],[-2,176],[-20,204],[-94,206],[-104,176],[-60,166],[-92,158]])
 // Body and legs.
 part([[132,94],[196,86],[262,160],[306,246],[312,300],[270,330],[200,330],[168,390],[132,440],[92,420],[84,330],[112,250],[122,170]])
 for(let i=0;i<8;i++){
  const t=i/7,x=204+t*92-26*sin(t*pi)*-.5,y=120+t*152
  c.lineWidth=5;c.beginPath();c.moveTo(x-9,y+4);c.lineTo(x+9,y-6);c.stroke()
 }
 part([[206,122],[250,178],[284,238],[298,276]],{closed:false,fill:false,pen:5})
 round(184,322,70,106,.42)
 part([[134,474],[136,430],[190,376],[260,326],[326,300],[372,308],[366,336],[300,384],[230,436],[166,476]])
 part([[208,424],[268,384],[262,430],[330,440],[356,474],[300,470],[204,456]])
 part([[196,412],[270,356],[338,322]],{closed:false,fill:false,pen:5})
 // Life support pack and its hose.
 block(56,312,36,212,4);block(-68,312,204,218,14)
 c.lineWidth=30;c.strokeStyle=NAVY;const hose=new Path2D('M-60 306C-20 350 110 340 146 240');c.stroke(hose)
 c.lineWidth=18;c.strokeStyle=SILVER;c.stroke(hose);c.strokeStyle=NAVY;c.lineWidth=6
 round(-62,304,20,22);round(144,236,18,18)
 // Collar, helmet and head.
 block(150,66,62,50,12,.15)
 part([[-236,-170],[-228,-262],[-160,-372],[-40,-436],[96,-446],[230,-406],[354,-318],[414,-210],[420,-110],[372,-22],[290,28],[180,34],[60,26],[-60,-12],[-180,-90]])
 part([[-118,-60],[-126,-160],[-92,-232],[-16,-268],[44,-250],[96,-222],[146,-222],[214,-250],[300,-242],[364,-190],[370,-110],[320,-48],[240,-22],[172,-8],[164,32],[96,36],[20,20],[-70,-10]])
 // Ears.
 part([[-108,-128],[-150,-126],[-200,-150],[-202,-222],[-160,-320],[-104,-374],[-38,-372],[-66,-310],[-118,-240],[-154,-172],[-128,-160]])
 part([[-176,-196],[-150,-268],[-112,-318]],{closed:false,fill:false,pen:7})
 part([[82,-250],[126,-306],[86,-328],[34,-352],[8,-380],[30,-394],[104,-376],[164,-344],[176,-306],[142,-280],[104,-248]])
 part([[52,-364],[110,-346],[136,-318]],{closed:false,fill:false,pen:9})
 // Face.
 part([[106,-112],[116,-72],[160,-34],[220,-24],[266,-34],[280,-56]],{closed:false,fill:false,pen:7})
 for(const x of [14,92])part([[x-22,-176],[x,-184],[x+20,x>50?-178:-190]],{closed:false,fill:false,pen:6})
 c.fillStyle=NAVY;round(256,-130,36,20,.12)
 part([[240,-348],[284,-312],[338,-268]],{closed:false,fill:false,pen:6})
 // Stars.
 c.fillStyle=SILVER
 for(const [x,y,r] of [[-398,-180,19],[-292,-122,18],[-376,34,26],[-240,146,20],[-262,286,30],[496,-66,24],[530,208,22],[66,508,22]]){
  c.beginPath()
  for(let i=0;i<10;i++){const a=i*pi/5+.2,q=i%2?r*.45:r;c.lineTo(x+q*sin(a),y-q*cos(a))}
  c.closePath();c.fill()
 }
 c.restore()
}
/** The patch at 9 o'clock: five second marks along the bottom, lettering along the top. */
function patch(c:CanvasRenderingContext2D){
 // Etched flat, without the rings of the other registers.
 c.fillStyle=BLUE;c.beginPath();c.arc(0,0,4.45,0,tau);c.fill()
 c.fillStyle=SILVER
 for(const [second,w] of [[15,.09],[20,.17],[30,.11],[35,.11],[40,.17],[45,.1]]){
  c.save();c.rotate(second/60*tau);c.fillRect(-w/2,-4.36,w,w>.12?.6:.72);c.restore()
 }
 const letters:[string,number,number][]=[['5',-55.5,1],['0',-44,1],['T',-35.6,.62],['H',-29.6,.62],...[...'ANNIVERSARY'].map((l,i):[string,number,number]=>[l,[-20.6,-11.6,-2.4,4,10.8,19.4,28,36.4,44.8,53.4,61.6][i],1])]
 for(const [letter,angle,k] of letters){
  c.save();c.rotate(angle*pi/180)
  // Alone, `inscription` would widen an I to the whole space of a letter.
  if(letter==='I')c.fillRect(-.047,-4.27,.094,.68)
  else inscription(c,letter,-3.93-(1-k)*.26,(letter==='0'||letter==='5'?.56:.47)*k,.58*k,16)
  c.restore()
 }
 astronaut(c)
}
const make=once(()=>{
 const dial=sharedStd({roughness:.62,metalness:.05,envMapIntensity:.35,map:face({
  ground:['#e9e9e8','#e4e4e4'],register:BLUE,ink:NAVY,light:SILVER,applied:true,script:SCRIPT_50,
  patch
 })})
 const insert=sharedStd({map:tachymeter(RIM,-.18,1.1,'#eef2f8','#1c3b78',1.2),roughness:.2,metalness:.04,envMapIntensity:.6})
 // Sapphire shows a grey rim, clearer than the milky one of Hesalite.
 const wall=sharedStd({color:0x9a9fa6,roughness:.18,metalness:.6,envMapIntensity:.8})
 const print=canvasTex(1536,1536,backPrint)
 return {
  dial,insert,wall,
  blue:sharedStd({color:0x173672,roughness:.3,metalness:.55,envMapIntensity:.9}),
  silver:sharedStd({color:0xd9dadb,roughness:.42,metalness:.35,envMapIntensity:.7}),
  picture:sharedStd({map:print,roughness:.3,metalness:.05,envMapIntensity:.4}),
  letters:engraving(38,38,backLetters),
  mark:engraving(3,3,c=>{c.fillStyle='#55565a';omega(c,0,0,2.3)}),
  strap:cloth(true),loop:cloth(false),insertRubber:rubber(),
  lining:sharedStd({color:0x141518,roughness:.7,envMapIntensity:.4})
 }
})

function dial(root:T.Object3D){
 const {dial,blue,silver}=make(),p=stepped(root,dial)
 // Applied markers. Those beside a register are shorter, and all carry lume at the outer end.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6),from=i&&i%3===0?12:11.3
  box(holder,blue,0,(from+14.4)/2,.06,.48,14.4-from,.32,.04)
  box(holder,lume,0,14.6,.06,.48,.4,.32,.04)
  if(!i)for(const x of [-.87,.87]){coin(holder,blue,.31,0,.1,x,11.6);coin(holder,lume,.23,.1,.02,x,11.6)}
 }
 slab(groupAt(p,0,9.35,0),emblem(1.72).getPoints(8).map((q):Pair=>[q.x,q.y]),blue,.01,.12,.015)
 for(const [x,y,angle] of registers){
  if(x<0){
   const hand=handAt(p,'seconds',.24,57*pi/180,x,y)
   slab(hand,outline([[.17,0],[.13,1.6],[0,3.75]]),blue,.02,.09,.015)
   coin(p,blue,.62,-.22,.58,x,y)
  }else{
   slab(groupAt(p,x,y,.24,angle),outline([[.17,0],[.17,3.6],[.08,3.95],[.08,4.2]]),silver,.02,.1,.015)
   coin(p,silver,.7,-.22,.6,x,y)
  }
  coin(p,steel,.22,.38,.05,x,y)
  coin(p,MAT.darkVoid,.09,.43,.02,x,y)
 }
 // Blue frames with a channel of lume and a bare point.
 for(const [name,z,angle,tip,half,end] of [['hour',.68,56.1,9.55,.47,8.35],['minute',1.12,-44.8,14.15,.38,12.95]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,outline([[half*.86,0],[half,tip-1.15],[0,tip]]),blue,.02,.15,.02)
  box(hand,lume,0,(2.2+end)/2,.21,.36,end-2.2,.05,.01)
  coin(hand,blue,1.42,0,.17)
 }
 // Chronograph hand: a broad flat tail, and a diamond of lume near the point.
 const chrono=groupAt(p,0,0,1.58)
 slab(chrono,outline([[.5,-4.05],[.38,0],[.13,7.75],[.57,8.25],[.09,10.05],[.045,14.65]]),blue,.02,.09,.015)
 slab(chrono,[[-.42,8.3],[0,7.95],[.42,8.3],[0,9.75]],lume,.1,.035,.01)
 coin(p,blue,.55,.44,1.29)
 coin(p,steel,.3,1.73,.06)
 coin(p,MAT.darkVoid,.1,1.79,.02)
}

/* ---------- Caseback ---------- */

const GLASS=14
/** The Moon in front, the Earth and a starry sky behind it, under the sapphire of the back. */
function backPrint(c:CanvasRenderingContext2D){
 const random=seeded(1970)
 c.translate(768,768);c.scale(768/GLASS,768/GLASS)
 c.fillStyle='#0a1220';c.fillRect(-GLASS,-GLASS,GLASS*2,GLASS*2)
 c.fillStyle='#dfe6f2'
 for(let i=0;i<260;i++){
  const x=(random()*2-1)*GLASS,y=(random()*2-1)*GLASS,r=.03+random()**4*.1
  if(abs(x)<7.5&&y<-9.2&&y>-13)continue
  c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 c.fillStyle='#e6eaf0';curved(c,'“Eyes on the Stars”',-36,36,11.3,1.8,false,'500 1.8px Georgia, "Times New Roman", serif')
 // Earth.
 c.save();c.beginPath();c.arc(7,0,4,0,tau);c.clip()
 c.fillStyle='#0d47a4';c.fillRect(2,-5,10,10)
 for(let i=0;i<1500;i++){
  const a=random()*tau,r=4*sqrt(random()),x=7+r*cos(a),y=r*sin(a),w=.08+random()**2*.5
  c.fillStyle=['rgba(236,245,255,.5)','rgba(120,190,245,.4)','rgba(4,26,92,.45)'][i%3]
  c.beginPath();c.ellipse(x,y,w,w*.35,Math.sin(x*1.3)+Math.cos(y*1.7),0,tau);c.fill()
 }
 c.restore()
 // The capsule, which comes out from behind the Moon.
 c.save();c.translate(-5.6,-6.9);c.rotate(-.5)
 c.fillStyle='#e4e8ec';c.strokeStyle='#2a3140';c.lineWidth=.08
 c.beginPath();c.roundRect(-1.2,-.9,2.2,1.9,.25);c.fill();c.stroke()
 c.beginPath();c.moveTo(1,-.25);c.lineTo(2.1,-.75);c.lineTo(2.1,.75);c.lineTo(1,.3);c.closePath();c.fill();c.stroke()
 c.beginPath();c.ellipse(-.3,0,.5,.42,0,0,tau);c.stroke()
 c.restore()
 // Moon, lit from the upper right.
 const [mx,my,R]=[-11.74,14.25,21.35]
 c.save();c.beginPath();c.arc(mx,my,R,0,tau);c.clip()
 const light=c.createLinearGradient(2,-4,-10,13)
 light.addColorStop(0,'#a3a9b0');light.addColorStop(.5,'#747b84');light.addColorStop(1,'#4b525c')
 c.fillStyle=light;c.fillRect(-GLASS,-GLASS,GLASS*2,GLASS*2)
 for(let i=0;i<5200;i++){
  const x=(random()*2-1)*GLASS,y=(random()*2-1)*GLASS,near=R-hypot(x-mx,y-my)
  if(near<0)continue
  // Craters flatten toward the edge of the globe.
  const r=.035+random()**14*.75,flat=min(1,.35+near/14),turn=Math.atan2(y-my,x-mx)
  c.save();c.translate(x,y);c.rotate(turn);c.scale(flat,1)
  c.fillStyle='rgba(38,44,54,.2)';c.beginPath();c.arc(0,0,r,0,tau);c.fill()
  c.strokeStyle='rgba(214,220,228,.34)';c.lineWidth=r*.22;c.beginPath();c.arc(0,0,r,1.2,3.9);c.stroke()
  c.restore()
 }
 c.restore()
}
function backLetters(c:CanvasRenderingContext2D){
 c.fillStyle='#1e1f22'
 curved(c,'SILVER SNOOPY',-48,-12,17.35,1.45);curved(c,'AWARD OCT. 5, 1970',8,54,17.35,1.45)
 curved(c,'APOLLO XIII',222,196,17.35,1.45,true);curved(c,'APRIL 1970',163,137,17.35,1.45,true)
 c.fillStyle='#77787b'
 curved(c,'NAIAD LOCK',-111,-70,17.8,1.2);curved(c,'Cal. 3861',-101,-80,15.95,.95)
 curved(c,'CO-AXIAL',101,79,15.95,.95,true);curved(c,'MASTER CHRONOMETER',114,66,17.75,1.1,true)
}
/** Letters along a circle with their own widths, scaled to fill the space between two angles. With their heads inward they read from left to right at the bottom. */
function curved(c:CanvasRenderingContext2D,text:string,from:number,to:number,r:number,size:number,inward=false,font='600 '+size+'px "Gill Sans", Futura, "Trebuchet MS", Arial, sans-serif'){
 c.font=font;c.textAlign='center';c.textBaseline='middle'
 const wide=[...text].map(l=>c.measureText(l).width),total=wide.reduce((a,b)=>a+b),turn=(to-from)*pi/180
 const squeeze=min(1,abs(turn)*r/total/1.04)
 let at=0
 ;[...text].forEach((l,i)=>{
  c.save();c.rotate(from*pi/180+turn*(at+wide[i]/2)/total+(inward?pi:0));c.translate(0,inward?r:-r);c.scale(squeeze,1);c.fillText(l,0,0);c.restore()
  at+=wide[i]
 })
}
/** Heights of the back above the plane it stands on, toward the wrist. */
const FLAT=2.3,cone=traced([[13.9,2.3],[15.6,2.3],[16.6,2.12],[18.5,1.5],[18.9,1.15]])
function back(root:T.Object3D){
 const {picture,letters}=make(),b=groupAt(root,0,0,FLAT);b.rotation.y=pi
 put(b,polar([[15.2,-.5],[15.2,FLAT-.03]].map(([r,z]):Pair=>[r,z]).reverse()),MAT.pvd)
 const NOTCH=16.35
 // A ring round the glass, then six segments with a slot for the key between each two.
 put(b,polar([[13.95,1.95],[14.02,2.2],[14.15,FLAT],[15.6,FLAT],[NOTCH,cone(NOTCH)],[NOTCH,1]]),steel)
 put(b,polar([[NOTCH-.1,1.05],[18.75,1.05],[18.9,.9],[18.95,-.6]]),metal('steel','blasted'))
 for(let i=0;i<6;i++){
  const gap=1.12,mid=(i+.5)*pi/3
  const rows=[NOTCH,16.6,17.2,17.9,18.5,18.75,18.9]
  const g=grid(28,9,(u,v)=>{
   const k=Math.round(v*9),r=k<7?rows[k]:18.95,z=k<7?cone(r):[.9,.2,-.6][k-7]
   const half=pi/6-Math.asin(gap/r),a=mid+(2*u-1)*half
   return [r*sin(a),r*cos(a),z]
  })
  put(b,g,steel)
  for(const end of [-1,1]){
   const wall=grid(6,1,(u,v)=>{
    const t=end<0?u:1-u,r=NOTCH+t*(18.95-NOTCH),a=mid+end*(pi/6-Math.asin(gap/r))
    return [r*sin(a),r*cos(a),v?cone(min(r,18.9)):.9]
   })
   put(b,wall,steelSatin)
  }
 }
 const words=grid(192,14,(u,v)=>{const r=15.2+3.65*v;return [r*sin(u*tau),r*cos(u*tau),cone(r)+.012]}),{uv,position}=words.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/38,.5+position.getY(i)/38)
 put(b,words,letters)
 const disc=put(b,new T.CircleGeometry(GLASS,96),picture,0,0,1.95)
 disc.receiveShadow=true
}

/* ---------- Strap ---------- */

// Nylon with a leather lining. A tile is as wide as the strap and holds four stitches.
const WIDE=1000,LONG=560
function weave(c:CanvasRenderingContext2D,relief:boolean,sewn:boolean){
 const random=seeded(1310),w=25,h=20
 c.fillStyle=relief?'#202020':'#080f1f';c.fillRect(0,0,WIDE,LONG)
 // Short yarns lie across the strap and lean the other way in every second row.
 for(let j=-1;j<=LONG/h;j++)for(let i=-1;i<=WIDE/w;i++){
  const row=(j+LONG/h)%(LONG/h),lean=row%2?1:-1,v=.82+random()*.3
  const x=(i+(row%2?.5:0))*w+w/2,y=j*h+h/2
  c.save();c.translate(x,y);c.rotate(lean*.32)
  const shade=c.createLinearGradient(0,-h*.6,0,h*.6),tone=(k:number)=>relief?`rgb(${[1,1,1].map(()=>Math.round(225*k*v)).join()})`:`rgb(${[38,58,100].map(n=>Math.round(n*k*v*.82)).join()})`
  shade.addColorStop(0,tone(.5));shade.addColorStop(.45,tone(1));shade.addColorStop(1,tone(.4))
  c.fillStyle=shade;c.beginPath();c.ellipse(0,0,w*.62,h*.52,0,0,tau);c.fill()
  c.restore()
 }
 if(!sewn)return
 for(const x of [WIDE*.118,WIDE*.882])for(let y=0;y<LONG;y+=LONG/4){
  c.save();c.translate(x,y+LONG/8);c.rotate(.12)
  c.fillStyle=relief?'#181818':'rgba(3,6,16,.75)';c.beginPath();c.roundRect(-14,-59,28,118,12);c.fill()
  for(let k=0;k<7;k++){c.fillStyle=relief?'#f0f0f0':k%2?'#dcdad0':'#c3c1b6';c.beginPath();c.ellipse(0,-42+k*14,9,8,.6,0,tau);c.fill()}
  c.restore()
 }
}
function cloth(sewn:boolean){
 const map=canvasTex(WIDE,LONG,c=>weave(c,false,sewn)),bumpMap=canvasTex(WIDE,LONG,c=>weave(c,true,sewn))
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,6)}
 return sharedStd({map,bumpMap,bumpScale:1.1,roughness:.68,envMapIntensity:.5})
}
/** The smooth rubber around the holes, sewn on with thread of its own colour. */
function rubber(){
 const map=canvasTex(256,256,c=>{
  c.fillStyle='#22355f';c.fillRect(0,0,256,256)
  for(const x of [30,226])for(let y=8;y<256;y+=64){c.fillStyle='#101b38';c.beginPath();c.roundRect(x-6,y,12,46,6);c.fill()}
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.5,envMapIntensity:.5})
}

/** Polished pin buckle: a broad bar with the emblem, on two slim arms that curve down to the hinge. */
const frame={reach:5.7,rim:.42,sink:(y:number)=>.013*(y+1)**2,shape(inner:number){
 const out=inner+1.15,s=new T.Shape()
 const side:Pair[]=[[out,-5.9],[out,2],[out+.3,8.5]]
 s.moveTo(-out-.3,8.5);s.quadraticCurveTo(0,9.05,out+.3,8.5)
 for(const [x,y] of [...side].reverse())s.lineTo(x,y)
 s.lineTo(inner,-5.9);s.lineTo(inner,5.2);s.lineTo(-inner,5.2);s.lineTo(-inner,-5.9)
 for(const [x,y] of side)s.lineTo(-x,y)
 s.closePath()
 return s
}}

/** The back is thicker than that of the Moonwatch, for the disc of the Earth. */
const LIFT=.82
function snoopy(a:number,b:number){
 const root=new T.Group(),{insert,wall,strap,loop,insertRubber,lining,mark}=make()
 const head=groupAt(root,0,0,LIFT)
 put(head,polar([[.01,2.3],[18.7,2.3],[19.3,2.6],[19.6,4.4],[19.6,8.2],[19.6,9.15],[.01,9.15]]),steelSatin)
 housing(head,insert,wall)
 dial(head)
 back(root)
 fitBand(root,a,b,(band,a,b)=>{
  const path=new BandPath(wristCurve(a,b,21.3,lugTop(21.3)+LIFT-2,1.5))
  buildStrap(band,{
   path,width:19.8,buckleWidth:18,thick:2.7,padding:.9,rolled:true,material:strap,lining,
   panel:{material:insertRubber,inset:4.2,repeat:11,start:path.length-19,stop:9},
   loops:[13,19.5],holes:{pitch:6.5,before:3,after:3,shape:()=>new T.CircleGeometry(1,24)},
   buckle:{metal:steel,bow:()=>0,bar:3.2,depth:1.9,prong:2.3,loop,frame,mark:{material:mark,w:2.6,h:2.6,y:7.35}}
  })
 })
 return root
}

export const models:Models={
 'omega-speedmaster-snoopy':snoopy
}
