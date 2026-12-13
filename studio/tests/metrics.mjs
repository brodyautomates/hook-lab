import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const buildResult = await build({
  entryPoints: ["studio/src/metrics.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const {
  fieldData,
  labStats,
  snapshot,
  topics,
  DAY,
  inPeriod,
  median,
  groupFor,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(buildResult.outputFiles[0].contents).toString("base64")
);
const time = Date.UTC(2026, 9, 5);
const date = (days) => new Date(time - days * DAY).toISOString();
const reading = (views, window = "7 days") => ({
  views,
  likes: 8,
  comments: 2,
  window,
});
const reel = (id, options = {}) => ({
  id,
  creator: "painter",
  format: "Short",
  hook: "Paint dries slowly",
  source: "spoken",
  posted: date(6),
  captured: date(0),
  views: 300,
  likes: 22,
  comments: 2,
  ratio: 2,
  observed: reading(100),
  ...options,
});
const data = (...posts) => ({ posts, owners: [], outcomes: [] });

test("The Field keeps numerator and engagement in the same observation", () => {
  const input = data(
    reel("a"),
    reel("b", { ratio: null, observed: undefined }),
  );
  const score = fieldData(input, false),
    views = fieldData(input, true);
  assert.equal(score.dots.length, 1);
  assert.equal(score.dots[0].views, 100);
  assert.equal(score.dots[0].depth, 0.1);
  assert.equal(score.xm, 2);
  assert.equal(views.dots.length, 2);
  assert.equal(views.xm, 300);
  assert.equal(views.ym, 0.08);
});
test("Zero counts remain meaningful. Ineligible readings do not become dots", () => {
  const input = data(
    reel("zero", { likes: 0, comments: 0 }),
    reel("missing", { likes: null, comments: null }),
    reel("partial", { likes: null, comments: 6 }),
    reel("denominator", { views: 0 }),
    reel("sponsored", { paid: true }),
    reel("pinned", { pinned: true }),
  );
  const result = fieldData(input, true);
  assert.deepEqual(
    result.dots.map((d) => [d.post.id, d.depth, d.partial]),
    [
      ["zero", 0, false],
      ["partial", 0.02, true],
    ],
  );
  assert.equal(fieldData(data(), true).ym, null);
});
test("Dual-High requires both baselines and three other matching readings", () => {
  const peers = [80, 100, 110].map((views, i) =>
    reel(String(i), { creator: "designer", observed: reading(views) }),
  );
  const target = reel("selected", { ratio: 3, observed: reading(300) });
  const dot = (post, others) => fieldData(data(post, ...others), false).dots[0];
  assert.equal(dot(target, peers).dual, true);
  assert.equal(dot(target, peers).niche, 3);
  assert.equal(dot({ ...target, ratio: 2.99 }, peers).dual, false);
  assert.equal(dot({ ...target, observed: reading(299) }, peers).dual, false);
  for (const mismatch of [
    { format: "Long" },
    { observed: reading(80, "24 hours") },
    { pinned: true },
    { creator: "painter" },
  ]) {
    assert.equal(
      dot(target, [{ ...peers[0], ...mismatch }, ...peers.slice(1)]).niche,
      null,
    );
  }
  assert.equal(fieldData(data(target, ...peers), true).dots[0].dual, false);
});
test("Only selected profiles and confirmed individual cuts get ownership rings", () => {
  const input = data(
    reel("a"),
    reel("b", { creator: "other" }),
    reel("c", { creator: "other" }),
  );
  input.owners = ["painter"];
  input.outcomes = [{ post: "c" }];
  const stats = labStats(input);
  assert.deepEqual(
    stats.ratios.dots.map((d) => d.owner),
    [true, false, true],
  );
  assert.equal(stats.sources.find((c) => c.name === "other").owned, false);
});
test("Library medians and quadrant boundaries include tied values", () => {
  assert.equal(median([5, 2, 15, 9]), 7);
  assert.equal(median([2, 1, 7]), 2);
  assert.equal(median([]), null);
  assert.deepEqual(
    [
      [1, 1],
      [0, 1],
      [1, 0],
      [0, 0],
    ].map(([x, y]) => groupFor(x, y, 1, 1)),
    ["Ideal", "Loyal", "Clickbait", "Dud"],
  );
});
test("Periods use the latest capture and do not overlap", () => {
  const post = reel("a", { posted: date(7) });
  assert.equal(snapshot([reel("old", { captured: date(2) }), post]), time);
  assert.equal(inPeriod(post, time, 7), false);
  assert.equal(inPeriod(post, time, 7, 7), true);
  assert.equal(inPeriod(reel("future", { posted: date(-1) }), time, 7), false);
  assert.equal(inPeriod(reel("unknown", { posted: null }), time, 7), false);
});
test("Radar counts each word once per spoken reel and weights 3× posts twice", () => {
  const posts = [
    reel("a", { hook: "Paint paint walls", ratio: 3 }),
    reel("b", { hook: "Paint outdoors", posted: date(83) }),
    ...[
      { posted: date(84) },
      { source: "caption" },
      { pinned: true },
      { paid: true },
    ].map((props, i) => reel(String(i), props)),
  ];
  const series = topics(posts, time);
  assert.equal(series.length, 1);
  assert.equal(series[0].label, "paint");
  assert.deepEqual(series[0].weeks, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]);
  assert.deepEqual(series[0].ids, ["a", "b"]);
});
