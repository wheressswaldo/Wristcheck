import * as T from 'three'

/**
 * Add a band that can be refitted. The case does not depend on the wrist, so a
 * new wrist size only replaces the bracelet.
 */
export function fitBand(root:T.Object3D,a:number,b:number,build:(band:T.Group,a:number,b:number)=>void){
 const band=new T.Group()
 band.name='band'
 root.add(band)
 root.userData.refit=(a:number,b:number)=>{
  band.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  band.clear()
  build(band,a,b)
 }
 build(band,a,b)
}

const {sin,cos,PI:pi,abs,max,min,hypot,atan2}=Math

// Fits a single pure convex oval from the lug attachment point (0, startY, startZ)
// smoothly around the wrist (a, b) to the underside clasp, with no straight ramp or inward pinch.
// The clearance runs from the skin to the middle of the band.
export function wristCurve(a:number,b:number,startY:number,startZ:number,clearance=1.5){
 const ry=a+clearance, rz=b+clearance
 const Ry=Math.max(ry,startY+2.5)
 const c=Math.sqrt(Math.max(.04,1-(startY/Ry)**2))
 const dz=Math.max(0,(startZ+b-rz*c)/(1+c))
 const cz=-b+dz, Rz=rz+dz
 const theta0=atan2(startY/Ry,(startZ-cz)/Rz)
 const pts:T.Vector3[]=[]
 const steps=120
 for(let j=0;j<=steps;j++){
  const t=theta0+(pi-theta0)*j/steps
  const y=Ry*sin(t),z=cz+Rz*cos(t)+b
  // Rest on the wrist. Blend over a few percent of its radius, so no link kinks.
  const k=hypot(y/ry,z/rz),blend=max(0,1-abs(k-1)/.08)**2*.02
  const out=(max(k,1)+blend)/k
  pts.push(new T.Vector3(0,y*out,z*out-b))
 }
 return new T.CatmullRomCurve3(pts)
}

// Follow the visible top of an integrated bracelet. A short lead follows
// the case slope, then the curve meets the wrist ellipse at its tangent.
export function integratedCurve(a:number,b:number,y:number,z:number,depth:number,slope:number){
 const ry=a+depth+.18, rz=b+depth+.18
 const start=new T.Vector3(0,y,z)
 // A shorter lead keeps the first few links closer to a small wrist.
 const lead=T.MathUtils.clamp((ry-y)*.36,3.5,6.5)
 const control=new T.Vector3(0,y+lead,z-lead*(slope+.14*T.MathUtils.smoothstep(y/ry,.5,.84)))
 const x=control.y/ry, h=(control.z+b)/rz
 const join=atan2(x,h)+Math.acos(min(1,1/hypot(x,h)))
 const point=(t:number)=>new T.Vector3(0,ry*sin(t),rz*cos(t)-b)
 const bend=new T.QuadraticBezierCurve3(start,control,point(join))
 const points=bend.getPoints(30)
 for(let i=1;i<=90;i++)points.push(point(join+(pi-join)*i/90))
 return new T.CatmullRomCurve3(points)
}
