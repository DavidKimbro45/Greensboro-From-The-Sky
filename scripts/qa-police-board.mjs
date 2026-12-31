// Run after npm run build with Puppeteer and Chrome installed.
// No external request, radio data or credentials needed.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { startProductionServer } from '../server/standalone/production.js';

const server = await startProductionServer({ env: { PORT:'4318', HOST:'127.0.0.1' } });
const origin = 'http://127.0.0.1:4318';
let browser;
try {
  browser = await puppeteer.launch({
    headless: 'shell',
    args: process.getuid?.() === 0 ? ['--no-sandbox'] : [],
  });
  for (const [width,height] of [[390,844],[1280,820],[320,568]]) {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.setViewport({width,height});
    await p.setRequestInterception(true);
    let fail = false;
    p.on('request', req => {
      if (!req.url().startsWith(origin + '/')) return req.abort();
      if (req.url().endsWith('/api/guilford/traffic')) return req.respond({
        status:fail ? 503 : 200, contentType:'application/json',
        body:JSON.stringify({ status:'ready', retrievedAt:new Date().toISOString(), data:{
          features:[{properties:{Road:'Test Road',EventType:'Closure'},geometry:{type:'Point',coordinates:[-79.79,36.07]}}],
        }}),
      });
      return req.continue();
    });
    await p.goto(origin + '/police.html', {waitUntil:'load'});
    const el = selector => 'gs-incident-board >>> ' + selector;
    await p.waitForSelector(el('.record'),{visible:true,timeout:6000});
    await p.waitForSelector(el('#pins .marker'),{visible:true,timeout:6000});
    assert.equal(await p.$$eval(el('.record'), rs => rs.length),4);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.click(el('.record[data-id="2"]'));
    assert.match(await p.$eval(el('.address'),a=>a.href), /236%20E/);
    assert.match(await p.$eval(el('.actions a:nth-child(2)'),a=>a.href), /pano&viewpoint=36.06944,-79.78722/);
    await p.type(el('#query'),'Elm & Market');
    assert.match(await p.$eval(el('#lookup-link'),a=>a.href), /Elm%20%26%20Market/);
    await p.click(el('.reset'));
    await p.click(el('#sources'));
    await p.waitForSelector(el('dialog[open]'));
    await p.click(el('.x'));
    await p.click(el('#roads'));
    await p.waitForSelector(el('[data-status="NCDOT"]'));
    assert.equal(await p.$$eval(el('.record'),rs=>rs.length),1);
    fail = true;
    await p.click(el('#reload'));
    await p.waitForFunction(() => document.querySelector('gs-incident-board').shadowRoot.getElementById('notice').textContent.includes('Stale'));
    await p.click(el('#demo'));
    assert.equal(await p.$$eval(el('.record'),rs=>rs.length),4);
    assert.deepEqual(errors,[]);
    console.log('Police board browser checks passed',width,height);
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
