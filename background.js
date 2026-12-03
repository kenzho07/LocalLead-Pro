// Service worker:
//  1. Visits business websites for emails, social links, a point of contact and site-health signals.
//     (Runs here, not in the page, because content scripts can't make cross-origin requests.)
//  2. Runs the bulk search queue: opens each Google Maps search in turn and starts the scraper.
//  3. Shows the live lead count on the toolbar icon.
importScripts('clean.js');

const store = chrome.storage.local;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Website enrichment ------------------------------------------------------------------------
const MAX_HTML = 2_000_000;
// Stops reading at MAX_HTML characters instead of loading the whole response into memory first.
const readCapped = async (res) => {
  const reader = res.body.getReader(), dec = new TextDecoder();
  let html = '';
  while (html.length < MAX_HTML) {
    const { done, value } = await reader.read();
    if (done) break;
    html += dec.decode(value, { stream: true });
  }
  reader.cancel().catch(() => {});
  return html.slice(0, MAX_HTML);
};
const get = async (url) => {
  if (!MLS.publicUrl(url)) return { html: '', url, status: 0 };
  try {
    const res = await fetch(url, { credentials: 'omit', redirect: 'follow', signal: AbortSignal.timeout(10000) });
    if (!MLS.publicUrl(res.url)) { res.body?.cancel().catch(() => {}); return { html: '', url, status: 0 }; } // redirected inside the network
    const isHtml = /text\/html|application\/xhtml/i.test(res.headers.get('content-type') || 'text/html');
    if (!res.ok || !isHtml) { res.body?.cancel().catch(() => {}); return { html: '', url: res.url, status: res.status }; }
    return { html: await readCapped(res), url: res.url, status: res.status };
  } catch {
    return { html: '', url, status: 0 };
  }
};

// Second guard, for redirect hops fetch() doesn't let us inspect: block this extension's own requests to
// private addresses. Same ranges as MLS.publicUrl, split into small RE2 regexes (each must compile under 2 KB).
const IP = String.raw`\.[0-9]+\.[0-9]+(:[0-9]+)?(/|$)`;
const PRIVATE_URLS = [
  String.raw`^https?://(0|10|127)\.[0-9]+${IP}`,
  String.raw`^https?://(169\.254|192\.168)${IP}`,
  String.raw`^https?://172\.(1[6-9]|2[0-9]|3[01])${IP}`,
  String.raw`^https?://100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])${IP}`,
  String.raw`^https?://\[`, // IPv6 literal
  String.raw`^https?://[^/]*(localhost|\.local|\.internal|\.intranet|\.lan|\.home|\.corp|\.box|\.arpa)\.?(:[0-9]+)?(/|$)`,
  String.raw`^https?://[^/.]+\.?(:[0-9]+)?(/|$)`, // single-label name such as http://router/ or http://router./
  String.raw`^https?://([^/]*\.)?(nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me|vcap\.me|traefik\.me|localhost\.direct)\.?(:[0-9]+)?(/|$)`, // wildcard DNS to any IP
  String.raw`^https?://([^/]*[.-])?((10|127)([.-][0-9]+){3}|(192[.-]168|169[.-]254|172[.-](1[6-9]|2[0-9]|3[01]))([.-][0-9]+){2})[.-][^/]*[a-z]`, // private IP inside a name: 10-0-0-1.example.com
];
chrome.declarativeNetRequest.updateSessionRules({
  removeRuleIds: PRIVATE_URLS.map((_, i) => i + 1),
  addRules: PRIVATE_URLS.map((regexFilter, i) => ({ id: i + 1, priority: 1, action: { type: 'block' },
    condition: { regexFilter, initiatorDomains: [chrome.runtime.id], resourceTypes: ['xmlhttprequest', 'other'] } })),
}).catch((e) => console.warn('private-network guard not installed:', e.message));

const sameSiteLink = (html, base, pattern) => [...html.matchAll(/href=["']([^"'#]+)["']/gi)]
  .map(([, h]) => { try { return new URL(h, base); } catch { return null; } })
  .find((u) => u && u.hostname.replace(/^www\./, '') === base.hostname.replace(/^www\./, '') && pattern.test(u.pathname));

const enrich = async (site) => {
  const out = { emails: [], socials: {}, contact: null, health: MLS.health() };
  if (!site) return out;
  const domain = MLS.domain(site);
  const pages = [];
  const read = (page) => {
    pages.push(page);
    const ld = MLS.jsonLd(page.html);
    out.emails = [...new Set([...out.emails, ...MLS.emails(page.html + ' ' + ld.emails.join(' '), domain)])];
    out.socials = { ...MLS.socials(page.html + ' ' + ld.sameAs.join(' ')), ...out.socials };
    out.contact ||= MLS.contactPerson(page.html);
  };

  let home = await get(site);
  if (!home.status && /^https:/i.test(site)) home = await get(site.replace(/^https:/i, 'http:')); // some old sites have no HTTPS at all
  out.health = MLS.health(home);
  if (!home.html) return out;
  read(home);

  // Up to two more pages: a contact page if there's no email yet, an about/team page if there's no contact person.
  const base = new URL(home.url || site);
  if (!out.emails.length) {
    const link = sameSiteLink(home.html, base, /contact|kontakt|contacto|contato|contatti|nous-joindre/i);
    if (link) read(await get(link.href));
  }
  if (!out.contact) {
    const link = sameSiteLink(home.html, base, /about|team|staff|our-doctors|doctors|meet|leadership|founder|owner|quienes-somos|nosotros|sobre/i);
    if (link && !pages.some((p) => p.url === link.href)) read(await get(link.href));
  }
  out.emails = MLS.emails(out.emails.join(' '), domain); // re-rank across pages
  return out;
};

// ---- Bulk search queue -------------------------------------------------------------------------
const searchUrl = (q) => `https://www.google.com/maps/search/${encodeURIComponent(q).replace(/%20/g, '+')}`;

const waitForLoad = (tabId) => new Promise((resolve) => {
  const done = () => { chrome.tabs.onUpdated.removeListener(onUpd); clearTimeout(timer); resolve(); };
  const onUpd = (id, info) => { if (id === tabId && info.status === 'complete') done(); };
  const timer = setTimeout(done, 30000);
  chrome.tabs.onUpdated.addListener(onUpd);
});

const runQueueItem = async () => {
  const { queue } = await store.get('queue');
  if (!queue?.active) return;
  const q = queue.items[queue.index];
  try {
    await chrome.tabs.update(queue.tabId, { url: searchUrl(q), active: true });
    await waitForLoad(queue.tabId);
    await sleep(2500 + Math.random() * 1500);
    await store.set({ run: { state: 'running', query: q, added: 0, skipped: 0, updatedAt: Date.now() } });
    await chrome.scripting.executeScript({ target: { tabId: queue.tabId }, files: ['clean.js', 'content.js'] });
  } catch (e) {
    // Tab closed or not scriptable: stop the queue and say why.
    await store.set({ queue: { ...queue, active: false }, run: { state: 'error', error: `Bulk search stopped: ${e.message}`, updatedAt: Date.now() } });
  }
};

const startQueue = async (items, tabId) => {
  if (!tabId) tabId = (await chrome.tabs.create({ url: 'https://www.google.com/maps', active: true })).id;
  await store.set({ queue: { items, index: 0, tabId, active: true, startedAt: Date.now() }, stopRequested: false });
  await runQueueItem();
};

// When one search finishes, start the next. A search with no results list (e.g. Maps jumped
// straight to a single place) ends in "error" and is simply skipped.
const onRunChange = async (run) => {
  const before = run.oldValue?.state, after = run.newValue?.state;
  if (!['running', 'finishing'].includes(before) || !['done', 'error', 'stopped'].includes(after)) return;
  const { queue } = await store.get('queue');
  if (!queue?.active) return;
  if (after === 'stopped' || queue.index + 1 >= queue.items.length) {
    await store.set({ queue: { ...queue, active: false, finishedAt: Date.now() } });
    return;
  }
  await store.set({ queue: { ...queue, index: queue.index + 1 } });
  await sleep(1500 + Math.random() * 2500); // human-like pause between searches
  await runQueueItem();
};

// ---- Toolbar badge -----------------------------------------------------------------------------
const badge = (r = {}) => {
  const [text, color] =
    ['running', 'finishing'].includes(r.state) ? [String(r.total ?? r.added ?? 0), '#4f46e5']
    : r.state === 'done' ? ['✓', '#4f46e5']
    : r.state === 'stopped' ? [String(r.total ?? r.added ?? 0), '#5f6368']
    : r.state === 'error' ? ['!', '#d93025']
    : ['', '#4f46e5'];
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setBadgeTextColor?.({ color: '#ffffff' });
};

chrome.storage.onChanged.addListener(({ run }) => {
  if (!run) return;
  badge(run.newValue);
  onRunChange(run);
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === 'enrich') {
    enrich(msg.url).then(reply, () => reply({ emails: [], socials: {}, contact: null, health: MLS.health() }));
    return true; // keep the channel open for the async reply
  }
  if (msg?.type === 'startQueue') {
    startQueue(msg.items, msg.tabId).then(() => reply(true), (e) => reply({ error: e.message }));
    return true;
  }
});
