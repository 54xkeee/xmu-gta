import type { Pad } from './landform'

// Westing is negative Z. The grade comes from the same filtered field
// as Lingyun Road. The timber shelter sits on the Swan Pond bank ledge.
export function baminPads(grade:(x:number,z:number)=>number):Pad[]{
 return [
  {id:'Engineering',bounds:[711,798,-1012,-890],height:grade(755,-951),transition:7},
  {id:'CompositeLab',bounds:[808,871,-1014,-936],height:grade(839,-975),transition:6},
  {id:'BaminYuan',bounds:[1046,1069,-694,-658],height:grade(1057,-676),transition:6},
  {id:'Golf',bounds:[617,631,-1144,-1048],height:grade(624,-1096),transition:6},
  {id:'Lakeside',bounds:[907,916,-795,-777],height:12.695786685943592,transition:5}
 ]
}
