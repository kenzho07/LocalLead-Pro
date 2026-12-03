# Security

## Reporting a problem

Please open an [issue](https://github.com/kenzho07/LocalLead-Pro/issues) and describe what you found. If it could hurt users while unfixed, keep the issue short and ask for a private contact first.

## Fixed issues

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
