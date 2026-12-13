import { build } from "esbuild";
import assert from "node:assert/strict";
import test from "node:test";

const bundle = await build({
  entryPoints: ["studio/src/pair.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const { pairFor } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const reel = (id, hook, overrides = {}) => ({
  id,
  hook,
  creator: "one",
  source: "spoken",
  views: 100,
  format: "Short",
  window: "7 days",
  duration: 25,
  ...overrides,
});

test("Repeated openings cannot crowd out a different creator’s valid pair", () => {
  const posts = [
    reel("A", "Give it time."),
    reel("B", "GIVE IT TIME!"),
    reel("C", "A new tool.", { creator: "two" }),
    reel("D", "Can it help?", { creator: "two" }),
  ];
  const { pair, more } = pairFor(posts, 0);
  assert.deepEqual(pair.map((p) => p.id).sort(), ["C", "D"]);
  assert.equal(more, false);
});

test("A blind comparison needs two eligible spoken openings by one creator", () => {
  const a = reel("A", "Open this file.");
  for (const bad of [
    { creator: "two" },
    { source: "caption" },
    { views: null },
    { paid: true },
    { pinned: true },
    { hook: "..." },
    { hook: "Open this file" },
  ]) {
    assert.equal(
      pairFor([a, reel("B", "Try this clip.", bad)], 0).pair.length,
      0,
    );
  }
});

test("New pair changes the two openings when possible", () => {
  const posts = [
    reel("A", "One thing"),
    reel("B", "Two things"),
    reel("C", "Three things"),
  ];
  let previous = "";
  for (let seed = 0; seed < 10; seed++) {
    const { id, more, pair } = pairFor(posts, seed, previous);
    assert.equal(more, true);
    assert.equal(pair.length, 2);
    assert.notEqual(id, previous);
    previous = id;
  }
});

test("Prefer a matched age and length over a bigger raw view gap", () => {
  const posts = [
    reel("A", "First line", { views: 1000 }),
    reel("B", "Second line", { views: 900 }),
    reel("C", "Third line", { views: 100, window: "Early" }),
    reel("D", "Fourth line", { views: 80, format: "Long" }),
  ];
  assert.equal(pairFor(posts, 0).id, "A:B");
});
