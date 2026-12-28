export const defaultWristCm=(female:boolean)=>(female?6:6.75)*2.54

export function radii(cm:number){
 const ratio=.72
 const a=cm*10/(Math.PI*(3*(1+ratio)-Math.sqrt((3+ratio)*(1+3*ratio))))
 return {a,b:a*ratio}
}
