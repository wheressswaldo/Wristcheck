import type {Group} from 'three'
import {mergeParts} from './merge.ts'
import type {WatchId} from '../catalog.ts'
import type {PrxDial} from './prx.ts'

type Build=(a:number,b:number)=>Group
const submariner=(date:boolean)=>async():Promise<Build>=>{
 const m=await import('./submariner.ts')
 return (a,b)=>m.submariner(a,b,date)
}
const gmt=(kind:'blnr'|'blro'|'chnr'|'grnr')=>async():Promise<Build>=>{
 const m=await import('./submariner.ts')
 return (a,b)=>m.gmtMaster(a,b,kind)
}
const datejust=(size:'36'|'41',smooth=false)=>async():Promise<Build>=>{
 const m=await import('./datejust.ts')
 return (a,b)=>m.datejust(a,b,size,smooth)
}
const dayDate=(size:'36'|'40')=>async():Promise<Build>=>{
 const m=await import('./datejust.ts')
 return (a,b)=>m.dayDate(a,b,size)
}
const daytona=(finish:'panda'|'black'|'iceBlue')=>async():Promise<Build>=>{
 const m=await import('./daytona.ts')
 return (a,b)=>m.daytona(a,b,finish)
}
const prx=(variant:'35'|'38'|'40'|'carbon',dial?:PrxDial)=>async():Promise<Build>=>{
 const m=await import('./prx.ts')
 return (a,b)=>m.prx(a,b,variant,dial)
}
const tank=(size:'small'|'large')=>async():Promise<Build>=>{
 const m=await import('./tank.ts')
 return (a,b)=>m.tank(a,b,size)
}
const santos=(size:'medium'|'large')=>async():Promise<Build>=>{
 const m=await import('./santos.ts')
 return (a,b)=>m.santos(a,b,size)
}
const blackBay=(size:'54'|'58')=>async():Promise<Build>=>{
 const m=await import('./blackbay.ts')
 return (a,b)=>m.blackbay(a,b,size)
}
const royalOak=(size:'37'|'41')=>async():Promise<Build>=>{
 const m=await import('./royaloak.ts')
 return (a,b)=>m.royaloak(a,b,size)
}
const grandSeiko=(variant:'snowflake'|'shunbun')=>async():Promise<Build>=>{
 const m=await import('./grandseiko.ts')
 return (a,b)=>m.grandseiko(a,b,variant)
}

// Each family loads on demand. A missing catalogue entry is a type error.
const watches:Record<WatchId,()=>Promise<Build>>={
 'rolex-submariner-date':submariner(true),
 'rolex-submariner':submariner(false),
 'rolex-datejust-36':datejust('36'),
 'rolex-datejust-41':datejust('41'),
 'rolex-datejust-36-smooth':datejust('36',true),
 'rolex-datejust-41-smooth':datejust('41',true),
 'rolex-day-date-36':dayDate('36'),
 'rolex-day-date-40':dayDate('40'),
 'rolex-gmt-batman':gmt('blnr'),
 'rolex-gmt-pepsi':gmt('blro'),
 'rolex-gmt-root-beer':gmt('chnr'),
 'rolex-gmt-bruce-wayne':gmt('grnr'),
 'rolex-daytona-panda':daytona('panda'),
 'rolex-daytona-black':daytona('black'),
 'rolex-daytona-ice-blue':daytona('iceBlue'),
 'tissot-prx-35-white':prx('35','white'),
 'tissot-prx-35-ice-blue':prx('35','iceBlue'),
 'tissot-prx-38':prx('38'),
 'tissot-prx-40-white':prx('40','white'),
 'tissot-prx-40-ice-blue':prx('40','iceBlue'),
 'tissot-prx-carbon':prx('carbon'),
 'cartier-tank-small':tank('small'),
 'cartier-tank-large':tank('large'),
 'cartier-santos-medium':santos('medium'),
 'cartier-santos-large':santos('large'),
 'omega-speedmaster':async()=>(await import('./speedmaster.ts')).speedmaster,
 'tudor-bb58':blackBay('58'),
 'tudor-bb54':blackBay('54'),
 'ap-royaloak-37':royalOak('37'),
 'ap-royaloak-41':royalOak('41'),
 'gs-snowflake':grandSeiko('snowflake'),
 'gs-shunbun':grandSeiko('shunbun'),
 'patek-calatrava-6119r':async()=>(await import('./calatrava.ts')).calatrava,
 'patek-nautilus-5711':async()=>(await import('./nautilus.ts')).nautilus
}

/** Fit a watch to another wrist. Only the band is rebuilt. */
export function refit(watch:Group,a:number,b:number){
 (watch.userData.refit as (a:number,b:number)=>void)(a,b)
}

/** Build a watch for a wrist whose cross section has half axes a and b. */
export async function buildWatch(id:WatchId,a:number,b:number){
 const build=await watches[id]()
 const watch=build(a,b)
 watch.name='watch'
 mergeParts(watch)
 return watch
}
