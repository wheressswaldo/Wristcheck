import type {Outfit} from './sleeves.ts'

/** Everything about the wearer that can be chosen. The interface draws these lists as they are. */
export interface Cloth {name:string;color:string;swatch?:string}
export interface OutfitChoice {name:string;kind:NonNullable<Outfit>['kind']|null;cloth:Cloth[]}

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
const BARE:OutfitChoice={name:'Bare arm',kind:null,cloth:[]}
export const OUTFITS:OutfitChoice[]=[
 {name:'Knit',kind:'knit',cloth:KNITS},
 {name:'Knit + Shirt',kind:'layered',cloth:KNITS},
 {name:'Dress shirt',kind:'shirt',cloth:SHIRTS},
 {name:'Leather',kind:'leather',cloth:[
  {name:'Black',color:'#19181a'},
  {name:'Espresso',color:'#472f27'},
  {name:'Cognac',color:'#9e5934'},
  {name:'Bordeaux',color:'#652536'}
 ]},
 {name:'Trench',kind:'trench',cloth:[
  {name:'Sand',color:'#c6a980'},
  {name:'Olive',color:'#686c50'},
  {name:'Navy',color:'#25334b'},
  {name:'Stone',color:'#d1cdc1'}
 ]},
 {name:'Sweatshirt',kind:'sweatshirt',cloth:[
  {name:'Heather grey',color:'#aaa9aa'},
  {name:'Navy',color:'#1e304c'},
  {name:'Forest',color:'#294b41'},
  {name:'Oat',color:'#ded2bd'},
  {name:'Black',color:'#202225'}
 ]},
 {name:'Denim',kind:'denim',cloth:[
  {name:'Indigo',color:'#354e70'},
  {name:'Washed blue',color:'#7898b8'},
  {name:'Faded black',color:'#454449'},
  {name:'Ecru',color:'#e3d8be'}
 ]},
 BARE
]
const FEMALE_OUTFITS:OutfitChoice[]=[
 {name:'Knit',kind:'rib',cloth:KNITS},
 {name:'Blouse',kind:'blouse',cloth:[
  {name:'White',color:'#f8f5ee'},
  {name:'Rose',color:'#ebbdb8'},
  {name:'Sky blue',color:'#b9d3e7'},
  {name:'Sage',color:'#a3b6a2'},
  {name:'Black',color:'#222227'}
 ]},
 {name:'Jacket',kind:'jacket',cloth:[
  {name:'Black',color:'#25252a'},
  {name:'Navy',color:'#273757'},
  {name:'Powder blue',color:'#adc3d3'},
  {name:'Rose',color:'#e1abae'},
  {name:'Cream',color:'#f2e6ce'}
 ]},
 {name:'Lace',kind:'lace',cloth:[
  {name:'Ivory',color:'#fff4e5'},
  {name:'Black',color:'#232027'},
  {name:'Blush',color:'#eccac5'},
  {name:'Lilac',color:'#c2b8da'}
 ]},
 {name:'Wool coat',kind:'coat',cloth:[
  {name:'Camel',color:'#bd8e65'},
  {name:'Charcoal',color:'#434145'},
  {name:'Burgundy',color:'#6e1f33'},
  {name:'Cream',color:'#e2d6c4'}
 ]},
 {name:'Flare',kind:'flare',cloth:[
  {name:'Berry',color:'#933552'},
  {name:'Midnight',color:'#252843'},
  {name:'Emerald',color:'#24665c'},
  {name:'Pearl',color:'#f4eae4'},
  {name:'Black',color:'#1c1b22'}
 ]},
 {name:'Cardigan',kind:'cardigan',cloth:[
  {name:'Cream',color:'#f3e3cf'},
  {name:'Dusty rose',color:'#c6878b'},
  {name:'Heather grey',color:'#aaa7ad'},
  {name:'Moss',color:'#606a50'},
  {name:'Chocolate',color:'#533d37'}
 ]},
 BARE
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
