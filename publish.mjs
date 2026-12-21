import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'

// Publish only the built site, preserving the previous Pages history.
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const ref='refs/heads/gh-pages'
const previous=git('ls-remote','origin',ref).split(/\s/)[0]
if(previous)git('fetch','origin',ref)
writeFileSync('dist/.nojekyll','')
git('add','--force','--','dist')
let tree
try {
 tree=git('write-tree','--prefix=dist/')
} finally {
 git('restore','--staged','--','dist')
}
const commit=git('commit-tree',tree,...(previous?['-p',previous]:[]),'-m','Publish '+git('rev-parse','--short','HEAD'))
git('push','origin',commit+':'+ref)
