import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  type Context,
  type Reel,
  call,
  compact,
  fmt,
  ratio,
  day,
  errorMessage,
} from "./model";
import {
  type Dot,
  type LabStats,
  type Group,
  quadrants,
  inPeriod,
} from "./metrics";
import { Dialog } from "./pieces";

const pct = (v: number) =>
  (100 * v).toLocaleString("en-US", { maximumFractionDigits: 2 }) + "%";
function logRange(v: number[], floor: number, ceiling: number) {
  const positive = v.filter((n) => n > 0);
  const lo = positive.reduce((a, b) => Math.min(a, b), floor),
    hi = positive.reduce((a, b) => Math.max(a, b), ceiling);
  const first = Math.log10(lo) - 0.09,
    last = Math.log10(hi) + 0.09;
  return (n: number) => (n <= 0 ? 0 : (Math.log10(n) - first) / (last - first));
}
function Cloud({
  dots,
  base,
  raw,
  study,
}: {
  dots: Dot[];
  base: LabStats["volume"];
  raw: boolean;
  study: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, resize] = useState(860),
    [focus, select] = useState(""),
    [tip, hover] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const measure = () => {
      if (el.clientWidth) resize(el.clientWidth);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const h = w < 510 ? 300 : Math.max(330, Math.min(440, Math.round(w * 0.365)));
  const pad = { l: w < 510 ? 20 : 30, t: 10, r: 9, b: 33 },
    width = w - pad.l - pad.r,
    height = h - pad.t - pad.b;
  const { points, mx, my } = useMemo(() => {
    const mid = base.xm ?? 1;
    const x = logRange(
      base.dots.map((p) => p.x),
      raw ? Math.max(1, mid / 6) : 0.18,
      raw ? mid * 6 : 6,
    );
    const y = logRange(
      base.dots.map((p) => p.depth),
      0.006,
      0.14,
    );
    const xp = (v: number) => pad.l + 11 + x(v) * (width - 22);
    const yp = (v: number) => pad.t + height - 12 - y(v) * (height - 24);
    const points = dots
      .map((d) => ({
        ...d,
        px: xp(d.x),
        py: yp(d.depth),
        r:
          Math.min(8, Math.max(3, Math.log10(1 + d.views) * 1.04)) *
          (width < 460 ? 0.7 : 1),
      }))
      .sort((a, b) => a.x - b.x || a.depth - b.depth);
    return { points, mx: xp(mid), my: yp(base.ym ?? 0.04) };
  }, [base, dots, width, height, raw, pad.l, pad.t]);
  const current = points.findIndex((p) => p.post.id === focus);
  const index = current < 0 ? Math.max(0, points.length - 1) : current;
  const here = points[index];
  function move(e: KeyboardEvent<SVGSVGElement>) {
    if (!here) return;
    let n = index;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") n--;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") n++;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = points.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      study(here.post.id);
      return;
    } else if (e.key === "Escape") {
      hover(false);
      return;
    } else return;
    e.preventDefault();
    hover(true);
    select(points[(n + points.length) % points.length].post.id);
  }
  const description = (d: Dot) =>
    "@" +
    d.post.creator +
    " · " +
    (raw ? fmt(d.views) + " views" : ratio(d.x)) +
    " · " +
    pct(d.depth) +
    " depth · " +
    d.category;
  return (
    <div className="cloud" ref={box}>
      <svg
        aria-label={
          here
            ? description(here) +
              ". Arrow keys to explore. Enter opens the reel."
            : "No matching reels"
        }
        role="application"
        tabIndex={here ? 0 : -1}
        onFocus={() => hover(true)}
        onKeyDown={move}
        onBlur={() => hover(false)}
        onMouseLeave={() => hover(false)}
        height={h}
        width="100%"
        viewBox={`0 0 ${w} ${h}`}
      >
        <rect
          x={pad.l}
          y={pad.t}
          width={width}
          height={height}
          rx={13}
          className="plotline"
        />
        <path
          className="plotline mid"
          d={`M${mx},${pad.t}v${height} M${pad.l},${my}h${width}`}
        />
        <text className="plottag" x={pad.l + 13} y={pad.t + 21}>
          Loyal
        </text>
        <text
          className="plottag good"
          textAnchor="end"
          x={w - pad.r - 13}
          y={pad.t + 21}
        >
          Ideal
        </text>
        <text className="plottag" x={pad.l + 13} y={pad.t + height - 13}>
          Dud
        </text>
        <text
          className="plottag"
          textAnchor="end"
          x={w - pad.r - 13}
          y={pad.t + height - 13}
        >
          Clickbait
        </text>
        <text
          className="plottag"
          transform={`translate(${w < 510 ? 11 : 15},${pad.t + height / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          Depth →
        </text>
        <text
          className="plottag"
          x={pad.l + width / 2}
          y={h - 9}
          textAnchor="middle"
        >
          {raw ? "Views" : "Breakout ratio"} →
        </text>
        <text
          className="plotmed"
          x={mx}
          y={pad.t + height + 13}
          textAnchor="middle"
        >
          {raw ? compact(base.xm) : ratio(base.xm)}
        </text>
        {points.map((d) => (
          <g
            key={d.post.id}
            className={`plotpoint ${d.category} ${d.owner ? "own" : ""} ${d.dual ? "dual" : ""} ${tip && d.post.id === here?.post.id ? "selected" : ""}`}
            transform={`translate(${d.px} ${d.py})`}
            onClick={() => study(d.post.id)}
            onMouseEnter={() => {
              select(d.post.id);
              hover(true);
            }}
          >
            <circle r={d.r} className="filldot" />
            {d.owner && (
              <circle className="mine" r={d.r + (width < 460 ? 2.3 : 3.3)} />
            )}
            {d.dual && (
              <circle
                className="dualMark"
                r={d.r + (d.owner ? 6.6 : 4) * (width < 460 ? 0.76 : 1)}
              />
            )}
            <circle className="scope" r={Math.max(9, d.r + 8)} />
          </g>
        ))}
      </svg>
      {tip && here && (
        <div
          role="tooltip"
          className="hovertip"
          style={{
            left: Math.max(0, Math.min(w - 266, here.px - 124)),
            top: here.py > 150 ? here.py - 133 : here.py + 17,
          }}
        >
          <b>
            @{here.post.creator} · {here.category}
          </b>
          <span>{here.post.hook || here.post.id}</span>
          <small>
            {fmt(here.views)} views · {raw ? "" : ratio(here.x) + " · "}
            {pct(here.depth)} depth
          </small>
        </div>
      )}
      {here && (
        <button className="plotchoice" onClick={() => study(here.post.id)}>
          <span className="spark" />
          <span className="clipname">@{here.post.creator}</span>
          <span className="cliptext">{here.post.hook || "Open reel"}</span>
          <span className="clipscore">
            {raw ? compact(here.views) + " views" : ratio(here.x)}
          </span>
          <span className="clipdepth">{pct(here.depth)} depth</span>
          <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  );
}
export function ReelList({
  posts,
  ctx,
  caption,
  title,
}: {
  posts: Reel[];
  ctx: Context;
  title: string;
  caption?: string;
}) {
  const [size, limit] = useState(6);
  async function star(post: string) {
    try {
      await call("favorite", { post });
      await ctx.reload();
    } catch (e) {
      ctx.notify(errorMessage(e));
    }
  }
  return (
    <section className="lab-tile list-tile">
      <div className="lc-heading">
        <div>
          <h2>{title}</h2>
          {caption && <p>{caption}</p>}
        </div>
        <button className="pill" onClick={() => ctx.navigate("Research")}>
          Reel library <ArrowUpRight size={15} />
        </button>
      </div>
      {posts.slice(0, size).map((p) => (
        <div className="lc-row" key={p.id}>
          <button
            className="lc-jump"
            onClick={() => ctx.navigate("Breakdown", p.id)}
          >
            <span className="lc-avatar">{p.creator[0]?.toUpperCase()}</span>
            <div>
              <span>{p.hook || "Open reel " + p.id}</span>
              <small>
                @{p.creator} ·{" "}
                {p.source === "spoken"
                  ? "Spoken"
                  : p.source === "caption"
                    ? "Caption"
                    : "No text"}{" "}
                · {day(p.posted)}
              </small>
            </div>
            <span className="lc-views">
              {compact(p.views)}
              <small>Latest views</small>
            </span>
            <span className="lc-score">
              {ratio(p.ratio)}
              <small>{p.observed?.window ?? "Unrated"}</small>
            </span>
          </button>
          <button
            className="lc-save"
            onClick={() => star(p.id)}
            aria-label={`Bookmark ${p.id}`}
            aria-pressed={ctx.data.favorites.includes(p.id)}
          >
            <Bookmark
              size={17}
              fill={ctx.data.favorites.includes(p.id) ? "currentColor" : "none"}
            />
          </button>
        </div>
      ))}
      {posts.length > size && (
        <button className="pill more" onClick={() => limit((a) => a + 12)}>
          Show more <ChevronDown size={15} />
        </button>
      )}
    </section>
  );
}
export function Breakouts({
  ctx,
  stats,
  owners,
}: {
  ctx: Context;
  stats: LabStats;
  owners: () => void;
}) {
  const first = stats.ratios.dots.length < 2;
  const [axis, measure] = useState<"auto" | "views" | "ratio">("auto");
  const raw = axis === "auto" ? first : axis === "views";
  const base = raw ? stats.volume : stats.ratios;
  const [creator, pick] = useState(""),
    [format, form] = useState(""),
    [quad, group] = useState<Group | "">(""),
    [days, period] = useState(() =>
      base.dots.some((d) => inPeriod(d.post, stats.snap, 30)) ? 30 : 0,
    ),
    [dual, high] = useState(false),
    [mine, own] = useState(false),
    [help, explain] = useState(false);
  const sources = stats.sources,
    shown = sources.slice(0, 3);
  const formats = [...new Set(base.dots.map((d) => d.post.form))].sort();
  const visible = useMemo(
    () =>
      base.dots.filter(
        (d) =>
          inPeriod(d.post, stats.snap, days) &&
          (!mine || d.owner) &&
          (!(dual && !raw) || d.dual) &&
          (!format || format === d.post.form),
      ),
    [base, days, mine, dual, format, stats.snap, raw],
  );
  const cohort = useMemo(
    () => visible.filter((d) => !creator || d.post.creator === creator),
    [visible, creator],
  );
  const dots = useMemo(
    () => cohort.filter((d) => !quad || d.category === quad),
    [cohort, quad],
  );
  const reset = () => {
    measure("auto");
    pick("");
    form("");
    group("");
    period(0);
    high(false);
    own(false);
  };
  const ownersExist = ctx.data.posts.some(stats.mine);
  return (
    <div className="lab-stack breakouts">
      <div className="field-filters">
        <div className="filter-row">
          <div className="filter-line">
            <button
              className="filter-pill"
              aria-pressed={!creator}
              onClick={() => pick("")}
            >
              All creators
            </button>
            {shown.map(({ name }) => (
              <button
                key={name}
                className="filter-pill"
                aria-pressed={creator === name}
                onClick={() => pick(creator === name ? "" : name)}
              >
                <span className="trunc">@{name}</span>
                <span>
                  {visible.filter((p) => p.post.creator === name).length}
                </span>
              </button>
            ))}
            {sources.length > 3 && (
              <select
                aria-label="Other creators"
                value={shown.some((c) => c.name === creator) ? "" : creator}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">More creators</option>
                {sources.slice(3).map((s) => (
                  <option key={s.name} value={s.name}>
                    @{s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <label className="filter-select">
            Format{" "}
            <select
              aria-label="Opening format"
              value={format}
              onChange={(e) => form(e.target.value)}
            >
              <option value="">All formats</option>
              {formats.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="filter-row">
          <div className="filter-line">
            <button
              className="filter-pill"
              aria-pressed={!quad}
              onClick={() => group("")}
            >
              All quadrants
            </button>
            {quadrants.map((q) => (
              <button
                className="filter-pill"
                key={q}
                aria-pressed={q === quad}
                onClick={() => group(q === quad ? "" : q)}
              >
                {q} <span>{cohort.filter((d) => d.category === q).length}</span>
              </button>
            ))}
          </div>
          <div className="filter-line periods">
            {[7, 30, 90, 0].map((n) => (
              <button
                className="filter-pill"
                aria-pressed={days === n}
                key={n}
                onClick={() => period(n)}
              >
                {n ? n + "d" : "All time"}
              </button>
            ))}
            {!raw && (
              <button
                className="filter-pill"
                aria-pressed={dual}
                onClick={() => high(!dual)}
              >
                {dual && <Check size={12} />} Dual-High only
              </button>
            )}
            <button
              className="filter-pill"
              aria-pressed={mine}
              onClick={() => (ownersExist ? own(!mine) : owners())}
            >
              {mine && <Check size={12} />} Mine only
            </button>
          </div>
        </div>
      </div>
      <section className="lab-tile field-panel">
        <div className="lc-heading">
          <div>
            <h2>
              The Field{" "}
              <button
                className="info-button"
                aria-label="How The Field works"
                onClick={() => explain(true)}
              >
                <CircleHelp size={14} />
              </button>
            </h2>
            <p>
              {raw ? "Views" : "Breakout ratio"} across, depth up. Rings are
              your posts.
            </p>
          </div>
          <div className="lc-tools">
            <span className="light-count">
              {fmt(dots.length)} {dots.length === 1 ? "reel" : "reels"}
            </span>
            <label className="axis-control">
              <SlidersHorizontal size={14} />
              <select
                aria-label="Horizontal axis"
                value={raw ? "views" : "ratio"}
                onChange={(e) => {
                  measure(e.target.value as "views" | "ratio");
                  group("");
                  form("");
                  high(false);
                }}
              >
                <option value="ratio">Breakout ratio</option>
                <option value="views">Views</option>
              </select>
            </label>
          </div>
        </div>
        {raw && first && (
          <div className="field-note">
            Showing raw views while you build up comparable readings. Each ratio
            needs three eligible earlier reels.
          </div>
        )}
        {dots.length ? (
          <Cloud
            dots={dots}
            raw={raw}
            base={base}
            study={(id) => ctx.navigate("Breakdown", id)}
          />
        ) : (
          <div className="field-zero">
            <h3>
              {!base.dots.length
                ? raw
                  ? "No positive views with engagement yet"
                  : "No matched baselines yet"
                : dual
                  ? "No posts meet both 3× thresholds"
                  : "No posts in this selection"}
            </h3>
            <p>
              {dual
                ? "A reel needs at least 3× its own baseline and 3× the median of comparable posts by other creators."
                : "Each point needs views and at least one visible engagement count. The library still includes every loaded reel."}
            </p>
            <div className="row wrap">
              <button className="pill" onClick={reset}>
                <RotateCcw size={14} /> Reset filters
              </button>
              <button className="pill" onClick={() => ctx.navigate("Research")}>
                Open reel library <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
        <div className="field-key">
          <span>
            <i className="key-dot" />
            Tracked reel
          </span>
          <button onClick={owners}>
            <i className="key-ring" />
            Your posts
          </button>
          {!raw && (
            <span>
              <i className="key-dual" />
              Dual-High
            </span>
          )}
          <span className="key-median">Lines show library medians</span>
        </div>
      </section>
      {dots.length > 0 && (
        <ReelList
          ctx={ctx}
          title={raw ? "Most viewed" : "Highest multiples"}
          caption="Choose an opening to inspect the transcript and the readings behind it."
          posts={[...dots].sort((a, b) => b.x - a.x).map((d) => d.post)}
        />
      )}
      {help && (
        <Dialog title="Reading The Field" close={() => explain(false)}>
          <p>
            Each dot is one eligible Instagram reel. Click a dot or use the
            arrow keys, then Enter, to inspect its original reading. Dates count
            back from the latest collection.
          </p>
          <p>
            <strong>Across</strong> shows views divided by that creator’s
            earlier median, or the actual view count when you choose Views.{" "}
            <strong>Depth</strong> uses the available likes and comments divided
            by views at that same reading. A missing counter can lower this
            measure. Larger dots have more views.
          </p>
          <p>
            Lines are the medians of all eligible posts for these axes. The four
            quadrant names describe position only. A “Clickbait” label says
            nothing about intent. Filters keep those lines fixed.
          </p>
          <p>
            <strong>Dual-High</strong> means at least 3× the creator baseline
            and 3× the median of three or more comparable readings from other
            creators. These share a length band and age window. Raw views have
            no Dual-High label.
          </p>
          <button className="primary" onClick={() => explain(false)}>
            Got it
          </button>
        </Dialog>
      )}
    </div>
  );
}
