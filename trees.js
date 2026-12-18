import * as T from 'three'

// Each cultivar shares a fork skeleton between its near and distant meshes.
const V=T.Vector3
function treeMesh(index,near){
 let seed=9701+index*4447
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const position=[],colors=[],indices=[]
 const bark=new T.Color([0x554437,0x665548,0x504437,0x4d4037][index%4])
 const green=new T.Color([0x394e38,0x234638,0x40604c,0x4c5840][index%4])
 const snow=new T.Color(0xe4edf6)
 const vertex=(p,c,k)=>{
  position.push(p.x,p.y,p.z);colors.push(c.r*k,c.g*k,c.b*k)
 }
 function branch(a,b,r,end,n){
  const dir=b.clone().sub(a).normalize(),right=new V(-dir.z,0,dir.x)
  if(right.lengthSq()<1e-8)right.set(1,0,0)
  right.normalize()
  const up=dir.clone().cross(right),base=position.length/3
  for(let i=0;i<n;i++){
   const f=i*2*Math.PI/n,off=right.clone().multiplyScalar(Math.cos(f)).addScaledVector(up,Math.sin(f))
   const color=off.y>.46&&r<.016?snow:bark
   const k=.79+.19*Math.cos(i*3.1)
   vertex(a.clone().addScaledVector(off,r),color,k)
   vertex(b.clone().addScaledVector(off,end),color,k)
   const u=base+i*2,v=base+(i+1)%n*2
   indices.push(u,v,u+1,u+1,v,v+1)
  }
 }
 function crown(p,r,phase){
  const rings=near?9:3,steps=near?14:6,base=position.length/3
  for(let j=0;j<=rings;j++)for(let i=0;i<steps;i++){
   const a=i*2*Math.PI/steps,t=j*Math.PI/rings
   const dx=Math.sin(t)*Math.cos(a),dz=Math.sin(t)*Math.sin(a),dy=Math.cos(t)
   const lump=Math.sin(dx*5+phase)*Math.sin(6*dz+dy*5)+.6*Math.cos(7*dx-5*dy)
   const s=r*(1+lump*.205+(near?.09*Math.sin(dx*23+dy*17+dz*9):0))
   const c=dy+lump*.29>.32?snow:green
   vertex(p.clone().add(new V(dx*s,dy*s*(index%2?.95:1.27),dz*s*.93)),c,.76+dy*.23+lump*.12)
   if(j){
    const k=base+j*steps+i,l=base+j*steps+(i+1)%steps
    indices.push(k-steps,l-steps,k,k,l-steps,l)
   }
  }
 }
 const broad=index>=5,spread=.21+.036*(index%4)
 const joints=[new V(0,-.025,0)]
 for(let j=1;j<=5;j++){
  const a=joints[j-1],b=new V((rnd()-.5)*j*.013,.155*j,(rnd()-.5)*j*.014)
  joints.push(b);branch(a,b,.028-j*.0039,.024-j*.0039,near?9:5)
 }
 for(let i=0;i<11;i++){
  const a=2.4*i+rnd()*.45,h=2+Math.floor(i/3),length=(.66+.45*rnd())*spread
  const start=joints[h],elbow=start.clone().add(new V(.53*length*Math.cos(a),.06+rnd()*.13,.53*length*Math.sin(a)))
  const tip=elbow.clone().add(new V(.47*length*Math.cos(a+.38),.09+rnd()*.12,.47*length*Math.sin(a+.38)))
  branch(start,elbow,.012,.006,near?6:3);branch(elbow,tip,.0065,.0024,near?5:3)
  for(const root of [elbow,tip]){
   for(let k=0;k<3;k++){
    const az=a+(k-1)*1.45+rnd()*.5
    const finger=root.clone().add(new V(Math.cos(az)*.086,.039+.117*rnd(),Math.sin(az)*.086))
    if(near||(!broad&&k===1))branch(root,finger,.0038,.0013,3)
    for(let j=0;j<3;j++){
     const angle=az+(j-1)*1.37,dy=.03+rnd()*.071
     if(near&&!broad)branch(finger,finger.clone().add(new V(.043*Math.cos(angle),dy,.043*Math.sin(angle))),.00145,.00026,3)
    }
   }
  }
  if(broad){
   const r=.12+.059*rnd()
   crown(tip,r,a)
   if(near)crown(elbow,r*.86,a+2)
  }
 }
 if(broad)crown(new V(.01,.83,-.03),.2,index)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
export function addForest(campus,specs){
 const cells=new Map(),models=[],materials=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide})
 materials.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 woodPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n woodPos=(instanceMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader=`
   varying vec3 woodPos;
   float grain(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec4 k=dot(i,vec3(1.,57.,113.))+vec4(0.,57.,113.,170.);
    vec4 n=mix(fract(sin(k)*4375.8),fract(sin(k+1.)*4375.8),f.x);
    return mix(mix(n.x,n.y,f.y),mix(n.z,n.w,f.y),f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float closeness=1.-smoothstep(14.,75.,vViewPosition.z);
   if(closeness>0.){
    vec3 p=woodPos;
    bool trunk=diffuseColor.r>diffuseColor.g;
    if(trunk){
     float ridge=grain(p*vec3(43.,2.,43.));
     diffuseColor.rgb*=1.+(ridge-.5)*closeness*.65;
     p*=vec3(3.,.25,3.);
    }
    float fiber=grain(p*5.)*.46+grain(p*16.)*.34+grain(p*38.)*.20;
    float edge=abs(dot(normalize(vNormal),normalize(vViewPosition)));
    if(!trunk && fiber<(.42-edge*.31)*closeness)discard;
    diffuseColor.rgb*=1.+(fiber-.5)*closeness*(diffuseColor.r>.4?.42:1.55);
   }
  `)
 }
 const near=[],far=[]
 for(let i=0;i<9;i++){near.push(treeMesh(i,true));far.push(treeMesh(i,false))}
 const obj=new T.Object3D()
 for(const [x,y,z,h,variant,angle,width] of specs){
  const key=Math.floor(x/92)*10000+Math.floor(z/92)*10+variant
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push([x,y,z,h,variant,angle,width])
 }
 for(const group of cells.values()){
  const kind=group[0][4]
  const mesh=new T.InstancedMesh(far[kind],materials,group.length)
  group.forEach(([x,y,z,h,v,angle,width],i)=>{
   obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.set(h*width,h,h*width*.91);obj.updateMatrix()
   mesh.setMatrixAt(i,obj.matrix)
  })
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=3
  mesh.castShadow=mesh.receiveShadow=true
  models.push([mesh,kind]);campus.add(mesh)
 }
 return (x,y,z,lite)=>{
  for(const [mesh,k] of models){
   const {center,radius}=mesh.boundingSphere
   const d=Math.hypot(x-center.x,z-center.z,y*.8)-radius
   mesh.visible=d<430+y*3+(mesh.visible?30:0)
   const close=d<(lite?42:87)+(mesh.geometry===near[k]?15:0)
   mesh.geometry=close?near[k]:far[k]
  }
 }
}

