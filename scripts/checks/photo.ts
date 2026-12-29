import type * as T from 'three'
import {clock} from './mesh.ts'
import type {Report} from './report.ts'

// Compares a straight-on photo with the model from the same place. Both become pictures of the same size, with
// the pinion in the middle. Light and reflections differ between a photo and a model, so lines are compared by
// their direction only, not by their brightness.

const {abs,min,max,hypot,round,floor,ceil,exp,sqrt,sin,cos,PI:pi}=Math

export interface Front {
 /** Where the photo comes from. */
 url:string
 /** Pinion in photo pixels, and pixels per mm. `--locate` finds them. */
 x:number
 y:number
 scale:number
 /** How far from the pinion the print and markers reach, in mm: a radius, or half the width and height. */
 face:number|[number,number]
 /** Where the seconds hand points in the photo, in degrees from its 12. */
 seconds?:number
 /** What each field of a screen says in the photo, by its name, with an empty text for a sign that is off. */
 reading?:Record<string,string>
 /** Lines fainter than this are left out. Raise it for a dial with a random texture, which no model can repeat. */
 grain?:number
 /** Hands that stand elsewhere in the photo than in the model: both directions in degrees from 12. Nothing is compared
     along them. Small hands need no entry here, because `dials` holds them. */
 hands?:number[]
 /** Small hands whose direction in the photo is not known. Filled in while checking. */
 small?:{x:number;y:number;length:number;angle:number}[]
 /** Parts of the photo that differ for a known reason, as x, y and radius in mm. */
 skip?:{at:[number,number,number];why:string}[]
 /** The photo has a transparent background, so its outline is exact. Read from the photo. */
 cutout?:boolean
 /** The photo is not quite straight, so its outline says little. */
 /** Share of the photo's height, above and below the pinion, in which the case is measured. */
 rows?:number
 tilted?:boolean
 /** Degrees that the photo is turned to the left about its middle first, when the watch in it leans. `x` and `y` count in the turned photo. */
 turn?:number
 /** How much taller to draw the photo when the camera looked at the watch from a little above: 1 / cos of its tilt. `x` and `y` count in the taller photo. */
 stretch?:number
}

export interface Viewer {
 scene:T.Scene
 camera:T.PerspectiveCamera
 renderer:T.WebGLRenderer
 preset:{width:number;height:number;angle:number}
 draw(still:boolean):void
 software:boolean
}

/** The part of the picture around the pinion, `half` mm to each side. */
export interface Shot {n:number;q:number;half:number;pixels:Uint8ClampedArray}
function shot(source:CanvasImageSource,x:number,y:number,scale:number,half:number,q:number):Shot{
 const n=round(2*half*q),canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true})!
 canvas.width=canvas.height=n
 c.imageSmoothingQuality='high'
 c.drawImage(source,(half-x/scale)*q,(half-y/scale)*q,(source as HTMLCanvasElement).width/scale*q,(source as HTMLCanvasElement).height/scale*q)
 return {n,q,half,pixels:c.getImageData(0,0,n,n).data}
}

/** The model alone from straight above, from far away like a product photo. */
export async function renderFront(viewer:Viewer,seconds:number|undefined,span=60,px=1200){
 const watch=viewer.scene.getObjectByName('watch')!,{camera,renderer}=viewer,hidden:T.Object3D[]=[]
 for(let part=watch;part.parent;part=part.parent)for(const o of part.parent.children)if(o!==part&&!(o as T.Light).isLight&&o.visible)hidden.push(o)
 const hand=watch.getObjectByName('seconds-hand'),turned=hand?.rotation.z,{fov,near}=camera,{preset}=viewer
 // Step back and zoom in by the same factor.
 const FAR=5,own=Object.getOwnPropertyDescriptor(camera.position,'z')!
 let z=camera.position.z
 Object.defineProperty(camera.position,'z',{configurable:true,enumerable:true,get:()=>z*FAR,set(v){z=v}})
 try{
  camera.fov=2*Math.atan(Math.tan(fov*pi/360)/FAR)*180/pi
  camera.near=20
  for(const o of hidden)o.visible=false
  if(hand)hand.rotation.z=seconds===undefined?(hand.userData.baseAngle as number??0):-seconds*pi/180
  Object.assign(viewer,{roll:0,tilt:0,inset:{top:0,right:0,bottom:0,left:0},preset:{...preset,angle:0},zoom:max(preset.width,preset.height)/span})
  renderer.setPixelRatio(1)
  renderer.setSize(px,px,false)
  // Averaging eight pictures is slow without a graphics card, and changes the scores by less than 0.01.
  viewer.draw(!viewer.software)
  if(renderer.getContext().isContextLost())throw Error('Lost the WebGL context')
  const copy=document.createElement('canvas')
  copy.width=copy.height=px
  copy.getContext('2d')!.drawImage(renderer.domElement,0,0)
  return copy
 }finally{
  Object.defineProperty(camera.position,'z',{...own,value:z})
  Object.assign(camera,{fov,near})
  viewer.preset=preset
  if(hand)hand.rotation.z=turned!
  for(const o of hidden)o.visible=true
 }
}

/** Cut the photo free from its plain background, by filling inward from the edges. */
export async function readPhoto(url:string,turn=0,stretch=1){
 const image=new Image()
 image.src=url
 await image.decode()
 // More pixels than this only cost time.
 const shrink=min(1,2400/max(image.width,image.height*stretch)),canvas=document.createElement('canvas')
 const w=canvas.width=round(image.width*shrink),h=canvas.height=round(image.height*stretch*shrink),c=canvas.getContext('2d',{willReadFrequently:true})!
 c.imageSmoothingQuality='high'
 // The corners that open when the picture turns take the colour of its ground.
 c.drawImage(image,0,0,w,h)
 const [r,g,b,opaque]=c.getImageData(0,0,1,1).data
 c.clearRect(0,0,w,h)
 if(opaque>=250){c.fillStyle=`rgb(${r},${g},${b})`;c.fillRect(0,0,w,h)}
 c.translate(w/2,h/2);c.rotate(-turn*Math.PI/180)
 c.drawImage(image,-w/2,-h/2,w,h)
 const data=c.getImageData(0,0,w,h),{data:p}=data,ground=[p[0],p[1],p[2],p[3]],seen=new Uint8Array(w*h),queue:number[]=[]
 const plain=(i:number)=>ground[3]<250?p[i*4+3]<235:max(abs(p[i*4]-ground[0]),abs(p[i*4+1]-ground[1]),abs(p[i*4+2]-ground[2]))<14
 const visit=(i:number)=>{if(!seen[i]&&plain(i)){seen[i]=1;queue.push(i)}}
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 for(let i=queue.pop();i!==undefined;i=queue.pop()){
  const x=i%w
  if(x)visit(i-1)
  if(x<w-1)visit(i+1)
  if(i>=w)visit(i-w)
  if(i<(h-1)*w)visit(i+w)
 }
 for(let i=0;i<w*h;i++)if(seen[i])p[i*4+3]=0
 c.putImageData(data,0,0)
 return {canvas,shrink,cutout:ground[3]<250}
}

function blur(a:Float32Array,n:number,sigma:number){
 const r=ceil(sigma*2.6),kernel=Float32Array.from({length:2*r+1},(_,i)=>exp(-((i-r)**2)/(2*sigma*sigma))),sum=kernel.reduce((x,y)=>x+y)
 let from=a
 for(const step of [1,n]){
  const to=new Float32Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const at=step===1?x:y,base=y*n+x-at*step
   let v=0
   for(let k=-r;k<=r;k++)v+=kernel[k+r]*from[base+min(n-1,max(0,at+k))*step]
   to[y*n+x]=v/sum
  }
  from=to
 }
 return from
}
/** Direction of the lines at every point, the same for light on dark and dark on light. */
export interface Lines {n:number;a:Float32Array;b:Float32Array}
function lines({n,q,pixels:p}:Shot,grain=3):Lines{
 const grey=new Float32Array(n*n)
 for(let i=0;i<n*n;i++){
  const o=p[i*4+3]/255
  grey[i]=(.299*p[i*4]+.587*p[i*4+1]+.114*p[i*4+2])*o+255*(1-o)
 }
 const g=blur(grey,n,.1*q),x=new Float32Array(n*n),y=new Float32Array(n*n),size=new Float32Array(n*n)
 for(let v=1;v<n-1;v++)for(let u=1;u<n-1;u++){
  const i=v*n+u
  x[i]=(g[i+1]-g[i-1])/2; y[i]=(g[i+n]-g[i-n])/2
  size[i]=x[i]**2+y[i]**2
 }
 // Faint print counts as much as a bright marker, but noise does not.
 const around=blur(size,n,.8*q),a=new Float32Array(n*n),b=new Float32Array(n*n)
 for(let i=0;i<n*n;i++){
  const m=sqrt(size[i])+1e-6,weight=m/(sqrt(around[i])+1.5)*min(1,m/grain)**2/(m*m)
  a[i]=(x[i]**2-y[i]**2)*weight; b[i]=2*x[i]*y[i]*weight
 }
 return {n,a:blur(a,n,.1*q),b:blur(b,n,.1*q)}
}
/** Likeness of a square of `m` and one of `p`, from -1 to 1. */
function likeness(m:Lines,mx:number,my:number,p:Lines,px:number,py:number,size:number){
 let mm=1e-6,pp=1e-6,mp=0
 for(let v=0;v<size;v++){
  let i=(my+v)*m.n+mx,j=(py+v)*p.n+px
  for(let u=0;u<size;u++,i++,j++){
   const a=m.a[i],b=m.b[i],c=p.a[j],d=p.b[j]
   mm+=a*a+b*b; pp+=c*c+d*d; mp+=a*c+b*d
  }
 }
 return {score:mp/sqrt(mm*pp),model:mm/size**2,photo:pp/size**2}
}

export interface Tile {x:number;y:number;score:number;dx:number;dy:number;model:number;photo:number;colour:number;light:number}
const Q=12,SQUARE=3,SMALL=2,SEARCH=.6
const inFace=(face:Front['face'],x:number,y:number)=>typeof face==='number'?hypot(x,y)<face:abs(x)<face[0]&&abs(y)<face[1]
const extent=(face:Front['face'])=>typeof face==='number'?face:max(...face)

const lab=([r,g,b]:number[])=>{
 const [R,G,B]=[r,g,b].map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4),f=(t:number)=>t>.008856?Math.cbrt(t):7.787*t+16/116
 const x=f((.4124*R+.3576*G+.1805*B)/.9505),y=f(.2126*R+.7152*G+.0722*B),z=f((.0193*R+.1192*G+.9505*B)/1.089)
 return [116*y-16,500*(x-y),200*(y-z)]
}
/** The commonest colour of a square, which leaves out print and highlights. */
function tone({n,pixels:p}:Shot,x:number,y:number,size:number){
 const channels:number[][]=[[],[],[]]
 for(let v=y;v<y+size;v+=2)for(let u=x;u<x+size;u+=2)for(let k=0;k<3;k++)channels[k].push(p[(v*n+u)*4+k])
 return lab(channels.map(c=>c.sort((a,b)=>a-b)[c.length>>1]))
}

/** Places where something differs for a known reason. `margin` is half the size of what is compared there. */
function hidden(front:Front,cx:number,cy:number,margin:number,seconds=false){
 const under=(degrees:number,tail:number,width:number)=>{
  const x=sin(degrees*pi/180),y=cos(degrees*pi/180)
  return cx*x+cy*y>-tail&&abs(cx*y-cy*x)<margin+width
 }
 return front.skip?.some(({at:[u,v,r]})=>hypot(cx-u,cy-v)<r)||front.hands?.some(d=>under(d,3,.6))
  ||seconds&&front.seconds!==undefined&&under(front.seconds,6,-.6)
  ||front.small?.some(({x:u,y:v,length,angle})=>{
   const x=sin(angle*pi/180),y=cos(angle*pi/180),along=(cx-u)*x+(cy-v)*y
   return along>-1&&along<length+1&&abs((cx-u)*y-(cy-v)*x)<margin+.2
  })
}
/** Compare the face square by square. Each may slide a little to find its match. */
export function tiles(photo:HTMLCanvasElement,model:HTMLCanvasElement,span:number,front:Front,side=SQUARE){
 const half=extent(front.face)+1,wide=half+SEARCH,mx=model.width
 const p=shot(photo,front.x,front.y,front.scale,wide,Q),m=shot(model,mx/2,mx/2,mx/span,half,Q),P=lines(p,front.grain),M=lines(m,front.grain)
 const size=round(side*Q/2)*2,reach=round(SEARCH*Q),extra=round(wide*Q)-round(half*Q),found:Tile[]=[]
 for(let y=0;y+size<=m.n;y+=size/2)for(let x=0;x+size<=m.n;x+=size/2){
  const cx=(x+size/2)/Q-half,cy=half-(y+size/2)/Q
  if(!inFace(front.face,cx,cy))continue
  if(hidden(front,cx,cy,side/2))continue
  let best={score:-2,dx:0,dy:0,model:0,photo:0}
  for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){
   const away=hypot(dx,dy)/reach
   if(away>1)continue
   const l=likeness(M,x,y,P,x+extra+dx,y+extra+dy,size)
   // Prefer the nearest place, or repeating patterns slide.
   l.score-=.15*away
   if(l.score>best.score)best={...l,dx:-dx/Q,dy:dy/Q}
  }
  const a=tone(p,x+extra,y+extra,size),b=tone(m,x,y,size)
  found.push({x:cx,y:cy,...best,light:b[0]-a[0],colour:hypot(b[1]-a[1],b[2]-a[2])})
 }
 return found
}

/** Lines that have no counterpart nearby, as places with their amount and their share of all lines there. */
function unmatched(from:Lines,to:Lines,half:number,front:Front){
 const {n}=from,REACH=4,alone=new Float32Array(n*n),all=new Float32Array(n*n)
 for(let y=REACH;y<n-REACH;y++)for(let x=REACH;x<n-REACH;x++){
  const i=y*n+x,a=from.a[i],b=from.b[i],size=hypot(a,b),cx=(x+.5)/Q-half,cy=half-(y+.5)/Q
  if(size<.12||!inFace(front.face,cx,cy)||hidden(front,cx,cy,1.2,true))continue
  all[i]=size
  let best=0
  for(let v=-REACH;v<=REACH;v++)for(let u=-REACH;u<=REACH;u++){const j=i+v*n+u;best=max(best,a*to.a[j]+b*to.b[j])}
  if(best<.35*size*size)alone[i]=size
 }
 const amount=blur(alone,n,.6*Q),sum=blur(all,n,.6*Q),found:{x:number;y:number;amount:number}[]=[]
 for(let y=3;y<n;y+=3)for(let x=3;x<n;x+=3){
  const i=y*n+x
  if(amount[i]>.42&&amount[i]>.85*sum[i])found.push({x:(x+.5)/Q-half,y:half-(y+.5)/Q,amount:amount[i]})
 }
 found.sort((a,b)=>b.amount-a.amount)
 return found.filter((f,i)=>!found.slice(0,i).some(o=>hypot(o.x-f.x,o.y-f.y)<2.5))
}

/** Left and right edge of a cut-out picture at each height, in mm. */
function outline(source:HTMLCanvasElement,x:number,y:number,scale:number){
 const HALF=30,q=20,{n,pixels:p}=shot(source,x,y,scale,HALF,q),rows=new Map<number,[number,number]>()
 for(let v=0;v<n;v+=5){
  // From outside inward, past specks. Gaps between a lug and the strap lie further in.
  const edge=(side:number)=>{
   for(let u=n/2-1,run=0;u>0;u--){
    run=p[(v*n+n/2+side*u)*4+3]>128?run+1:0
    if(run===4)return (u+3)/q
   }
   return 0
  }
  if(p[(v*n+n/2)*4+3]>128)rows.set(round((HALF-v/q)*100)/100,[edge(-1),edge(1)])
 }
 return rows
}

const direction=(dx:number,dy:number)=>abs(dx)>2*abs(dy)?(dx>0?'right':'left'):abs(dy)>2*abs(dx)?(dy>0?'up':'down'):`${dy>0?'up':'down'} and ${dx>0?'right':'left'}`
const where=(x:number,y:number)=>hypot(x,y)<2.5?'near the centre':`${hypot(x,y).toFixed(0)} mm from the centre toward ${clock(x,y)}`

/** Squares that touch, largest group first. */
function groups(all:Tile[],side=SQUARE){
 const left=new Set(all),found:Tile[][]=[]
 for(const start of left){
  const group=[start]
  left.delete(start)
  for(const t of group)for(const o of left)if(max(abs(o.x-t.x),abs(o.y-t.y))<side*.75){left.delete(o);group.push(o)}
  found.push(group)
 }
 return found.sort((a,b)=>b.length-a.length)
}
const mean=(list:Tile[],of:(t:Tile)=>number)=>list.reduce((s,t)=>s+of(t),0)/list.length

export interface Mark {x:number;y:number;w:number;h:number;level:string;text:string}
export function comparePhoto(photo:HTMLCanvasElement,model:HTMLCanvasElement,span:number,front:Front,size:{width?:number;length?:number},report:Report){
 const all=tiles(photo,model,span,front),marks:Mark[]=[]
 const mark=(group:Tile[],level:string,text:string,side=SQUARE)=>{
  const xs=group.map(t=>t.x),ys=group.map(t=>t.y),x0=min(...xs)-side/2,y1=max(...ys)+side/2
  marks.push({x:x0,y:y1,w:max(...xs)+side/2-x0,h:y1-min(...ys)+side/2,level,text})
 }
 // The outline needs no light at all.
 if(!front.tilted){
  const a=outline(photo,front.x,front.y,front.scale),b=outline(model,model.width/2,model.width/2,model.width/span),reach=(size.length??40)/2-1
  const off:{y:number;side:number;d:number}[]=[],rows=[...a]
  for(const [y,sides] of b)if(abs(y)<reach&&a.has(y))sides.forEach((edge,k)=>{
   // The shortest way to the other line, because a level edge moves far sideways for a small step down.
   let near=Infinity
   for(let i=1;i<rows.length;i++){
    const [[y0,p],[y1,q]]=[rows[i-1],rows[i]]
    if(min(abs(y0-y),abs(y1-y))>3)continue
    const dx=q[k]-p[k],dy=y1-y0,t=min(1,max(0,((edge-p[k])*dx+(y-y0)*dy)/(dx*dx+dy*dy)))
    near=min(near,hypot(p[k]+t*dx-edge,y0+t*dy-y))
   }
   off.push({y,side:k?1:-1,d:near*(edge>a.get(y)![k]?1:-1)})
  })
  // A real difference runs along the edge. A single row can be a reflection that melts into the background.
  let worst={y:0,side:1,d:0}
  for(const side of [-1,1]){
   const line=off.filter(o=>o.side===side).sort((p,q)=>p.y-q.y)
   for(let i=0;i+6<=line.length;i++){
    const run=line.slice(i,i+6),d=run.map(o=>o.d).sort((p,q)=>abs(p)-abs(q))[1]
    if(abs(d)>abs(worst.d))worst={...run[3],d}
   }
  }
  // White steel melts into a white background and dark steel into a black one. Only a cut-out photo has a sharp edge.
  report.above('outline',abs(worst.d),front.cutout?[.4,.9]:[1.2,2.2],`The outline is ${abs(worst.d).toFixed(2)} mm ${worst.d>0?'outside':'inside'} the photo's on the ${worst.side>0?'crown':"9 o'clock"} side, ${abs(worst.y).toFixed(0)} mm ${worst.y<0?'below':'above'} the centre`)
 }
 const difference=(group:Tile[])=>{
  const p=mean(group,t=>t.photo),m=mean(group,t=>t.model),lead=group.reduce((a,b)=>a.score<b.score?a:b)
  const kind=m<.4*p?'The photo shows something that the model lacks':p<.4*m?'The model shows something that the photo lacks':'Shapes or print differ'
  return `${kind} ${where(mean(group,t=>t.x),mean(group,t=>t.y))} (${group.length} squares, worst ${lead.score.toFixed(2)})`
 }
 const poor=groups(all.filter(t=>t.score<.38&&max(t.model,t.photo)>.08))
 const rate=all.filter(t=>t.score>=.55).length/all.length
 report.add('face',rate<.5?'fail':rate<.72?'doubt':'pass',`${round(rate*100)}% of the face matches the photo`,rate)
 for(const group of poor.slice(0,4)){
  if(group.length<4)break
  const level=group.length>=25?'fail':'doubt',text=difference(group)
  report.add('detail',level,text,group.length)
  mark(group,level,text)
 }
 // One wrong numeral or word disappears among its neighbours in a large square. Small squares find it, but match
 // less well everywhere, so only a complete mismatch counts.
 const wrong=groups(tiles(photo,model,span,front,SMALL).filter(t=>t.score<.3&&max(t.model,t.photo)>.15),SMALL)
 for(const group of wrong.slice(0,4)){
  if(group.length<3||mean(group,t=>t.score)>.21)continue
  const [x,y]=[mean(group,t=>t.x),mean(group,t=>t.y)]
  if(marks.some(m=>x>m.x&&x<m.x+m.w&&y<m.y&&y>m.y-m.h))continue
  const text=difference(group)
  report.add('print','doubt',text,group.length)
  mark(group,'doubt',text,SMALL)
 }
 // A missing numeral leaves the squares around it in good company, so lines without a partner are searched on their own.
 const half=extent(front.face)+1,P=lines(shot(photo,front.x,front.y,front.scale,half,Q),front.grain),M=lines(shot(model,model.width/2,model.width/2,model.width/span,half,Q),front.grain)
 for(const [here,there,from,to] of [['photo','model',P,M],['model','photo',M,P]] as const)for(const {x,y,amount} of unmatched(from,to,half,front).slice(0,3)){
  const text=`Only the ${here} has something ${where(x,y)}, the ${there} has nothing there`
  report.add('lone mark','doubt',text,amount)
  marks.push({x:x-1.3,y:y+1.3,w:2.6,h:2.6,level:'doubt',text})
 }
 const moved=groups(all.filter(t=>t.score>.5&&hypot(t.dx,t.dy)>.26))
 for(const group of moved.slice(0,3)){
  if(group.length<4)break
  const dx=mean(group,t=>t.dx),dy=mean(group,t=>t.dy),d=hypot(dx,dy)
  // Squares that disagree about the way are chance matches.
  if(d<.35)continue
  const level=d>.45&&group.length>7?'fail':'doubt',text=`${where(mean(group,t=>t.x),mean(group,t=>t.y))}: sits ${d.toFixed(2)} mm too far ${direction(dx,dy)}`
  report.add('position',level,text[0].toUpperCase()+text.slice(1),d)
  mark(group,level,text)
 }
 const middle=all.map(t=>t.colour).sort((a,b)=>a-b)[all.length>>1],light=all.map(t=>t.light).sort((a,b)=>a-b)[all.length>>1]
 report.above('hue',middle,[12,26],`The face is ${middle.toFixed(0)} away from the photo in hue`)
 report.above('brightness',abs(light),[18,34],`The face is ${abs(light).toFixed(0)} ${light>0?'lighter':'darker'} than in the photo`)
 return {all,marks}
}

/** Photo and model side by side with the doubtful places framed. */
export function evidence(photo:HTMLCanvasElement,model:HTMLCanvasElement,span:number,front:Front,marks:Mark[]){
 const half=min(span/2,extent(front.face)+4),px=760,k=px/(2*half),sheet=document.createElement('canvas'),c=sheet.getContext('2d')!
 sheet.width=2*px+6; sheet.height=px
 c.fillStyle='#d9d9d9'
 c.fillRect(0,0,sheet.width,px)
 for(const [i,[source,x,y,scale]] of ([[photo,front.x,front.y,front.scale],[model,model.width/2,model.width/2,model.width/span]] as const).entries()){
  c.save()
  c.translate(i*(px+6),0)
  c.beginPath(); c.rect(0,0,px,px); c.clip()
  c.imageSmoothingQuality='high'
  c.drawImage(source,(half-x/scale)*k,(half-y/scale)*k,source.width/scale*k,source.height/scale*k)
  c.lineWidth=2
  c.font='bold 15px sans-serif'
  for(const [n,m] of marks.entries()){
   c.strokeStyle=c.fillStyle=m.level==='fail'?'#e00020':'#e07800'
   c.strokeRect((half+m.x)*k,(half-m.y)*k,m.w*k,m.h*k)
   c.fillText(String(n+1),(half+m.x)*k+4,(half-m.y)*k+16)
  }
  c.restore()
 }
 return sheet.toDataURL('image/jpeg',.88)
}

/** Find the pinion and scale of a photo by sliding the model over it. The published width gives the first guess. */
export function locate(photo:HTMLCanvasElement,model:HTMLCanvasElement,span:number,guess:number,face:Front['face']){
 const half=min(14,extent(face)),{width:w,height:h}=photo
 let best={score:-9,x:w/2,y:h/2,scale:guess}
 for(const {q,scales,reach,step} of [
  {q:3,scales:Array.from({length:25},(_,i)=>1+(i-12)*.01),reach:3.4,step:1},
  {q:6,scales:[-.01,-.005,0,.005,.01].map(d=>1+d),reach:.5,step:1},
  {q:12,scales:[-.004,-.002,0,.002,.004].map(d=>1+d),reach:.17,step:1}
 ]){
  const M=lines(shot(model,model.width/2,model.width/2,model.width/span,half,q)),from=best,k=round(reach*q)
  best={...from,score:-9}
  for(const s of scales){
   const scale=from.scale*s,P=lines(shot(photo,from.x,from.y,scale,half+k/q,q))
   for(let dy=0;dy<=2*k;dy+=step)for(let dx=0;dx<=2*k;dx+=step){
    const {score}=likeness(M,0,0,P,dx,dy,min(M.n,P.n-2*k))
    if(score>best.score)best={score,x:from.x+(dx-k)/q*scale,y:from.y+(dy-k)/q*scale,scale}
   }
  }
 }
 return best
}
/** Pixels from the middle of the photo to the 9 o'clock side of the case, for a first guess and to check the scale. */
export function leftReach(photo:HTMLCanvasElement,x=photo.width/2,y=photo.height/2,rows=.12){
 const {width:w,height:h}=photo,p=photo.getContext('2d')!.getImageData(0,0,w,h).data
 let most=0
 for(let v=floor(y-h*rows);v<y+h*rows;v++)for(let u=0;u<x;u++)if(p[(v*w+u)*4+3]>128){most=max(most,x-u);break}
 return most
}
