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
