#!/usr/bin/env node
/**
 * What the shared builders offer, without opening their files.
 *
 *   node scripts/api.mjs                       every signature, options and first comment line
 *   node scripts/api.mjs clasp strap           only these files of src/watches
 *   node scripts/api.mjs oysterlock flutedCrown  the whole source of these exports
 *   node scripts/api.mjs MAT                   the names in a table
 */
import {readFileSync,readdirSync} from 'node:fs'

const DIR='src/watches/'
const COMMON=['geometry','case','materials','metal','dial-print','calendar','sunray','engraving','wrist','links','bracelet','bracelet-styles','strap','clasp']
const args=process.argv.slice(2)
const files=readdirSync(DIR).filter(f=>f.endsWith('.ts')).map(f=>f.slice(0,-3))
const brands=readdirSync(DIR+'brands').filter(f=>f.endsWith('.ts')).map(f=>'brands/'+f.slice(0,-3))
const read=name=>readFileSync(DIR+name+'.ts','utf8').split(/\r?\n/)

/** Top level code is not indented, so a declaration ends at the next line that starts with a closing bracket. */
function declarations(name){
 const lines=read(name),out=[]
 lines.forEach((line,i)=>{
  const m=/^export (?:abstract |async )?(function|const|class|interface|type) (\w+)/.exec(line)
  if(!m)return
  const open=/[{([]\s*$/.test(line)||/=>\s*$/.test(line)
  let end=i
  if(open){end=lines.findIndex((l,k)=>k>i&&/^[}\])]/.test(l));if(end<0)end=lines.length-1}
  let from=i
  while(from>0&&/^(\/\*\*|\s\*|\/\/)/.test(lines[from-1]))from--
  out.push({kind:m[1],name:m[2],comment:lines.slice(from,i),lines:lines.slice(i,end+1)})
 })
 return out
}
const cut=(text,n)=>text.length>n?text.slice(0,n)+'…':text
const note=comment=>{
 const text=comment.join(' ').replace(/\/\*\*|\*\/|^\s*\*|\/\//g,'').replace(/\s+/g,' ').trim()
 return text?'  // '+cut(text.split(/(?<=\.) /)[0],150):''
}
function brief({kind,name,comment,lines}){
 const first=lines[0].replace(/^export /,'')
 // Options have to be known in full. Everything else is its first line.
 if(kind==='interface')return cut(lines.map(l=>l.replace(/^export /,'').trim()).join(' ').replace(/\s*\/\*\* ?(.*?) ?\*\//g,' /*$1*/'),1500)+note(comment)
 if(kind==='class')return first+' '+lines.slice(1).filter(l=>/^ (?!private|\/|\*)\w[\w<>]*\(.*\{/.test(l)).map(l=>cut(l.trim().replace(/\{.*$/,''),130)).join('; ')+note(comment)
 return cut(first.replace(/\{\s*$/,''),260)+note(comment)
}

const modules=args.filter(a=>files.includes(a)||brands.includes(a)),names=args.filter(a=>!modules.includes(a))
if(names.length){
 const all=[...files,...brands].flatMap(file=>declarations(file).map(d=>({...d,file})))
 for(const name of names){
  const hits=all.filter(d=>d.name===name)
  if(!hits.length){
   console.log(`${name}: no such export. Similar: ${all.filter(d=>d.name.toLowerCase().includes(name.toLowerCase())).map(d=>d.file+'.ts '+d.name).slice(0,12).join(', ')||'none'}`)
   process.exitCode=1
  }
  for(const {file,comment,lines} of hits){
   const table=lines.length>25&&lines.slice(1,-1).every(l=>/^ /.test(l)||!l)&&/^export const \w+(:[^=]+)?=\{$/.test(lines[0])
   console.log(`## ${file}.ts`)
   console.log(table?lines[0]+' '+lines.map(l=>/^ (\w+):/.exec(l)?.[1]).filter(Boolean).join(', ')+' }':[...comment,...lines].map(l=>cut(l,400)).join('\n'))
  }
 }
}
for(const name of modules.length?modules:names.length?[]:COMMON){
 console.log(`## ${name}.ts`)
 for(const d of declarations(name))if(d.kind!=='type'||modules.length)console.log(brief(d))
}
if(!args.length){
 console.log('## Other files: '+files.filter(f=>!COMMON.includes(f)).join(', '))
 console.log('## Brand kits: '+brands.join(', '))
 console.log('Source of single exports: node scripts/api.mjs <export …>')
}
