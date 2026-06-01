/* taskdetail.jsx — slide-over detail + comment thread + create modal (window.TaskSheet, window.CreateTask) */
const { useState, useEffect, useRef, useContext } = React;
const Icon = window.Icon;
const { Avatar, AvatarStack, StatusPill, Prio, Tag, Field, Modal, Sheet } = window.UI;
const AppCtx = window.AppCtx;

const fmtFull = (iso) => iso ? new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " Uhr" : "—";
const fmtRel = (iso) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "gerade eben";
  if (mins < 60) return `vor ${mins} Min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `vor ${h} Std`;
  return `vor ${Math.round(h / 24)} Tg`;
};

function TaskSheet({ taskId }) {
  const ctx = useContext(AppCtx);
  const task = ctx.tasks.find((t) => t.id === taskId) || (ctx.archivedTasks || []).find((t) => t.id === taskId);
  const isArchived = !ctx.tasks.some((t) => t.id === taskId);
  const expired = isArchived && (task && (task.personalPurged || window.TM.isExpired(task.archivedAt)));
  const [editing, setEditing] = useState(false);
  if (!task) return null;
  const closed = task.status === "geschlossen" || isArchived;

  return (
    <Sheet onClose={ctx.closeTask}>
      <div className="sheet-head">
        <span className="id-chip" style={{ fontSize: 13 }}>#{task.id}</span>
        <StatusPill status={task.status} />
        {isArchived && <span className="chip" style={{ height: 24, pointerEvents: "none" }}><Icon n="archive" style={{ width: 13, height: 13 }} />Archiviert</span>}
        <div className="grow" />
        {!closed && <button className="icon-btn" title={editing ? "Ansicht" : "Bearbeiten"} onClick={() => setEditing((v) => !v)}><Icon n={editing ? "eye" : "edit"} /></button>}
        <button className="icon-btn" onClick={ctx.closeTask}><Icon n="close" /></button>
      </div>
      <div className="sheet-body">
        {expired ? <ArchivedView task={task} /> : (editing && !closed ? <EditForm task={task} onDone={() => setEditing(false)} /> : <ViewBlock task={task} />)}
        <div className="divide" />
        <Comments task={task} anon={expired} />
      </div>
      {!closed && (
        <div className="sheet-foot">
          <StatusSwitcher task={task} />
        </div>
      )}
    </Sheet>
  );
}

function ArchivedView({ task }) {
  const expired = window.TM.isExpired(task.archivedAt);
  return (
    <>
      <div>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.25 }}>{task.title}</h2>
      </div>
      <div className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none" }}>
        <small className="field-label" style={{ color: "var(--muted)" }}>Beschreibung</small>
        <p style={{ margin: "6px 0 0", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{task.description}</p>
      </div>
      {task.closeReason && (
        <div className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none" }}>
          <small className="field-label" style={{ color: "var(--muted)" }}>Schließungsgrund</small>
          <p style={{ margin: "6px 0 0", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{task.closeReason}</p>
        </div>
      )}
      <div className="row" style={{ gap: 8, alignItems: "center", color: "var(--muted)", fontSize: 12.5 }}>
        <Icon n={expired ? "trash" : "archive"} style={{ width: 14, height: 14 }} />
        {expired
          ? "Personenbezogene Daten wurden nach Ablauf der Frist endgültig gelöscht. Die übrigen Angaben bleiben einsehbar."
          : "Archiviert · personenbezogene Angaben sind ausgeblendet."}
      </div>
    </>
  );
}

function ViewBlock({ task }) {
  const due = task.due ? new Date(task.due) : null;
  const creator = window.TM.userById(task.createdBy);
  return (
    <>
      <div>
        <div className="row" style={{ gap: 10, marginBottom: 10 }}>
          <Prio n={task.priority} />
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.25 }}>{task.title}</h2>
        </div>
        <div className="tcard-tags">
          <Tag icon="tag">{window.TM.catLabel(task.category)}</Tag>
          {task.room && <Tag icon="pin">{task.room}</Tag>}
        </div>
      </div>
      <div className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none" }}>
        <small className="field-label" style={{ color: "var(--muted)" }}>Beschreibung</small>
        <p style={{ margin: "6px 0 0", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{task.description}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Meta label="Fällig bis" value={due ? fmtFull(task.due) : "—"} />
        <Meta label="Priorität" value={"Stufe " + (task.priority || 3)} />
        <Meta label="Erstellt von" value={creator ? creator.username : "—"} />
        <Meta label="Erstellt am" value={fmtFull(task.createdAt)} />
        {task.contacts.length > 0 || task.contactCustom ? (
          <div className="full" style={{ gridColumn: "1 / -1" }}>
            <small className="field-label" style={{ color: "var(--muted)" }}>Ansprechpartner</small>
            <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
              {task.contacts.map((id) => <Avatar key={id} id={id} size="sm" />)}
              {task.contactCustom && <CustomContact name={task.contactCustom} />}
            </div>
          </div>
        ) : null}
        {task.closeReason && <div style={{ gridColumn: "1 / -1" }}><Meta label="Schließungsgrund" value={task.closeReason} /></div>}
      </div>
      <div>
        <small className="field-label" style={{ color: "var(--muted)" }}>Bearbeiter</small>
        <div style={{ marginTop: 7 }}><AvatarStack ids={task.assignees} max={6} /></div>
      </div>
    </>
  );
}

function CustomContact({ name }) {
  const initials = (name || "").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return (
    <span className="contact-ext" title={`${name} · externer Ansprechpartner`}>
      <span className="av sm" style={{ background: "var(--muted)", height: "22px", width: "22px", flexBasis: "22px", fontSize: "9px", border: "none" }}>{initials}</span>
      {name}
    </span>
  );
}

function Meta({ label, value }) {
  return (
    <div className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none", padding: "10px 12px" }}>
      <small className="field-label" style={{ color: "var(--muted)", fontSize: 11.5 }}>{label}</small>
      <div style={{ fontWeight: 600, marginTop: 3, fontSize: 13.5 }}>{value}</div>
    </div>
  );
}

function EditForm({ task, onDone }) {
  const ctx = useContext(AppCtx);
  const [f, setF] = useState({ contacts: [], contactCustom: "", ...task });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggleAssignee = (id) => set("assignees", f.assignees.includes(id) ? f.assignees.filter((x) => x !== id) : [...f.assignees, id]);
  const toggleContact = (id) => set("contacts", f.contacts.includes(id) ? f.contacts.filter((x) => x !== id) : [...f.contacts, id]);
  const activeUsers = window.TM.USERS.filter((u) => !u.inactive);

  return (
    <div className="stack">
      <Field label="Titel" req><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
      <Field label="Beschreibung" req hint="Bitte keine personenbezogenen Daten angeben.">
        <textarea className="textarea" value={f.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <div className="form-grid">
        <Field label="Kategorie" req>
          <select className="select" value={f.category} onChange={(e) => set("category", e.target.value)}>
            {window.TM.CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Priorität" req>
          <select className="select" value={f.priority} onChange={(e) => set("priority", +e.target.value)}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Stufe {n}</option>)}
          </select>
        </Field>
        <Field label="Raum">
          <select className="select" value={f.room} onChange={(e) => set("room", e.target.value)}>
            <option value="">—</option>
            {window.TM.FLOORS.flatMap((fl) => fl.rooms).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="Fällig am">
          <input className="input" type="datetime-local" value={f.due ? f.due.slice(0, 16) : ""} onChange={(e) => set("due", e.target.value ? new Date(e.target.value).toISOString() : null)} />
        </Field>
      </div>
      <Field label="Bearbeiter">
        <div className="row wrap" style={{ gap: 7 }}>
          {activeUsers.map((u) => (
            <button key={u.id} className={"chip" + (f.assignees.includes(u.id) ? " active" : "")} style={{ height: 30 }} onClick={() => toggleAssignee(u.id)}>
              {u.initials}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Ansprechpartner" hint="Aus dem Team wählen oder unten manuell eintragen.">
        <div className="row wrap" style={{ gap: 7 }}>
          {activeUsers.map((u) => (
            <button key={u.id} className={"chip" + (f.contacts.includes(u.id) ? " active" : "")} style={{ height: 30 }} onClick={() => toggleContact(u.id)}>
              {u.initials}
            </button>
          ))}
        </div>
        <input className="input" style={{ marginTop: 8 }} value={f.contactCustom} onChange={(e) => set("contactCustom", e.target.value)} placeholder="Nicht im Team? Name oder Abteilung eintragen…" />
      </Field>
      <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
        <button className="btn ghost" onClick={onDone}>Abbrechen</button>
        <button className="btn" onClick={() => { ctx.updateTask(task.id, f); onDone(); ctx.toast("Änderungen gespeichert"); }}><Icon n="check" />Speichern</button>
      </div>
    </div>
  );
}

function StatusSwitcher({ task }) {
  const ctx = useContext(AppCtx);
  const [closeOpen, setCloseOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <>
      <span className="muted" style={{ fontSize: 13, alignSelf: "center", marginRight: "auto" }}>Status ändern:</span>
      {task.status !== "offen" && <button className="btn ghost sm" onClick={() => ctx.moveTask(task.id, "offen")}>Offen</button>}
      {task.status !== "in_arbeit" && <button className="btn soft sm" onClick={() => ctx.moveTask(task.id, "in_arbeit")}>In Bearbeitung</button>}
      <button className="btn sm" onClick={() => setCloseOpen(true)}>Schließen</button>
      {closeOpen && (
        <Modal sm onClose={() => setCloseOpen(false)}>
          <div className="modal-head"><h2>Task schließen</h2><button className="icon-btn" onClick={() => setCloseOpen(false)}><Icon n="close" /></button></div>
          <div className="modal-body"><Field label="Begründung" req><textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus /></Field></div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setCloseOpen(false)}>Abbrechen</button>
            <button className="btn danger" disabled={!reason.trim()} onClick={() => { ctx.moveTask(task.id, "geschlossen", reason.trim()); setCloseOpen(false); }}>Schließen</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Comments({ task, anon }) {
  const ctx = useContext(AppCtx);
  const [text, setText] = useState("");
  const [mentions, setMentions] = useState([]);
  const [pickOpen, setPickOpen] = useState(false);
  const closed = task.status === "geschlossen" || anon;

  const send = () => {
    if (!text.trim()) return;
    ctx.addComment(task.id, { text: text.trim(), mentions });
    setText(""); setMentions([]);
    ctx.toast("Kommentar gesendet");
  };

  return (
    <div>
      <h3 className="section-title" style={{ marginBottom: 12 }}>Kommentare <span className="muted mono" style={{ fontSize: 13 }}>{task.comments.length}</span></h3>
      {!closed && (
        <div className="card card-pad" style={{ background: "var(--surface-2)", boxShadow: "none", marginBottom: 14 }}>
          <textarea className="textarea" style={{ minHeight: 70 }} placeholder="Kommentar schreiben…" value={text} onChange={(e) => setText(e.target.value)} />
          {mentions.length > 0 && (
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              {mentions.map((id) => <span key={id} className="chip active" style={{ height: 26 }} onClick={() => setMentions(mentions.filter((x) => x !== id))}>@{window.TM.userById(id).initials} ×</span>)}
            </div>
          )}
          {pickOpen && (
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              {window.TM.USERS.filter((u) => !u.inactive).map((u) => (
                <button key={u.id} className={"chip" + (mentions.includes(u.id) ? " active" : "")} style={{ height: 28 }}
                  onClick={() => setMentions((m) => m.includes(u.id) ? m : [...m, u.id])}>{u.initials}</button>
              ))}
            </div>
          )}
          <div className="row" style={{ gap: 8, marginTop: 10, justifyContent: "flex-end" }}>
            <button className="btn soft sm" onClick={() => setPickOpen((v) => !v)}><Icon n="at" style={{ width: 14, height: 14 }} />Markieren</button>
            <button className="btn sm" onClick={send} disabled={!text.trim()}>Senden</button>
          </div>
        </div>
      )}
      <div className="stack" style={{ gap: 10 }}>
        {task.comments.length === 0 && <p className="muted" style={{ fontSize: 13 }}>Noch keine Kommentare.</p>}
        {task.comments.map((c) => {
          const u = window.TM.userById(c.userId);
          return (
            <div className="comment" key={c.id}>
              <div className="comment-head">
                {anon ? (
                  <>
                    <span className="av sm" style={{ background: "var(--muted)", border: "none" }} aria-hidden="true"></span>
                    <div className="grow"><b style={{ fontSize: 13.5, color: "var(--muted)" }}>Anonymisiert</b></div>
                  </>
                ) : (
                  <>
                    <Avatar id={c.userId} size="sm" />
                    <div className="grow"><b style={{ fontSize: 13.5 }}>{u ? u.username : "—"}</b></div>
                  </>
                )}
                <small className="muted">{fmtRel(c.at)}</small>
              </div>
              <div className="comment-body">{c.text}</div>
              {!anon && c.mentions && c.mentions.length > 0 && (
                <div className="row wrap" style={{ gap: 5 }}>
                  {c.mentions.map((id) => <Avatar key={id} id={id} size="sm" />)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- create task modal ---------- */
function CreateTask() {
  const ctx = useContext(AppCtx);
  const blank = { title: "", description: "", category: "", priority: 3, room: "", assignees: [], contacts: [], contactCustom: "", due: null };
  const [f, setF] = useState(blank);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggle = (key, id) => set(key, f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id]);
  const valid = f.title.trim() && f.category && f.description.trim();
  const activeUsers = window.TM.USERS.filter((u) => !u.inactive);

  const submit = () => { ctx.createTask(f); ctx.setCreateOpen(false); ctx.toast("Task angelegt"); };

  return (
    <Modal onClose={() => ctx.setCreateOpen(false)}>
      <div className="modal-head"><h2>Neue Task erstellen</h2><button className="icon-btn" onClick={() => ctx.setCreateOpen(false)}><Icon n="close" /></button></div>
      <div className="modal-body">
        <div className="form-grid">
          <Field label="Titel" req full><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Kurz & prägnant" autoFocus /></Field>
          <Field label="Beschreibung" req full hint="Bitte keine personenbezogenen Daten angeben.">
            <textarea className="textarea" value={f.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <Field label="Kategorie" req>
            <select className="select" value={f.category} onChange={(e) => set("category", e.target.value)}>
              <option value="" disabled>Bitte wählen</option>
              {window.TM.CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Priorität" req>
            <select className="select" value={f.priority} onChange={(e) => set("priority", +e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Stufe {n}</option>)}
            </select>
          </Field>
          <Field label="Raum">
            <select className="select" value={f.room} onChange={(e) => set("room", e.target.value)}>
              <option value="">—</option>
              {window.TM.FLOORS.flatMap((fl) => fl.rooms).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Fällig am">
            <input className="input" type="datetime-local" value={f.due ? f.due.slice(0, 16) : ""} onChange={(e) => set("due", e.target.value ? new Date(e.target.value).toISOString() : null)} />
          </Field>
          <Field label="Bearbeiter" full>
            <div className="row wrap" style={{ gap: 7 }}>
              {activeUsers.map((u) => <button key={u.id} className={"chip" + (f.assignees.includes(u.id) ? " active" : "")} style={{ height: 30 }} onClick={() => toggle("assignees", u.id)}>{u.initials}</button>)}
            </div>
          </Field>
          <Field label="Ansprechpartner" full hint="Aus dem Team wählen oder unten manuell eintragen.">
            <div className="row wrap" style={{ gap: 7 }}>
              {activeUsers.map((u) => <button key={u.id} className={"chip" + (f.contacts.includes(u.id) ? " active" : "")} style={{ height: 30 }} onClick={() => toggle("contacts", u.id)}>{u.initials}</button>)}
            </div>
            <input className="input" style={{ marginTop: 8 }} value={f.contactCustom} onChange={(e) => set("contactCustom", e.target.value)} placeholder="Nicht im Team? Name oder Abteilung eintragen…" />
          </Field>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={() => ctx.setCreateOpen(false)}>Abbrechen</button>
        <button className="btn" disabled={!valid} onClick={submit}><Icon n="plus" />Task anlegen</button>
      </div>
    </Modal>
  );
}

window.TaskSheet = TaskSheet;
window.CreateTask = CreateTask;
