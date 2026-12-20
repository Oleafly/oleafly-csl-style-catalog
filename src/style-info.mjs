import { XMLParser } from "fast-xml-parser";

const STYLE_ID_PREFIX = /^https?:\/\/www\.zotero\.org\/styles\//u;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) => ["link", "category", "issn", "eissn", "title", "title-short"].includes(name),
});

function text(node) {
  if (node === undefined || node === null) return null;
  if (typeof node === "string") return node.trim() || null;
  if (typeof node === "object" && "#text" in node) return String(node["#text"]).trim() || null;
  return null;
}

function firstText(nodes) {
  if (!Array.isArray(nodes)) return text(nodes);
  const plain = nodes.find((node) => typeof node === "string" || !node["xml:lang"]) ?? nodes[0];
  return text(plain);
}

function styleHeader(xml) {
  const open = xml.match(/<style\b[^>]*>/u);
  const info = xml.match(/<info>[\s\S]*?<\/info>/u);
  if (!open || !info) throw new Error("not a CSL style: no <style> element or <info> block");
  return `${open[0]}${info[0]}</style>`;
}

export function styleIdFromUri(uri) {
  return uri ? uri.replace(STYLE_ID_PREFIX, "").replace(/\/$/u, "") : null;
}

export function parseStyleInfo(xml) {
  const { style } = parser.parse(styleHeader(xml));
  const info = style.info ?? {};
  const links = info.link ?? [];
  const categories = info.category ?? [];
  const parentLink = links.find((link) => link.rel === "independent-parent");
  return {
    title: firstText(info.title),
    shortTitle: firstText(info["title-short"]),
    format: categories.find((category) => category["citation-format"])?.["citation-format"] ?? null,
    fields: categories.filter((category) => category.field).map((category) => category.field),
    styleClass: style.class ?? null,
    defaultLocale: style["default-locale"] ?? null,
    parent: styleIdFromUri(parentLink?.href ?? null),
    issn: (info.issn ?? []).map(text).filter(Boolean),
    eissn: (info.eissn ?? []).map(text).filter(Boolean),
    documentation: links.filter((link) => link.rel === "documentation").map((link) => link.href),
    updated: text(info.updated),
    license: info.rights?.license ?? null,
  };
}
