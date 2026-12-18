import * as T from 'three'
const gate=side=>side<0?181:152
export function atFence(x,z){
 const dx=x-756.5
 return Math.abs(Math.hypot(dx,Math.max(0,Math.abs(z-154.5)-33.5))-49)<.55&&Math.abs(z-gate(dx))>4.5
}
export function landmarks({campus,plan,box,pole,ball,block,white,tree,terrain,waterLevel,route}){
 const green=0x23554c,wood=0x833b28,stone=0x878988
 function rail(a,b,c,d){
  const len=Math.hypot(c-a,d-b),n=Math.ceil(len/3),yaw=-Math.atan2(d-b,c-a)
  plan.strokeStyle='#247460';plan.lineWidth=2.6;plan.beginPath();plan.moveTo(a,b);plan.lineTo(c,d);plan.stroke()
  for(let i=0;i<=n;i++){
   const x=a+(c-a)*i/n,z=b+(d-b)*i/n
   pole(green,x,.84,z,.067,1.8,.067)
   ball(white,x,1.75,z,.08,.053,.08)
   if(i<n)for(let j=1;j<10;j++)box(green,x+(c-a)*j/(10*n),.84,z+(d-b)*j/(10*n),.034,1.41,.034)
  }
  for(const y of [.16,1.52,1.58])box(y>1.55?white:green,(a+c)/2,y,(b+d)/2,len+.03,.066,.094,yaw)
 }
 for(const s of [-1,1]){
  const x=756.5+s*49,z=gate(s)
  route(7,x-s*6,z,s<0?682:827,z)
  rail(x,121,x,z-5);rail(x,z+5,x,188)
  for(const k of [-5,5]){
   box(stone,x,1,z+k,.56,2,.56);box(white,x,2.05,z+k,.65,.12,.65)
  }
  const arc=t=>[756.5+49*Math.cos(t),154.5+s*(33.5+49*Math.sin(t))]
  for(let i=0;i<54;i++)rail(...arc(Math.PI*i/54),...arc(Math.PI*(i+1)/54))
 }
 const x=454,z=383,h=terrain.height(x,z)
 plan.fillStyle='#975332';plan.beginPath();plan.arc(x,z,7,0,7);plan.fill()
 pole(stone,x,h+.045,z,4.7,.15,4.7)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+Math.PI/6,u=x+3.7*Math.sin(a),v=z+3.7*Math.cos(a)
  block(u,v,.35,.35)
  pole(wood,u,h+2,v,.18,3.84,.18)
  pole(stone,u,h+.33,v,.32,.44,.32)
  for(const y of [3.24,3.61])pole(0xd09950,u,h+y,v,.24,.11,.24)
  const b=a+Math.PI/6
  for(const y of [3.5,3.86])box(y<3.6?0x225352:wood,x+3.2*Math.sin(b),h+y,z+3.2*Math.cos(b),4,.29,.34,b)
  if(i%3!==2)box(wood,x+3.2*Math.sin(b),h+.55,z+3.2*Math.cos(b),3.68,.19,.53,b)
 }
 for(let i=0;i<14;i++){
  const f=i/14,r=5.3*(1-f)+.32
  const roof=new T.Mesh(new T.CylinderGeometry(r-.35,r,.28,6,1,false,Math.PI/6),new T.MeshStandardMaterial({color:i===0?0x303d48:0xe2ebf4}))
  roof.position.set(x,h+4.08+1.08*f+1.24*f*f,z);roof.castShadow=true;campus.add(roof)
 }
 pole(wood,x,h+6.53,z,.14,.75,.14);ball(0xca9547,x,h+6.95,z,.26,.35,.26)
 for(let i=0;i<23;i++){
  const a=i*2.4,u=x+Math.sin(a)*(18+i%5*3),v=z+Math.cos(a)*(31+i%4*6)
  if(Math.abs(u-x)>7)tree(u,v,5+i%5,i%3!==0)
 }
 const birds=[],sphere=new T.SphereGeometry(1,20,14)
 for(let i=0;i<5;i++){
  const group=new T.Group();campus.add(group);birds.push(group)
  function mesh(g,color){
   const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.68}))
   group.add(m);return m
  }
  function oval(color,a,b,c,l,w,d){
   const m=mesh(sphere,color);m.position.set(a,b,c);m.scale.set(l,w,d);return m
  }
  oval(0xfafafa,0,.145,0,.56,.26,.27)
  oval(white,-.44,.28,0,.29,.08,.16).rotation.z=-.3
  const neck=new T.CatmullRomCurve3([[.29,.22],[.45,.48],[.35,.88],[.45,1.03],[.59,1]].map(([a,b])=>new T.Vector3(a,b,0)))
  mesh(new T.TubeGeometry(neck,24,.072,10),0xfafafa)
  oval(0xfafafa,.59,1,0,.146,.111,.093)
  oval(0x242529,.69,.99,0,.07,.078,.083)
  oval(0xf57a22,.79,.95,0,.122,.047,.063).rotation.z=-.28
  for(const s of [-1,1]){
   oval(0x131719,.65,1.025,s*.085,.02,.02,.02)
   for(let j=0;j<4;j++)oval(0xf5f8ff,-.12-j*.064,.24+j*.039,s*(.197-j*.018),.37-j*.035,.116,.092).rotation.z=-.15-j*.084
   const wake=new T.Mesh(new T.PlaneGeometry(1.85,.026),new T.MeshBasicMaterial({color:0xdafaff,transparent:true,opacity:.39,depthWrite:false}))
   wake.rotation.order='YXZ';wake.rotation.set(-Math.PI/2,s*.31,0);wake.position.set(-1.08,.026,s*.52);group.add(wake)
  }
 }

 return time=>{
 birds.forEach((bird,i)=>{
  const {x,z,heading}=swanPose(time,i)
  bird.position.set(x,waterLevel+.01*Math.sin(time*2+i),z)
  bird.rotation.y=heading
 })
 }
}

export function swanPose(time,i){
 const a=time*(.046+i*.004)+i*2.4,rx=8+i,rz=3+i
 return {x:600+rx*Math.cos(a),z:(i<3?541-i*3:470-i*8)+rz*Math.sin(a),
  heading:Math.atan2(-rz*Math.cos(a),-rx*Math.sin(a))}
}
