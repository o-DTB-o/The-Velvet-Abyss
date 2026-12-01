import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const compiled = await build({
  entryPoints: ["src/app.mjs"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2021",
  loader: { ".png": "dataurl", ".webp": "dataurl" },
  legalComments: "inline",
});
const shell = await readFile("index.html", "utf8"),
  css = await readFile("src/theme.css", "utf8");
const license = await readFile("vendor/THREE-LICENSE.txt", "utf8");
const html = shell
  .replace("/*STYLES*/", () => css)
  .replace(
    "/*BUNDLE*/",
    () =>
      "/* " +
      license +
      " */\n" +
      compiled.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
  );
await mkdir("dist", { recursive: true });
await writeFile("dist/Velvet-Abyss-Rewired-v1.html", html);
