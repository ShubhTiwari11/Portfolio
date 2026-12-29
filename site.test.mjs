import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
test("All local links, icons and scripts resolve", () => {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (link.startsWith("#")) assert.ok(ids.includes(link.slice(1)), link);
    else if (!/^(mailto:|https:)/.test(link))
      assert.ok(existsSync("dist/" + link), link);
  }
  assert.ok(existsSync("dist/scene.js"));
  assert.ok(existsSync("dist/assets/processor.webp"));
});
test("The static page includes the complete section and project navigation", () => {
  assert.equal(html.match(/class="node"/g)?.length, 6);
  assert.equal(html.match(/<article\b/g)?.length, 4);
  assert.equal(html.match(/class="case"/g)?.length, 4);
  assert.equal(html.match(/class="group"/g)?.length, 8);
  assert.ok(!html.includes("{{"));
});
test("Evidence links point to the published records", () => {
  for (const suffix of [
    "reactor/reactor-core/pull/4570",
    "huggingface/peft/issues/4401",
    "huggingface/peft/issues/4402",
  ])
    assert.ok(html.includes("https://github.com/" + suffix));
  assert.match(html, /2fb518c7a0cf[^]*?SQL \(Intermediate\)/);
  assert.match(html, /2a33f584caae[^]*?Java \(Basic\)/);
});
