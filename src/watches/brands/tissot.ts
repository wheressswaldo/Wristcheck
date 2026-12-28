import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {inscription} from '../dial-print.ts'
import {facets,groupAt,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'

const {PI:pi,sin,cos}=Math

/** The TISSOT wordmark in units of its cap height, 5.97 wide: heavy stems, thin bars and round letters with stress. */
export const TISSOT=[
 'M0 0H1.19V.17H.7V1H.44V.17H0Z',
 'M1.36 0H1.58V1H1.36Z',
 'M2.63 .1Q2.45 -.02 2.2 -.02C1.6 -.02 1.62 .5 2.08 .56C2.5 .62 2.46 .86 2.2 .86Q1.95 .86 1.76 .72L1.72 .9Q1.95 1.02 2.2 1.02C2.9 1.02 2.86 .48 2.4 .41C1.98 .35 1.98 .13 2.2 .13Q2.42 .13 2.6 .26Z',
 'M3.64 .1Q3.46 -.02 3.21 -.02C2.61 -.02 2.63 .5 3.09 .56C3.51 .62 3.47 .86 3.21 .86Q2.96 .86 2.77 .72L2.73 .9Q2.96 1.02 3.21 1.02C3.91 1.02 3.87 .48 3.41 .41C2.99 .35 2.99 .13 3.21 .13Q3.43 .13 3.61 .26Z',
 'M4.27 -.02C3.53 -.02 3.53 1.02 4.27 1.02S5.01 -.02 4.27 -.02ZM4.27 .11C4.63 .11 4.63 .89 4.27 .89S3.91 .11 4.27 .11Z',
 'M4.78 0H5.97V.17H5.53V1H5.27V.17H4.78Z'
].map(path=>new Path2D(path))

let powermatic:T.Material|undefined
/** Powermatic 80: grey bridges, a gilt balance and a rotor with waves around the wordmark. */
export const powermatic80=()=>powermatic??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512); c.scale(512,512)
 const disc=(x:number,y:number,r:number,fill:string)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()}
 disc(0,0,1.01,'#a3a5a7')
 disc(0,-.12,.8,'#b7b9ba'); disc(-.62,-.1,.2,'#8e9092'); disc(.55,-.22,.22,'#c39a45'); disc(.55,-.22,.15,'#a9abac')
 c.lineWidth=.035; c.strokeStyle='#d3a23f'
 c.beginPath(); c.arc(0,-.52,.36,0,tau); c.stroke()
 c.beginPath(); c.moveTo(-.36,-.52); c.lineTo(.36,-.52); c.stroke()
 disc(0,-.52,.13,'#cfd0d1'); disc(0,-.52,.05,'#a51640')
 for(const [x,y] of [[-.6,-.5],[-.38,-.28],[.62,-.48],[.72,-.05],[-.84,-.28],[.36,-.75]]){
  disc(x,y,.055,'#d8d9da'); c.fillStyle='#55575a'; c.save(); c.translate(x,y); c.rotate(x*4); c.fillRect(-.05,-.008,.1,.016); c.restore()
 }
 // The rotor covers the lower half.
 c.save(); c.beginPath(); c.arc(0,0,.98,0,pi); c.closePath(); c.clip()
 disc(0,0,1,'#77797b'); disc(0,0,.8,'#c2c4c5')
 c.lineWidth=.007; c.strokeStyle='rgba(70,72,74,.7)'
 for(let k=0;k<70;k++){
  const t=k/69*pi
  c.beginPath()
  for(let i=0;i<=30;i++){const r=.2+.6*i/30,a=t+.05*sin(i*.55+k*.35);c.lineTo(r*cos(a),r*sin(a))}
  c.stroke()
 }
 c.fillStyle='#c9cbcc'; c.fillRect(-.33,.33,.66,.17)
 c.fillStyle='#85888b'
 inscription(c,'TISSOT',.415,.54,.1,16); inscription(c,'1853',.58,.22,.075,12)
 c.restore()
 disc(0,0,.2,'#cfd1d2'); disc(0,0,.13,'#d08b52'); disc(0,0,.08,'#dfe0e1')
}),roughness:.34,metalness:.45,envMapIntensity:.8})

const dateTextures=new Map<boolean,T.MeshStandardMaterial>()
function getDateMaterial(darkDisc:boolean){
 if(dateTextures.has(darkDisc))return dateTextures.get(darkDisc)!
 const tex=calendarTex(352,256,{date:8},(c,roll)=>{
  c.fillStyle=darkDisc?'#101216':'#f2f3f5'
  c.fillRect(0,0,352,256)
  const g=c.createLinearGradient(0,0,0,40)
  g.addColorStop(0,'rgba(0,0,0,.34)'); g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g; c.fillRect(0,0,352,40)
  c.fillStyle=c.strokeStyle=darkDisc?'#f3f5f8':'#14161a'
  roll('date',[0,0,352,256],(value,posed)=>posed?inscription(c,'8',134,142,184,11,176):figures(c,value,{x:176,y:134,height:204,pen:19.5,one:138,two:238,gap:26}))
 })
 const m=sharedStd({map:tex,roughness:.75,metalness:0,envMapIntensity:.25})
 dateTextures.set(darkDisc,m)
 return m
}

/** The date in a frame whose four polished sides slope down to the disc. */
export function buildDate(parent:T.Object3D,darkDisc:boolean,scale=1){
 const p=groupAt(parent,10.28,0),top=.34,outer:Pair=[1.88,1.52],lip:Pair=[1.77,1.41],inner:Pair=[1.38,1.02]
 p.scale.set(scale,scale,1)
 put(p,new T.PlaneGeometry(inner[0]*2,inner[1]*2),getDateMaterial(darkDisc),0,0,.05)
 const corner=([x,y]:Pair,z:number,i:number):Point=>[[1,1,-1,-1][i%4]*x,[1,-1,-1,1][i%4]*y,z]
 const ring=(a:Pair,az:number,b:Pair,bz:number)=>[0,1,2,3].map(i=>[corner(a,az,i),corner(a,az,i+1),corner(b,bz,i+1),corner(b,bz,i)])
 facets(p,[...ring(outer,0,outer,top),...ring(outer,top,lip,top),...ring(lip,top,inner,.05)],MAT.steel)
}
