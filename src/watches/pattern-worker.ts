import {PATTERNS} from './pattern-math.ts'
import type {PatternName} from './pattern-math.ts'

onmessage=({data:[name,a,b]}:MessageEvent<[PatternName,number,number]>)=>{
 const pattern=PATTERNS[name](a,b)
 postMessage(pattern,{transfer:[pattern.colour.buffer,pattern.relief.buffer]})
}
