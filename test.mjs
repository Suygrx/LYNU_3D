import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const errors=[];const p=await browser.newPage({viewport:{width:960,height:540}})
p.on('pageerror',e=>{throw e});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.setDefaultTimeout(10000)
await p.goto(new URL('./雪落洛师.html',import.meta.url).href)
await p.waitForSelector('#spots button',{state:'attached'})
await p.waitForTimeout(900)
await p.screenshot({path:'preview.jpg'})
await p.click('#settings')
await p.locator('#prefs').screenshot({path:'comfort.png'})
await p.locator('#sense').press('ArrowLeft')
await p.check('#lite')
await p.check('#stats')
await p.click('#done')
await p.reload()
await p.waitForSelector('#spots button',{state:'attached'})
assert.equal(await p.inputValue('#sense'),'55')
assert.equal(await p.isChecked('#lite'),true)
await p.keyboard.press('c')
await p.click('#resetPrefs')
await p.click('#done')
await p.click('#go');await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');await p.keyboard.press('f');await p.waitForTimeout(700);console.log(await p.innerText('#place'))
await p.keyboard.press('c')
await p.waitForSelector('#prefs')
await p.click('#done')
await p.waitForSelector('body.play',{state:'attached'})
await p.keyboard.press('m');await p.click('#route');await p.waitForTimeout(400);await p.screenshot({path:'map.jpg'});await p.click('#spots button:nth-child(2)');await p.waitForTimeout(900);console.log(await p.innerText('#place'));await p.screenshot({path:'library.jpg'})
await p.setViewportSize({width:1440,height:1000})
for(let i=0;i<await p.locator("#spots button").count();i++){
 await p.keyboard.press('m')
 const btn=p.locator('#spots button').nth(i)
 const expected=await btn.innerText()
 if(i===17){await p.click('#loop');await p.locator('#panel').screenshot({path:'loop.png'})}
 if(i===0){
  console.log(await p.innerText('#metres'))
  await p.locator('#panel').screenshot({path:'route.png'})
  await p.click('#measure')
  for(const v of [1135,677.5])await p.locator('#map').click({position:{x:600*490/1320,y:(v+60)*490/1320}})
  const result=await p.innerText('#metres')
  console.log(result)
  assert(Math.abs(Number(result.match(/\d+/)[0])-563)<5)
  await p.click('#measure')
 }
 if(i===17)console.log(await p.innerText('#metres'))
 await btn.click()
 await p.waitForFunction(n=>document.querySelector('#place').textContent===n,expected)
 if(i>=26||i===18||i===16||i===17||i===2)await p.screenshot({path:'lake'+i+'.jpg'})
 if([3,10,11,20,21,23,24,25].includes(i))await p.screenshot({path:'view'+i+'.jpg'})
 if(i===15)await p.screenshot({path:'inner-gate.jpg'})
 console.log(expected)
}
await p.keyboard.press('c')
await p.check('#lite')
await p.click('#done')
await p.waitForTimeout(320)
await p.screenshot({path:'river-lite.jpg'})
assert.deepEqual(errors,[])
}finally{await browser.close()}













