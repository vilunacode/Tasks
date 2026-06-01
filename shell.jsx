/* shell.jsx — shared context + UI primitives + app chrome (window.UI, window.AppCtx) */
const AppCtx = React.createContext({});
window.AppCtx = AppCtx;

const { useState, useEffect, useRef, useContext, useMemo } = React;
const Icon = window.Icon;

/* ---------- primitives ---------- */
function Avatar({ id, size, title, inactiveOverride }) {
  const u = window.TM.userById(id);
  if (!u) return null;
  const color = window.TM.roleOf(u).color;
  const cls = "av" + (size ? " " + size : "") + (inactiveOverride ?? u.inactive ? " inactive" : "");
  return (
    <span className={cls} style={{ background: color, height: "26px" }} title={title || `${u.username} · ${window.TM.roleOf(u).label}`}>
      {u.initials}
    </span>
  );
}

function AvatarStack({ ids, max = 4, size }) {
  if (!ids || ids.length === 0) return <span className="muted" style={{ fontSize: 12.5 }}>Nicht zugewiesen</span>;
  const shown = ids.slice(0, max);
  const rest = ids.length - shown.length;
  return (
    <span className="av-stack">
      {shown.map((id) => <Avatar key={id} id={id} size={size} />)}
      {rest > 0 && <span className={"av" + (size ? " " + size : "")} style={{ background: "var(--surface-3)", color: "var(--muted)" }}>+{rest}</span>}
    </span>
  );
}

function StatusPill({ status }) {
  const map = { offen: "open", in_arbeit: "progress", geschlossen: "closed" };
  return <span className={"pill " + map[status]}>{window.TM.statusLabel(status)}</span>;
}

function Prio({ n }) {
  const v = Math.max(1, Math.min(5, n || 3));
  return <span className={"tcard-prio prio-" + v} title={"Priorität " + v}>{v}</span>;
}

function Tag({ icon, children }) {
  return <span className="tag">{icon && <Icon n={icon} style={{ width: 13, height: 13 }} />}{children}</span>;
}

function Field({ label, req, children, full, hint }) {
  return (
    <div className={"field" + (full ? " full" : "")}>
      {label && <label>{label} {req && <span className="req">*</span>}</label>}
      {children}
      {hint && <small className="warn-hint"><Icon n="flag" style={{ width: 12, height: 12 }} />{hint}</small>}
    </div>
  );
}

/* ---------- overlays ---------- */
function Modal({ children, onClose, sm }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal-card" + (sm ? " sm" : "")}>{children}</div>
    </div>
  );
}

function Sheet({ children, onClose }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onMouseDown={onClose} />
      <aside className="sheet" role="dialog">{children}</aside>
    </>
  );
}

/* ---------- toasts ---------- */
function Toaster({ toasts }) {
  return (
    <div className="toast-wrap">
      {toasts.map((t) =>
        <div className="toast" key={t.id}><Icon n="check" />{t.msg}</div>
      )}
    </div>
  );
}

/* ---------- sidebar rail ---------- */
function Rail({ collapsed }) {
  const ctx = useContext(AppCtx);
  const { route, setRoute, currentUser } = ctx;
  const isAdmin = window.TM.roleOf(currentUser).isAdmin;
  const pingUnread = ctx.tasks.filter((t) => t.ping === "unread").length;
  const closedCount = ctx.tasks.filter((t) => t.status === "geschlossen").length;

  const main = [
    { id: "dashboard", label: "Dashboard", ic: "board" },
    { id: "overview", label: "Übersicht", ic: "grid" },
    { id: "calendar", label: "Kalender", ic: "calendar" },
  ];

  const admin = [
    { id: "users", label: "Benutzer", ic: "users" },
    { id: "archive", label: "Archiv", ic: "archive", count: closedCount },
    { id: "settings", label: "Einstellungen", ic: "settings" },
  ];

  const NavItem = ({ item }) =>
    <button className={"nav-item" + (route === item.id ? " active" : "")} onClick={() => setRoute(item.id)} title={item.label}>
      <Icon n={item.ic} className="nav-ic" />
      <span>{item.label}</span>
      {item.count > 0 && <span className="nav-count">{item.count}</span>}
    </button>;

  return (
    <nav className="rail">
      <div className="rail-brand">
        <div className="brand-mark">TS</div>
        <div className="brand-text"><b>Ticket-System</b><span>vilunacode</span></div>
      </div>

      <div className="rail-section">Arbeit</div>
      {main.map((i) => <NavItem key={i.id} item={i} />)}
      <button className={"nav-item" + (route === "pings" ? " active" : "")} onClick={() => setRoute("pings")} title="Pings">
        <Icon n="bell" className="nav-ic" />
        <span>Pings</span>
        {pingUnread > 0 && <span className="nav-count alert">{pingUnread}</span>}
      </button>

      {isAdmin && <><div className="rail-section">Verwaltung</div>{admin.map((i) => <NavItem key={i.id} item={i} />)}</>}

      <div className="rail-spacer" />
      <div className="railuser">
        <Avatar id={currentUser.id} size="sm" />
        <div className="railuser-meta">
          <b>{currentUser.username}</b>
          <span>{window.TM.roleOf(currentUser).label}</span>
        </div>
      </div>
    </nav>
  );
}

/* ---------- top bar ---------- */
const TITLES = {
  dashboard: ["Dashboard", "Aufgabenverwaltung"],
  overview: ["Live-Übersicht", "Automatisch aktualisiertes Status-Board"],
  calendar: ["Kalender", "Termine & Fälligkeiten"],
  pings: ["Pings", "Erwähnungen, die dich betreffen"],
  users: ["Benutzerverwaltung", "Team, Rollen & Rechte"],
  archive: ["Archiv", "Geschlossene Tasks & Protokoll"],
  settings: ["Einstellungen", "Konto & Systemkonfiguration"],
};

function Topbar() {
  const ctx = useContext(AppCtx);
  const [t, sub] = TITLES[ctx.route] || ["", ""];
  const pingUnread = ctx.tasks.filter((x) => x.ping === "unread").length;
  return (
    <header className="topbar">
      <button className="rail-toggle" onClick={ctx.toggleRail} title="Navigation ein-/ausklappen"><Icon n="menu" /></button>
      <div className="topbar-titles">
        <h1>{t}</h1>
        <div className="sub">{sub}</div>
      </div>
      <div className="topbar-spacer" />
      <div className="searchbox">
        <Icon n="search" style={{ width: 16, height: 16 }} />
        <input placeholder="Tasks durchsuchen…" />
        <kbd>⌘K</kbd>
      </div>
      <button className="icon-btn" title="Pings" onClick={() => ctx.setRoute("pings")}>
        <Icon n="bell" />
        {pingUnread > 0 && <span className="dot-badge">{pingUnread}</span>}
      </button>
      <button className="icon-btn" title={ctx.theme === "dark" ? "Light-Mode" : "Dark-Mode"} onClick={ctx.toggleTheme}>
        <Icon n={ctx.theme === "dark" ? "sun" : "moon"} />
      </button>
      {ctx.route === "dashboard" &&
        <button className="btn" onClick={() => ctx.setCreateOpen(true)}><Icon n="plus" />Task erstellen</button>
      }
      <button className="avatar-btn" onClick={ctx.logout} title="Abmelden">
        <Avatar id={ctx.currentUser.id} size="sm" />
        <Icon n="logout" style={{ width: 15, height: 15, color: "var(--muted)" }} />
      </button>
    </header>
  );
}

window.UI = { Avatar, AvatarStack, StatusPill, Prio, Tag, Field, Modal, Sheet, Toaster, Rail, Topbar };
