import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createTour,duration as seconds} from './arrival.js'
import {metresPerUnit} from './scale.js'
for(const aspect of [1.6, .75]){
 const path=createTour(aspect,12),speeds=[]
 let prev=path(0)
 for(let i=1;i<=seconds*60;i++){
  const next=path(i/(seconds*60))
  speeds.push(60*Math.hypot(...next.slice(0,3).map((v,j)=>(v-prev[j])*(j===1?1:metresPerUnit))))
  prev=next
 }
 console.log(aspect,Math.min(...speeds),Math.max(...speeds))
 assert(Math.min(...speeds)>.99*Math.max(...speeds))
}
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1080,height:660}})
 page.on('pageerror',err=>{throw err})
 page.on('console',m=>{if(m.type()==='error')throw Error(m.text())})
 const url=new URL('./雪落洛师.html',import.meta.url).href
 await page.goto(url)
 await page.waitForSelector('div[aria-hidden=true] svg')
 await page.waitForTimeout(1100)
 await page.screenshot({path:'intro.jpg'})
 await page.waitForSelector('div[aria-hidden=true] svg',{state:'detached'})
 await page.screenshot({path:'home.jpg'})
 await page.click('#tour')
 await page.waitForSelector('.touring',{state:'attached'})
 await page.keyboard.press('Escape')
 await page.waitForSelector('#go')
 await page.goto('about:blank')
 await page.goto(url+'#tour')
 await page.waitForSelector('div[aria-hidden=true] svg')
 assert.equal(await page.locator('.touring').count(),0)
 await page.waitForSelector('.touring',{state:'attached'})
 assert.equal(await page.locator('#endTour').count(),0)
 assert.equal(await page.locator('div[aria-hidden=true] svg').count(),0)
 const begin=Date.now()
 await page.waitForTimeout(3050)
 await page.screenshot({path:'west-tour.jpg'})
 await page.waitForTimeout(Math.max(0,5480-(Date.now()-begin)))
 await page.screenshot({path:'tour.jpg'})
 await page.waitForTimeout(8800)
 await page.screenshot({path:'east-tour.jpg'})
 await page.mouse.move(300,300)
 await page.mouse.down()
 await page.mouse.move(390,330,{steps:4})
 await page.mouse.up()
 await page.waitForFunction(start=>performance.now()-start>28500,await page.evaluate(()=>performance.now())-(Date.now()-begin))
 await page.screenshot({path:'overview.jpg'})
 await page.waitForSelector('#go',{timeout:20000})
 const duration=(Date.now()-begin)/1000
 console.log('tour',duration)
 assert(duration>27&&duration<31)
 await page.click('#go')
 await page.waitForSelector('body.play',{state:'attached'})
}finally{await browser.close()}
