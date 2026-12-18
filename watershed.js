import * as T from 'three'
import {X,Z,buildings} from './layout.js'
export const level=-1.55
export const islands=[[485,529,20,28],[516,471,13,20],[694,523,21,48]]
// Channel center lines in the source plan. Tributaries intentionally overlap at junctions.
const channels=[
 [7,[920,232,920,515,884,605,804,698,788,937,837,1135,815,1315,806,1693,777,1878,814,1950,817,2138,766,2338]],
 [15,[874,638,813,704,788,838,808,986,841,1112]],
 [6,[878,616,932,636,1018,691,1081,774,1152,829]],
 [12,[836,1145,962,1150]],
 [7,[1452,1280,1472,1325,1518,1445,1644,1509,1796,1528,1916,1571,2034,1595,2044,1771,2150,1951,2111,2113,2116,2260]]
]
export function watershed(outline,plan,campus){
 const W=1320,H=1200,N=W*H
 const image=document.createElement('canvas')
 image.width=W;image.height=H
 const ctx=image.getContext('2d',{willReadFrequently:true})
 ctx.fillStyle=ctx.strokeStyle='#71b2cf'
 ctx.lineCap=ctx.lineJoin='round'
 ctx.beginPath()
 for(const p of outline)ctx.lineTo(p.x,p.z)
 ctx.closePath();ctx.fill()
 for(const [r,path] of channels){
  const knots=[]
  for(let i=0;i<path.length;i+=2)knots.push(new T.Vector3(X(path[i]),0,Z(path[i+1])))
  ctx.beginPath();ctx.lineWidth=2*r
  for(const p of new T.CatmullRomCurve3(knots).getPoints(knots.length*15))ctx.lineTo(p.x,p.z)
  ctx.stroke()
 }
 ctx.beginPath();ctx.ellipse(X(2038),Z(1644),21,39,0,0,Math.PI*2);ctx.fill()
 ctx.globalCompositeOperation='destination-out'
 for(const [x,z,a,b] of islands){ctx.beginPath();ctx.ellipse(x,z,a,b,0,0,Math.PI*2);ctx.fill()}
 // Retain a narrow dry footing at riverside walls, even where the drawn
 // centerline and the simplified building rectangles are very close.
 for(const {x,z,w,d} of buildings)ctx.fillRect(x-w/2-1,z-d/2-1,w+2,d+2)
 ctx.fillRect(350,578,61,64)
 plan.drawImage(image,0,0)
 const rgba=ctx.getImageData(0,0,W,H).data
 const mask=new Uint8Array(N),dist=new Float32Array(N)
 let wetCount=0
 for(let i=0;i<N;i++)wetCount+=mask[i]=+(rgba[i*4+3]>=128)
 // Approximate signed distance transform, positive on land.
 dist.fill(20)
 for(let i=W+1;i<N-W-1;i++){
  if(mask[i]!==mask[i-1]||mask[i]!==mask[i+1]||mask[i]!==mask[i-W]||mask[i]!==mask[i+W])dist[i]=.5
  else dist[i]=Math.min(20,dist[i-1]+1,dist[i-W]+1,dist[i-W-1]+1.414,dist[i-W+1]+1.414)
 }
 for(let i=N-W-2;i>=W+1;i--)dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+W]+1,dist[i+W+1]+1.414,dist[i+W-1]+1.414)
 const heights=new Float32Array(N)
 for(let i=0;i<N;i++){
  if(mask[i])dist[i]*=-1
  const d=dist[i]
  heights[i]=d>=4?-.05:d>=0?level+1.5*Math.sin(d*Math.PI/8):level+Math.max(-2.8,d*.49)
 }
 for(let z=322;z<=444;z++)for(let x=419;x<=489;x++){
  const r=Math.hypot((x-454)/35,(z-383)/61)
  const f=T.MathUtils.smoothstep(r,.22,1)
  heights[z*W+x]+=4.8*(1-f)
 }
 function sample(arr,x,z){
  if(x<0||z<0||x>=W-1||z>=H-1)return arr[0]
  const a=Math.floor(x),b=Math.floor(z),i=a+b*W,u=x-a,v=z-b
  return (arr[i]*(1-u)+arr[i+1]*u)*(1-v)+(arr[i+W]*(1-u)+arr[i+W+1]*u)*v
 }
 // Coarse snowfield inland, 1-unit triangulation at banks. Flat tile edges meet at identical elevations.
 const positions=[],colors=[],faces=[],surface=[],indices=[]
 const shade=new T.Color()
 for(let z=-1200;z<2400;z+=12)for(let x=-1200;x<2520;x+=12){
  const inside=x>=0&&x<W&&z>=0&&z<H
  const d=inside?dist[(z+6)*W+x+6]:20
  if(d<10){
   const n=surface.length/3
   surface.push(x-600,440-z,0,x+12-600,440-z,0,x-600,428-z,0,x+12-600,428-z,0)
   indices.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  const steps=(d<15&&d>-17)||(x>405&&x<490&&z>309&&z<445)?12:1
  if(!inside&&(x%120!==0||z%120!==0))continue
  const size=inside?12:120
  for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
   const u=x+i*size/steps,v=z+j*size/steps,y=sample(heights,u,v)
   const n=positions.length/3
   positions.push(u,y,v)
   shade.setHex(y< -1.32?0x514f49:y<-.93?0x807568:y<-.45?0xb5b7b2:0xc1d5ee)
   if(y<-.08)shade.multiplyScalar(.93+.07*Math.sin(u*18+v*37))
   colors.push(shade.r,shade.g,shade.b)
   if(i&&j)faces.push(n-steps-2,n-1,n-steps-1,n-1,n,n-steps-1)
  }
 }
 const land=new T.BufferGeometry()
 land.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 land.setIndex(faces);land.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 terrainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n terrainPos=position;')
  shader.fragmentShader='varying vec3 terrainPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=terrainPos.xz;
   float drift=sin(q.x*.85+sin(q.y*.35))*sin(q.y*1.2)+.45*sin(q.x*2.4-q.y*1.8);
   float nearSnow=1.-smoothstep(.008,.055,length(fwidth(q)));
   float crystals=sin(q.x*57.+q.y*33.)*sin(q.y*75.-q.x*42.);
   diffuseColor.rgb*=1.+drift*.05+crystals*.055*nearSnow;
  `)
 }
 const ground=new T.Mesh(land,mat);ground.receiveShadow=true;campus.add(ground)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(surface,3));geometry.setIndex(indices);geometry.computeVertexNormals()
 function check(){
  const seen=mask.slice(),queue=new Int32Array(wetCount)
  let end=1;queue[0]=mask.indexOf(1);seen[queue[0]]=0
  for(let i=0;i<end;i++)for(const delta of [-1,1,W,-W]){
   const j=queue[i]+delta
   if(seen[j]){seen[j]=0;queue[end++]=j}
  }
  const connected=end
  const south=650*W+379
  if(seen[south]){
   seen[south]=0;queue[end++]=south
   for(let i=connected;i<end;i++)for(const delta of [-1,1,W,-W]){
    const j=queue[i]+delta
    if(seen[j]){seen[j]=0;queue[end++]=j}
   }
  }
  return {wetCount,connected,south:end-connected,dry:sample(dist,381,610),level,bed:sample(heights,600,450)}
 }
 const depth=new T.DataTexture(Uint8Array.from(dist,d=>Math.round(Math.min(1,Math.max(0,-d/6))*255)),W,H,T.RedFormat)
 depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true
 return {geometry,depth,check,height:(x,z)=>sample(heights,x,z),distance:(x,z)=>sample(dist,x,z)}
}
