import plan from './bamin.json'

export const baminWalls=plan.walls as [number,number,number,number,number][]
export function inBaminWall(x:number,z:number,r:number){
 if(x<607-r||x>1100+r||z> -645+r||z< -1206-r)return false
 return baminWalls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h),dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

export const baminPaths=[
  [[915.5,786],[916,780],[922,779],[938,775],[945,774],[935,767],[923,758],[917,757]],
  [[1048,680],[1029,675],[1021,675],[1010,680],[983,681],[964,693],[952,695],[941,697]],
  [[714,936],[695,905],[647,897],[603,932],[548,940]]
 ]

export function drawBaminPaths(c:CanvasRenderingContext2D){
 c.save()
 c.fillStyle='#0000eb'
 for(const [x,w,l,d] of [[711,891,87,121],[808,936,63,78],[1046,658,23,36],[907,777,9,18],
    [690,905,26,9],[712,1012,127,22],[793,944,17,36],[617,1035,15,109]]){
  c.fillRect(x,-w-d,l,d)
 }
 c.lineWidth=3.1
 c.strokeStyle=c.fillStyle
 for(const path of baminPaths){
  c.beginPath()
  for(const [x,w] of path)c.lineTo(x,-w)
  c.stroke()
 }
 c.restore()
}
