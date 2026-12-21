export const wristAngle = .47

// Screen Y points down. Undo the wrist's diagonal pose before applying local rotations.
export function wristDelta(right:number, down:number,angle=wristAngle){
 const c=Math.cos(angle),s=Math.sin(angle)
 return {roll:s*right+c*down, tilt:c*right-s*down}
}
import type {Object3D} from 'three'

export function centerDial(arm:Object3D,height:number){
 arm.position.set(0,0,-height).applyQuaternion(arm.quaternion)
}
