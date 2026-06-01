/* dashboard.jsx — kanban board, team drag-assign, filters (window.Dashboard) */
const { useState, useEffect, useContext, useMemo, useRef } = React;
const Icon = window.Icon;
const { Avatar, AvatarStack, StatusPill, Prio, Tag, Field, Modal } = window.UI;
const AppCtx = window.AppCtx;

function Dashboard({ pingMode }) {
  const ctx = useContext(AppCtx);
  const { tasks, currentUser } = ctx;
  const me = currentUser.id;

  const [filter, setFilter] = useState(pingMode ? "pings" : "all");
  const [pingTab, setPingTab] = useState("unread");
  const [dragTask, setDragTask] = useState(null);
  const [dragMember, setDragMember] = useState(null);
  const [dropCol, setDropCol] = useState(null);
  const [dropCard, setDropCard] = useState(null);
  const [closeFor, setCloseFor] = useState(null);
  const [dragAssignee, setDragAssignee] = useState(null);
  const [zoneOver, setZoneOver] = useState(false);
  const [hover, setHover] = useState(null);
  const hoverTimer = useRef(null);
  const anyDrag = dragTask != null || dragMember != null || dragAssignee != null;

  const showHover = (task, el) => { clearTimeout(hoverTimer.current); const r = el.getBoundingClientRect(); hoverTimer.current = setTimeout(() => setHover({ task, rect: r }), 380); };
  const hideHover = () => { clearTimeout(hoverTimer.current); setHover(null); };

  useEffect(() => { setFilter(pingMode ? "pings" : "all"); }, [pingMode]);

  const visible = useMemo(() => tasks.filter((t) => {
    if (filter === "mine") return t.assignees.includes(me);
    if (filter === "pings") return t.ping === pingTab;
    return true;
  }), [tasks, filter, pingTab, me]);

  const pingUnread = tasks.filter((t) => t.ping === "unread").length;
  const grouped = window.TM.STATUSES.map((s) => ({ status: s, items: visible.filter((t) => t.status === s) }));

  const colMeta = {
    offen: { dot: "var(--st-open)", label: "Offen" },
    in_arbeit: { dot: "var(--st-progress)", label: "In Bearbeitung" },
    geschlossen: { dot: "var(--st-done)", label: "Geschlossen" },
  };

  /* drop a task into a column */
  function onColDrop(status) {
    setDropCol(null);
    if (!dragTask) return;
    const task = tasks.find((t) => t.id === dragTask);
    setDragTask(null);
    if (!task || task.status === status) return;
    if (status === "geschlossen") { setCloseFor(task.id); return; }
    ctx.moveTask(task.id, status);
  }

  /* drop a member onto a card */
  function onCardDrop(taskId) {
    setDropCard(null);
    if (dragMember == null) return;
    const mid = dragMember; setDragMember(null);
    ctx.assignUser(taskId, mid);
  }

  return (
    <div>
      {/* filter bar */}
      <div className="row between wrap" style={{ marginBottom: 18, gap: 12 }}>
        <div className="stack" style={{ gap: 8 }}>
          <div className="row wrap" style={{ gap: 8 }}>
            <button className={"chip" + (filter === "all" ? " active" : "")} onClick={() => setFilter("all")}>Alle Tasks <span className="cc">{tasks.length}</span></button>
            <button className={"chip" + (filter === "mine" ? " active" : "")} onClick={() => setFilter("mine")}>Meine Tasks <span className="cc">{tasks.filter((t) => t.assignees.includes(me)).length}</span></button>
            <button className={"chip" + (filter === "pings" ? " active" : "")} onClick={() => setFilter("pings")}>
              <Icon n="bell" style={{ width: 14, height: 14 }} />Pings {pingUnread > 0 && <span className="cc alert">{pingUnread}</span>}
            </button>
          </div>
          {filter === "pings" && (
            <div className="row" style={{ gap: 8 }}>
              <button className={"chip" + (pingTab === "unread" ? " active" : "")} onClick={() => setPingTab("unread")}>Ungelesen</button>
              <button className={"chip" + (pingTab === "read" ? " active" : "")} onClick={() => setPingTab("read")}>Gelesen</button>
            </div>
          )}
        </div>
      </div>

      {/* board + team */}
      <div className="dash-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 244px", gap: 18, alignItems: "start" }}>
        <div className="board">
          {grouped.map(({ status, items }) => (
            <section
              key={status}
              className={"col" + (dropCol === status ? " drop" : "")}
              onDragOver={(e) => { if (dragTask) { e.preventDefault(); setDropCol(status); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropCol(null); }}
              onDrop={() => onColDrop(status)}
            >
              <div className="col-head">
                <span className="col-dot" style={{ background: colMeta[status].dot }} />
                <h3>{colMeta[status].label}</h3>
                <span className="ct">{items.length}</span>
              </div>
              <div className="col-list">
                {items.length === 0 && <div className="col-empty">Keine Tasks</div>}
                {items.map((t) => (
                  <TaskCard
                    key={t.id} task={t}
                    canDrag={status !== "geschlossen"}
                    isDropTarget={dropCard === t.id}
                    dragMember={dragMember}
                    onDragStart={() => { hideHover(); setDragTask(t.id); }}
                    onDragEnd={() => { setDragTask(null); setDropCol(null); }}
                    onCardDragOver={(e) => { if (dragMember != null && status !== "geschlossen") { e.preventDefault(); setDropCard(t.id); } }}
                    onCardDragLeave={() => setDropCard(null)}
                    onCardDrop={() => onCardDrop(t.id)}
                    onOpen={() => ctx.openTask(t.id)}
                    onPingToggle={() => ctx.setPing(t.id, pingTab === "unread" ? "read" : "unread")}
                    pingTab={filter === "pings" ? pingTab : null}
                    onAssigneeDragStart={(id) => { hideHover(); setDragAssignee({ taskId: t.id, userId: id }); }}
                    onAssigneeDragEnd={() => { setDragAssignee(null); setZoneOver(false); }}
                    onHoverStart={(el) => { if (!anyDrag) showHover(t, el); }}
                    onHoverEnd={hideHover}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>

        <TeamPanel dragMember={dragMember} setDragMember={setDragMember} />
      </div>

      {closeFor != null && (
        <CloseTaskModal
          onCancel={() => setCloseFor(null)}
          onConfirm={(reason) => { ctx.moveTask(closeFor, "geschlossen", reason); setCloseFor(null); }}
        />
      )}

      {dragAssignee && (
        <div className={"assignee-remove-zone" + (zoneOver ? " over" : "")}
          onDragOver={(e) => { e.preventDefault(); setZoneOver(true); }}
          onDragLeave={() => setZoneOver(false)}
          onDrop={(e) => { e.preventDefault(); ctx.removeAssignee(dragAssignee.taskId, dragAssignee.userId); const u = window.TM.userById(dragAssignee.userId); if (u) ctx.toast(u.username + " entfernt"); setDragAssignee(null); setZoneOver(false); }}>
          <Icon n="trash" style={{ width: 18, height: 18 }} />
          Bearbeiter hier ablegen, um ihn zu entfernen
        </div>
      )}

      {hover && !anyDrag && <HoverCard task={hover.task} rect={hover.rect} />}
    </div>
  );
}

function TaskCard({ task, canDrag, onDragStart, onDragEnd, onOpen, isDropTarget, dragMember, onCardDragOver, onCardDragLeave, onCardDrop, onPingToggle, pingTab, onAssigneeDragStart, onAssigneeDragEnd, onHoverStart, onHoverEnd }) {
  const me = window.TM.CURRENT_USER_ID;
  const mine = task.assignees.includes(me);
  const due = task.due ? new Date(task.due) : null;
  const dueToday = due && new Date(due).toDateString() === new Date().toDateString();
  const overdue = due && due < new Date() && task.status !== "geschlossen";
  const fmtDue = due ? due.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + " · " + due.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <article
      className={"tcard" + (mine ? " mine" : "") + (isDropTarget ? " assign-target" : "")}
      draggable={canDrag}
      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; onDragStart(); e.currentTarget.classList.add("dragging"); }}
      onDragEnd={(e) => { e.currentTarget.classList.remove("dragging"); onDragEnd(); }}
      onDragOver={onCardDragOver}
      onDragLeave={onCardDragLeave}
      onDrop={onCardDrop}
      onClick={(e) => { if (!e.target.closest("button") && !e.target.closest(".tcard-assignee")) onOpen(); }}
      onMouseEnter={(e) => onHoverStart(e.currentTarget)}
      onMouseLeave={onHoverEnd}
      onMouseDown={onHoverEnd}
    >
      <div className="tcard-top">
        <Prio n={task.priority} />
        <div className="tcard-title">{task.title}</div>
        <span className="id-chip">#{task.id}</span>
      </div>
      <div className="tcard-tags">
        <Tag icon="tag">{window.TM.catLabel(task.category)}</Tag>
        {task.room && <Tag icon="pin">{task.room.split(" ")[0]}</Tag>}
        {fmtDue && <span className={"due-chip" + (dueToday || overdue ? " today" : "")}><Icon n="clock" style={{ width: 12, height: 12 }} />{dueToday ? "Heute" : fmtDue}</span>}
      </div>
      {pingTab && (
        <button className="btn soft sm" onClick={onPingToggle} style={{ justifySelf: "start" }}>
          {pingTab === "unread" ? "Als gelesen markieren" : "Als ungelesen markieren"}
        </button>
      )}
      <div className="tcard-foot">
        <div className="tcard-assignees">
          {task.assignees.length === 0
            ? <span className="muted" style={{ fontSize: 12.5 }}>Nicht zugewiesen</span>
            : task.assignees.map((id) => (
                <span key={id} className="tcard-assignee"
                  draggable={canDrag}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "remove-assignee"); onAssigneeDragStart(id); }}
                  onDragEnd={(e) => { e.stopPropagation(); onAssigneeDragEnd(); }}
                  title={canDrag ? "Wegziehen, um als Bearbeiter zu entfernen" : undefined}>
                  <Avatar id={id} size="sm" />
                </span>
              ))}
        </div>
        <span className="muted" style={{ fontSize: 11.5, display: "flex", alignItems: "center", gap: 4 }}>
          {task.comments.length > 0 && <><Icon n="msg" style={{ width: 13, height: 13 }} />{task.comments.length}</>}
        </span>
      </div>
    </article>
  );
}

function HoverCard({ task, rect }) {
  const due = task.due ? new Date(task.due) : null;
  const fmtDue = due ? due.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" }) + " · " + due.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr" : null;
  const width = 290, estH = 250;
  let left = rect.right + 12;
  if (left + width > window.innerWidth - 8) left = rect.left - width - 12;
  if (left < 8) left = 8;
  let top = Math.max(8, Math.min(rect.top, window.innerHeight - estH - 8));
  return (
    <div className="tcard-hovercard" style={{ left, top, width }}>
      <div className="row" style={{ gap: 8, marginBottom: 9, alignItems: "center" }}>
        <Prio n={task.priority} />
        <StatusPill status={task.status} />
        <span className="id-chip" style={{ marginLeft: "auto" }}>#{task.id}</span>
      </div>
      <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3, marginBottom: 8 }}>{task.title}</div>
      {task.description && <p style={{ margin: "0 0 11px", fontSize: 12.5, lineHeight: 1.5, color: "var(--text-2)", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{task.description}</p>}
      <div className="hovercard-meta">
        <span><Icon n="tag" />{window.TM.catLabel(task.category)}</span>
        {task.room && <span><Icon n="pin" />{task.room}</span>}
        {fmtDue && <span><Icon n="clock" />{fmtDue}</span>}
        <span><Icon n="msg" />{task.comments.length + (task.comments.length === 1 ? " Kommentar" : " Kommentare")}</span>
      </div>
      <div className="row" style={{ gap: 8, marginTop: 11, alignItems: "center", borderTop: "1px solid var(--line)", paddingTop: 10 }}>
        <span className="muted" style={{ fontSize: 12 }}>Bearbeiter</span>
        <div style={{ marginLeft: "auto" }}>{task.assignees.length ? <AvatarStack ids={task.assignees} size="sm" /> : <span className="muted" style={{ fontSize: 12 }}>Nicht zugewiesen</span>}</div>
      </div>
    </div>
  );
}

function TeamPanel({ dragMember, setDragMember }) {
  const ctx = useContext(AppCtx);
  const users = window.TM.USERS;
  const groups = [
    { key: "regular", label: "Mitarbeiter", list: users.filter((u) => u.type === "regular" && !u.inactive) },
    { key: "trainee", label: "Trainingsmitarbeiter", list: users.filter((u) => u.type === "trainee" && !u.inactive) },
    { key: "inactive", label: "Inaktiv", list: users.filter((u) => u.inactive) },
  ];
  const score = (id) => ctx.tasks.filter((t) => t.status !== "geschlossen" && t.assignees.includes(id)).length;

  return (
    <aside className="card card-pad dash-team" style={{ position: "sticky", top: 84 }}>
      <div className="row between" style={{ marginBottom: 4 }}>
        <h3 className="section-title">Das Team</h3>
        <Icon n="users" style={{ width: 16, height: 16, color: "var(--muted)" }} />
      </div>
      <div className="team-hint"><Icon n="arrowR" style={{ width: 13, height: 13 }} />Auf eine Karte ziehen zum Zuweisen</div>
      <div className="team-panel">
        {groups.map((g) => g.list.length > 0 && (
          <React.Fragment key={g.key}>
            <div className="team-group-label">{g.label}</div>
            {g.list.map((u) => (
              <div
                key={u.id}
                className={"team-row" + (u.inactive ? " inactive" : "") + (dragMember === u.id ? " dragging" : "")}
                draggable={!u.inactive}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = "copy"; setDragMember(u.id); }}
                onDragEnd={() => setDragMember(null)}
                title={u.inactive ? "Inaktiv – nicht zuweisbar" : "Ziehen, um zuzuweisen"}
              >
                <Avatar id={u.id} size="sm" />
                <span className="tr-name">{u.username}</span>
                <span className="tr-score" title="Offene Tasks">{score(u.id)}</span>
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </aside>
  );
}

function CloseTaskModal({ onCancel, onConfirm }) {
  const [reason, setReason] = useState("");
  return (
    <Modal onClose={onCancel}>
      <div className="modal-head"><h2>Task schließen</h2><button className="icon-btn" onClick={onCancel}><Icon n="close" /></button></div>
      <div className="modal-body stack">
        <p className="muted" style={{ margin: 0 }}>Bist du sicher? Eine geschlossene Task lässt sich nur von Admins wieder öffnen.</p>
        <Field label="Begründung" req hint="Bitte keine personenbezogenen Daten angeben.">
          <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Wie wurde die Task gelöst?" autoFocus />
        </Field>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onCancel}>Abbrechen</button>
        <button className="btn danger" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>Task schließen</button>
      </div>
    </Modal>
  );
}

window.Dashboard = Dashboard;
