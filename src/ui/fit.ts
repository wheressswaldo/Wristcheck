import {radii} from '../fit.ts'
import {$} from './dom.ts'
import type {WatchEntry} from '../catalog.ts'

/** How the length of the case compares with the flat width of the wrist. */
export function fitText(watch:WatchEntry,cm:number){
 const spare=radii(cm).a*2-watch.case[1],side=Math.floor(spare/2)
 if(spare<=-1)return `${Math.round(-spare)} mm wider than your wrist`
 return side?`Fits your wrist with ${side} mm to spare on each side`:'Fits your wrist edge to edge'
}

/** The wrist seen from the hand, with the watch on top, both to the same scale. */
export function drawFit(watch:WatchEntry,cm:number){
 const {a,b}=radii(cm),[,length,height]=watch.case,half=length/2
 // The top of the wrist is y = 0. Lug tips drop beside it, and the bezel is narrower than the case.
 const body=half*.8,bezel=half*.74,rim=-height*.68,drop=1.8
 const span=(reach:number,y:number,color:string)=>
  `<path d="M${-reach} ${y}H${reach}M${-reach} ${y-1.8}v3.6M${reach} ${y-1.8}v3.6" stroke="var(${color})" stroke-width=".5"/>`
 const text=(value:number,y:number,color:string)=>`<text y="${y}" fill="var(${color})">${Math.round(value)} mm</text>`
 // One frame for every wrist, so the drawing grows and shrinks with the tape. It holds the
 // widest wrist and the thickest case.
 const svg=$('#fit svg')
 svg.setAttribute('viewBox','-46 -30 92 92')
 svg.innerHTML=`
  <ellipse cy="${b}" rx="${a}" ry="${b}" fill="var(--sunk)"/>
  <ellipse cy="${b}" rx="${a+1.2}" ry="${b+1.2}" fill="none" stroke="var(--soft)" stroke-width="2.4"/>
  <path fill="var(--ink)" d="M${-half} ${drop}Q${-half*.97} ${rim*.75} ${-body} ${rim}H${body}Q${half*.97} ${rim*.75} ${half} ${drop}Q${half*.86} ${-height*.16} ${body*.8} 0H${-body*.8}Q${-half*.86} ${-height*.16} ${-half} ${drop}Z"/>
  <rect x="${-bezel}" y="${-height}" width="${bezel*2}" height="${height*.27}" rx="1" fill="var(--ink)"/>
  ${span(half,-height-4,'--mark')}${span(a,b,'--soft')}
  <g font-size="5" font-weight="600" text-anchor="middle">${text(length,-height-6.6,'--ink')}${text(a*2,b+6.4,'--soft')}</g>`
 $('#fit-text').textContent=fitText(watch,cm)
}
