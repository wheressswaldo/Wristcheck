import {signature} from './dial-print.ts'

const {PI:pi}=Math

// Each side of the Cartier dial has a shared baseline. Shear the corner
// numerals toward the pinion while keeping their serifs on that baseline.
export function cartierRomans(c:CanvasRenderingContext2D,w:number,h:number,santos:boolean,date=false){
 // The Santos has a larger railway and shorter, wider strokes than the Tank.
 const santosWidths=[.18,.052,.105,.15,.192,.111,.146,.174,.214,.142,.105,.16]
 const labels=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
 c.fillStyle='#121317'

 for(let i=0;i<12;i++){
  if(date&&i===6)continue
  const side=Math.round(i/3)%4, offset=(i+1)%3-1
  const span=side%2?h:w, depth=side%2?w:h
  const inner=santos?.328:side%2?.306:.335
  const outer=santos?(side===2?.442:.448):side===2?.445:.464
  const glyph=labels[i]
  const height=depth*(outer-inner)
  const width=span*(santos?santosWidths[i]:glyph.length===1?.075:glyph.length===2?.145:.182)
  c.save()
  c.translate(w/2,h/2); c.rotate(side*pi/2)
  signature(c,glyph,offset*span*(santos?.222:.239),-depth*inner-height/2,width,height,santos?-3:1,-offset*span*(santos?.068:.081))
  c.restore()
 }
}
