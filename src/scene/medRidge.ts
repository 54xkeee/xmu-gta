import {smooth,mix} from './landform'
import {relief} from './terrain'

// The 30 m survey does not resolve the narrow ridge beside the observatory.
// Tie its crest to the smoothed datum, retaining the original regional slope.
export const summit=[-57.5,-1264.5] as const
export const hillRise=4.8
export function ridge(x:number,z:number,crest:number){
 const r=Math.hypot(x-summit[0],z-summit[1])
 return mix(crest,relief(x,z),smooth((r-22)/23))
}
export function trail(t:number,r=0){
 const a=3*Math.PI*t,d=44-23*t+r
 return [summit[0]+d*Math.cos(a),summit[1]-d*Math.sin(a)] as const
}
