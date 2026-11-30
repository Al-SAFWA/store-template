import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = fileURLToPath(new URL("../..", import.meta.url));

export function loadPlaywright() {
  const candidates = [
    path.join(ROOT, "node_modules/playwright"),
    path.join(ROOT, "qa/node_modules/playwright")
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "index.js")) || fs.existsSync(path.join(dir, "index.mjs"))) {
      return require(dir);
    }
  }
  throw new Error("Playwright is not installed in the parent repo. Do not add it to the store package.json; install it only under qa/ if needed.");
}

export function chromiumPath() {
  return process.env.QA_CHROMIUM || "/tmp/chromium";
}

export function launchOptions() {
  const exec = chromiumPath();
  const env = { ...process.env };
  if (fs.existsSync("/tmp/al2023/lib")) env.LD_LIBRARY_PATH = ["/tmp/al2023/lib", env.LD_LIBRARY_PATH].filter(Boolean).join(":");
  return {
    headless: true,
    executablePath: fs.existsSync(exec) ? exec : undefined,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    env
  };
}
