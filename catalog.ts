export type WatchId =
 | 'rolex-submariner-date'
 | 'rolex-submariner'
 | 'tissot-prx-35'
 | 'tissot-prx-38'
 | 'tissot-prx-40'
 | 'tissot-prx-carbon'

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
  pinionHeight: 11.08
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
  pinionHeight: 11.08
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
  pinionHeight: 9.8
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
  pinionHeight: 9.85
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
  pinionHeight: 9.8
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
  pinionHeight: 10.05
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
