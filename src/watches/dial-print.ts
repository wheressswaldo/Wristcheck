import * as T from 'three'
import {canvasTex} from './materials.ts'

// Lettering traced by proportions from the 12–14 second macro sequence.
const glyph:Record<string,string>={
 G:'M77 21C60 -14 3 -6 3 50S62 109 78 84V57H46',
 H:'M6 0V100M78 0V100M6 49H78',J:'M73 0V70Q73 100 38 100Q7 100 7 71',
 K:'M6 0V100M77 0L6 61M37 36L81 100',Q:'M42 0C-11 0 -11 100 42 100C95 100 95 0 42 0ZM49 71L84 107',
 W:'M0 0L20 100L42 23L64 100L84 0',X:'M3 0L81 100M3 100L81 0',Z:'M5 0H79L5 100H79',
 '0':'M42 0C-4 0 -4 100 42 100C88 100 88 0 42 0Z',
 '1':'M17 20L49 0V100','2':'M9 24C13 -12 76 -6 76 22C76 54 15 56 8 100H78',
 '3':'M10 17C24 -10 72 -4 72 21Q72 46 35 46C95 44 89 100 42 100Q17 100 7 81',
 '4':'M60 100V0H56L3 70H79','5':'M73 0H16L11 46C42 24 77 38 77 66C77 103 26 113 7 83',
 '6':'M71 15C49 -13 9 -2 9 53C9 114 77 110 77 68C77 28 19 30 11 60',
 '7':'M6 0H78Q29 63 26 100','8':'M42 46C0 46 0 0 42 0C84 0 84 46 42 46C-5 46 -5 100 42 100C89 100 89 46 42 46Z',
 '9':'M13 85C35 113 75 102 75 47C75 -14 7 -10 7 32C7 72 65 70 73 40',
 '-':'M10 50H74',':':'M42 22V25M42 80V83','=':'M1 32H83M1 68H83',
 m:'M0 100V35M0 52Q20 16 42 50V100M42 52Q69 16 84 51V100',
 f:'M25 100V22Q25 0 63 0M5 34H61',t:'M25 9V82Q25 100 58 100M5 34H60',
 A:'M0 100L40 0H44L84 100M14 71H70',B:'M6 100V0H50C90 0 90 47 50 47H6M50 47C94 47 94 100 50 100H6',
 C:'M79 18C58 -12 3 -9 3 50S58 112 79 82',D:'M6 100V0H38C95 0 95 100 38 100Z',
 E:'M78 0H5V100H78M6 49H68',F:'M78 0H5V100M6 49H68',
 I:'M42 0V100',L:'M6 0V100H78',M:'M1 100V0L42 81L83 0V100',N:'M5 100V0L79 100V0',
 O:'M42 0C-12 0 -12 100 42 100C96 100 96 0 42 0Z',
 P:'M6 100V0H49C91 0 91 55 49 55H6',R:'M6 100V0H49C91 0 91 55 49 55H6M46 55L81 100',
 S:'M76 15C61 -7 4 -6 4 22C4 58 80 38 80 74C80 106 20 108 2 83',
 T:'M1 0H83M42 0V100',U:'M4 0V63C4 114 80 114 80 63V0',V:'M0 0L42 100L84 0',Y:'M0 0L42 53L84 0M42 53V100'
 }

// Center each line in dial units. Stroke widths are relative to a 100-unit cap.
export function inscription(c:CanvasRenderingContext2D,text:string,y:number,w:number,h:number,weight:number,x=0,slant=0){
 const advance=(letter:string)=>'I:'.includes(letter)?42:letter===' '?59:letter==='M'?128:114
 const total=[...text].reduce((n,l)=>n+advance(l),0)-30
 c.save();c.translate(x-w/2+slant*h/2,y-h/2);c.transform(1,0,-slant,1,0,0)
 c.scale(w/total,h/100);c.strokeStyle=c.fillStyle;c.lineWidth=weight
 c.lineJoin='round';c.lineCap='square'
 for(const letter of text){
  const step=advance(letter)
  c.translate((step-114)/2,0)
  if(letter!==' '&&!glyph[letter])throw new Error('Missing dial glyph '+letter)
  if(glyph[letter])c.stroke(new Path2D(glyph[letter]))
  c.translate((step+114)/2,0)
 }
 c.restore()
}

// Filled high-contrast serifs for the applied signatures and Cartier numerals.
const serif:Record<string,string>={
 A:'M0 100V95H9L42 0H48L82 95H90V100H50V95H61L52 69H25L16 95H29V100ZM27 63H50L38 29Z',
 C:'M80 28H75Q67 5 49 5C16 5 15 95 49 95Q71 95 78 70H83L80 96Q58 101 46 101C-9 101 -8 -1 46 -1Q67 -1 80 4Z',
 D:'M0 0H42C108 0 108 100 42 100H0V95H12V5H0ZM32 5V95H40C80 95 80 5 40 5Z',
 E:'M0 0H76L77 25H72Q68 6 55 6H32V46H48Q59 46 59 32H64V66H59Q59 52 48 52H32V94H57Q71 94 77 73H82L78 100H0V95H12V5H0Z',
 G:'M80 29H75Q67 5 49 5C16 5 15 95 49 95Q58 95 62 91V59H50V54H89V59H81V94Q58 101 46 101C-9 101 -8 -1 46 -1Q67 -1 80 4Z',
 I:'M0 0H46V5H33V95H46V100H0V95H13V5H0Z',
 N:'M0 0H30L82 68V5H70V0H102V5H91V101H83L22 22V95H34V100H0V95H12V5H0Z',
 O:'M43 0C-12 0 -12 100 43 100C98 100 98 0 43 0ZM43 6C72 6 72 94 43 94C14 94 14 6 43 6Z',
 L:'M0 0H45V5H32V94H52Q69 94 74 72H79L75 100H0V95H12V5H0Z',
 M:'M0 0H32L58 73L83 0H114V5H103V95H114V100H72V95H83V18L54 100H47L18 18V95H30V100H0V95H11V5H0Z',
 P:'M0 0H47C96 0 96 53 47 53H32V95H45V100H0V95H12V5H0ZM32 5V48H43C66 48 66 5 43 5Z',
 R:'M0 0H47C91 0 93 43 57 50L83 95H92V100H63L38 53H32V95H44V100H0V95H12V5H0ZM32 5V48H42C66 48 66 5 42 5Z',
 S:'M68 28H63C52 -9 17 2 17 19C17 42 74 35 74 71C74 96 49 109 6 96L4 69H9C21 110 60 96 60 79C60 56 4 63 4 28Q4 -9 67 3Z',
 T:'M0 0H86L87 26H82Q77 6 64 6H53V95H66V100H20V95H33V6H22Q9 6 4 26H-1Z',
 U:'M0 0H43V5H31V69C31 104 75 102 75 69V5H63V0H94V5H82V69C82 112 11 112 11 69V5H0Z',
 V:'M0 0H42V5H31L55 73L78 5H66V0H96V5H85L51 100H43L9 5H0Z',
 Z:'M5 0H80V5L29 93H54Q70 93 76 71H81L78 100H0V95L51 7H28Q14 7 9 26H4Z',
 X:'M0 0H44V5H33L52 38L73 5H62V0H93V5H81L56 44L85 95H95V100H51V95H62L41 58L17 95H29V100H0V95H9L37 52L10 5H0Z'
}
export function signature(c:CanvasRenderingContext2D,text:string,x:number,y:number,w:number,h:number,tracking=6,lean=0){
 const advance=(ch:string)=>ch==='I'?46:ch==='M'?114:ch==='N'?102:ch===' '?42:'XVU'.includes(ch)?96:87
 const span=[...text].reduce((n,ch)=>n+advance(ch)+tracking,-tracking)
 c.save();c.translate(x-w/2-lean/2,y-h/2);c.transform(w/span,0,lean/100,h/100,0,0)
 for(const ch of text){
  if(ch!==' ')c.fill(new Path2D(serif[ch]),'evenodd')
  c.translate(advance(ch)+tracking,0)
 }
 c.restore()
}
/** Serif capitals between the edges measured for each letter in a photo, in millimetres. `pen` thickens every stroke inside those edges. */
export function serifs(c:CanvasRenderingContext2D,spans:Span[],y:number,height:number,pen=0){
 c.save();c.lineWidth=pen;c.lineJoin='miter'
 for(const [letter,left,right] of spans){
  const wide:Record<string,number>={C:83,I:46,E:82,N:102,Z:81,T:87}
  if(!wide[letter])throw new Error('Missing width of serif '+letter)
  const line=new Path2D()
  line.addPath(new Path2D(serif[letter]),new DOMMatrix([(right-left-pen)/wide[letter],0,0,(height-pen)/100,left+pen/2,y-(height-pen)/2]))
  c.fill(line,'evenodd')
  if(pen)c.stroke(line)
 }
 c.restore()
}
/** Text along a circle. `from` and `to` are degrees clockwise from 12. */
export function along(c:CanvasRenderingContext2D,text:string,from:number,to:number,r:number,font:string){
 c.font=font;c.textAlign='center';c.textBaseline='middle'
 ;[...text].forEach((l,i)=>{c.save();c.rotate((from+(to-from)*(i+.5)/text.length)*Math.PI/180);c.fillText(l,0,-r);c.restore()})
}

/** Print as an alpha mask over one solid colour. A colour map with clear areas turns grey as it shrinks. */
export function mask(size:number,span:number,paint:(c:CanvasRenderingContext2D)=>void){
 const map=canvasTex(size,size,c=>{
  c.fillStyle='#000';c.fillRect(0,0,size,size)
  c.translate(size/2,size/2);c.scale(size/span,size/span)
  c.fillStyle=c.strokeStyle='#fff'
  paint(c)
 })
 map.colorSpace=T.NoColorSpace
 return map
}

// Skeletons of grotesque capitals, as width and path. The cap height is 1.
const CAPITALS:Record<string,[number,string]>={
 A:[.66,'M0 1L.28 0H.38L.66 1M.12 .66H.54'],C:[.6,'M.6 .27C.56 -.1 0 -.12 0 .5S.56 1.1 .6 .72'],D:[.6,'M0 0V1H.2C.73 1 .73 0 .2 0Z'],
 E:[.4,'M.4 0H0V1H.4M0 .49H.37'],F:[.4,'M.4 0H0V1M0 .49H.37'],G:[.68,'M.64 .2C.5 -.08 0 -.1 0 .5S.52 1.1 .66 .84V.54H.36'],
 H:[.6,'M0 0V1M.6 0V1M0 .49H.6'],I:[0,'M0 0V1'],K:[.56,'M0 0V1M.54 0L.06 .55M.2 .4L.57 1'],L:[.44,'M0 0V1H.44'],
 M:[.8,'M0 1V0L.4 .95L.8 0V1'],N:[.6,'M0 1V0L.6 1V0'],O:[.7,'M.35 0C-.117 0 -.117 1 .35 1S.817 0 .35 0Z'],
 P:[.5,'M0 1V0H.26C.58 0 .58 .55 .26 .55H0'],R:[.56,'M0 1V0H.3C.63 0 .63 .53 .3 .53H0M.3 .53Q.52 .55 .52 .78L.56 1'],
 S:[.5,'M.48 .17C.38 -.06 .02 -.06 .02 .25C.02 .58 .5 .4 .5 .74C.5 1.07 .06 1.07 0 .8'],
 T:[.6,'M0 0H.6M.3 0V1'],U:[.56,'M0 0V.65C0 1.12 .56 1.12 .56 .65V0'],V:[.62,'M0 0L.26 1H.36L.62 0'],W:[.92,'M0 0L.23 1L.46 0L.69 1L.92 0'],X:[.6,'M0 0L.6 1M.6 0L0 1']
}
type Span=[letter:string,from:number,to:number]
/** A line of capitals with an even pen, in millimetres. Each letter lies between the edges measured in the photo. */
export function spaced(c:CanvasRenderingContext2D,spans:Span[],y:number,height:number,pen:number){
 const h=height-pen,line=new Path2D(),from=spans[0][1],to=spans.at(-1)![2]
 for(const [letter,left,right] of spans){
  if(!CAPITALS[letter])throw new Error('Missing capital '+letter)
  const [w,path]=CAPITALS[letter],x=w?left+pen/2:(left+right)/2
  line.addPath(new Path2D(path),new DOMMatrix([w?(right-left-pen)/w:1,0,0,h,x,y-h/2]))
 }
 c.save()
 c.beginPath();c.rect(from-height,y-height/2,to-from+2*height,height);c.clip()
 c.lineWidth=pen;c.lineJoin='miter';c.miterLimit=3;c.lineCap='square'
 c.stroke(line)
 c.restore()
}
/** The same, centred, from the clear space after each letter. */
export function capitals(c:CanvasRenderingContext2D,text:string,y:number,width:number,height:number,pen:number,gaps:number[]){
 const sum=(values:number[])=>values.reduce((a,b)=>a+b,0),widths=[...text].map(l=>CAPITALS[l][0])
 const scale=(width-sum(gaps)-pen*text.length)/sum(widths)
 let x=-width/2
 spaced(c,[...text].map((l,i):Span=>{
  const from=x,to=x+widths[i]*scale+pen
  x=to+(gaps[i]??0)
  return [l,from,to]
 }),y,height,pen)
}
