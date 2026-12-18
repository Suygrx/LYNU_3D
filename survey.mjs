import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parcel,metresPerUnit,area,pixelArea} from './scale.js'
assert(Math.abs(pixelArea*(metresPerUnit/2)**2-area)<1e-6)
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>{throw e})
 await page.goto(new URL('./雪落洛师.html#survey',import.meta.url).href)
 const {hydrology,planting,walls,roads,fields,bridges,outline,buildings}=await page.evaluate(()=>window.survey)
 console.log(hydrology);assert.equal(hydrology.connected+hydrology.south,hydrology.wetCount);assert(hydrology.south>0&&hydrology.dry>18);assert(hydrology.bed<hydrology.level)
 const blocks=[...buildings,{x:600,z:677.5,w:98,d:80,name:'图书馆'}]
 for(const [i,b] of blocks.entries()){
  for(const c of blocks.slice(0,i))assert(2*Math.abs(b.x-c.x)>=b.w+c.w||2*Math.abs(b.z-c.z)>=b.d+c.d,'建筑交叠')
  for(const [x,z,dx,dz,len,r] of roads){
   for(let j=0;j<=Math.ceil(len*2);j++){
    const t=j/Math.ceil(len*2)
    assert(Math.abs(x+dx*t-b.x)>=b.w/2+r||Math.abs(z+dz*t-b.z)>=b.d/2+r,'道路穿楼 '+b.x+' '+b.z+' '+x+' '+z)
   }
  }
 }
 const svg=[
 '<polygon fill="none" stroke="#005b38" stroke-width="3" points="'+parcel.map(([u,v])=>(u-53)/2+','+(v-100)/2).join(' ')+'"/>',
 ...walls.map(([l,r,t,b])=>`<rect x="${l+.4}" y="${t+.4}" width="${r-l-.8}" height="${b-t-.8}" fill="#bd135b" fill-opacity=".42" stroke="#a00d48" stroke-width=".8"/>`),
 ...roads.map(([x,z,dx,dz,len,r])=>`<path d="M${x} ${z}l${dx} ${dz}" stroke="#005daf" stroke-width="${2*r}" opacity=".46"/>`),
 ...bridges.map(({ax,az,u,v,len})=>`<path d="M${ax} ${az}l${u*len} ${v*len}" stroke="#e6480d" stroke-width="5"/>`),
 '<polygon fill="none" stroke="#005daf" stroke-width="1.6" points="'+outline.map(p=>p.x+','+p.z).join(' ')+'"/>',
 ...fields.map(([x,z,a,b])=>`<rect fill="none" stroke="#a00d48" stroke-width="2" x="${(x-53-a)/2}" y="${(z-100-b)/2}" width="${a}" height="${b}" rx="${a/2}"/>`)
 ].join('')
 writeFileSync('间距对照.html',`<!doctype html><meta charset="utf-8"><title>洛师 · 间距对照</title>
 <style>body{margin:0;background:#17354a;font:15px sans-serif;color:white}header{position:sticky;top:0;background:#17354a;padding:16px}button{padding:6px 14px}svg{display:block;margin:auto}input{vertical-align:middle}</style>
 <header><b>伊滨校区 · 平面核对</b>　红色为建筑及操场，蓝色为道路与湖岸　<label>模型透明度 <input type="range" min="0" max="1" step=".01" value="1" oninput="document.querySelector('g').style.opacity=this.value"></label>　<button onclick="document.querySelector('svg').style.width=this.textContent==='原图大小'?'2560px':'100%';this.textContent=this.textContent==='原图大小'?'适应窗口':'原图大小'">原图大小</button></header>
 <svg width="100%" viewBox="0 0 2560 2554"><image href="lynu-images/final/images/plan/plan_01.jpg" width="2560" height="2554"/><g transform="translate(53 100) scale(2)">${svg}</g></svg>`)
 await page.goto(new URL('./间距对照.html',import.meta.url).href)
 await page.waitForLoadState('load')
 await page.screenshot({path:'spacing.jpg',fullPage:true})
 console.log(planting,blocks.length,roads.length,bridges.length)
}finally{await browser.close()}


