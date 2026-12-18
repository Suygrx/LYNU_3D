import grid from './greenery.js'
import {X,Z,fields,buildings} from './layout.js'
export function plant({part,box,rand,white,plan,roads,walls,valid,crossing,onRoad,views,tree,terrain}){
 const counts={trees:0,shrubs:0,hedges:0,beds:0}
 const inView=(x,z)=>views.some(([a,b,c,d])=>{
  const u=c-a,v=d-b,k=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return (x-a-k*u)**2+(z-b-k*v)**2<15
 })
 const gap=(x,z,pad)=>walls.some(([l,r,t,b])=>x>l-pad&&x<r+pad&&z>t-pad&&z<b+pad)
 const open=(x,z,pad)=>{
  if(terrain.height(x,z)>-.049||Math.hypot(x-756.5,Math.max(0,Math.abs(z-154.5)-33.5))<53+pad)return false
  if(terrain.distance(x,z)<3.8||!valid(x,z)||crossing(x,z,5)||onRoad(x,z,pad)||gap(x,z,pad)||inView(x,z))return false
  if(fields.some(([u,v,a,b])=>Math.abs(X(u)-x)<a/2+pad&&Math.abs(Z(v)-z)<b/2+pad))return false
  if(x>540&&x<660&&z>708||Math.abs(x-600)<28&&z>315&&z<373||z>1120&&Math.abs(x-600)<56)return false
  if(buildings.some(b=>(b.name||b.h===18)&&z>b.z+b.d/2&&z<b.z+b.d/2+19&&Math.abs(x-b.x)<(b.name?10:4)))return false
  return true
 }
 const placed=new Set()
 function free(x,z){
  const k=Math.floor(x/4)*1000+Math.floor(z/4)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(placed.has(k+i*1000+j))return false
  placed.add(k);return true
 }
 function bush(x,z,r){
  const h=r*(.51+.27*rand())
  part('leaf',rand()<.5?0x315f50:0x475d42,x,h*.52,z,r,h,r*.83)
  part('leaf',white,x,h*1.11,z,r*.95,h*.58,r*.81)
  counts.shrubs++
 }
 function canopy(x,z,h){
  counts.trees++
  tree(x,z,h)
  plan.fillStyle='#87ab98';plan.beginPath();plan.arc(x,z,2.9,0,7);plan.fill()
 }
 // Short planted beds flank the approach. Leave a gap for doors and paths.
 const beds=[]
 for(const b of buildings){
  if(b.w<21||(!b.name&&b.h!==18))continue
  for(const side of [-1,1]){
   const cx=b.x+side*b.w*.326,cz=b.z+b.d/2+4.7
   const size=Math.min(b.w*.265,11)
   if([-1,0,1].some(k=>{
    const u=cx+size*k/2
    return gap(u,cz,2)||!valid(u,cz)||onRoad(u,cz,1.8)||crossing(u,cz,3)||inView(u,cz)
   }))continue
   beds.push([cx,cz,size]);counts.beds++
   box(0x737980,cx,.23,cz,size,.46,1.85)
   box(white,cx,.48,cz,size+.1,.1,1.92)
   for(let k=-size/2+1;k<size/2;k+=1.05){
    const r=.52+rand()*.42
    part('leaf',0x2d5942,cx+k,.78,cz,.95,r,.8)
    part('leaf',white,cx+k,.8+r*.72,cz,.92,.29,.76)
   }
   if(!onRoad(cx,cz+1.5,1.1)&&valid(cx,cz+1.5)){
    for(const s of [-1,1])box(0x41454b,cx+s*.94,.26,cz+1.48,.12,.52,.58)
    for(let j=0;j<4;j++)box(0x975934,cx,.54,cz+1.2+j*.18,2.66,.09,.16)
   }
  }
 }
 // Keep a break at the center of each courtyard for the entrance path.
 for(const [l,r,v] of [[323,452,1560],[532,628,1561],[1810,1919,610],[1954,2086,608],[2118,2240,1500],[1826,1936,2178],[459,539,1974],[1392,1557,1990],[563,728,1848]]){
  const z=Z(v)
  for(let u=l+4;u<r;u+=6){
   const x=X(u)
   if(Math.abs(u-(l+r)/2)<10||inView(x,z)||!valid(x,z)||onRoad(x,z,1)||gap(x,z,2))continue
   box(0x395c44,x,.46,z,3,.92,1.47)
   box(white,x,.98,z,3,.12,1.54)
   for(let j=-1;j<=1;j++)part('leaf',white,x+j,1.04,z,.77,.22+rand()*.18,.81)
   counts.hedges++
  }
 }
 // Sample the original plan along verges before filling the interiors.
 const symbol=(x,z)=>grid.charCodeAt(Math.floor((2*z+100)/8)*320+Math.floor((2*x+53)/8))
 for(const [a,b,dx,dz,len,half] of roads){
  if(len<19||half<2.7)continue
  const ux=dx/len,uz=dz/len,yaw=-Math.atan2(dz,dx)
  for(let side of [-1,1])for(let t=5;t<len-4;t+=9){
   const x=a+t*ux-side*(half+3.8)*uz,z=b+t*uz+side*(half+3.8)*ux
   if(symbol(x,z)>1&&open(x,z,2.1)&&free(x,z))canopy(x,z,6+rand()*4)
   const u=x+side*2.2*uz,v=z-side*2.2*ux
   if(!symbol(u,v)||!open(u,v,.74)||!open(u-ux*3.6,v-uz*3.6,.7)||!open(u+ux*3.6,v+uz*3.6,.7))continue
   counts.hedges++
   box(0x305548,u,.4,v,8.9,.8,1.15,yaw)
   box(white,u,.85,v,8.94,.13,1.19,yaw)
   for(let k=-3;k<=3;k+=2)part('leaf',white,u+k*ux,.88,v+k*uz,1.25,.16+rand()*.14,.68,yaw)
  }
 }
 for(let i=0;i<grid.length;i++){
  const type=grid.charCodeAt(i)
  if(type<2||rand()>(type===3?.59:.29))continue
  const x=X(i%320*8+4)+rand()-.5,z=Z(Math.floor(i/320)*8+4)+rand()-.5
  if(x<56||x>1202||z<12||z>1174||!open(x,z,1.9)||beds.some(([a,b,w])=>Math.abs(x-a)<w/2+2&&Math.abs(z-b)<3.5))continue
  if(type===3&&free(x,z))canopy(x,z,5.4+rand()*5.6)
  else if(rand()<.49){
   bush(x,z,1.2+rand()*.7)
   bush(x+.95,z+.59,.7+rand()*.61)
  }
 }
 return counts
}
