// Render an SVG to PNG with the project's resvg dependency (no extra install needed).
// Usage: node brand/logo/render.mjs input.svg output.png [width] [bg]
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const [, , input, output, widthArg, bgArg] = process.argv;
if (!input || !output) {
  console.error("usage: node brand/logo/render.mjs input.svg output.png [width] [bg]");
  process.exit(1);
}
const svg = fs.readFileSync(input, "utf8");
const fontDir = path.resolve("node_modules/@fontsource/be-vietnam-pro/files");
const fontDir2 = path.resolve("node_modules/@fontsource-variable/red-hat-display/files");
const opts = {
  fitTo: widthArg ? { mode: "width", value: Number(widthArg) } : { mode: "original" },
  background: bgArg || "#ffffff",
  font: {
    loadSystemFonts: true,
    fontFiles: [
      path.join(fontDir, "be-vietnam-pro-latin-400-normal.woff2"),
      path.join(fontDir, "be-vietnam-pro-latin-600-normal.woff2"),
      path.join(fontDir, "be-vietnam-pro-latin-700-normal.woff2"),
      path.join(fontDir2, "red-hat-display-latin-wght-normal.woff2"),
    ],
  },
};
const resvg = new Resvg(svg, opts);
const png = resvg.render().asPng();
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, png);
console.log(`wrote ${output} (${png.length} bytes)`);
