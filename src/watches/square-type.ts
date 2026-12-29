import type {Pair} from './geometry.ts'

// The wide square capitals on Casio's faces. Each letter is a skeleton that fills a box of any width, with
// corners of the same radius in every letter, drawn with an even pen.

/** Skeleton in a box `w` wide and `h` high, with Y down and corners of radius `r`. */
type Skeleton=(w:number,h:number,r:number)=>string
const turn=(r:number,x:number,y:number,right:0|1=1)=>`A${r} ${r} 0 0 ${right} ${x} ${y}`
const bowl=(w:number,h:number,r:number)=>{
 const q=Math.min(r,h*.27)
 return `M0 ${h}V0H${w-q}${turn(q,w,q)}V${h*.54-q}${turn(q,w-q,h*.54)}H0`
}
const LETTERS:Record<string,Skeleton>={
 A:(w,h)=>`M0 ${h}L${w*.42} 0H${w*.58}L${w} ${h}M${w*.16} ${h*.68}H${w*.84}`,
 B:(w,h,r)=>{
  const q=Math.min(r,h/4)
  return `M0 0V${h}H${w-q}${turn(q,w,h-q,0)}V${h/2+q}${turn(q,w-q,h/2,0)}H0M0 0H${w*.95-q}${turn(q,w*.95,q)}V${h/2-q}${turn(q,w*.95-q,h/2)}`
 },
 C:(w,h,r)=>`M${w} ${h*.34}V${r}${turn(r,w-r,0,0)}H${r}${turn(r,0,r,0)}V${h-r}${turn(r,r,h,0)}H${w-r}${turn(r,w,h-r,0)}V${h*.68}`,
 D:(w,h,r)=>`M0 0V${h}H${w-r}${turn(r,w,h-r,0)}V${r}${turn(r,w-r,0,0)}Z`,
 E:(w,h)=>`M${w} 0H0V${h}H${w}M0 ${h/2}H${w*.94}`,
 F:(w,h)=>`M${w} 0H0V${h}M0 ${h/2}H${w*.9}`,
 G:(w,h,r)=>`M${w} ${h*.3}V${r}${turn(r,w-r,0,0)}H${r}${turn(r,0,r,0)}V${h-r}${turn(r,r,h,0)}H${w-r}${turn(r,w,h-r,0)}V${h*.54}H${w*.5}`,
 H:(w,h)=>`M0 0V${h}M${w} 0V${h}M0 ${h/2}H${w}`,
 I:(w,h)=>`M${w/2} 0V${h}`,
 J:(w,h,r)=>`M${w} 0V${h-r}${turn(r,w-r,h)}H${r}${turn(r,0,h-r)}V${h*.62}`,
 K:(w,h)=>`M0 0V${h}M0 ${h*.52}H${w*.3}L${w*.94} 0M${w*.3} ${h*.52}L${w} ${h}`,
 L:(w,h)=>`M0 0V${h}H${w}`,
 M:(w,h)=>`M0 ${h}V0L${w/2} ${h}L${w} 0V${h}`,
 N:(w,h)=>`M0 ${h}V0L${w} ${h}V0`,
 O:(w,h,r)=>`M${r} 0H${w-r}${turn(r,w,r)}V${h-r}${turn(r,w-r,h)}H${r}${turn(r,0,h-r)}V${r}${turn(r,r,0)}Z`,
 P:(w,h,r)=>bowl(w,h,r),
 R:(w,h,r)=>`${bowl(w,h,r)}M${w*.6} ${h*.54}H${w*.72}Q${w*.94} ${h*.54} ${w*.94} ${h*.76}L${w} ${h}`,
 S:(w,h,r)=>{
  const q=Math.min(r,h/4)
  return `M${w} ${h*.32}V${q}${turn(q,w-q,0,0)}H${q}${turn(q,0,q,0)}V${h/2-q}${turn(q,q,h/2,0)}H${w-q}${turn(q,w,h/2+q)}V${h-q}${turn(q,w-q,h)}H${q}${turn(q,0,h-q)}V${h*.68}`
 },
 T:(w,h)=>`M0 0H${w}M${w/2} 0V${h}`,
 U:(w,h,r)=>`M0 0V${h-r}${turn(r,r,h,0)}H${w-r}${turn(r,w,h-r,0)}V0`,
 V:(w,h)=>`M0 0L${w/2} ${h}L${w} 0`,
 W:(w,h)=>`M0 0L${w*.27} ${h}L${w/2} 0L${w*.73} ${h}L${w} 0`,
 Y:(w,h)=>`M0 0L${w/2} ${h*.56}L${w} 0M${w/2} ${h*.5}V${h}`,
 '-':(w,h)=>`M0 ${h/2}H${w}`,'/':(w,h)=>`M0 ${h}L${w} 0`,
 '.':(w,h)=>`M${w/2} ${h-.01}V${h}`,
 0:(w,h,r)=>LETTERS.O(w,h,r),
 1:(w,h)=>`M0 ${h*.26}H${w*.35}L${w} 0V${h}`,
 2:(w,h,r)=>`M0 ${h*.3}V${r}${turn(r,r,0)}H${w-r}${turn(r,w,r)}V${h*.35}Q${w} ${h*.52} ${w*.75} ${h*.56}L${w*.2} ${h*.66}Q0 ${h*.7} 0 ${h}H${w}`,
 3:(w,h)=>`M0 ${h*.25}V0H${w}V${h}H0V${h*.75}M${w*.3} ${h/2}H${w}`,
 4:(w,h)=>`M${w*.74} ${h}V0L0 ${h*.7}H${w}`,
 5:(w,h)=>`M${w} 0H0V${h*.45}H${w}V${h}H0V${h*.75}`,
 6:(w,h,r)=>`M${w} ${h*.24}V${r}${turn(r,w-r,0,0)}H${r}${turn(r,0,r,0)}V${h-r}${turn(r,r,h,0)}H${w-r}${turn(r,w,h-r,0)}V${h*.44+r}${turn(r,w-r,h*.44,0)}H0`,
 7:(w,h)=>`M0 ${h*.2}V0H${w}L${w*.42} ${h}`,
 9:(w,h,r)=>`M${w} ${h*.56}H${r}${turn(r,0,h*.56-r)}V${r}${turn(r,r,0)}H${w-r}${turn(r,w,r)}V${h-r}${turn(r,w-r,h)}H${r}${turn(r,0,h-r)}V${h*.76}`
}

/** A letter and its left and right edges in mm, as measured in a photo. */
export type Letter=[letter:string,from:number,to:number]
/**
 * A line of print, with Y up like the watch. `top` and `bottom` are the edges of the capitals, `pen` the thickness of the
 * upright and level strokes, `lean` how far the top moves right per mm of height.
 */
export function squareType(c:CanvasRenderingContext2D,letters:Letter[],[top,bottom]:Pair,pen:number|Pair,lean=0){
 const [stem,bar]=typeof pen==='number'?[pen,pen]:pen,high=top-bottom,h=high-bar
 c.save()
 c.translate(0,-(top+bottom)/2);c.transform(1,0,-lean,1,0,0)
 c.beginPath();c.rect(letters[0][1]-high,-high/2,letters.at(-1)![2]-letters[0][1]+2*high,high);c.clip()
 // An uneven pen is an even one on a canvas that is stretched sideways.
 const k=stem/bar
 c.scale(k,1)
 c.lineWidth=bar;c.lineCap='butt';c.lineJoin='miter';c.miterLimit=6
 for(const [letter,from,to] of letters){
  const draw=LETTERS[letter]
  if(!draw)throw Error('Missing letter '+letter)
  const w=(to-from-stem)/k
  c.save()
  c.translate((from+stem/2)/k,-h/2)
  // Open ends reach the edges of the letter.
  c.lineCap='IHTNMAWLFEPRKUY14/-.'.includes(letter)?'square':'butt'
  c.stroke(new Path2D(draw(w,h,Math.min(h*.24,w/2.2))))
  c.restore()
 }
 c.restore()
}
