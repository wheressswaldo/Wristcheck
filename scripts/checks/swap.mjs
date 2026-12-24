// Takes a watch off and puts it on again without drawing anything, for tests/swap.mjs and validate-watch.mjs.

/** The fastest rise of a link in mm/s, how far the watch may fall behind the hand in mm, and for how many seconds the hands may slow down for it. */
export const MOST=700,BEHIND=40,SLOW=2
/** What went wrong in a result of `measure`, or nothing. A number that is not one counts as wrong. */
export function fault({off,on,behind,slow,lost}){
 const rise=Math.max(off,on)
 if(lost)return `The hand that changes the watch is missing from ${lost} pictures`
 if(!(behind<=BEHIND))return `The watch is left ${behind.toFixed(0)} mm behind the hand that carries it`
 if(!(slow<=SLOW))return `The watch gets caught, and holds the hands up for ${slow.toFixed(1)} s`
 if(!(rise<=MOST))return `The band rises at ${rise.toFixed(0)} mm/s while the watch is changed, and ${MOST} is the most that hands and gravity can do`
}

/** The fastest rise of a link in mm/s, off and on, how far in mm the watch falls behind, for how many seconds of the animation that holds the hands up, and in how many pictures the right hand is `lost`: hidden, nowhere, or away from the watch it carries. The next watch takes `wait` milliseconds to load. Steps the clock itself and draws nothing. */
export async function measure([id,speed,cm,wait=0]){
 const {viewer}=window.wristcheck,frame=1000/60,real=performance.now
 const load=path=>import(path),[{buildWatch},{radii},{WATCHES},swap]=await Promise.all(['watches/index','fit','catalog','swap'].map(f=>load(`/src/${f}.ts`)))
 const {a,b}=radii(cm),next=async()=>(await new Promise(r=>setTimeout(r,wait)),{watch:await buildWatch(id,a,b),entry:WATCHES.find(w=>w.id===id)})
 await window.wristcheck.show(id,cm)
 viewer.pause()
 swap.setSwapSpeed(speed)
 const done=swap.swapWatch(viewer,next,{tone:'#d6a07e',hair:0,outfit:null,cm})
 while(!viewer.drive)await new Promise(r=>setTimeout(r,10))
 const drive=viewer.drive,most={off:0,on:0,behind:0,slow:0,lost:0}
 let now=performance.now(),before=null,over=false
 performance.now=()=>now
 void done.then(()=>{over=true})
 try{
  while(!over){
   now+=frame
   const {roll,tilt,pinion}=drive.pose(now)
   if(viewer.drive){
    viewer.place(roll,tilt,pinion)
    viewer.scene.updateMatrixWorld()
    drive.settle()
   }
   if(!viewer.drive||drive.loading){
    before=null
    await new Promise(r=>setTimeout(r))
    continue
   }
   if(drive.wearing.pace<.5)most.slow+=frame/1000*speed
   const {rig,score,hand:{arm}}=drive.wearing,tip=arm.joints.get('index-finger-tip')
   arm.updateWorldMatrix(true,true)
   const space=rig.watch.parent.matrixWorld,middle=rig.watch.position.clone().applyMatrix4(space)
   const heights=[middle.y,...rig.plates.slice(rig.case.length).map(p=>p.middle.clone().applyMatrix4(space).y)],way=drive.direction>0?'off':'on'
   // A bone without a place takes the whole hand out of the picture.
   const placed=[...arm.joints.values()].every(j=>j.matrixWorld.elements.every(Number.isFinite)),held=drive.time<score.take[1]||middle.distanceTo(middle.clone().setFromMatrixPosition(tip.matrixWorld))<60
   if(!arm.visible||!placed||!held)most.lost++
   if(before){
    const [own,...rises]=heights.map((y,i)=>(y-before[i])*1000/frame/speed)
    for(const rise of rises)most[way]=Math.max(most[way],Math.min(rise,rise-own))
   }
   before=heights
   if(drive.time>score.slide[0])most.behind=Math.max(most.behind,drive.wearing.aim(drive.time,drive.direction<0).position.distanceTo(rig.watch.position))
  }
 }finally{performance.now=real}
 return most
}
