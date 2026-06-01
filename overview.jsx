/* overview.jsx — live wallboard (window.Overview) */
const { useState, useEffect, useRef, useContext } = React;
const Icon = window.Icon;
const { Avatar, AvatarStack, Prio } = window.UI;
const AppCtx = window.AppCtx;

function Clock() {
  const [t, setT] = useState(new Date());
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const i = setInterval(() => { setT(new Date()); setBlink((b) => !b); }, 1000);
    return () => clearInterval(i);
  }, []);
  const p = (n) => String(n).padStart(2, "0");
  return (
    <span className="clock">
      {p(t.getHours())}<span className={"sep" + (blink ? "" : " dim")}>:</span>{p(t.getMinutes())}<span className={"sep" + (blink ? "" : " dim")}>:</span>{p(t.getSeconds())}
    </span>
  );
}

function Overview() {
  const ctx = useContext(AppCtx);
  const [fresh, setFresh] = useState(null);

  // simulate a new task arriving after a delay (visual demo of live highlight)
  useEffect(() => {
    const timer = setTimeout(() => {
      const id = ctx.spawnDemoTask();
      setFresh(id);
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          const c = new AC(), o = c.createOscillator(), g = c.createGain();
          o.type = "sine"; o.frequency.value = 880;
          g.gain.setValueAtTime(0.0001, c.currentTime);
          g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.35);
          o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.36);
        }
      } catch (e) {}
      setTimeout(() => setFresh(null), 6000);
    }, 4200);
    return () => clearTimeout(timer);
  }, []);

  const cols = window.TM.STATUSES.map((s) => ({ status: s, items: ctx.tasks.filter((t) => t.status === s) }));
  const meta = { offen: "var(--st-open)", in_arbeit: "var(--st-progress)", geschlossen: "var(--st-done)" };

  return (
    <div>
      <div className="card card-pad row between" style={{ marginBottom: 16 }}>
        <div className="row" style={{ gap: 10 }}>
          <span className="row" style={{ gap: 7, color: "var(--st-done)", fontWeight: 700, fontSize: 13 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: "var(--st-done)", boxShadow: "0 0 0 4px color-mix(in srgb, var(--st-done) 25%, transparent)" }} />
            Live
          </span>
          <span className="muted" style={{ fontSize: 13 }}>Aktualisiert automatisch</span>
        </div>
        <Clock />
      </div>

      <div className="ov-board">
        {cols.map(({ status, items }) =>
          <section className="ov-col" key={status}>
            <div className="col-head">
              <span className="col-dot" style={{ background: meta[status] }} />
              <h3>{window.TM.statusLabel(status)}</h3>
              <span className="ct">{items.length}</span>
            </div>
            <div className="ov-list">
              {items.length === 0 && <p className="muted" style={{ fontSize: 13 }}>Keine Tasks</p>}
              {items.map((t) =>
                <article className={"ov-card" + (fresh === t.id ? " fresh" : "")} key={t.id} onClick={() => ctx.openTask(t.id)} style={{ cursor: "pointer" }}>
                  {fresh === t.id && <span className="ov-new-badge">NEU</span>}
                  <div className="row" style={{ gap: 7, alignItems: "flex-start" }}>
                    <Prio n={t.priority} />
                    <strong style={{ fontSize: 13.5, lineHeight: 1.25 }}>{t.title}</strong>
                  </div>
                  <small className="muted" style={{ fontSize: 11.5 }}>{t.due ? "Fällig: " + new Date(t.due).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "Ohne Frist"}</small>
                  <div style={{ marginTop: "auto" }}><AvatarStack ids={t.assignees} size="sm" max={4} /></div>
                </article>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

window.Overview = Overview;
