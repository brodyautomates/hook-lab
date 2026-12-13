import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  LayoutGrid,
  Clapperboard,
  PenLine,
  Mic2,
  ChartNoAxesColumn,
  ChevronDown,
  ArrowRight,
  Unplug,
  RefreshCw,
} from "lucide-react";
import {
  call,
  errorMessage,
  repository,
  complete,
  type Data,
  type Context,
  type View,
  type Session,
} from "./model";
import { Brand, Alert, Busy, Ext, Dialog } from "./pieces";
import { SignIn, ImportPanel, Empty } from "./connection";
import { Research } from "./research";
import { Study } from "./study";
import { Writer } from "./studio";
import { Voice, Results } from "./results";

const views = {
  Research: LayoutGrid,
  Breakdown: Clapperboard,
  Write: PenLine,
  Voice: Mic2,
  Results: ChartNoAxesColumn,
};
function Home({ session, logout }: { session: Session; logout: () => void }) {
  const [data, set] = useState<Data | null>(null),
    [error, fail] = useState(""),
    [view, go] = useState<View>("Research");
  const [chosen, choose] = useState(""),
    [request, select] = useState({ id: "", key: 0 }),
    [modal, show] = useState<string | null>(null);
  const [user, menu] = useState(false),
    [message, say] = useState(""),
    [writing, mount] = useState(false);
  const last = useRef(0);
  async function reload() {
    const id = ++last.current;
    try {
      const state = await call<Data>("workspace");
      if (last.current === id) {
        set(state);
        fail("");
      }
    } catch (e) {
      fail(errorMessage(e));
    }
  }
  useEffect(() => {
    reload();
    const timer = setInterval(
      () =>
        call<Session>("status")
          .then((s) => {
            if (!s.connected || s.session !== session.session)
              location.reload();
          })
          .catch(() => {}),
      60000,
    );
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => say(""), 3200);
    return () => clearTimeout(id);
  }, [message]);
  function navigate(tab: View, id?: string) {
    if (id) choose(id);
    if (tab === "Write") {
      mount(true);
      if (id) select((old) => ({ id, key: old.key + 1 }));
    }
    go(tab);
    window.scrollTo(0, 0);
  }
  function add(targets = "") {
    show(targets);
  }
  if (!data)
    return (
      <main className="center">
        {error ? (
          <div className="stack">
            <Alert>{error}</Alert>
            <button onClick={reload}>Retry</button>
            <button onClick={logout}>Disconnect</button>
          </div>
        ) : (
          <Busy>Opening your workspace</Busy>
        )}
      </main>
    );
  const has = !!data.posts.length;
  const current =
    data.posts.find((p) => p.id === chosen) ||
    data.posts.find((p) => p.source === "spoken") ||
    data.posts[0];
  const ctx: Context = {
    data,
    current,
    navigate,
    session,
    reload,
    add,
    notify: say,
  };
  const active = data.runs.filter((r) => !complete(r.state));
  return (
    <>
      <header className="appbar">
        <div className="shell">
          <div className="identity">
            <Brand />
            <span className="divider" />
            Hook Lab
          </div>
          {has && (
            <nav>
              {(Object.keys(views) as View[]).map((key) => {
                const Icon = views[key];
                return (
                  <button
                    className={view === key ? "on" : ""}
                    key={key}
                    aria-current={view === key ? "page" : undefined}
                    onClick={() => navigate(key)}
                  >
                    <Icon size={16} />
                    {key}
                  </button>
                );
              })}
            </nav>
          )}
          <div className="row compact">
            {has && (
              <button
                className="primary new"
                aria-label="Add reels"
                onClick={() => add()}
              >
                <Plus size={17} />
                <span>Add reels</span>
              </button>
            )}
            <button
              aria-label="Apify account"
              className="account"
              onClick={() => menu(true)}
            >
              <span className="signal" />
              Apify
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell desk">
        {error && (
          <Alert>
            {error} <button onClick={reload}>Retry</button>
          </Alert>
        )}
        {active.length > 0 && (
          <button className="activity" onClick={() => add()}>
            <RefreshCw size={15} />
            {active.length} Apify {active.length === 1 ? "run" : "runs"} to
            check <ArrowRight size={16} />
          </button>
        )}
        {!has ? (
          <Empty open={add} pending={!!active.length} />
        ) : (
          <>
            <section hidden={view !== "Research"}>
              <Research ctx={ctx} />
            </section>
            {view === "Breakdown" && <Study key={current.id} ctx={ctx} />}
            {writing && (
              <section hidden={view !== "Write"}>
                <Writer ctx={ctx} request={request} />
              </section>
            )}
            {view === "Voice" && <Voice ctx={ctx} />}
            {view === "Results" && <Results ctx={ctx} />}
          </>
        )}
      </main>
      <footer className="shell bar">
        <span>
          FounderOS &nbsp; / &nbsp; Hook Lab &nbsp; v{session.version}
        </span>
        <div className="row">
          <Ext href={repository + "/blob/main/docs/START.md"}>Guide</Ext>
          <Ext href="https://founderos.sh">FounderOS</Ext>
        </div>
      </footer>
      {modal !== null && (
        <ImportPanel
          initial={modal}
          runs={data.runs}
          close={() => show(null)}
          reload={reload}
          notify={say}
        />
      )}
      {user && (
        <Dialog title="Apify account" close={() => menu(false)}>
          <div className="stack">
            <p className="inline">
              <span className="signal" />
              {session.account}
            </p>
            <p>
              Research and saved briefs stay on this computer in your account’s
              local database. Disconnecting clears the session and unsaved
              edits. It does not delete data or stop Apify runs.
            </p>
            <button
              onClick={() => {
                menu(false);
                add();
              }}
            >
              Run history <ArrowRight size={16} />
            </button>
            <Ext href={repository + "/blob/main/docs/PRIVACY.md"}>
              Storage and privacy
            </Ext>
            <button onClick={logout}>
              <Unplug size={16} />
              Disconnect
            </button>
          </div>
        </Dialog>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
function App() {
  const [session, set] = useState<Session | null>(null),
    [error, fail] = useState("");
  async function init() {
    try {
      set(await call<Session>("status"));
    } catch (e) {
      fail(errorMessage(e));
    }
  }
  useEffect(() => {
    init();
    const out = () => {
      set(null);
      fail("Reconnect Apify to continue.");
      init();
    };
    window.addEventListener("signedout", out);
    return () => window.removeEventListener("signedout", out);
  }, []);
  if (!session)
    return (
      <main className="center">
        {error ? (
          <div className="stack">
            <Alert>{error}</Alert>
            <button onClick={() => location.reload()}>Reconnect</button>
          </div>
        ) : (
          <Busy>Opening Hook Lab</Busy>
        )}
      </main>
    );
  if (!session.connected)
    return (
      <SignIn
        state={session}
        open={(s) => {
          set(s);
          fail("");
        }}
        notice={error}
      />
    );
  return (
    <Home
      session={session}
      logout={async () => {
        try {
          set(await call<Session>("disconnect"));
          fail("");
        } catch {
          location.reload();
        }
      }}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
