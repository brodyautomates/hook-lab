import { useRef, useEffect, type ReactNode } from "react";
import { ArrowUpRight, Info, LoaderCircle, X, AlertCircle } from "lucide-react";
import logo from "../wordmark.svg";
import { fmt, ratio, type Reel } from "./model";

export function Brand() {
  return (
    <a
      className="brand"
      href="https://founderos.sh/"
      target="_blank"
      rel="noreferrer"
      aria-label="FounderOS"
      dangerouslySetInnerHTML={{ __html: logo }}
    />
  );
}
export function Ext({
  href,
  children,
  className = "inline",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children} <ArrowUpRight size={14} />
    </a>
  );
}
export function Busy({ children = "Working" }: { children?: ReactNode }) {
  return (
    <span role="status" className="inline">
      <LoaderCircle className="spin" size={16} />
      {children}
    </span>
  );
}
export function Alert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "info";
}) {
  return (
    <div
      className={"alert " + tone}
      role={tone === "info" ? "status" : "alert"}
    >
      {tone === "info" ? <Info size={17} /> : <AlertCircle size={17} />}
      <div>{children}</div>
    </div>
  );
}
export function Dialog({
  children,
  title,
  close,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <div className="bar">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Badge({ p }: { p: Reel }) {
  return (
    <span
      title={p.reason}
      className={
        "badge " +
        (p.ratio === null
          ? ""
          : p.ratio >= 1.5
            ? "green"
            : p.ratio < 0.65
              ? "amber"
              : "neutral")
      }
    >
      {p.ratio === null ? "Unrated" : ratio(p.ratio)}
    </span>
  );
}
export function ReelSelect({
  posts,
  value,
  onChange,
  placeholder,
  label = "Select reel",
}: {
  posts: Reel[];
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {posts.map((p) => (
        <option key={p.id} value={p.id}>
          @{p.creator} · {p.hook.slice(0, 68) || p.id} · {fmt(p.views)} views
        </option>
      ))}
    </select>
  );
}
export function Wave({ wide = false }: { wide?: boolean }) {
  return (
    <svg
      className="wave"
      width="690"
      height="440"
      viewBox="0 0 690 440"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="dots" width="19" height="19" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.95" fill="#868b88" opacity=".34" />
        </pattern>
        <linearGradient id="ribbon" x1="0" x2="1">
          <stop stopColor="#81998e" />
          <stop offset=".4" stopColor="#dcffb1" />
          <stop offset=".68" stopColor="#c9ff91" />
          <stop offset="1" stopColor="#7aaa7d" />
        </linearGradient>
      </defs>
      <rect width="690" height="440" fill="url(#dots)" />
      <path
        d="M38 228H657M343 40V400"
        stroke="#798d82"
        strokeDasharray="2 6"
        opacity=".5"
      />
      {Array.from({ length: 54 }, (_, i) => {
        const t = i / 53;
        return (
          <path
            key={i}
            d={`M-8 ${278 + t * 40} C132 ${281 - 52 * t},172 ${38 + 323 * t},273 ${160 + 145 * t} S419 ${500 - 452 * t},503 ${189 - 145 * t} Q558 ${14 - 80 * t},700 ${115 + t * 50}`}
            stroke="url(#ribbon)"
            strokeWidth={i % 6 === 0 ? 1.9 : 1}
            opacity={0.4 + 0.55 * t}
          />
        );
      })}
      <g fill="#d0ff9b">
        {[
          [115, 302],
          [344, 229],
          [529, 100],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle
              r="11"
              stroke="currentColor"
              strokeOpacity=".5"
              fill="#1f2821"
            />
            <circle r="3.5" />
          </g>
        ))}
      </g>
      {!wide && (
        <g fill="#ecffe1" fontSize="13" fontFamily="Mono">
          <text x="77" y="341">
            01 / OPEN
          </text>
          <text x="281" y="161">
            02 / TURN
          </text>
          <text x="553" y="164">
            03 / PROOF
          </text>
        </g>
      )}
    </svg>
  );
}
