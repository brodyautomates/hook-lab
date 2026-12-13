import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  TrendingUp,
  TrendingDown,
  UserRound,
  RefreshCw,
} from "lucide-react";
import {
  type Context,
  type Reel,
  call,
  day,
  errorMessage,
  fmt,
  ratio,
} from "./model";
import { type LabStats, median, inPeriod, is3x, topics } from "./metrics";
import { Dialog, Alert } from "./pieces";
import { ReelList } from "./field";

type Overview = { ctx: Context; stats: LabStats };
const highest = (posts: Reel[]) =>
  [...posts].sort(
    (a, b) =>
      (b.ratio ?? -1) - (a.ratio ?? -1) || (b.views ?? -1) - (a.views ?? -1),
  );
export function Owners({
  ctx,
  stats,
  close,
}: Overview & { close: () => void }) {
  const [list, change] = useState(ctx.data.owners),
    [busy, setBusy] = useState(false),
    [error, fail] = useState("");
  async function save() {
    try {
      setBusy(true);
      await call("owners", { handles: list });
      await ctx.reload();
      ctx.notify("Your profile rings are up to date.");
      close();
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title="Your Instagram profiles" close={close}>
      <p>
        Select only accounts you manage. Rings mark these reels and the
        individual cuts you confirmed in Ledger. This setting stays on your
        computer.
      </p>
      <div className="owner-list">
        {stats.sources.map((s) => (
          <button
            key={s.name}
            aria-pressed={list.includes(s.name)}
            onClick={() =>
              change(
                list.includes(s.name)
                  ? list.filter((x) => x !== s.name)
                  : [...list, s.name],
              )
            }
          >
            <span className="lc-avatar">
              <UserRound size={18} />
            </span>
            <span className="trunc">@{s.name}</span>
            <small>{s.posts.length} reels</small>
            <i>{list.includes(s.name) && <Check size={15} />}</i>
          </button>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="bar">
        <button onClick={close}>Cancel</button>
        <button className="primary" disabled={busy} onClick={save}>
          Save profiles
        </button>
      </div>
    </Dialog>
  );
}
function Matrix({ value, max }: { value: number | null; max: number }) {
  const n =
    value === null ? 0 : Math.round((value / Math.max(max, 0.001)) * 50);
  return (
    <span className="dotgrid" aria-hidden>
      {Array.from({ length: 50 }, (_, i) => (
        <i className={i < n ? "lit" : ""} key={i} />
      ))}
    </span>
  );
}
function HeroNumber({
  previous,
  value,
  title,
  n,
  period,
  open,
  multiple,
}: {
  previous: number | null;
  value: number | null;
  title: string;
  n: number;
  period: string;
  open: () => void;
  multiple?: boolean;
}) {
  const max = Math.max(value ?? 0, previous ?? 0);
  const delta =
    previous !== null && value !== null && (!multiple || previous > 0)
      ? multiple
        ? Math.round(((value - previous) * 100) / previous)
        : value - previous
      : null;
  const fmtValue = (x: number | null) =>
    x === null
      ? "—"
      : x.toLocaleString("en-US", { maximumFractionDigits: multiple ? 2 : 0 }) +
        (multiple ? "×" : "");
  return (
    <section className="hero-stat">
      <div className="lc-heading">
        <h2>{title}</h2>
        <button
          aria-label={"Explore " + title}
          onClick={open}
          className="roundglass"
        >
          <ArrowUpRight size={17} />
        </button>
      </div>
      <div className="number">
        {value === null
          ? "—"
          : value.toLocaleString("en-US", {
              maximumFractionDigits: multiple ? 2 : 0,
            })}
        {multiple && value !== null && <sup>×</sup>}
      </div>
      <div className="hc-dots">
        <div>
          <Matrix value={previous} max={max} />
          <small>
            Last {period} · {fmtValue(previous)}
          </small>
        </div>
        <div>
          <Matrix value={value} max={max} />
          <small>
            This {period} · {fmtValue(value)}
          </small>
          {delta !== null && (
            <span className="shift">
              {delta >= 0 ? (
                <TrendingUp size={14} />
              ) : (
                <TrendingDown size={14} />
              )}
              {delta > 0 ? "+" : ""}
              {delta}
              {multiple ? "%" : ""}
            </span>
          )}
        </div>
        <small className="hc-n">n {fmt(n)}</small>
      </div>
    </section>
  );
}
export function Today({
  ctx,
  stats,
  owners,
}: Overview & { owners: () => void }) {
  const [cursor, move] = useState(0);
  const src = stats.sources[cursor - 1];
  const posts = src ? src.posts : ctx.data.posts;
  const scored = posts.filter((p) => p.ratio !== null);
  const owned = scored.filter(stats.mine);
  const by = owned.length ? owned : scored;
  const window = (days: number, offset: number, group: Reel[]) =>
    group.filter((p) => inPeriod(p, stats.snap, days, offset));
  const now = window(30, 0, by),
    before = window(30, 30, by);
  const current = window(7, 0, scored),
    last = window(7, 7, scored);
  const ratioMed = (input: Reel[]) => median(input.map((p) => p.ratio!));
  const breakoutCount = (input: Reel[]) =>
    input.length ? input.filter(is3x).length : null;
  const intervals = stats.sources.length + 1;
  return (
    <div className="lab-stack">
      <div className="today-heroes">
        <HeroNumber
          title={
            owned.length
              ? "Your posts vs your normal"
              : "Tracked posts vs their normal"
          }
          multiple
          previous={ratioMed(before)}
          value={ratioMed(now)}
          period="30d"
          n={now.length}
          open={() => ctx.navigate("Breakouts")}
        />
        <HeroNumber
          title={src ? "Breakouts for this creator" : "Breakouts in your niche"}
          previous={breakoutCount(last)}
          value={breakoutCount(current)}
          n={current.length}
          period="week"
          open={() => ctx.navigate("Radar")}
        />
      </div>
      <div className="hc-pager">
        <div>
          <button
            aria-label="Previous source"
            onClick={() => move((cursor + intervals - 1) % intervals)}
          >
            <ChevronLeft size={15} />
          </button>
          <span>{src ? "@" + src.name : "All creators"}</span>
          <button
            aria-label="Next source"
            onClick={() => move((cursor + 1) % intervals)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <div className="hc-note">
        <span>
          Through {day(new Date(stats.snap).toISOString())} · Median multiple
          over 30 days · Breakouts at 3× or more · A dash means no qualifying
          readings.
        </span>
        <button onClick={owners} className="link">
          Your profiles <ArrowUpRight size={14} />
        </button>
      </div>
      <ReelList
        title={now.length ? "A closer look" : "Start with the latest openings"}
        caption="Read one line, check what the viewer saw, then make it your own."
        posts={highest(now.length ? now : posts).slice(0, 5)}
        ctx={ctx}
      />
    </div>
  );
}

export function Radar({
  ctx,
  stats,
  series,
}: Overview & { series: ReturnType<typeof topics> }) {
  const [selected, pick] = useState("");
  const shown = series.find((t) => t.label === selected);
  const data = shown ? [shown] : series;
  const layers = Array.from({ length: 12 }, () => 0);
  const max = Math.max(
    1,
    ...Array.from({ length: 12 }, (_, i) =>
      data.reduce((v, s) => v + s.weeks[i], 0),
    ),
  );
  const list = shown
    ? ctx.data.posts.filter((p) => shown.ids.includes(p.id))
    : ctx.data.posts.filter((p) => is3x(p) && inPeriod(p, stats.snap, 84));
  return (
    <div className="lab-stack">
      <section className="lab-tile tide">
        <div className="lc-heading">
          <div>
            <h2>Topic tide</h2>
            <p>
              Repeated words in spoken openings over 12 weeks. Posts reaching 3×
              count twice.
            </p>
          </div>
          <button className="pill" onClick={() => ctx.add("", "new")}>
            Add source <Plus size={14} />
          </button>
        </div>
        {series.length ? (
          <>
            <svg
              viewBox="0 0 1100 262"
              role="img"
              aria-label="Weighted weekly mentions. Select a word below to inspect its reels."
              preserveAspectRatio="none"
            >
              {[64, 128, 192, 256].map((n) => (
                <path key={n} className="plotline" d={`M0 ${n}h1100`} />
              ))}
              {data.map((t) => {
                const start = layers.map(
                  (n, i) => i * 100 + "," + (256 - (n * 244) / max),
                );
                for (const [i, n] of t.weeks.entries()) layers[i] += n;
                const end = layers.map(
                  (n, i) => i * 100 + "," + (256 - (n * 244) / max),
                );
                return (
                  <polygon
                    key={t.label}
                    className={"tide" + series.indexOf(t)}
                    points={[...start, ...end.reverse()].join(" ")}
                    onClick={() => pick(shown ? "" : t.label)}
                  >
                    <title>{t.label + " · " + t.ids.length + " reels"}</title>
                  </polygon>
                );
              })}
            </svg>
            <div className="tide-label">
              <span>12 weeks ago</span>
              <span>Week ending {day(new Date(stats.snap).toISOString())}</span>
            </div>
            <div className="tide-controls">
              {series.map((s, i) => (
                <button
                  key={s.label}
                  aria-pressed={selected === s.label}
                  onClick={() => pick(s.label === selected ? "" : s.label)}
                >
                  <i className={"tide" + i} />
                  {s.label} <small>{s.ids.length}</small>
                </button>
              ))}
            </div>
            {shown && (
              <p className="topic-series">
                Weighted mentions, oldest week first · {shown.weeks.join(" / ")}
              </p>
            )}
          </>
        ) : (
          <div className="field-zero">
            <h3>Waiting for a recurring topic</h3>
            <p>
              Load at least two recent reels with spoken transcripts that share
              a word. Captions stay out of this chart.
            </p>
            <button className="pill" onClick={() => ctx.navigate("Research")}>
              Check speech coverage
            </button>
          </div>
        )}
      </section>
      <ReelList
        ctx={ctx}
        title={
          shown
            ? "Reels mentioning “" + shown.label + "”"
            : list.length
              ? "Recent 3× posts"
              : "Recent openings"
        }
        posts={highest(list.length ? list : ctx.data.posts)}
        caption={
          shown
            ? "One entry per reel, even if the word repeats."
            : "Open a reel to inspect the reference posts."
        }
      />
    </div>
  );
}
export function Playbook({ ctx }: { ctx: Context }) {
  const { patterns, learning, posts } = ctx.data;
  const groups = useMemo(() => {
    const by = new Map<string, Reel[]>();
    for (const p of posts)
      if (p.source === "spoken") {
        const list = by.get(p.form) ?? [];
        list.push(p);
        by.set(p.form, list);
      }
    return [...by]
      .map(([label, group]) => ({
        label,
        group,
        scored: group.filter((p) => p.ratio !== null),
      }))
      .sort((a, b) => b.group.length - a.group.length);
  }, [posts]);
  return (
    <div className="lab-stack">
      <section className="lab-tile">
        <div className="lc-heading">
          <div>
            <h2>Opening formats</h2>
            <p>
              Median multiple by spoken format across this library. Use each
              pattern as a question to test.
            </p>
          </div>
          <button onClick={() => ctx.navigate("Voice")} className="pill">
            Voice profile <ArrowUpRight size={14} />
          </button>
        </div>
        {!groups.length && (
          <p>
            Open a run with speech transcripts to compare wording across
            formats.
          </p>
        )}
        {groups.map((g) => {
          const med = median(g.scored.map((p) => p.ratio!));
          return (
            <button
              className="format-row"
              key={g.label}
              onClick={() => ctx.navigate("Breakdown", highest(g.group)[0].id)}
            >
              <span>{g.label}</span>
              <span className="reachBar">
                <i style={{ width: Math.min((med ?? 0) * 33.33, 100) + "%" }} />
              </span>
              <small>
                {g.scored.length} / {g.group.length} rated
              </small>
              <b>{ratio(med)}</b>
              <ArrowUpRight size={15} />
            </button>
          );
        })}
      </section>
      <section className="lab-tile">
        <h2>Within a creator</h2>
        <p>
          Compare one opening format with other formats in the same age and
          length group. Each side needs three or more spoken examples.
        </p>
        {patterns.length ? (
          patterns.slice(0, 16).map((g, i) => (
            <button
              key={i}
              className="insight-row"
              onClick={() => ctx.navigate("Breakdown", g.ids[0])}
            >
              <span>
                @{g.creator} · {g.kind}
                <small>
                  {g.label} · {g.ids.length} examples and {g.against.length}{" "}
                  peers
                </small>
              </span>
              <b>
                {ratio(g.yes)} vs {ratio(g.no)}
              </b>
              <ArrowUpRight size={14} />
            </button>
          ))
        ) : (
          <p className="field-note">
            Keep gathering comparable openings to see matched groups here.
          </p>
        )}
      </section>
      <section className="lab-tile">
        <h2>What held your viewers</h2>
        <p>
          Median three-second retention from your own published cuts. Each
          format needs three distinct posts in Ledger.
        </p>
        {learning.map((g) => (
          <button
            className="insight-row"
            key={g.form}
            onClick={() => ctx.navigate("Results")}
          >
            <span>
              {g.form} · {g.n} posts
            </span>
            <b>{fmt(g.retention)}%</b>
            <ArrowUpRight size={14} />
          </button>
        ))}
        <button className="pill more" onClick={() => ctx.navigate("Results")}>
          Open Ledger <ArrowUpRight size={14} />
        </button>
      </section>
    </div>
  );
}
export function Creators({
  ctx,
  stats,
  owners,
}: Overview & { owners: () => void }) {
  const [ids, pick] = useState<string[]>([]);
  return (
    <div className="lab-stack">
      <section className="lab-tile">
        <div className="lc-heading">
          <div>
            <h2>Sources</h2>
            <p>
              Pick creators in your niche. Review the cost before refreshing a
              group.
            </p>
          </div>
          <button className="pill" onClick={owners}>
            Your profiles <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="owner-list creator-list">
          {stats.sources.map((c) => (
            <div key={c.name} className="g-source">
              <button
                aria-pressed={ids.includes(c.name)}
                onClick={() =>
                  pick(
                    ids.includes(c.name)
                      ? ids.filter((id) => id !== c.name)
                      : [...ids, c.name],
                  )
                }
              >
                <span className="lc-avatar">
                  <UserRound size={20} />
                </span>
                <div>
                  <span>
                    @{c.name}
                    {c.owned ? " · Yours" : ""}
                  </span>
                  <small>
                    {c.posts.length} reels · {c.spoken} spoken · {c.high} at 3×
                  </small>
                </div>
                <i>{ids.includes(c.name) && <Check size={15} />}</i>
              </button>
              <button
                className="pill"
                onClick={() => ctx.navigate("Breakdown", c.top.id)}
              >
                Top reel <ArrowUpRight size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="row wrap more">
          <button
            className="primary"
            disabled={!ids.length || ids.length > 20}
            onClick={() => ctx.add(ids.join(", "), "new")}
          >
            <RefreshCw size={15} />
            Review {ids.length || ""} {ids.length === 1 ? "source" : "sources"}
          </button>
          <button className="pill" onClick={() => ctx.add("", "new")}>
            <Plus size={14} />
            Add a creator
          </button>
          {ids.length > 20 && <small>Pick up to 20 per run.</small>}
        </div>
      </section>
    </div>
  );
}
