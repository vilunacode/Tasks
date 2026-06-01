/* calendar.jsx — month view with events + task due dates (window.CalendarView) */
const { useState, useContext, useMemo } = React;
const Icon = window.Icon;
const { Field, Modal } = window.UI;
const AppCtx = window.AppCtx;

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const dayKey = (d) => d.toISOString().slice(0, 10);

function CalendarView() {
  const ctx = useContext(AppCtx);
  const base = new Date(); base.setHours(0, 0, 0, 0);
  const [cursor, setCursor] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const [scope, setScope] = useState("me");
  const [events, setEvents] = useState(window.TM.EVENTS);
  const [addFor, setAddFor] = useState(null);
  const [dayOpen, setDayOpen] = useState(null);

  // build events map: personal + task-due
  const evByDay = useMemo(() => {
    const map = {};
    const push = (k, ev) => { (map[k] = map[k] || []).push(ev); };
    events.forEach((e) => {
      if (scope === "me" && e.ownerId !== ctx.currentUser.id) return;
      push(dayKey(new Date(e.start)), e);
    });
    ctx.tasks.filter((t) => t.due && t.status !== "geschlossen").forEach((t) => {
      push(dayKey(new Date(t.due)), { id: "t" + t.id, kind: "task", title: t.title, start: t.due, taskId: t.id, ownerShort: "" });
    });
    Object.values(map).forEach((arr) => arr.sort((a, b) => new Date(a.start) - new Date(b.start)));
    return map;
  }, [events, scope, ctx.tasks, ctx.currentUser.id]);

  // month grid (Mon start)
  const cells = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth();
    const first = new Date(y, m, 1);
    let start = (first.getDay() + 6) % 7; // Mon=0
    const arr = [];
    const gridStart = new Date(y, m, 1 - start);
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart); d.setDate(gridStart.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [cursor]);

  const isToday = (d) => d.getTime() === base.getTime();
  const navMonth = (delta) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));

  const addEvent = (data) => {
    setEvents((e) => [...e, { id: Date.now(), kind: "personal", ownerId: ctx.currentUser.id, ownerShort: ctx.currentUser.initials, ...data }]);
    ctx.toast("Termin gespeichert");
  };

  return (
    <div>
      <div className="card card-pad row between wrap" style={{ marginBottom: 14, gap: 12 }}>
        <div className="row" style={{ gap: 8 }}>
          <button className="icon-btn" onClick={() => navMonth(-1)}><Icon n="chevL" /></button>
          <strong style={{ fontSize: 16, minWidth: 150, textAlign: "center" }}>{MONTHS[cursor.getMonth()]} {cursor.getFullYear()}</strong>
          <button className="icon-btn" onClick={() => navMonth(1)}><Icon n="chevR" /></button>
          <button className="btn soft sm" onClick={() => setCursor(new Date(base.getFullYear(), base.getMonth(), 1))}>Heute</button>
        </div>
        <div className="row" style={{ gap: 10 }}>
          {window.TM.roleOf(ctx.currentUser).isAdmin && (
            <div className="seg">
              <button className={scope === "me" ? "on" : ""} onClick={() => setScope("me")}>Ich</button>
              <button className={scope === "team" ? "on" : ""} onClick={() => setScope("team")}>Team</button>
            </div>
          )}
          <button className="btn" onClick={() => setAddFor(dayKey(base))}><Icon n="plus" />Termin</button>
        </div>
      </div>

      <div className="cal">
        <div className="cal-week">{["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => <div key={d}>{d}</div>)}</div>
        <div className="cal-grid">
          {cells.map((d, i) => {
            const k = dayKey(d);
            const evs = evByDay[k] || [];
            const inMonth = d.getMonth() === cursor.getMonth();
            return (
              <div key={i} className={"cal-cell" + (inMonth ? "" : " out") + (isToday(d) ? " today" : "") + (evs.length ? " has" : "")}
                onClick={() => evs.length && setDayOpen(k)}>
                <div className="cal-day">
                  <span style={{ opacity: inMonth ? 1 : 0.4 }}>{d.getDate()}</span>
                  <button className="add" onClick={(e) => { e.stopPropagation(); setAddFor(k); }}>+</button>
                </div>
                <div className="cal-events">
                  {evs.slice(0, 3).map((ev) => (
                    <div key={ev.id} className={"cal-ev " + ev.kind} title={ev.title}
                      onClick={(e) => { if (ev.kind === "task") { e.stopPropagation(); ctx.openTask(ev.taskId); } }}>
                      <span className="t">{new Date(ev.start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
                      <span className="ti">{ev.title}</span>
                      {scope === "team" && ev.ownerShort && <span className="mono" style={{ fontSize: 9, opacity: .7 }}>{ev.ownerShort}</span>}
                    </div>
                  ))}
                  {evs.length > 3 && <small className="muted" style={{ fontSize: 11 }}>+{evs.length - 3} weitere</small>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {addFor && <AddEventModal day={addFor} onClose={() => setAddFor(null)} onSave={(d) => { addEvent(d); setAddFor(null); }} />}
      {dayOpen && (
        <Modal sm onClose={() => setDayOpen(null)}>
          <div className="modal-head"><h2>Einträge am {new Date(dayOpen).toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" })}</h2><button className="icon-btn" onClick={() => setDayOpen(null)}><Icon n="close" /></button></div>
          <div className="modal-body stack" style={{ gap: 10 }}>
            {(evByDay[dayOpen] || []).map((ev) => (
              <div key={ev.id} className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none", borderLeft: "3px solid " + (ev.kind === "task" ? "var(--accent)" : "var(--st-done)") }}>
                <div className="row between"><strong>{ev.title}</strong><span className="tag">{ev.kind === "task" ? "Task" : "Termin"}</span></div>
                <small className="muted">Start: {new Date(ev.start).toLocaleString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr{ev.notes ? " · " + ev.notes : ""}</small>
                {ev.kind === "task" && <button className="btn soft sm" style={{ marginTop: 8, justifySelf: "start" }} onClick={() => { setDayOpen(null); ctx.openTask(ev.taskId); }}>Task öffnen</button>}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function AddEventModal({ day, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(day + "T09:00");
  const [notes, setNotes] = useState("");
  return (
    <Modal sm onClose={onClose}>
      <div className="modal-head"><h2>Termin eintragen</h2><button className="icon-btn" onClick={onClose}><Icon n="close" /></button></div>
      <div className="modal-body stack">
        <Field label="Titel" req><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></Field>
        <Field label="Start" req><input className="input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="Notiz"><textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn" disabled={!title.trim()} onClick={() => onSave({ title: title.trim(), start: new Date(start).toISOString(), notes })}>Speichern</button>
      </div>
    </Modal>
  );
}

window.CalendarView = CalendarView;
