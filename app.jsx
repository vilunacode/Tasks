/* app.jsx — root: state, actions, routing, theme + tweaks (mounts to #root) */
const { useState, useEffect, useCallback } = React;
const AppCtx = window.AppCtx;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "primaryColor": "#0d9488",
  "density": "normal",
  "dark": false
}/*EDITMODE-END*/;

function clone(x) { return JSON.parse(JSON.stringify(x)); }

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [loggedIn, setLoggedIn] = useState(true);
  const [route, setRoute] = useState("dashboard");
  const [tasks, setTasks] = useState(() => clone(window.TM.TASKS));
  const [archivedTasks, setArchivedTasks] = useState(() => clone(window.TM.ARCHIVED));
  const [retentionDays, setRetentionDaysState] = useState(window.TM.SETTINGS.retentionDays || 7);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [railOpen, setRailOpen] = useState(false);

  const currentUser = window.TM.userById(window.TM.CURRENT_USER_ID);
  const theme = t.dark ? "dark" : "light";

  // apply theme / density / accent to <html>
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme;
    r.dataset.density = t.density || "normal";
    r.style.setProperty("--accent", t.primaryColor || "#fc5f5f");
  }, [theme, t.density, t.primaryColor]);

  const toast = useCallback((msg) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts, { id, msg }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 2400);
  }, []);

  // ---- task actions ----
  const moveTask = useCallback((id, status, reason) => {
    setTasks((ts) => ts.map((x) => x.id === id ? { ...x, status, closeReason: status === "geschlossen" ? (reason || x.closeReason || "Ohne Angabe") : x.closeReason } : x));
    toast(status === "geschlossen" ? "Task geschlossen" : "Status: " + window.TM.statusLabel(status));
  }, [toast]);

  const assignUser = useCallback((taskId, userId) => {
    setTasks((ts) => ts.map((x) => {
      if (x.id !== taskId || x.assignees.includes(userId)) return x;
      return { ...x, assignees: [...x.assignees, userId] };
    }));
    const u = window.TM.userById(userId);
    if (u) toast(u.username + " zugewiesen");
  }, [toast]);

  const removeAssignee = useCallback((taskId, userId) => {
    setTasks((ts) => ts.map((x) => x.id === taskId ? { ...x, assignees: x.assignees.filter((a) => a !== userId) } : x));
  }, []);

  const setPing = useCallback((id, state) => {
    setTasks((ts) => ts.map((x) => x.id === id ? { ...x, ping: state } : x));
    toast(state === "read" ? "Als gelesen markiert" : "Als ungelesen markiert");
  }, [toast]);

  const addComment = useCallback((id, { text, mentions }) => {
    setTasks((ts) => ts.map((x) => x.id === id ? { ...x, comments: [...x.comments, { id: Date.now(), userId: currentUser.id, text, mentions, at: new Date().toISOString() }] } : x));
  }, [currentUser.id]);

  const createTask = useCallback((f) => {
    setTasks((ts) => [{ ...f, id: Math.floor(250 + Math.random() * 700), status: "offen", createdBy: currentUser.id, createdAt: new Date().toISOString(), ping: "none", comments: [], closeReason: "" }, ...ts]);
  }, [currentUser.id]);

  const updateTask = useCallback((id, patch) => {
    setTasks((ts) => ts.map((x) => x.id === id ? { ...x, ...patch } : x));
  }, []);

  const removeTask = useCallback((id) => setTasks((ts) => ts.filter((x) => x.id !== id)), []);

  // Archiving keeps all data — within the retention window the task stays fully visible and restorable.
  const archiveTask = useCallback((id) => {
    setTasks((ts) => {
      const task = ts.find((x) => x.id === id);
      if (task) setArchivedTasks((a) => a.some((z) => z.id === id) ? a : [...a, { ...clone(task), archivedAt: new Date().toISOString() }]);
      return ts.filter((x) => x.id !== id);
    });
    toast("Archiviert");
  }, [toast]);

  const unarchiveTask = useCallback((id) => {
    setArchivedTasks((a) => {
      const task = a.find((x) => x.id === id);
      if (!task || task.personalPurged || window.TM.isExpired(task.archivedAt)) { toast("Frist abgelaufen – nicht mehr möglich"); return a; }
      setTasks((ts) => ts.some((z) => z.id === id) ? ts : [{ ...task, archivedAt: undefined }, ...ts]);
      return a.filter((x) => x.id !== id);
    });
    setSelectedTaskId(null);
    toast("Wiederhergestellt");
  }, [toast]);

  const deleteArchivedTask = useCallback((id) => {
    setArchivedTasks((a) => a.filter((x) => x.id !== id));
    setSelectedTaskId(null);
    toast("Endgültig gelöscht");
  }, [toast]);

  const setRetentionDays = useCallback((n) => {
    const v = window.TM.setRetentionDays(n);
    setRetentionDaysState(v);
  }, []);

  // After the retention window personal data is permanently deleted — assignees,
  // contacts, creator and comment authors — while title, description, close reason and
  // comment text remain readable. The task can no longer be restored.
  useEffect(() => {
    const purge = () => setArchivedTasks((a) => {
      let changed = false;
      const next = a.map((t) => {
        if (!t.personalPurged && window.TM.isExpired(t.archivedAt)) {
          changed = true;
          return {
            ...t,
            assignees: [], contacts: [], contactCustom: "", createdBy: null,
            comments: (t.comments || []).map((c) => ({ id: c.id, text: c.text, at: c.at })),
            personalPurged: true, purgedAt: new Date().toISOString(),
          };
        }
        return t;
      });
      return changed ? next : a;
    });
    purge();
    const iv = setInterval(purge, 60000);
    return () => clearInterval(iv);
  }, [retentionDays]);

  const demoCounter = React.useRef(0);
  const spawnDemoTask = useCallback(() => {
    const samples = [
      { title: "WLAN im EG fällt sporadisch aus", category: "netzwerk", room: "EG.12 Besprechung", priority: 4 },
      { title: "Neuer Mitarbeiter braucht Zugang", category: "zugang", room: "OG.10 Leitung", priority: 3 },
      { title: "Tastatur an EG.01 defekt", category: "hardware", room: "EG.01 Empfang", priority: 2 },
    ];
    const s = samples[demoCounter.current % samples.length]; demoCounter.current++;
    const id = Math.floor(800 + Math.random() * 199);
    setTasks((ts) => [{ ...s, id, status: "offen", description: "Automatisch eingegangene Meldung.", assignees: [], contacts: [], contactCustom: "", due: null, createdBy: 4, createdAt: new Date().toISOString(), ping: "unread", comments: [] }, ...ts]);
    return id;
  }, []);

  const openTask = useCallback((id) => setSelectedTaskId(id), []);
  const closeTask = useCallback(() => setSelectedTaskId(null), []);
  const toggleTheme = useCallback(() => setTweak("dark", !t.dark), [t.dark, setTweak]);
  const setDensity = useCallback((d) => setTweak("density", d), [setTweak]);

  const ctx = {
    route, setRoute, tasks, currentUser, theme, toggleTheme,
    primaryColor: t.primaryColor || "#0d9488",
    setAccentColor: (v) => setTweak("primaryColor", v),
    density: t.density || "normal", setDensity,
    moveTask, assignUser, removeAssignee, setPing, addComment, createTask, updateTask, removeTask, spawnDemoTask,
    archivedTasks, archiveTask, unarchiveTask, deleteArchivedTask,
    retentionDays, setRetentionDays,
    openTask, closeTask, selectedTaskId,
    createOpen, setCreateOpen, toast,
    toggleRail: () => { setRailCollapsed((v) => !v); setRailOpen((v) => !v); },
    logout: () => { setSelectedTaskId(null); setLoggedIn(false); },
  };

  if (!loggedIn) {
    return (
      <>
        <window.Login onLogin={() => { setLoggedIn(true); setRoute("dashboard"); }} theme={theme} toggleTheme={toggleTheme} />
        <TweaksUI t={t} setTweak={setTweak} />
      </>
    );
  }

  let page = null;
  switch (route) {
    case "dashboard": page = <window.Dashboard />; break;
    case "pings": page = <window.Dashboard pingMode />; break;
    case "overview": page = <window.Overview />; break;
    case "calendar": page = <window.CalendarView />; break;
    case "users": page = <window.UsersPage />; break;
    case "archive": page = <window.ArchivePage />; break;
    case "settings": page = <window.SettingsPage />; break;
    default: page = <window.Dashboard />;
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className={"app" + (railCollapsed ? " rail-collapsed" : "") + (railOpen ? " rail-open" : "")}>
        <window.UI.Rail collapsed={railCollapsed} />
        <main className="main">
          <window.UI.Topbar />
          <div className="content">{page}</div>
        </main>
      </div>
      {selectedTaskId != null && <window.TaskSheet taskId={selectedTaskId} />}
      {createOpen && <window.CreateTask />}
      <window.UI.Toaster toasts={toasts} />
      <TweaksUI t={t} setTweak={setTweak} />
    </AppCtx.Provider>
  );
}

function TweaksUI({ t, setTweak }) {
  return (
    <TweaksPanel>
      <TweakSection label="Marke" />
      <TweakColor label="Akzentfarbe" value={t.primaryColor}
        options={["#0d9488", "#fc5f5f", "#4f6bed", "#e0743a", "#7a5af0"]}
        onChange={(v) => setTweak("primaryColor", v)} />
      <TweakSection label="Darstellung" />
      <TweakToggle label="Dark Mode" value={t.dark} onChange={(v) => setTweak("dark", v)} />
      <TweakRadio label="Dichte" value={t.density} options={["kompakt", "normal", "komfortabel"]}
        onChange={(v) => setTweak("density", v)} />
    </TweaksPanel>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
