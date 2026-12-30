# Roadmap

## Done (v0.1.0, 2026-12-30)

- "Price per unit: Low to high" injected into Amazon's sort dropdown (native `<select>` + popover list).
- In-page sort, no reload; non-product widgets keep their slots.
- Dominant-unit detection, same-family conversion, calculation from title pack size, multipacks.
- Per-tab persistence across pages of the same search.
- Unit tests and a local HTML fixture.
- Styled instant tooltips; icons; Web Store package (screenshots, promo tile, listing, privacy policy).

## Next

- Confirmed working on amazon.co.uk (2026-12-30). Check .com and .de and adjust selectors if needed.
- Popup to override the comparison unit (auto / count / 100 g / kg / 100 ml / l).
- Read pack size from the result card's subtitle or variant text when the title has none.
  (Fetching product pages for "Unit count" was considered: it would need network requests, which
  breaks the "no network requests" promise in PRIVACY.md and edges towards automated data gathering.)
- Submit to the Chrome Web Store (package ready in `store/`, see `store/LISTING.md`).

## Decided against

- Fetching extra result pages in the background to sort across them: edges towards automated
  data gathering, which Amazon's Conditions of Use prohibit. Keep to the page the user is viewing.
