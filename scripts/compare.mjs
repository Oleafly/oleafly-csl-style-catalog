import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { changesMarkdown, compareCatalogs } from "../src/compare.mjs";

const { values } = parseArgs({
  options: {
    before: { type: "string" },
    after: { type: "string", default: "dist/oleafly-csl-style-catalog.json" },
    notes: { type: "string", default: "dist/release-notes.md" },
  },
});

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const before = values.before && existsSync(values.before) ? read(values.before) : null;
const after = read(values.after);
const result = compareCatalogs(before, after);
const notes = changesMarkdown(before, after, result);
writeFileSync(values.notes, notes);
console.log(notes);

const changed = before === null || result.hasChanges;
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
