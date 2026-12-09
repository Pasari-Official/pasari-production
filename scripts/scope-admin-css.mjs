// One-off build helper: scopes v7.1 admin CSS under .pasari-admin so it cannot leak into the storefront.
import postcss from "postcss";
import { readFileSync, writeFileSync } from "node:fs";
const [src, dest] = process.argv.slice(2);
let css = readFileSync(src, "utf8")
  .replace(/@import\s+"tailwindcss";?\s*/g, "");          // tailwind is already loaded by app/globals.css
const ROOT = ".pasari-admin";
const plugin = () => ({
  postcssPlugin: "scope",
  Rule(rule) {
    if (rule.parent?.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
    if (rule.__done) return; rule.__done = true;
    const inPrint = rule.parent?.type === "atrule" && rule.parent.name === "media" && /print/.test(rule.parent.params);
    rule.selectors = rule.selectors.map((s) => {
      s = s.trim();
      if (s === ":root" || s === "html" || s === "body") return ROOT;
      if (s === "*") return `${ROOT} *`;
      if (inPrint && s === "body *") return `body:has(${ROOT}) *`;
      if (s.startsWith("body ")) return `${ROOT} ${s.slice(5)}`;
      return `${ROOT} ${s}`;
    });
  },
});
plugin.postcss = true;
const out = await postcss([plugin()]).process(css, { from: undefined });
writeFileSync(dest, out.css);
console.log("scoped ->", dest, out.css.length, "bytes");
