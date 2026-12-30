#!/usr/bin/env node
/**
 * Publish a committed watch: rebase on the newest main, push, deploy and wait for the live site.
 * It prints a few lines, and the full output only of a step that fails.
 *
 *   node scripts/ship.mjs <catalogue-id> [--dry-run]
 */
import {execFileSync,spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

const SITE='https://wheressswaldo.github.io/Wristchecker/'
// The address until the repository is renamed on GitHub. Remove it after that.
const FORMER='https://wheressswaldo.github.io/Wristcheck/'
const args=process.argv.slice(2),id=args.find(a=>!a.startsWith('--')),dry=args.includes('--dry-run')
if(!id){console.error('Usage: node scripts/ship.mjs <catalogue-id> [--dry-run]');process.exit(1)}
const run=(cmd,argv)=>spawnSync(cmd,argv,{encoding:'utf8',maxBuffer:32*1024*1024,shell:process.platform==='win32'&&cmd==='npm'})
const stop=(what,r)=>{console.error(what);if(r)console.error(((r.stdout??'')+(r.stderr??'')).trim().split('\n').slice(-40).join('\n'));process.exit(1)}
const must=(what,cmd,argv)=>{const r=run(cmd,argv);if(r.status)stop(what+' failed',r);return r.stdout.trim()}
const git=(...argv)=>must('git '+argv[0],'git',argv)

if(git('status','--porcelain','--untracked-files=no'))stop('Commit your changes first.')
// A rebase in a shallow clone can silently bring back removed code.
if(git('rev-parse','--is-shallow-repository')==='true')git('fetch','-q','--unshallow','origin','main')
const rebase=()=>{
 git('fetch','-q','origin','main')
 if(!+git('rev-list','--count','HEAD..origin/main'))return false
 const r=run('git',['rebase','-q','origin/main'])
 if(r.status){
  const files=git('diff','--name-only','--diff-filter=U')
  run('git',['rebase','--abort'])
  stop('The rebase on origin/main has conflicts in:\n'+files+'\nRebase by hand, run the checks again, then ship.')
 }
 return true
}
if(rebase()){
 console.log('rebased on newer main')
 must('validate-watch after the rebase','node',['scripts/validate-watch.mjs',id])
}
must('npm test','npm',['test'])
must('npm run build','npm',['run','build'])
if(dry){console.log('dry run: tests and build pass, nothing pushed');process.exit(0)}

let pushed=false
for(let i=0;i<3&&!pushed;i++){
 pushed=!run('git',['push','-q','origin','HEAD:main']).status
 if(!pushed)rebase()
}
if(!pushed)stop('The push was refused three times.')
const head=git('rev-parse','HEAD')
if(!git('ls-remote','origin','refs/heads/main').startsWith(head))stop('origin/main is not this commit.')
console.log('pushed '+head.slice(0,7))
// Deploy from the newest main, so that watches which others just added stay on the site.
if(rebase())must('npm test','npm',['test'])
must('npm run deploy','npm',['run','deploy'])
console.log('deployed')

const script=/assets\/index-[\w-]+\.js/,built=script.exec(readFileSync('dist/index.html','utf8'))?.[0]
const curl=url=>{const r=run('curl',['-sL','-m','20',url]);return r.status?'':r.stdout}
for(let i=0;i<20;i++){
 for(const site of [SITE,FORMER])if(curl(site+'?v='+head.slice(0,7)+i).includes(built)){
  console.log('live: '+site+'?v='+head.slice(0,7))
  process.exit(0)
 }
 execFileSync(process.execPath,['-e','setTimeout(()=>{},12000)'])
}
console.log('The site still serves the old build. It can take some minutes, so check again: '+SITE+'?v='+head.slice(0,7))
