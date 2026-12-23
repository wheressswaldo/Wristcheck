// Takes a watch off and puts it on again without drawing anything, for tests/swap.mjs and validate-watch.mjs.

/** The fastest rise of a link in mm/s, how far the watch may fall behind the hand in mm, and for how many seconds the hands may slow down for it. */
export const MOST=700,BEHIND=40,SLOW=2

/** The fastest rise of a link in mm/s, off and on, how far in mm the watch falls behind, and for how many seconds of the animation that holds the hands up. Steps the clock itself and draws nothing. */
export async function measure([id,speed,cm]){
 const {viewer}=window.wristcheck,frame=1000/60,real=performance.now
 const load=path=>import(path),[{buildWatch},{radii},{WATCHES},swap]=await Promise.all(['watches/index','fit','catalog','swap'].map(f=>load(`/src/${f}.ts`)))
 const {a,b}=radii(cm),next=async()=>({watch:await buildWatch(id,a,b),entry:WATCHES.find(w=>w.id===id)})
 await window.wristcheck.show(id,cm)
 viewer.pause()
 swap.setSwapSpeed(speed)
 const done=swap.swapWatch(viewer,next,{tone:'#d6a07e',hair:0,outfit:null,cm})
 while(!viewer.drive)await new Promise(r=>setTimeout(r,10))
 const drive=viewer.drive,most={off:0,on:0,behind:0,slow:0}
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
   const {rig,score}=drive.wearing,space=rig.watch.parent.matrixWorld,middle=rig.watch.position.clone().applyMatrix4(space)
   const heights=[middle.y,...rig.plates.slice(rig.case.length).map(p=>p.middle.clone().applyMatrix4(space).y)],way=drive.direction>0?'off':'on'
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
