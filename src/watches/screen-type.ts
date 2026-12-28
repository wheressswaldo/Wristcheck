// Letters for screens, after the San Francisco typeface of Apple's watches: strokes of one width with square ends.
// Each letter is its middle line in a box one unit high. `w` is the width of that line's box.

interface Glyph {w:number;path:string}
const G:Record<string,Glyph>={
 0:{w:.55,path:'M0 .5C0 .2 .1 .08 .275 .08S.55 .2 .55 .5S.45 .92 .275 .92S0 .8 0 .5Z'},
 1:{w:.27,path:'M0 .27L.27 .07V1'},
 2:{w:.54,path:'M.02 .32C.02 .17 .12 .08 .27 .08C.42 .08 .52 .17 .52 .31C.52 .42 .46 .5 .33 .63L.05 .92H.56'},
 3:{w:.55,path:'M.03 .28C.04 .16 .13 .08 .275 .08C.42 .08 .52 .16 .52 .28C.52 .4 .42 .48 .28 .48H.17M.28 .48C.45 .48 .55 .57 .55 .7C.55 .84 .43 .92 .28 .92C.12 .92 .01 .84 0 .71'},
 4:{w:.59,path:'M.43 1V.08H.4L.01 .7V.77H.6'},
 5:{w:.55,path:'M.51 .08H.11L.07 .5C.11 .43 .18 .39 .28 .39C.45 .39 .55 .5 .55 .65C.55 .82 .44 .92 .28 .92C.13 .92 .02 .84 .01 .71'},
 6:{w:.56,path:'M.52 .27C.49 .15 .41 .08 .29 .08C.1 .08 0 .25 0 .53C0 .8 .1 .92 .28 .92C.45 .92 .56 .81 .56 .65C.56 .5 .45 .4 .29 .4C.13 .4 .01 .5 .01 .64'},
 7:{w:.52,path:'M-.05 .08H.51V.1L.13 1'},
 8:{w:.56,path:'M.28 .47C.13 .47 .04 .39 .04 .275C.04 .16 .14 .08 .28 .08S.52 .16 .52 .275C.52 .39 .43 .47 .28 .47C.11 .47 0 .57 0 .695C0 .83 .12 .92 .28 .92S.56 .83 .56 .695C.56 .57 .45 .47 .28 .47Z'},
 9:{w:.56,path:'M.04 .73C.07 .85 .15 .92 .27 .92C.46 .92 .56 .75 .56 .47C.56 .2 .46 .08 .28 .08C.11 .08 0 .19 0 .35C0 .5 .11 .6 .27 .6C.43 .6 .55 .5 .55 .36'},
 A:{w:.66,path:'M0 1L.31 .06H.35L.66 1M.12 .69H.54'},
 B:{w:.5,path:'M0 .47H.26C.4 .47 .47 .39 .47 .28S.4 .08 .26 .08H0V.92H.28C.43 .92 .51 .83 .51 .695S.43 .47 .28 .47'},
 C:{w:.6,path:'M.6 .32C.56 .17 .46 .08 .32 .08C.12 .08 0 .24 0 .5S.12 .92 .32 .92C.46 .92 .56 .83 .6 .68'},
 D:{w:.57,path:'M0 .08V.92H.21C.44 .92 .57 .77 .57 .5S.44 .08 .21 .08Z'},
 E:{w:.45,path:'M.5 .08H0V.92H.5M0 .49H.46'},
 F:{w:.43,path:'M0 1V.08H.49M0 .51H.45'},
 G:{w:.63,path:'M.6 .3C.56 .16 .46 .08 .32 .08C.12 .08 0 .24 0 .5S.12 .92 .32 .92C.51 .92 .63 .8 .63 .6V.53H.34'},
 H:{w:.56,path:'M0 0V1M.56 0V1M0 .49H.56'},
 I:{w:0,path:'M0 0V1'},
 J:{w:.42,path:'M.42 0V.67C.42 .83 .35 .92 .21 .92C.08 .92 0 .84 0 .7'},
 K:{w:.52,path:'M0 0V1M.51 0L0 .6M.17 .41L.54 1'},
 L:{w:.42,path:'M0 0V.92H.47'},
 M:{w:.72,path:'M0 1V.05H.02L.36 .88L.7 .05H.72V1'},
 N:{w:.57,path:'M0 1V.05H.02L.55 .95H.57V0'},
 O:{w:.68,path:'M0 .5C0 .24 .13 .08 .34 .08S.68 .24 .68 .5S.55 .92 .34 .92S0 .76 0 .5Z'},
 P:{w:.5,path:'M0 1V.08H.27C.42 .08 .5 .18 .5 .32S.42 .56 .27 .56H0'},
 Q:{w:.68,path:'M0 .5C0 .24 .13 .08 .34 .08S.68 .24 .68 .5S.55 .92 .34 .92S0 .76 0 .5ZM.42 .72L.66 1'},
 R:{w:.52,path:'M0 1V.08H.27C.42 .08 .5 .17 .5 .31S.42 .54 .27 .54H0M.28 .54L.52 1'},
 S:{w:.53,path:'M.51 .29C.49 .16 .4 .08 .26 .08C.12 .08 .03 .16 .03 .28C.03 .39 .1 .44 .27 .48C.45 .52 .53 .58 .53 .7C.53 .84 .42 .92 .27 .92C.11 .92 .01 .84 0 .7'},
 T:{w:.52,path:'M-.05 .08H.57M.26 .08V1'},
 U:{w:.56,path:'M0 0V.62C0 .81 .1 .92 .28 .92S.56 .81 .56 .62V0'},
 V:{w:.6,path:'M0 0L.29 .94H.31L.6 0'},
 W:{w:.9,path:'M0 0L.21 .94H.23L.44 .06H.46L.67 .94H.69L.9 0'},
 X:{w:.56,path:'M0 0L.56 1M.56 0L0 1'},
 Y:{w:.58,path:'M0 0L.29 .52L.58 0M.29 .5V1'},
 Z:{w:.52,path:'M0 .08H.51V.11L.01 .89V.92H.55'},
 ':':{w:0,path:'M0 .25V.41M0 .8V.96'},
 '°':{w:.24,path:'M0 .18A.12 .12 0 1 0 .24 .18A.12 .12 0 1 0 0 .18Z'},
 '•':{w:.1,path:'M-.05 .5H.15'},
 '.':{w:0,path:'M0 .86V1'},
 '-':{w:.3,path:'M0 .55H.3'},
 '&':{w:.6,path:'M.6 .92L.13 .36C.02 .21 .11 .08 .25 .08C.39 .08 .46 .2 .37 .32C.3 .42 0 .47 0 .69C0 .83 .1 .92 .24 .92C.42 .92 .54 .76 .56 .55'},
 '/':{w:.4,path:'M0 1.05L.4 -.05'}
}
const SPACE=.26
/** Clear distance between the middle lines of two letters, as a share of their height, for a pen of no width. */
const GAP=.12

export interface Line {
 /** Left edge of the print, or its right edge or middle, by `align`. */
 x:number
 /** Top of the capitals. */
 y:number
 height:number
 /** Width of the strokes. */
 pen:number
 /** Clear space between letters beyond the usual, as a share of the height. */
 space?:number
 align?:'left'|'right'|'center'
 /** Corners of the strokes, round unless given. */
 join?:CanvasLineJoin
}
interface Placed {glyph:Glyph;at:number;size:number;middle:number}
/** Letters after a tilde are small capitals. */
function layout(text:string,{height,pen,space=0}:Line){
 const placed:Placed[]=[]
 let x=pen/2,size=height,first=true
 for(const letter of text){
  if(letter==='~'){size=height*.76;continue}
  if(letter===' '){x+=SPACE*height;size=height;continue}
  const glyph=G[letter]
  if(!glyph)throw Error('No letter for '+letter)
  if(!first)x+=(GAP+space)*height+pen
  first=false
  placed.push({glyph,at:x,size,middle:x+glyph.w*size/2})
  x+=glyph.w*size
 }
 return {placed,width:x+pen/2}
}
const draw=(c:CanvasRenderingContext2D,{glyph:{path},size}:Placed,pen:number,join:CanvasLineJoin='round')=>{
 c.scale(size,size)
 c.lineWidth=pen/size
 c.lineJoin=join
 c.stroke(new Path2D(path))
}
/** Print a line and return its width. Colour is the stroke style of `c`. */
export function screenText(c:CanvasRenderingContext2D,text:string,line:Line){
 const {placed,width}=layout(text,line),{x,y,height,pen,align='left'}=line,left=align==='left'?x:align==='right'?x-width:x-width/2
 for(const p of placed){
  c.save()
  c.translate(left+p.at,y+height-p.size)
  draw(c,p,pen,line.join)
  c.restore()
 }
 return width
}
/** Print a line around the origin, read from outside with its middle at `angle` clockwise from the top. */
export function screenArc(c:CanvasRenderingContext2D,text:string,radius:number,angle:number,line:Omit<Line,'x'|'y'|'align'>){
 const {placed,width}=layout(text,{x:0,y:0,...line})
 for(const p of placed){
  c.save()
  c.rotate(angle+(p.middle-width/2)/radius)
  c.translate(-p.glyph.w*p.size/2,-radius-p.size/2)
  draw(c,p,line.pen)
  c.restore()
 }
}
