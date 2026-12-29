#!/usr/bin/env node
/**
 * Everything a fresh reviewer needs to check a watch, in one folder, with the brief.
 *
 *   node scripts/review-pack.mjs <catalogue-id> <front photo> [more photos …] [--no-render]
 *
 * Name the photos that show the exact reference: front, side, clasp, back and whatever else there is.
 * The reviewer gets reviews.local/pack-<id>/brief.md and nothing else.
 */
import {spawnSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {basename,resolve} from 'node:path'
import {WATCHES} from '../src/catalog.ts'

const args=process.argv.slice(2),[id,...photos]=args.filter(a=>!a.startsWith('--'))
const entry=WATCHES.find(w=>w.id===id)
if(!entry||!photos.length){console.error('Usage: node scripts/review-pack.mjs <catalogue-id> <front photo> [more photos …] [--no-render]');process.exit(1)}
const missing=photos.filter(p=>!existsSync(p))
if(missing.length){console.error('No such file: '+missing.join(', '));process.exit(1)}
const run=(cmd,argv)=>{
 const r=spawnSync(cmd,argv,{encoding:'utf8',maxBuffer:16*1024*1024})
 if(r.status){console.error((r.stdout??'')+(r.stderr??''));process.exit(1)}
}
if(!args.includes('--no-render')){
 run('node',['scripts/review-watches.mjs','--sheet',id])
 run('node',['scripts/swap-frames.mjs',id])
}
const dir=`reviews.local/pack-${id}`
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir,{recursive:true})
const files=[]
const take=(from,what)=>{
 if(!existsSync(from))return
 const to=`${dir}/${files.length}-${basename(from)}`
 copyFileSync(from,to)
 files.push(`- ${resolve(to)} : ${what}`)
}
photos.forEach((p,i)=>take(p,i?'photo of the real watch':'photo of the real watch, straight from the front'))
take(`reviews.local/sheet-${id}-dial.png`,'the model: front pair with the photo where possible, daylight and night')
take(`reviews.local/sheet-${id}-views.png`,'the model: angle, both sides, clasp, links, caseback, 13 and 22 cm wrists')
take(`reviews.local/swap-${id}-all.jpg`,'the watch being taken off and put on')
take(`facts/${id}.json`,'sizes and facts of the real watch, and findings that the builder accepted')
const model=`src/watches/models/${entry.model}.ts`
take(model,'the code of the model, to name the likely cause of a fault')

writeFileSync(`${dir}/brief.md`,`# Final check of ${entry.title??entry.brand} (${entry.reference})

You did not build this model. Find what is wrong with it. Do not edit anything.

Look only at these files. Do not explore the repository. To enlarge a place, use
\`python scripts/crop.py\` (its first lines say how) from ${resolve('.')}.

${files.join('\n')}

Compare every part with the photos: outline, bezel to dial, lugs, crown, markers, hands, every word
of print, band and first link, clasp, caseback, finish of each face. Then look for faults that need
no photo: gaps, slivers, clipping, floating or vanishing parts, flat grey or black metal, and fingers
that miss what they hold. A reflection is not a shape, so confirm a finding in a second view.

Answer with at most 12 findings, the most visible first, each in one or two lines: severity (high,
medium or low), where, photo against model with the difference in mm, and the fix. Then one line on
what is right and should not change. If nothing is of high or medium severity, say PASS first.
`)
console.log(resolve(dir,'brief.md'))
