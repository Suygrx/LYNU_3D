import {addForest} from './trees.js'
import {watershed,islands,level as waterLevel} from './watershed.js'
import {detailBuilding,category} from './architecture.js'
import {plant} from './planting.js'
import { X,Z,point,line,buildings,fields } from './layout.js'
import {metresPerUnit as scale,parcel,distance as lengthM} from './scale.js'
import { Water } from 'three/addons/objects/Water.js'
import * as T from 'three'
const $=id=>document.getElementById(id), scene=new T.Scene(), cam=new T.PerspectiveCamera(49,1,.16,2800)
const r=new T.WebGLRenderer({canvas:$('world'),antialias:true})
import {arrival,createTour,duration} from './arrival.js'
const defaults={fov:60,sense:60,pace:2.6,flight:24,lite:false,stats:false}
const prefs={...defaults}
try{const prev=JSON.parse(localStorage.getItem('lynu-comfort-v1'));Object.assign(prefs,JSON.parse(localStorage.getItem('lynu-comfort-v2'))||{...prev,lite:false})}catch{}
if(!prefs.fastDefaults){
 if(prefs.pace===1.2)prefs.pace=defaults.pace
 if(prefs.flight===6)prefs.flight=defaults.flight
 prefs.fastDefaults=true
}
function resize(){
 const ratio=prefs.lite?Math.min(1,Math.sqrt(1920000/(innerWidth*innerHeight))):1.5
 r.setPixelRatio(Math.min(devicePixelRatio,ratio));r.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
window.onresize=resize;resize()
// Aerial views compress hundreds of windows and tree crowns into a few pixels.
// Filter a multisampled frame only when airborne. Keep the walking view native.
const aerialTarget=new T.WebGLRenderTarget(1,1,{samples:4,colorSpace:T.SRGBColorSpace})
const screen=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,2)
const aerialFilter=new T.ShaderMaterial({
 uniforms:{frame:{value:aerialTarget.texture},offset:{value:new T.Vector2()}},
 depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;uniform sampler2D frame;uniform vec2 offset;
 void main(){
  vec2 d=offset*vec2(1.,-1.);
  gl_FragColor=.25*(texture2D(frame,v+offset)+texture2D(frame,v-offset)+texture2D(frame,v+d)+texture2D(frame,v-d));
  #include <colorspace_fragment>
 }`
})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),aerialFilter))
function renderView(height){
 if(height<=30){r.render(scene,cam);return}
 const {width,height:h}=r.domElement
 const factor=Math.max(1,Math.min(1.5,Math.sqrt(2073600/(width*h))))
 const w2=Math.round(width*factor),h2=Math.round(h*factor)
 aerialTarget.setSize(w2,h2)
 const radius=.44*T.MathUtils.smoothstep(height,30,115)
 aerialFilter.uniforms.offset.value.set(radius/width,radius/h)
 r.setRenderTarget(aerialTarget)
 r.render(scene,cam)
 r.setRenderTarget(null)
 r.render(screen,screenCamera)
}
scene.fog=new T.FogExp2(0xc9dbea,.003)
scene.add(new T.HemisphereLight(0xfffaff,0xb5c8ed,1.95))
const sun=new T.DirectionalLight(0xffdbac,1.92);sun.position.set(50,50,35);scene.add(sun)
scene.add(sun.target)
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
r.shadowMap.autoUpdate=false
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:1,far:480})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.00018
sun.shadow.normalBias=.052
let lastShadowX=-500,lastShadowZ=-500
const sky=new T.Mesh(new T.SphereGeometry(1400,48,36),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.98,.85,.78),vec3(.23,.52,.78),smoothstep(.0,.52,h));float a=distance(d,normalize(vec3(.48,.22,-1.)));c+=vec3(.34,.25,.13)*exp(-a*5.)+vec3(.6)*smoothstep(.041,.036,a);gl_FragColor=vec4(c,1.);}`}))
sky.material.depthWrite=false
sky.material.depthTest=false
sky.renderOrder=-1000
scene.add(sky)
const campus=new T.Group()
campus.scale.set(scale,1,scale)
scene.add(campus)
let seed=43
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const batches={},obj=new T.Object3D(),white=0xe2efff,wood=0x842f25,slate=0x30455c,gold=0xfbb751
function part(type,c,x,y,z,w,h,d,rot=0,tilt=0){
 obj.position.set(x,y,z);obj.rotation.set(0,rot,tilt,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
 ;(batches[type]??=[]).push([obj.matrix.clone(),c])
}
const box=(...a)=>part('box',...a),ball=(...a)=>part('ball',...a),pole=(...a)=>part('pole',...a)
function canvas(w,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
function texture(ctx){let t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;return t}
const glow=canvas(128),grad=glow.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'#fff4cd');grad.addColorStop(.22,'#ffba5377');grad.addColorStop(1,'#ff8e2000');glow.fillStyle=grad;glow.fillRect(0,0,128,128)
const lightMat=new T.SpriteMaterial({map:texture(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
function halo(x,y,z,s){let l=new T.Sprite(lightMat);l.position.set(x,y,z);l.scale.setScalar(s);campus.add(l)}
function sign(str,x,y,z,w,h){
 let g=canvas(1536,256);g.fillStyle='#153141';g.fillRect(0,0,1536,256);g.strokeStyle=g.fillStyle='#ffda85';g.lineWidth=6;g.strokeRect(10,10,1516,236);g.font='bold 195px KaiTi,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(str,768,136,1420)
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(g)}));m.position.set(x,y,z);campus.add(m)
}
const forest=[]
const walls=[],plan=canvas(1320,1200)
function rect(x,z,w,d,color){plan.fillStyle=color;plan.fillRect(x-w/2,z-d/2,w,d)}
function block(x,z,w,d){walls.push([x-w/2-.4,x+w/2+.4,z-d/2-.4,z+d/2+.4])}
rect(660,600,1320,1200,'#d4e5dc')
const outline=new T.CatmullRomCurve3([
 [1120,846],[1110,794],[1188,794],[1257,816],[1340,790],[1398,842],[1394,933],[1422,987],
 [1481,1036],[1511,1090],[1517,1200],[1481,1307],[1490,1375],[1430,1316],[1330,1223],[1255,1204],
 [1185,1221],[1070,1269],[977,1232],[934,1193],[927,1133],[957,1082],[968,1048],[1034,990],[1092,975],[1104,920]
].map(([u,v])=>new T.Vector3(X(u),0,Z(v))),true).getPoints(200)
const terrain=watershed(outline,plan,campus)

const pixels=new Uint8Array(256*256*4)
for(let i=0;i<256*256;i++){
 const u=(i%256)*Math.PI/128,v=Math.floor(i/256)*Math.PI/128
 pixels.set([128+14*Math.sin(3*u+2*Math.sin(4*v))+6*Math.cos(9*u+7*v),128+11*Math.cos(7*v+Math.sin(2*u))+7*Math.sin(17*v+4*u),255,255],4*i)
}
const ripples=new T.DataTexture(pixels,256,256)
ripples.wrapS=ripples.wrapT=T.RepeatWrapping
ripples.magFilter=ripples.minFilter=T.LinearFilter;ripples.needsUpdate=true
const lake=new Water(terrain.geometry,{
 textureWidth:768,textureHeight:768,waterNormals:ripples,
 sunDirection:new T.Vector3(.6,.7,.3).normalize(),sunColor:0xffddad,
 waterColor:0x457e92,distortionScale:1.1,fog:true
})
lake.rotation.x=-Math.PI/2;lake.position.set(600,waterLevel,440)
lake.material.uniforms.size.value=3.6
lake.material.uniforms.channelDepth={value:terrain.depth}
lake.material.fragmentShader='uniform sampler2D channelDepth;\n'+lake.material.fragmentShader.replace('vec3 outgoingLight = albedo;',`
 float depthFactor=texture2D(channelDepth,(worldPosition.xz/${scale.toFixed(7)}+.5)/vec2(1320.,1200.)).r;
 vec3 waterTint=mix(vec3(.12,.21,.18),vec3(.024,.125,.17),depthFactor);
 vec3 outgoingLight=mix(albedo*vec3(.78,.94,1.),waterTint,.22+.13*depthFactor);
 `)
campus.add(lake)
const quietMaterial=lake.material.clone()
quietMaterial.fragmentShader=quietMaterial.fragmentShader.replace(/vec3 reflectionSample = .*?;/,'vec3 reflectionSample = mix(vec3(.16,.29,.37),vec3(.67,.78,.86),clamp(.35+.56*eyeDirection.y+surfaceNormal.z*.55,0.,1.));')
const quietLake=new T.Mesh(lake.geometry,quietMaterial)
quietLake.onBeforeRender=()=>quietMaterial.uniforms.eye.value.copy(cam.position)
quietLake.position.copy(lake.position);quietLake.rotation.copy(lake.rotation);campus.add(quietLake)
const roads=[]
function route(w,...path){
 for(let i=2;i<path.length;i+=2){
 const [a,b,x,z]=path.slice(i-2,i+2),dx=x-a,dz=z-b,len=Math.hypot(dx,dz)
 roads.push([a,b,dx,dz,len,w/2])
 const direction=-Math.atan2(dz,dx)
 part('paving',0xb0bcc6,(x+a)/2,-.032,(z+b)/2,len+w*.36,.035,w,direction)
 for(let j=0;j<len;j+=2){
  const span=Math.min(2,len-j),u=a+dx*(j+span/2)/len,v=b+dz*(j+span/2)/len
  if(terrain.distance(u,v)>w/2+4)continue
  box(0x827971,u,-.25,v,span+.01,.42,w-.14,direction)
  if(j%12===0&&terrain.height(u,v)<-.5)box(0x777269,u,-2.4,v,.84,4.45,w*.66,direction)
 }
 plan.strokeStyle='#fff';plan.lineWidth=w;plan.lineCap='round';plan.beginPath();plan.moveTo(a,b);plan.lineTo(x,z);plan.stroke()
 }}
function onRoad(x,z,pad=0){
 return roads.some(([a,b,dx,dz,len,r])=>{
 const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)))
 return Math.hypot(x-a-t*dx,z-b-t*dz)<r+pad
 })
}
function street(w,...uv){route(w/2,...line(uv))}
street(72,215,1319,839,1319)
street(23,885,1269,880,1105,830,938,834,845,900,719,968,590,962,224)
street(21,874,1370,873,1530,850,1680,850,1950,876,2094,905,2140,970,2160,1780,2160)
street(20,936,1319,1060,1319,1178,1286,1253,1275,1322,1287,1395,1333,1480,1466,1559,1541,1630,1561,1775,1582)
street(21,965,589,1100,653,1210,659,1697,659,1762,695,1798,775,1795,1120,1748,1372,1778,1582,1780,2350)
street(17,963,313,1015,266,1090,245,1340,245,1550,196,1650,195,1707,234,1707,659)
street(15,1707,429,2400,429,2426,463,2426,2185,2385,2243,2167,2269,1780,2269)
street(20,1795,1120,2455,1120)
street(12,1780,1412,1915,1412,1915,1435)
street(12,1780,1920,2021,1920,2021,2080,2103,2113)
street(12,1948,1191,2078,1269,2120,1251,2181,1202,2210,1120)
street(14,1749,686,2180,686,2210,718,2210,1120)
street(12,2112,429,2112,687)
street(11,1948,686,1948,874)
street(12,2091,1266,2091,1482,2148,1553,2170,1658,2229,1682,2229,1760)
street(12,2001,2022,2001,2268)
street(15,207,1344,207,2192,220,2250,333,2264,480,2371,572,2385,685,2361,771,2293,906,2140)
street(12,516,1292,516,1390,518,1548,477,1571,458,1667,438,1799,406,1909)
street(13,213,1461,320,1388,872,1388)
street(11,438,1897,620,1897,760,1940,1115,1936)
street(13,451,1677,1167,1677,1604,1677)
street(12,732,1677,730,1804,686,1880,740,1927)
street(11,1171,1562,1171,1996,1605,1996,1620,1973,1778,1973)
street(11,1342,1560,1342,1996)
street(12,1586,1554,1587,1996)
street(13,1213,2328,1213,2171,1253,2117,1253,1996)
street(13,1293,2328,1293,2171,1253,2117)
street(110,1253,2390,1253,2346)
street(16,1213,1996,1213,1600)
street(16,1293,1996,1293,1600)
street(14,1138,1569,1380,1569)
street(12,475,1294,475,1123,330,1123,330,614,370,490,463,463,626,422,875,406)
street(11,475,1123,627,1123,622,422)
street(11,224,730,322,730,621,715,746,715)
street(11,322,894,762,885)
street(11,560,1901,560,2381)
street(11,228,1799,228,2152)
street(12,875,1146,974,1256)
street(8,1253,655,1253,791)
street(15,1385,1368,1385,1442,1473,1442)
for(let i=0;i<32;i++){
 const a=i*Math.PI/16,b=a+Math.PI/16
 route(10,416+21*Math.cos(a),610+21*Math.sin(a),416+21*Math.cos(b),610+21*Math.sin(b))
}
pole(0xb8cfdb,416,.07,610,16,.19,16)
plan.fillStyle='#8eb8a5';plan.beginPath();plan.arc(416,610,16,0,7);plan.fill()
for(const [x,z,w,d] of [[600,751,109,54],[600,566,46,15],[600,948,70,26]]){
 box(0xb6c6d2,x,-.017,z,w,.02,d);rect(x,z,w,d,'#f2efdd')
}

for(const [x,z,a,b] of islands){
 plan.fillStyle='#9abb99';plan.beginPath();plan.ellipse(x,z,a,b,0,0,7);plan.fill()
 for(const k of [-1,1]){
 winterTree(x+k*(a-4),z+3*k)
 for(let i=0;i<6;i++)ball(white,x+k*(a-4)+rand()*2,.25,z+i*1.3-5,1.6,rand()+.3,1.5)
 }
}
const bridges=[]
function bridge(ax,az,bx,bz,rise){
 const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),u=dx/len,v=dz/len
 const angle=-Math.atan2(v,u)
 const height=d=>.065+rise*Math.sin(Math.PI*d/len)**2
 bridges.push({ax,az,u,v,len,height})
 plan.strokeStyle='#c36b44';plan.lineWidth=5;plan.beginPath();plan.moveTo(ax,az);plan.lineTo(bx,bz);plan.stroke()
 const n=Math.ceil(len/.22)
 function beam(d,y,offset,width,h,depth,c,tilt=0){
 box(c,ax+d*u-offset*v,y,az+d*v+offset*u,width,h,depth,angle,tilt)
 }
 for(let i=0;i<n;i++){
 const a=i*len/n,b=(i+1)*len/n,d=(a+b)/2,y=(height(a)+height(b))/2
 const tilt=Math.atan2(height(b)-height(a),b-a),length=(b-a)/Math.cos(tilt)
 const cut=-2.25+Math.sqrt(Math.max(0,1-((d-len/2)/(rise*1.6+1.1))**2))*(rise+1.77)
 const h=Math.max(.1,y-cut-.12)
 beam(d,cut+h/2,0,b-a+.012,h,4.9,Math.floor(i/5)%2?0xbdb09e:0xcabdac)
 beam(d,y-.095,0,length+.028,.19,5.15,0x99a5ae,tilt)
 beam(d,y+.018,0,length+.008,.044,5,white,tilt)
 for(const side of [-2.41,2.41]){
 for(const off of [.14,1])beam(d,y+off,side,length+.035,.22,.23,0xb54d24,tilt)
 beam(d,y+1.14,side,length+.035,.067,.27,white,tilt)
 if(i%10===0)beam(d,y+.51,side,.24,1.05,.23,0x86381d)
 }
 }
 for(const d of [0,len])lamp(ax+d*u+v*3.25,az+d*v-u*3.25)
}

function crossing(x,z,pad=0){
 for(const b of bridges){
 let dx=x-b.ax,dz=z-b.az,d=b.u*dx+b.v*dz,w=Math.abs(b.u*dz-b.v*dx)
 if(d>=-pad&&d<=b.len+pad&&w<2.65+pad)return {y:b.height(d),rail:w>2.02}
 }
}
const west=[[1253,1230],[1150,1258],[1058,1287],[968,1258],[976,1240],[996,1198],[1037,1123],[1054,1111],[1086,1068],[1080,1016],[1054,963],[1014,908],[1068,790],[1105,749],[1248,756]]
const east=[[1248,756],[1340,749],[1417,820],[1410,937],[1504,996],[1476,1033],[1434,1068],[1440,1160],[1451,1223],[1511,1284],[1515,1371],[1521,1418],[1562,1418],[1544,1432],[1499,1469],[1486,1486],[1471,1416],[1390,1298],[1312,1248],[1253,1230]]
function trail(path,spans){
 for(let i=1;i<path.length;i++){
 const points=[...point(path[i-1]),...point(path[i])]
 if(spans[i])bridge(...points,spans[i]);else route(4,...points)
 }}
trail(west,{5:2.1,8:1.25,10:1.35})
trail(east,{6:1.9,9:1.5,14:1.45})
street(9,1562,1418,1580,1449,1628,1449)
street(8,968,1258,989,1318)
street(9,1253,1230,1253,1275)
street(8,1248,756,1253,791)
// Follow the same terrain for island edges, reeds and exposed stone.
for(let i=0;i<outline.length-1;i++){
 const p=outline[i],q=outline[i+1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)
 const x=p.x+dz/l*5,z=p.z-dx/l*5
 if((Math.abs(x-600)<23&&z<370)||crossing(x,z,7)||onRoad(x,z,2)||terrain.distance(x,z)<3.9)continue
 if(i%5===0)winterTree(x,z)
 if(i%7===0)lamp(x,z)
}
for(let z=50;z<1135;z+=2)for(let x=325;x<1075;x+=2){
 const d=terrain.distance(x,z)
 if(d<-.85||d>1.7||rand()>.54||crossing(x,z,2)||onRoad(x,z,1))continue
 const base=terrain.height(x,z),r=.24+rand()*.6
 part('stone',rand()<.5?0x746f67:0x8a857c,x,base-.16,z,r,r*.79,r*.68,rand()*6)
 if(base>waterLevel+.14)part('stone',white,x,base+r*.41,z,r*.81,r*.18,r*.66,rand())
 if(rand()<.21)for(let j=0;j<15;j++){
  const a=x+rand()*1.7,b=z+rand()*1.7,h=.75+rand()*1.3
  part('twig',0xb58e50,a,terrain.height(a,b)+h*.42,b,.023,h,.023,rand()*6,(rand()-.5)*.68)
 }
}
function building(x,z,w,d,h,name,c=0x969895){
 block(x,z,w,d);rect(x,z,w,d,'#8a9aa9')
 part('facade',c,x,h/2,z,w,h,d);box(0x48494a,x,h,z,w+2,1,d+2);box(white,x,h+.66,z,w+2.3,.45,d+2.3)
 for(let y=2.4;y<h-1;y+=3.8){
 box(0xe1ded5,x,y-1.45,z,w+.52,.55,d+.52)
 for(let s of [-1,1]){
 for(let i=-w/2+3;i<w/2-1;i+=4)box(rand()<.055?0xe9d3b3:0x495961,x+i,y,z+s*d/2,2.45,2.3,.25)
 for(let i=-d/2+3;i<d/2-1;i+=4)box(rand()<.055?0xe9d3b3:0x54636b,x+s*w/2,y,z+i,.25,2.3,2.6)
 }}
 if(name && !name.includes('图书馆')){box(slate,x,2,z+d/2,11,4,2);sign(name,x,5,z+d/2+1.1,12,2)}
}
// scenery_35, 53, 54: open steps, two stone wings, glazed central bay.
const graphite=0x696865,cream=0xd6cfc0,glass=0x44627a,copper=0xb26743
// Local library detailing uses a 116 × 88 template; map its footprint to the traced edges.
const libW=98,libD=80,libZ=Z(1455)
block(600,libZ,libW,libD)
rect(600,libZ,libW,libD,'#657987')
function libraryBox(c,x,y,z,w,h,d){
 box(c,600+(x-600)*libW/116,y,libZ+(z-662)*libD/88,w*libW/116,h,d*libD/88)
}
libraryBox(graphite,600,17,662,115,30,86)
for(let i=0;i<14;i++){
 const depth=28-i*1.42
 libraryBox(i%2?0x9aa9bc:0x909fb4,600,.09*(i+1),706+depth/2,111,.18*(i+1),depth)
 libraryBox(white,600,.18*(i+1),706+depth-.12,111,.036,.24)
}
for(let side of [-1,1]){
 const front=662+side*43
 libraryBox(glass,600,17,front,114,29,.6)
 for(let i=-56;i<=56;i+=2){
 const center=Math.abs(i)<12
 libraryBox(center?0x7994a3:copper,600+i,center?18:23,front+side*.42,center?.12:.6,center?24:16,.32)
 }
 for(let j=9;j<32;j+=2)libraryBox(graphite,600,j,front+side*.4,114,.12,.18)
 for(let wing of [-1,1]){
 const a=600+wing*34
 libraryBox(0xbcb8ae,a,8,front+side*.9,44,14,2.2)
 for(let i=-18;i<=18;i+=7.2){
 libraryBox(0x334457,a+i,8,front+side*2.1,5.6,11,.24)
 libraryBox(cream,a+i,8,front+side*2.28,.3,11,.26)
 libraryBox(0xe5e6e0,a+i,8,front+side*2.28,5.6,1.4,.26)
 }
 for(let h of [15,20,25,30]){
 libraryBox(copper,a,h,front+side,45,.52,2.6)
 libraryBox(white,a,h+.31,front+side,45,.12,2.6)
 }}
 libraryBox(0x182636,600,6,front+side*.7,15,8,.6)
 for(let i=-3;i<=3;i++)libraryBox(i%3===0?0xe9b774:0x618494,600+i*1.8,4.6,front+side*1.1,1.56,4.2,.3)
 libraryBox(graphite,600,10.2,front+side*2,18,.78,5)
 const a=600+side*58
 for(let j=-39;j<=39;j+=2){
 libraryBox(glass,a,22,662+j,.7,17,1.7)
 libraryBox(copper,a+side*.5,22,662+j,.34,17,.26)
 }
 for(let h of [15,20,25,30])libraryBox(copper,a,h,662,2,.42,87)
}
libraryBox(0x2c2f37,600,32,662,111,4,84)
for(let i=-54;i<=54;i+=6)for(let side of [-1,1])libraryBox(copper,600+i,32,662+side*42,.68,4,1)
for(let j=0;j<7;j++)libraryBox(j%2?0xa35739:0x80402a,600,33+j*.38,662,116+j*1.7,.4,89+j*1.7)
libraryBox(white,600,35.65,662,127,.28,100)
for(const b of buildings){
 const {x,z,w,d,h,name,color}=b
 let footing=-.08
 for(const side of [-1,1]){
  for(let i=-w/2;i<=w/2;i++)footing=Math.min(footing,terrain.height(x+i,z+side*d/2))
  for(let i=-d/2;i<=d/2;i++)footing=Math.min(footing,terrain.height(x+side*w/2,z+i))
 }
 box(0x696861,x,(footing-.25)/2,z,w+.08,.35-footing,d+.08)
 if(detailBuilding(b,{box,part,sign,rand,white,slate,block})){
  block(x,z,w,d)
  rect(x,z,w,d,{hall:'#c08051',school:'#7189a2',dorm:'#b39b8e'}[category(b)])
  continue
 }
 building(x,z,w,d,h,name,color)
 if(name==='成均楼'||z>620&&z<652&&Math.abs(x-789)<47)hip(x,h+1,z,w+3,d+3,3,.58)
}
// Photos 76 and 115 show a waterside pavilion. Its exact dimensions are unknown.
box(0x6c737b,684,.11,499,10,.33,8)
box(white,684,.32,499,10,.1,8)
for(let a of [680,688])for(let z of [496,502]){
 pole(0x84391f,a,2.5,z,.21,4.6,.21);block(a,z,.42,.42)
}
for(let i=0;i<3;i++)box(0x8a4526,684,4.4+i*.22,499,9+i,.22,7+i)
hip(684,5.1,499,12,10,1.8,.42)
box(wood,684,6.98,499,5,.32,4)
hip(684,7.2,499,6,5,.95,.12)
for(let side of [-1,1]){
 for(let i=0;i<5;i++)winterTree(600+side*(11+i*5),577)
 lamp(600+side*8,565)
}
box(0xabb5bf,600,.024,343,44,.1,14)
for(const [u,v,rx,rz] of fields){
 const x=X(u),z=Z(v),a=rx/2,b=rz/2-a
 function track(r,y,c){
 box(c,x,y,z,2*r,.018,2*b)
 for(const s of [-1,1])pole(c,x,y,z+s*b,r,.018,r)
 }
 plan.fillStyle='#d99082';plan.beginPath();plan.roundRect(x-a,z-b-a,2*a,2*(a+b),a);plan.fill()
 for(let i=0;i<7;i++){track(a-i*1.45,.005+i*.008,i===6?0x749985:0xba5546);if(i<6)track(a-i*1.45-.22,.009+i*.008,white)}
 box(white,x,.07,z,2*a-19,.02,.4)
}
// South entrance, based on scenery_35/36 and scenery_119.
function hip(x,y,z,w,d,h,top=.72){
 for(let j=0;j<15;j++){
 const k=1-j*(1-top)/15
 box(j===0?slate:white,x,y+h*j/15,z,w*k,h/15+.03,d*k)
 }}
function tower(x,z,w,h){
 block(x,z,w,w);rect(x,z,w,w,'#6a777e')
 box(cream,x,h*.42,z,w,h*.84,w)
 for(let s of [-1,1]){
 box(graphite,x,h*.86,z,w*1.02,h*.22,w*1.02)
 for(let i=0;i<5;i++)box(slate,x,h*(.78+i*.045),z,w*1.06,.15,w*1.06)
 box(0xb5a98d,x+s*w*.44,h*.38,z,.48,h*.76,w+.45)
 box(glass,x,h*.38,z+s*w*.51,w*.6,h*.42,.16)
 }
 hip(x,h,z,w*1.24,w*1.24,w*.19)
}
box(0xb3c7d7,600,-.012,1147,122,.028,61)
for(let i=-20;i<=20;i++)box(0x98acbd,600+i*3,.004,1147,.032,.006,60)
for(let i=0;i<19;i++)box(0x98acbd,600,.004,1177-i*3,120,.006,.032)
block(600,1135,31,1.6);rect(600,1135,31,2,'#937b63')
box(0xdbc7a5,600,1.53,1135,31,3.06,1.6)
box(white,600,3.13,1135,31.18,.18,1.82)
box(0x8a7e71,600,.14,1135,31.25,.28,1.85)
for(let i=-7;i<=7;i++)box(0xbbaa8e,600+i*2,1.58,1135.81,.026,2.95,.025)
const title=canvas(2048,200)
title.textAlign='center';title.textBaseline='middle';title.font='bold 174px KaiTi,serif'
title.shadowColor='#604523';title.shadowOffsetY=5;title.shadowBlur=5;title.fillStyle='#875115'
Array.from('洛阳师范学院').forEach((ch,i)=>title.fillText(ch,174+340*i,103))
const plaque=new T.Mesh(new T.PlaneGeometry(21,2.1),new T.MeshBasicMaterial({map:texture(title),transparent:true}))
plaque.position.set(600,1.65,1135.86);campus.add(plaque)
for(let s of [-1,1]){
 const a=600+s*28
 tower(a,1135,8.4,11)
 for(let i=-2;i<=2;i++)box(0xffce81,a+i*.85,3.56,1139.42,.68,3.8,.14)
 box(slate,a,5.8,1139.45,6,.35,2)
 box(white,a,6.04,1139.45,6.1,.16,2.1)
 for(let i of [-1,1])box(cream,a+i*3.65,4.2,1139.6,.92,8.4,.8)
 box(0x929da4,600+s*59,1.3,1135,54,2.6,.75);block(600+s*59,1135,54,.75)
 box(white,600+s*59,2.7,1135,54,.22,.93)
 for(let i=0;i<3;i++){
 const x=600+s*(10+i*2.3)
 pole(0x77858c,x,.22,1140,.38,.44,.38)
 pole(white,x,.47,1140,.4,.08,.4)
 }
 tower(600+s*18,1006,7,12)
 tower(600+s*42,956,11,22)
 hip(600+s*39,24,970,13,13,5,.03)
 for(let j=0;j<3;j++){
 const x=600+s*(4+j*5.5)
 pole(0xc7b08d,x,3.55,1006,.38,7.1,.38);block(x,1006,1,1)
 for(let i=0;i<4;i++)box(i%2?0xa36b3d:0x774323,x,6.4+i*.37,1006,1.1+i*.82,.38,2+i*.92)
 }
}
for(let i=0;i<5;i++)box(i%2?0x693720:0xa86335,600,7+i*.32,1006,34,.33,5+i*.8)
hip(600,8.6,1006,36,11,2.4,.53)
for(let i=-15;i<=15;i+=3)box(0xd09355,600+i,7.5,1006,.25,.47,9.5)
for(let z of [1084,855]){
 let length=z===1084?72:150
 box(0x81929b,600,.075,z,27,.17,length)
 box(white,600,.21,z,26.7,.17,length-.32)
}
// Approximate portals and direction markers, no access restrictions implied.
for(const [x,z,w,d] of [[96,610,0,1],[454.5,62,1,0],[864,1125,1,0]]){
 for(const side of [-1,1]){
 let a=x+side*w*13,b=z+side*d*13
 block(a,b,3,3);box(slate,a,2.5,b,3,5,3);box(white,a,5.15,b,3.3,.3,3.3)
 }
 box(wood,x,5,z,w?29:2,.8,d?29:2);box(white,x,5.5,z,w?30:2.5,.22,d?30:2.5)
}
sign('成 均 门',864,5,1126.1,7,1.2)
for(const [label,x,z] of [['立雪大道',280,586],['问礼大道',421,698],['成均大道',879,921],['金谷大道',698,1023],['太学广场',566,863],['立雪广场',504,631],['问源广场',588,564],['河图广场',678,705],['崇业路',769,943],['月溪',352,845]]){
 pole(slate,x,1.6,z,.09,3.2,.09);sign(label,x,3,z+.15,5,1.15)
}
function tree(x,z,h,bare=false){
 const base=terrain.height(x,z),v=Math.floor(rand()*(bare?5:9))
 forest.push([x,base,z,h,v,rand()*Math.PI*2,.74+rand()*.44])
 if(base>-.08&&terrain.distance(x,z)>5)part('leaf',0xa1b2c5,x,base+.011,z,h*.18,.016,h*.16)
}
function winterTree(x,z){tree(x,z,6+rand()*4,true)}
function lamp(x,z){
 const foot=terrain.height(x,z);if(foot<-.06)pole(slate,x,foot/2,z,.31,-foot+.07,.31)
 pole(slate,x,2.55,z,.11,5.1,.11);pole(slate,x,.45,z,.28,.9,.28)
 pole(gold,x,4.6,z,.22,.16,.22);pole(0xffda87,x,5.15,z,.39,.86,.39)
 part('lampCap',slate,x,5.84,z,.67,.59,.67);part('lampCap',white,x,5.96,z,.61,.52,.61);halo(x,5.17,z+.33,4.4)
}
for(let s of [-1,1]){
 for(let z=775;z<1126;z+=10){
 if(Math.abs(z-1008)<15||Math.abs(z-949)<10||Math.abs(z-1034)<9)continue
 winterTree(600+s*14,z)
 if(!inside(600+s*30,z,walls))tree(600+s*30,z,10+rand()*4)
 }
 for(let z=780;z<1126;z+=26)if(Math.abs(z-1008)>9)lamp(600+s*16,z)
 for(let i=0;i<10;i++)tree(600+s*(35+i*4),1140+rand()*9,9+rand()*10)
 for(let i=0;i<15;i++)ball(white,600+s*(26+rand()*12),0,1142+rand()*29,2+rand()*3,.35+rand(),3)
 lamp(600+s*23,1143)
}
function ground(x,z){
 if(Math.abs(x-684)<5&&Math.abs(z-499)<4)return .37
 const deck=crossing(x,z);if(deck)return deck.y
 const step=(z-libZ)*88/libD-44
 if(Math.abs(x-600)<=55.5*libW/116&&step>=0&&step<=28)return Math.min(14,1+Math.floor((28-step)/1.42))*.18
 if(Math.abs(x-600)<13.5&&(Math.abs(z-1084)<36||Math.abs(z-855)<75))return .295
 return onRoad(x,z)?0:terrain.height(x,z)+.05
}
function inside(x,z,list){return list.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)}
function wet(x,z){return terrain.distance(x,z)<.42&&!crossing(x,z)&&!onRoad(x,z)}
function valid(x,z){return !atFence(x,z)&&!crossing(x,z)?.rail&&x>15&&x<1300&&z>5&&z<1180&&!inside(x,z,walls)&&!wet(x,z)}
import {landmarks,atFence} from './landmarks.js'
const swim=landmarks({campus,plan,box,pole,ball,block,white,tree,terrain,waterLevel,route})
// Observation points and the facade centers they look toward, in plan pixels.
const viewpoints={
 '湖西小亭':[961,909,961,866],'枣园西入口':[1440,462,1566,462],
 '月溪西岸':[746,867,819,767],'东侧河湾':[1997,1695,2040,1610],
 '逸夫楼 G1':[1390,2013,1472,1970],'逸夫楼 G2':[1432,1898,1482,1851],
 '李园餐厅':[655,2142,734,2110],'桂园餐厅':[1930,1555,1993,1530],
 '桃园餐厅':[578,1860,652,1797],'枣园餐厅':[1920,865,1876,796],
 '榴园餐厅':[2004,2270,2056,2235],
 '桃园宿舍':[299,1565,400,1534],'枣园宿舍':[1815,618,1895,579],'桂园宿舍':[2100,1518,2181,1471]
}
const views=Object.values(viewpoints).map(line)
const planting=plant({tree,terrain,views,part,box,rand,white,plan,roads,walls,valid,crossing,onRoad})
// Pair planting strips with the two pedestrian lanes, leaving crosswalks clear.
for(const side of [-1,1]){
 for(let z=766;z<=1119;z+=4){
  if(Math.abs(z-1006)<15||onRoad(600+side*12,z,2.2)||Math.abs(z-892)<4)continue
  const x=600+side*12
  box(0x718285,x,.16,z,1.74,.32,4)
  box(0x234a36,x,.54,z,1.58,.69,4)
  box(white,x,.92,z,1.66,.11,4)
  for(const d of [-1.48,-.5,.5,1.48])part('leaf',white,x,.98,z+d,.86,.18+rand()*.16,.91)
  planting.hedges++
 }
}
for(let i=0;i<180;i++)tree(390+rand()*420,-20-rand()*100,18+rand()*17)
const updateForest=addForest(campus,forest)
if(location.hash==='#survey'){
 window.survey={treeCount:forest.length,hydrology:terrain.check(),planting,walls,roads,fields,bridges,outline,buildings}
}
const lod=[]
const shapes={stone:new T.IcosahedronGeometry(1,1),detail:new T.BoxGeometry(),twig:new T.CylinderGeometry(.68,1,1,5),leaf:new T.IcosahedronGeometry(1,0),roof:new T.CylinderGeometry(.58/Math.SQRT2,1/Math.SQRT2,1,4,1,false,Math.PI/4),lampCap:new T.ConeGeometry(1,1,9),pole:new T.CylinderGeometry(1,1,1,32),ball:new T.SphereGeometry(1,14,10),box:new T.BoxGeometry()}
for(let [type,items] of Object.entries(batches)){
 const cells=Map.groupBy(items,([m])=>Math.floor(m.elements[12]/145)*100+Math.floor(m.elements[14]/145))
 for(const group of cells.values()){
 const mat=new T.MeshLambertMaterial()
 if(type==='facade')mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 panelUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
   panelUV=vec2(p.x+p.z,p.y)/vec2(1.45,.81);
  `)
  shader.fragmentShader='varying vec2 panelUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 edge=abs(fract(panelUV)-.5);
   vec2 px=max(fwidth(panelUV),vec2(.001));
   vec2 joint=smoothstep(.485-px*.5,.5+px*.5,edge)*min(vec2(1.),.025/px);
   float fade=1.-smoothstep(.06,.28,max(px.x,px.y));
   float tone=fract(sin(dot(floor(panelUV),vec2(12.9898,78.233)))*43758.54);
   diffuseColor.rgb*=1.+fade*((tone-.5)*.09-.27*max(joint.x,joint.y));
  `)
 }
 if(type==='glazing')mat.onBeforeCompile=shader=>{
  const vars='varying vec3 glassPos; varying vec3 glassNormal;\n'
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   glassPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   glassNormal=normal;
  `)
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=normalize(glassPos-cameraPosition);
   vec3 bounce=reflect(ray,glassNormal);
   float grazing=pow(1.-clamp(abs(dot(ray,glassNormal)),0.,1.),4.);
   vec3 skyTint=mix(vec3(.64,.58,.52),vec3(.085,.28,.52),smoothstep(.01,.64,bounce.y));
   vec3 environment=mix(vec3(.28,.35,.42),vec3(.042,.061,.072),smoothstep(-.24,.02,bounce.y));
   environment=mix(environment,skyTint,smoothstep(.025,.18,bounce.y));
   outgoingLight=mix(outgoingLight*.76,environment,.19+.45*grazing);
   #include <opaque_fragment>
  `)
 }
 if(type==='paving')mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 pavement;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pavement=(instanceMatrix*vec4(position,1.)).xz;
  `)
  shader.fragmentShader='varying vec2 pavement;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=pavement;
   float fade=1.-smoothstep(.015,.13,length(fwidth(q)));
   float patches=sin(q.x*.76+sin(q.y))*sin(q.y*.49+sin(q.x*.41));
   float flecks=sin(q.x*41.+q.y*22.)*cos(q.y*34.-q.x*14.);
   vec2 seams=abs(fract(q/vec2(3.,2.))-.5);
   float joint=smoothstep(.487,.5,max(seams.x,seams.y));
   diffuseColor.rgb*=1.+.066*patches+fade*(.056*flecks-.13*joint);
  `)
 }
 const mesh=new T.InstancedMesh(shapes[type]??shapes.box,mat,group.length)
 group.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});mesh.castShadow=type!=='detail';mesh.receiveShadow=true;campus.add(mesh)
   if(['detail','leaf','twig','lampCap','stone'].includes(type)){mesh.computeBoundingSphere();lod.push([mesh,type==='detail'?105:322])}}
}
const snow=new T.BufferGeometry(),points=new Float32Array(6600*3)
for(let i=0;i<points.length;i++)points[i]=(rand()-.5)*46
snow.setAttribute('position',new T.BufferAttribute(points,3))
const dot=canvas(32);dot.fillStyle='white';dot.beginPath();dot.arc(16,16,15,0,7);dot.fill()
const flakes=new T.Points(snow,new T.PointsMaterial({size:.115,map:texture(dot),transparent:true,opacity:.86,depthWrite:false}))
flakes.material.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
  '#include <project_vertex>\n if(-mvPosition.z<2.8) gl_Position=vec4(2.,2.,2.,1.);')
}
flakes.frustumCulled=false;scene.add(flakes)
let density=0
function weather(){
 $('level').textContent=['小雪','中雪','大雪','停雪'][density]
 snow.setDrawRange(0,[800,2600,5200,0][density])
}
weather()
$('weather').onclick=()=>{density=(density+1)%4;weather()}
let audio,enabled=false
function noise(duration,volume,freq){
 let buf=audio.createBuffer(1,audio.sampleRate*duration,audio.sampleRate),arr=buf.getChannelData(0)
 for(let i=0;i<arr.length;i++)arr[i]=(Math.random()*2-1)*(duration<1?1-i/arr.length:1)
 let src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain()
 src.buffer=buf;src.loop=duration>1;f.frequency.value=freq;g.gain.value=volume;src.connect(f).connect(g).connect(audio.destination);src.start()
}
$('sound').onclick=()=>{
 if(!audio){audio=new AudioContext();noise(4,.14,420)}
 enabled=!enabled;enabled?audio.resume():audio.suspend()
 $('sound').querySelector('path').setAttribute('d','M3 9H7L13 4V20L7 15H3Z'+(enabled?'M17 9Q20 12 17 15M20 6Q26 12 20 18':'M17 9L23 15M17 15L23 9'))
}
const locations=[
 ['正南门',1253,2430],['图书馆',1253,1690],['月明湖',1253,1230],
 ['逸夫楼 G1',1474,1996],['逸夫楼 G2',1482,1887],['西门',183,1320,-Math.PI/2],
 ['北门',962,207,Math.PI],['成均门',1781,2370],['成均楼',1629,1450],
 ['桃园操场',312,2066],['李园餐厅',730,2142],['桂园餐厅',1993,1556],
 ['音乐学院',1631,1119],['枣园操场',1566,520],['体育馆',1257,658],
 ['二重门',1253,2190],['湖西拱桥',1040,1289,.8],['开阳岛',1440,1150,.54],['洛神广场',1253,790,Math.PI],
 ['东侧操场',2335,1938],['桃园餐厅',650,1835],['枣园餐厅',1894,861],['榴园餐厅',2050,2263],['桃园宿舍',387,1572],['枣园宿舍',1850,616],['桂园宿舍',2181,1520],['月溪西岸',746,867],['东侧河湾',1997,1695]
 ,['湖西小亭',961,909],['枣园西入口',1440,462]
].map(([name,u,v,angle])=>{
 if(viewpoints[name]){
  const [a,b,c,d]=viewpoints[name]
  return [name,X(a),Z(b),Math.atan2(a-c,b-d)]
 }
 return [name,X(u),Z(v),angle]
})
const walk=[[183,1320],[275,1320],[304,1344],[839,1344],[874,1370],[873,1530],[850,1677],[1171,1677],[1171,1996],[1474,1996]].map(point)
function verifyRoute(points){
 for(let i=1;i<points.length;i++){
 const [x,z]=points[i-1],[a,b]=points[i],n=Math.ceil(Math.hypot(x-a,z-b)*2)
 for(let j=0;j<=n;j++){
 const u=x+(a-x)*j/n,v=z+(b-z)*j/n
 if(!valid(u,v))throw Error('路径受阻 '+u+','+v)
 }}
}
for(const [name,a,b] of locations)if(!valid(a,b))throw Error('传送点受阻 '+name)
const lakeWalk=[...west,...east.slice(1)].map(point)
verifyRoute(lakeWalk)
verifyRoute(walk)
verifyRoute([[1253,1275],[1253,1230],[1150,1258],[1058,1287],[968,1258]].map(point))
verifyRoute([[1628,1449],[1580,1449],[1562,1418],[1521,1418],[1515,1371]].map(point))
for(let s of [-1,1])verifyRoute([[600,1165],[600+s*19,1145],[600+s*19,1040],[600,1021],[600,730]])
verifyRoute([[864,1135],[864,936.5],[783.5,936.5],[776,948],[710,948]])
verifyRoute([[600,748],[660,748],[660,660],[641,604],[600,588]])
let x=600,z=1171,y=0,yaw=0,pitch=.015,vy=0,fly=false,playing=false,started=false,steps=0,idx=0
let turnX=0,turnY=0,floorEye=0
function resetLook(){turnX=turnY=0}
let keys={}
const panel=$('panel'),map=$('map'),mini=$('mini')
let showRoute=false
let measuring=false,marks=[]
const boundary=parcel.map(point)
$('measure').onclick=()=>{
 measuring=!measuring;marks=[]
 $('measure').setAttribute('aria-pressed',String(measuring))
 $('measure').textContent=measuring?'结束测距':'测距'
 draw(map)
}
function ruler(g){
 const metres=Math.round(lengthM(measuring?marks:showRoute||[],scale))
 $('metres').textContent=measuring?(marks.length===2?'直线约 '+metres+' 米':marks.length?'点击终点':'点击起点'):
 showRoute?'路线约 '+metres+' 米':'点击地标传送'
 g.save()
 g.strokeStyle='#376d60';g.lineWidth=3;g.setLineDash([9,6]);g.beginPath()
 for(const p of boundary)g.lineTo(...p)
 g.closePath();g.stroke();g.setLineDash([])
 g.strokeStyle=g.fillStyle='#15364b';g.lineWidth=5;g.beginPath()
 const end=65+200/scale
 g.moveTo(65,1180);g.lineTo(65,1194);g.lineTo(end,1194);g.lineTo(end,1180);g.stroke()
 g.font='bold 26px Microsoft YaHei';g.textAlign='center';g.fillText('200 米',(65+end)/2,1176)
 if(marks.length){
 g.strokeStyle='#80356e';g.beginPath();for(const p of marks)g.lineTo(...p);g.stroke()
 for(const p of marks){g.beginPath();g.arc(...p,12,0,Math.PI*2);g.fillStyle='white';g.fill();g.stroke()}
 }
 g.restore()
}
$('loop').onclick=()=>{showRoute=showRoute===lakeWalk?false:lakeWalk;draw(map)}
$('route').onclick=()=>{showRoute=showRoute===walk?false:walk;draw(map)}
function draw(el){
 if(el===map){$('route').textContent=showRoute===walk?'隐藏路线':'西门 → G1';$('loop').textContent=showRoute===lakeWalk?'隐藏环线':'环湖步道'}
 let g=el.getContext('2d'),w=el.width,k=w/1320,full=el===map
 g.save();g.fillStyle='#d4e5dc';g.fillRect(0,0,w,w)
 if(full){g.translate(0,60*k);g.scale(k,k)}else{g.translate(78-x*.54,78-z*.54);g.scale(.54,.54)}
 g.drawImage(plan.canvas,0,0)
 if(showRoute){
 g.beginPath();for(const [a,b] of showRoute)g.lineTo(a,b)
 g.strokeStyle='#ed7436';g.lineWidth=7;g.stroke()
 }
 if(full){
 g.font='bold 22px Microsoft YaHei';g.textAlign='center';g.fillStyle='#437263'
 for(const [label,a,b] of [['桃园',168,700],['李园',226,1090],['榴园',951,924],['桂园',1100,650],['枣园',970,213],['立雪大道',225,596],['金谷大道',737,1054],['太学广场',600,866],['北 ↑',1240,60]])g.fillText(label,a,b)
 }
 if(full)for(let [name,a,b] of locations){
 g.font='bold 25px Microsoft YaHei';g.textAlign='center';g.lineWidth=8;g.strokeStyle='white';const tx=name==='湖西拱桥'?a-32:Math.max(60,a),tz=Math.max(8,b-16);g.strokeText(name,tx,tz);g.fillStyle='#254463';g.fillText(name,tx,tz);g.beginPath();g.arc(a,b,10,0,7);g.fill()
 }
 if(full)ruler(g)
 g.translate(x,z);g.rotate(-yaw);g.fillStyle='#e34b31';g.strokeStyle='white';g.lineWidth=4;g.beginPath();g.moveTo(0,-21);g.lineTo(15,15);g.lineTo(0,9);g.lineTo(-15,15);g.closePath();g.stroke();g.fill();g.restore()
}
function pause(){
 resetLook()
 playing=false;keys={};document.body.classList.remove('play')
 if(started)$('go').firstChild.nodeValue='继续漫游 '
 if(document.pointerLockElement)document.exitPointerLock()
}
function start(){
 if(panel.open)panel.close()
 document.activeElement?.blur()
 resetLook()
 floorEye=fly?0:ground(x,z);last=performance.now()
 playing=started=true;document.body.classList.add('play')
 $('world').requestPointerLock()?.catch(()=>{})
}
$('go').onclick=start
let tourPose,tourStart=null,tourFov=60
let pan=0,tilt=0
$('world').addEventListener('pointermove',e=>{
 if(tourStart===null||!(e.buttons&1))return
 pan-=e.movementX*.003
 tilt=T.MathUtils.clamp(tilt-e.movementY*.003,-.54,.48)
})
function endTour(){
 tourStart=null
 y=Math.max(0,y)
 document.body.classList.remove('touring')
 $('place').textContent='航拍结束 · 空中视角'
 pause()
}

$('tour').onclick=()=>{
 keys={};resetLook();fly=started=true;floorEye=vy=0
 document.body.classList.add('touring')
 pan=tilt=0; tourStart=-1
}
const settings=$('prefs')
const fps=document.createElement('span')
fps.id='fps';$('place').after(fps)
document.body.classList.add('comfort')
const units={fov:'°',sense:'%',pace:' 米/秒',flight:' 米/秒'}
function applyPrefs(){
 for(const key in defaults){
  const el=$(key)
  if(el.type==='checkbox')el.checked=!!prefs[key]
  else{
   el.value=String(prefs[key])
   prefs[key]=el.valueAsNumber
   $(key+'Val').textContent=el.value+units[key]
  }
 }
 fps.hidden=!prefs.stats
 lake.visible=!prefs.lite;quietLake.visible=prefs.lite
 r.shadowMap.enabled=!prefs.lite
 lastShadowX=-500
 resize()
 try{localStorage.setItem('lynu-comfort-v2',JSON.stringify(prefs))}catch{}
}
applyPrefs()
let resume=false
$('settings').onclick=()=>{
 resume=playing;pause();settings.showModal()
}
for(const key in defaults){
 const el=$(key)
 el.oninput=()=>{
  prefs[key]=el.type==='checkbox'?el.checked:el.valueAsNumber
  if(units[key])$(key+'Val').textContent=el.value+units[key]
  else applyPrefs()
 }
}
$('resetPrefs').onclick=()=>{Object.assign(prefs,defaults);density=0;weather();applyPrefs()}
function closeSettings(){
 settings.close();applyPrefs()
 if(resume)start()
}
$('done').onclick=closeSettings
settings.oncancel=()=>{resume=false;applyPrefs()}
document.onpointerlockchange=()=>{
 resetLook()
 if(!document.pointerLockElement&&playing)pause()
}
$('atlas').onclick=()=>{pause();draw(map);panel.showModal()}
$('close').onclick=()=>panel.close()
function teleport([name,a,b,angle=0]){
 x=a;z=b;y=vy=0;yaw=angle;pitch=name==='月溪西岸'?-.08:name==='东侧河湾'?-.15:name==='洛神广场'?-.04:name==='月明湖'?-.08:name==='图书馆'?.19:name.includes('逸夫')?.18:name.includes('宿舍')?.15:name.includes('餐厅')?.105:.04;fly=false;start()
}
for(let loc of locations){let btn=document.createElement('button');btn.textContent=loc[0];btn.onclick=()=>teleport(loc);$('spots').append(btn)}
map.onclick=e=>{
 let a=e.offsetX/map.clientWidth*1320,b=e.offsetY/map.clientHeight*1320-60
 if(measuring){if(marks.length===2)marks=[];marks.push([a,b]);draw(map);return}
 const distance=([,u,v])=>Math.hypot(a-u,b-v+8)
 let loc=locations.slice().sort((x,y)=>distance(x)-distance(y)).find(l=>distance(l)<68)
 if(loc)teleport(loc)
}
window.onkeydown=e=>{
 if(tourStart!==null){if(e.code==='Escape')endTour();return}
 if(e.repeat)return
 if(e.code==='KeyC'&&!panel.open){settings.open?closeSettings():$('settings').click();return}
 if(settings.open)return
 if(e.code==='KeyM'){panel.open?panel.close():$('atlas').click();return}
 if(!playing)return
 keys[e.code]=true
 if(e.code==='Escape')pause()
 if(e.code==='KeyF'){
  fly=!fly;vy=0
  if(fly){y+=floorEye;floorEye=0}
  else{if(!valid(x,z)){x=600;z=1165}y=0;floorEye=ground(x,z)}
 }
 if(e.code==='Space'){e.preventDefault();if(!fly&&y===0)vy=6}
}
window.onkeyup=e=>keys[e.code]=false
window.onblur=()=>{if(playing)pause()}
document.onmousemove=e=>{
 if(!playing||!(document.pointerLockElement===$('world')||(!document.pointerLockElement&&(e.buttons&1))))return
 const dx=e.movementX,dy=e.movementY
 // Ignore cursor warps on lock changes and cap queued motion during a long frame.
 if(!Number.isFinite(dx+dy)||Math.hypot(dx,dy)>320)return
 const gain=.00155*prefs.sense/100
 turnX=T.MathUtils.clamp(turnX+dx*gain,-.18,.18)
 turnY=T.MathUtils.clamp(turnY+dy*gain,-.14,.14)
}
const prints=Array.from({length:52},()=>{
 let m=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x798fa8,transparent:true,opacity:.62}))
 m.rotation.x=-Math.PI/2;m.scale.set(.095,.18,1);m.visible=false;campus.add(m);return m
})
let last=performance.now(),next=0,frames=0,statsAt=last
function tick(t){
 const dt=T.MathUtils.clamp((t-last)/1000,0,.05);last=t
 frames++
 if(t-statsAt>=700){
  if(prefs.stats)fps.textContent=Math.round(1000*frames/(t-statsAt))+' FPS'
  frames=0;statsAt=t
 }
 if(tourStart!==null){
  if(tourStart<0){tourStart=t;tourPose=createTour(cam.aspect,t*.001)}
  const progress=Math.min(1,(t-tourStart)/(duration*1000))
  ;[x,y,z,yaw,pitch,tourFov]=tourPose(progress)
  yaw+=pan*(1-T.MathUtils.smoothstep(progress,.83,.96));pitch=T.MathUtils.clamp(pitch+tilt*(1-T.MathUtils.smoothstep(progress,.83,.96)),-1.57,1.5)
  if(progress>=1)endTour()
 }else if(playing){
 // No queued rotation after mouse-up, even on a slow frame.
 const horizontal=T.MathUtils.clamp(turnX,-4.5*dt,4.5*dt)
 const vertical=T.MathUtils.clamp(turnY,-3.8*dt,3.8*dt)
 yaw-=horizontal
 pitch=T.MathUtils.clamp(pitch-vertical,-1.54,1.54)
 resetLook()
 const sprint=keys.ShiftLeft||keys.ShiftRight
 const speed=fly?prefs.flight*(sprint?2:1):prefs.pace*(sprint?3:1)
 let f=+!!keys.KeyW-!!keys.KeyS,l=+!!keys.KeyD-!!keys.KeyA,v=dt*speed/scale/Math.max(1,Math.hypot(l,f)),c=Math.cos(yaw),s=Math.sin(yaw)
 let a=T.MathUtils.clamp(x+(l*c-f*s)*v,16,1299),b=T.MathUtils.clamp(z-(f*c+l*s)*v,6,1179)
 if(fly)y=T.MathUtils.clamp(y+dt*speed*(+!!keys.Space-!!(keys.ControlLeft||keys.KeyQ)),0,2200)
 else{vy-=17*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0}
 let ox=x,oz=z
 const count=fly?1:Math.max(1,Math.ceil(v/.28))
 for(let i=0;i<count;i++){
  const nx=x+(a-ox)/count,nz=z+(b-oz)/count
  if(fly||valid(nx,z))x=nx
  if(fly||valid(x,nz))z=nz
 }
 if(!fly)floorEye+=(ground(x,z)-floorEye)*(1-Math.exp(-dt/.125))
 if(!fly&&!y)steps+=scale*Math.hypot(x-ox,z-oz)
 if(steps>(sprint?1.5:.76)){
 steps=0;let p=prints[idx++%prints.length],u=idx%2?.14:-.14;p.visible=true;p.position.set(x+c*u,ground(x,z)+.073,z-s*u);p.rotation.z=yaw
 if(enabled)noise(.21,.23,1600)
 }
 if(t>next){next=t+140;draw(mini)
 let nearest=locations.reduce((a,b)=>Math.hypot(x-a[1],z-a[2])<Math.hypot(x-b[1],z-b[2])?a:b)
 $('place').textContent=(fly?'飞行 · 空格升 / Q 降　':'')+nearest[0]+(Math.hypot(x-nearest[1],z-nearest[2])>65?'附近':'')}
 }
 cam.position.set(x*scale,started?1.75+y+floorEye:8.8,(started?z:1180)*scale);cam.rotation.set(started?pitch:-.065,yaw,0,'YXZ');sky.position.copy(cam.position)
 // All campus roofs are below 42 m. Above them precision is needed at the ground,
 // not within centimetres of the lens. Fade foreground flakes before they clip.
 const near=.16+Math.max(0,y-42)*.18
 const fov=tourStart!==null?tourFov:started?prefs.fov:49
 if(cam.near!==near||cam.fov!==fov){cam.fov=fov;cam.near=near;cam.updateProjectionMatrix()}
 flakes.material.opacity=(density===0?.52:.82)*(1-T.MathUtils.smoothstep(y,30,78))
 const shadowStrength=1-T.MathUtils.smoothstep(y,18,75)
 sun.shadow.intensity=shadowStrength
 scene.fog.density=.003/(1+y*.013)
 for(let i=0;i<snow.drawRange.count*3;i+=3){
 points[i]+=dt*(.52+.35*Math.sin(t*.001+i));points[i+1]-=dt*(1.25+i%7*.19)
 for(let j=0;j<3;j++){let a=i+j,b=j===0?cam.position.x:j===1?cam.position.y:cam.position.z;points[a]-=46*Math.floor((points[a]-b+23)/46)}
 }
 snow.attributes.position.needsUpdate=true
 if(!prefs.lite&&shadowStrength>0&&Math.hypot(x-lastShadowX,z-lastShadowZ)>36){
 lastShadowX=x;lastShadowZ=z
 sun.target.position.set(x*scale,0,z*scale-28);sun.position.set(x*scale+154,166,z*scale+58);r.shadowMap.needsUpdate=true
 }
 lake.material.uniforms.time.value=quietMaterial.uniforms.time.value=t*.00052
 for(const [mesh,range] of lod){
  const {center,radius}=mesh.boundingSphere
  const dist=Math.hypot(x-center.x,z-center.z,y/scale)-radius
  // Keep the canopy continuous in aerial views. Fine frames are subpixel there.
  const limit=range===105?105:range+Math.max(0,y-24)*4
  mesh.visible=dist<limit+(mesh.visible?18:0)
 }
 updateForest(x,y,z,prefs.lite)
 swim(t*.001);renderView(y);requestAnimationFrame(tick)
}
arrival(()=>{if(location.hash==='#tour')$('tour').click()})
requestAnimationFrame(tick)









