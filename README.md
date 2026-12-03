<div align="center">

<img src="docs/icon.png" width="96" height="96" alt="LocalLead Pro icon">

# LocalLead Pro

**A free, open-source Chrome extension that turns Google Maps searches into a clean, deduplicated lead list — with emails, social profiles, a point of contact and website-health signals pulled from each business website. Review leads in a dashboard, get a summary report, and export to CSV or Google Sheets.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-1A7F5A)

[Download ZIP](https://github.com/kenzho07/LocalLead-Pro/archive/refs/heads/main.zip) · [Install guide](#install) · [Paano gamitin (Filipino)](#paano-gamitin-filipino) · [Report a bug](https://github.com/kenzho07/LocalLead-Pro/issues) · [Facebook](https://www.facebook.com/ciriaq/)

Made by **CiriaQ Technologies** · free to download, use, modify and share

<img src="docs/screenshots/popup.png" width="280" alt="Extension popup after a run"> <img src="docs/screenshots/popup-dark.png" width="280" alt="Extension popup while scraping, dark mode">

</div>

## Why

Copying businesses out of Google Maps by hand is slow, and most scrapers dump messy data: tracking links,
emoji in names, phone numbers in five formats, the same place three times. This one scrolls the results for you,
opens every listing, cleans each field and visits the business website to find emails, social profiles, the owner
and signals that show who needs your help. No account, no sign-in, no server — everything stays in your browser until you export it.

## Features

| | |
|---|---|
| 🔄 **Auto-scroll** | Scrolls the Maps results list and opens every listing, with human-like pacing |
| 🗂️ **Bulk search** | Business types × locations (e.g. 3 × 4 = 12 searches) run one after another |
| 📧 **Emails & socials** | Visits each website, its contact page and its structured data for emails, Facebook, Instagram, LinkedIn, X, TikTok and YouTube |
| 👤 **Point of contact** | Finds the owner, founder or doctor from structured data and about/team pages |
| 🩺 **Website health** | Site down, no HTTPS, blocks bots, site builder (WordPress, Wix…), Facebook Pixel, Google Ads tag, Google Analytics |
| 🧹 **Cleaned on the way in** | Trimmed names, title-cased categories, international phone numbers, tracking-free URLs, split address, opening hours, coordinates |
| 🚫 **No duplicates** | Dedupes by Google Place ID across searches, can skip leads you've already exported, flags multi-location chains |
| 📊 **Dashboard** | Search, quick filters with counts, paged and sortable table, column views, lead details, lead status, bulk actions |
| 📈 **Report** | Contact coverage, social presence, opportunities, ratings, top categories and cities, per-search breakdown — printable as PDF |
| 📄 **Export** | UTF-8 CSV or one-click copy for Google Sheets; all columns or only the ones in your table |
| 🔥 **Lead Score** *(new in LocalLead Pro)* | Every lead gets a 0–100 score from the problems found (no website, site down, no HTTPS, DIY builder, low rating, few reviews, no ad tracking…) plus whether it can be reached. **Hot leads 60+** filter shows the best prospects first |
| ✉️ **Outreach templates** *(new)* | Write your own messages with placeholders like `{company}`, `{contact}` and `{issue}` — each lead's biggest problem is filled in for you. Copy, open in Gmail or your email app. Nothing is sent automatically |
| 🗓️ **Notes & follow-ups** *(new)* | Notes and a follow-up date on every lead, a **Follow-up due** filter, and a reminder in the popup |
| 🔢 **Live progress** | The toolbar icon shows a running lead count and ✓ when done |
| 🌍 **Multi-language** | Business status detection in English, Spanish, Portuguese, French, German, Italian, Dutch, Filipino and more |
| 🛡️ **Formula-safe** | Values starting with `=`, `+`, `-` or `@` are escaped so they can't run as spreadsheet formulas |

## Install

LocalLead Pro isn't on the Chrome Web Store yet, so you load it yourself. It takes about a minute.

1. **Download** — click **[Download ZIP](https://github.com/kenzho07/LocalLead-Pro/archive/refs/heads/main.zip)** (or on this page: green **Code** button → **Download ZIP**).
2. **Unzip** it — right-click the file → **Extract All**. Keep the folder somewhere it won't be deleted, e.g. `Documents\LocalLead-Pro`. Chrome loads the extension from this folder, so don't delete or move it later.
3. Open **`chrome://extensions`** in Chrome (type it in the address bar).
4. Turn on **Developer mode** (switch at the top right).
5. Click **Load unpacked** and pick the unzipped folder — the one that has `manifest.json` inside.
6. Click the **puzzle-piece** icon in the toolbar and **pin** LocalLead Pro so it's one click away.

Works in Chrome, Edge, Brave and other Chromium browsers.

**Or with git**

```bash
git clone https://github.com/kenzho07/LocalLead-Pro.git
```

Then do steps 3–6 with the cloned folder.

**Updating** — download the new ZIP, replace the files in the same folder, then press the reload ↻ button on LocalLead Pro in `chrome://extensions`. Your leads, notes and templates stay saved.

## How to use

**One search**

1. Go to [google.com/maps](https://www.google.com/maps) and search for a business type and place, e.g. `School in Muntinlupa`.
2. Click the extension icon and press **Start scraping**. Keep the Maps tab open — you can close the popup.
3. When it says **Done**, press **Download CSV** or **Copy for Sheets**, then paste into cell `A1` of a Google Sheet.

**Many searches**

Open the **Dashboard** → **Bulk search**, list business types and locations (one per line), and press **Run**.
Each combination runs in turn in a Google Maps tab.

**How lists work**

| You want to… | What happens |
|---|---|
| Add more categories in the same area | Results are **added** to the current list; *Search Query* shows where each lead came from |
| Cover more areas for the same category | Results are **added**; overlapping areas never create duplicates (matched by Google Place ID) |
| Start a separate project | Press **New list**. If some leads aren't exported yet, you're offered **Save CSV & clear** or **Discard & clear**; otherwise it clears straight away with a 30-second **Undo** |
| Re-run an area later | **Skip leads exported before** (on by default) leaves out what you already delivered, so you only get new businesses |

### Dashboard

<img src="docs/screenshots/dashboard.png" alt="Dashboard leads table">

- **Quick filters** with live counts: hot leads 60+, follow-up due, has email, has phone, has/no website, 4.5★ and up, not exported, open only — plus minimum reviews and one-per-website under *More filters*.
- **Columns** → pick a view (*Default*, *Contact*, *Website audit*) or tick your own; *Compact rows* for dense lists.
- **Pages** of 25–250 rows with first / previous / page number / next / last (← → keys work too).
- **Click a row** for every detail, copy any field, set the lead status, and step through leads with ↑ / ↓.
- **Select rows** to set status, copy, export or delete them together.
- **Export** the filtered list — all columns, or only the ones shown in the table.

<img src="docs/screenshots/lead-details.png" alt="Lead details panel">

### Lead Score

Each lead is scored 0–100. Higher means the business needs more help *and* you can reach it. Open a lead to see exactly why it scored what it did.

| Signal | Points |
|---|---|
| No website | +35 |
| Website down or erroring | +30 |
| No HTTPS ("Not secure") | +15 |
| DIY site builder (Wix, Squarespace, GoDaddy, Weebly, Duda, Google Sites) | +10 |
| Rating below 4.0 | +10 |
| Fewer than 20 reviews | +10 |
| No Facebook Pixel / no Google Ads tag / no Google Analytics | +5 each |
| No social profiles linked from a working website | +5 |
| Has a phone number or email | +10 |
| Temporarily or permanently closed | score is 0 |

Scores of **60 and up** are hot leads. Sort the *Lead Score* column or use the **Hot leads 60+** filter.

### Outreach templates

Press **Templates** in the dashboard header to write and save your own messages. Two are built in: an email pitch and a short Messenger/SMS intro.
Open any lead → **Outreach message**, pick a template, edit the text if you like, then **Copy message**, **Open in Gmail** or **Email app**.

| Placeholder | Filled with |
|---|---|
| `{company}` `{category}` `{city}` | Company name, category (lowercase), city |
| `{contact}` | Point of contact, or "there" |
| `{website}` `{phone}` `{email}` `{rating}` `{reviews}` | The lead's values |
| `{issue}` | The biggest problem found, written to follow the company name — e.g. *"doesn't have a website yet"* |
| `{issues}` | Every problem found, one per line |

Nothing is ever sent for you. You review and send each message yourself, which keeps you in line with anti-spam rules.

### Notes & follow-ups

Open a lead → **Notes & follow-up**. Notes save when you click away. Set a follow-up date with the date picker or **Tomorrow**, **+3 days** or **+1 week**.
Leads that are due show an orange date, the **Follow-up due** filter lists them, and the popup shows how many are due today.

### Report

<img src="docs/screenshots/report.png" alt="Lead report">

Totals and coverage at a glance, an **Opportunities** panel (no website, DIY site builder, no Facebook Pixel, no Google Ads,
low rating, few reviews…) where one click shows those leads, plus ratings, review counts, top categories and cities,
a per-search breakdown, website builders and multi-location businesses. **Print / Save PDF** to share it.

**Tips**

- Google Maps shows at most about 120 results per search. Use bulk search with narrower locations (neighbourhoods, ZIP codes) for more.
- Be signed in to your Google account. Signed-out visitors get Maps' limited view, which hides review counts.
- Opening the CSV in Excel? Values that start with `+` (phone numbers) show a leading `'`, which keeps them as text. Google Sheets hides it.

## Paano gamitin (Filipino)

**Pag-install (isang beses lang)**

1. I-download ang **[ZIP](https://github.com/kenzho07/LocalLead-Pro/archive/refs/heads/main.zip)** at i-extract (right-click → **Extract All**). Ilagay ang folder sa lugar na hindi mo buburahin.
2. Sa Chrome, pumunta sa **`chrome://extensions`** at i-on ang **Developer mode** (nasa kanang itaas).
3. I-click ang **Load unpacked** at piliin ang folder na may `manifest.json`.
4. I-click ang puzzle-piece icon sa toolbar at i-**pin** ang LocalLead Pro.

**Pagkuha ng leads**

1. Buksan ang [Google Maps](https://www.google.com/maps) at mag-search, halimbawa `School in Muntinlupa`.
2. I-click ang LocalLead Pro icon → **Start scraping**. Huwag isara ang Maps tab habang tumatakbo (puwedeng isara ang popup).
3. Kapag **Done** na, i-click ang **Download CSV** o **Copy for Sheets**.
4. Para sa maraming search nang sabay: **Dashboard** → **Bulk search**, ilista ang mga uri ng negosyo at mga lugar (isa bawat linya), tapos **Run**.

**Pagbenta sa mga lead**

1. Sa **Dashboard**, i-click ang **Hot leads 60+** — sila ang pinaka-nangangailangan ng serbisyo mo at may contact.
2. I-click ang isang lead para makita kung bakit mataas ang score niya.
3. Sa **Outreach message**, pumili ng template, i-edit kung gusto, tapos **Copy message**, **Open in Gmail** o **Email app**. Ikaw mismo ang magpapadala — walang awtomatikong ipinapadala.
4. Isulat ang resulta sa **Notes**, palitan ang **Lead Status**, at mag-set ng **Follow up on** (Tomorrow / +3 days / +1 week).
5. Araw-araw, i-click ang **Follow-up due** para makita kung sino ang babalikan. Makikita rin sa popup kung ilan ang due.
6. Para gumawa ng sariling mensahe: **Templates** sa itaas ng Dashboard.

**Paalala:** naka-save ang lahat ng leads, notes at templates sa browser mo lang. Mag-export ng CSV paminsan-minsan bilang backup.

## Columns

| Column | Source | Notes |
|---|---|---|
| Record ID | Generated | `GM-000123`, keeps counting across searches in a list; restarts at `GM-000001` with each **New list** |
| Scraped At | Generated | `2026-11-28` |
| Search Query | Maps | e.g. `School in Muntinlupa` |
| Category | Maps | Primary category, title case |
| Company Name | Maps | Trimmed; emoji and `\| tagline` removed |
| Lead Score | Derived | 0–100, see [Lead Score](#lead-score) |
| Business Status | Maps | `Open`, `Temporarily Closed` or `Permanently Closed` |
| Rating / Review Count | Maps | `4.8` / `1234` |
| Phone | Maps | International format when Maps has it |
| Business Email | Website | Junk filtered; same-domain and `info@`/`contact@` first; up to 3 |
| Website URL / Domain | Maps | No tracking parameters or redirects |
| Address / City / State/Region / Postal Code / Country | Maps | Split from the address |
| Latitude / Longitude / Opening Hours | Maps | Optional extras — left out of exports until you tick them |
| Facebook / Instagram / LinkedIn / X / Twitter / TikTok / YouTube | Website | Canonical profile URLs |
| Website Status | Website | `OK`, `No HTTPS`, `Blocks bots`, `Down`, `Error 404`…, or `No Website` |
| Site Builder | Website | WordPress, Wix, Squarespace, Shopify, Webflow, GoDaddy, Duda… or `Custom/Other` |
| Facebook Pixel / Google Ads Tag / Google Analytics | Website | `Yes` / `No` (tags loaded later via Google Tag Manager show as `No`) |
| Same-Website Locations | Derived | How many leads share this website (chains) |
| Point of Contact / Contact Title | Website | Owner, founder or doctor when the site names one |
| Contact Email / Contact Phone / Contact LinkedIn | — | Left blank for your own enrichment |
| Google Maps URL / Place ID | Maps | Permanent link and the deduplication key |
| Lead Status | Dashboard | `New`, `Contacted`, `Replied`, `Qualified`, `Won`, `Not Interested` |
| Follow-up Date / Notes | Dashboard | Your own follow-up date (`2026-12-06`) and notes |
| Source | Constant | `Google Maps` |

## How it works

| File | Role |
|---|---|
| `manifest.json` | Manifest V3 config and permissions |
| `popup.html` / `popup.js` | Toolbar popup: status, list, start/stop, quick export, options |
| `dashboard.html` / `dashboard.js` | Full-page dashboard: bulk search, leads table, lead details, report |
| `content.js` | Injected into the Maps tab: scrolls the list, opens each place, reads its details |
| `background.js` | Service worker: website enrichment and health checks (with the private-network guard and 2 MB read cap), bulk-search queue, toolbar badge |
| `clean.js` | Cleaning, parsing, filters, columns, lead score, outreach templates, follow-up dates and CSV/TSV export (shared by every part, unit-tested) |

Leads (with your notes and follow-up dates), settings, outreach templates and export history are kept in `chrome.storage.local`.

## Development

No build step and no dependencies — plain JavaScript. You need [Node.js](https://nodejs.org/) 22+ for the scripts and Google Chrome for the browser test.

```bash
node test/clean.test.js                          # unit checks for every cleaning rule
node test/security.js                            # private-network guard + 2 MB read cap, inside the real extension (needs Chrome)
node test/e2e.js "School in Muntinlupa" 8        # live run: scrape, enrich, dashboard, report, bulk search
node package.js                                  # builds dist/locallead-pro-v<version>.zip
```

`test/e2e.js` and `package.js` were written for macOS (they use the Mac Chrome path and the `zip` command); the unit tests run anywhere.

After editing, click the reload ↻ button on `chrome://extensions` to pick up your changes.

## Contributing

Contributions are welcome — Google Maps changes its page often.

1. Fork the repo and create a branch: `git checkout -b fix/address-parsing-japan`
2. Make your change. Keep it small and dependency-free.
3. Run `node test/clean.test.js` and `node test/e2e.js`. Add a check to `test/clean.test.js` for any new cleaning rule.
4. Open a pull request describing what it fixes.

**Good first contributions**

- Maps changed and something stopped working — open an issue with the search you used and what happened.
- Address formats that split wrong for your country (add a case to `test/clean.test.js`).
- More languages for business-status detection, or more site builders for website health.

Please don't add remote code, analytics or anything that sends scraped data to a server.

## Privacy

No accounts, no analytics, no server. Leads and settings stay in Chrome's local extension storage until you export or clear them.
The only outside requests are to the business websites in your results (up to three pages each), made without your cookies.
They never go to your own network: addresses such as `localhost`, `192.168.x.x` or `router.local` are skipped, even after a redirect (see [Security](#security)).

## Security

Fixed in **v1.0.1**. Both issues were in the website-visiting code inherited from the original Maps Lead Scraper and were found by an automated security review.

| Issue | Risk | Fix |
|---|---|---|
| **Requests into your own network (SSRF)** | A business website URL comes from its Google Maps listing, which anyone can edit. A listing pointing at `http://192.168.1.1` (a router) or `http://localhost` made the extension send a request to a device on your network. | Website URLs are checked before every request and again after redirects: only `http`/`https` on the normal port to a public name or IP. A second guard (Chrome `declarativeNetRequest` rules, so the new *declarativeNetRequestWithHostAccess* permission) blocks the extension's own requests to private addresses, including redirect hops the code can't see. |
| **Huge pages could exhaust memory** | Pages were downloaded completely and only then cut to 2 MB, so a site serving hundreds of MB could freeze or crash the extension. | Pages are read in pieces and reading stops at 2 MB. In testing, a 40 MB page stopped after about 3 MB. |

**v1.0.2** closed three ways around that guard: names with a trailing dot (`http://router./`), router names like `fritz.box`, and names that point anywhere you like — wildcard-DNS services (`nip.io`, `sslip.io`, `localtest.me`…) and names with a private IP inside (`10-0-0-1.example.com`).

Known limit: an unknown public name whose DNS answer is a private IP (DNS rebinding) still isn't caught. Extensions can't see DNS answers, and looking them up first would mean sending every business domain to an outside DNS service.
Checked by `node test/security.js` and the `publicUrl` cases in `test/clean.test.js`. Found another problem? See [SECURITY.md](SECURITY.md).

## Changelog

- **v1.0.2** — Tighter private-network guard: trailing-dot names, `.box`, wildcard-DNS services and names with a private IP inside ([details](#security)).
- **v1.0.1** — Security fixes: private-network guard and 2 MB streaming read cap ([details](#security)).
- **v1.0** — LocalLead Pro: new name, icon and design; Lead Score; outreach templates; notes & follow-ups.

## Responsible use

This tool reads publicly visible listing data. Google's Terms of Service restrict automated access to Google Maps,
and email outreach is regulated (CAN-SPAM, GDPR, CASL and others). You are responsible for how you use it and the data it collects.

## License

Released under the [MIT License](LICENSE): free to download, use, study, modify, re-engineer and share, as long as the license and copyright notices stay with the code.

Made by **CiriaQ Technologies** · [GitHub](https://github.com/kenzho07/LocalLead-Pro) · [Facebook](https://www.facebook.com/ciriaq/)

Based on the open-source [Maps Lead Scraper](https://github.com/renthelautomations/google-maps-lead-scraper) by Renthel Automations (MIT).
