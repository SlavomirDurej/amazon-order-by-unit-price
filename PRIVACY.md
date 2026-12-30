# Privacy Policy: Unit Price Sorter for Amazon

_Last updated: 30 December 2026_

Unit Price Sorter for Amazon ("the extension") is a browser extension that adds a
"Price per unit" sort option to Amazon search-result pages. This policy explains what the extension
does with data. The short version: **it collects nothing and sends nothing anywhere.**

## What the extension reads

When you open an Amazon search-results page, the extension reads the product information shown on
that page (product titles, prices and unit prices) so it can calculate and sort by price per unit.
It does this entirely inside your browser, only on Amazon search-result pages, and only while
the page is open.

## What the extension collects, stores or shares

- **No personal data** is collected: no names, email addresses, account details, payment information,
  location, browsing history or search terms.
- **Nothing is sent** to the developer or any third party. The extension makes no network requests
  of its own and contains no analytics, tracking, advertising or remote code.
- **Nothing is sold or transferred** to anyone, for any purpose.
- **Local storage:** the extension keeps one small flag in the page's `sessionStorage` so your chosen
  sort stays on while you move between result pages in the same tab. It contains the search query
  parameters of the current results page, stays in your browser, and is deleted automatically when you
  close the tab.

## Permissions

The extension requests no browser permissions. It only runs scripts on Amazon search-result pages,
which Chrome shows as access to Amazon websites; this is needed to read the product list and reorder it.

## Affiliation

The extension is an independent project and is not affiliated with, endorsed by or sponsored by
Amazon. Amazon is a trademark of Amazon.com, Inc. or its affiliates.

## Changes to this policy

If the extension ever changes how it handles data, this policy will be updated before that version
is released, and the date at the top will change. The full history of this policy is public in this
repository.

## Contact

Questions or concerns: please open an issue at
<https://github.com/SlavomirDurej/amazon-order-by-unit-price/issues>.
