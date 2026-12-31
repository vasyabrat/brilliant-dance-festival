// Optional browser smoke test. Use existing local Playwright installation:
// PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome node tests/security-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = path.resolve(__dirname, '../dist');
const config = require('../vercel.json');
const headers = Object.fromEntries(config.headers[0].headers.map(x => [x.key, x.value]));
const contentTypes = { '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon' };
const server = http.createServer((req,res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  let filename = path.join(dir, pathname);
  if (!path.extname(filename)) filename += '.html';
  const valid = filename.startsWith(dir + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile();
  const f = valid ? filename : path.join(dir,'404.html');
  res.writeHead(valid ? 200 : 404, { ...headers, 'Content-Type':contentTypes[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const b=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  try {
    for (const width of [1440,390,320]) {
      const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      await ctx.route('**/*', r=>r.request().url().startsWith(base+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
      const p=await ctx.newPage();
      const errors=[]; p.on('pageerror',e=>errors.push(e.message));
      for (const route of ['/', '/camp', '/registration', '/schedule', '/contact', '/partner-search','/judges','/vendors']) {
        const response=await p.goto(base+route,{waitUntil:'load'});
        assert.equal(response.status(),200,route);
        assert.equal(response.headers()['x-content-type-options'],'nosniff');
        assert.equal(await p.locator('a[href="/admin"]').count(),0);
        assert.equal(await p.locator('h1').count(),1,route);
        assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('js-ready')),true,route);
        assert.ok(await p.locator('body').innerText(),route);
        if(route==='/camp'){
          const text=await p.locator('body').innerText();
          for(const name of ['Alexander Chesnokov','Artem Kuklin','Riccardo Cocchi','Grażyna Grabicka']) assert.ok(text.includes(name), name);
        }
        if(route==='/registration'){
          assert.ok(await p.locator('a[href$=".pdf"]').count()>=6);
          assert.ok(await p.locator('a[href^="mailto:"]').count()>0);
        }
        if(route==='/contact'){
          assert.equal(await p.locator('#contact-form button[type=submit]').isEnabled(),true);
          await p.locator('#name').fill('SYNTHETIC LOCAL TEST');
          await p.locator('#email').fill('test@example.invalid');
          assert.equal(await p.locator('#contact-form').evaluate(f=>[...new FormData(f)].length),0);
          // Do not submit or invoke the actual external mail app.
        }
        if(route==='/judges') assert.ok(await p.locator('img[alt="Oleksandra Vereshchak"]').count());
        if(route==='/vendors') assert.ok((await p.locator('body').innerText()).includes('Lashes & Brushes'));
      }
      assert.equal(errors.length,0,errors.join('\n'));
      for(const route of ['/server/.secret_key','/server/admin_auth.json','/server/app.py','/data/content.json','/data/backups/test.json','/.git/config','/admin','/admin/admin.js','/README.md']) assert.equal((await ctx.request.get(base+route)).status(),404,route);
      for(const name of fs.readdirSync(path.join(dir,'assets/forms'))) assert.equal((await ctx.request.get(base+'/assets/forms/'+name)).status(),200,name);
      await ctx.close();
      console.log('Public routes, PDFs, private 404s, form controls, retained vendor/judge',width,'OK');
    }
    const noJS=await b.newContext({javaScriptEnabled:false});
    await noJS.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
    const p=await noJS.newPage(); await p.goto(base+'/contact');
    assert.equal(await p.locator('#contact-form button[type=submit]').isEnabled(),false);
    assert.ok((await p.locator('#form-status').innerText()).includes('email address above'));
    assert.ok(await p.locator('a[href^="mailto:"]').count()>0);
    await noJS.close();
    console.log('Contact fallback without JavaScript: disabled submit and direct email link OK');
  } finally { await b.close(); server.close(); }
})().catch(e=>{console.error(e);server.close();process.exit(1);});
