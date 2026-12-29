import fs from "node:fs";
import { build } from "esbuild";
import { createServer } from "node:http";
import { resolve, extname } from "node:path";
import { skills } from "./skills.mjs";
const read = (file) => fs.readFileSync(file, "utf8");
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist");
fs.cpSync("assets", "dist/assets", { recursive: true });
for (const [src, file] of [
  ["favicon.svg", "favicon.svg"],
  [
    "node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
    "space.woff2",
  ],
  [
    "node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
    "plex.woff2",
  ],
])
  fs.copyFileSync(src, "dist/" + file);
const credits = [
  "Devicon and Simple Icons supply brand marks. All trademarks belong to their owners.",
  "@fontsource-variable/space-grotesk",
  "@fontsource/ibm-plex-mono",
  "devicon",
  "three",
  "lucide-static",
];
fs.writeFileSync(
  "dist/licenses.txt",
  credits
    .map((n, i) => (i ? n + "\n" + read("node_modules/" + n + "/LICENSE") : n))
    .join("\n\n"),
);
const dev = ["java", "junit", "playwright", "oracle", "mysql"];
const icons = new Map();
function icon(id) {
  const [type, key] = id.split("/");
  if (!icons.has(id)) {
    const file =
      type === "ui"
        ? "lucide-static/icons/" + key
        : dev.includes(key)
          ? "devicon/icons/" + key + "/" + key + "-original"
          : "simple-icons/icons/" + key;
    let svg = read("node_modules/" + file + ".svg")
      .replace(/^[\s\S]*?<svg/, "<svg")
      .replace(/<title>.*?<\/title>/, "");
    icons.set(
      id,
      svg
        .replace("<svg", '<symbol id="icon-' + key + '"')
        .replace("</svg>", "</symbol>")
        .replace(/(width|height)="24"/g, ""),
    );
  }
  return (
    '<svg aria-hidden="true" class="icon ' +
    key +
    '"><use href="#icon-' +
    key +
    '"/></svg>'
  );
}
const groups = skills
  .map(
    ([title, items], i) =>
      `<details class="group" ${i === 0 ? "open" : ""}><summary>${title} {{ui/plus}}</summary><div class="tools">${items
        .map(([key, label, project]) => {
          const inner = `{{${key.includes("/") ? key : "brand/" + key}}} ${label}`;
          return project
            ? `<a href="#${project}" title="See ${label} in ${project}">${inner} {{ui/arrow-up-right}}</a>`
            : `<span>${inner}</span>`;
        })
        .join("")}</div></details>`,
  )
  .join("");
const html = read("index.html")
  .replace("<!--SKILLS-->", groups)
  .replace(/\{\{([\w/-]+)\}\}/g, (_, id) => icon(id))
  .replace("<!--ICONS-->", () => [...icons.values()].join(""));
fs.writeFileSync("dist/index.html", html);
await build({
  entryPoints: ["main.js", "scene.js", "style.css"],
  bundle: true,
  minify: true,
  outdir: "dist",
  external: ["*.woff2", "*.webp"],
  target: "es2020",
});
if (process.argv.includes("--serve")) {
  const mime = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
  };
  createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = resolve(
      "dist",
      "." + (url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (
      !file.startsWith(resolve("dist") + "/") ||
      !fs.statSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", mime[extname(file)] || "text/plain");
    fs.createReadStream(file).pipe(res);
  }).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
}
