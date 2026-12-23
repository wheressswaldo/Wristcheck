export type Level='pass'|'doubt'|'fail'
export interface Finding {check:string;level:Level;text:string;value?:number}

/** Collects what the checks find. A doubt needs a look, a failure needs a fix. */
export class Report {
 readonly findings:Finding[]=[]
 get failed(){return this.findings.some(f=>f.level==='fail')}
 add(check:string,level:Level,text:string,value?:number){this.findings.push({check,level,text,value})}
 fail(check:string,text:string){this.add(check,'fail',text)}
 doubt(check:string,text:string){this.add(check,'doubt',text)}
 /** Something that should be small. Above the first limit it is doubtful, above the second wrong. */
 above(check:string,value:number,[doubt,fail]:[number,number],text:string){
  this.add(check,value>fail?'fail':value>doubt?'doubt':'pass',text,value)
 }
 /** A size against its target. Within the tolerance it passes, beyond twice that it is wrong. */
 measure(check:string,value:number,target:number,tolerance:number,text:string){
  this.above(check,Math.abs(value-target),[tolerance,2*tolerance],text)
 }
}
