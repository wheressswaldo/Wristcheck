/** Everything about the wearer that can be chosen. The interface draws these lists as they are. */
export interface Cloth {name:string;color:string;swatch?:string}
export interface OutfitChoice {name:string;kind:'knit'|'layered'|'shirt'|'rib'|'satin'|null;cloth:Cloth[]}

const KNITS:Cloth[]=[
 {name:'Black',color:'#17181b',swatch:'#202226'},
 {name:'Navy',color:'#1b2a42',swatch:'#1e3252'},
 {name:'Heather grey',color:'#8f9296'},
 {name:'Ivory',color:'#e6dcc9'},
 {name:'Camel',color:'#b08455'}
]
const SHIRTS:Cloth[]=[
 {name:'White',color:'#f4f3ef'},
 {name:'Sky blue',color:'#b9cde2'},
 {name:'Black',color:'#1b1c20',swatch:'#202226'}
]
export const OUTFITS:OutfitChoice[]=[
 {name:'Knit',kind:'knit',cloth:KNITS},
 {name:'Knit + Shirt',kind:'layered',cloth:KNITS},
 {name:'Dress shirt',kind:'shirt',cloth:SHIRTS},
 {name:'Bare arm',kind:null,cloth:[]}
]
const FEMALE_OUTFITS:OutfitChoice[]=[
 OUTFITS[0],
 {name:'Rib knit',kind:'rib',cloth:KNITS},
 {name:'Satin',kind:'satin',cloth:[
  {name:'Pearl',color:'#eee2d2'},
  {name:'Rose',color:'#ce9d9c'},
  {name:'Sage',color:'#95a697'},
  {name:'Wine',color:'#652339'},
  {name:'Black',color:'#17181b'}
 ]},
 OUTFITS[3]
]
export const outfitsFor=(female:boolean)=>female?FEMALE_OUTFITS:OUTFITS
export const TONES:Cloth[]=['#ffe0cc','#efbf9f','#d6a07e','#ad7053','#78462c','#4b2b21']
 .map((color,i)=>({name:'Skin tone '+(i+1),color}))
/** Arm hair, in the order of the `hair` number that buildArm takes. */
export const HAIR=['None','Light','Full']
export const NAILS=[
 {name:'Natural',swatch:'#e2b69e'},
 {name:'Blush',swatch:'#f4c6d2'},
 {name:'Mauve',swatch:'#ac677e'},
 {name:'Cherry red',swatch:'#be1535'},
 {name:'Burgundy',swatch:'#65152f'},
 {name:'Black',swatch:'#19171c'}
]
