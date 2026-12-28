const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
page.setDefaultTimeout(4000)
const l=s=>page.locator(s)
let posts=0
await page.route('**/*',r=>{if(r.request().method()==='POST')posts++;return r.request().url().startsWith('http://127.0.0.1:5197/')?r.continue():r.abort()})
await page.addInitScript(()=>localStorage.setItem('exit-project:v2:background-theme',JSON.stringify('7')))
for(const [id,n,width] of [['108',1,320],['443',2,390],['complex-611',40,768],['complex-611',40,1280]]){
 for(const lang of ['en','ko','es']){
 await page.setViewportSize({width,height:width===320?568:820})
 await page.emulateMedia({colorScheme:lang==='es'?'light':'dark'})
 await page.goto('http://127.0.0.1:5197/?nominations='+id+'&layout='+lang+'#/?lang='+lang)
 await l('.nomination input').waitFor()
 assert.equal(await l('.exit-row').count(),n)
 assert.equal(await l('html').getAttribute('lang'),lang)
 const feedback=page.locator('footer nav').getByRole('link',{name:require('../src/locales/'+lang+'.json').feedback,exact:true})
 assert.equal(await feedback.getAttribute('aria-disabled'),'true')
 assert.equal(await feedback.getAttribute('href'),null)
 assert.equal(await feedback.evaluate(e=>e.tabIndex),-1)
 assert.equal(await feedback.evaluate(e=>getComputedStyle(e).cursor),'not-allowed')
 assert.equal(await l('html').getAttribute('data-theme'),lang==='es'?'light':'dark')
 assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--page').toUpperCase()),'#B933AD')
 if(lang==='ko')await page.evaluate(()=>document.documentElement.dir='rtl')
 const help=l('.nomination-help > button'), tip=l('.nomination-help [popover]')
 assert(await help.getAttribute('aria-label'))
 assert(await l('.nomination input').evaluate(e=>e.labels[0].textContent.trim().length>0))
 assert((await help.boundingBox()).height>=44)
 await help.press('Enter')
 await tip.waitFor()
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 const rect=await tip.boundingBox()
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 console.log(width,lang,'overflow',overflow,'tip',Math.round(rect.x),Math.round(rect.y),Math.round(rect.width),Math.round(rect.height))
 assert.equal(overflow,0)
 assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=page.viewportSize().height+1)
 await tip.locator('button').press('Enter')
 const dialog=l('.nomination-help dialog')
 await dialog.waitFor()
 assert(await dialog.evaluate(e=>e.contains(document.activeElement)&&e.scrollWidth<=e.clientWidth))
 await page.keyboard.press('Escape')
 await dialog.waitFor({state:'hidden'})
 assert(await help.evaluate(e=>e===document.activeElement))
 await l('.nomination input').fill('مكتبة 서울 Café'.repeat(9))
 assert(await l('.nomination').evaluate(e=>e.scrollWidth<=e.clientWidth))
 if(width===1280&&lang==='en'){
  for(let i=0;i<40;i++)await l('.number-picker:visible .number-buttons button').nth(i).click()
  await l('.step-review').click()
  assert.equal(await l('.review-panel .review-number').count(),40)
  await l('.review-panel .primary').click()
  await l('.confirmation').waitFor()
 }
 }
}
assert.equal(posts,0)
}finally{await browser.close()}
})()
