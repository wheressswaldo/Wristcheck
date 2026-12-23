import * as T from 'three'
import {crystal,metal} from './metal.ts'

/** Light of the current scene, for the few hand-written dial shaders. */
export const sceneLight={angle:{value:0},tint:{value:new T.Color()}}

export function sharedStd(opts:T.MeshStandardMaterialParameters){
 const m=new T.MeshStandardMaterial(opts)
 m.userData.shared=true
 return m
}
function sharedBasic(color:number){
 const m=new T.MeshBasicMaterial({color})
 m.userData.shared=true
 return m
}

export function canvasTex(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas')
 el.width=w; el.height=h
 paint(el.getContext('2d')!)
 const tex=new T.CanvasTexture(el)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=16
 return tex
}

interface Glow {material:T.MeshStandardMaterial;colors:T.Color[];boost:number}
const glows:Glow[]=[]
/** Paint that charges in daylight. Colours: day, day fill, night, night glow. */
function lume(day:number,fill:number,night:number,glow:number,boost:number){
 const material=sharedStd({color:day,emissive:fill,roughness:.56,envMapIntensity:.35})
 glows.push({material,colors:[day,fill,night,glow].map(c=>new T.Color(c)),boost})
 return material
}
/** Blend every lume plot between daylight (0) and full glow (1). */
export function setLumePower(power:number){
 const p=T.MathUtils.clamp(power,0,1)
 for(const {material,colors:[day,fill,night,glow],boost} of glows){
  material.color.lerpColors(day,night,p)
  material.emissive.lerpColors(fill,glow,p)
  material.emissiveIntensity=1+p*boost
 }
}

export const MAT={
 steel:metal('steel','polish'),
 steelSatin:metal('steel','satin'),
 steelHand:metal('steel','hand'),
 titanium:metal('titanium','polish'),
 titaniumSatin:metal('titanium','satin'),
 gilt:metal('gilt','polish'),
 giltHand:metal('gilt','hand'),
 bluedHand:metal('blued','hand'),
 pvd:metal('pvd','soft'),
 crystal,
 chromalight:lume(0xcbd3d3,0x474c4d,0x94f3ff,0x1cd4ff,1.65),
 lumeBlue:lume(0xeaf2f0,0x4b565c,0x94f3ff,0x1cd4ff,1.55),
 lumeCyan:lume(0xeaf1ed,0x545f5b,0x9cf8ff,0x2ce6f0,1.25),
 lumeGreen:lume(0xeef2e6,0x525d54,0xc8ffc4,0x46ff52,1.55),
 // Omega's plots look pale green in daylight.
 mintLume:lume(0xdde9d0,0x48523f,0xc8ffc4,0x46ff52,1.55),
 creamLume:lume(0xe8e8c8,0x3a3a26,0xc2ffc6,0x48ff62,1.65),
 darkVoid:sharedBasic(0x07080a),
 blueCabochon:sharedStd({color:0x102c78,roughness:.18,metalness:.15,envMapIntensity:.95})
}
