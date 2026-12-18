import {cursorSVG,COLORS,easeInOut,easeOut} from './swarm-icons.js'

// A short, non-blocking Swarm Rebuild sequence for the live WebGL landing page.
export function arrival(onFinish){
 if(location.hash==='#survey')return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const layer=document.createElement('div')
 layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:8'
 layer.setAttribute('aria-hidden','true')
 document.body.append(layer)
 const tasks=['header>div','#tag','h1','#go','#tour','nav'].map((sel,i)=>{
  const el=document.querySelector(sel)
  if(!el)return
  const r=el.getBoundingClientRect(),c=COLORS[[9,3,5,1,0,11][i]]
  const cursor=document.createElement('div'),frame=document.createElement('div')
  cursor.style.cssText='position:absolute;left:0;top:0;filter:drop-shadow(0 2px 3px #14283966)'
  cursor.innerHTML='<svg style="width:42px;height:42px;stroke:none" viewBox="0 0 28 28">'+cursorSVG(i===2?'ibeam':i===3?'cross':'arrow',c)+'</svg>'
  frame.style.cssText='position:absolute;border:1px solid '+c+';left:'+(r.left-3)+'px;top:'+(r.top-3)+'px;height:'+(r.height+6)+'px'
  layer.append(frame,cursor)
  el.style.clipPath='inset(0 100% 0 0)'
  
  const flock=Array.from({length:reduced?0:4},(_,k)=>{
   const f=cursor.cloneNode(false)
   f.innerHTML='<svg style="width:27px;height:27px;stroke:none" viewBox="0 0 28 28">'+cursorSVG(k===2?'pen':'arrow',COLORS[(i*3+k)%COLORS.length])+'</svg>'
   layer.insertBefore(f,cursor)
   return f
  })
  return {i,r,el,frame,cursor,flock}
 }).filter(Boolean)
 let id,last,elapsed=0
 const stop=()=>{
  cancelAnimationFrame(id)
  layer.remove()
  tasks.forEach(({el})=>el.style.clipPath='')
  for(const key of ['pointerdown','keydown'])window.removeEventListener(key,stop,true)
 }
 for(const key of ['pointerdown','keydown'])window.addEventListener(key,stop,true)
 const unit=t=>Math.max(0,Math.min(1,t))
 function frame(t){
  if(!document.hidden)elapsed+=Math.min(100,Math.max(0,t-(last??t)))
  last=t
  for(const {i,r,el,cursor,frame,flock} of tasks){
   const age=elapsed-[0,170,330,820,1000,450][i]
   const approach=easeOut(unit(age/540)),p=easeInOut(unit((age-490)/(i===2?1150:750)))
   const exit=easeInOut(unit((age-(i===2?1770:1370))/520))
   const x=reduced?r.right:r.left+(innerWidth*(i%2?.86:.3)-r.left)*(1-approach)+p*r.width+exit*120
   const y=reduced?r.top:r.top+r.height*.52+(innerHeight*(i%2?.26:.75)-r.top-r.height*.52)*(1-approach)-exit*95
   cursor.style.transform='translate('+(x-9)+'px,'+(y-10)+'px)'
   cursor.style.opacity=unit(age/120)*(1-exit)
   
   flock.forEach((f,k)=>{
    const a=i*2+k*1.57+age*.0016,rad=35+18*k+260*(1-approach)+120*exit
    f.style.transform='translate('+(x+Math.cos(a)*rad)+'px,'+(y+Math.sin(a)*rad*.7)+'px)'
    f.style.opacity=unit((age-50*k)/160)*(1-exit)
   })
   frame.style.width=(p*r.width+6)+'px'
   frame.style.opacity=!reduced&&p>0&&p<1?'.85':'0'
   el.style.clipPath=reduced?'':'inset(0 '+(100*(1-(i===2?Math.floor(p*4)/4:p)))+'% 0 0)'
  }
  if(elapsed>3200){stop();onFinish?.()}
  else id=requestAnimationFrame(frame)
 }
 id=requestAnimationFrame(frame)
}


export const duration=29.5
import {swanPose} from './landmarks.js'

import {metresPerUnit as scale} from "./scale.js"
// Spline parameter, X, altitude, Z, continuous yaw, pitch, lens angle, tracking weight.
// Monotone Hermite tangents keep the low pass above water without overshoot.
const keys=[
 [0,600,6,1178,0,-.045,58,0],
 [3,584,49,1030,-.07,-.19,59,0],
 [6,581,35,840,-.12,-.12,52,0],
 [7.6,590,33,774,-.09,-.115,53,0],
 [9.6,600,63,678,0,-.32,51,0],
 [11,600,38,560,0,-.30,29,.45],
 [12,600,13,506,0,-.19,20,1],
 [13,600,4,466,-.02,-.21,23,1],
 [14,596,6,435,-.16,-.105,33,1],
 [17,521,78,350,-.86,-.41,58,.15],
 [22,392,136,318,-1.56,-.51,62,0],
 [24.5,565,197,157,-2.9,-.56,62,0],
 [27,928,201,421,-4.04,-.52,61,0],
 [29.5,964,167,841,-4.97,-.48,61,0],
 [31.5,737,261,981,-5.87,-.69,63,0],
 [34.8,616,1320,600,-2*Math.PI,-1.57,68,0]
]
function slope(i,j){
 if(!i||i===keys.length-1)return 0
 const a=keys[i-1],b=keys[i],c=keys[i+1]
 const l=(b[j]-a[j])/(b[0]-a[0]),r=(c[j]-b[j])/(c[0]-b[0])
 return l*r>0?2*l*r/(l+r):0
}
function sample(t,aspect,bird){
 const i=keys.findIndex((row,k)=>k>0&&row[0]>=t)-1
 const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=(t-a[0])/dt
 const pose=a.map((v,j)=>v+(b[j]-v)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*slope(i,j)-u*slope(i+1,j)))

 pose[1]+=(bird.x-600)*pose[7]
 pose[3]+=(bird.z-446)*pose[7]
 if(t>31.5)pose[2]+=(Math.min(2100,1320/Math.min(1,aspect))-1320)*(pose[2]-261)/1059
 return pose.slice(1,7)
}

// Reparameterize in metres, including elevation. Freeze the predicted crossing
// position once per flight so swimming cannot add drift to camera velocity.
export function createTour(aspect,start){
 const n=8192
 let points,lengths,total,pass=6
 for(let round=0;round<3;round++){
  const bird=swanPose(start+pass,3)
  lengths=new Float64Array(n+1)
  points=Array.from({length:n+1},(_,i)=>sample(keys.at(-1)[0]*i/n,aspect,bird))
  for(let i=1;i<=n;i++){
   const [x,y,z]=points[i],a=points[i-1]
   lengths[i]=lengths[i-1]+Math.hypot((x-a[0])*scale,y-a[1],(z-a[2])*scale)
  }
  total=lengths[n]
  pass=duration*lengths[points.findIndex(p=>p[2]<466+bird.z-446)]/total
 }
 return progress=>{
  const distance=total*Math.min(1,Math.max(0,progress))
  let lo=0,hi=n
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(lengths[mid]<distance)lo=mid
   else hi=mid
  }
  const u=(distance-lengths[lo])/(lengths[hi]-lengths[lo])
  return points[lo].map((v,j)=>v+(points[hi][j]-v)*u)
 }
}
