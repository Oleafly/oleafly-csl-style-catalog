import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createLocaleStore, renderPreview, RENDERER } from "./render.mjs";
import { SAMPLE_ITEM, SAMPLE_LOCATOR } from "./sample.mjs";
import { parseStyleInfo } from "./style-info.mjs";

export const SCHEMA = 1;
export const STYLES_REPOSITORY = "https://github.com/citation-style-language/styles";
export const LOCALES_REPOSITORY = "https://github.com/citation-style-language/locales";
export const DATA_LICENSE = Object.freeze({
  name: "CC BY-SA 3.0",
  url: "https://creativecommons.org/licenses/by-sa/3.0/",
  credit: "Citation Style Language project and the authors of each style",
});

function styleFiles(stylesDir) {
  const list = (folder, dependent) =>
    existsSync(join(stylesDir, folder))
      ? readdirSync(join(stylesDir, folder))
          .filter((name) => name.endsWith(".csl"))
          .map((name) => ({ id: name.slice(0, -4), path: folder ? `${folder}/${name}` : name, dependent }))
      : [];
  return [...list("", false), ...list("dependent", true)];
}

function readRenamed(stylesDir) {
  const file = join(stylesDir, "renamed-styles.json");
  if (!existsSync(file)) return {};
  const renamed = JSON.parse(readFileSync(file, "utf8"));
  return Object.fromEntries(Object.entries(renamed).sort(([a], [b]) => a.localeCompare(b, "en")));
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export function buildCatalog({ stylesDir, localesDir, commit, committedAt, localesCommit, onProgress }) {
  const locales = createLocaleStore(localesDir);
  const files = styleFiles(stylesDir).map((file) => {
    const xml = readFileSync(join(stylesDir, file.path), "utf8");
    try {
      return { ...file, xml, info: parseStyleInfo(xml) };
    } catch (error) {
      return { ...file, xml, info: null, error: errorMessage(error) };
    }
  });
  const independent = new Map(files.filter((file) => !file.dependent && file.info).map((file) => [file.id, file]));
  const previews = new Map();
  const failures = [];
  const sourceUrl = (path) => `${STYLES_REPOSITORY}/blob/${commit}/${path}`;

  const styles = files.map((file, index) => {
    onProgress?.(index + 1, files.length);
    if (!file.info) {
      failures.push({ id: file.id, stage: "info", message: file.error });
      return null;
    }
    const parent = file.dependent ? independent.get(file.info.parent) : null;
    const renderFrom = file.dependent ? parent : file;
    const locale = file.info.defaultLocale ?? renderFrom?.info.defaultLocale ?? "en-US";
    let preview = null;
    let previewError = null;
    if (!renderFrom) {
      previewError = `parent style "${file.info.parent}" is not in the repository`;
    } else {
      const key = `${renderFrom.id}|${locale}`;
      if (!previews.has(key)) {
        try {
          previews.set(key, { preview: renderPreview(renderFrom.xml, locale, locales) });
        } catch (error) {
          previews.set(key, { error: errorMessage(error) });
        }
      }
      const rendered = previews.get(key);
      preview = rendered.preview ?? null;
      previewError = rendered.error ?? null;
    }
    if (previewError) failures.push({ id: file.id, stage: "preview", message: previewError });
    const { styleClass, ...info } = file.info;
    return {
      id: file.id,
      title: info.title,
      shortTitle: info.shortTitle,
      format: info.format,
      fields: info.fields,
      class: file.dependent ? (parent?.info.styleClass ?? null) : styleClass,
      dependent: file.dependent,
      parent: file.dependent ? info.parent : null,
      defaultLocale: info.defaultLocale,
      issn: info.issn,
      eissn: info.eissn,
      documentation: info.documentation,
      updated: info.updated,
      license: info.license,
      source: sourceUrl(file.path),
      parentSource: parent ? sourceUrl(parent.path) : null,
      hasBibliography: preview ? preview.bibliography !== null : null,
      preview,
      ...(previewError ? { previewError } : {}),
    };
  });

  const listed = styles.filter(Boolean).sort((a, b) => a.id.localeCompare(b.id, "en"));
  const catalog = {
    schema: SCHEMA,
    source: {
      repository: STYLES_REPOSITORY,
      commit,
      committedAt,
      locales: { repository: LOCALES_REPOSITORY, commit: localesCommit },
    },
    license: DATA_LICENSE,
    renderer: RENDERER,
    sample: { item: SAMPLE_ITEM, locator: SAMPLE_LOCATOR },
    count: listed.length,
    renamed: readRenamed(stylesDir),
    styles: listed,
  };
  const report = {
    files: files.length,
    styles: listed.length,
    independent: listed.filter((style) => !style.dependent).length,
    dependent: listed.filter((style) => style.dependent).length,
    rendered: previews.size,
    failures,
  };
  return { catalog, report };
}

export function slimCatalog(catalog) {
  return {
    schema: catalog.schema,
    source: { repository: catalog.source.repository, commit: catalog.source.commit, committedAt: catalog.source.committedAt },
    license: catalog.license,
    count: catalog.count,
    renamed: catalog.renamed,
    styles: catalog.styles.map((style) => ({
      id: style.id,
      title: style.title,
      shortTitle: style.shortTitle,
      format: style.format,
      fields: style.fields,
      class: style.class,
      parent: style.parent,
      issn: style.issn,
      eissn: style.eissn,
      citation: style.preview?.citation ?? null,
      bibliography: style.preview?.bibliography ?? null,
    })),
  };
}
