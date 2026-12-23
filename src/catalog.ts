export type WatchId =
 | 'rolex-submariner-date'
 | 'rolex-submariner'
 | 'rolex-datejust-36'
 | 'rolex-datejust-41'
 | 'rolex-datejust-36-smooth'
 | 'rolex-datejust-41-smooth'
 | 'rolex-day-date-36'
 | 'rolex-day-date-40'
 | 'rolex-gmt-batman'
 | 'rolex-gmt-pepsi'
 | 'rolex-gmt-root-beer'
 | 'rolex-gmt-bruce-wayne'
 | 'rolex-daytona-panda'
 | 'rolex-daytona-black'
 | 'rolex-daytona-ice-blue'
 | 'tissot-prx-35'
 | 'tissot-prx-35-white'
 | 'tissot-prx-35-ice-blue'
 | 'tissot-prx-38'
 | 'tissot-prx-40'
 | 'tissot-prx-40-white'
 | 'tissot-prx-40-ice-blue'
 | 'tissot-prx-carbon'
 | 'cartier-tank-small'
 | 'cartier-tank-large'
 | 'cartier-santos-medium'
 | 'cartier-santos-large'
 | 'omega-speedmaster'
 | 'tudor-bb58'
 | 'tudor-bb54'
 | 'ap-royaloak-37'
 | 'ap-royaloak-41'
 | 'gs-snowflake'
 | 'gs-shunbun'
 | 'patek-calatrava-6119r'
 | 'patek-nautilus-5711'

/** Dial colors to choose from, and how their buttons look. */
export const DIAL_COLORS={Blue:'#1f4a6b',White:'#f3f3f0','Ice blue':'#b5dcec'}
export type DialColor=keyof typeof DIAL_COLORS

export interface WatchEntry {
 id: WatchId
 brand: string
 type: string
 name: string
 label: string
 /** What people call it, brand first, short enough for one line. The size buttons and caption tell versions apart. */
 title: string
 /** Two short lines under the thumbnail: the model, then what sets it apart. About 13 letters each, and no two watches alike. */
 caption: [string, string]
 reference: string
 size: string
 material: string
 /** What the case is made of in everyday words, without brand names for alloys. */
 metal: string
 /** Case width, length and height in mm. See docs/WATCH-CATALOGUE.md for what is measured and what is estimated. */
 case: [number, number, number]
 /** Watches that differ mainly in size share a family, and name their size in `variant`. */
 family?: string
 variant?: string
 /** Color of the dial, when the same watch comes in several. */
 dial?: DialColor
 pinionHeight: number
 beatRate: number | 'continuous' | null
}

export const WATCHES: WatchEntry[] = [
 {
  id: 'rolex-submariner-date',
  brand: 'Rolex',
  type: 'Diver',
  name: 'Submariner Date',
  label: 'Submariner Date · 41 mm',
  title: 'Rolex Submariner Date',
  caption: ['Submariner', 'Date'],
  reference: '126610LN',
  size: '41 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [40.47, 48.13, 12.33],
  pinionHeight: 11.08,
  beatRate: 28800
 },
 {
  id: 'rolex-submariner',
  brand: 'Rolex',
  type: 'Diver',
  name: 'Submariner',
  label: 'Submariner · 41 mm',
  title: 'Rolex Submariner',
  caption: ['Submariner', 'No date'],
  reference: '124060',
  size: '41 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [40.47, 48.13, 12.33],
  pinionHeight: 11.08,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-36',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 36',
  label: 'Datejust 36 · Mint green · Fluted · Jubilee',
  title: 'Rolex Datejust',
  caption: ['Datejust 36', 'Mint green'],
  reference: '126234-0051',
  size: '36 mm',
  material: 'Oystersteel & White Gold',
  metal: 'steel and white gold',
  case: [36, 43.3, 11.7],
  family: 'Datejust fluted',
  variant: '36',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-41',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 41',
  label: 'Datejust 41 · Bright blue · Fluted · Jubilee',
  title: 'Rolex Datejust',
  caption: ['Datejust 41', 'Blue'],
  reference: '126334-0002',
  size: '41 mm',
  material: 'Oystersteel & White Gold',
  metal: 'steel and white gold',
  case: [39.6, 47.5, 11.7],
  family: 'Datejust fluted',
  variant: '41',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-36-smooth',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 36',
  label: 'Datejust 36 · Silver · Domed · Oyster',
  title: 'Rolex Datejust',
  caption: ['Datejust 36', 'Silver'],
  reference: '126200-0002',
  size: '36 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [36, 43.3, 11.7],
  family: 'Datejust smooth',
  variant: '36',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-41-smooth',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 41',
  label: 'Datejust 41 · Bright black · Smooth · Oyster',
  title: 'Rolex Datejust',
  caption: ['Datejust 41', 'Black'],
  reference: '126300-0011',
  size: '41 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [39.6, 47.5, 11.7],
  family: 'Datejust smooth',
  variant: '41',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-day-date-36',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Day-Date 36',
  label: 'Day-Date 36 · Champagne',
  title: 'Rolex Day-Date',
  caption: ['Day-Date 36', 'Champagne'],
  reference: '128238-0008',
  size: '36 mm',
  material: 'Yellow gold · President',
  metal: 'yellow gold',
  case: [36, 43.4, 12],
  family: 'Day-Date',
  variant: '36',
  pinionHeight: 11.18,
  beatRate: 28800
 },
 {
  id: 'rolex-day-date-40',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Day-Date 40',
  label: 'Day-Date 40 · Olive',
  title: 'Rolex Day-Date',
  caption: ['Day-Date 40', 'Olive'],
  reference: '228235-0025',
  size: '40 mm',
  material: 'Everose gold · President',
  metal: 'rose gold',
  case: [40, 47.4, 12],
  family: 'Day-Date',
  variant: '40',
  pinionHeight: 11.18,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-batman',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Batman"',
  label: 'Batman · 40 mm · Oyster',
  title: 'Rolex GMT “Batman”',
  caption: ['Batman', 'GMT-Master II'],
  reference: '126710BLNR',
  size: '40 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [40, 47.56, 12],
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-pepsi',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Pepsi"',
  label: 'Pepsi · 40 mm · Jubilee',
  title: 'Rolex GMT “Pepsi”',
  caption: ['Pepsi', 'GMT-Master II'],
  reference: '126710BLRO',
  size: '40 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [40, 47.56, 12],
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-root-beer',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Root Beer"',
  label: 'Root Beer · 40 mm · Oyster',
  title: 'Rolex GMT “Root Beer”',
  caption: ['Root Beer', 'GMT-Master II'],
  reference: '126711CHNR',
  size: '40 mm',
  material: 'Oystersteel & Everose gold',
  metal: 'steel and rose gold',
  case: [40, 47.56, 12],
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-bruce-wayne',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Bruce Wayne"',
  label: 'Bruce Wayne · 40 mm · Jubilee',
  title: 'Rolex GMT “Bruce Wayne”',
  caption: ['Bruce Wayne', 'GMT-Master II'],
  reference: '126710GRNR',
  size: '40 mm',
  material: 'Oystersteel',
  metal: 'steel',
  case: [40, 47.56, 12],
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-panda',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona',
  label: 'Daytona Panda · 40 mm',
  title: 'Rolex Daytona',
  caption: ['Daytona', 'Panda'],
  reference: '126500LN',
  size: '40 mm',
  material: 'Oystersteel · Cerachrom',
  metal: 'steel',
  case: [39.6, 47.6, 11.9],
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-black',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona Black',
  label: 'Daytona Black · 40 mm',
  title: 'Rolex Daytona',
  caption: ['Daytona', 'Black'],
  reference: '126500LN-0002',
  size: '40 mm',
  material: 'Oystersteel · Cerachrom',
  metal: 'steel',
  case: [39.6, 47.6, 11.9],
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-ice-blue',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona Ice Blue',
  label: 'Daytona Ice Blue · 40 mm',
  title: 'Rolex Daytona',
  caption: ['Daytona', 'Ice blue'],
  reference: '126506-0001',
  size: '40 mm',
  material: 'Platinum · Cerachrom',
  metal: 'platinum',
  case: [39.6, 47.6, 11.9],
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'tissot-prx-35',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 35 mm · Blue',
  title: 'Tissot PRX',
  caption: ['PRX 35', 'Blue dial'],
  reference: 'T137.207.11.041.00',
  size: '35 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [35, 35, 10.93],
  family: 'PRX',
  variant: '35',
  dial: 'Blue',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-35-white',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 35 mm · White',
  title: 'Tissot PRX',
  caption: ['PRX 35', 'White dial'],
  reference: 'T137.207.11.111.00',
  size: '35 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [35, 35, 10.93],
  family: 'PRX',
  variant: '35',
  dial: 'White',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-35-ice-blue',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 35 mm · Ice blue',
  title: 'Tissot PRX',
  caption: ['PRX 35', 'Ice blue dial'],
  reference: 'T137.207.11.351.00',
  size: '35 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [35, 35, 10.93],
  family: 'PRX',
  variant: '35',
  dial: 'Ice blue',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-38',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 38 mm · Titanium',
  title: 'Tissot PRX',
  caption: ['PRX 38', 'Titanium'],
  reference: 'T137.807.44.041.00',
  size: '38 mm',
  material: 'Titanium',
  metal: 'titanium',
  case: [38, 37.5, 10.98],
  family: 'PRX',
  variant: '38',
  pinionHeight: 9.85,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-40',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 40 mm · Blue',
  title: 'Tissot PRX',
  caption: ['PRX 40', 'Blue dial'],
  reference: 'T137.407.11.041.00',
  size: '40 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [40, 39.5, 10.93],
  family: 'PRX',
  variant: '40',
  dial: 'Blue',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-40-white',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 40 mm · White',
  title: 'Tissot PRX',
  caption: ['PRX 40', 'White dial'],
  reference: 'T137.407.11.111.00',
  size: '40 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [40, 39.5, 10.93],
  family: 'PRX',
  variant: '40',
  dial: 'White',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-40-ice-blue',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 40 mm · Ice blue',
  title: 'Tissot PRX',
  caption: ['PRX 40', 'Ice blue dial'],
  reference: 'T137.407.11.351.00',
  size: '40 mm',
  material: '316L Steel',
  metal: 'steel',
  case: [40, 39.5, 10.93],
  family: 'PRX',
  variant: '40',
  dial: 'Ice blue',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-carbon',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Forged Carbon',
  label: 'PRX 40.5 mm · Carbon',
  title: 'Tissot PRX',
  caption: ['PRX 40.5', 'Carbon'],
  reference: 'T137.907.97.201.00',
  size: '40.5 mm',
  material: 'Forged Carbon',
  metal: 'carbon',
  case: [40.5, 40, 11.23],
  pinionHeight: 10.05,
  beatRate: 21600
 },
 {
  id: 'cartier-tank-small',
  brand: 'Cartier',
  type: 'Dress',
  name: 'Tank Must Small',
  label: 'Tank Must Small · 22 mm',
  title: 'Cartier Tank',
  caption: ['Tank', 'Small'],
  reference: 'WSTA0042',
  size: '29.5 × 22 mm',
  material: 'Steel · Calfskin',
  metal: 'steel',
  case: [22, 29.5, 6.6],
  family: 'Tank Must',
  variant: 'Small',
  pinionHeight: 5.8,
  beatRate: null
 },
 {
  id: 'cartier-tank-large',
  brand: 'Cartier',
  type: 'Dress',
  name: 'Tank Must Large',
  label: 'Tank Must Large · 25.5 mm',
  title: 'Cartier Tank',
  caption: ['Tank', 'Large'],
  reference: 'WSTA0041',
  size: '33.7 × 25.5 mm',
  material: 'Steel · Calfskin',
  metal: 'steel',
  case: [25.5, 33.7, 6.6],
  family: 'Tank Must',
  variant: 'Large',
  pinionHeight: 5.8,
  beatRate: null
 },
 {
  id: 'cartier-santos-medium',
  brand: 'Cartier',
  type: 'Sport',
  name: 'Santos de Cartier Medium',
  label: 'Santos Medium · 35.1 mm',
  title: 'Cartier Santos',
  caption: ['Santos', 'Medium'],
  reference: 'WSSA0029',
  size: '35.1 mm',
  material: 'Steel · SmartLink',
  metal: 'steel',
  case: [35.1, 41.9, 8.83],
  family: 'Santos',
  variant: 'Medium',
  pinionHeight: 8.4,
  beatRate: 28800
 },
 {
  id: 'cartier-santos-large',
  brand: 'Cartier',
  type: 'Sport',
  name: 'Santos de Cartier Large',
  label: 'Santos Large · 39.8 mm',
  title: 'Cartier Santos',
  caption: ['Santos', 'Large'],
  reference: 'WSSA0018',
  size: '39.8 mm',
  material: 'Steel · SmartLink',
  metal: 'steel',
  case: [39.8, 47.5, 9.38],
  family: 'Santos',
  variant: 'Large',
  pinionHeight: 8.95,
  beatRate: 28800
 },
 {
  id: 'omega-speedmaster',
  brand: 'Omega',
  type: 'Chronograph',
  name: 'Speedmaster Moonwatch',
  label: 'Speedmaster Pro · 42 mm',
  title: 'Omega Speedmaster',
  caption: ['Speedmaster', 'Moonwatch'],
  reference: '310.30.42.50.01.001',
  size: '42 mm',
  material: 'Stainless Steel',
  metal: 'steel',
  case: [42, 47.5, 13.58],
  pinionHeight: 10.6,
  beatRate: 21600
 },
 {
  id: 'tudor-bb58',
  brand: 'Tudor',
  type: 'Diver',
  name: 'Black Bay 58',
  label: 'Black Bay 58 · 39 mm',
  title: 'Tudor Black Bay 58',
  caption: ['Black Bay 58', '39 mm'],
  reference: 'M79030N',
  size: '39 mm',
  material: 'Steel · Gilt',
  metal: 'steel',
  case: [39, 47.75, 11.9],
  pinionHeight: 10.1,
  beatRate: 28800
 },
 {
  id: 'tudor-bb54',
  brand: 'Tudor',
  type: 'Diver',
  name: 'Black Bay 54',
  label: 'Black Bay 54 · 37 mm',
  title: 'Tudor Black Bay 54',
  caption: ['Black Bay 54', '37 mm'],
  reference: 'M79000N',
  size: '37 mm',
  material: 'Stainless Steel',
  metal: 'steel',
  case: [37, 45.8, 11.2],
  pinionHeight: 9.5,
  beatRate: 28800
 },
 {
  id: 'ap-royaloak-37',
  brand: 'Audemars Piguet',
  type: 'Sport',
  name: 'Royal Oak 37',
  label: 'Royal Oak · 37 mm',
  title: 'Audemars Piguet Royal Oak',
  caption: ['Royal Oak', '37 mm'],
  reference: '15550ST',
  size: '37 mm',
  material: 'Stainless Steel',
  metal: 'steel',
  case: [37, 40.2, 9],
  family: 'Royal Oak',
  variant: '37',
  pinionHeight: 8.0,
  beatRate: 28800
 },
 {
  id: 'ap-royaloak-41',
  brand: 'Audemars Piguet',
  type: 'Sport',
  name: 'Royal Oak 41',
  label: 'Royal Oak · 41 mm',
  title: 'Audemars Piguet Royal Oak',
  caption: ['Royal Oak', '41 mm'],
  reference: '15510ST',
  size: '41 mm',
  material: 'Stainless Steel',
  metal: 'steel',
  case: [41, 44.6, 10.5],
  family: 'Royal Oak',
  variant: '41',
  pinionHeight: 9.5,
  beatRate: 28800
 },
 {
  id: 'gs-snowflake',
  brand: 'Grand Seiko',
  type: 'Dress',
  name: 'Heritage "Snowflake"',
  label: 'Snowflake · 41 mm',
  title: 'Grand Seiko Snowflake',
  caption: ['Snowflake', '41 mm'],
  reference: 'SBGA211',
  size: '41 mm',
  material: 'High-Intensity Titanium',
  metal: 'titanium',
  case: [41, 49, 12.5],
  pinionHeight: 10.6,
  beatRate: 'continuous'
 },
 {
  id: 'gs-shunbun',
  brand: 'Grand Seiko',
  type: 'Sport',
  name: 'Heritage "Shunbun"',
  label: 'Shunbun · 40 mm',
  title: 'Grand Seiko Shunbun',
  caption: ['Shunbun', '40 mm'],
  reference: 'SBGA413',
  size: '40 mm',
  material: '62GS Titanium',
  metal: 'titanium',
  case: [40, 47, 12.8],
  pinionHeight: 11.4,
  beatRate: 'continuous'
 },
 {
  id: 'patek-calatrava-6119r',
  brand: 'Patek Philippe',
  type: 'Dress',
  name: 'Calatrava',
  label: 'Calatrava 6119R · 39 mm',
  title: 'Patek Philippe Calatrava',
  caption: ['Calatrava', '39 mm'],
  reference: '6119R-001',
  size: '39 mm',
  material: 'Rose gold · Alligator',
  metal: 'rose gold',
  case: [39, 46.9, 8.08],
  pinionHeight: 7.17,
  beatRate: 28800
 },
 {
  id: 'patek-nautilus-5711',
  brand: 'Patek Philippe',
  type: 'Sport',
  name: 'Nautilus',
  label: 'Nautilus 5711 · 40 mm',
  title: 'Patek Philippe Nautilus',
  caption: ['Nautilus', 'Steel, blue'],
  reference: '5711/1A-010',
  size: '40 mm',
  material: 'Steel · Blue dial',
  metal: 'steel',
  case: [40, 43.5, 8.3],
  pinionHeight: 6.97,
  beatRate: 28800
 }
]

export function brands(): string[] {
 return [...new Set(WATCHES.map(w => w.brand))]
}

export function typesForBrand(brand: string): string[] {
 return [...new Set(WATCHES.filter(w => w.brand === brand).map(w => w.type))]
}

export function watchesFor(brand: string, type: string): WatchEntry[] {
 return WATCHES.filter(w => w.brand === brand && w.type === type)
}

/** The same watch in its other sizes, itself included. Empty when it comes in one size. Each size keeps the dial color where it is made. */
export function sizesOf(watch:WatchEntry){
 const all=watch.family?WATCHES.filter(w=>w.family===watch.family):[]
 return [...new Set(all.map(w=>w.variant))].map(size=>{
  const same=all.filter(w=>w.variant===size)
  return same.find(w=>w.dial===watch.dial)??same[0]
 })
}

/** The same watch and size with its other dials, itself included. Empty when it comes with one dial. */
export function dialsOf({family,variant,dial}:WatchEntry){
 return dial?WATCHES.filter(w=>w.family===family&&w.variant===variant):[]
}

export function findWatches(query:string,brand:string,type:string){
 const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 const terms=query.trim().split(/\s+/).map(normalize)
 return WATCHES.filter(w=>{
  if((brand&&w.brand!==brand)||(type&&w.type!==type))return false
  const fields=[w.brand,w.title,w.name,w.label,w.reference,w.size,w.material,w.type,w.dial??''].map(normalize)
  return terms.every(term=>fields.some(field=>field.includes(term)))
 })
}
