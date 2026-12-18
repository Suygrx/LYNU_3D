import {chromium} from 'playwright'
import {build} from 'vite'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const probe=`
let clock=last
window.step=(count=1)=>{while(count-->0)tick(clock+=1000/60);return {yaw,pitch,y,near:cam.near,eye:cam.position.y}}
window.pose=(height,angle,px=625,pz=930)=>{
 started=playing=fly=true;x=px;z=pz;y=height;yaw=0;pitch=angle;keys={};flakes.visible=false
 window.step()
}
window.pixels=()=>{
 const gl=r.getContext(),a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a)
 return a
}
`
const result=await build({configFile:false,logLevel:'silent',build:{write:false,rollupOptions:{input:'main.js'}},plugins:[{name:'camera-test',transform(src,id){
 if(id.endsWith('main.js'))return src.replaceAll('requestAnimationFrame(tick)','void 0')+probe
}}]})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:640,height:400}})
 p.on('pageerror',e=>{throw e})
 await p.setContent(readFileSync('index.html','utf8').replace(/<script type="module".*?<\/script>/,''))
 await p.addScriptTag({content:result.output[0].code,type:'module'})
 await p.waitForFunction(()=>typeof window.pose==='function',null,{timeout:5000})
 const info=await p.evaluate(()=>{
  pose(510,-1.52)
  const a=pixels(),image=document.querySelector('canvas').toDataURL('image/jpeg',.95)
  const state=step()
  const b=pixels()
  pose(510,-1.52,625.08)
  const c=pixels()
  let stable=0,moving=0
  for(let i=0;i<a.length;i+=4){
   stable+=Math.abs(b[i]-a[i])>16
   moving+=Math.abs(c[i]-b[i])>16
  }
  pose(200,-.8)
  document.dispatchEvent(new MouseEvent('mousemove',{buttons:1,movementX:1200,movementY:-720}))
  const spike=step()
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  const forward=step(5)
  dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
  document.dispatchEvent(new MouseEvent('mousemove',{buttons:1,movementX:64,movementY:20}))
  const first=step(),second=step(),settled=step(6)
  dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
  const up=step()
  return {state,stable,moving,spike,forward,image,first,second,settled,up}
 })
 writeFileSync('aerial.jpg',Buffer.from(info.image.split(',')[1],'base64'));delete info.image;console.log(info)
 if(!process.argv.includes('--baseline')){
  assert(info.state.near>5)
  assert(Math.abs(info.spike.yaw)<.05)
  assert.equal(info.forward.y,200)
  assert(info.moving<7000)
  assert.equal(info.stable,0)
  assert(info.first.yaw<0&&info.second.yaw===info.first.yaw&&info.settled.yaw===info.first.yaw)
  assert(Math.abs(info.settled.yaw+64*.00155*.6)<.001)
  assert(info.up.y>info.settled.y)
 }
}finally{await browser.close()}


