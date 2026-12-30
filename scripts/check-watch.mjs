#!/usr/bin/env node
/**
 * Quiet all-in-one verification gate for a watch model.
 * Runs the required checks in order, suppressing noisy passing logs and printing
 * full output only for any step that fails (saving hundreds of tokens per watch).
 *
 * The tests of the app itself (tests/preview.mjs and tests/scale.mjs) run only when the app
 * differs from origin/main. A watch model and its catalogue entry are not the app.
 * The three wrist sizes of the watch change run at the same time.
 *
 * Usage:
 *   node scripts/check-watch.mjs <catalogue-id> [--app] [--no-swap] [--no-scale] [--no-preview]
 *
 *   --app  run the tests of the app even if it did not change
 */
import {spawn,spawnSync} from 'node:child_process'

const args=process.argv.slice(2)
const id=args.find(a=>!a.startsWith('--'))
if(!id){
 console.error('Usage: node scripts/check-watch.mjs <catalogue-id> [--app] [--no-swap] [--no-scale] [--no-preview]')
 process.exit(1)
}
const skip=new Set(args.filter(a=>a.startsWith('--')))

/** Whether a file belongs to the app: its code, pages, assets, packages or its own two tests. */
const isApp=file=>/^(src\/|public\/|index\.html$|package(-lock)?\.json$|tsconfig\.json$|vite\.config\.|tests\/(preview|scale)\.mjs$)/.test(file)
 &&!/^(src\/(catalog|watches\/(models|brands|print))\/|public\/watches\/)/.test(file)
/** Whether the app differs from where this work left origin/main. When git can't tell, it counts as changed. */
function appChanged(){
 const git=(...argv)=>{
  const r=spawnSync('git',argv,{encoding:'utf8',maxBuffer:16*1024*1024})
  return r.status===0?r.stdout.trim():null
 }
 const base=git('merge-base','HEAD','origin/main')
 const changed=base&&git('diff','--name-only','--no-renames',base),added=git('ls-files','--others','--exclude-standard')
 if(!base||changed===null||added===null)return true
 return (changed+'\n'+added).split('\n').some(isApp)
}
const app=skip.has('--app')||appChanged()

const swaps=!skip.has('--no-swap')
// Each entry is a step, or a list of steps that run at the same time.
const steps=[
 {name:'npm test',cmd:'npm',argv:['test']},
 {name:'npm run build',cmd:'npm',argv:['run','build']},
 // The watch change is left to swap.mjs below, which tries it more thoroughly.
 {name:`validate-watch ${id}`,cmd:'node',argv:['scripts/validate-watch.mjs',id,...swaps?['--no-swap']:[]]},
 app&&!skip.has('--no-scale')&&{name:'tests/scale.mjs',cmd:'node',argv:['tests/scale.mjs']},
 swaps&&[['17',{}],['14',{CM:'14'}],['20',{CM:'20'}]].map(([cm,env])=>({name:`swap.mjs ${id} (${cm} cm)`,cmd:'node',argv:['tests/swap.mjs'],env:{ONLY:id,...env}})),
 app&&!skip.has('--no-preview')&&{name:'tests/preview.mjs',cmd:'node',argv:['tests/preview.mjs']}
].filter(Boolean)

const run=step=>new Promise(done=>{
 const t0=Date.now(),child=spawn(step.cmd,step.argv,{
  shell:process.platform==='win32'&&step.cmd==='npm',
  env:{...process.env,...(step.env??{})}
 })
 let out=''
 for(const stream of [child.stdout,child.stderr])stream.setEncoding('utf8').on('data',text=>{out+=text})
 const end=status=>done({step,status,out:out.trim(),sec:((Date.now()-t0)/1000).toFixed(1)})
 child.on('error',e=>{out+=e.message; end(1)})
 child.on('close',end)
})

let failed=false
for(const group of steps){
 for(const {step,status,out,sec} of await Promise.all([group].flat().map(run))){
  if(status===0){
   // Print compact single-line summary for each passing step.
   const summary=step.name.startsWith('validate-watch')
    ?out.split(/\r?\n/).find(l=>/^(PASS|LOOK|FAIL)\b/.test(l))??'PASS'
    :step.name.startsWith('swap.mjs')
     ?out.split(/\r?\n/).filter(l=>/^ok\b/.test(l)).map(l=>l.replace(/\s+/g,' ').trim()).join(' | ')
     :step.name==='npm test'
      ?out.split(/\r?\n/).filter(l=>/(ℹ|#) (tests|pass|fail)\b/.test(l)).join(', ')
      :step.name==='tests/scale.mjs'
       ?out.split(/\r?\n/).filter(l=>/watches:/.test(l)).join(' | ')
       :'ok'
   console.log(`PASS  ${step.name.padEnd(28)} ${sec.padStart(5)}s  ${summary}`)
  }else{
   failed=true
   console.error(`FAIL  ${step.name.padEnd(28)} ${sec.padStart(5)}s  (exit ${status})`)
   console.error('--- output ---')
   console.error(out)
   console.error('--------------')
  }
 }
 if(failed)break
}
if(!app)console.log('The app is as on origin/main, so tests/preview.mjs and tests/scale.mjs were left out. --app runs them.')
process.exit(failed?1:0)
