#!/usr/bin/env node
/**
 * Quiet all-in-one verification gate for a watch model.
 * Runs the required checks in order, suppressing noisy passing logs and printing
 * full output only for any step that fails (saving hundreds of tokens per watch).
 *
 * Usage:
 *   node scripts/check-watch.mjs <catalogue-id> [--no-swap] [--no-scale] [--no-preview]
 */
import {spawnSync} from 'node:child_process'

const args=process.argv.slice(2)
const id=args.find(a=>!a.startsWith('--'))
if(!id){
 console.error('Usage: node scripts/check-watch.mjs <catalogue-id> [--no-swap] [--no-scale] [--no-preview]')
 process.exit(1)
}
const skip=new Set(args.filter(a=>a.startsWith('--')))

const steps=[
 {name:'npm test',cmd:'npm',argv:['test']},
 {name:'npm run build',cmd:'npm',argv:['run','build']},
 {name:`validate-watch ${id}`,cmd:'node',argv:['scripts/validate-watch.mjs',id]},
 !skip.has('--no-scale')&&{name:'tests/scale.mjs',cmd:'node',argv:['tests/scale.mjs']},
 !skip.has('--no-swap')&&{name:`swap.mjs ${id} (17 cm)`,cmd:'node',argv:['tests/swap.mjs'],env:{ONLY:id}},
 !skip.has('--no-swap')&&{name:`swap.mjs ${id} (14 cm)`,cmd:'node',argv:['tests/swap.mjs'],env:{ONLY:id,CM:'14'}},
 !skip.has('--no-swap')&&{name:`swap.mjs ${id} (20 cm)`,cmd:'node',argv:['tests/swap.mjs'],env:{ONLY:id,CM:'20'}},
 !skip.has('--no-preview')&&{name:'tests/preview.mjs',cmd:'node',argv:['tests/preview.mjs']}
].filter(Boolean)

let failed=false
for(const step of steps){
 const t0=Date.now()
 const res=spawnSync(step.cmd,step.argv,{
  shell:process.platform==='win32'&&step.cmd==='npm',
  env:{...process.env,...(step.env??{})},
  encoding:'utf8',
  maxBuffer:16*1024*1024
 })
 const sec=((Date.now()-t0)/1000).toFixed(1)
 const out=((res.stdout??'')+'\n'+(res.stderr??'')).trim()
 if(res.status===0){
  // Print compact single-line summary for each passing step.
  const summary=step.name.startsWith('validate-watch')
   ?out.split(/\r?\n/).find(l=>/^(PASS|LOOK|FAIL)\b/.test(l))??'PASS'
   :step.name.startsWith('swap.mjs')
    ?out.split(/\r?\n/).filter(l=>/^ok\b/.test(l)).map(l=>l.replace(/\s+/g,' ').trim()).join(' | ')
    :step.name==='npm test'
     ?out.split(/\r?\n/).filter(l=>/ℹ (tests|pass|fail)\b/.test(l)).join(', ')
     :step.name==='tests/scale.mjs'
      ?out.split(/\r?\n/).filter(l=>/watches:/.test(l)).join(' | ')
      :'ok'
  console.log(`PASS  ${step.name.padEnd(28)} ${sec.padStart(5)}s  ${summary}`)
 }else{
  failed=true
  console.error(`FAIL  ${step.name.padEnd(28)} ${sec.padStart(5)}s  (exit ${res.status})`)
  console.error('--- output ---')
  console.error(out)
  console.error('--------------')
  break
 }
}
process.exit(failed?1:0)
