import { readFileSync, writeFileSync } from "node:fs";

const key = process.env.KEEWAY_POSTHOG_KEY ?? "";
if (key && !/^phc_[A-Za-z0-9]+$/.test(key)) {
  console.error("KEEWAY_POSTHOG_KEY does not look like a public PostHog key");
  process.exit(1);
}
writeFileSync(
  new URL("../src/env.ts", import.meta.url),
  `// Written by scripts/write-env.mjs at release time. Keep it empty in git.\nexport const POSTHOG_KEY = ${JSON.stringify(key)};\n`,
);

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const constants = new URL("../src/constants.ts", import.meta.url);
const src = readFileSync(constants, "utf8");
if (!src.includes(`export const VERSION = "${pkg.version}";`)) {
  console.error(`src/constants.ts VERSION does not match package.json ${pkg.version}`);
  process.exit(1);
}
