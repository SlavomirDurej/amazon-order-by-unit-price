# Roadmap

## Done (v0.1.0, 2026-12-30)

- "Price per unit: Low to high" injected into Amazon's sort dropdown (native `<select>` + popover list).
- In-page sort, no reload; non-product widgets keep their slots.
- Dominant-unit detection, same-family conversion, calculation from title pack size, multipacks.
- Per-tab persistence across pages of the same search.
- Unit tests and a local HTML fixture.

## Next

- Check against live Amazon pages (UK, US, DE) and adjust selectors if needed: built from the known
  markup, since the dev browser couldn't open Amazon.
- Popup to override the comparison unit (auto / count / 100 g / kg / 100 ml / l).
- Read pack size from the "Options: 2 sizes" variant link and from the product-page "Unit count"
  when the title has none (needs a fetch per product, so opt-in).
- Sort across all pages (fetch the next N result pages and merge).
- Icons and a Chrome Web Store listing.
