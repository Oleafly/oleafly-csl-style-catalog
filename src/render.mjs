import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { SAMPLE_ITEM, SAMPLE_LOCATOR } from "./sample.mjs";

const CSL = createRequire(import.meta.url)("citeproc");

export const RENDERER = `citeproc-js ${CSL.PROCESSOR_VERSION}`;

export function createLocaleStore(localesDir) {
  const cache = new Map();
  const read = (lang) => {
    if (cache.has(lang)) return cache.get(lang);
    const file = join(localesDir, `locales-${lang}.xml`);
    const xml = existsSync(file) ? readFileSync(file, "utf8") : null;
    cache.set(lang, xml);
    return xml;
  };
  return {
    has: (lang) => read(lang) !== null,
    retrieve: (lang) => read(lang) ?? read("en-US"),
  };
}

function cleanText(value) {
  return value.replace(/\s+/gu, " ").trim();
}

function cleanHtml(value) {
  return value.replace(/\n\s*/gu, "").trim();
}

function bibliography(engine, format) {
  engine.setOutputFormat(format);
  const result = engine.makeBibliography();
  if (!result) return null;
  const entries = result[1].join("");
  return format === "text" ? cleanText(entries) : cleanHtml(entries);
}

function citation(engine, format, extra) {
  engine.setOutputFormat(format);
  const cluster = engine.makeCitationCluster([{ id: SAMPLE_ITEM.id, ...extra }]);
  return format === "text" ? cleanText(cluster) : cleanHtml(cluster);
}

export function renderPreview(styleXml, locale, locales) {
  const sys = {
    retrieveLocale: (lang) => locales.retrieve(lang),
    retrieveItem: () => SAMPLE_ITEM,
  };
  const engine = new CSL.Engine(sys, styleXml, locale, true);
  engine.updateItems([SAMPLE_ITEM.id]);
  return {
    locale: engine.opt.lang,
    citation: citation(engine, "text", {}),
    citationHtml: citation(engine, "html", {}),
    citationWithLocator: citation(engine, "text", SAMPLE_LOCATOR),
    bibliography: bibliography(engine, "text"),
    bibliographyHtml: bibliography(engine, "html"),
  };
}
