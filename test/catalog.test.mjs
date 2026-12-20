import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { buildCatalog, slimCatalog, STYLES_REPOSITORY } from "../src/catalog.mjs";
import { changesMarkdown, compareCatalogs } from "../src/compare.mjs";
import { parseStyleInfo } from "../src/style-info.mjs";

const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));
const COMMIT = "0123456789abcdef0123456789abcdef01234567";

function build() {
  return buildCatalog({
    stylesDir: `${fixtures}styles`,
    localesDir: `${fixtures}locales`,
    commit: COMMIT,
    committedAt: "2026-12-19T12:00:00+00:00",
    localesCommit: "fedcba9876543210fedcba9876543210fedcba98",
  });
}

const byId = (catalog, id) => catalog.styles.find((style) => style.id === id);

describe("parseStyleInfo", () => {
  it("reads the details of an independent style", () => {
    const info = parseStyleInfo(readFileSync(`${fixtures}styles/ieee.csl`, "utf8"));
    assert.equal(info.title, "IEEE Reference Guide version 11.29.2023");
    assert.equal(info.format, "numeric");
    assert.equal(info.styleClass, "in-text");
    assert.equal(info.parent, null);
    assert.ok(info.fields.includes("engineering"));
    assert.equal(info.license, "http://creativecommons.org/licenses/by-sa/3.0/");
  });

  it("reads the parent, locale and ISSN of a dependent style", () => {
    const info = parseStyleInfo(readFileSync(`${fixtures}styles/dependent/2d-materials.csl`, "utf8"));
    assert.equal(info.parent, "institute-of-physics-numeric");
    assert.equal(info.defaultLocale, "en-US");
    assert.deepEqual(info.eissn, ["2053-1583"]);
    assert.deepEqual(info.fields, ["physics"]);
  });

  it("rejects a file that is not a CSL style", () => {
    assert.throws(() => parseStyleInfo("<html><body>not a style</body></html>"), /not a CSL style/u);
  });
});

describe("buildCatalog", () => {
  const { catalog, report } = build();

  it("lists every style once, sorted by id", () => {
    const ids = catalog.styles.map((style) => style.id);
    assert.deepEqual(ids, [...ids].sort((a, b) => a.localeCompare(b, "en")));
    assert.deepEqual(ids, ["2d-materials", "art-history", "ieee", "institute-of-physics-numeric", "nature", "orphan-journal"]);
    assert.equal(catalog.count, 6);
    assert.equal(report.independent, 4);
    assert.equal(report.dependent, 2);
  });

  it("renders the sample citation and bibliography in the style's own form", () => {
    const ieee = byId(catalog, "ieee");
    assert.equal(ieee.preview.citation, "[1]");
    assert.equal(ieee.preview.citationWithLocator, "[1, p. 251]");
    assert.match(ieee.preview.bibliography, /^\[1\] A\. N\. Okafor, J\. Lindqvist, and M\. Takahashi, /u);
    assert.match(ieee.preview.bibliographyHtml, /^<div class="csl-entry">/u);
    assert.equal(ieee.hasBibliography, true);
  });

  it("uses the style's default locale", () => {
    assert.equal(byId(catalog, "nature").preview.locale, "en-GB");
  });

  it("renders a dependent style with its parent and takes the parent's class", () => {
    const dependent = byId(catalog, "2d-materials");
    const parent = byId(catalog, "institute-of-physics-numeric");
    assert.equal(dependent.dependent, true);
    assert.equal(dependent.class, parent.class);
    assert.deepEqual(dependent.preview, parent.preview);
    assert.equal(dependent.parentSource, `${STYLES_REPOSITORY}/blob/${COMMIT}/institute-of-physics-numeric.csl`);
    assert.equal(dependent.source, `${STYLES_REPOSITORY}/blob/${COMMIT}/dependent/2d-materials.csl`);
  });

  it("gives a footnote style its note text and no bibliography", () => {
    const note = byId(catalog, "art-history");
    assert.equal(note.class, "note");
    assert.ok(note.preview.citation.includes("Okafor"));
    assert.equal(note.preview.bibliography, null);
    assert.equal(note.hasBibliography, false);
  });

  it("keeps a dependent whose parent is missing and reports why it has no preview", () => {
    const orphan = byId(catalog, "orphan-journal");
    assert.equal(orphan.preview, null);
    assert.match(orphan.previewError, /style-that-does-not-exist/u);
    assert.deepEqual(report.failures.map((failure) => failure.id), ["orphan-journal"]);
  });

  it("carries the renamed styles, sorted", () => {
    assert.deepEqual(Object.keys(catalog.renamed), ["aaa-old", "old-ieee"]);
    assert.equal(catalog.renamed["old-ieee"], "ieee");
  });

  it("builds the same file twice", () => {
    assert.equal(JSON.stringify(build().catalog), JSON.stringify(catalog));
  });

  it("slims the catalog to what a style picker needs", () => {
    const slim = slimCatalog(catalog);
    const ieee = slim.styles.find((style) => style.id === "ieee");
    assert.deepEqual(Object.keys(ieee), ["id", "title", "shortTitle", "format", "fields", "class", "parent", "issn", "eissn", "citation", "bibliography"]);
    assert.equal(slim.count, catalog.count);
    assert.equal(slim.license.name, "CC BY-SA 3.0");
  });
});

describe("compareCatalogs", () => {
  const { catalog } = build();

  it("reports nothing when only the commit changed", () => {
    const moved = structuredClone(catalog);
    for (const style of moved.styles) style.source = style.source.replace(COMMIT, "f".repeat(40));
    assert.equal(compareCatalogs(catalog, moved).hasChanges, false);
  });

  it("sorts additions, removals, detail changes and preview changes apart", () => {
    const before = structuredClone(catalog);
    before.styles = before.styles.filter((style) => style.id !== "nature");
    byId(before, "ieee").title = "IEEE (old title)";
    byId(before, "art-history").preview.citation = "old note";
    before.styles.push({ ...structuredClone(byId(catalog, "ieee")), id: "gone" });
    const result = compareCatalogs(before, catalog);
    assert.deepEqual(result.added, ["nature"]);
    assert.deepEqual(result.removed, ["gone"]);
    assert.deepEqual(result.changed, ["ieee"]);
    assert.deepEqual(result.previewOnly, ["art-history"]);
    const notes = changesMarkdown(before, catalog, result);
    assert.match(notes, /### Added \(1\)/u);
    assert.match(notes, /citation-style-language\/styles@0123456/u);
  });

  it("calls the first build a first release", () => {
    assert.match(changesMarkdown(null, catalog, compareCatalogs(null, catalog)), /First release/u);
  });
});
