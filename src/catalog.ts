import {bulgari} from './catalog/bulgari.ts'
import {chanel} from './catalog/chanel.ts'
import {rolex} from './catalog/rolex.ts'
import {tissot} from './catalog/tissot.ts'
import {cartier} from './catalog/cartier.ts'
import {omega} from './catalog/omega.ts'
import {tudor} from './catalog/tudor.ts'
import {audemarsPiguet} from './catalog/audemars-piguet.ts'
import {grandSeiko} from './catalog/grand-seiko.ts'
import {patekPhilippe} from './catalog/patek-philippe.ts'
import {hamilton} from './catalog/hamilton.ts'
import {iwc} from './catalog/iwc.ts'
import {vacheronConstantin} from './catalog/vacheron-constantin.ts'
import {casio} from './catalog/casio.ts'
import {seiko} from './catalog/seiko.ts'
import {apple} from './catalog/apple.ts'
import {citizen} from './catalog/citizen.ts'
import {swatch} from './catalog/swatch.ts'
import {orient} from './catalog/orient.ts'
import {breitling} from './catalog/breitling.ts'
import {movado} from './catalog/movado.ts'
import {vostok} from './catalog/vostok.ts'
import {timex} from './catalog/timex.ts'
import {bulova} from './catalog/bulova.ts'
import {tagHeuer} from './catalog/tag-heuer.ts'

export interface WatchEntry {
 id: string
 /** The file in src/watches/models/ that builds it. */
 model: string
 brand: string
 type: string
 name: string
 label: string
 /** What people call it, brand first, short enough for one line. The size buttons and `size` tell versions apart. */
 title: string
 /** Model or nickname under the thumbnail. Omit brand, size and color. At most 18 characters including spaces. */
 caption: string
 /** US retail price in dollars before tax; for a watch no longer made, the price it came out at. Sources and dates are in docs/WATCH-CATALOGUE.md. */
 price: number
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
 pinionHeight: number
 /** Steps of the seconds hand per hour: 3600 for quartz and digital watches. Null without seconds. */
 beatRate: number | 'continuous' | null
}

const alphabetical=new Intl.Collator('en')
/** One file per brand. The list shows the brands from A to Z, and the watches of each in the order of its file. */
export const WATCHES: WatchEntry[] = [...rolex, ...tissot, ...cartier, ...omega, ...tudor, ...audemarsPiguet, ...grandSeiko, ...patekPhilippe, ...vacheronConstantin, ...hamilton, ...iwc, ...casio, ...seiko, ...citizen, ...apple, ...swatch, ...orient, ...timex, ...bulova, ...tagHeuer, ...vostok, ...movado, ...breitling, ...bulgari, ...chanel].sort((a,b)=>alphabetical.compare(a.brand,b.brand))

/** The watch on the wrist at a first visit. */
export const FIRST_WATCH='rolex-submariner-date'

const ids=new Map(WATCHES.map(w=>[w.id,w]))
export const byId=(id:string)=>ids.get(id)

export function brands(): string[] {
 return [...new Set(WATCHES.map(w => w.brand))]
}

export function typesForBrand(brand: string): string[] {
 return [...new Set(WATCHES.filter(w => w.brand === brand).map(w => w.type))]
}

export function watchesFor(brand: string, type: string): WatchEntry[] {
 return WATCHES.filter(w => w.brand === brand && w.type === type)
}

/** Watches that left the catalogue, and the one that takes their place in saved choices and links. */
const REPLACED:Record<string,string>={
 'tissot-prx-35':'tissot-prx-35-ice-blue',
 'tissot-prx-35-white':'tissot-prx-35-ice-blue',
 'tissot-prx-40':'tissot-prx-40-white',
 'tissot-prx-40-ice-blue':'tissot-prx-40-white'
}

/** The id of a watch to wear, from a saved choice or a link. */
export function knownWatch(id=''){
 return byId(Object.hasOwn(REPLACED,id)?REPLACED[id]:id)?.id
}

/** The same watch in its other sizes, itself included. Empty when it comes in one size. */
export function sizesOf({family}:WatchEntry){
 return family?WATCHES.filter(w=>w.family===family):[]
}

/** The width that a watch is sold as, in whole mm. The measured case can be a millimeter off the size in its name. */
const widths=WATCHES.map(w=>Math.round(Math.min(...w.size.match(/[\d.]+/g)!.map(Number))))
/** The smallest and largest width in the catalogue. */
export const WIDTHS:readonly [number,number]=[widths.reduce((a,b)=>Math.min(a,b)),widths.reduce((a,b)=>Math.max(a,b))]

const normalize=(s:string)=>s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'')
/** What a search looks through, for each watch. Made at the first search, since thousands take a moment. */
let texts:string[]|undefined
/** Watches that match a search, a brand (or any, when empty) and a range of widths, ends included. */
export function findWatches(query:string,brand='',[from,to]=WIDTHS){
 const terms=query.trim().split(/\s+/).map(normalize)
 texts??=WATCHES.map(w=>[w.brand,w.title,w.name,w.caption,w.label,w.reference,w.size,w.material,w.type].map(normalize).join('\n'))
 return WATCHES.filter((w,i)=>(!brand||w.brand===brand)&&widths[i]>=from&&widths[i]<=to&&terms.every(term=>texts![i].includes(term)))
}
