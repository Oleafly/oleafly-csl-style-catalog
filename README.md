# Oleafly CSL style catalog

Every Citation Style Language style in one JSON file, with what you need to build a style picker and a sample citation rendered in each style.

The catalog covers all 10,876 styles in the [CSL styles repository](https://github.com/citation-style-language/styles): 2,868 independent styles and 8,008 journal styles that reuse one of them. For each style it records the title, citation format, fields, ISSNs, parent style, default locale and author guidelines, plus a sample in-text citation and bibliography entry in that style. It also carries the CSL project's list of renamed styles, so an old style id still leads to the current one.

Oleafly uses it for its citation style picker. It's plain data, so any editor, plugin or script can use it too.

## Download

Each release has three files:

| File | What it holds | Size |
| --- | --- | --- |
| `oleafly-csl-style-catalog.json` | Every field below, including HTML previews | 15 MB, 1 MB gzipped |
| `oleafly-csl-style-catalog.slim.json` | What a style picker needs: id, title, format, fields, class, parent, ISSNs and the plain text previews | 5 MB, 0.5 MB gzipped |
| `build-report.json` | Counts, and any styles that failed to render | under 1 KB |

The latest release is always at these addresses:

```
https://github.com/Oleafly/oleafly-csl-style-catalog/releases/latest/download/oleafly-csl-style-catalog.json
https://github.com/Oleafly/oleafly-csl-style-catalog/releases/latest/download/oleafly-csl-style-catalog.slim.json
```

## What an entry looks like

```json
{
  "id": "2d-materials",
  "title": "2D Materials",
  "shortTitle": null,
  "format": "numeric",
  "fields": ["physics"],
  "class": "in-text",
  "dependent": true,
  "parent": "institute-of-physics-numeric",
  "defaultLocale": "en-US",
  "issn": [],
  "eissn": ["2053-1583"],
  "documentation": ["https://publishingsupport.iopscience.iop.org/authoring-for-journals/?step=2"],
  "updated": "2020-02-04T12:00:00+00:00",
  "license": "http://creativecommons.org/licenses/by-sa/3.0/",
  "source": "https://github.com/citation-style-language/styles/blob/23835fd8cdf5c89f43acfbd9116d588dbd230091/dependent/2d-materials.csl",
  "parentSource": "https://github.com/citation-style-language/styles/blob/23835fd8cdf5c89f43acfbd9116d588dbd230091/institute-of-physics-numeric.csl",
  "hasBibliography": true,
  "preview": {
    "locale": "en-US",
    "citation": "[1]",
    "citationHtml": "[1]",
    "citationWithLocator": "[1]",
    "bibliography": "[1] Okafor A N, Lindqvist J and Takahashi M 2024 Measuring how often language models cite sources they never read J. Res. Methods 18 245–67",
    "bibliographyHtml": "<div class=\"csl-entry\">…</div>"
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | The style's file name without `.csl`. It's the same id Zotero and other CSL tools use. |
| `format` | `author-date`, `numeric`, `note`, `author` or `label`, from the style's `citation-format` category. |
| `fields` | Subject areas, from the style's `field` categories. |
| `class` | `in-text` or `note`. Journal styles take their parent's class. |
| `dependent`, `parent` | A journal style points to the independent style it reuses. |
| `defaultLocale` | The style's own `default-locale`, or `null` when it has none. |
| `issn`, `eissn` | Journal ISSNs. Handy for finding the style a journal asks for. |
| `source`, `parentSource` | Links to the exact files the entry was built from. |
| `preview` | The sample reference in this style. `citation` is the in-text citation, or the footnote for note styles. `citationWithLocator` adds page 251. `bibliography` is `null` for styles without a bibliography. |
| `previewError` | Only there when a style couldn't be rendered, with the reason. |

The top of the file records the CSL commit it was built from, the locales commit, the renderer version, the sample reference, the style count, and `renamed`, a map from old style ids to current ones.

The sample reference is made up: a journal article from 2024 by three authors, with a volume, issue, pages and DOI. Three authors is enough to show how each style shortens an author list.

## Build it yourself

You need Node 22 and pnpm.

```sh
pnpm install
pnpm fetch-styles   # clones the CSL styles and locales into .cache
pnpm build          # writes the catalog, the slim file and the report to dist/
pnpm test
```

`pnpm fetch-styles --styles-ref <commit>` builds from a specific CSL commit. `pnpm compare --before <old catalog>` lists what changed between two builds. A full build takes about 20 seconds on a laptop, and the same inputs always give the same file.

## Updates

A GitHub Action runs on the first of every month. It builds the catalog from the latest CSL styles and compares it with the latest release. If anything changed, it creates a draft release listing the added, removed and changed styles. A maintainer checks the draft and publishes it.

## Licenses

The code in this repository is under the [MIT license](LICENSE).

The catalog is built from the CSL styles and locales, which the [Citation Style Language project](https://citationstyles.org/) and the authors of each style publish under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The catalog is shared under the same license. [DATA_LICENSE.md](DATA_LICENSE.md) explains what that means and how to credit it.

This project isn't affiliated with or endorsed by the Citation Style Language project.
