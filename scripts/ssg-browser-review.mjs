import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(await readFile(new URL('../front/.vercel/output/functions/server.func/ssg/manifest.json',import.meta.url),'utf8'));
const token='local-browser-ssg-test-token-1234567890';
const children=[];
const start=(cwd,env)=>{
  const child=spawn(process.execPath,[root+(cwd==='back'?'back/dist/server.js':'scripts/serve-vercel-output.mjs')],{cwd:root+cwd,windowsHide:true,env:{...process.env,NODE_ENV:'production',DEPLOYMENT_ENV:'local',...env},stdio:['ignore','pipe','pipe']});
  child.output=''; for(const stream of [child.stdout,child.stderr])stream.on('data',value=>child.output=(child.output+value).slice(-5000));
  children.push(child);return child;
};
const ready=async(url,child)=>{for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error(child.output);try{if((await fetch(url)).ok)return}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Not ready '+child.output)};
async function checkNavigation(page, link, action) {
  const path = await link.getAttribute('href');
  const dataPath = path + '_.data';
  const matches = request => new URL(request.url()).pathname === dataPath;
  const requests = [];
  const record = request => { if (matches(request)) requests.push(request); };
  page.on('request', record);
  try {
    await link[action]();
    // Hold the pointer or focus past React Router's intent delay.
    await page.waitForTimeout(250);
    assert.equal(requests.length, 0, 'Hover/focus must not fetch non-reusable data for ' + path);
    const response = page.waitForResponse(r => matches(r.request()));
    if (action === 'focus') await link.press('Enter');
    else await link.click();
    await page.waitForURL('http://127.0.0.1:4300' + path);
    const data = await response;
    assert.equal(requests.length, 1, 'One navigation data request for ' + path);
    assert.ok(['static', 'cached'].includes(data.headers()['x-roniella-render']), path);
  } finally {
    page.off('request', record);
  }
}
let browser;
try{
  const api=start('back',{API_PORT:'4301',CONTENT_PROVIDER:'files',BACKEND_API_TOKEN:token});
  await ready('http://127.0.0.1:4301/ready',api);
  const web=start('front',{PORT:'4300',BACKEND_ORIGIN:'http://127.0.0.1:4301',BACKEND_API_TOKEN:token,SITE_ORIGIN:manifest.origin,ALLOW_INDEXING:manifest.noindex?'false':'true'});
  await ready('http://127.0.0.1:4300/health',web);
  assert.equal((await fetch('http://127.0.0.1:4300/')).headers.get('x-roniella-render'),'static');
  browser=await chromium.launch({channel:'chrome',headless:true});
  const directory=new URL('../.qa/ssg-review/',import.meta.url);await mkdir(directory,{recursive:true});
  const rows=[];
  for(const javaScriptEnabled of [false,true]){
    for(const width of [390,1440]){
      const context=await browser.newContext({javaScriptEnabled,viewport:{width,height:1000}});
      // Only the hosted platform serves this script. Keep the local SSG review offline.
      await context.route('http://127.0.0.1:4300/_vercel/insights/script.js', route =>
        route.fulfill({ contentType: 'application/javascript', body: '' }));
      const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
      const tour = '/tours/china-may-2027/';
      for(const path of ['/','/about/','/blog/','/tours/',tour,'/blog/uzbekistan-silk-road/','/gallery/']){
        const response=await page.goto('http://127.0.0.1:4300'+path,{waitUntil:'networkidle'});
        assert.equal(response.status(),200);assert.equal(await page.locator('h1').count(),1);
        assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
        const sizes=await page.evaluate(()=>({body:document.documentElement.scrollWidth,viewport:innerWidth}));
        assert.ok(sizes.body<=sizes.viewport+2,'Horizontal overflow '+path);
        rows.push({path,width,javaScriptEnabled,render:response.headers()['x-roniella-render']??'dynamic',errors:[...errors]});
        if (path === '/about/') {
          for (const index of [0, 1, 2, 3]) {
            assert.equal(await page.locator(`#reading-section-${index}`).count(), 1, 'Each original bookmark resolves once');
          }
        }
        if (path === tour) {
          assert.equal(await page.locator('#callback-form select[name="destination"] option:checked').innerText(), 'סין');
          assert.equal(await page.locator('#callback-form [name="privacyAccepted"]').isChecked(), false);
          assert.equal(await page.locator('#callback-form form').getAttribute('action'), tour + '#callback-form');
          await page.locator('.tour-actions a[href="#journy"]').click();
          const days = page.locator('#journy details');
          const expanded = page.locator('#journy details[open]');
          assert.ok(await days.count() > 1);
          await days.nth(1).locator('summary').click();
          assert.equal(await expanded.count(), 2);
          const controls = page.locator('.editorial-itinerary-controls');
          if (javaScriptEnabled) {
            await controls.getByRole('button', { name: 'פתיחת כל הימים' }).click();
            assert.equal(await expanded.count(), await days.count());
            await controls.getByRole('button', { name: 'סגירת כל הימים' }).click();
            assert.equal(await expanded.count(), 0);
            await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
            assert.equal(await expanded.count(), await days.count());
            await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
            assert.equal(await expanded.count(), 0);
          } else assert.equal(await controls.count(), 0);
        }
        if(path==='/'&&javaScriptEnabled){
          await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,70));}scrollTo(0,0)});
          await page.waitForTimeout(300);
          assert.equal(await page.locator('img').evaluateAll(images=>images.filter(image=>!image.complete||!image.naturalWidth).length),0,'Homepage photos load after scrolling');
          await page.screenshot({path:fileURLToPath(new URL('home-'+width+'.png',directory)),fullPage:true});
          await checkNavigation(page, page.locator('.hero-actions a[href="/tours/"]'), 'hover');
          await checkNavigation(page, page.locator('.tour-card .card-link').first(), 'focus');
          if (width === 390) await page.locator('.mobile-menu summary').click();
          const navigation = width === 390 ? '.mobile-menu' : '.desktop-nav';
          await checkNavigation(page, page.locator(navigation + ' a[href="/about/"]'), 'hover');
        }
      }
      assert.deepEqual(errors,[]);await context.close();
    }
  }
  await writeFile(new URL('report.json',directory),JSON.stringify(rows,null,2));
  console.log(`PASS: ${rows.length} Chrome checks on static and dynamic pages, Hebrew content with and without JavaScript, itinerary controls and print restoration, callback defaults, one H1, RTL and no overflow or browser errors.`);
}finally{
  if(browser)await browser.close();
  await Promise.all(children.map(async child=>{if(child.exitCode===null){const stopped=once(child,'exit');child.kill();await stopped;}}));
}
