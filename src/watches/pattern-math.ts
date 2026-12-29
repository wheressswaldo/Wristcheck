// Patterns that need so many strokes or sums that painting them would freeze the page.
// They use numbers only, so that they can be made in the background. See patterns.ts.

const {sin,cos,sqrt,abs,ceil,floor,PI:pi,min,max}=Math,tau=2*pi

/** The pixels of a pattern as RGBA: its colour, and its height as a grey. */
export interface Pattern {colour:Uint8ClampedArray<ArrayBuffer>;relief:Uint8ClampedArray<ArrayBuffer>}

/** Repeatable random numbers, so a dial looks the same on every visit. */
function random(seed:number){
 return ()=>{
  seed=seed+0x6d2b79f5|0
  let t=Math.imul(seed^seed>>>15,1|seed)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
}

type Stroke=(x0:number,y0:number,x1:number,y1:number,w:number,light:number)=>void
/** Snow after wind: upright fibres, broken by short ledges that throw a soft shadow. */
function snow(stroke:Stroke,rnd:()=>number){
 for(let i=0;i<30000;i++){
  const x=(rnd()-.5)*33,y=(rnd()-.5)*33,l=.35+rnd()*.9,lean=(rnd()-.5)*.24
  stroke(x,y,x+lean*l,y+l,.05+rnd()*.05,(rnd()-.5)*.5)
 }
 for(let i=0;i<1000;i++){
  let x=(rnd()-.5)*33,y=(rnd()-.5)*33,a=(rnd()-.5)*.7
  const n=2+Math.floor(rnd()*4),k=.08+rnd()*.18
  for(let j=0;j<n;j++){
   const nx=x+cos(a)*.2,ny=y+sin(a)*.2
   for(let q=0;q<3;q++)stroke(x,y+q*.07,nx,ny+q*.07,.1,q?-k/q:k)
   x=nx; y=ny; a+=(rnd()-.5)*.6
  }
 }
}
/** Blossom on water: overlapping tufts of fine strokes, bright at their tips. */
function blossom(stroke:Stroke,rnd:()=>number){
 for(let i=0;i<5200;i++){
  const x=(rnd()-.5)*32,y=(rnd()-.5)*32,a=.9*sin(x*.31+y*.17)+.6*sin(y*.43-x*.2)+(rnd()-.5)*1.1,reach=.7+rnd()*.9,spread=.35+rnd()*.35
  const tone=(rnd()-.5)*.34
  for(let j=0;j<15;j++){
   const across=rnd()-.5,b=a+across*spread,l=reach*(1-1.1*across*across)*(.75+rnd()*.35)
   const ox=x-sin(a)*across*1.5,oy=y+cos(a)*across*1.5,light=tone+(rnd()-.5)*.3
   stroke(ox,oy,ox+cos(b)*l*.5,oy+sin(b)*l*.5,.055,light-.07)
   stroke(ox+cos(b)*l*.45,oy+sin(b)*l*.45,ox+cos(b)*l,oy+sin(b)*l,.055,light+.1)
  }
 }
}

/** Bark of a white birch: a sandy ground under long upright ridges that lean together and part, each lit along one side. */
function birch(stroke:Stroke,rnd:()=>number){
 const sand=(count:number,light:number)=>{
  for(let i=0;i<count;i++){
   const x=(rnd()-.5)*31,y=(rnd()-.5)*31,a=rnd()*tau,l=.06+rnd()*.08
   stroke(x,y,x+cos(a)*l,y+sin(a)*l,.06,(rnd()-.5)*light)
  }
 }
 sand(60000,.5)
 for(let i=0;i<950;i++){
  const x=(rnd()-.5)*31,y=(rnd()-.5)*36,l=2+rnd()*3.4,lean=.03+(rnd()<.5?-1:1)*(.02+rnd()*.13),bow=(rnd()-.5)*.5,wide=.08+rnd()*.09,side=lean<.03?-1:1,n=8
  const at=(t:number)=>[x+lean*l*t+bow*sin(pi*t),y+l*t],full=(t:number)=>sin(pi*t)**.7
  for(const [away,w,light] of [[2.3,4,-.09],[1.15,1.5,-.24],[0,1,.95]])for(let j=0;j<n;j++){
   const [ax,ay]=at(j/n),[bx,by]=at((j+1)/n),f=full((j+.5)/n)
   stroke(ax+side*wide*away*f,ay,bx+side*wide*away*f,by,wide*w*f,light*(.4+.6*f))
  }
 }
 sand(20000,.4)
}

/**
 * Lays 150,000 round-ended strokes over each other, for the colour and the relief at once. A canvas takes
 * two seconds for them.
 * `scale` is pixels per mm from the centre, and `share` weakens the strokes in the colour.
 */
function weave(size:number,scale:number,base:number[],shade:number[],share:number,draw:(stroke:Stroke)=>void):Pattern{
 const white=new Float32Array(size*size),dark=new Float32Array(size*size),relief=new Float32Array(size*size).fill(128/255),middle=size/2-.5
 draw((x0,y0,x1,y1,w,light)=>{
  // u runs along the longer direction of the stroke, and v across it.
  const wide=abs(x1-x0)>abs(y1-y0),u0=middle+(wide?x0:y0)*scale,v0=middle+(wide?y0:x0)*scale
  const du=(wide?x1-x0:y1-y0)*scale,dv=(wide?y1-y0:x1-x0)*scale,length=sqrt(du*du+dv*dv),cu=du/length,cv=dv/length
  const reach=w*scale/2+.5,half=reach/abs(cu),strength=abs(light),lit=light>0,own=lit?white:dark,other=lit?dark:white,height=lit?1:0
  const stepU=wide?1:size,stepV=wide?size:1,to=min(size-1,floor(max(u0,u0+du)+reach))
  for(let u=max(0,ceil(min(u0,u0+du)-reach));u<=to;u++){
   const pu=u-u0,at=v0+pu*dv/du,last=min(size-1,floor(at+half))
   for(let v=max(0,ceil(at-half));v<=last;v++){
    const pv=v-v0,along=pu*cu+pv*cv
    let away=abs(pu*cv-pv*cu)
    // Past an end, the distance is to the end itself.
    if(along<0)away=sqrt(pu*pu+pv*pv)
    else if(along>length)away=sqrt(away*away+(along-length)**2)
    if(away>=reach)continue
    const a=strength*(reach-away<1?reach-away:1),c=a*share,i=u*stepU+v*stepV
    own[i]+=(1-own[i])*c
    other[i]*=1-c
    relief[i]+=(height-relief[i])*a
   }
  }
 })
 const [colour,height]=[0,1].map(()=>new Uint8ClampedArray(size*size*4).fill(255))
 for(let i=0;i<size*size;i++){
  const w=white[i],d=dark[i],rest=1-w-d,at=i*4
  colour[at]=base[0]*rest+255*w+shade[0]*d
  colour[at+1]=base[1]*rest+255*w+shade[1]*d
  colour[at+2]=base[2]*rest+255*w+shade[2]*d
  height[at]=height[at+1]=height[at+2]=relief[i]*255
 }
 return {colour,relief:height}
}

/** Glazed alligator, `w` by `h` pixels. */
function alligator(w:number,h:number):Pattern{
 const rows=5
 let seed=255
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const wave=(phase:number,t:number)=>sin(t*tau+phase)+.5*sin(2*t*tau+phase*2.3)+.3*sin(5*t*tau+phase*4.1)
 const row=Array.from({length:rows},(_,i)=>({y:(i+.5+(random()-.5)*.3)/rows,phase:random()*tau}))
 // Each row of plates has its own upright creases, so they step sideways at the row's edge.
 const cuts=Array.from({length:rows},(_,i)=>[.16,.47,.8].map(x=>({x:x+(random()-.5)*.13+(i%2)*.05,phase:random()*tau})))
 // The waves depend on one direction each, so a table of them saves most of the work.
 const rowWave=row.map(({phase})=>Array.from({length:w},(_,x)=>.011*wave(phase,x/w)))
 const cutWave=cuts.map(list=>list.map(({phase})=>Array.from({length:h},(_,y)=>.008*wave(phase,y/h))))
 const [colour,relief]=[0,1].map(()=>new Uint8ClampedArray(w*h*4))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h
  let near=9,index=0,below=9
  for(let i=0;i<rows;i++){
   const d=v-row[i].y-rowWave[i][x],turn=d-Math.round(d),past=d-Math.floor(d)
   if(Math.abs(turn)*2<Math.abs(near))near=turn*2
   if(past<below){below=past;index=i}
  }
  let side=9
  for(const [i,cut] of cuts[index].entries()){
   const d=u-cut.x-cutWave[index][i][y]
   if(Math.abs(d)<Math.abs(side))side=d
  }
  const d=Math.min(Math.abs(near)*1.05,Math.abs(side))*21
  const crease=Math.exp(-((d/.14)**2)),dome=1-Math.exp(-d/.75)
  const fine=.5+.5*sin(u*95+4*sin(v*37))*sin(v*160+3*sin(u*23))
  const k=70+150*dome-60*crease,at=(y*w+x)*4
  relief.set([k,k,k,255],at)
  const shade=.72+.34*dome+.05*fine
  const glow=crease*(.5+.35*sin(u*11+3*sin(v*19))),mix=(a:number,b:number)=>a*shade*(1-crease*.85)+b*glow
  colour.set([mix(78,184),mix(33,112),mix(20,58),255],at)
 }
 return {colour,relief}
}

/** Every pattern by name. The first two take the size in pixels and the pixels per mm. */
export const PATTERNS={
 snow:(size:number,scale:number)=>weave(size,scale,[240,241,241],[128,136,146],.3,stroke=>snow(stroke,random(3))),
 blossom:(size:number,scale:number)=>weave(size,scale,[246,240,241],[182,174,179],.52,stroke=>blossom(stroke,random(7))),
 birch:(size:number,scale:number)=>weave(size,scale,[236,238,239],[140,146,152],.9,stroke=>birch(stroke,random(9))),
 alligator
}
export type PatternName=keyof typeof PATTERNS
