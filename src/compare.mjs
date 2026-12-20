const IGNORED = new Set(["source", "parentSource"]);
const LIST_LIMIT = 40;

function comparable(style) {
  return JSON.stringify(Object.fromEntries(Object.entries(style).filter(([key]) => !IGNORED.has(key))));
}

function previewOf(style) {
  return JSON.stringify(style.preview ?? null);
}

export function compareCatalogs(before, after) {
  const old = new Map((before?.styles ?? []).map((style) => [style.id, style]));
  const next = new Map(after.styles.map((style) => [style.id, style]));
  const added = [...next.keys()].filter((id) => !old.has(id));
  const removed = [...old.keys()].filter((id) => !next.has(id));
  const changed = [];
  const previewOnly = [];
  for (const [id, style] of next) {
    const previous = old.get(id);
    if (!previous || comparable(previous) === comparable(style)) continue;
    const { preview: _a, ...restBefore } = previous;
    const { preview: _b, ...restAfter } = style;
    if (comparable(restBefore) === comparable(restAfter) && previewOf(previous) !== previewOf(style)) previewOnly.push(id);
    else changed.push(id);
  }
  const renamedChanged = JSON.stringify(before?.renamed ?? {}) !== JSON.stringify(after.renamed ?? {});
  return {
    added,
    removed,
    changed,
    previewOnly,
    renamedChanged,
    hasChanges: added.length + removed.length + changed.length + previewOnly.length > 0 || renamedChanged,
  };
}

function list(title, ids) {
  if (ids.length === 0) return [];
  const shown = ids.slice(0, LIST_LIMIT).map((id) => `- \`${id}\``);
  const more = ids.length > LIST_LIMIT ? [`- and ${ids.length - LIST_LIMIT} more`] : [];
  return [`### ${title} (${ids.length})`, "", ...shown, ...more, ""];
}

export function changesMarkdown(before, after, result) {
  const commit = after.source.commit.slice(0, 7);
  const lines = [
    `Built from [citation-style-language/styles@${commit}](${after.source.repository}/commit/${after.source.commit}), committed ${after.source.committedAt}.`,
    "",
    `${after.count} styles. Previews rendered with ${after.renderer}.`,
    "",
  ];
  if (!before) return [...lines, "First release.", ""].join("\n");
  if (!result.hasChanges) return [...lines, "No changes since the previous release.", ""].join("\n");
  return [
    ...lines,
    ...list("Added", result.added),
    ...list("Removed", result.removed),
    ...list("Changed details", result.changed),
    ...list("Changed previews only", result.previewOnly),
    ...(result.renamedChanged ? ["The list of renamed styles changed.", ""] : []),
  ].join("\n");
}
