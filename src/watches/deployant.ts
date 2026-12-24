import * as T from 'three'
import {BandPath} from './links.ts'
import {fold} from './clasp.ts'
import type {ClaspSpace,Piece} from './clasp.ts'

// The folding clasp of a leather strap. The strap runs through a buckle with a prong as usual,
// but that buckle sits on a blade. In a double fold two blades fold onto a plate that lies against
// the wrist, one for each half of the strap. In a single fold the blade of the buckle folds onto
// one long blade. Open, it is a closed loop with 5 to 8 cm more room, and the strap keeps its length. S counts from the middle of the band toward 6 o'clock, as for every clasp.

const {abs,sqrt,max,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils

export interface Deployant {
 /** Finish of the parts that shine, and of the sunken faces between them. */
 metal:T.Material
 matt:T.Material
 folds:1|2
 /** Length of the plate that lies on the wrist. */
 length:number
 /** Buttons at both ends of the buckle's bar, squeezed to free its blade. Without them the blades snap in and are pulled open. */
 buttons:boolean
 /** Square buttons in a housing on the buckle's blade, this far from its bar, in place of round ones on the bar. */
 housing?:number
 /** Wings of a cross on each rail of the plate, as Vacheron has them. */
 cross?:boolean
}

/** Bars of the buckle and of the 12 o'clock half, side by side over the middle of the plate. */
const BUCKLE=-5,STRAP=-8.2,MIDDLE=(BUCKLE+STRAP)/2
/** Heights below the middle of the leather's inner face. */
const GAP=.12,BLADE=.62,PLATE=.98
/** How much further from the wrist the strap lies where the steel is under it. */
export const deployantLift=GAP+BLADE+PLATE+.05

/** The same path, moved away from the wrist near its end. */
export function lifted(path:BandPath,lift:number){
 const n=140,{length}=path
 return new BandPath(new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>{
  const s=length*i/n,{y,z}=path.above(s,lift*smoothstep(s,length-48,length-27))
  return new T.Vector3(0,y,z)
 })))
}

const mirrored=(piece:Piece,tile:Parameters<Piece['tile']>[0])=>{
 const {x:[from,to]}=tile,minus=(e:typeof from)=>typeof e==='number'?-e:(s:number)=>-e(s)
 piece.tile(tile)
 piece.tile({...tile,x:[minus(to),minus(from)]})
}

export function foldingPlate(space:ClaspSpace,{metal,matt,folds,length,buttons,housing,cross=false}:Deployant){
 const under=space.low-GAP,seam=under-BLADE,floor=seam-PLATE,double=folds===2,half=length/2,w=space.width/2
 const ends=double?[MIDDLE-half,MIDDLE+half]:[STRAP+length],pins=[STRAP,...ends,BUCKLE],fore=ends[ends.length-1]
 // `fold` counts heights from the inner face of the links.
 fold(space,...pins.map((s,i):[number,number]=>[s,(i%(pins.length-1)?seam-.35:0)-space.low]))

 const outer=w*.62,inner=w*.36
 if(double){
  const plate=space.piece('clasp-base',6,MIDDLE,seam),wing=w*.94
  const flare=(s:number)=>lerp(outer,wing,smoothstep(half*.62-abs(s-MIDDLE),0,half*.5))
  mirrored(plate,{x:[inner,outer],s:[ends[0]-1,ends[1]+1],top:seam-.05,low:floor,face:metal,bevel:.16})
  // Sunken shoulders carry the arms of the cross.
  mirrored(plate,{x:[outer-.1,flare],s:[MIDDLE-half*.62,MIDDLE+half*.62],top:seam-.3,low:floor,face:matt,edge:metal,bevel:.12})
  if(cross)mirrored(plate,{x:[inner,wing+.04],s:[x=>MIDDLE-lerp(.7,2.5,(abs(x)-inner)/(wing-inner)),x=>MIDDLE+lerp(.7,2.5,(abs(x)-inner)/(wing-inner))],top:seam-.01,low:floor+.1,face:metal,bevel:.1})
  // The bar in the middle is what the blades hook onto.
  plate.tile({x:[-inner-.1,inner+.1],s:[MIDDLE-.8,MIDDLE+.8],top:seam-.12,low:floor+.15,face:metal,bevel:.15})
  for(const s of ends)axle(plate,metal,s,seam-.35,outer,.5)
  plate.done()
 }else{
  // The long blade starts from the bar in the 12 o'clock half and has the hinge at its other end.
  const plate=space.piece('clasp-blade',12,STRAP,0)
  mirrored(plate,{x:[inner,outer],s:[STRAP-1,fore+1],top:seam-.05,low:floor,face:metal,bevel:.16})
  for(const [s0,s1] of [[STRAP-1,STRAP+2.4],[fore-2.4,fore+1]] as const)plate.tile({x:[-inner-.1,inner+.1],s:[s0,s1],top:seam-.05,low:floor,face:metal,bevel:.16})
  plate.tile({x:[-w*.4,w*.4],s:[STRAP-.95,STRAP+.95],top:-.2,low:seam-.1,face:metal,bevel:.3})
  axle(plate,metal,STRAP,0,w-.1,.7)
  axle(plate,metal,fore,seam-.35,outer,.5)
  plate.done()
 }

 for(const [bar,end,side] of [...double?[[STRAP,ends[0],12] as const]:[],[BUCKLE,fore,6] as const]){
  // Its origin is the bar in the strap. It is wide at both ends and has a long eye.
  const blade=space.piece('clasp-blade',side,bar,0),toward=Math.sign(end-bar),run=abs(end-bar)
  const along=(s:number)=>(s-bar)*toward/run,wide=w*.5
  const flank=(s:number)=>wide*(1-.17*Math.sin(pi*max(0,Math.min(1,along(s)))))
  const eye=(s:number)=>w*.24*sqrt(max(0,1-((along(s)-.52)/.36)**2))
  const from=Math.min(bar-toward*.9,end),to=Math.max(bar-toward*.9,end)
  mirrored(blade,{x:[eye,flank],s:[from,to],top:under,low:seam,face:metal,bevel:.12})
  // A knuckle rises from its end to the bar.
  blade.tile({x:[-wide*.8,wide*.8],s:[bar-.95,bar+.95],top:side===12?-.2:.3,low:seam+.05,face:metal,bevel:.3})
  axle(blade,metal,bar,0,side===12?w-.1:w+1.2,side===12?.7:.95)
  if(housing!==undefined&&side===6){
   blade.tile({x:[-w*.92,w*.92],s:[bar+housing-2.6,bar+housing+2.6],top:under+.05,low:seam-.05,face:metal,bevel:.15})
   blade.pushers(bar+housing,under-.3,w+.75,[1.5,3.4,1.5],metal)
  }else if(buttons&&side===6)blade.buttons(bar,0,w+1.55,1.15,.95,metal)
  blade.done()
 }
}

function axle(piece:Piece,material:T.Material,s:number,h:number,half:number,radius:number){
 const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,half*2,20).rotateZ(pi/2),material)
 mesh.castShadow=mesh.receiveShadow=true
 piece.mount(s,h).add(mesh)
}

/** Vacheron's buckle is the half of a Maltese cross that points to 6 o'clock. */
export const malteseFrame={reach:2.1,shape(inner:number){
 const outer=inner+1.75,near=-5.9,shape=new T.Shape(),hole=new T.Path()
 shape.moveTo(-outer+.5,near)
 shape.quadraticCurveTo(-outer+.35,.4,-outer-.15,5.3)
 shape.quadraticCurveTo(-inner*.52,3.7,-1.25,3.75)
 shape.lineTo(-3.5,8)
 shape.quadraticCurveTo(0,6.7,3.5,8)
 shape.lineTo(1.25,3.75)
 shape.quadraticCurveTo(inner*.52,3.7,outer+.15,5.3)
 shape.quadraticCurveTo(outer-.35,.4,outer-.5,near)
 shape.closePath()
 hole.moveTo(-inner,near+.9);hole.lineTo(-inner,1);hole.lineTo(inner,1);hole.lineTo(inner,near+.9);hole.closePath()
 shape.holes.push(hole)
 return shape
}}
