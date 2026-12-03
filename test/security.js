// Checks the private-network guard and the 2 MB read cap inside the real extension service worker.
// A local server plays both "the user's router" (127.0.0.1) and "a business website" (shop.test, mapped to 127.0.0.1).
// Usage: node test/security.js   (needs Google Chrome; set CHROME=<path to chrome> if it is not in the default Windows place)
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const assert = require('assert/strict');
const EXT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const hits = []; let bigSent = 0;
const server = http.createServer((req, res) => {
  hits.push(req.url);
  if (req.url === '/redir') { res.writeHead(302, { Location: `http://127.0.0.1:${PORT}/inside` }); return res.end(); }
  if (req.url === '/big') {
    res.writeHead(200, { 'content-type': 'text/html' });
    const chunk = Buffer.alloc(64 * 1024, 'a');
    const pump = () => { while (bigSent < 40e6) { bigSent += chunk.length; if (!res.write(chunk)) return res.once('drain', pump); } res.end(); };
    res.on('close', () => {}); return pump();
  }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end('<html><a href="mailto:info@shop.test">mail</a></html>');
});
let PORT;
server.listen(0, '127.0.0.1', async () => {
  PORT = server.address().port;
  const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'llp-sec-'))}`, '--no-first-run', `--host-resolver-rules=MAP shop.test 127.0.0.1:${PORT}, MAP *.nip.io 127.0.0.1, MAP *.attacker.example 127.0.0.1, MAP router 127.0.0.1`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const out = chrome.stdio[3], inp = chrome.stdio[4];
  let id = 0, buf = ''; const pend = {};
  inp.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { pend[++id] = r; out.write(JSON.stringify({ id, method, params, sessionId }) + '\0'); });
  const ev = async (sid, expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
  const done = (code) => { chrome.kill(); server.close(); process.exit(code); };
  setTimeout(() => { console.error('timed out'); done(1); }, 90000);
  try {
    const { result: { id: extId } } = await send('Extensions.loadUnpacked', { path: EXT });
    let sw;
    for (let t = 0; t < 20 && !sw; t++) { await sleep(300); sw = (await send('Target.getTargets')).result.targetInfos.find((x) => x.type === 'service_worker' && x.url.includes(extId)); }
    const s = (await send('Target.attachToTarget', { targetId: sw.targetId, flatten: true })).result.sessionId;
    await sleep(500);
    const rules = await ev(s, `chrome.declarativeNetRequest.getSessionRules().then((r) => r.length)`);
    console.log('session rules installed:', rules, 'of', await ev(s, 'PRIVATE_URLS.length'));
    assert.equal(rules, await ev(s, 'PRIVATE_URLS.length'), 'every guard rule must compile');

    const r1 = await ev(s, `get('http://127.0.0.1:${PORT}/router')`);
    console.log('1. listing points at 127.0.0.1 ->', r1.status, '| server hit:', hits.includes('/router'));
    assert.equal(r1.status, 0); assert.ok(!hits.includes('/router'));

    const r2 = await ev(s, `fetch('http://127.0.0.1:${PORT}/direct').then(() => 'reached', (e) => 'blocked: ' + e.message)`);
    console.log('2. raw fetch to 127.0.0.1 (DNR guard) ->', r2, '| server hit:', hits.includes('/direct'));
    assert.ok(r2.startsWith('blocked')); assert.ok(!hits.includes('/direct'));

    // Redirect hops are only seen by the session rules, so check names that hide a private IP reach nothing.
    for (const [u, tag] of [[`http://evil.nip.io:${PORT}/w1`, '/w1'], [`http://10-0-0-1.attacker.example:${PORT}/w2`, '/w2'], [`http://router.:${PORT}/w3`, '/w3']]) {
      const r = await ev(s, `fetch('${u}').then(() => 'reached', () => 'blocked')`);
      console.log('2b. raw fetch', u.replace(/:d+/, ''), '->', r, '| server hit:', hits.includes(tag));
      assert.equal(r, 'blocked'); assert.ok(!hits.includes(tag));
    }

    const ctl = await ev(s, `fetch('http://ok.attacker.example:${PORT}/ctl').then(() => 'reached', () => 'blocked')`);
    console.log('2c. control: ordinary name in the same setup ->', ctl);
    assert.equal(ctl, 'reached', 'the blocks above must come from the guard, not from the test setup');

    const r3 = await ev(s, `get('http://shop.test/redir')`);
    console.log('3. public site redirects into 127.0.0.1 ->', r3.status, '| /redir hit:', hits.includes('/redir'), '| /inside hit:', hits.includes('/inside'));
    assert.equal(r3.status, 0); assert.ok(hits.includes('/redir')); assert.ok(!hits.includes('/inside'));

    const r4 = await ev(s, `get('http://shop.test/page').then((r) => ({ status: r.status, emails: MLS.emails(r.html) }))`);
    console.log('4. normal public site ->', JSON.stringify(r4));
    assert.equal(r4.status, 200); assert.deepEqual(r4.emails, ['info@shop.test']);

    const r5 = await ev(s, `get('http://shop.test/big').then((r) => r.html.length)`);
    await sleep(500);
    console.log('5. 40 MB page -> kept', r5, 'chars; server managed to send', (bigSent / 1e6).toFixed(1), 'MB before the read stopped');
    assert.equal(r5, 2_000_000); assert.ok(bigSent < 40e6);

    const r6 = await ev(s, `Promise.all(['http://192.168.1.1/', 'http://router/', 'http://nas.local/', 'http://[::1]/', 'http://2130706433/', 'https://example.com:8443/', 'file:///C:/x'].map((u) => get(u).then((r) => r.status)))`);
    console.log('6. other private/odd URLs ->', r6.join(','));
    assert.ok(r6.every((x) => x === 0));
    console.log('SECURITY CHECK PASSED');
    done(0);
  } catch (e) { console.error('SECURITY CHECK FAILED:', e.message); done(1); }
});
