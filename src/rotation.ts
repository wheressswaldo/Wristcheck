import {MathUtils} from 'three'

/**
 * How a left wrist turns, seen by the person wearing the watch. It rests with the
 * watch up, and from there it only turns one way: the dial rolls away over the
 * top until the underside and the clasp face the wearer. Roll is therefore
 * negative, and zero is a flat dial.
 */
export const PALM_UP=-Math.PI
export const MAX_TILT=.6

/** Hold a roll between the resting pose and the underside. */
export const limitRoll=(roll:number,rest:number)=>MathUtils.clamp(roll,PALM_UP,rest)
export const limitTilt=(tilt:number)=>MathUtils.clamp(tilt,-MAX_TILT,MAX_TILT)

/** Turn a drag on the screen, where Y points down, into roll and tilt of an arm that lies at an angle. */
export function wristDelta(right:number,down:number,angle:number){
 const c=Math.cos(angle),s=Math.sin(angle)
 return {roll:s*right+c*down,tilt:c*right-s*down}
}

/** How far the wrist has turned: 0 with the watch up, 1 with the underside up. */
export const turned=(roll:number)=>(1-Math.cos(roll))/2
