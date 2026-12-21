const {chromium}=require('playwright'),assert=require('node:assert/strict')
const manifest=require(process.cwd()+'/voting-api/production/manifest.json')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const page=await b.newPage()
page.setDefaultTimeout(4000)
page.on('pageerror',e=>console.log(e.message))
const url='http://127.0.0.1:5197/',site='https://unpixelated-ideas.github.io'
const l=s=>page.locator(s)
let date='2027-01-01',id='443',serverNow='2027-02-15T00:00:00Z',finalized=true,show=true,hits=0
await page.route('**/*',r=>{
 const u=new URL(r.request().url()),path=u.pathname
 if(u.origin===url.slice(0,-1))return r.continue()
 const json=data=>r.fulfill({json:data,headers:{'Access-Control-Allow-Origin':site}})
 const exits=manifest.periods[date].stations[id]
 if(path==='/periods')return json({environment:'production',periods:[],serverNow})
 if(path==='/recognition'){
 hits++
 return json({environment:'production',places:show?[{exitId:exits[0],name:'Test Books',address:'Sample address'}]:[]})
 }
 if(path==='/results')return json({result:{stationId:id,finalized,winning:Object.fromEntries(exits.map((e,i)=>[e,exits.length-i]))}})
 if(u.origin===site&&(path==='/'||path.startsWith('/assets/')))return r.fulfill({path:process.env.PREVIEW_BUILD+(path==='/'?'/index.html':path)})
 return r.abort()
})
for(const [width,lang] of [[1200,'en'],[375,'es'],[768,'ko']]){
 await page.setViewportSize({width,height:840})
 await page.goto(url+'?recognition=sample#/station/complex-443?lang='+lang)
 await l('.station-recognition').waitFor()
 assert.equal(await l('li:has(.station-recognition) .numbered').innerText(),'2')
 assert.equal(await l('.station-recognition').count(),1)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.goto(url+'#/faq?lang='+lang)
 await l('.informational-page details').last().locator('summary').click()
 assert.equal(await l('.informational-page details[open] h3').count(),4)
 console.log(width,lang,'ok')
}
await page.goto(site+'/?recognition=sample#/station/complex-443')
await page.getByText('Test Books').waitFor()
assert.equal(await l('.station-recognition').count(),1)
show=false
await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
await l('.station-recognition').waitFor({state:'detached'})
assert.equal(await l('.station-detail-exits .numbered').count(),2)
console.log('Published and withdrawn; refreshes',hits)
const before=hits
finalized=false
await page.reload()
await l('.station-detail-status.state-pending').waitFor()
assert.equal(await l('.station-recognition').count(),0)
date='2027-03-08'
id=Object.keys(manifest.periods[date].stations)[0]
const station=require(process.cwd()+'/application/src/data/archive-directory.json').rows.find(r=>r.id===id||r.stationIds.length===1&&r.stationIds[0]===id)
for(const [days,state] of [[40,'future'],[21,'month'],[6,'countdown'],[-1,'active']]){
 serverNow=new Date(Date.parse(manifest.periods[date].startsAt)-days*86400000).toISOString()
 await page.goto(site+'/?test='+state+'#/station/'+station.id)
 await l('.station-detail-status.state-'+state).waitFor()
 assert.equal(await l('.station-recognition').count(),0)
}
assert.equal(hits,before)
console.log('No recognition fetch before results')
}finally{await b.close()}
})()
