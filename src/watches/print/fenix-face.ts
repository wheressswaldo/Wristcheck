import type {Reading} from '../../clock.ts'

// The fēnix watch face, drawn in the pixels of Garmin's picture of it laid flat and shown at 36 px/mm, the middle at (684, 684).

const {sin,cos,PI:pi}=Math
const tau=2*pi
type Canvas=CanvasRenderingContext2D
const PIXELS=454,PITCH=35.56/PIXELS,K=1/(PITCH*36)
const ORANGE='#f0955a',WHITE='#d9dadc'

/* ---------- Squared letters ---------- */

// Each glyph: width in a box 6 units high, then its strokes. A leading "o" closes a stroke.
const GLYPHS:Record<string,[number,...string[]]>={
 0:[3.6,'o.8,0 2.8,0 3.6,.8 3.6,5.2 2.8,6 .8,6 0,5.2 0,.8'],1:[2,'0,1 1.4,0 1.4,6'],2:[3.6,'0,0 3.6,0 3.6,3 0,3 0,6 3.6,6'],3:[3.6,'0,0 3.6,0 3.6,6 0,6','.9,3 3.6,3'],
 4:[3.8,'2.9,0 0,4.1 3.8,4.1','2.9,2 2.9,6'],5:[3.6,'3.6,0 0,0 0,2.8 3.6,2.8 3.6,6 0,6'],6:[3.6,'3.6,0 0,0 0,6 3.6,6 3.6,3 0,3'],7:[3.6,'0,0 3.6,0 1.6,6'],
 8:[3.6,'o.6,0 3,0 3.6,.6 3.6,5.4 3,6 .6,6 0,5.4 0,.6','0,3 3.6,3'],9:[3.6,'3.6,3 0,3 0,0 3.6,0 3.6,6 0,6'],
 A:[4,'0,6 0,1.6 1,0 3,0 4,1.6 4,6','0,3.6 4,3.6'],B:[3.8,'o0,0 3.2,0 3.2,2.8 3.8,3.2 3.8,6 0,6','0,2.9 3.2,2.9'],C:[3.6,'3.6,0 0,0 0,6 3.6,6'],
 D:[3.8,'o0,0 2.8,0 3.8,1.2 3.8,4.8 2.8,6 0,6'],E:[3.4,'3.4,0 0,0 0,6 3.4,6','0,3 3,3'],F:[3.4,'3.4,0 0,0 0,6','0,3 3,3'],G:[3.8,'3.8,0 0,0 0,6 3.8,6 3.8,3 2,3'],
 I:[0,'0,0 0,6'],J:[3,'3,0 3,6 0,6 0,4'],L:[3.2,'0,0 0,6 3.2,6'],M:[4.8,'0,6 0,0 2.4,3.4 4.8,0 4.8,6'],N:[3.8,'0,6 0,0 3.8,6 3.8,0'],O:[3.4,'o.9,0 2.5,0 3.4,.9 3.4,5.1 2.5,6 .9,6 0,5.1 0,.9'],
 P:[3.6,'0,6 0,0 3.6,0 3.6,3 0,3'],R:[3.8,'0,6 0,0 3.6,0 3.6,3 0,3','2,3 3.8,6'],S:[3.6,'3.6,0 0,0 0,3 3.6,3 3.6,6 0,6'],T:[3.8,'0,0 3.8,0','1.9,0 1.9,6'],
 U:[3.8,'0,0 0,6 3.8,6 3.8,0'],V:[4,'0,0 2,6 4,0'],W:[5.6,'0,0 1.3,6 2.8,1.5 4.3,6 5.6,0'],X:[3.8,'0,0 3.8,6','3.8,0 0,6'],Y:[4,'0,0 2,3 4,0','2,3 2,6'],
 k:[3,'0,0 0,6','3,2 0,4.2 3,6'],'.':[.8,'.4,5.9 .4,6'],'%':[4.6,'o0,0 1.6,0 1.6,2.2 0,2.2','4.6,0 0,6','o3,3.8 4.6,3.8 4.6,6 3,6']
}
/** Text centred on x, with its top at y. */
function word(c:Canvas,text:string,x:number,y:number,height:number,pen:number,color:string,gap=.3){
 const u=height/6,space=height*gap,wide=[...text].reduce((w,ch)=>w+(GLYPHS[ch]?.[0]??2)*u+space,-space)
 let left=x-wide/2
 c.strokeStyle=color;c.lineWidth=pen;c.lineJoin='round';c.lineCap='square'
 for(const ch of text){
  const glyph=GLYPHS[ch]
  if(glyph){
   const [w,...strokes]=glyph as [number,...string[]]
   for(const s of strokes){
    c.beginPath()
    s.replace('o','').split(' ').forEach((p,i)=>{const [a,b]=p.split(',').map(Number);c[i?'lineTo':'moveTo'](left+a*u,y+b*u)})
    if(s[0]==='o')c.closePath()
    c.stroke()
   }
   left+=w*u+space
  }else left+=2*u+space
 }
}

/* ---------- Large digits of the time ---------- */

/** The digits of the hour and minutes in a box 200 by 315, filled with the current fill. */
function digit(c:Canvas,d:string,x:number,y:number,height:number,stops:[string,string]){
 c.save();c.translate(x,y);c.scale(1,height/315)
 const shade=c.createLinearGradient(0,0,0,315)
 shade.addColorStop(0,stops[0]);shade.addColorStop(1,stops[1])
 c.fillStyle=c.strokeStyle=shade
 const box=(l:number,t:number,w:number,h:number,r:number|number[])=>c.roundRect(l,t,w,h,r)
 const W=200,S=46,M=134
 c.beginPath()
 if(d==='1'){
  c.moveTo(18,14);c.lineTo(84,0);c.lineTo(128,0);c.lineTo(128,274);c.lineTo(188,274);c.lineTo(188,315);c.lineTo(4,315);c.lineTo(4,274);c.lineTo(78,274);c.lineTo(78,48);c.lineTo(18,50);c.closePath()
 }else if(d==='0'){box(0,0,W,315,52);box(S,42,W-2*S,231,18)}
 else if(d==='8'){box(0,0,W,315,52);box(S,42,W-2*S,94,16);box(S,178,W-2*S,95,16)}
 else if(d==='6'){box(0,0,W,42,[46,30,0,0]);box(0,30,S,111,0);box(0,135,W,180,[0,40,48,48]);box(S,178,W-2*S,95,16)}
 else if(d==='9'){box(0,0,W,180,[48,48,40,0]);box(S,42,W-2*S,95,16);box(W-S,174,S,111,0);box(0,273,W,42,[0,0,46,30])}
 else if(d==='4'){c.moveTo(116,0);c.lineTo(172,0);c.lineTo(172,205);c.lineTo(W,205);c.lineTo(W,248);c.lineTo(172,248);c.lineTo(172,315);c.lineTo(M-6,315);c.lineTo(M-6,248);c.lineTo(0,248);c.lineTo(0,212);c.closePath();c.moveTo(M-6,62);c.lineTo(46,205);c.lineTo(M-6,205);c.closePath()}
 else if(d==='7'){c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,44);c.lineTo(100,315);c.lineTo(48,315);c.lineTo(148,44);c.lineTo(0,44);c.closePath()}
 else{
  // 2, 3 and 5 as one broad stroke.
  c.lineWidth=43;c.lineJoin='round';c.lineCap='butt';c.miterLimit=4
  const line=(p:number[][])=>{c.beginPath();p.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](a,b));c.stroke()}
  if(d==='2')line([[4,22],[178,22],[178,154],[22,154],[22,293],[200,293]])
  if(d==='3'){line([[4,22],[178,22],[178,293],[4,293]]);line([[50,154],[178,154]])}
  if(d==='5')line([[196,22],[22,22],[22,152],[178,152],[178,293],[4,293]])
  c.restore();return
 }
 c.fill('evenodd');c.restore()
}
function number(c:Canvas,text:string,y:number,height:number,stops:[string,string]){
 digit(c,text[0],482,y,height,stops);digit(c,text[1],721,y,height,stops)
}

/* ---------- The unchanging face ---------- */

const poly=(c:Canvas,points:number[][],color:string|CanvasGradient)=>{
 c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.fill()
}
const disc=(c:Canvas,x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
const arc=(c:Canvas,x:number,y:number,r:number,from:number,to:number,width:number,color:string|CanvasGradient)=>{
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='butt';c.beginPath();c.arc(x,y,r,from,to);c.stroke()
}
function panels(c:Canvas){
 c.fillStyle='#060708';c.fillRect(0,0,1520,1520)
 // Blue ground, brown bands at the gauges and the dark middle panel.
 const g=c.createRadialGradient(684,684,200,684,684,660)
 g.addColorStop(0,'#10171f');g.addColorStop(1,'#172e47')
 c.fillStyle=g;c.fillRect(0,0,1520,1520)
 poly(c,[[0,512],[410,512],[410,862],[0,862]],'#3a201a');poly(c,[[975,512],[1385,512],[1385,862],[975,862]],'#3a201a')
 c.strokeStyle='#05080c';c.lineWidth=6
 for(const [x,y,u,v] of [[410,512,0,512],[410,862,0,862],[975,512,1385,512],[975,862,1385,862]]){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const middle=c.createLinearGradient(0,80,0,1340)
 middle.addColorStop(0,'#1a344f');middle.addColorStop(.28,'#15181c');middle.addColorStop(.74,'#15171a');middle.addColorStop(1,'#152b43')
 const outline=[[190,110],[1180,110],[1085,240],[975,370],[975,1030],[1100,1165],[1190,1270],[1000,1400],[370,1400],[195,1265],[285,1165],[410,1030],[410,370],[300,240]]
 poly(c,outline,middle)
 c.lineWidth=7;c.beginPath();outline.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.closePath();c.stroke()
}
function arcBar(c:Canvas){
 // Battery, 25 blocks round the top.
 for(let i=0;i<25;i++){
  const t=-40+i*80/24,k=i/24,g=Math.round(60+k*100),a=t*pi/180
  c.strokeStyle=`rgb(${Math.round(236+k*12)},${g},${Math.round(62+k*34)})`;c.lineWidth=23;c.lineCap='butt'
  c.beginPath();c.moveTo(684+584*sin(a),684-584*cos(a));c.lineTo(684+632*sin(a),684-632*cos(a));c.stroke()
 }
}
function runner(c:Canvas,x:number,y:number,s:number,color:string){
 c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=color;c.lineWidth=11;c.lineCap='round';c.lineJoin='round'
 disc(c,12,-38,10,color)
 for(const p of [[[-28,-14],[-6,-24],[6,-18],[-8,8],[12,22],[6,42]],[[6,-18],[18,-2],[34,-6]],[[-8,8],[-20,30],[-42,34]]]){
  c.beginPath();p.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](a,b));c.stroke()
 }
 c.restore()
}
function widget(c:Canvas,x:number,y:number,turn:number){
 disc(c,x,y,150,'#16181a')
 arc(c,x,y,142,0,tau,17,'#46160f')
 const g=c.createLinearGradient(x+140,y-140,x-140,y+100)
 g.addColorStop(0,'#f39a5c');g.addColorStop(1,'#ee3432')
 arc(c,x,y,142,-pi/2,-pi/2+turn*tau,17,g)
}
function base(c:Canvas){
 panels(c)
 arcBar(c)
 c.fillStyle=ORANGE;c.beginPath();c.roundRect(567,149,62,40,6);c.fill();c.fillRect(631,160,7,18)
 word(c,'100%',744,158,37,6,ORANGE)
 word(c,'FENIX',690,252,46,9,'#c4c6c9',.62)
 c.fillStyle='#c4c6c9';c.fillRect(631,237,27,7)
 // Altitude.
 poly(c,[[202,390],[233,336],[252,366],[264,351],[290,390]],ORANGE)
 word(c,'3428',246,425,43,7,ORANGE)
 // VO2 max.
 word(c,'VO',1110,345,66,7,ORANGE,.1);word(c,'2',1180,384,28,4,ORANGE)
 word(c,'52',1135,443,42,7,ORANGE)
 // Climbed distance and body battery.
 widget(c,229,681,.87);widget(c,1154,696,.75)
 runner(c,210,625,1.05,WHITE)
 poly(c,[[236,680],[282,630],[282,680]],WHITE)
 word(c,'2.5k',227,707,48,8,WHITE,.34)
 arc(c,1154,645,40,-.2,tau-1.35,9,WHITE)
 poly(c,[[1153,668],[1132,645],[1133,630],[1144,626],[1153,636],[1162,626],[1173,630],[1174,645]],WHITE)
 poly(c,Array.from({length:10},(_,i)=>{const r=i%2?8:20,t=i/10*tau;return [1183+r*sin(t),610-r*cos(t)]}),WHITE)
 word(c,'8081',1156,716,48,7,WHITE,.34)
 // Barometer.
 word(c,'1019',254,906,42,7,ORANGE)
 for(const [x,y,r] of [[256,1005,27],[234,1014,17],[277,1014,17]])disc(c,x,y,r,ORANGE)
 c.fillStyle=ORANGE;c.fillRect(232,1006,48,25)
 poly(c,[[245,1033],[234,1047],[242,1047],[242,1056],[249,1056],[249,1047],[256,1047]],ORANGE)
 poly(c,[[271,1056],[260,1042],[267,1042],[267,1033],[275,1033],[275,1042],[282,1042]],ORANGE)
 // Training readiness.
 word(c,'82',1135,914,42,7,ORANGE)
 runner(c,1128,1029,.8,ORANGE)
 arc(c,1152,1042,19,0,tau,6,ORANGE)
 c.lineWidth=5;c.beginPath();c.moveTo(1143,1042);c.lineTo(1150,1049);c.lineTo(1161,1036);c.stroke()
 secondsRing(c)
}
/** The ring of the seconds, which lies over the minutes. */
function secondsRing(c:Canvas){
 // Ring of the seconds.
 disc(c,690,1100,142,'#121315')
 for(let i=0;i<60;i++){
  const t=i/60*tau,on=i<39
  c.strokeStyle=on?`rgb(${238+Math.round(i/8)},${60+i*2},${55+i})`:'#4c1712';c.lineWidth=7;c.lineCap='butt'
  const from=t
  c.beginPath();c.moveTo(690+103*sin(from),1100-103*cos(from));c.lineTo(690+130*sin(from),1100-130*cos(from));c.stroke()
 }
 word(c,'SEC',690,1030,36,6,WHITE)
}

/* ---------- Fields ---------- */

/** A box of the face in the pixels of the screen. */
const box=(l:number,t:number,r:number,b:number):[number,number,number,number]=>{
 const at=(v:number)=>(v-684)*K+PIXELS/2
 const x=Math.floor(at(l)),y=Math.floor(at(t))
 return [x,y,Math.ceil(at(r))-x,Math.ceil(at(b))-y]
}
/** Draw in the pixels of the flat picture. */
const flat=(c:Canvas,draw:()=>void)=>{c.save();c.translate(PIXELS/2,PIXELS/2);c.scale(K,K);c.translate(-684,-684);draw();c.restore()}
const field=(name:string,area:[number,number,number,number],text:(now:Reading)=>string,paint:(c:Canvas,text:string)=>void)=>
 ({name,box:box(...area),text,paint:(c:Canvas,value:string)=>flat(c,()=>{base(c);if(value)paint(c,value)})})

const two=(n:number)=>String(n).padStart(2,'0')
const MONTHS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
const DAYS:[string,number,number,number][]=[['S',380,1199,.6],['M',468,1246,.4],['T',579,1278,.2],['W',694,1286,0],['T',803,1278,-.2],['F',914,1245,-.4],['S',998,1206,-.6]]

export const FACE={
 pixels:[PIXELS,PIXELS] as [number,number],pitch:PITCH,
 dial:(c:Canvas)=>flat(c,()=>base(c)),
 fields:[
  field('hours',[478,354,928,676],({hours})=>two(hours%12||12),(c,t)=>number(c,t,358,314,['#d3d4d5','#85878b'])),
  field('minutes',[478,692,928,1000],({minutes})=>two(minutes),(c,t)=>{number(c,t,696,302,['#f29a5a','#ee3b38']);secondsRing(c)}),
  field('seconds',[622,1086,760,1160],({seconds})=>two(Math.floor(seconds)%60),(c,t)=>word(c,t,690,1090,64,11,ORANGE,.25)),
  field('month',[402,1084,534,1136],({day})=>MONTHS[day.getMonth()],(c,t)=>word(c,t,467,1091,37,6,WHITE)),
  field('date',[846,1084,940,1136],({day})=>two(day.getDate()),(c,t)=>word(c,t,892,1088,39,6,WHITE)),
  ...DAYS.map(([letter,x,y,turn],i)=>field('day'+i,[x-34,y-44,x+34,y+30],({day})=>day.getDay()===i?'on':'off',(c,t)=>{
   c.save();c.translate(x,y);c.rotate(turn)
   word(c,letter,0,-18,37,7,t==='on'?ORANGE:WHITE)
   if(t==='on'){c.strokeStyle=ORANGE;c.lineWidth=5;c.beginPath();c.moveTo(-14,-32);c.quadraticCurveTo(0,-38,14,-32);c.stroke()}
   c.restore()
  }))
 ]
}
