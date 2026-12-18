// x,z are plan coordinates; heights are metres. Keep all structural walls on the traced footprints.
const halls={
 '桃园餐厅':[3,0x657588,0x374b62,0xa45137],
 '李园餐厅':[3,0x625f5d,0x383838,0xd9c8af],
 '桂园餐厅':[2,0xd4d4c9,0x56636d,0x865447],
 '枣园餐厅':[2,0xeee3ce,0x69645b,0x8d3427],
 '榴园餐厅':[2,0xb26f57,0x644339,0xe4bb76]
}
export function category({x,z,name,color,h}){
 if(halls[name])return 'hall'
 if(color===0xb39e8c||x<430&&z<570)return 'housing'
 if(h===18&&((x<389&&z>648&&z<1120)||(x>862&&(z<290||z>735))||(x>1010&&z>565&&z<735))&&!name)return 'dorm'
 if(h===21&&x<765&&z>670||name?.includes('学院')||name==='承义楼'||name==='敦厚楼'||name==='洛书楼')return 'school'
 return 'other'
}
export function detailBuilding(b,tools){
 const kind=category(b)
 if(kind==='other'||kind==='housing')return false
 const {box,part,sign,rand,white,slate}=tools
 const {x,z,w,d,name,color}=b
 const hall=kind==='hall',dorm=kind==='dorm',art=color===0xa96049
 const district=x<389?(z>900?1:0):z<290?2:z<790?3:4
 const [floors,stone,trim,accent]=hall?halls[name]:dorm?
 [6,[0xcac5ba,0xc1b5a5,0xd1c3b7,0xc6c6bd,0xc1aca0][district],0x62605b,[0x80594d,0x795b50,0x844d41,0x586660,0x874d3e][district]]:
 [b.h>=20?5:4,art?0xad6350:0x97938e,art?0x814b3c:0xbebbb1,art?0x522b25:0x873e30]
 const level=hall?5.1:dorm?3.16:4.05,H=level*floors
 const fine=(...args)=>part('detail',...args)
 const glazing=(...args)=>part('glazing',...args)
 const yifu=name?.startsWith('逸夫楼')
 const pane=()=>rand()<(hall?.16:dorm?.075:.035)?(rand()>.5?0xefdcb8:0xdcc5a3):[0x53636a,0x394750,0x657379][Math.floor(rand()*3)]
 part('facade',stone,x,H/2,z,w,H,d)
 box(trim,x,.44,z,w+.18,.88,d+.18)
 box(slate,x,H,z,w+1.35,.46,d+1.35)
 if(yifu||hall){
  box(trim,x,H-.49,z,w+.96,.4,d+.96)
  box(yifu?0x44413e:accent,x,H-.26,z,w+1.8,.12,d+1.8)
  box(white,x,H+.24,z,w+1.65,.08,d+1.65)
 }
 const flat=art||name==='枣园餐厅'
 if(flat)box(white,x,H+.33,z,w+1.4,.26,d+1.4)
 else{
  const rise=hall?3.3:dorm?1.65:2.15
  part('roof',0x455362,x,H+.18+rise/2,z,w+1.6,rise,d+1.6)
  part('roof',white,x,H+.38+rise/2,z,w+1.44,rise,d+1.44)
  box(white,x,H+rise+.44,z,w*.58,.14,d*.58)
 }
 for(let j=1;j<floors;j++){
  box(hall?stone:dorm?0xd4d0c7:art?trim:0x716e69,x,j*level,z,w+.24,hall?.55:.21,d+.24)
 }
 // Four local facade coordinate systems. The longer facades carry balconies or full-height pilasters.
 for(const [nx,nz,L,D] of [[0,1,w,d],[0,-1,w,d],[1,0,d,w],[-1,0,d,w]]){
  const face=(fn,c,u,y,out,span,height,depth)=>fn(c,x+u*nz+nx*(D/2+out),y,z+u*nx+nz*(D/2+out),nz?span:depth,height,nz?depth:span)
  const bay=Math.max(1,Math.round(L/(hall?5.4:dorm?3.5:4.4)))
  const size=L/bay,main=nz===1,short=L<14
  const entrance=main&&(name||dorm&&w>16)
  const doorW=Math.min(L*.72,hall?12:dorm?4.6:8.6)
  const atrium=entrance&&hall&&name!=='枣园餐厅'
  for(let i=0;i<bay;i++){
   const u=(i+.5)*size-L/2
   if(!dorm&&!short)face(box,trim,u-size*.5,H*.5,.16,hall?.57:.47,H,.54)
   if(dorm&&i%4===0)face(fine,accent,u-size*.5,H*.5,.08,.36,H,.2)
   if(atrium&&Math.abs(u)<doorW*.52)continue
   if(name==='李园餐厅'&&main&&Math.abs(u)>doorW*.6){
    for(let j=0;j<3;j++)face(box,0x98a9ac,u,(j+.56)*level,.15,size*.56,.64,.14)
    continue
   }
   for(let j=0;j<floors;j++){
    if(!j&&entrance&&Math.abs(u)<doorW/2+.6)continue
    const cy=(j+.53)*level,ww=size*(hall?.83:dorm?.61:.71),wh=level*(hall?.71:dorm?.54:.62)
    if(short&&dorm&&i%2===1)continue
    const tint=pane()
    face(tint>0xaaaaaa?box:glazing,tint,u,cy,.05,ww,wh,.16)
    if(yifu||hall){
     for(const s of [-1,1])face(fine,0x343b3e,u+s*ww*.49,cy,.15,.085,wh,.09)
     face(fine,0x393e40,u,cy+wh*.5,.16,ww,.1,.14)
    }
    face(fine,0x202e37,u,cy,.155,.075,wh,.07)
    face(fine,0x273b47,u,cy+wh*.23,.16,ww,.07,.07)
    face(fine,white,u,cy-wh/2,.21,ww+.22,.11,.32)
    if(dorm&&j>0&&!short&&((nz===1&&w>=d)||(nx===1&&d>w))){
     face(fine,0xc6bcb0,u,j*level+.1,.45,size-.05,.22,.94)
     face(fine,accent,u,j*level+.54,.86,size-.2,.64,.15)
     face(fine,white,u,j*level+.94,.86,size-.12,.11,.19)
     face(fine,trim,u-size*.47,j*level+.58,.55,.09,.98,.82)
     if((i+j)%3===0){
      face(fine,0xe8e1d4,u+size*.33,cy+.52,.35,.69,.56,.39)
      for(let k=-2;k<=2;k++)face(fine,trim,u+size*.33,cy+.52+k*.075,.55,.5,.03,.04)
     }
     if((district+i)%3===1)for(let k=-1;k<=1;k++)face(fine,trim,u+k*.72,j*level+.64,.83,.055,1.2,.09)
    }
   }
  }
  if(!short&&!dorm)for(const side of [-1,1])face(box,trim,side*(L/2-.42),H/2,.14,.84,H,.41)
  if(!dorm&&!hall&&!art&&L>17){
   const a=L/2-2.2
   face(box,trim,a,H*.5,.27,4.1,H,.52)
   face(box,0x3b5c6c,a,H*.48,.57,2.45,H*.83,.13)
   for(let j=1;j<floors;j++)face(fine,stone,a,j*level,.68,2.5,.37,.24)
  }
  if(!entrance)continue
  if(atrium){
   face(glazing,0x274557,0,H/2,.34,doorW,H,.63)
   for(let i=-5;i<=5;i++)face(box,0xd7d3c6,i*doorW/10,H/2,.74,.16,H,.21)
   for(let j=1;j<floors;j++)face(box,trim,0,j*level,.74,doorW,.28,.23)
  }
  const top=dorm?2.95:hall?4.05:3.75
  tools.block(x,z+d/2+.58,doorW+.46,1.16)
  if(yifu){
   // Recessed upper window bays between the two entrance piers.
   for(let j=1;j<floors;j++){
    face(glazing,0x344951,0,(j+.51)*level,.61,9.75,level*.86,.18)
    for(let k=-3;k<=3;k++)face(box,0x4e5152,k*1.4,(j+.51)*level,.75,.105,level*.88,.16)
    face(box,trim,0,(j+.97)*level,.68,10.2,.43,.81)
    face(box,white,0,(j+.97)*level+.24,.75,10.2,.07,.81)
   }
  }
  if(kind==='school'&&!art&&w>27){
   for(const side of [-1,1]){
    face(box,trim,side*5.65,H*.5,.46,1.32,H,.89)
    face(box,stone,side*5.65,H*.49,.95,.83,H*.94,.15)
    for(let j=0;j<3;j++)face(fine,0xa69f94,side*5.65+(j-1)*.22,H*.5,1.05,.05,H*.84,.12)
   }
   face(box,trim,0,H+.51,.63,13.1,1.16,1.35)
   face(box,white,0,H+1.14,.67,13.4,.18,1.54)
   for(let i=-4;i<=4;i++)face(fine,0xdacdb4,i*1.08,H+.51,1.35,.22,.76,.24)
  }
  face(box,0x1c2f40,0,top/2,.44,doorW,top,1)
  const n=hall?6:dorm?2:4
  for(let i=0;i<n;i++){
   const u=(i+.5)*doorW/n-doorW/2
   face(fine,i%2?0xe9b976:0x7092a2,u,top*.47,1,doorW/n-.16,top*.82,.09)
   face(fine,0x344752,u,1.24,1.1,doorW/n,.09,.11)
   face(fine,0xb7b2a5,u+(i%2?-.35:.35)*doorW/n,1.22,1.2,.055,.82,.07)
   face(fine,0x27353b,u,top*.8,1.1,doorW/n,.085,.1)
  }
  for(const side of [-1,1])face(box,accent,side*doorW/2,top/2,.92,.42,top,1.2)
  const overhang=hall?3.1:yifu?2.75:1.85
  if(hall||yifu){
   for(const s of [-1,1]){
    const u=s*(doorW*.5+.24)
    tools.block(x+u,z+d/2+1.26,1,1.64)
    face(box,accent,u,top*.5,1.24,.8,top,1.52)
    face(box,stone,u,.36,1.26,1,.72,1.64)
    face(fine,0xffeac1,u,2.4,2.04,.15,1.05,.09)
   }
   for(let k=-6;k<=6;k++)face(fine,0x553f34,k*doorW/13,top-.21,overhang*.55,.12,.1,overhang*.86)
  }
  if(dorm){
   face(box,accent,0,top+.47,.39,doorW+1,.77,.81)
   face(box,white,0,top+.9,.42,doorW+1.15,.11,.94)
   for(const s of [-1,1]){
    face(fine,0x443f3a,s*2.52,2.02,1.59,.29,.77,.2)
    face(fine,0xffe3ab,s*2.52,2.02,1.71,.17,.58,.07)
   }
  }
  face(box,trim,0,top,overhang/2,doorW+1.7,.35,overhang)
  face(box,white,0,top+.24,overhang/2,doorW+1.8,.14,overhang+.1)
  face(fine,0xffdf9a,0,top-.2,overhang-.18,doorW,.09,.12)
  if(name){
   const width=Math.min(L*.9,hall?12:10)
   if(name!=='枣园餐厅')face(box,0x473933,0,top+.42+width/12,overhang-.23,width+.22,width/6+.15,.3)
   if(name==='枣园餐厅')sign('枣 园 餐 厅',x,H+1.7,z+d/2,15,2.5)
   else sign(name,x,top+.42+width/12,z+d/2+overhang-.05,width,width/6)
  }
 }
 return true
}
