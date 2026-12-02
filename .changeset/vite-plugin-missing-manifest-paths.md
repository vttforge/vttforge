---
'@vttforge/vite-plugin': patch
---

The build now warns about every local path in the built manifest that `dist/` does not hold: `languages[].path`, `packs[].path`, `styles[].src`, `esmodules`, `scripts`, `readme`, `license`, `changelog` and `media[].url`. Foundry answers 404 for such a file in the world. It also warns when the source manifest lists more than one `esmodules` entry, because the plugin keeps only the bundled entry. URLs are ignored, and a leading `modules/<id>/` or `systems/<id>/` is dropped before the check.
