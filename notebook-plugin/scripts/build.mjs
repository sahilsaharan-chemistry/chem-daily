// Bundles src/main.ts into the vault's plugin folder, next to manifest.json and styles.css.
import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "..", "lab-notebook", ".obsidian", "plugins", "chem-notebook");
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [join(root, "src", "main.ts")],
  bundle: true,
  format: "cjs",
  platform: "browser",
  target: "es2020",
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*"],
  outfile: join(out, "main.js"),
  banner: { js: "/* Chem Notebook plugin. Built from notebook-plugin/ in this repository; edit the TypeScript sources there, not this file. */" },
  legalComments: "none",
  logLevel: "info",
});
copyFileSync(join(root, "manifest.json"), join(out, "manifest.json"));
copyFileSync(join(root, "styles.css"), join(out, "styles.css"));
