import type { Data, Reel } from "./model";

export const DAY = 86400000;
export type Group = "Ideal" | "Loyal" | "Clickbait" | "Dud";
export const quadrants: Group[] = ["Ideal", "Loyal", "Clickbait", "Dud"];
export type Dot = {
  post: Reel;
  x: number;
  depth: number;
  views: number;
  owner: boolean;
  dual: boolean;
  category: Group;
  niche: number | null;
  partial: boolean;
};
export const median = (numbers: number[]) => {
  if (!numbers.length) return null;
  const sorted = [...numbers].sort((a, b) => a - b),
    mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
export function snapshot(posts: Reel[]) {
  return posts.reduce(
    (last, p) => Math.max(last, Date.parse(p.captured) || 0),
    0,
  );
}
export function inPeriod(p: Reel, anchor: number, days: number, offset = 0) {
  if (!days) return true;
  if (!p.posted) return false;
  const age = (anchor - Date.parse(p.posted)) / DAY;
  return age >= offset && age < days + offset;
}
export const is3x = (p: Reel) => p.ratio != null && p.ratio >= 3;
export function ownedBy(data: Data) {
  const creators = new Set(data.owners),
    cuts = new Set(data.outcomes.map((o) => o.post));
  return (post: Reel) => creators.has(post.creator) || cuts.has(post.id);
}
export function groupFor(
  x: number,
  y: number,
  xMedian: number,
  yMedian: number,
): Group {
  return x >= xMedian
    ? y >= yMedian
      ? "Ideal"
      : "Clickbait"
    : y >= yMedian
      ? "Loyal"
      : "Dud";
}
export function fieldData(data: Data, raw: boolean) {
  const owned = ownedBy(data);
  const all = data.posts.filter((p) => !p.paid && !p.pinned);
  // Benchmarks are drawn from the full library, before UI filters are applied.
  const cohorts = new Map<string, Map<string, number[]>>();
  const key = (p: Reel) => (p.observed?.window ?? p.window) + "|" + p.format;
  for (const p of all) {
    if (!p.observed || p.observed.views === null || p.format === "Unknown")
      continue;
    const k = key(p),
      group = cohorts.get(k) ?? new Map<string, number[]>();
    const counts = group.get(p.creator) ?? [];
    counts.push(p.observed.views);
    group.set(p.creator, counts);
    cohorts.set(k, group);
  }
  const comparison = new Map<string, number | null>();
  const dots: Dot[] = [];
  for (const p of all) {
    const sample = raw ? p : p.observed;
    if (
      !sample ||
      !sample.views ||
      (sample.likes === null && sample.comments === null) ||
      (!raw && p.ratio === null)
    )
      continue;
    const x = raw ? sample.views : p.ratio!;
    const depth = ((sample.likes ?? 0) + (sample.comments ?? 0)) / sample.views;
    const k = key(p) + "|" + p.creator;
    if (!raw && !comparison.has(k)) {
      const group = cohorts.get(key(p));
      const others = group
        ? [...group]
            .filter(([creator]) => creator !== p.creator)
            .flatMap(([, list]) => list)
        : [];
      comparison.set(k, others.length >= 3 ? median(others) : null);
    }
    const other = raw ? null : comparison.get(k);
    const niche = other ? sample.views / other : null;
    dots.push({
      post: p,
      x,
      depth,
      views: sample.views,
      owner: owned(p),
      category: "Ideal",
      partial: sample.likes === null || sample.comments === null,
      dual: !raw && is3x(p) && niche !== null && niche >= 3,
      niche,
    });
  }
  const xm = median(dots.map((p) => p.x)),
    ym = median(dots.map((p) => p.depth));
  for (const d of dots) d.category = groupFor(d.x, d.depth, xm!, ym!);
  return { dots, xm, ym };
}
export type LabStats = ReturnType<typeof labStats>;
export function labStats(data: Data) {
  const snap = snapshot(data.posts),
    ratios = fieldData(data, false),
    volume = fieldData(data, true);
  const mine = ownedBy(data);
  const creators = new Map<string, Reel[]>();
  for (const p of data.posts) {
    const list = creators.get(p.creator) ?? [];
    list.push(p);
    creators.set(p.creator, list);
  }
  const sources = [...creators]
    .map(([name, posts]) => ({
      name,
      posts,
      owned: data.owners.includes(name),
      high: posts.filter(is3x).length,
      spoken: posts.filter((p) => p.source === "spoken").length,
      top: [...posts].sort(
        (a, b) =>
          (b.ratio ?? -1) - (a.ratio ?? -1) || (b.views ?? 0) - (a.views ?? 0),
      )[0],
    }))
    .sort(
      (a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name),
    );
  return { snap, ratios, volume, mine, sources };
}
const skip = new Set(
  "that this there with your what here when then from they have were these those been would about into want some like just their here’s here's more most make every never each things thing only made than take after before where which while first still same you're because went look over could them will don't does time know using down getting just three five used should without part place last didn again really through better always another going started keeps someone everyone says".split(
    " ",
  ),
);
export function topics(posts: Reel[], anchor: number) {
  const topics = new Map<
    string,
    { label: string; weeks: number[]; ids: string[] }
  >();
  for (const p of posts) {
    if (
      !p.posted ||
      p.paid ||
      p.pinned ||
      p.source !== "spoken" ||
      !inPeriod(p, anchor, 84)
    )
      continue;
    const week = 11 - Math.floor((anchor - Date.parse(p.posted)) / (DAY * 7));
    const words = new Set(
      p.hook
        .toLowerCase()
        .replace(/’/g, "'")
        .match(/[\p{L}][\p{L}\p{N}']{3,}/gu) ?? [],
    );
    for (const word of words) {
      if (skip.has(word) || word.includes("'")) continue;
      const series = topics.get(word) ?? {
        label: word,
        weeks: Array<number>(12).fill(0),
        ids: [] as string[],
      };
      series.weeks[week] += is3x(p) ? 2 : 1;
      series.ids.push(p.id);
      topics.set(word, series);
    }
  }
  return [...topics.values()]
    .filter((item) => item.ids.length >= 2)
    .sort(
      (a, b) => b.ids.length - a.ids.length || a.label.localeCompare(b.label),
    )
    .slice(0, 7);
}
