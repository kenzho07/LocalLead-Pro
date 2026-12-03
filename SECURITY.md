# Security

## Reporting a problem

Please open an [issue](https://github.com/kenzho07/LocalLead-Pro/issues) and describe what you found. If it could hurt users while unfixed, keep the issue short and ask for a private contact first.

## Fixed issues

### v1.0.2 — 2026-12-03

A second automated review of the v1.0.1 fix found ways around the private-network guard. Both are medium.

**1. Redirect guard missed some names**

- *What happened:* the browser-level rule for single-label names (`http://router/`) didn't match the same name with a trailing dot (`http://router./`). A public site could redirect there, and the code-level check never sees redirect hops. Router names such as `fritz.box` weren't covered either.
- *Fix:* the rule now allows an optional trailing dot and port, and `.box` was added to the local suffixes in both guards.
- *Why not `redirect: 'manual'`:* in a Chrome extension service worker a manual redirect comes back as an opaque response with no `Location` header. Each hop can't be inspected that way, so the browser-level rules stay the guard for hops.

**2. Names that point at a private IP**

- *What happened:* the guard only read the URL text. Services such as `10.0.0.1.nip.io` or `192-168-1-1.sslip.io` look public but answer with whatever IP is written in the name.
- *Fix:* both guards now reject known wildcard-DNS services (`nip.io`, `sslip.io`, `xip.io`, `localtest.me`, `lvh.me`, `vcap.me`, `traefik.me`, `localhost.direct`) and hostnames with a private IPv4 address written inside, such as `10-0-0-1.example.com`.
- *Not done, on purpose:* resolving every hostname first (DNS-over-HTTPS) and checking the IP. It would send every business domain you scrape to an outside DNS provider, which breaks the "no server, nothing leaves your browser" promise.
- *Known limit:* an attacker's own domain whose DNS answer is a private IP (DNS rebinding) is still not caught.

**Tested by**

- New `publicUrl` cases in `test/clean.test.js`, plus look-alikes that must stay allowed, such as `dental10.com` and `top10-dentists.ph`.
- `test/security.js` now also checks that:
  - all browser-level rules compile;
  - `evil.nip.io`, `10-0-0-1.attacker.example` and `router.` are blocked;
  - an ordinary name in the same setup still connects, which proves the blocks come from the guard.


### v1.0.1 — 2026-12-03

Both issues came from the website-visiting code (`background.js`) inherited from the original Maps Lead Scraper. An automated security review of the first LocalLead Pro commit found them.

**1. Requests into the user's own network (SSRF), medium**

- *What happened:* the extension visits each business website to find emails and social links. The website URL comes from the Google Maps listing, which anyone can edit. A listing could point at `http://192.168.1.1` (a router), `http://localhost` or `http://nas.local`, and the extension would request it from inside the user's network. No cookies were sent and nothing left the browser, but the request itself could reach devices that trust the local network.
- *Fix:*
  - `MLS.publicUrl()` in `clean.js` allows only `http`/`https` on the default port to a public host. It rejects `localhost`, private, loopback, link-local and carrier-grade NAT IPv4 ranges, IPv6 literals, single-label names (`http://router/`), local suffixes (`.local`, `.lan`, `.home.arpa`…), and URLs with a username.
  - `background.js` checks the URL before every request and again on the final URL after redirects.
  - `background.js` also installs `declarativeNetRequest` session rules that block the extension's own requests to private addresses. This catches redirect hops that `fetch()` doesn't expose. It needs the `declarativeNetRequestWithHostAccess` permission.
- *Known limit:* a public hostname whose DNS answer is a private IP (DNS rebinding) is not caught. Extensions can't see DNS answers.

**2. Huge pages could exhaust memory, medium**

- *What happened:* each page was downloaded completely with `res.text()` and only then cut to 2 MB. A site serving hundreds of MB could freeze or crash the extension.
- *Fix:* `readCapped()` in `background.js` reads the response in chunks and cancels the download once it has 2 MB. Error pages and non-HTML responses are cancelled without being read.

**How it was tested**

- `node test/clean.test.js` covers the allowed and blocked `publicUrl` cases, including `2130706433` and `0x7f.1` (other ways to write 127.0.0.1).
- `node test/security.js` loads the extension in headless Chrome with a local test server. It checks that:
  - a listing pointing at `127.0.0.1` is skipped;
  - a raw request to `127.0.0.1` is blocked by the session rules;
  - a public site that redirects to `127.0.0.1` never reaches the inside address;
  - a normal site still works;
  - a 40 MB page stops after about 3 MB.
