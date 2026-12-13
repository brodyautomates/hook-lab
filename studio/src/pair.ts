import type { Reel } from "./model";

// Keep at most one appearance of an opening for each creator. A creator with
// repeated introductions must not hide an eligible pair from someone else.
export function pairFor(posts: Reel[], seed: number, previous = "") {
  const groups = new Map<string, Map<string, Reel>>();
  for (const p of posts) {
    if (
      p.source !== "spoken" ||
      p.paid ||
      p.pinned ||
      p.views === null ||
      !p.hook
    )
      continue;
    const key = p.hook
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
    if (!key) continue;
    const group = groups.get(p.creator) ?? new Map<string, Reel>();
    if (!group.has(key)) group.set(key, p);
    groups.set(p.creator, group);
  }
  const sets = [...groups.values()].filter((group) => group.size > 1);
  if (!sets.length) return { pair: [], id: "", more: false };
  const group = [...sets[seed % sets.length].values()].sort(
    (a, b) => b.views! - a.views!,
  );
  const a = group[Math.floor(seed / sets.length) % group.length];
  const more = sets.length > 1 || group.length > 2;
  const key = (p: Reel) => [p.id, a.id].sort().join(":");
  const cost = (p: Reel) =>
    (p.window === a.window ? 0 : 3) +
    (p.format === a.format ? 0 : 1) +
    (p.views === a.views ? 4 : 0) +
    Math.abs((p.duration ?? 0) - (a.duration ?? 0)) / 1000;
  const other = group
    .filter((p) => p !== a && (group.length === 2 || key(p) !== previous))
    .sort(
      (p, q) =>
        cost(p) - cost(q) ||
        Math.abs(q.views! - a.views!) - Math.abs(p.views! - a.views!),
    )[0];
  const pair =
    (a.id.codePointAt(a.id.length - 1)! + seed) % 2 === 1
      ? [a, other]
      : [other, a];
  return { pair, id: key(other), more };
}
