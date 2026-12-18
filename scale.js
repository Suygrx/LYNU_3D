// Approximate inner campus parcel, including 月明湾 and water, excluding city streets.
export const parcel=[
 [159,362],[165,341],[184,324],[306,297],[514,266],[737,240],
 [960,221],[1250,199],[1600,173],[1980,144],[2410,112],
 [2432,117],[2451,134],[2460,156],[2460,2242],[2452,2263],
 [2437,2282],[2414,2291],[1781,2342],[1253,2383],[750,2424],
 [217,2465],[196,2460],[175,2447],[160,2427],[158,2408]
]
export const pixelArea=Math.abs(parcel.reduce((sum,[u,v],i)=>{
 const [x,y]=parcel[(i+1)%parcel.length]
 return sum+u*y-v*x
},0))/2
export const area=2850*10000/15
export const metresPerUnit=2*Math.sqrt(area/pixelArea)
export function distance(points,scale){
 let length=0
 for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
 return length*scale
}
