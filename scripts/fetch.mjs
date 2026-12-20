import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { LOCALES_REPOSITORY, STYLES_REPOSITORY } from "../src/catalog.mjs";

const { values } = parseArgs({
  options: {
    cache: { type: "string", default: ".cache" },
    "styles-ref": { type: "string", default: "master" },
    "locales-ref": { type: "string", default: "master" },
  },
});

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();
}

function checkout(repository, folder, ref) {
  const dir = join(values.cache, folder);
  if (!existsSync(join(dir, ".git"))) {
    mkdirSync(dir, { recursive: true });
    git(["init", "--quiet"], dir);
    git(["remote", "add", "origin", `${repository}.git`], dir);
  }
  git(["fetch", "--quiet", "--depth", "1", "origin", ref], dir);
  git(["checkout", "--quiet", "--force", "FETCH_HEAD"], dir);
  return { dir, commit: git(["rev-parse", "HEAD"], dir), committedAt: git(["log", "-1", "--format=%cI"], dir) };
}

const styles = checkout(STYLES_REPOSITORY, "styles", values["styles-ref"]);
const locales = checkout(LOCALES_REPOSITORY, "locales", values["locales-ref"]);
console.log(JSON.stringify({ styles, locales }, null, 2));
