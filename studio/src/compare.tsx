import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { call, type Context, type Breakdown, fmt, errorMessage } from "./model";
import { ReelSelect, Badge } from "./pieces";

export function Contrast({ p, ctx }: { p: Breakdown; ctx: Context }) {
  const { posts } = ctx.data;
  const pool = posts.filter(
    (q) =>
      q.creator === p.creator &&
      q.id !== p.id &&
      !q.paid &&
      !q.pinned &&
      q.source === "spoken",
  );
  const order = pool.sort(
    (a, b) =>
      Number(b.window === p.window) - Number(a.window === p.window) ||
      Number(b.format === p.format) - Number(a.format === p.format) ||
      Math.abs((p.views ?? 0) - (b.views ?? 0)) -
        Math.abs((p.views ?? 0) - (a.views ?? 0)),
  );
  const [id, select] = useState(order[0]?.id || "");
  const [other, set] = useState<Breakdown | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    call<Breakdown>("study", { post: id })
      .then((q) => {
        if (alive) set(q);
      })
      .catch((e) => ctx.notify(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [id]);
  if (p.source !== "spoken") return null;
  return (
    <div className="panel pad stack">
      <div className="eyebrow green">Compare the structure</div>
      {p.structure.lead && <h2>{p.structure.lead}</h2>}
      {pool.length ? (
        <ReelSelect
          label="Compare to another spoken opening"
          value={id}
          onChange={select}
          posts={order}
        />
      ) : (
        <p className="small">
          Another spoken reel from this creator will let you compare their
          pacing side by side.
        </p>
      )}
      {[p, ...(other ? [other] : [])].map((r) => (
        <div key={r.id} className="stack compact comparison">
          <div className="bar">
            <small>
              {r === p ? "Selected" : "Comparison"} · {fmt(r.views)} views ·{" "}
              {r.window}
            </small>
            <Badge p={r} />
          </div>
          <strong>“{r.hook}”</strong>
          <div className="sequence">
            {r.beats.map((b, i) => (
              <span
                style={{ flex: b.end - b.start }}
                key={i}
                className={b.tag.toLowerCase().replaceAll(" ", "-")}
                title={b.tag + " · " + b.text}
              />
            ))}
          </div>
          <div className="bar">
            <small>
              {r.structure.openingWords} opening words ·{" "}
              {r.pace ? "~" + r.pace + " WPM" : "WPM unknown"} ·{" "}
              {r.structure.payoffPct == null
                ? "No clear payoff cue"
                : "Payoff cue at " + r.structure.payoffPct + "%"}
            </small>
            {r !== p && (
              <button
                className="link"
                onClick={() => ctx.navigate("Breakdown", r.id)}
              >
                Study
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
      ))}
      <div className="row wrap key">
        {[
          "Opening",
          "Context",
          "Turn",
          "Method",
          "Payoff",
          "Call to action",
        ].map((n) => (
          <small className="inline" key={n}>
            <i className={n.toLowerCase().replaceAll(" ", "-")} />
            {n}
          </small>
        ))}
      </div>
      <p className="small">
        Segments represent shares of transcript words. Compare the two openings
        and change one feature when you film. Differences in views can have many
        causes.
      </p>
    </div>
  );
}
