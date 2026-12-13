// The runtime is deliberately a single file, with no CDN calls or node_modules.
import { build } from "esbuild";
import { readFileSync as read, writeFileSync as write, watch } from "node:fs";
const data = (p) => read(p).toString("base64");
const font = (family, path) =>
  `@font-face{font-family:${family};src:url(data:font/woff2;base64,${data(`node_modules/@fontsource-variable/${path}/files/${path}-latin-wght-normal.woff2`)}) format('woff2');font-weight:100 900;font-display:swap}`;
async function bundle() {
  const result = await build({
    entryPoints: ["studio/src/main.tsx"],
    write: false,
    bundle: true,
    minify: true,
    target: "es2020",
    format: "iife",
    jsx: "automatic",
    loader: { ".svg": "text", ".png": "dataurl" },
    legalComments: "none",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const css =
    font("Geist", "geist") +
    font("Mono", "geist-mono") +
    read("studio/src/app.css", "utf8") +
    read("studio/src/lab.css", "utf8") +
    `.workspace-still{background-image:url("data:image/jpeg;base64,${data("docs/assets/field.jpg")}")}`;
  write(
    "hooklab/app.html",
    `<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><link rel="icon" href="data:image/png;base64,${data("studio/mark.png")}"><title>Hook Lab · FounderOS</title><style>${css}</style><div id="root"></div><script>${js}</script></html>`,
  );
  const notices = [
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
    "@fontsource-variable/geist",
    "@fontsource-variable/geist-mono",
  ].map(
    (pkg) =>
      `## ${pkg}\n\n${read("node_modules/" + pkg + "/LICENSE", "utf8").trim()}\n`,
  );
  write("THIRD_PARTY.md", "# Third-party notices\n\n" + notices.join("\n"));
  console.log("Built hooklab/app.html");
}
await bundle();
if (process.argv.includes("--watch")) {
  let timer;
  watch("studio", { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => bundle().catch(console.error), 100);
  });
}
