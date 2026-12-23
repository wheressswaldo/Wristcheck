import {MathUtils} from 'three'

const {hypot,atan2,sin,cos,min,max,ceil,floor,exp,PI:pi}=Math
const {lerp,clamp}=MathUtils

// How a band hangs. Links, blades and leather are points in the plane that the
// band bends in, joined by rods. They fall, swing with the watch, bend only as
// far as real joints do and rest on the hand. Position based dynamics: every
// constraint moves the points to where it is met, several times per step.
//
// The plane belongs to the watch: Y runs from 6 to 12 o'clock, Z out of the dial.

export type Point=readonly [y:number,z:number]

/** Outline of the arm in the plane of the band, seen from a point inside it. */
export class Wall {
 readonly y:number
 readonly z:number
 readonly edge:Point[]
 /** `reach` is the distance from the centre to the outline, at even angles all around. */
 constructor(y:number,z:number,reach:ArrayLike<number>){
  this.y=y;this.z=z
  this.edge=Array.from(reach,(r,i)=>[y+cos(i/reach.length*2*pi)*r,z+sin(i/reach.length*2*pi)*r])
 }
 /** How far it reaches in a direction. */
 support(c:number,s:number){return this.edge.reduce((most,[y,z])=>max(most,y*c+z*s),-Infinity)}
 /** Length of the outline. */
 get girth(){
  return this.edge.reduce((sum,[y,z],i)=>{
   const [v,w]=this.edge[(i+1)%this.edge.length]
   return sum+hypot(v-y,w-z)
  },0)
 }
 /** Depth of a point under the surface, negative outside, with the way out. */
 depth(y:number,z:number):[number,number,number]{
  const n=this.edge.length,turn=atan2(z-this.z,y-this.y)/(2*pi)*n,i=(floor(turn)+n)%n
  const a=this.edge[i],b=this.edge[(i+1)%n],length=hypot(b[0]-a[0],b[1]-a[1])||1
  const ny=(b[1]-a[1])/length,nz=(a[0]-b[0])/length
  return [(a[0]-y)*ny+(a[1]-z)*nz,ny,nz]
 }
}

/** What moves the band during one frame. */
export interface Push {
 seconds:number
 /** Movement of the watch since the last frame, which the band only follows through its joints. */
 turn:number
 shift:Point
 /** Gravity in the plane, in mm/s². */
 fall:Point
 wall:Wall|null
 /** Pull toward the pose in `guide`, from 0 to 1. */
 follow:number
 holds:Hold[]
}
/** A point that something pulls to a place. */
export interface Hold {point:number;at:Point;firm:number}

/** `bow` is how far the middle curves away from the skin. */
interface Rod {a:number;b:number;length:number;bow:number}
export interface Joint {a:number;b:number;c:number;low:number;high:number;rest:number;stiff:number}

const STEP=1/420,ITERATIONS=14
/** Speed lost to the air and to rubbing joints, per second. */
const DRAG=3.2
/** How fast fingers move a band, in mm/s. */
const GUIDE=420
/** Apart from going along with the watch, a band never moves faster than this, in mm/s. */
const FASTEST=450
/** Links that are not neighbours stay this far apart, in mm. */
const APART=3.7

/** The way to a place, no longer than `most`. */
function toward(y:number,z:number,[v,w]:Point,most:number):Point{
 const part=min(1,most/(hypot(v-y,w-z)||1))
 return [(v-y)*part,(w-z)*part]
}

export class Drape {
 y:number[]=[]
 z:number[]=[]
 guide:[number,number][]=[]
 /** How hard the band pulls at the lugs, in mm, for the watch to follow. */
 readonly tug:[number,number]=[0,0]
 private vy:number[]=[]
 private vz:number[]=[]
 private give:number[]=[]
 private size:number[]=[]
 /** The case, which the band swings against, and the points that are far enough from the lugs to do so. */
 shield:Wall|null=null
 readonly loose:number[]=[]
 /** Leather bends and unbends slowly. */
 drag=DRAG
 private rods:Rod[]=[]
 private joints:Joint[]=[]

 /** `size` is the distance the point keeps from the skin. */
 add(y:number,z:number,size=0,fixed=false){
  this.y.push(y);this.z.push(z);this.vy.push(0);this.vz.push(0)
  this.give.push(fixed?0:1);this.size.push(size);this.guide.push([y,z])
  return this.y.length-1
 }
 rod(a:number,b:number,bow=0){this.rods.push({a,b,bow,length:hypot(this.y[b]-this.y[a],this.z[b]-this.z[a])})}
 /** The turn at b, counted from Y toward Z, stays between low and high. Leather also springs back to `rest`. */
 joint(a:number,b:number,c:number,low:number,high:number,rest=0,stiff=0){
  const joint={a,b,c,low,high,rest,stiff}
  this.joints.push(joint)
  return joint
 }
 angle(a:number,b:number){return atan2(this.z[b]-this.z[a],this.y[b]-this.y[a])}

 move(push:Push){
  const n=ceil(push.seconds/STEP)
  if(!n)return
  const h=push.seconds/n
  this.tug.fill(0)
  for(let i=0;i<n;i++)this.step(h,1/n,push)
 }
 private step(h:number,part:number,{turn,shift,fall,wall,follow,holds}:Push){
  const {y,z,vy,vz,give,guide}=this,c=cos(turn*part),s=sin(turn*part),drag=exp(-this.drag*h),oldY:number[]=[],oldZ:number[]=[],along:Point[]=[]
  for(let i=0;i<y.length;i++){
   const v=y[i],w=z[i]
   if(give[i]){
    // The band stays where it was in the room while the watch moves on.
    ;[y[i],z[i]]=[c*y[i]-s*z[i]+shift[0]*part,s*y[i]+c*z[i]+shift[1]*part]
    ;[vy[i],vz[i]]=[(c*vy[i]-s*vz[i])*drag+fall[0]*h,(s*vy[i]+c*vz[i])*drag+fall[1]*h]
   }
   oldY.push(y[i]);oldZ.push(z[i]);along.push([v-y[i],w-z[i]])
   if(give[i]){y[i]+=vy[i]*h;z[i]+=vz[i]*h}
  }
  const held=holds.filter(({firm})=>firm>0).map(({point,at,firm})=>{
   // A gentle hold only gets part of the way in one step.
   const [dy,dz]=toward(oldY[point],oldZ[point],at,GUIDE*h/min(1,firm*.25*ITERATIONS))
   return {point,firm:firm*.25,y:oldY[point]+dy,z:oldZ[point]+dz}
  })
  for(let k=0;k<ITERATIONS;k++){
   for(const {point,firm,y:v,z:w} of held){
    y[point]=lerp(y[point],v,firm)
    z[point]=lerp(z[point],w,firm)
   }
   for(const j of this.joints)this.bend(j)
   if(follow<1){
    if(wall)this.touch(wall,this.rods)
    if(this.shield)this.touch(this.shield,this.free)
    if(k%3===2)this.part()
   }
   for(const {a,b,length} of this.rods)this.stretch(a,b,length)
  }
  if(follow<1)for(const {a,b,length} of this.rods)if(!give[a]&&give[b]){
   const dy=y[b]-y[a],dz=z[b]-z[a],now=hypot(dy,dz)||1,far=now-length
   if(far>.02){this.tug[0]+=dy/now*far*part;this.tug[1]+=dz/now*far*part}
  }
  const pull=follow>=1?1:.25*follow**2
  for(let i=0;i<y.length;i++){
   if(!give[i])continue
   if(follow<1){
    const [ay,az]=along[i],way=clamp(((y[i]-oldY[i])*ay+(z[i]-oldZ[i])*az)/(ay*ay+az*az||1),0,1),v=oldY[i]+ay*way,w=oldZ[i]+az*way
    const [dy,dz]=toward(v,w,[y[i],z[i]],FASTEST*h)
    y[i]=v+dy
    z[i]=w+dz
   }
   vy[i]=(y[i]-oldY[i])/h
   vz[i]=(z[i]-oldZ[i])/h
   if(!pull)continue
   // Fingers lay it down. It gets no swing from that.
   const [dy,dz]=toward(y[i],z[i],guide[i],follow<1?GUIDE*h/pull:Infinity)
   y[i]+=dy*pull
   z[i]+=dz*pull
  }
  // Neighbouring links rub against each other, which takes the rattle out.
  for(const {a,b} of this.rods){
   const y0=(vy[a]+vy[b])/2,z0=(vz[a]+vz[b])/2
   if(give[a]){vy[a]=lerp(vy[a],y0,.03);vz[a]=lerp(vz[a],z0,.03)}
   if(give[b]){vy[b]=lerp(vy[b],y0,.03);vz[b]=lerp(vz[b],z0,.03)}
  }
 }
 private stretch(a:number,b:number,length:number){
  const {y,z,give}=this,dy=y[b]-y[a],dz=z[b]-z[a],now=hypot(dy,dz)||1e-6,sum=give[a]+give[b]
  if(!sum)return
  const move=(now-length)/now/sum
  y[a]+=dy*move*give[a];z[a]+=dz*move*give[a]
  y[b]-=dy*move*give[b];z[b]-=dz*move*give[b]
 }
 private bend({a,b,c,low,high,rest,stiff}:Joint){
  const {y,z,give}=this
  const uy=y[b]-y[a],uz=z[b]-z[a],wy=y[c]-y[b],wz=z[c]-z[b]
  const middle=(low+high)/2
  let turn=atan2(uy*wz-uz*wy,uy*wy+uz*wz)
  turn+=2*pi*Math.round((middle-turn)/(2*pi))
  const miss=turn-clamp(turn,low,high)+(turn-rest)*stiff
  if(Math.abs(miss)<1e-6)return
  const p=max(uy*uy+uz*uz,.01),q=max(wy*wy+wz*wz,.01)
  // How the turn changes with each point.
  const ay=-uz/p,az=uy/p,cy=-wz/q,cz=wy/q,by=-ay-cy,bz=-az-cz
  const sum=give[a]*(ay*ay+az*az)+give[b]*(by*by+bz*bz)+give[c]*(cy*cy+cz*cz)
  if(sum<1e-9)return
  const move=clamp(-miss,-.5,.5)/sum
  y[a]+=ay*move*give[a];z[a]+=az*move*give[a]
  y[b]+=by*move*give[b];z[b]+=bz*move*give[b]
  y[c]+=cy*move*give[c];z[c]+=cz*move*give[c]
 }
 private get free(){return this.outer??=this.rods.filter(({a,b})=>this.loose.includes(a)&&this.loose.includes(b))}
 private outer:Rod[]|null=null
 /** Keep links from passing through each other. */
 private part(){
  const {y,z,give,loose}=this
  for(let i=0;i<loose.length;i++)for(let j=i+4;j<loose.length;j++){
   const a=loose[i],b=loose[j],dy=y[b]-y[a],dz=z[b]-z[a]
   if(Math.abs(dy)>=APART||Math.abs(dz)>=APART)continue
   const now=hypot(dy,dz)||1e-6
   if(now>=APART)continue
   const move=(APART-now)/now/(give[a]+give[b])
   y[a]-=dy*move*give[a];z[a]-=dz*move*give[a]
   y[b]+=dy*move*give[b];z[b]+=dz*move*give[b]
  }
 }
 /** Keep points and the middle of long rods out of the hand or the case. */
 private touch(wall:Wall,rods:Rod[]){
  const {y,z,give,size}=this
  for(const {a,b,length,bow} of rods)for(const t of length>9?[.25,.5,.75,1]:[1]){
   const py=lerp(y[a],y[b],t),pz=lerp(z[a],z[b],t),[deep,ny,nz]=wall.depth(py,pz),into=deep+lerp(size[a],size[b],t)-bow*4*t*(1-t)
   const ka=(1-t)*give[a],kb=t*give[b],sum=ka*(1-t)+kb*t
   if(!sum)continue
   if(into>0){
    const move=min(into,4)/sum
    y[a]+=ny*move*ka;z[a]+=nz*move*ka
    y[b]+=ny*move*kb;z[b]+=nz*move*kb
   }
  }
 }
}
