<img src="icons/icon128.png" width="96" align="right" alt="">

# Unit Price Sorter for Amazon

**Sort Amazon search results by price per unit — the number that actually tells you what's cheaper.**

A lightweight Chrome extension that adds **"Price per unit: Low to high"** to Amazon's own *Sort by*
dropdown. Pick it and the products on the page are reordered instantly by £/count, £/100 g, $/fl oz…
— and where Amazon doesn't show a unit price, the extension works it out for you.

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![No permissions](https://img.shields.io/badge/permissions-none-brightgreen)
![No tracking](https://img.shields.io/badge/data%20collected-none-brightgreen)
![Dependencies](https://img.shields.io/badge/dependencies-0-blue)

![The Price per unit option in the Sort by menu, with sorted results](store/screenshots/screenshot-1.png)

---

## Why

Amazon's *Price: Low to high* sorts by sticker price, so a 30-tablet tub beats a 365-tablet one
that costs a third as much per tablet. Amazon often shows a unit price under each product — but you
can't sort by it, some products don't show one, and others show it in a different unit
(`/100 count` next to `/count`, `/kg` next to `/count`).

## Features

- **Native feel** — the option sits in Amazon's own sort dropdown; no extra toolbar or popup.
- **Instant** — sorts in the page, no reload.
- **Smart comparison unit** — uses whatever unit Amazon shows most on the page (`count` for vitamins,
  `100 g` or `kg` for food, `100 ml` for drinks…).
- **Fills the gaps** — every product gets a clear, right-aligned unit-price badge:

  | Badge | Meaning |
  | --- | --- |
  | 🟩 green | Amazon's own unit price |
  | 🟨 amber ⓘ *converted* | Same kind of unit, different size: `£2.74/100 count` → `£0.027 / count`, `£2/100 g` → `£20 / kg` |
  | 🟨 amber ⓘ *calculated* | No unit price on Amazon, so: item price ÷ pack size from the title (`90 Capsules`, `315g`, `6 x 330 ml`, `60 Capsules (Pack of 3)`) |
  | ⬜ grey ⚠ *not comparable* | Priced in a different kind of unit (e.g. `/100 g` on a per-count page); listed after the comparable products |

  Hover any badge for a tooltip showing exactly how the number was worked out.
- **Doesn't fall for dosages** — `200mcg`, `1000mg` or `4000 IU` are never read as pack sizes.
- **Layout-safe** — ads, carousels and pagination stay put; only product cards trade places.
- **Remembers** — stays sorted as you page through the same search (per tab). Choosing any of
  Amazon's own sort options hands control straight back.
- **International** — amazon.co.uk, .com, .de, .fr, .it, .es, .nl, .se, .pl, .ca, .com.au, .in,
  .co.jp and more; understands `£1.23`, `$1,299.00` and `12,95 €` price formats and units like
  `Stück`, `fl oz`, `lb`.

## Privacy

See the full [privacy policy](PRIVACY.md). In short: the extension runs only on Amazon search-result pages and only reads the page you're already
looking at. It requests **no permissions**, makes **no network requests**, and collects, stores or
sends **no data**. (The one thing it keeps is a per-tab flag in `sessionStorage` so the sort survives
paging.)

## Install

### From source (developer mode)

1. Download or clone this repo:
   ```bash
   git clone https://github.com/SlavomirDurej/amazon-order-by-unit-price.git
   ```
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and choose the cloned folder (the one containing `manifest.json`).
4. Search on Amazon, open **Sort by** → **Price per unit: Low to high**.

Works in Chrome, Edge, Brave and other Chromium browsers.

### Chrome Web Store

Coming soon. The listing package (icons, screenshots, promo tile, listing text) is in [`store/`](store/LISTING.md).

## Development

No build step and no dependencies — plain JavaScript loaded as content scripts.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for parsing and conversion, using Node's built-in test runner (Node 18+) |
| `npm run build` | Zips `manifest.json`, `icons/` and `src/` into `dist/` for the Chrome Web Store |
| `npm run assets` | Re-renders the icons, 1280×800 store screenshots and promo tile with headless Chrome (needs Python + Pillow) |
| `python -m http.server 8765 --bind 127.0.0.1` | Then open <http://127.0.0.1:8765/test/fixture.html>: an offline copy of Amazon's results markup with a stand-in dropdown, for trying changes without Amazon |

```
manifest.json          MV3 manifest (content scripts on Amazon search pages)
src/unitprice.js       pure parsing & conversion: prices, units, pack sizes from titles
src/content.js         page side: reads result cards, hooks the sort dropdown, sorts, badges, tooltips
src/content.css        badge and tooltip styles
test/unitprice.test.js unit tests
test/fixture.html      offline test page
icons/                 extension icons (16, 32, 48, 128)
store/                 Web Store listing text, screenshots, promo tile and their source pages
scripts/build.mjs      packaging
scripts/render-store-assets.mjs  renders icons and store images
PRIVACY.md             privacy policy (linked from the store listing)
```

Debugging on a live page: in the DevTools console, `__ppu.collect()` lists what was read from each
result card.

### When Amazon changes its markup

The extension relies on these selectors: `.s-main-slot`,
`[data-component-type="s-search-result"][data-asin]`, `.a-price` / `.a-price.a-text-price`,
`select#s-result-sort-select`, and the dropdown links `a[id^="s-result-sort-select_"]`. If the sort
dropdown can't be found, a **Sort by price per unit** button appears above the results instead.
Bug reports with a screenshot of the affected result card are very welcome.

## Roadmap

- Choose the comparison unit yourself (auto / count / 100 g / kg / 100 ml / l).
- Read pack size from size variants when the title doesn't include it.

## Disclaimer

This is an independent project. It is not affiliated with, endorsed by or sponsored by Amazon.
Amazon and the Amazon logo are trademarks of Amazon.com, Inc. or its affiliates. Unit prices
calculated by the extension are estimates based on the product title; check the product page before
buying.
