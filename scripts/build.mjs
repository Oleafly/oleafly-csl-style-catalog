import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { buildCatalog, slimCatalog } from "../src/catalog.mjs";

export const FULL_FILE = "oleafly-csl-style-catalog.json";
export const SLIM_FILE = "oleafly-csl-style-catalog.slim.json";
export const REPORT_FILE = "build-report.json";

const { values } = parseArgs({
  options: {
    styles: { type: "string", default: ".cache/styles" },
    locales: { type: "string", default: ".cache/locales" },
    out: { type: "string", default: "dist" },
    "max-failure-rate": { type: "string", default: "0.005" },
  },
});

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

const started = Date.now();
let shown = 0;
const { catalog, report } = buildCatalog({
  stylesDir: values.styles,
  localesDir: values.locales,
  commit: git(["rev-parse", "HEAD"], values.styles),
  committedAt: git(["log", "-1", "--format=%cI"], values.styles),
  localesCommit: git(["rev-parse", "HEAD"], values.locales),
  onProgress: (done, total) => {
    if (done === total || done - shown >= 1000) {
      shown = done;
      process.stderr.write(`read ${done} of ${total} styles\n`);
    }
  },
});

mkdirSync(values.out, { recursive: true });
writeFileSync(join(values.out, FULL_FILE), `${JSON.stringify(catalog)}\n`);
writeFileSync(join(values.out, SLIM_FILE), `${JSON.stringify(slimCatalog(catalog))}\n`);
writeFileSync(join(values.out, REPORT_FILE), `${JSON.stringify(report, null, 2)}\n`);

const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(
  `${report.styles} styles (${report.independent} independent, ${report.dependent} dependent), ${report.rendered} renders, ${report.failures.length} failures, ${seconds} s`,
);
for (const failure of report.failures) console.log(`  ${failure.stage} ${failure.id}: ${failure.message}`);

const infoFailures = report.failures.filter((failure) => failure.stage === "info").length;
const rate = report.failures.length / Math.max(report.files, 1);
if (infoFailures > 0 || rate > Number(values["max-failure-rate"])) {
  console.error(`too many failures: ${report.failures.length} of ${report.files}`);
  process.exitCode = 1;
}
