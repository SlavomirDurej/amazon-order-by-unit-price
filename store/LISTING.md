# Chrome Web Store listing: Unit Price Sorter for Amazon

Everything to paste into the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole).
Images are regenerated with `npm run assets`; the upload zip with `npm run build`.

## Package

| Item | File |
| --- | --- |
| Extension zip | `dist/amazon-sort-by-unit-price-<version>.zip` (`npm run build`) |
| Store icon 128×128 | `icons/icon128.png` |
| Screenshots 1280×800 (upload in this order) | `store/screenshots/screenshot-1.png` … `screenshot-4.png` |
| Small promo tile 440×280 | `store/promo/small-promo-440x280.png` |
| Marquee promo tile 1400×560 (optional) | `store/promo/marquee-promo-1400x560.png` |

## Store listing tab

**Name** (from manifest): Unit Price Sorter for Amazon

**Summary** (from the manifest `description`, max 132 characters):
> Sort Amazon search results by price per unit. Adds the option to the Sort by menu and fills in missing unit prices.

**Category:** Shopping
**Language:** English (United Kingdom)

**Description:**

```
Stop comparing sticker prices. Unit Price Sorter adds "Price per unit: Low to high" to the Sort by menu on Amazon search results, so the product that's really cheapest — per tablet, per 100 g, per litre — comes first.

Amazon's "Price: Low to high" sorts by the price on the label, so a 30-tablet tub beats a 365-tablet one that costs a third as much per tablet. Amazon often shows a unit price under each product, but you can't sort by it, some products don't show one, and others show it in a different unit. This extension fixes all three.

HOW IT WORKS
• Open Sort by on any Amazon search and choose "Price per unit: Low to high". Results reorder instantly, with no page reload.
• The extension compares in whichever unit Amazon shows most on the page: per count for vitamins, per 100 g or kg for food, per 100 ml for drinks.
• Every product gets a clear unit-price badge:
  – Green: Amazon's own unit price.
  – Amber (ⓘ): converted from a different size of the same unit (£2.74/100 count → £0.027/count), or calculated from the price and the pack size in the title ("90 Capsules", "315g", "6 x 330 ml", "Pack of 3").
  – Grey (⚠): priced in a unit that can't be compared (per 100 g on a per-tablet page). These are listed after the comparable products.
• Hover any badge to see exactly how the number was worked out.
• Dosages like 200mcg, 1000mg or 4000 IU are never mistaken for pack sizes.
• Ads, carousels and page links stay where they are; only products move.
• The sort stays on as you move through result pages. Choosing any of Amazon's own sort options hands control back.

WORKS ON
amazon.co.uk, amazon.com, amazon.de, amazon.fr, amazon.it, amazon.es, amazon.nl, amazon.se, amazon.pl, amazon.com.be, amazon.ie, amazon.ca, amazon.com.au, amazon.com.mx, amazon.com.br, amazon.in, amazon.co.jp, amazon.sg, amazon.ae, amazon.sa and amazon.com.tr. Understands £1.23, $1,299.00 and 12,95 € price formats, and units from count and Stück to fl oz and lb.

PRIVATE BY DESIGN
No permissions requested. No data collected. No tracking, no analytics, no network requests. Everything happens in your browser on the page you're already looking at.

Open source: https://github.com/SlavomirDurej/amazon-order-by-unit-price

Unit Price Sorter is an independent project and is not affiliated with, endorsed by or sponsored by Amazon. Amazon is a trademark of Amazon.com, Inc. or its affiliates. Calculated unit prices are estimates based on the product title; check the product page before buying.
```

**Official URL / Homepage URL:** https://github.com/SlavomirDurej/amazon-order-by-unit-price
**Support URL:** https://github.com/SlavomirDurej/amazon-order-by-unit-price/issues

## Privacy practices tab

**Single purpose description:**
> Sorts the products on Amazon search-result pages by price per unit, adding the option to Amazon's sort menu and showing each product's unit price.

**Permission justification: host permissions** (content scripts on Amazon sites):
> The extension's only function is to read the product list on Amazon search-result pages and reorder it by price per unit. Its content script runs only on Amazon store domains for that purpose. No data leaves the page.

**Are you using remote code?** No, I am not using remote code.

**Data usage:** tick none of the data types (the extension collects no user data).

Certify all three:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://github.com/SlavomirDurej/amazon-order-by-unit-price/blob/main/PRIVACY.md

## Distribution tab

- Visibility: Public
- Regions: All regions

## Before submitting

- [ ] Developer account registered (one-time US$5 fee) and contact email verified
- [ ] `npm test` passes, `npm run build` run after the last change, version bumped in `manifest.json` for updates
- [ ] Zip loaded unpacked once more and checked on a live Amazon search
- [ ] Icon, 4 screenshots and both promo tiles uploaded
- [ ] Privacy URL opens publicly (repo is public)
