// Takes a watch off and puts it on again without drawing anything, for tests/swap.mjs and validate-watch.mjs.

/** The fastest rise of a link in mm/s, how far the watch may fall behind the hand in mm, and for how many seconds the hands may slow down for it. */
export const MOST=700,BEHIND=40,SLOW=.25
/** How far a wrist bends to a side in degrees, and the fastest that the hand which changes the watch may go, in mm/s. */
export const SIDEWAYS=30,DASH=1300
/** Largest jump in the case's turn rate between pictures, in degrees per second. */
export const TWITCH=240
/** How far the band may sink into the wrist that wears it, in mm. */
export const DEEP=4
/** How high above the middle of the watch an open strap may stand while hanging free, in mm. */
export const HIGH=55
/** How much the right hand must still point upward toward the clasp while working it (cosine from vertical). */
export const UP=.1
/** How far the skin of a fingertip may be from the place it holds, in mm, and the least share of the work on the clasp during which thumb and index finger both hold something. */
export const LOOSE=1.5,HELD=.6
/** How far a part of the clasp may come away from the link that it hangs on, in mm. */
export const APART=1.5
/** The least width of the folding blades of a butterfly clasp, as a share of the width of the bracelet. Narrower, and the open bracelet seems to have a gap. */
export const NARROW=.5
/** How far two links may come apart right through, from the face to the back, in mm beyond what they have when worn. Further, and the wrist shows between them. */
export const PARTED=.5
/** How far the middle of a fingertip may be from the middle of the button that it presses, along the band, in mm. Further off, only its edge touches. */
export const BESIDE=5.5
/** The tightest bend of a leather strap, as a radius in mm, and how far its tail may cut into the half under it, in mm. */
export const TIGHT=8,CUT=.6
/** How far the tail of a leather strap may bend away from the wrist between buckle and tip, in radians. A loose end that rests on the wrist reaches .8, and one that stands out stiffly 1. */
export const KICK=.85
/** The most that the speed of the end of a hanging band may change within a twentieth of a second when the fingers bring it to its place, in mm/s. Anything more looks like a jerk. */
export const SNATCH=380
/** How far the 6 o'clock end of the folding blades may come from its worn place while the clasp is worked, in mm. Further, and that half of the bracelet stands up off the wrist. */
export const RAISED=20
/** How far the open end of the folding blades on the 6 o'clock side may be from the nearest part that stays on that half, seen from the side, in mm. */
export const HOLE=3
/** What went wrong in a result of `measure`, or nothing. A number that is not one counts as wrong. */
export function fault({off,on,behind,slow,lost,bent,dash,inside,high=0,up=1,through=0,twist=0,sunk=0,gap=0,held=1,apart=0,beside=0,bend=99,cut=0,kick=0,snatch=0,blade=1,parted=0,raised=0,hole=0}){
 const rise=Math.max(off,on)
 if(lost)return `The hand that changes the watch is missing from ${lost} pictures`
 if(!(sunk<=0))return `The safety catch opens ${sunk.toFixed(0)} mm into the wrist instead of away from it`
 if(!(gap<=LOOSE))return `A fingertip is ${gap.toFixed(1)} mm away from what it should hold`
 if(!(apart<=APART))return `The clasp comes ${apart.toFixed(1)} mm away from the link that it hangs on`
 if(!(blade>=NARROW))return `The folding blades are ${Math.round(blade*100)}% as wide as the bracelet, so it seems to have a gap when it opens`
 if(!(raised<=RAISED))return `The 6 o'clock half stands ${raised.toFixed(0)} mm off the wrist while the clasp is worked. The folding blades are probably too long`
 if(!(hole<=HOLE))return `The open clasp has a gap of ${hole.toFixed(0)} mm between its folding blades and the 6 o'clock half`
 if(!(parted<=PARTED))return `Two links come ${parted.toFixed(1)} mm apart, so the bracelet seems to have a gap`
 if(!(beside<=BESIDE))return `A fingertip lies ${beside.toFixed(1)} mm beside the button that it should press`
 if(!(held>=HELD))return `Thumb and index finger hold the clasp only ${Math.round(held*100)}% of the time that they work on it`
 if(!(bend>=TIGHT))return `The strap folds to a radius of ${bend.toFixed(1)} mm, and leather does not bend tighter than ${TIGHT}`
 if(!(kick<=KICK))return `The tail of the strap bends ${(kick*180/Math.PI).toFixed(0)} degrees away from the wrist and stands out stiffly`
 if(!(cut<=CUT))return `The tail of the strap cuts ${cut.toFixed(1)} mm into the half under it`
 if(!(through<=0))return `Skin breaks through the face by ${through.toFixed(1)} mm during the slide`
 if(!(twist<=TWITCH))return `The case changes its turn rate by ${twist.toFixed(0)}°/s in one frame`
 if(!(behind<=BEHIND))return `The watch is left ${behind.toFixed(0)} mm behind the hand that carries it`
 if(!(slow<=SLOW))return `The watch gets caught, and holds the hands up for ${slow.toFixed(1)} s`
 if(!(bent<=SIDEWAYS))return `The wrist of the hand that changes the watch bends ${bent.toFixed(0)} degrees to a side, and ${SIDEWAYS} is the most a wrist can do`
 if(!(dash<=DASH))return `The hand that changes the watch jumps, at ${dash.toFixed(0)} mm/s`
 if(!(up>=UP))return `The hand that changes the watch twists upside down while working the clasp (${up.toFixed(2)})`
 if(!(inside<=DEEP))return `The band goes ${inside.toFixed(0)} mm through the wrist while it is opened or closed`
 if(!(high<=HIGH))return `The open strap stands ${high.toFixed(0)} mm above the watch instead of hanging`
 if(!(snatch<=SNATCH))return `The band jerks when the fingers take it: its end changes speed by ${snatch.toFixed(0)} mm/s in an instant, and ${SNATCH} is the most that looks calm`
 if(!(rise<=MOST))return `The band rises at ${rise.toFixed(0)} mm/s while the watch is changed, and ${MOST} is the most that hands and gravity can do`
}

/** The fastest rise of a link in mm/s, off and on, how far in mm the watch falls behind, for how many seconds of the animation that holds the hands up, and in how many pictures the right hand is `lost`: hidden, nowhere, or away from the watch it carries. `bent` is how many degrees its wrist bends to a side at most, and `dash` its highest speed in mm/s. `inside` is how deep in mm the band goes into the wrist while the watch is on it. The next watch takes `wait` milliseconds to load. `bend` is the tightest radius of a leather strap in mm, and `cut` how far its tail goes into the half under it. `snatch` is how suddenly the end of a hanging band changes speed in mm/s when the fingers take it. `gap` is how far a fingertip is from what it holds in mm, and `apart` is how far in mm a part of a butterfly clasp comes away from the link that it hangs on, `beside` how far a fingertip is from the middle of its button, and `held` the share of the work on the clasp during which both fingers hold something. A `female` hand can wear it. Steps the clock itself and draws nothing. */
export async function measure([id,speed,cm,wait=0,fps=60,female=false]){
 const {viewer}=window.wristchecker,frame=1000/fps,real=performance.now
 const load=path=>import(path),[{buildWatch},{radii},{WATCHES},swap,arms]=await Promise.all(['watches/index','fit','catalog','swap','arm/index'].map(f=>load(`/src/${f}.ts`)))
 const {a,b}=radii(cm),next=async()=>(await new Promise(r=>setTimeout(r,wait)),{watch:await buildWatch(id,a,b),entry:WATCHES.find(w=>w.id===id)}),look={tone:'#d6a07e',hair:0,outfit:null,cm,female}
 await window.wristchecker.show(id,cm)
 if(female){
  await arms.loadArm(look)
  viewer.show({arm:arms.buildArm({...look,pose:0}),...await next()})
 }
 viewer.pause()
 swap.setSwapSpeed(speed)
 const done=swap.swapWatch(viewer,next,look)
 while(!viewer.drive)await new Promise(r=>setTimeout(r,10))
 const drive=viewer.drive,most={off:0,on:0,behind:0,slow:0,lost:0,bent:0,dash:0,inside:0,high:0,up:1,through:0,twist:0,sunk:0,gap:0,held:1,apart:0,beside:0,bend:99,cut:0,kick:0,snatch:0,blade:1,parted:0,raised:0,hole:0}
 const watched=new WeakSet(),opened=new WeakSet()
 const grip={frames:0,held:0}
 // From a point in the room to the drawn skin of a fingertip.
 const tips=new Map(),skin=viewer.mount.position.clone(),from=(arm,finger,point)=>{
  const mesh=arm.getObjectByProperty('isSkinnedMesh',true),{position,skinIndex,skinWeight}=mesh.geometry.attributes
  if(!tips.has(finger)){
   const heaviest=i=>[0,1,2,3].reduce((a,b)=>skinWeight.getComponent(i,b)>skinWeight.getComponent(i,a)?b:a)
   tips.set(finger,Array.from({length:position.count},(_,i)=>i).filter(i=>{
    const {name}=mesh.skeleton.bones[skinIndex.getComponent(i,heaviest(i))]
    return name.startsWith(finger)&&/distal|tip/.test(name)
   }))
  }
  return Math.min(...tips.get(finger).map(i=>mesh.applyBoneTransform(i,skin.fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld).distanceTo(point)))
 }
 // Where a part of the clasp meets the last link of its own half, on both sides of the band: two points that belong together.
 const spare=viewer.mount.position.clone(),place=(mesh,i)=>{
  const p=spare.clone().fromBufferAttribute(mesh.geometry.attributes.position,i)
  return (mesh.isSkinnedMesh?mesh.applyBoneTransform(i,p):p).applyMatrix4(mesh.matrixWorld)
 }
 const meshes=rig=>{
  const out=[]
  rig.watch.traverse(o=>{if(o.isMesh)out.push(o)})
  return out
 }
 const seams=rig=>rig.halves.flatMap(half=>{
  const points=(roots,use=()=>true)=>{
   const out=[]
   for(const root of roots)root.traverse(mesh=>{
    const {position}=mesh.geometry?.attributes??{}
    for(let i=0;i<(position?.count??0);i++)if(use(mesh,i))out.push({mesh,i,at:place(mesh,i)})
   })
   return out
  }
  const station=(mesh,i)=>mesh.geometry.attributes.station?.getX(i)??-1,all=points([half.group]),end=Math.max(...all.map(({mesh,i})=>station(mesh,i)))
  const links=all.filter(({mesh,i})=>station(mesh,i)>end-.5),parts=points(rig.rides.filter(r=>r.half===half&&/^clasp-(cover|link|lock)$/.test(r.piece.name)).map(r=>r.piece))
  if(!parts.length)return []
  const own=p=>rig.watch.worldToLocal(p.clone()).x
  return [-1,1].flatMap(side=>{
   let best=null
   const near=parts.filter(({at})=>own(at)*side>1)
   for(const a of links)if(own(a.at)*side>1)for(const b of near){
    const far=a.at.distanceTo(b.at)
    if(!best||far<best.far)best={a,b,far}
   }
   if(!best||best.far>=1)return []
   // The next watch is built the same way, so its meshes come in the same order.
   const order=meshes(rig),{a,b,far}=best,[ka,kb]=[order.indexOf(a.mesh),order.indexOf(b.mesh)]
   return [now=>place(meshes(now)[ka],a.i).distanceTo(place(meshes(now)[kb],b.i))-far]
  })
 })
 // How far the middle of a fingertip is from the middle of its button, along the band.
 const beside=(rig,arm,finger)=>{
  const mesh=arm.getObjectByProperty('isSkinnedMesh',true),list=tips.get(finger),button=rig.pushers.find(p=>p.side===(finger==='index'?1:-1)).mesh
  const mean=spare.clone().set(0,0,0)
  for(const i of list)mean.add(place(mesh,i))
  const own=p=>button.parent.worldToLocal(p)
  return Math.abs(own(mean.divideScalar(list.length)).y-own(button.getWorldPosition(spare.clone())).y)
 }
 // Where one link along the edge of a bracelet ends and the next begins: how far they are apart from face to back, beyond what they have when worn.
 const links=rig=>rig.halves.flatMap(half=>{
  if(rig.opens||rig.kind==='deployant'||rig.kind==='coil')return []
  const found=new Map()
  half.group.traverse(mesh=>{
   const {station}=mesh.geometry?.attributes??{}
   for(let i=0;i<(station?.count??0);i++){
    const s=station.getX(i).toFixed(2),p=rig.watch.worldToLocal(place(mesh,i))
    found.has(s)||found.set(s,[])
    found.get(s).push({mesh,i,p})
   }
  })
  const order=meshes(rig),out=[],most=(list,of)=>list.reduce((m,v)=>Math.max(m,of(v)),-Infinity),least=(list,of)=>-most(list,v=>-of(v)),width=most([...found.values()].flat(),v=>v.p.x)
  for(const side of [-1,1]){
   // The links that run along this edge, one after another from the lugs.
   const row=[...found].map(([s,list])=>[+s,list.filter(v=>v.p.x*side>width*.6)]).filter(([,list])=>list.length).sort((a,b)=>a[0]-b[0]).map(([,list])=>list)
   const mean=list=>list.reduce((sum,v)=>sum.add(v.p),spare.clone().set(0,0,0)).divideScalar(list.length)
   for(let k=1;k<row.length;k++){
    const A=row[k-1],B=row[k],t=mean(B).sub(mean(A)).normalize(),along=v=>v.p.dot(t)
    const last=most(A,along),first=least(B,along)
    if(first-last>1)continue
    const front=A.filter(v=>along(v)>last-.6),back=B.filter(v=>along(v)<first+.6),start=least(A,along),tail=A.filter(v=>along(v)<start+.6)
    const pairs=front.map(a=>{
     const b=back.reduce((best,v)=>v.p.distanceTo(a.p)<best.p.distanceTo(a.p)?v:best)
     return b.p.distanceTo(a.p)<1?[a,b]:null
    }).filter(Boolean)
    if(!pairs.length)continue
    const ref=v=>[order.indexOf(v.mesh),v.i],A0=tail.map(ref),A1=front.map(ref),P=pairs.map(([a,b])=>[ref(a),ref(b)])
    const gap=all=>{
     const at=([k,i])=>place(all[k],i),centre=list=>list.reduce((sum,r)=>sum.add(at(r)),spare.clone().set(0,0,0)).divideScalar(list.length)
     const axis=centre(A1).sub(centre(A0)).normalize()
     return Math.min(...P.map(([a,b])=>at(b).sub(at(a)).dot(axis)))
    }
    const rest=Math.max(0,gap(order))
    out.push(now=>gap(meshes(now))-rest)
   }
  }
  return out
 })
 // From the last hinge of the blades to the nearest point of the links and clasp parts on its side, across the bracelet aside.
 const hole=rig=>{
  rig.watch.updateMatrixWorld(true)
  const end=rig.watch.worldToLocal(rig.knuckles.at(-1).getWorldPosition(spare.clone()))
  let near=Infinity
  for(const root of [rig.halves[1].group,...rig.rides.filter(r=>r.half===rig.halves[1]).map(r=>r.piece)])root.traverse(mesh=>{
   for(let i=0;i<(mesh.geometry?.attributes.position.count??0);i++){
    const p=rig.watch.worldToLocal(place(mesh,i))
    near=Math.min(near,Math.hypot(p.y-end.y,p.z-end.z))
   }
  })
  return near
 }
 let joints=null,seamed=null,ends=[]
 const widths=new Map(),drawn=(mesh,i)=>place(mesh,i)
 let now=performance.now(),before=null,at=null,over=false,rotation=null,turn=null
 performance.now=()=>now
 void done.then(()=>{over=true})
 try{
  while(!over){
   now+=frame
   const {roll,tilt,pinion,swing}=drive.pose(now)
   if(viewer.drive){
    viewer.place(roll,tilt,pinion,swing)
    viewer.scene.updateMatrixWorld()
    drive.settle()
   }
   if(!viewer.drive||drive.loading){
    before=at=rotation=turn=null
    await new Promise(r=>setTimeout(r))
    continue
   }
   if(drive.wearing.pace<.5)most.slow+=frame/1000*speed
   const {rig,score,hand:{arm}}=drive.wearing
   // Under a cover, the far hinge of the blades stays by its place while the clasp is opened and closed.
   if(rig.cover&&rig.knuckles.length&&!watched.has(rig)){
    watched.add(rig)
    const update=rig.update.bind(rig)
    rig.update=(clasp,room)=>{
     update(clasp,room)
     // Once the clasp is open, something on the 6 o'clock half still reaches the end of the blades.
     if(clasp.closed<=0&&clasp.lift>=1&&!opened.has(rig)){
      opened.add(rig)
      most.hole=Math.max(most.hole,hole(rig))
     }
     if(!(clasp.closed>0&&clasp.closed<1||clasp.lift>0&&clasp.lift<1)||clasp.closed>=1)return
     const pin=rig.pins.at(-1),node=rig.hinges.at(-1)
     most.raised=Math.max(most.raised,Math.hypot(pin.y-rig.drape.y[node],pin.z-rig.drape.z[node]))
    }
   }
   // The first watch is still closed in the first picture.
   joints??=rig.kind==='butterfly'?seams(rig):[]
   for(const far of joints)most.apart=Math.max(most.apart,far(rig))
   seamed??=links(rig)
   for(const far of seamed)most.parted=Math.max(most.parted,far(rig))
   if(rig.kind==='butterfly'){
    // Against the widest of the links that lead up to the clasp.
    widths.has(rig)||rig.watch.updateMatrixWorld(true)
    widths.has(rig)||widths.set(rig,Math.max(...rig.halves.flatMap(half=>{
     const out=[0]
     half.group.traverse(mesh=>{
      const {position,station}=mesh.geometry?.attributes??{}
      for(let i=0;i<(station?.count??0);i++)if(station.getX(i)>half.links-6)out.push(2*Math.abs(rig.watch.worldToLocal(drawn(mesh,i)).x))
     })
     return out
    })))
    for(const {mesh} of rig.blades)most.blade=Math.min(most.blade,mesh.geometry.parameters.width/widths.get(rig))
   }
   const tip=arm.joints.get('index-finger-tip')
   // Compare successive rotations relative to the arm, including reversals.
   const q=rig.watch.quaternion
   if(rotation){
    const step=q.clone().multiply(rotation.invert())
    if(turn)most.twist=Math.max(most.twist,step.angleTo(turn)*180/Math.PI*fps/speed)
    turn=step
   }
   rotation=q.clone()
   arm.updateWorldMatrix(true,true)
   const space=rig.watch.parent.matrixWorld,middle=rig.watch.position.clone().applyMatrix4(space)
   const heights=[middle.y,...rig.plates.slice(rig.case.length).map(p=>p.middle.clone().applyMatrix4(space).y)],way=drive.direction>0?'off':'on'
   // A bone without a place takes the whole hand out of the picture.
   const placed=[...arm.joints.values()].every(j=>j.matrixWorld.elements.every(Number.isFinite)),held=drive.time<score.take[1]||middle.distanceTo(middle.clone().setFromMatrixPosition(tip.matrixWorld))<60
   if(!arm.visible||!placed||!held)most.lost++
   // Bones have X along them and Z out of the back of the hand.
   const wrist=arm.joints.get('wrist'),{x,y,z,w}=wrist.userData.rest.clone().invert().multiply(wrist.quaternion),place=middle.clone().setFromMatrixPosition(wrist.matrixWorld)
   most.bent=Math.max(most.bent,Math.abs(Math.atan2(2*(x*y+w*z),1-2*(y*y+z*z)))*180/Math.PI)
   if(drive.time>=score.come[1]&&drive.time<score.take[0]){
    const e=wrist.matrixWorld.elements
    most.up=Math.min(most.up,e[1]/Math.hypot(e[0],e[1],e[2]))
   }
   // The skin as it is drawn, against the places that the fingers hold. A spring is taken by its case.
   if(rig.kind!=='coil'&&drive.time>=score.come[1]&&drive.time<score.take[0]-.2){
    const {touching}=drive.wearing
    arm.updateMatrixWorld(true)
    grip.frames++
    if(['thumb','index'].every(f=>touching.some(c=>c.finger===f)))grip.held++
    for(const {finger,point} of touching)most.gap=Math.max(most.gap,from(arm,finger,point.clone().applyMatrix4(space)))
    // A cover turns on its hinge once it opens, away from the fingers, so there it counts while they press.
    if(rig.buttons&&(rig.plated||drive.time>=score.over[1]&&drive.time<drive.wearing.from+.1))for(const {finger} of touching)most.beside=Math.max(most.beside,beside(rig,arm,finger))
   }
   // Beyond the bar at the lugs, on which they turn, straps bend in wide curves, and the tail stays on the outside of the half that it lies on.
   if((rig.kind==='buckle'||rig.kind==='deployant')&&!rig.tuck&&drive.time>score.come[1]){
    const ways=rig.halves,[twelve,six]=ways.map(half=>half.bones.map(b=>[half.side*b.position.y,b.position.z]))
    for(const [k,line] of [twelve,six].entries())for(let i=12;i<line.length;i+=2){
     // A molded strap can start with a corner that never bends.
     if(i<20&&Math.abs(ways[k].rest[8]-ways[k].rest[0])>.6)continue
     const way=([a,b],[c,d])=>Math.atan2(d-b,c-a),raw=way(line[i-1],line[i])-way(line[i-8],line[i-7]),turn=Math.abs(raw-2*Math.PI*Math.round(raw/(2*Math.PI)))
     most.bend=Math.min(most.bend,7/Math.max(.01,turn))
    }
    const bar=ways[1].count+2,tip=six.length-1
    if(tip-bar>8){
     const way=i=>Math.atan2(six[i][1]-six[i-3][1],six[i][0]-six[i-3][0]),out=way(bar+3)-way(tip)
     most.kick=Math.max(most.kick,out-2*Math.PI*Math.round(out/(2*Math.PI)))
    }
    for(const [y,z] of six.slice(rig.halves[1].count+2)){
     let near=9,side=0
     for(let i=1;i<twelve.length-1;i++){
      // Along the 12 o'clock half the wrist is on the right.
      const [v,w]=twelve[i],far=Math.hypot(y-v,z-w),ay=twelve[i+1][0]-twelve[i-1][0],az=twelve[i+1][1]-twelve[i-1][1]
      // Beside an end of it there is nothing to cut.
      if(far<near){near=far;side=i>1&&i<twelve.length-2?((z-w)*ay-(y-v)*az)/Math.hypot(ay,az):0}
     }
     most.cut=Math.max(most.cut,-side)
    }
   }
   // An open safety catch stands up from the bracelet on its hinge.
   if(rig.latched&&drive.time>drive.wearing.from&&drive.time<score.take[0]){
    const catches=rig.watch.getObjectByName('clasp-lock').position,lip=rig.spot('catch').point
    most.sunk=Math.max(most.sunk,Math.hypot(catches.y,catches.z)-Math.hypot(lip.y,lip.z))
   }
   if(at)most.dash=Math.max(most.dash,place.distanceTo(at)*1000/frame/speed)
   at=place
   // The band as it is drawn, against the outline of the wrist that wears it.
   const {wall}=drive.wearing
   // Rim contacts can miss a finger passing through the middle of the dial.
   if(!rig.opens&&drive.time>score.slide[0]&&drive.time<score.slide[1]){
    const {points,count}=drive.wearing.other.skin,back=rig.watch.matrix.clone().invert(),p=middle.clone()
    const face=rig.case.at(-1),radius=.8*Math.max(...face.outline.map(v=>Math.abs(v.x)))
    for(let i=0;i<count;i++){
     p.fromArray(points,3*i).applyMatrix4(back)
     if(p.x*p.x+p.y*p.y<radius*radius)most.through=Math.max(most.through,p.z-face.high)
    }
   }
   // A spring bracelet stays around the hand throughout the slide.
   if(wall&&(drive.time<=score.slide[0]||rig.kind==='coil')){
    const back=rig.watch.matrix.clone().invert()
    for(const {middle} of rig.band){
     const {y,z}=middle.clone().applyMatrix4(back)
     most.inside=Math.max(most.inside,wall.depth(y,z)[0])
    }
   }
   // An open strap should hang under gravity rather than stand up above the watch (excluding fast downward exit lag).
   if(rig.opens&&drive.time>=score.back[1]+.1&&(drive.direction<0||drive.time<=score.out[0])){
    for(const {middle:at} of rig.band){
     const above=at.clone().applyMatrix4(space).y-middle.y
     if(above>most.high)most.high=above
    }
   }
   // The end of the 12 o'clock half against the case, from when the fingers have the hanging band.
   const since=drive.time-drive.wearing.from,end=rig.hinges[0]
   if(end!==undefined&&drive.direction<0&&since>.4&&since<1.1){
    ends.push([rig.drape.y[end],rig.drape.z[end]])
    const n=ends.length-1,k=Math.max(1,Math.round(.05*fps/speed)),pace=i=>[0,1].map(j=>(ends[i][j]-ends[i-1][j])*1000/frame/speed)
    if(n>k){
     const [a,b]=[pace(n),pace(n-k)]
     most.snatch=Math.max(most.snatch,Math.hypot(a[0]-b[0],a[1]-b[1]))
    }
   }else ends=[]
   if(before){
    const [own,...rises]=heights.map((y,i)=>(y-before[i])*1000/frame/speed)
    for(const rise of rises)most[way]=Math.max(most[way],Math.min(rise,rise-own))
   }
   before=heights
   if(drive.time>score.slide[0])most.behind=Math.max(most.behind,drive.wearing.aim(drive.time,drive.direction<0).position.distanceTo(rig.watch.position))
  }
 }finally{performance.now=real}
 if(grip.frames)most.held=grip.held/grip.frames
 return most
}
