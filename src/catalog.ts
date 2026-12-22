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
 | 'tissot-prx-38'
 | 'tissot-prx-40'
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

export interface WatchEntry {
 id: WatchId
 brand: string
 type: string
 name: string
 label: string
 reference: string
 size: string
 material: string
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
  reference: '126610LN',
  size: '41 mm',
  material: 'Oystersteel',
  pinionHeight: 11.08,
  beatRate: 28800
 },
 {
  id: 'rolex-submariner',
  brand: 'Rolex',
  type: 'Diver',
  name: 'Submariner',
  label: 'Submariner · 41 mm',
  reference: '124060',
  size: '41 mm',
  material: 'Oystersteel',
  pinionHeight: 11.08,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-36',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 36',
  label: 'Datejust 36 · Mint green · Fluted · Jubilee',
  reference: '126234-0051',
  size: '36 mm',
  material: 'Oystersteel & White Gold',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-41',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 41',
  label: 'Datejust 41 · Bright blue · Fluted · Jubilee',
  reference: '126334-0002',
  size: '41 mm',
  material: 'Oystersteel & White Gold',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-36-smooth',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 36',
  label: 'Datejust 36 · Silver · Domed · Oyster',
  reference: '126200-0002',
  size: '36 mm',
  material: 'Oystersteel',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-datejust-41-smooth',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Datejust 41',
  label: 'Datejust 41 · Bright black · Smooth · Oyster',
  reference: '126300-0011',
  size: '41 mm',
  material: 'Oystersteel',
  pinionHeight: 10.88,
  beatRate: 28800
 },
 {
  id: 'rolex-day-date-36',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Day-Date 36',
  label: 'Day-Date 36 · Champagne',
  reference: '128238-0008',
  size: '36 mm',
  material: 'Yellow gold · President',
  pinionHeight: 11.18,
  beatRate: 28800
 },
 {
  id: 'rolex-day-date-40',
  brand: 'Rolex',
  type: 'Dress',
  name: 'Day-Date 40',
  label: 'Day-Date 40 · Olive',
  reference: '228235-0025',
  size: '40 mm',
  material: 'Everose gold · President',
  pinionHeight: 11.18,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-batman',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Batman"',
  label: 'Batman · 40 mm · Oyster',
  reference: '126710BLNR',
  size: '40 mm',
  material: 'Oystersteel',
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-pepsi',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Pepsi"',
  label: 'Pepsi · 40 mm · Jubilee',
  reference: '126710BLRO',
  size: '40 mm',
  material: 'Oystersteel',
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-root-beer',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Root Beer"',
  label: 'Root Beer · 40 mm · Oyster',
  reference: '126711CHNR',
  size: '40 mm',
  material: 'Oystersteel & Everose gold',
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-gmt-bruce-wayne',
  brand: 'Rolex',
  type: 'GMT',
  name: 'GMT-Master II "Bruce Wayne"',
  label: 'Bruce Wayne · 40 mm · Jubilee',
  reference: '126710GRNR',
  size: '40 mm',
  material: 'Oystersteel',
  pinionHeight: 10.78,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-panda',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona',
  label: 'Daytona Panda · 40 mm',
  reference: '126500LN',
  size: '40 mm',
  material: 'Oystersteel · Cerachrom',
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-black',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona Black',
  label: 'Daytona Black · 40 mm',
  reference: '126500LN-0002',
  size: '40 mm',
  material: 'Oystersteel · Cerachrom',
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'rolex-daytona-ice-blue',
  brand: 'Rolex',
  type: 'Chronograph',
  name: 'Cosmograph Daytona Ice Blue',
  label: 'Daytona Ice Blue · 40 mm',
  reference: '126506-0001',
  size: '40 mm',
  material: 'Platinum · Cerachrom',
  pinionHeight: 10.65,
  beatRate: 28800
 },
 {
  id: 'tissot-prx-35',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 35 mm · Steel',
  reference: 'T137.207.11.041.00',
  size: '35 mm',
  material: '316L Steel',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-38',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 38 mm · Titanium',
  reference: 'T137.807.44.041.00',
  size: '38 mm',
  material: 'Titanium',
  pinionHeight: 9.85,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-40',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Powermatic 80',
  label: 'PRX 40 mm · Steel',
  reference: 'T137.407.11.041.00',
  size: '40 mm',
  material: '316L Steel',
  pinionHeight: 9.8,
  beatRate: 21600
 },
 {
  id: 'tissot-prx-carbon',
  brand: 'Tissot',
  type: 'Sport',
  name: 'PRX Forged Carbon',
  label: 'PRX 40.5 mm · Carbon',
  reference: 'T137.907.97.201.00',
  size: '40.5 mm',
  material: 'Forged Carbon',
  pinionHeight: 10.05,
  beatRate: 21600
 },
 {
  id: 'cartier-tank-small',
  brand: 'Cartier',
  type: 'Dress',
  name: 'Tank Must Small',
  label: 'Tank Must Small · 22 mm',
  reference: 'WSTA0042',
  size: '29.5 × 22 mm',
  material: 'Steel · Calfskin',
  pinionHeight: 5.8,
  beatRate: null
 },
 {
  id: 'cartier-tank-large',
  brand: 'Cartier',
  type: 'Dress',
  name: 'Tank Must Large',
  label: 'Tank Must Large · 25.5 mm',
  reference: 'WSTA0041',
  size: '33.7 × 25.5 mm',
  material: 'Steel · Calfskin',
  pinionHeight: 5.8,
  beatRate: null
 },
 {
  id: 'cartier-santos-medium',
  brand: 'Cartier',
  type: 'Sport',
  name: 'Santos de Cartier Medium',
  label: 'Santos Medium · 35.1 mm',
  reference: 'WSSA0029',
  size: '35.1 mm',
  material: 'Steel · SmartLink',
  pinionHeight: 8.4,
  beatRate: 28800
 },
 {
  id: 'cartier-santos-large',
  brand: 'Cartier',
  type: 'Sport',
  name: 'Santos de Cartier Large',
  label: 'Santos Large · 39.8 mm',
  reference: 'WSSA0018',
  size: '39.8 mm',
  material: 'Steel · SmartLink',
  pinionHeight: 8.95,
  beatRate: 28800
 },
 {
  id: 'omega-speedmaster',
  brand: 'Omega',
  type: 'Chronograph',
  name: 'Speedmaster Moonwatch',
  label: 'Speedmaster Pro · 42 mm',
  reference: '310.30.42.50.01.001',
  size: '42 mm',
  material: 'Stainless Steel',
  pinionHeight: 10.6,
  beatRate: 21600
 },
 {
  id: 'tudor-bb58',
  brand: 'Tudor',
  type: 'Diver',
  name: 'Black Bay 58',
  label: 'Black Bay 58 · 39 mm',
  reference: 'M79030N',
  size: '39 mm',
  material: 'Steel · Gilt',
  pinionHeight: 10.1,
  beatRate: 28800
 },
 {
  id: 'tudor-bb54',
  brand: 'Tudor',
  type: 'Diver',
  name: 'Black Bay 54',
  label: 'Black Bay 54 · 37 mm',
  reference: 'M79000N',
  size: '37 mm',
  material: 'Stainless Steel',
  pinionHeight: 9.5,
  beatRate: 28800
 },
 {
  id: 'ap-royaloak-37',
  brand: 'Audemars Piguet',
  type: 'Sport',
  name: 'Royal Oak 37',
  label: 'Royal Oak · 37 mm',
  reference: '15550ST',
  size: '37 mm',
  material: 'Stainless Steel',
  pinionHeight: 8.0,
  beatRate: 28800
 },
 {
  id: 'ap-royaloak-41',
  brand: 'Audemars Piguet',
  type: 'Sport',
  name: 'Royal Oak 41',
  label: 'Royal Oak · 41 mm',
  reference: '15510ST',
  size: '41 mm',
  material: 'Stainless Steel',
  pinionHeight: 9.5,
  beatRate: 28800
 },
 {
  id: 'gs-snowflake',
  brand: 'Grand Seiko',
  type: 'Dress',
  name: 'Heritage "Snowflake"',
  label: 'Snowflake · 41 mm',
  reference: 'SBGA211',
  size: '41 mm',
  material: 'High-Intensity Titanium',
  pinionHeight: 10.6,
  beatRate: 'continuous'
 },
 {
  id: 'gs-shunbun',
  brand: 'Grand Seiko',
  type: 'Sport',
  name: 'Heritage "Shunbun"',
  label: 'Shunbun · 40 mm',
  reference: 'SBGA413',
  size: '40 mm',
  material: '62GS Titanium',
  pinionHeight: 11.4,
  beatRate: 'continuous'
 },
 {
  id: 'patek-calatrava-6119r',
  brand: 'Patek Philippe',
  type: 'Dress',
  name: 'Calatrava',
  label: 'Calatrava 6119R · 39 mm',
  reference: '6119R-001',
  size: '39 mm',
  material: 'Rose gold · Alligator',
  pinionHeight: 7.17,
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

export function findWatches(query:string,brand:string,type:string){
 const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 const terms=query.trim().split(/\s+/).map(normalize)
 return WATCHES.filter(w=>{
  if((brand&&w.brand!==brand)||(type&&w.type!==type))return false
  const fields=[w.brand,w.name,w.label,w.reference,w.size,w.material,w.type].map(normalize)
  return terms.every(term=>fields.some(field=>field.includes(term)))
 })
}
