/* admin.jsx — user management, roles, settings (window.UsersPage, window.SettingsPage) */
const { useState, useContext } = React;
const ACCENT_SWATCHES = ["#0d9488", "#fc5f5f", "#4f6bed", "#e0743a", "#7a5af0", "#22c55e", "#db2777", "#0ea5e9"];
const Icon = window.Icon;
const { Avatar, Field, Modal } = window.UI;
const AppCtx = window.AppCtx;

const TYPE_LABELS = { regular: "Mitarbeiter/in", trainee: "Trainingsmitarbeiter/in", intern: "Praktikant/in" };

function UsersPage() {
  const ctx = useContext(AppCtx);
  const [users, setUsers] = useState(window.TM.USERS);
  const [roles, setRoles] = useState(window.TM.ROLES);
  const [addOpen, setAddOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const grouped = [
    { key: "regular", label: "Mitarbeiter/in", list: users.filter((u) => u.type === "regular" && !u.inactive) },
    { key: "trainee", label: "Trainingsmitarbeiter/in", list: users.filter((u) => u.type === "trainee" && !u.inactive) },
    { key: "intern", label: "Praktikant/in", list: users.filter((u) => u.type === "intern" && !u.inactive) },
    { key: "inactive", label: "Inaktiv", list: users.filter((u) => u.inactive) },
  ];

  const toggleInactive = (id) => setUsers((us) => us.map((u) => u.id === id ? { ...u, inactive: !u.inactive } : u));

  const saveRole = (role, isNew) => { setRoles((rs) => ({ ...rs, [role.key]: role })); ctx.toast(isNew ? "Rolle erstellt" : "Rolle aktualisiert"); };
  const deleteRole = (key) => {
    const affected = users.filter((u) => u.role === key).length;
    setUsers((us) => us.map((u) => u.role === key ? { ...u, role: "user" } : u));
    setRoles((rs) => { const n = { ...rs }; delete n[key]; return n; });
    ctx.toast(affected > 0 ? `Rolle gelöscht · ${affected} Benutzer auf „Benutzer" gesetzt` : "Rolle gelöscht");
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="card card-pad row between">
        <div><h2 className="section-title">Vorhandene Benutzer</h2><span className="muted" style={{ fontSize: 13 }}>{users.length} Konten · {users.filter((u) => !u.inactive).length} aktiv</span></div>
        <button className="btn" onClick={() => setAddOpen(true)}><Icon n="plus" />Benutzer hinzufügen</button>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table className="tbl">
          <thead><tr><th>Name</th><th>Kürzel</th><th>Typ</th><th>Rolle</th><th>Status</th><th style={{ textAlign: "right" }}>Aktion</th></tr></thead>
          <tbody>
            {grouped.map((g) => g.list.length > 0 &&
              <React.Fragment key={g.key}>
                <tr className="group"><td colSpan={6}><span>{g.label}</span></td></tr>
                {g.list.map((u) => {
                  const r = roles[u.role];
                  return (
                    <tr key={u.id} className={u.inactive ? "inactive" : ""}>
                      <td><b style={{ fontWeight: 600 }}>{u.username}</b></td>
                      <td><Avatar id={u.id} size="sm" /></td>
                      <td className="muted">{TYPE_LABELS[u.type] || "Mitarbeiter/in"}</td>
                      <td><span className="row" style={{ gap: 7 }}><span style={{ width: 9, height: 9, borderRadius: 99, background: r.color }} />{r.label}{r.isAdmin && <span className="tag">Admin</span>}</span></td>
                      <td>{u.inactive ? <span className="muted">Inaktiv</span> : <span style={{ color: "var(--st-done)", fontWeight: 600 }}>Aktiv</span>}</td>
                      <td style={{ textAlign: "right" }}>
                        <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                          <button className="btn soft sm" onClick={() => toggleInactive(u.id)}>{u.inactive ? "Aktivieren" : "Inaktiv"}</button>
                          {u.id !== ctx.currentUser.id ? <button className="btn icon sm ghost" title="Bearbeiten" onClick={() => setEditUser(u)}><Icon n="edit" style={{ width: 14, height: 14 }} /></button> : <span className="muted" style={{ fontSize: 12 }}>Du</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            )}
          </tbody>
        </table>
      </div>

      <RolesCard roles={roles} onSaveRole={saveRole} onDelete={deleteRole} />

      {addOpen && <AddUserModal roles={roles} onClose={() => setAddOpen(false)} onSave={(u) => { setUsers((us) => [...us, u]); setAddOpen(false); ctx.toast("Benutzer angelegt"); }} />}
      {editUser && <EditUserModal user={editUser} roles={roles} onClose={() => setEditUser(null)} onSave={(patch) => { setUsers((us) => us.map((u) => u.id === editUser.id ? { ...u, ...patch } : u)); setEditUser(null); ctx.toast("Benutzer aktualisiert"); }} />}
    </div>
  );
}

function RolesCard({ roles, onSaveRole, onDelete }) {
  const roleList = Object.values(roles);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const isSystem = (key) => key === "admin" || key === "user";

  return (
    <div className="card card-pad">
      <div className="row between" style={{ marginBottom: 12 }}>
        <h2 className="section-title">Rollen</h2>
        <button className="btn soft sm" onClick={() => setModal({ role: null })}><Icon n="plus" style={{ width: 14, height: 14 }} />Rolle erstellen</button>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {roleList.map((r) =>
          <div key={r.key} className="row between" style={{ padding: "10px 12px", border: "1px solid var(--line)", borderRadius: "var(--r-md)" }}>
            <div className="row" style={{ gap: 11 }}>
              <span className="av sm" style={{ background: r.color }}>{r.label.slice(0, 2).toUpperCase()}</span>
              <div><b style={{ fontSize: 14 }}>{r.label}</b><div className="muted" style={{ fontSize: 12 }}>{r.isAdmin ? "Mit Adminrechten" : "Standardrechte"}</div></div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className="row" style={{ gap: 6 }}><span style={{ width: 22, height: 22, borderRadius: 6, background: r.color, border: "1px solid var(--line)" }} /><span className="mono muted" style={{ fontSize: 12 }}>{r.color}</span></span>
              {isSystem(r.key) && <span className="tag">System</span>}
              <button className="icon-btn sm" title="Rolle bearbeiten" onClick={() => setModal({ role: r })}><Icon n="edit" style={{ width: 15, height: 15 }} /></button>
              {!isSystem(r.key) && <button className="icon-btn sm danger-hover" title="Rolle entfernen" onClick={() => setConfirmDel(r)}><Icon n="trash" style={{ width: 15, height: 15 }} /></button>}
            </div>
          </div>
        )}
      </div>

      {modal && <RoleModal role={modal.role} existing={roles} onClose={() => setModal(null)} onSave={(role) => { onSaveRole(role, !modal.role); setModal(null); }} />}
      {confirmDel && (
        <Modal sm onClose={() => setConfirmDel(null)}>
          <div className="modal-head"><h2>Rolle entfernen</h2><button className="icon-btn" onClick={() => setConfirmDel(null)}><Icon n="close" /></button></div>
          <div className="modal-body stack">
            <p className="muted" style={{ margin: 0 }}>Die Rolle <b style={{ color: "var(--text)" }}>{confirmDel.label}</b> wird gelöscht. Benutzer mit dieser Rolle werden automatisch der Rolle <b style={{ color: "var(--text)" }}>Benutzer</b> zugewiesen.</p>
          </div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setConfirmDel(null)}>Abbrechen</button>
            <button className="btn danger" onClick={() => { onDelete(confirmDel.key); setConfirmDel(null); }}><Icon n="trash" style={{ width: 15, height: 15 }} />Entfernen</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function AddUserModal({ onClose, onSave, roles }) {
  const [f, setF] = useState({ username: "", initials: "", role: "user", type: "regular", invisible: false });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const valid = f.username.trim() && f.initials.trim().length === 3;
  return (
    <Modal onClose={onClose}>
      <div className="modal-head"><h2>Benutzer hinzufügen</h2><button className="icon-btn" onClick={onClose}><Icon n="close" /></button></div>
      <div className="modal-body">
        <div className="form-grid">
          <Field label="Benutzername" req><input className="input" value={f.username} onChange={(e) => set("username", e.target.value)} autoFocus /></Field>
          <Field label="Kürzel (3 Zeichen)" req><input className="input mono" maxLength={3} value={f.initials} onChange={(e) => set("initials", e.target.value.toUpperCase())} placeholder="ABC" /></Field>
          <Field label="Passwort" req><input className="input" type="password" defaultValue="" /></Field>
          <Field label="Passwort bestätigen" req><input className="input" type="password" defaultValue="" /></Field>
          <Field label="Rolle" req>
            <select className="select" value={f.role} onChange={(e) => set("role", e.target.value)}>
              {Object.values(roles).map((r) => <option key={r.key} value={r.key}>{r.label}{r.isAdmin ? " (Admin)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Art des Mitarbeiters">
            <select className="select" value={f.type} onChange={(e) => set("type", e.target.value)}>
              <option value="regular">Mitarbeiter/in</option>
              <option value="trainee">Trainingsmitarbeiter/in</option>
              <option value="intern">Praktikant/in</option>
            </select>
          </Field>
          <label className="row full" style={{ gap: 9, gridColumn: "1 / -1", cursor: "pointer", fontSize: 14 }}>
            <input type="checkbox" checked={f.invisible} onChange={(e) => set("invisible", e.target.checked)} />
            Im Dashboard ausblenden
          </label>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn" disabled={!valid} onClick={() => onSave({ id: Date.now(), username: f.username.trim(), initials: f.initials, role: f.role, type: f.type, inactive: false })}>Hinzufügen</button>
      </div>
    </Modal>
  );
}

function EditUserModal({ user, roles, onClose, onSave }) {
  const [f, setF] = useState({ username: user.username, initials: user.initials, role: user.role, type: user.type || "regular", inactive: !!user.inactive, resetPw: "" });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const valid = f.username.trim() && f.initials.trim().length === 3;
  return (
    <Modal onClose={onClose}>
      <div className="modal-head">
        <div className="row" style={{ gap: 11 }}>
          <Avatar id={user.id} size="sm" />
          <h2>Benutzer bearbeiten</h2>
        </div>
        <button className="icon-btn" onClick={onClose}><Icon n="close" /></button>
      </div>
      <div className="modal-body">
        <div className="form-grid">
          <Field label="Benutzername" req><input className="input" value={f.username} onChange={(e) => set("username", e.target.value)} autoFocus /></Field>
          <Field label="Kürzel (3 Zeichen)" req><input className="input mono" maxLength={3} value={f.initials} onChange={(e) => set("initials", e.target.value.toUpperCase())} /></Field>
          <Field label="Rolle" req>
            <select className="select" value={f.role} onChange={(e) => set("role", e.target.value)}>
              {Object.values(roles).map((r) => <option key={r.key} value={r.key}>{r.label}{r.isAdmin ? " (Admin)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Art des Mitarbeiters">
            <select className="select" value={f.type} onChange={(e) => set("type", e.target.value)}>
              <option value="regular">Mitarbeiter/in</option>
              <option value="trainee">Trainingsmitarbeiter/in</option>
              <option value="intern">Praktikant/in</option>
            </select>
          </Field>
          <Field label="Passwort zurücksetzen" hint="Leer lassen, um es unverändert zu lassen." full>
            <input className="input" type="password" value={f.resetPw} onChange={(e) => set("resetPw", e.target.value)} placeholder="Neues Passwort" />
          </Field>
          <label className="row full" style={{ gap: 9, gridColumn: "1 / -1", cursor: "pointer", fontSize: 14 }}>
            <input type="checkbox" checked={f.inactive} onChange={(e) => set("inactive", e.target.checked)} />
            Konto deaktivieren
          </label>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn" disabled={!valid} onClick={() => onSave({ username: f.username.trim(), initials: f.initials, role: f.role, type: f.type, inactive: f.inactive })}><Icon n="check" />Speichern</button>
      </div>
    </Modal>
  );
}

const ROLE_SWATCHES = ["#fc5f5f", "#4f6bed", "#0d9488", "#e0743a", "#7a5af0", "#d4a017", "#db2777", "#0ea5e9"];

function RoleModal({ role, existing, onClose, onSave }) {
  const editing = !!role;
  const isSystem = editing && (role.key === "admin" || role.key === "user");
  const [f, setF] = useState(editing
    ? { label: role.label, isAdmin: role.isAdmin, color: role.color }
    : { label: "", isAdmin: false, color: ROLE_SWATCHES[1] });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const key = editing ? role.key : f.label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const dupe = !editing && key && existing[key];
  const valid = f.label.trim() && (editing || (key && !dupe));
  const custom = !ROLE_SWATCHES.includes(f.color);
  return (
    <Modal onClose={onClose}>
      <div className="modal-head"><h2>{editing ? "Rolle bearbeiten" : "Rolle erstellen"}</h2><button className="icon-btn" onClick={onClose}><Icon n="close" /></button></div>
      <div className="modal-body">
        <div className="stack" style={{ gap: 16 }}>
          <Field label="Rollenname" req hint={dupe ? "Diese Rolle existiert bereits." : (isSystem ? "Systemrolle – Adminrechte sind festgelegt." : undefined)}>
            <input className="input" value={f.label} onChange={(e) => set("label", e.target.value)} placeholder="z. B. Werkstudent" autoFocus />
          </Field>
          <Field label="Farbe">
            <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
              {ROLE_SWATCHES.map((c) => (
                <button key={c} onClick={() => set("color", c)} title={c}
                  style={{ width: 30, height: 30, borderRadius: 8, background: c, cursor: "pointer",
                    border: f.color === c ? "2px solid var(--text)" : "2px solid transparent",
                    boxShadow: f.color === c ? "0 0 0 2px var(--surface), 0 0 0 4px " + c : "none" }} />
              ))}
              <label title="Eigene Farbe" style={{ position: "relative", width: 30, height: 30, borderRadius: 8, cursor: "pointer", display: "grid", placeItems: "center", overflow: "hidden",
                background: custom ? f.color : "var(--surface-2)",
                border: custom ? "2px solid var(--text)" : "2px dashed var(--line-strong)",
                boxShadow: custom ? "0 0 0 2px var(--surface), 0 0 0 4px " + f.color : "none" }}>
                <input type="color" value={f.color} onChange={(e) => set("color", e.target.value)} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
                {!custom && <Icon n="plus" style={{ width: 15, height: 15, color: "var(--muted)" }} />}
              </label>
              <span className="mono muted" style={{ fontSize: 12, marginLeft: 2 }}>{f.color}</span>
            </div>
          </Field>
          <div className="card card-pad row between" style={{ background: "var(--surface-2)", boxShadow: "none", padding: "12px 14px" }}>
            <div className="row" style={{ gap: 11 }}>
              <span className="av sm" style={{ background: f.color }}>{(f.label.trim() || "NR").slice(0, 2).toUpperCase()}</span>
              <div><b style={{ fontSize: 14 }}>{f.label.trim() || "Neue Rolle"}</b><div className="muted" style={{ fontSize: 12 }}>{f.isAdmin ? "Mit Adminrechten" : "Standardrechte"}</div></div>
            </div>
            <label className="row" style={{ gap: 9, cursor: isSystem ? "not-allowed" : "pointer", fontSize: 14, opacity: isSystem ? 0.55 : 1 }}>
              <input type="checkbox" checked={f.isAdmin} disabled={isSystem} onChange={(e) => set("isAdmin", e.target.checked)} />
              Adminrechte
            </label>
          </div>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Abbrechen</button>
        <button className="btn" disabled={!valid} onClick={() => onSave({ key, label: f.label.trim(), color: f.color, isAdmin: isSystem ? role.isAdmin : f.isAdmin })}><Icon n={editing ? "check" : "plus"} />{editing ? "Speichern" : "Rolle erstellen"}</button>
      </div>
    </Modal>
  );
}

/* ---------- settings ---------- */
function SettingsPage() {
  const ctx = useContext(AppCtx);
  const isAdmin = window.TM.roleOf(ctx.currentUser).isAdmin;
  const [s, setS] = useState(window.TM.SETTINGS);
  const [cats, setCats] = useState(window.TM.CATEGORIES);
  const [newCat, setNewCat] = useState("");
  const [retInput, setRetInput] = useState(ctx.retentionDays);
  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));

  return (
    <div className="content-narrow stack" style={{ gap: 18 }}>
      <div className="card card-pad">
        <h2 className="section-title" style={{ marginBottom: 4 }}>Darstellung</h2>
        <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>Persönliche Anzeige-Einstellungen.</p>
        <div className="row between" style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}>
          <div><b style={{ fontSize: 14 }}>Theme</b><div className="muted" style={{ fontSize: 12.5 }}>Hell oder dunkel</div></div>
          <div className="seg"><button className={ctx.theme === "light" ? "on" : ""} onClick={() => ctx.theme === "dark" && ctx.toggleTheme()}>Light</button><button className={ctx.theme === "dark" ? "on" : ""} onClick={() => ctx.theme === "light" && ctx.toggleTheme()}>Dark</button></div>
        </div>
        <div className="row between" style={{ padding: "10px 0", borderTop: "1px solid var(--line)", gap: 12, flexWrap: "wrap" }}>
          <div><b style={{ fontSize: 14 }}>Akzentfarbe</b><div className="muted" style={{ fontSize: 12.5 }}>Primärfarbe der Oberfläche</div></div>
          <div className="row" style={{ gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {ACCENT_SWATCHES.map((c) => {
              const active = ctx.primaryColor === c;
              return (
                <button key={c} title={c} onClick={() => ctx.setAccentColor(c)}
                  style={{ width: 26, height: 26, borderRadius: 7, background: c, cursor: "pointer", border: "none", padding: 0,
                    outline: active ? "2px solid var(--text)" : "none",
                    boxShadow: active ? "0 0 0 2px var(--surface), 0 0 0 4px " + c : "none" }} />
              );
            })}
            <label title="Eigene Farbe" style={{ position: "relative", width: 26, height: 26, borderRadius: 7, cursor: "pointer",
              display: "grid", placeItems: "center", overflow: "hidden",
              background: !ACCENT_SWATCHES.includes(ctx.primaryColor) ? ctx.primaryColor : "var(--surface-2)",
              border: !ACCENT_SWATCHES.includes(ctx.primaryColor) ? "2px solid var(--text)" : "2px dashed var(--line-strong)",
              boxShadow: !ACCENT_SWATCHES.includes(ctx.primaryColor) ? "0 0 0 2px var(--surface), 0 0 0 4px " + ctx.primaryColor : "none" }}>
              <input type="color" value={ctx.primaryColor} onChange={(e) => ctx.setAccentColor(e.target.value)}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
              {ACCENT_SWATCHES.includes(ctx.primaryColor) && <Icon n="plus" style={{ width: 13, height: 13, color: "var(--muted)" }} />}
            </label>
            <span className="mono muted" style={{ fontSize: 12 }}>{ctx.primaryColor}</span>
          </div>
        </div>
        <div className="row between" style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}>
          <div><b style={{ fontSize: 14 }}>Kartendichte</b><div className="muted" style={{ fontSize: 12.5 }}>Abstände im Board</div></div>
          <div className="seg">
            {["kompakt", "normal", "komfortabel"].map((d) => <button key={d} className={ctx.density === d ? "on" : ""} onClick={() => ctx.setDensity(d)}>{d[0].toUpperCase() + d.slice(1)}</button>)}
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <h2 className="section-title" style={{ marginBottom: 10 }}>Passwort ändern</h2>
        <div className="form-grid">
          <Field label="Aktuelles Passwort"><input className="input" type="password" /></Field>
          <div />
          <Field label="Neues Passwort"><input className="input" type="password" /></Field>
          <Field label="Bestätigen"><input className="input" type="password" /></Field>
        </div>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 14 }}><button className="btn" onClick={() => ctx.toast("Passwort gespeichert")}>Passwort speichern</button></div>
      </div>

      {isAdmin && <>
        <div className="card card-pad">
          <h2 className="section-title" style={{ marginBottom: 10 }}>Admin-Einstellungen</h2>
          <div className="form-grid">
            <Field label="Webseitenname" full><input className="input" value={s.siteName} onChange={(e) => set("siteName", e.target.value)} /></Field>
            <Field label="Highlight-Dauer neue Task (Sek.)"><input className="input" type="number" value={s.highlightSeconds} onChange={(e) => set("highlightSeconds", e.target.value)} /></Field>
            <Field label="Live-Refresh Intervall (Sek.)"><input className="input" type="number" value={s.refreshSeconds} onChange={(e) => set("refreshSeconds", e.target.value)} /></Field>
            <Field label="Aufbewahrungsfrist Archiv & Protokoll (Tage)" full hint="Gilt gemeinsam für die Wiederherstellung/Anonymisierung archivierter Tasks und das Protokoll.">
              <input className="input" type="number" min="1" max="365" value={retInput}
                onChange={(e) => { const v = e.target.value; setRetInput(v); if (v !== "" && +v >= 1) ctx.setRetentionDays(+v); }}
                onBlur={() => { const v = Math.max(1, Math.min(365, Math.round(+retInput || 7))); setRetInput(v); ctx.setRetentionDays(v); }} />
            </Field>
            <Field label="Ton bei neuer Task">
              <select className="select" value={s.tone} onChange={(e) => set("tone", e.target.value)}>
                {["classic", "soft", "alert", "none"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <label className="row" style={{ gap: 9, alignItems: "center", fontSize: 14, marginTop: 22 }}>
              <input type="checkbox" checked={s.calendarDisabled} onChange={(e) => set("calendarDisabled", e.target.checked)} />Kalender deaktivieren
            </label>
          </div>
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 14 }}><button className="btn" onClick={() => ctx.toast("Einstellungen gespeichert")}>Einstellungen speichern</button></div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title" style={{ marginBottom: 10 }}>Task-Kategorien</h2>
          <div className="row" style={{ gap: 10, marginBottom: 14 }}>
            <input className="input" placeholder="z. B. Drucker / Scanner" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <button className="btn soft" disabled={!newCat.trim()} onClick={() => { setCats((c) => [...c, { key: newCat.toLowerCase(), label: newCat.trim() }]); setNewCat(""); }}>Erstellen</button>
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            {cats.map((c) =>
              <span key={c.key} className="chip" style={{ cursor: "default" }}>{c.label}<button className="icon-btn" style={{ width: 20, height: 20, border: "none", background: "none" }} onClick={() => setCats((cs) => cs.filter((x) => x.key !== c.key))}><Icon n="close" style={{ width: 13, height: 13 }} /></button></span>
            )}
          </div>
        </div>
      </>}
    </div>
  );
}

window.UsersPage = UsersPage;
window.SettingsPage = SettingsPage;
