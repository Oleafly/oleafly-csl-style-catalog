# Data license

The MIT license in [LICENSE](LICENSE) covers the code in this repository. It doesn't cover the catalog files or the CSL files in `test/fixtures`.

## The catalog files

`oleafly-csl-style-catalog.json` and `oleafly-csl-style-catalog.slim.json` are built from:

- the [CSL styles repository](https://github.com/citation-style-language/styles)
- the [CSL locales repository](https://github.com/citation-style-language/locales)

The [Citation Style Language project](https://citationstyles.org/) and the authors of each style publish both under the [Creative Commons Attribution-ShareAlike 3.0 Unported license](https://creativecommons.org/licenses/by-sa/3.0/). The catalog is an adaptation of that work and is shared under the same license.

What we changed: we read each style's `<info>` block into JSON fields, resolved journal styles to their parent style, and rendered a made-up sample reference in every style with citeproc-js. Each entry links to the exact style file it came from.

## Using the catalog

You can copy, share and change the catalog, including in commercial products, as long as you:

- credit the source, for example "Style data from the Oleafly CSL style catalog, built from the Citation Style Language styles by the CSL project and the authors of each style, CC BY-SA 3.0", with a link to the license
- say if you changed it
- share anything you publish that is built from the catalog under CC BY-SA 3.0 or a later version of it

Software that reads the catalog isn't affected by the license. Neither are the bibliographies people produce with these styles.

## Test fixtures

The `.csl` and `.xml` files in `test/fixtures` are copies of a few CSL styles and locales, under the same CC BY-SA 3.0 license. `orphan-journal.csl` and `renamed-styles.json` there are made up for the tests.
