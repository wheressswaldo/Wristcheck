import * as T from 'three'
import {HANDS} from '../clock.ts'

const Z=new T.Vector3(0,0,1)

/** What a material reads from the frame of its mesh, and so which meshes may share one. */
function frameOf(material:T.Material,matrix:T.Matrix4){
 const turn=new T.Quaternion()
 matrix.decompose(new T.Vector3(),turn,new T.Vector3())
 const defines=(material instanceof T.ShaderMaterial?material.defines:null) as Record<string,number>|null
 // Dial furniture and two-colour ceramic use the distance from the centre of the mesh.
 if(defines?.CROWNED||defines?.CERAMIC)return null
 // Brushed grain follows the axes. The other finishes only need to know which way is out.
 if(!defines?.SATIN&&(!(material instanceof T.ShaderMaterial)||Z.clone().applyQuaternion(turn).z>.9999))turn.identity()
 return turn
}

/**
 * Join the still parts of a watch that share a material, so that the graphics card gets far fewer draw calls.
 * Named parts, such as the band and the clasp, stay as they are, with everything in them. A hand is joined within itself.
 */
function mergeParts(root:T.Object3D){
 root.updateMatrixWorld(true)
 const home=root.matrixWorld.clone().invert(),sets=new Map<string,{turn:T.Quaternion;parts:[T.Mesh,T.Matrix4][]}>()
 const visit=(parent:T.Object3D)=>{
  for(const child of parent.children){
   if(child.name||!child.visible)continue
   visit(child)
   if(!(child instanceof T.Mesh)||child.children.length||child.renderOrder||Array.isArray(child.material)||child.material.transparent)continue
   const matrix=home.clone().multiply(child.matrixWorld),turn=frameOf(child.material,matrix)
   if(!turn||matrix.determinant()<0)continue
   const {uuid}=child.material as T.Material
   const extra=Object.keys(child.geometry.attributes).filter(name=>name!=='uv').sort()
   const key=[uuid,child.castShadow,child.receiveShadow,extra,...turn.toArray().map(n=>Math.round(n*1e3)+0)].join()
   const set=sets.get(key)??{turn,parts:[]}
   set.parts.push([child,matrix])
   sets.set(key,set)
  }
 }
 visit(root)
 for(const {turn,parts} of sets.values()){
  if(parts.length<2)continue
  const [first]=parts[0],back=new T.Matrix4().makeRotationFromQuaternion(turn.clone().invert())
  const vertices=parts.reduce((n,[{geometry}])=>n+geometry.attributes.position.count,0)
  const merged=new T.BufferGeometry(),index:number[]=[]
  for(const [name,{itemSize}] of Object.entries(first.geometry.attributes))
   merged.setAttribute(name,new T.BufferAttribute(new Float32Array(vertices*itemSize),itemSize))
  let start=0
  for(const [mesh,matrix] of parts){
   const geometry=mesh.geometry.clone().applyMatrix4(back.clone().multiply(matrix)),{count}=geometry.attributes.position
   for(const name in merged.attributes){
    const from=geometry.attributes[name],{array,itemSize}=merged.attributes[name]
    if(from)array.set(from.array,start*itemSize)
   }
   for(let i=0;i<(geometry.index?.count??count);i++)index.push(start+(geometry.index?.getX(i)??i))
   start+=count
   mesh.removeFromParent()
  }
  merged.setIndex(index)
  const mesh=new T.Mesh(merged,first.material)
  mesh.quaternion.copy(turn)
  mesh.castShadow=first.castShadow; mesh.receiveShadow=first.receiveShadow
  root.add(mesh)
 }
}

/** Join the parts of a finished watch, and those of each of its hands. */
export function mergeWatch(watch:T.Object3D){
 mergeParts(watch)
 for(const name of HANDS){
  const hand=watch.getObjectByName(name)
  if(hand)mergeParts(hand)
 }
}
