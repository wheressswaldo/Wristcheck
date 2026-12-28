/** Unpack a file that scripts/arm/squeeze.py wrote. */
export async function unpack(name:string){
 const response=await fetch(`./${name}.bin${name==='arm-female'?'?v=plates-1':''}`)
 if(!response.ok)throw new Error(`${name}.bin: ${response.status}`)
 return new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

/** Remember what a loader gave for each name, but let a failed one try again. */
export function once<K,V>(load:(name:K)=>Promise<V>){
 const known=new Map<K,Promise<V>>()
 return (name:K)=>{
  let part=known.get(name)
  if(!part){
   part=load(name)
   known.set(name,part)
   part.catch(()=>known.delete(name))
  }
  return part
 }
}
