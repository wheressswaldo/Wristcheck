export interface WatchEntry {
 id: string
 /** Path under src/watches/models/ without .ts (flat like 'murph' or nested like 'hamilton/murph'). */
 model: string
 brand: string
 type: string
 name: string
 label: string
 /** What people call it, brand first, short enough for one line. The size buttons and `size` tell versions apart. */
 title: string
 /** Model or nickname under the thumbnail. Omit brand and color. No two watches share one: add the size when they would. At most 18 characters including spaces. */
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

/** Auto-load every brand file under src/catalog/*.ts in both Vite (browser) and Node 24 (tests/scripts). */
function loadCatalogs(): WatchEntry[] {
 try {
  // Vite statically rewrites `import.meta.glob(...)` to eager ES imports; in Node 24 `import.meta.glob` is undefined and falls into catch.
  return Object.values(import.meta.glob<Record<string, WatchEntry[]>>('./catalog/*.ts', {eager: true}))
   .flatMap(mod => Object.values(mod).flat())
 } catch {
  // Direct Node 24 execution outside Vite; use getBuiltinModule + dynamic subdir string so Vite bundles zero Node built-ins or assets.
  const getBuiltin = (globalThis as {process?: {getBuiltinModule?: (id: string) => unknown}}).process?.getBuiltinModule
  const fs = getBuiltin?.('node:fs') as {readdirSync(p: URL): string[]} | undefined
  const mod = getBuiltin?.('node:module') as {createRequire(url: string): (id: string) => Record<string, WatchEntry[]>} | undefined
  if (!fs || !mod) return []
  const req = mod.createRequire(import.meta.url)
  const sub = './catalog/'
  const dir = new URL(sub, import.meta.url)
  return fs.readdirSync(dir).filter(f => f.endsWith('.ts')).sort().flatMap(f => Object.values(req(sub + f)).flat())
 }
}

const alphabetical = new Intl.Collator('en')
/** One file per brand under src/catalog/. Brands sort A–Z; watches keep their brand file's order. */
export const WATCHES: WatchEntry[] = [...loadCatalogs()].sort((a, b) => alphabetical.compare(a.brand, b.brand))

/** The watch on the wrist at a first visit. */
export const FIRST_WATCH = 'rolex-submariner-date'

const ids = new Map(WATCHES.map(w => [w.id, w]))
export const byId = (id: string) => ids.get(id)

const families = new Map<string, WatchEntry[]>()
for (const w of WATCHES) {
 if (!w.family) continue
 let group = families.get(w.family)
 if (!group) families.set(w.family, group = [])
 group.push(w)
}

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
const REPLACED: Record<string, string> = {
 'tissot-prx-35': 'tissot-prx-35-ice-blue',
 'tissot-prx-35-white': 'tissot-prx-35-ice-blue',
 'tissot-prx-40': 'tissot-prx-40-white',
 'tissot-prx-40-ice-blue': 'tissot-prx-40-white',
 'doxa-sub-300t': 'doxa-sub-300'
}

/** The id of a watch to wear, from a saved choice or a link. */
export function knownWatch(id = '') {
 return byId(Object.hasOwn(REPLACED, id) ? REPLACED[id] : id)?.id
}

/** The same watch in its other sizes, itself included. Empty when it comes in one size. */
export function sizesOf({family}: WatchEntry) {
 return family ? (families.get(family) ?? []) : []
}

/** The width that a watch is sold as, in whole mm. The measured case can be a millimeter off the size in its name. */
const widths = WATCHES.map(w => Math.round(Math.min(...w.size.match(/[\d.]+/g)!.map(Number))))
/** The smallest and largest width in the catalogue. */
export const WIDTHS: readonly [number, number] = [widths.reduce((a, b) => Math.min(a, b)), widths.reduce((a, b) => Math.max(a, b))]

const normalize = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')
/** What a search looks through, for each watch. Made at the first search, since thousands take a moment. */
let texts: string[] | undefined
/** Watches that match a search, a brand (or any, when empty) and a range of widths, ends included. */
export function findWatches(query: string, brand = '', [from, to] = WIDTHS) {
 const terms = query.trim().split(/\s+/).map(normalize)
 texts ??= WATCHES.map(w => [w.brand, w.title, w.name, w.caption, w.label, w.reference, w.size, w.material, w.type].map(normalize).join('\n'))
 return WATCHES.filter((w, i) => (!brand || w.brand === brand) && widths[i] >= from && widths[i] <= to && terms.every(term => texts![i].includes(term)))
}
