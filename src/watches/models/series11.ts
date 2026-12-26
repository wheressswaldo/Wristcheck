import * as T from 'three'
import {box,grid,groupAt,polar,put} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {buildLit,glassDome,lit} from '../lit.ts'
import {canvasTex,MAT,sharedStd} from '../materials.ts'
import {screenArc} from '../screen-type.ts'
import {buildTuck} from '../tuck.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI,abs,sign,min,max}=Math
const jet=sharedStd({color:0x24242a,metalness:.73,roughness:.16,envMapIntensity:1.2})
const rubber=sharedStd({color:0x29292d,roughness:.68,envMapIntensity:.45})
const graphite=sharedStd({color:0x333338,metalness:.52,roughness:.36})
const steel=sharedStd({color:0x999792,metalness:.8,roughness:.32})

// Quarter of the 46 mm case. The long straight sides ease into the corners.
const corner=new T.CurvePath<T.Vector2>()
const v=(x:number,y:number)=>new T.Vector2(x,y)
corner.add(new T.CubicBezierCurve(v(0,23),v(8,23),v(12.7,23),v(16.4,19.25)))
corner.add(new T.CubicBezierCurve(v(16.4,19.25),v(19.5,15.35),v(19.5,10),v(19.5,0)))
const edge=Array.from({length:256},(_,i)=>{
 const t=i/64,j=Math.floor(t),p=corner.getPoint(j%2?1-t+j:t-j)
 return [j<2?p.x:-p.x,j===0||j===3?p.y:-p.y] as Pair
})
function outline(d:number):Pair[]{
 return edge.map(([x,y])=>[x*(1-d/19.5),y*(1-d/23)])
}

function housing(root:T.Group){
 const row=(d:number,z:number,limit=23):Point[]=>outline(d).map(([x,y])=>[x,sign(y)*min(abs(y),limit),z])
 const shell=(rows:Point[][])=>put(root,grid(256,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))][Math.round((1-u)*256)%256]),jet)
 shell([row(4,1.4),row(3,1.42),row(2,1.57),row(1.3,1.84),row(.8,2.2),row(.5,2.55)])
 shell([row(.5,2.55),row(.5,2.55,18)])
 shell([row(.5,2.55,18),row(.18,3.2,18),row(.025,3.95,18),row(0,4.6,18),row(.04,5.48,18)])
 shell([row(.04,5.48,18),row(.04,5.48)])
 shell([row(.04,5.48),row(.13,6),row(.33,6.55),row(.64,7.05),row(1,7.39),row(1.28,7.52),row(1.55,7.52)])
 const plate=new T.Shape(outline(4).map(([x,y])=>v(x,y)))
 put(root,new T.ShapeGeometry(plate).rotateY(PI),graphite,0,0,1.4)
 const buttons=groupAt(root)
 buttons.name='buttons'
 const crown=groupAt(buttons,0,8.6,4.85)
 crown.rotation.y=PI/2
 put(crown,polar([[3.55,20.05],[3.53,19.75],[3.24,19.4],[2.9,18]],0,0,96),jet)
 put(crown,polar([[3.15,21.32],[3.45,21.23],[3.58,21.04],[3.58,20.24],[3.55,20.04]],72,.16,576),jet)
 put(crown,polar([[0,21.26],[2.6,21.26],[2.68,21.35],[2.9,21.38],[3.16,21.3]],0,0,128),graphite)
 box(buttons,MAT.darkVoid,18.1,-6.45,4.78,2.9,12.5,3.45,1.44)
 box(buttons,jet,18.26,-6.45,4.78,2.9,12.2,3.15,1.44)
 put(buttons,new T.CircleGeometry(.43,32).rotateY(PI/2),MAT.darkVoid,19.52,2.32,4.8)
 // Perforated speaker grille in two banks on the opposite flank.
 for(const offset of [-3.5,3.5])for(let j=-5;j<=5;j++)for(let k=-1;k<=1;k++)
  put(buttons,new T.CircleGeometry(.19,12).rotateY(-PI/2),MAT.darkVoid,-19.51,offset+j*.54+(k?.22:0),4.62+k*.49)
 glassDome(root,outline,[[1.19,7.43],[1.24,7.65],[1.39,8.04],[1.63,8.48],[1.99,8.91],[2.42,9.25],[2.9,9.5],[3.5,9.65],[4.2,9.7]],.32,lit(0))
}

const lettering=sharedStd({color:0x858584,transparent:true,roughness:.55,alphaMap:canvasTex(1536,1536,c=>{
 c.fillStyle='black';c.fillRect(0,0,1536,1536)
 c.translate(768,768);c.scale(48,48)
 c.strokeStyle='white'
 const line={height:.81,pen:.13,space:.22}
 screenArc(c,'WATCH  •  SERIES 11  •  46MM  •  ALUMINUM CASE  •  ION-X GLASS  •  GPS  •  WR 50M',14.34,1.19,line)
})})
function sensors(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=PI
 put(back,polar([[0,0],[7,-.14],[9.35,-.3],[12,-.73],[13.52,-.99],[13.77,-1.23],[13.85,-1.45]]),jet)
 for(const angle of [0,PI])
  put(back,grid(128,1,(u,v)=>{
   const t=angle+.018+u*(PI-.036),r=13.53-4.15*v
   return [r*cos(t),r*sin(t),-.93+.66*v]
  }),steel)
 for(let i=0;i<8;i++){
  const t=i*PI/4,x=4.72*sin(t),y=4.72*cos(t)
  if(i%2)put(back,new T.RingGeometry(1.05,2.05,48),graphite,x,y,-.06)
  put(back,new T.CircleGeometry(1.02,48),i%2?steel:MAT.steelSatin,x,y,-.04)
 }
 const print=new T.RingGeometry(13.86,15.1,192),{uv,position}=print.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/32+.5,position.getY(i)/32+.5)
 put(back,print,lettering,0,0,-1.38)
 for(const e of [-1,1]){
  for(const r of [1.08,.92]){
   const key=new T.Shape()
   key.absarc(3.24,0,r,-PI/2,PI/2)
   key.absarc(-3.24,0,r,PI/2,1.5*PI)
   key.closePath()
   put(back,new T.ShapeGeometry(key,24),r>1?MAT.darkVoid:graphite,0,e*17.33,r>1?-1.37:-1.34)
  }
 }
}

function sportBand(band:T.Object3D,a:number,b:number){
 const curve=wristCurve(a,b,23.8,3.43,1.35)
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,17.98,4.02),new T.Vector3(0,21,4.02),new T.Vector3(0,22.7,3.89),...curve.points.filter((_,i)=>i%2===0)]))
 buildTuck(band,{
  path,material:rubber,metal:graphite,
  half:s=>s<3?17.2-.52*s-.24*s*s:10.5+2.98*max(0,1-(s-3)/10)**3,
  thick:s=>2.25+.6*(1-T.MathUtils.smoothstep(s,2,7)),
  slot:{at:18.7,half:[1.7,11.25]},wide:13,end:10.2,tail:44,
  holes:{pitch:6.8,radius:1.45,from:37,after:2},plate:4.6
 })
}

// Flow. The top and bottom rows pack the digits against opposite edges.
// Each glass shape refracts a different arc of the light behind it.
type Canvas=CanvasRenderingContext2D
function arc(c:Canvas,x:number,y:number,r:number,w:number,peak:number,base=0){
 const g=c.createRadialGradient(x,y,0,x,y,r+w)
 for(const [d,l] of [[0,base],[max(.01,r-w),base],[r-w*.55,base+(peak-base)*.26],[r,peak],[r+w*.55,peak*.34],[r+w,0]]){
  const tone=Math.round(l)
  g.addColorStop(max(0,d)/(r+w),`rgb(${tone},${tone},${tone+2})`)
 }
 c.fillStyle=g;c.fillRect(0,0,416,496)
}
const oval=(x:number,y:number,w:number,h:number)=>{
 const p=new Path2D()
 p.moveTo(x+w/2,y)
 for(let j=0;j<4;j++){
  const t=j*PI/2,a=sin(t),b=-cos(t),u=x+w/2,v=y+h/2
  p.bezierCurveTo(u+(a-.66*b)*w/2,v+(b+.66*a)*h/2,u+(.66*a-b)*w/2,v+(.66*b+a)*h/2,u-b*w/2,v+a*h/2)
 }
 return p
}
function flow(c:Canvas,time:string){
 if(!/^\d{3,4}$/.test(time))return
 c.save()
 c.beginPath();c.roundRect(0,0,416,496,103);c.clip()
 arc(c,118,130,78,51,156,103)
 c.save()
 c.globalCompositeOperation='lighter'
 // Soft bands of light wrap behind the numerals.
 function ribbon(path:string,spread:number,brightness:number){
  const curve=new Path2D(path)
  c.lineCap='round'
  for(let i=1;i<=24;i++){
   const d=i/24,k=brightness*6*d*(1-d)/24
   c.lineWidth=2*d*spread
   c.strokeStyle=`rgb(${k},${k},${k})`
   c.stroke(curve)
  }
 }
 ribbon('M162 82Q250 -17 329 72',36,77)
 ribbon('M355 120Q422 218 352 317',29,166)
 ribbon('M158 322L274 201',58,174)
 ribbon('M176 397Q231 490 310 417',42,168)
 c.restore()
 function bubble(p:Path2D,x:number,y:number,w:number,h:number,light:number[]){
  c.save();c.clip(p)
  arc(c,light[0],light[1],light[2],light[3],light[4],light[5])
  const rim=c.createLinearGradient(x,y,x+w,y+h)
  for(const [t,color] of [[0,'#888'],[.15,'#fff'],[.35,'#333'],[.61,'#666'],[.86,'#eee'],[1,'#333']] as const)rim.addColorStop(t,color)
  c.strokeStyle=rim;c.lineWidth=3;c.stroke(p)
  c.globalAlpha=.14;c.lineWidth=7;c.stroke(p)
  c.restore()
 }
 function digit(d:string,x:number,y:number,w:number){
  const top=y<200
  if(d==='0'){
   bubble(oval(x,y,w,199),x,y,w,199,top?[191,250,151,54,151,56]:[266,445,157,100,195,37])
  }else if(d==='1'){
   const p=new Path2D();p.roundRect(x,y+2,w,195,w/2)
   bubble(p,x,y,w,195,[x+w*.78,y+121,49,52,196,47])
  }else if(d==='9'||d==='6'){
   c.save()
   if(d==='6'){c.translate(2*x+w,2*y+198);c.rotate(PI)}
   c.save();c.translate(x,y)
   bubble(new Path2D('M76 15Q76 2 61 2C-20 2 -20 120 61 120Q76 120 76 106Z'),0,0,76,120,[93,66,96,42,94,54])
   bubble(new Path2D('M87 15Q87 2 102 2C191 2 191 197 102 197Q87 197 87 185Z'),87,0,82,197,[-32,-8,155,53,161,55])
   bubble(oval(12,132,66,66),12,132,66,66,[42,147,43,28,146,56])
   c.restore();c.restore()
  }else{
   // Outside the photographed time, use rounded lobes with a continuous rim.
   const paths:Record<string,string>={
    2:'M25 70C-15 65 1 1 84 1C160 1 194 68 140 108L83 148H141C176 148 176 198 141 198H30C-2 198 -10 162 16 142L94 82C121 61 92 37 66 56Q44 74 25 70Z',
    3:'M24 1H141C168 1 177 31 155 54L120 86C192 98 181 198 91 198C8 198 -19 141 22 130C47 124 54 152 86 152C116 152 113 122 88 122H69C46 122 39 99 54 82L88 49H24C-7 49 -7 1 24 1Z',
    4:'M79 44L57 103H92V31C92 -9 150 -9 150 31V103C176 109 174 150 150 154V171C150 207 92 207 92 171V154H29C3 154 -4 133 5 108L30 28C44 -17 97 0 79 44Z',
    5:'M35 1H136C171 1 171 50 136 50H63L60 78C190 35 206 198 85 198C1 198 -19 137 25 131C48 128 54 153 86 153C125 153 114 105 76 118C33 133 0 124 5 86L10 26Q12 1 35 1Z',
    7:'M28 1H137C165 1 175 26 161 54L92 180C73 216 18 195 37 154L90 56H28C-8 56 -8 1 28 1Z'
   }
   if(d==='8'){
    bubble(oval(x+6,y,w-12,92),x+6,y,w-12,92,[x+118,y+83,75,52,185,53])
    bubble(oval(x,y+100,w,99),x,y+100,w,99,[x+22,y+189,96,50,183,53])
   }else{
    c.save();c.translate(x,y);c.scale(w/169,1)
    bubble(new Path2D(paths[d]),0,0,169,199,[-10,216,163,94,194,54])
    c.restore()
   }
  }
 }
 const hours=time.slice(0,-2),minutes=time.slice(-2)
 if(hours==='10'){
  bubble(oval(57,78,66,66),57,78,66,66,[99,91,45,31,151,42])
  digit('1',131,40,69);digit('0',216,40,169)
 }else if(hours==='1')digit('1',173.5,40,69)
 else if(hours==='11'){digit('1',132,40,69);digit('1',215,40,69)}
 else if(hours.length===1)digit(hours,124,40,169)
 else {digit('1',83,40,69);digit(hours[1],169,40,169)}
 const first=minutes[0]==='1'?69:166,last=minutes[1]==='1'?69:169
 const left=(416-first-last-15)/2
 digit(minutes[0],left,256,first)
 digit(minutes[1],left+first+15,256,last)
 c.restore()
}

const blank=()=>{}
/** Cut both OLED layers to the curved glass. Keep the pixel coordinates of the flat panel. */
function roundPanel(mesh:T.Mesh){
 const shape=new T.Shape(outline(3.45).map(([x,y])=>v(x,y)))
 const panel=new T.ShapeGeometry(shape),{position,uv}=panel.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)*326/(416*25.4)+.5,position.getY(i)*326/(496*25.4)+.5)
 mesh.geometry.dispose()
 mesh.geometry=panel
}
function series11(a:number,b:number){
 const root=new T.Group()
 housing(root)
 sensors(root)
 const panel=new T.Group()
 root.add(panel)
 const screen=buildLit(panel,{pixels:[416,496],pitch:25.4/326,z:9.41,dial:blank,fields:[{
  name:'time',box:[0,0,416,496],
  text:({hours,minutes})=>String(hours%12||12)+String(minutes).padStart(2,'0'),paint:flow
 }]})
 roundPanel(panel.children[0] as T.Mesh)
 roundPanel(screen.children[0] as T.Mesh)
 fitBand(root,a,b,sportBand)
 return root
}

export const models:Models={
 'apple-watch-11':series11
}
