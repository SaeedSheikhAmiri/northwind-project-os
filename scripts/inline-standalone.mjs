import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
let html = readFileSync(join(dist, "index.html"), "utf8");

const fontMap = new Map();
const fontDir = join(root, "public", "fonts");
const fontSize = (name) => {
  if (!fontMap.has(name)) {
    const file = join(fontDir, name);
    if (!existsSync(file)) throw new Error(`Missing font: ${file}`);
    fontMap.set(name, readFileSync(file).toString("base64"));
  }
  return fontMap.get(name);
};

const inlineCss = (css) =>
  css.replace(/url\((["']?)\/fonts\/([^"')]+)\1\)/g, (_, _q, name) =>
    `url("data:font/woff2;base64,${fontSize(name)}")`
  );

html = html.replace(
  /<link[^>]+rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g,
  (tag, href) => {
    const file = join(dist, href.replace(/^\.?\//, ""));
    const css = inlineCss(readFileSync(file, "utf8"));
    return `<style>\n${css}\n</style>`;
  }
);

html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, "");

html = html.replace(
  /<script[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (tag, src) => {
    const file = join(dist, src.replace(/^\.?\//, ""));
    const js = readFileSync(file, "utf8").replace(/<\/script/gi, "<\\/script");
    return `<script type="module">\n${js}\n</script>`;
  }
);

html = html.replace(
  "<!-- standalone: fonts and scripts are inlined for file:// use -->",
  ""
);

const banner =
  "<!-- Northwind demo. Everything is inlined so this file opens directly from disk. -->\n";
const out = banner + html;

for (const target of [join(dist, "northwind-demo.html"), join(root, "northwind-demo.html")]) {
  writeFileSync(target, out);
  console.log(`wrote ${target} (${(Buffer.byteLength(out) / 1024).toFixed(0)} KB)`);
}
