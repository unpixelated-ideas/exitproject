// Run from project root with Playwright on NODE_PATH and a disposable Vite build in PREVIEW_BUILD.
// Every HTTP request is intercepted. No live sites, real credentials or provider calls.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { periods } = require(path.resolve('voting-api/production/manifest.json'));
const site = 'https://unpixelated-ideas.github.io';
const first = periods['2027-01-01'];
const second = periods['2027-01-04'];
const receipt = 'VOTE-12345678-1234-4123-8123-123456789012';
async function run(browser, mode) {
 const context = await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 const page = await context.newPage();
 page.setDefaultTimeout(5000);
 const errors = [], votes = [], requests = [];
 page.on('pageerror', e=>errors.push(e.message));
 const practice = mode==='practice';
 await context.route('**/*',route=>{
  const r=route.request(), url=new URL(r.url()), p=url.pathname;
  const json=(body,status=200)=>route.fulfill({json:{environment:'production',...body},status,
   headers:{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'Content-Type'}});
  if(r.method()==='OPTIONS')return json({});
  if(p==='/periods')return json({
   serverNow:practice?'2026-12-20T12:00:00Z':'2027-01-05T12:00:00Z',
   periods:practice?[]:[first,second].map(({id,stations,startsAt,closesAt})=>({id,stationIds:Object.keys(stations),startsAt,closesAt})),
  });
  if(p==='/votes'){votes.push(r.postDataJSON());return json({receipt},201);}
  if(p==='/nominations'){
   requests.push(r.postDataJSON());
   return requests.length===1?json({error:'database_unavailable'},503):json({saved:true});
  }
  if(url.hostname==='challenges.cloudflare.com')return route.fulfill({contentType:'text/javascript',
   body:"window.turnstile={render(el,opts){opts.callback('local-fixture');return 'sample'},remove(){}}"});
  if(url.origin===site && (p==='/'||p.startsWith('/assets/')))return route.fulfill({
   path:path.join(process.env.PREVIEW_BUILD,p==='/'?'index.html':p)});
  return route.abort();
 });
 const ballot=Object.fromEntries(Object.entries(first.stations).map(([s,ids])=>[s,Object.fromEntries(ids.map((id,i)=>[id,i+1]))]));
 await page.addInitScript(({ballot,practice})=>{
  localStorage.setItem('exit-project:v2:intro:2027-01-01','true');
  if(!practice)localStorage.setItem('exit-project:v2:ballot:2027-01-01',JSON.stringify(ballot));
 },{ballot,practice});
 const l=s=>page.locator(s);
 await page.goto(site+'/?nominations=all'+(practice?'':'#/ballot/2027-01-01'));
 await l('.exit-editor').waitFor();
 const input=l('.nomination input');
 if(practice){
  assert.equal(await input.count(),0);
  for(let i=0;i<4;i++)await l('.number-picker:visible .number-buttons button').nth(i).click();
  await l('.practice-completion').waitFor();
  assert.equal(votes.length+requests.length,0);
 }else{
  await input.waitFor();
  const name="서울 Café <b>test</b>";
  if(mode!=='empty')await input.fill(mode==='partial'?'   ':name);
  await l('.step-review').click();
  const submit=l('.review-panel .primary');
  if(mode==='partial')assert.match(await submit.innerText(),/without incomplete/);
  await submit.click();
  await l('.receipt-toggle').click();
  await l('.confirmation').getByText(receipt,{exact:false}).waitFor().catch(async e=>{console.log(errors,votes.length,(await l('body').innerText()).slice(-500));throw e;});
  if(mode==='retry'){
   await page.getByRole('button',{name:'Retry nominations'}).click();
   await page.getByText('Nominations saved.',{exact:true}).waitFor();
   assert.equal(requests.length,2);
   assert.deepEqual(requests[0],requests[1]);
   assert.equal(requests[0].entries[0].name,name);
   assert.equal(requests[0].periodId,first.id);
   assert.equal(requests[0].receipt,receipt);
   assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('서울 Café')),false);
  }else assert.equal(requests.length,0);
  assert.equal(votes.length,1);
  assert.deepEqual(votes[0].ballot,ballot);
  assert(!JSON.stringify(votes).includes(name));
 }
 assert.deepEqual(errors,[]);
 await context.close();
 console.log(mode,'passed');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const mode of ['practice','empty','partial','retry'])await run(browser,mode);}
 finally{await browser.close();}
})();
