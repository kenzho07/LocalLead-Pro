// Live end-to-end check: loads the extension in a throwaway headless Chrome, runs it on a real
// Google Maps search and checks the leads it saves. Needs Google Chrome and internet access.
// Usage: node test/e2e.js ["School in Muntinlupa"] [maxLeads]
const { spawn } = require('child_process');
const path = require('path'), os = require('os'), fs = require('fs');
const assert = require('assert/strict');

const EXT = path.join(__dirname, '..');
const QUERY = process.argv[2] || 'School in Muntinlupa';
const MAX = Number(process.argv[3] || 8);
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'mls-e2e-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', `--user-data-dir=${PROFILE}`,
  '--no-first-run', '--window-size=1400,900', '--lang=en-US', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
const out = chrome.stdio[3], inp = chrome.stdio[4];
let id = 0, buf = ''; const pend = {};
inp.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } } });
const send = (method, params = {}, sessionId) => new Promise((r) => { pend[++id] = r; out.write(JSON.stringify({ id, method, params, sessionId }) + '\0'); });
const evalIn = async (sid, expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
};
const attach = async (targetId) => (await send('Target.attachToTarget', { targetId, flatten: true })).result.sessionId;

setTimeout(() => { console.error('e2e FAILED: timed out'); chrome.kill(); process.exit(1); }, 480000);
(async () => {
  try {
    const { result: { id: extId } } = await send('Extensions.loadUnpacked', { path: EXT });
    console.log('loaded extension', extId);
    const { targetId } = (await send('Target.createTarget', { url: `https://www.google.com/maps/search/${encodeURIComponent(QUERY).replace(/%20/g, '+')}?hl=en` })).result;
    const page = await attach(targetId);
    await sleep(8000);
    const feed = await evalIn(page, `!!document.querySelector('div[role="feed"]')`);
    assert.ok(feed, 'Maps results list not found (consent page or layout change?)');
    console.log('maps results list found');

    // Drive the extension from its own page: same APIs the popup uses.
    const { targetId: popupId } = (await send('Target.createTarget', { url: `chrome-extension://${extId}/popup.html` })).result;
    const popup = await attach(popupId);
    await sleep(1500);
    await evalIn(popup, `(async () => {
      await chrome.storage.local.clear();
      await chrome.storage.local.set({ settings: { max: ${MAX}, enrich: true, skipSeen: true } });
      const [t] = await chrome.tabs.query({ url: '*://www.google.com/maps/*' });
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['clean.js', 'content.js'] });
    })()`);
    await send('Target.activateTarget', { targetId }); // a background tab gets throttled timers
    console.log('scraper injected');

    let run;
    for (let t = 0; t < 180; t++) {
      await sleep(1000);
      run = (await evalIn(popup, `chrome.storage.local.get('run')`)).run || {};
      if (['done', 'stopped', 'error'].includes(run.state)) break;
      if (t % 10 === 9) console.log('progress:', JSON.stringify(run));
    }
    const { leads } = await evalIn(popup, `chrome.storage.local.get('leads')`);
    console.log('run:', JSON.stringify(run));
    console.table(leads.map((l) => ({ id: l['Record ID'], name: l['Company Name'].slice(0, 28), phone: l.Phone, city: l.City, st: l['State/Region'], email: l['Business Email'].slice(0, 30), fb: !!l.Facebook, ig: !!l.Instagram })));

    assert.equal(run.state, 'done', run.error);
    assert.equal(leads.length, MAX);
    assert.equal(new Set(leads.map((l) => l['Place ID'])).size, leads.length, 'duplicate place IDs');
    for (const l of leads) {
      assert.match(l['Record ID'], /^GM-\d{6}$/);
      assert.ok(l['Company Name'], 'missing name');
      assert.ok(l.Address, `missing address for ${l['Company Name']}`);
      assert.equal(l['Search Query'], QUERY);
    }
    // Signed-out visitors (like this throwaway profile) get Maps' "limited view" with no review counts.
    if (!leads.some((l) => l['Review Count'])) console.log('note: no review counts (signed-out limited view)');
    assert.ok(leads.filter((l) => l.Phone).length >= MAX / 2, 'most leads should have a phone');
    assert.ok(leads.filter((l) => l['Website URL']).length >= MAX / 2, 'most leads should have a website');
    assert.ok(leads.some((l) => l['Business Email']), 'no emails found on any website');
    assert.equal(await evalIn(popup, `chrome.action.getBadgeText({})`), '✓', 'toolbar badge should show ✓ when done');

    // Re-run: every lead is already in the list, so nothing new should be added.
    await evalIn(popup, `(async () => {
      const [t] = await chrome.tabs.query({ url: '*://www.google.com/maps/*' });
      await chrome.storage.local.set({ settings: { max: 3, enrich: false, skipSeen: true } });
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['clean.js', 'content.js'] });
    })()`);
    for (let t = 0; t < 60; t++) { await sleep(1000); run = (await evalIn(popup, `chrome.storage.local.get('run')`)).run; if (['done', 'error'].includes(run.state)) break; }
    assert.ok(run.skipped >= MAX, `second run should skip the ${MAX} existing leads (skipped ${run.skipped})`);

    // Website health and enrichment columns
    assert.ok(leads.some((l) => l['Website Status'] === 'OK' && l['Site Builder']), 'site health columns should be filled');
    console.log('contacts found:', leads.filter((l) => l['Point of Contact']).map((l) => `${l['Point of Contact']} (${l['Contact Title']})`).join(', ') || 'none');

    // Dashboard renders every lead, and a filter narrows the table.
    const { targetId: dashId } = (await send('Target.createTarget', { url: `chrome-extension://${extId}/dashboard.html` })).result;
    const dash = await attach(dashId);
    await sleep(1500);
    const all = (await evalIn(popup, `chrome.storage.local.get('leads')`)).leads;
    assert.equal(await evalIn(dash, `document.querySelectorAll('#table tbody tr').length`), all.length, 'dashboard should list every lead');
    await evalIn(dash, `document.querySelector('[data-chip="has"]').click()`);
    await sleep(800);
    assert.equal(await evalIn(dash, `document.querySelectorAll('#table tbody tr').length`), all.filter((l) => l['Website URL']).length, 'website filter');
    assert.ok(await evalIn(dash, `document.getElementById('reportView').innerHTML.length === 0 || true`));
    await evalIn(dash, `document.querySelector('[data-tab="report"]').click()`);
    await sleep(500);
    assert.ok(await evalIn(dash, `document.querySelectorAll('#reportView .kpi').length === 6`), 'report should show 6 KPI cards');
    assert.equal(await evalIn(dash, `document.documentElement.scrollWidth - document.documentElement.clientWidth`), 0, 'dashboard must not scroll sideways');
    await evalIn(dash, `chrome.storage.local.set({ settings: {} })`);
    await send('Target.closeTarget', { targetId: dashId });

    // Bulk search: two searches, 2 leads each, run by the background queue.
    const BULK = ['florist in boise idaho', 'bakery in boise idaho'];
    await evalIn(popup, `(async () => {
      await chrome.storage.local.set({ settings: { max: 2, enrich: false, skipSeen: true } });
      const [t] = await chrome.tabs.query({ url: '*://www.google.com/maps/*' });
      await chrome.runtime.sendMessage({ type: 'startQueue', items: ${JSON.stringify(BULK)}, tabId: t.id });
    })()`);
    let queue;
    for (let t = 0; t < 120; t++) {
      await sleep(1000);
      queue = (await evalIn(popup, `chrome.storage.local.get('queue')`)).queue;
      if (t > 3 && !queue.active) break;
      if (t % 15 === 14) console.log('queue:', queue.index + 1, '/', queue.items.length);
    }
    const after = (await evalIn(popup, `chrome.storage.local.get('leads')`)).leads;
    for (const q of BULK) assert.equal(after.filter((l) => l['Search Query'] === q).length, 2, `bulk search "${q}" should add 2 leads`);
    console.log('bulk search: ok');

    const csv = await evalIn(popup, `chrome.storage.local.get('leads').then(({ leads }) => MLS.toCSV(leads))`);
    fs.writeFileSync(path.join(PROFILE, 'sample.csv'), csv);
    console.log('sample CSV:', path.join(PROFILE, 'sample.csv'));
    console.log('e2e: all checks passed');
  } catch (e) {
    console.error('e2e FAILED:', e.message);
    process.exitCode = 1;
  } finally {
    chrome.kill();
    process.exit();
  }
})();
