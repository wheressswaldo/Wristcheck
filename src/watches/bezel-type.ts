import {pathRecess} from './engraving.ts'
import type {Recess} from './engraving.ts'

// Characters of the ceramic Rolex bezels, traced from the maker's pictures after
// unrolling the ring. One unit is 0.01 mm and Y points toward the dial.

/** GMT-Master II. The Daytona uses the same type at 0.436 of the size. */
const wide:Record<string,string>={
 '0':'M-84 -133H84Q122 -131 128 -89Q143 -5 143 59Q140 130 93 133H-91Q-140 130 -143 66Q-144 -5 -127 -89Q-120 -132 -84 -133ZM-58 -89Q-73 -88 -76 -70Q-87 -12 -84 66Q-82 86 -62 88H64Q84 86 86 66Q90 -12 84 -72Q80 -88 64 -89Z',
 '1':'M-7 -133H67V133H4L14 -62Q14 -70 7 -66L-60 -11Q-67 -9 -67 -16L-67 -64Q-67 -69 -62 -73Z',
 '2':'M-135 -40L-132 -71Q-128 -127 -77 -128H84Q141 -126 142 -64V-36Q140 13 93 22L-48 40Q-75 42 -78 64L-83 84H148V128H-148L-136 47Q-130 1 -79 -3L63 -15Q91 -18 91 -40V-64Q89 -84 66 -84H-61Q-77 -84 -79 -62L-83 -40Z',
 '3':'M-135 -46L-128 -62Q-110 -126 -55 -126H67Q128 -119 135 -50Q138 -18 126 -5Q142 14 142 46Q138 124 67 126H-71Q-140 122 -142 37H-92Q-89 69 -69 69H60Q83 64 83 48Q83 30 60 28H-41V-28H55Q78 -32 83 -50Q80 -69 60 -69H-60Q-78 -69 -85 -46Z',
 '4':'M6 -131H105V37H156V81H105V131H42V81H-156L-152 -24Q-152 -32 -145 -36ZM20 -86L-99 -13V37H45V-86Z',
 '5':'M-136 -128H127V-76H-68Q-86 -76 -88 -60L-93 -37H58Q134 -28 139 44V55Q132 128 70 128H-68Q-127 124 -134 60H-88Q-84 80 -63 83H65Q88 78 88 55V41Q86 21 65 18H-63Q-84 21 -88 32H-139Z',
 '6':'M140 -62H88Q84 -85 67 -85H-52Q-72 -84 -75 -62L-79 -12Q-66 -33 -38 -35H84Q139 -32 141 30V69Q136 129 78 131H-76Q-138 129 -141 62Q-140 -2 -129 -72Q-120 -130 -70 -131H85Q137 -129 140 -62ZM-58 13Q-76 13 -78 35V62Q-77 84 -58 85H67Q85 84 86 65V35Q85 13 65 13Z',
 '7':'M-130 -127H130V-65L-1 127H-72L56 -47L49 -75H-130Z',
 '8':'M-68 -131H87Q132 -129 134 -80V-58Q132 -24 105 -10Q143 5 146 47V69Q143 129 90 131H-87Q-143 129 -146 69V49Q-143 5 -100 -2Q-125 -20 -127 -55V-80Q-125 -129 -68 -131ZM-45 -86Q-74 -84 -75 -64V-55Q-74 -31 -50 -30H65Q85 -31 87 -54V-64Q86 -84 61 -86ZM-55 22Q-86 24 -88 49V62Q-86 85 -60 87H68Q94 85 95 64V46Q94 24 71 22Z',
 '9':'M-140 62H-88Q-84 85 -67 85H52Q72 84 75 62L79 12Q66 33 38 35H-84Q-139 32 -141 -30V-69Q-136 -129 -78 -131H76Q138 -129 141 -62Q140 2 129 72Q120 130 70 131H-85Q-137 129 -140 62ZM58 -13Q76 -13 78 -35V-62Q77 -84 58 -85H-67Q-85 -84 -86 -65V-35Q-85 -13 -65 -13Z'
}
/** Submariner. */
const narrow:Record<string,string>={
 '0':'M-50 -141H50Q82 -141 82 -108L87 100Q87 140 52 140H-52Q-87 140 -87 100L-82 -108Q-82 -141 -50 -141ZM-38 -100Q-47 -100 -47 -91V90Q-47 98 -38 98H38Q47 98 47 90V-91Q47 -100 38 -100Z',
 '1':'M-22 -141H22V140H-22Z',
 '2':'M-84 -52V-105Q-82 -141 -45 -141H48Q84 -139 85 -105V-62Q85 -50 76 -38L-40 92H85V140H-84V85Q-82 70 -70 58L37 -45Q48 -56 49 -66V-85Q48 -100 33 -101H-35Q-43 -101 -43 -93V-52Z',
 '3':'M-88 -68V-106Q-86 -141 -52 -141H52Q86 -139 87 -103V-28Q86 -13 74 -7Q87 0 88 17V103Q87 139 52 140H-52Q-83 138 -85 103V59H-44V92Q-43 98 -36 98H42V13H-20Q-26 13 -26 7V-30H42V-99H-36Q-44 -99 -44 -92V-68Z',
 '4':'M-7 -141H60Q68 -141 68 -133L72 55H86Q93 55 93 62V90Q93 98 86 98H76V133Q76 140 70 140H38Q31 140 31 133V97H-88Q-96 96 -93 87ZM20 -88L-42 52Q-44 57 -38 57H28V-82Q25 -94 20 -88Z',
 '5':'M-85 -141H80V-94H-46V-38H50Q88 -35 90 2V100Q88 138 52 140H-45Q-78 138 -80 110V64H-40V92Q-39 100 -32 100H42Q46 100 46 95V12Q46 4 38 4H-33Q-41 4 -41 12V21H-81Z'
}
/** UNITS PER HOUR on the Daytona, from the top left corner. */
const letters:Record<string,string>={
 'E':'M0 0H72V25H26V43H72V67H26V85H72V110H0Z',
 'H':'M0 0H27V42H47V0H74V110H47V68H27V110H0Z',
 'I':'M0 0H27V110H0Z',
 'N':'M0 0H26L48 58V0H75V110H49L25 52V110H0Z',
 'O':'M37 0Q75 3 75 40V70Q74 107 37 110Q1 107 0 70V40Q1 3 37 0ZM37 25Q26 27 26 42V68Q27 83 37 85Q48 83 49 68V42Q48 27 37 25Z',
 'P':'M0 0H40Q73 5 73 38Q73 72 40 76H27V110H0ZM27 25V54H36Q48 51 48 39Q48 27 36 25Z',
 'R':'M0 0H42Q73 4 73 34Q73 48 63 56Q72 62 73 78V110H47V82Q46 72 36 71H26V110H0ZM26 24V52H36Q47 50 47 38Q47 26 36 24Z',
 'S':'M72 36H47Q46 24 37 24Q27 25 28 33Q29 40 45 47Q73 58 73 80Q71 110 36 110Q1 109 0 76H26Q27 87 37 87Q47 86 47 79Q46 72 30 65Q2 54 1 31Q4 1 38 0Q70 1 72 36Z',
 'T':'M0 0H74V26H51V110H24V26H0Z',
 'U':'M0 0H27V78Q28 88 37 88Q47 88 48 78V0H75V78Q74 110 37 110Q1 110 0 78Z'
}
const widths:Record<string,number>={'0':286,'1':134,'2':296,'3':284,'4':312,'5':278,'6':282,'7':260,'8':292,'9':282}

/** A number centred on its own middle, with the given space between its digits. */
export function wideNumber(text:string,gap:number,scale=1):Recess[]{
 const total=[...text].reduce((sum,digit)=>sum+widths[digit]+gap,-gap)
 let left=-total/2
 return [...text].flatMap(digit=>{
  const middle=left+widths[digit]/2
  left+=widths[digit]+gap
  return pathRecess(wide[digit],.01*scale,middle*.01*scale)
 })
}
export const narrowDigit=(digit:string,x:number)=>pathRecess(narrow[digit],.01,x)
export const bezelLetter=(letter:string)=>pathRecess(letters[letter],.01)
/** Its width in the units of the tracing. */
export const wideWidth=(text:string,gap:number)=>[...text].reduce((sum,digit)=>sum+widths[digit]+gap,-gap)
/** The same numerals as print on a dial, centred on the origin. */
export function printWide(c:CanvasRenderingContext2D,text:string,gap:number,width:number,height:number){
 const total=wideWidth(text,gap)
 c.save();c.scale(width/total,height/266);c.translate(-total/2,0)
 for(const digit of text){
  c.translate(widths[digit]/2,0);c.fill(new Path2D(wide[digit]),'evenodd')
  c.translate(widths[digit]/2+gap,0)
 }
 c.restore()
}
