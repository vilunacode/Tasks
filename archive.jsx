/* archive.jsx — closed tasks, archived, activity log (window.ArchivePage) */
const { useState, useContext } = React;
const Icon = window.Icon;
const { Avatar, AvatarStack, Prio, Modal } = window.UI;
const AppCtx = window.AppCtx;

const LOG_COLORS = {
  task_created: "#22c55e", task_edited: "#94a3b8", status_changed: "#3b82f6", task_closed: "#f97316",
  task_reopened: "#eab308", task_archived: "#8b5cf6", task_unarchived: "#a78bfa", task_deleted: "#ef4444",
  comment_added: "#06b6d4",
};

function ArchivePage() {
  const ctx = useContext(AppCtx);
  const [tab, setTab] = useState("closed");
  const [confirmDel, setConfirmDel] = useState(null);
  const [confirmClearLog, setConfirmClearLog] = useState(false);
  const within7 = (e) => Date.now() - new Date(e.at).getTime() <= ctx.retentionDays * 86400000;
  const [log, setLog] = useState(() => {
    window.TM.LOG = window.TM.LOG.filter(within7);
    return window.TM.LOG;
  });
  React.useEffect(() => {
    const prune = () => { window.TM.LOG = window.TM.LOG.filter((e) => Date.now() - new Date(e.at).getTime() <= ctx.retentionDays * 86400000); setLog(window.TM.LOG.slice()); };
    prune();
    const iv = setInterval(prune, 60000);
    return () => clearInterval(iv);
  }, [ctx.retentionDays]);
  const archived = ctx.archivedTasks;
  const dayWord = ctx.retentionDays === 1 ? "Tag" : "Tage";
  const closed = ctx.tasks.filter((t) => t.status === "geschlossen");
  const fmtRel = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 60000); if (m < 60) return `vor ${m} Min`; const h = Math.round(m / 60); if (h < 24) return `vor ${h} Std`; return `vor ${Math.round(h / 24)} Tg`; };

  const TaskMini = ({ t, actions, anon, badge }) => (
    <article className="tcard" style={{ cursor: "pointer" }} onClick={(e) => { if (!e.target.closest("button")) ctx.openTask(t.id); }}>
      <div className="tcard-top"><Prio n={t.priority} /><div className="tcard-title">{t.title}</div><span className="id-chip">#{t.id}</span></div>
      <div className="tcard-tags"><span className="tag">{window.TM.catLabel(t.category)}</span>{t.room && <span className="tag"><Icon n="pin" style={{ width: 12, height: 12 }} />{t.room.split(" ")[0]}</span>}{badge}</div>
      {t.closeReason && <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>{t.closeReason}</p>}
      <div className="tcard-foot">{anon ? <span className="muted" style={{ fontSize: 11.5 }}>Anonymisiert</span> : <AvatarStack ids={t.assignees} size="sm" />}<div className="row" style={{ gap: 6 }}>{actions}</div></div>
    </article>
  );

  return (
    <div>
      <div className="row wrap" style={{ gap: 8, marginBottom: 18 }}>
        <button className={"chip" + (tab === "closed" ? " active" : "")} onClick={() => setTab("closed")}>Geschlossen <span className="cc">{closed.length}</span></button>
        <button className={"chip" + (tab === "archived" ? " active" : "")} onClick={() => setTab("archived")}>Archiviert <span className="cc">{archived.length}</span></button>
        <button className={"chip" + (tab === "log" ? " active" : "")} onClick={() => setTab("log")}>Protokoll</button>
      </div>

      {tab === "closed" && (
        closed.length === 0 ? <div className="empty-state">Keine geschlossenen Tasks.</div> :
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {closed.map((t) => <TaskMini key={t.id} t={t} actions={<>
            <button className="btn soft sm" onClick={() => { ctx.moveTask(t.id, "offen"); ctx.toast("Task zurückgesendet"); }}>Zurücksenden</button>
            <button className="btn sm" onClick={() => { ctx.archiveTask(t.id); }}>Archivieren</button>
            <button className="icon-btn sm danger-hover" title="Endgültig löschen" onClick={() => setConfirmDel(t)}><Icon n="trash" style={{ width: 15, height: 15 }} /></button>
          </>} />)}
        </div>
      )}

      {tab === "archived" && (
        archived.length === 0 ? <div className="empty-state">Noch keine archivierten Tasks.</div> :
        <>
          <div className="row" style={{ gap: 8, alignItems: "flex-start", marginBottom: 14, color: "var(--muted)", fontSize: 12.5 }}>
            <Icon n="clock" style={{ width: 14, height: 14, flex: "0 0 auto", marginTop: 2 }} />
            <span>Archivierte Tasks lassen sich {ctx.retentionDays} {dayWord} lang wiederherstellen.<br />Danach werden nur die personenbezogenen Daten gelöscht – Titel, Beschreibung und Verlauf bleiben einsehbar.</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {archived.map((t) => {
              const expired = window.TM.isExpired(t.archivedAt);
              const left = window.TM.archiveDaysLeft(t.archivedAt);
              return <TaskMini key={t.id} t={t} anon={expired}
                badge={expired
                  ? <span className="due-chip" style={{ background: "var(--surface-2)", color: "var(--muted)" }}><Icon n="trash" style={{ width: 12, height: 12 }} />Daten gelöscht</span>
                  : <span className="due-chip"><Icon n="clock" style={{ width: 12, height: 12 }} />{left === 1 ? "Noch 1 Tag" : `Noch ${left} Tage`}</span>}
                actions={<>
                  {expired
                    ? <span className="muted" style={{ fontSize: 12 }}>Nicht wiederherstellbar</span>
                    : <button className="btn soft sm" onClick={() => { ctx.unarchiveTask(t.id); }}>Wiederherstellen</button>}
                  <button className="icon-btn sm danger-hover" title="Endgültig löschen" onClick={() => setConfirmDel(t)}><Icon n="trash" style={{ width: 15, height: 15 }} /></button>
                </>}
              />;
            })}
          </div>
        </>
      )}

      {tab === "log" && (
        <div className="stack" style={{ gap: 14 }}>
          <div className="row between" style={{ gap: 12, alignItems: "flex-start" }}>
            <div className="row" style={{ gap: 8, alignItems: "flex-start", color: "var(--muted)", fontSize: 12.5 }}>
              <Icon n="clock" style={{ width: 14, height: 14, flex: "0 0 auto", marginTop: 2 }} />
              <span>Das Protokoll bewahrt Einträge {ctx.retentionDays} {dayWord} auf. Ältere Einträge werden automatisch endgültig gelöscht.</span>
            </div>
            <button className="btn soft sm danger-hover" style={{ flex: "0 0 auto" }} disabled={log.length === 0} onClick={() => setConfirmClearLog(true)}><Icon n="trash" style={{ width: 14, height: 14 }} />Protokoll leeren</button>
          </div>
          <div className="card" style={{ overflow: "hidden" }}>
            <table className="tbl">
              <thead><tr><th>Zeitpunkt</th><th>Benutzer</th><th>Aktion</th><th>Task</th></tr></thead>
              <tbody>
                {log.length === 0 && <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: "22px 0" }}>Keine Einträge in den letzten {ctx.retentionDays} {ctx.retentionDays === 1 ? "Tag" : "Tagen"}.</td></tr>}
                {log.map((e, i) => (
                  <tr key={i}>
                    <td className="muted mono" style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>{fmtRel(e.at)}</td>
                    <td><b style={{ fontWeight: 600 }}>{e.actor}</b></td>
                    <td><span className="log-dot" style={{ background: LOG_COLORS[e.type] || "#94a3b8" }} />{e.details}</td>
                    <td><a style={{ color: "var(--accent-strong)", fontWeight: 600, cursor: "pointer", textDecoration: "none" }} onClick={() => ctx.openTask(e.taskId)}>{e.taskTitle}</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {confirmDel && (
        <Modal sm onClose={() => setConfirmDel(null)}>
          <div className="modal-head"><h2>Endgültig löschen</h2><button className="icon-btn" onClick={() => setConfirmDel(null)}><Icon n="close" /></button></div>
          <div className="modal-body stack">
            <p className="muted" style={{ margin: 0 }}>Die Task <b style={{ color: "var(--text)" }}>{confirmDel.title || "#" + confirmDel.id}</b> wird unwiderruflich gelöscht. Inhalt und Verlauf lassen sich danach nicht mehr aufrufen.</p>
          </div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setConfirmDel(null)}>Abbrechen</button>
            <button className="btn danger" onClick={() => { if (archived.some((x) => x.id === confirmDel.id)) ctx.deleteArchivedTask(confirmDel.id); else { ctx.removeTask(confirmDel.id); ctx.closeTask(); ctx.toast("Endgültig gelöscht"); } setConfirmDel(null); }}><Icon n="trash" style={{ width: 15, height: 15 }} />Endgültig löschen</button>
          </div>
        </Modal>
      )}
      {confirmClearLog && (
        <Modal sm onClose={() => setConfirmClearLog(false)}>
          <div className="modal-head"><h2>Protokoll leeren</h2><button className="icon-btn" onClick={() => setConfirmClearLog(false)}><Icon n="close" /></button></div>
          <div className="modal-body stack">
            <p className="muted" style={{ margin: 0 }}>Alle <b style={{ color: "var(--text)" }}>{log.length}</b> Protokolleinträge werden unwiderruflich gelöscht. Dieser Vorgang lässt sich nicht rückgängig machen.</p>
          </div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setConfirmClearLog(false)}>Abbrechen</button>
            <button className="btn danger" onClick={() => { window.TM.LOG = []; setLog([]); setConfirmClearLog(false); ctx.toast("Protokoll geleert"); }}><Icon n="trash" style={{ width: 15, height: 15 }} />Endgültig leeren</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

window.ArchivePage = ArchivePage;
