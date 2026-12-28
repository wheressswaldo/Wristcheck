import {inscription} from '../dial-print.ts'
import {tau} from '../geometry.ts'
import {canvasTex} from '../materials.ts'

const {sin,cos}=Math

// Print that the Speedmaster and the MoonSwatch share.

/** `Speedmaster` in one stroke, in a field about 280 wide. */
export const SCRIPT='M35 12C39 -3 7 0 7 12S39 20 33 33S-3 44 4 29M38 56L42 20L40 33C56 3 67 42 43 39L60 35Q85 25 72 20C61 17 54 49 79 36Q104 24 91 20C80 17 73 48 99 35C111 8 126 22 113 34Q94 49 100 30M121 4L115 39L128 22L127 39Q141 8 139 39Q157 8 151 39L161 33C171 7 187 24 173 35Q155 48 162 29M179 21L176 39L194 19Q209 43 185 39L210 32L216 8L209 39L225 30M202 20H225M221 34Q246 23 234 20C221 16 212 51 242 34L247 21L244 39Q258 13 264 23L261 29L279 18'

// Tachymeter of the aluminium insert. The rates stand upright all the way
// round, outside their dots, so each one has its own place: X and Y in mm.
const RATES:[number,number,number][]=[
 [60,.05,18.77],[65,-8.86,16.61],[70,-14.7,11.8],[75,-17.94,5.87],[80,-19.03,.21],[85,-18.2,-5.02],[90,-16.23,-9.59],
 [100,-10.77,-15.32],[110,-5.16,-17.98],[120,-.2,-18.87],[130,4.47,-18.23],[140,8.14,-16.89],[150,10.82,-15.3],[160,12.98,-13.46],
 [170,14.59,-11.7],[180,15.93,-9.79],[190,16.95,-8],[200,17.47,-6.39],[225,18.36,-2.84],[250,18.44,1.95],[275,18.11,4.35],
 [300,17.57,6.26],[350,16.18,9.12],[400,14.79,11.15],[500,12.63,13.71]
]
/** The insert out to its rim. `shift` moves everything outward, `tall` stretches the type, and `dnn` places dots next to 90 and diagonal to 70 (Calibre 1861 bezel). */
export const tachymeter=(rim:number,shift=0,tall=1,ink='#e8ebee',dnn=false)=>canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/rim,1024/rim)
 c.fillStyle='#08090b';c.fillRect(-rim,-rim,rim*2,rim*2)
 c.fillStyle=ink
 const angle=(rate:number)=>60/rate*tau
 for(let rate=61;rate<=135;rate++){
  if(rate<100?rate%5===0&&rate<=90:rate%10!==5)continue
  c.save();c.rotate(angle(rate));{const length=rate%10===5&&rate>90?.95:.61;c.fillRect(-.04,-17.52-shift-length,.08,length)};c.restore()
 }
 for(const rate of [...RATES.map(([rate])=>rate),450]){
  let rDot=17.82+shift,aDot=angle(rate)
  if(dnn&&rate===90){rDot=18.22+shift;aDot=angle(90)+.042}
  else if(dnn&&rate===70){rDot=17.95+shift;aDot=angle(70)+.048}
  c.beginPath();c.arc(sin(aDot)*rDot,-cos(aDot)*rDot,.15,0,tau);c.fill()
 }
 for(const [rate,x0,y0] of RATES){
  let ox=x0,oy=y0
  if(dnn&&rate===90){ox=-16.45;oy=-9.25}
  else if(dnn&&rate===70){ox=-14.85;oy=12.05}
  const out=1+shift/Math.hypot(ox,oy),x=ox*out,y=oy*out
  // The ones are plain bars.
  const text=String(rate).replaceAll('1','I'),w=text.length===2?1.23:text[0]==='I'?1.52:1.72
  inscription(c,text,-y,w-.12,.88*tall,13.5*tall,x)
 }
 ;[...'TACHYMÈTRE'].forEach((letter,i)=>{
  c.save();c.rotate(.142+i*.0498)
  inscription(c,letter==='È'?'E':letter,-18.42-shift,letter==='M'?.86:.66,.8*tall,13*tall)
  if(letter==='È'){c.translate(-.05,-19.02-shift);c.rotate(-.75);c.fillRect(-.05,-.17,.1,.34)}
  c.restore()
 })
})
