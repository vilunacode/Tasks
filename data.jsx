/* data.jsx — mock domain data + helpers (window.TM) */
(function () {
  // Roles (color drives avatar background)
  const ROLES = {
    admin:   { key: "admin",   label: "Administrator", color: "#fc5f5f", isAdmin: true },
    user:    { key: "user",    label: "Benutzer",      color: "#64748b", isAdmin: false },
    support: { key: "support", label: "Support",       color: "#0d9488", isAdmin: false },
    lead:    { key: "lead",    label: "Teamleitung",   color: "#7a5af0", isAdmin: true },
  };

  // Team members
  const USERS = [
    { id: 1, username: "Lena Vogt",     initials: "LVO", role: "admin",   type: "regular", inactive: false },
    { id: 2, username: "Max Brunner",   initials: "MBR", role: "support", type: "regular", inactive: false },
    { id: 3, username: "Aylin Demir",   initials: "ADE", role: "lead",    type: "regular", inactive: false },
    { id: 4, username: "Jonas Weiß",    initials: "JWE", role: "user",    type: "regular", inactive: false },
    { id: 5, username: "Sofia Klein",   initials: "SKL", role: "support", type: "regular", inactive: false },
    { id: 6, username: "Tim Hofer",     initials: "THO", role: "user",    type: "trainee", inactive: false },
    { id: 7, username: "Nora Pabst",    initials: "NPA", role: "user",    type: "trainee", inactive: false },
    { id: 8, username: "Ben Ostrowski", initials: "BOS", role: "user",    type: "regular", inactive: true  },
  ];

  const CURRENT_USER_ID = 1; // Lena (admin)

  const CATEGORIES = [
    { key: "hardware", label: "Hardware" },
    { key: "netzwerk", label: "Netzwerk" },
    { key: "software", label: "Software" },
    { key: "zugang",   label: "Zugang / Konto" },
    { key: "sonstige", label: "Sonstiges" },
  ];

  const FLOORS = [
    { id: 1, name: "EG", rooms: ["EG.01 Empfang", "EG.04 Lager", "EG.12 Besprechung"] },
    { id: 2, name: "BE", rooms: ["BE.21 Support", "BE.45 Großraum", "BE.50 Serverraum"] },
    { id: 3, name: "OG", rooms: ["OG.10 Leitung", "OG.18 Schulung"] },
  ];

  // date helpers relative to "today"
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = (offsetDays, h = 9, m = 0) => {
    const x = new Date(today); x.setDate(x.getDate() + offsetDays); x.setHours(h, m, 0, 0); return x.toISOString();
  };
  const ago = (mins) => new Date(Date.now() - mins * 60000).toISOString();

  let TID = 240;
  const nid = () => ++TID;

  const TASKS = [
    {
      id: nid(), title: "Drucker BE.45 reagiert nicht mehr", status: "offen", priority: 5,
      category: "hardware", room: "BE.45 Großraum", description: "Der Etagendrucker nimmt keine Aufträge mehr an, LED blinkt rot. Mehrere Kolleg:innen betroffen.",
      assignees: [2], contacts: [4], contactCustom: "", due: d(0, 16, 30), createdBy: 4, createdAt: ago(38), ping: "unread",
      comments: [
        { id: 1, userId: 4, text: "Neustart hat nichts gebracht.", at: ago(30), mentions: [2] },
        { id: 2, userId: 2, text: "Schaue ich mir gleich an, bin in 10 Min vor Ort.", at: ago(12), mentions: [] },
      ],
    },
    {
      id: nid(), title: "VPN-Zugang für neue Trainees einrichten", status: "offen", priority: 3,
      category: "zugang", room: "OG.18 Schulung", description: "Zwei neue Trainingsmitarbeiter brauchen VPN- und WLAN-Zugang zum Schulungsnetz.",
      assignees: [5], contacts: [3], contactCustom: "", due: d(2, 12, 0), createdBy: 3, createdAt: ago(120), ping: "none", comments: [],
    },
    {
      id: nid(), title: "Onboarding-Laptop für Nora vorbereiten", status: "offen", priority: 2,
      category: "hardware", room: "EG.04 Lager", description: "Laptop aufsetzen, Standardsoftware installieren, Konto verknüpfen.",
      assignees: [], contacts: [], contactCustom: "Personalabteilung", due: d(4, 10, 0), createdBy: 1, createdAt: ago(200), ping: "none", comments: [],
    },
    {
      id: nid(), title: "Switch im Serverraum tauscht Ports", status: "in_arbeit", priority: 4,
      category: "netzwerk", room: "BE.50 Serverraum", description: "Sporadische Verbindungsabbrüche an Ports 12–18. Vermutlich defekter Switch.",
      assignees: [2, 3], contacts: [1], contactCustom: "", due: d(1, 14, 0), createdBy: 1, createdAt: ago(420), ping: "unread",
      comments: [{ id: 3, userId: 3, text: "Ersatz-Switch ist bestellt, Lieferung morgen.", at: ago(90), mentions: [1] }],
    },
    {
      id: nid(), title: "Mailpostfach Vertrieb läuft über", status: "in_arbeit", priority: 3,
      category: "software", room: "OG.10 Leitung", description: "Speicherkontingent erschöpft, Archivierung einrichten.",
      assignees: [5], contacts: [], contactCustom: "", due: d(0, 11, 0), createdBy: 5, createdAt: ago(310), ping: "none", comments: [],
    },
    {
      id: nid(), title: "Monitor-Halterung Empfang montieren", status: "in_arbeit", priority: 1,
      category: "hardware", room: "EG.01 Empfang", description: "Zweiten Monitor an der Theke montieren.",
      assignees: [6], contacts: [4], contactCustom: "", due: null, createdBy: 4, createdAt: ago(260), ping: "none", comments: [],
    },
    {
      id: nid(), title: "Passwort-Reset Konto B. Ostrowski", status: "geschlossen", priority: 2,
      category: "zugang", room: "", description: "Konto entsperrt und Passwort zurückgesetzt.",
      assignees: [1], contacts: [], contactCustom: "", due: d(-2, 9, 0), createdBy: 1, createdAt: ago(900), ping: "none",
      closeReason: "Konto entsperrt, neues Passwort an Mitarbeiter übergeben.", comments: [],
    },
    {
      id: nid(), title: "Beamer Schulungsraum kalibrieren", status: "geschlossen", priority: 3,
      category: "hardware", room: "OG.18 Schulung", description: "Bild war verzogen, neu ausgerichtet und fokussiert.",
      assignees: [2], contacts: [3], contactCustom: "", due: d(-4, 13, 0), createdBy: 3, createdAt: ago(1500), ping: "none",
      closeReason: "Beamer neu kalibriert, Testbild geprüft.", comments: [],
    },
  ];

  // Archived + log
  const ARCHIVED = [
    { id: nid(), title: "Alt-Hardware EG.04 entsorgen", status: "geschlossen", priority: 1, category: "hardware", room: "EG.04 Lager", description: "Defekte Geräte fachgerecht entsorgt.", assignees: [2], contacts: [3], contactCustom: "Facility-Management", due: d(-30, 9, 0), createdBy: 1, createdAt: ago(40000), closeReason: "Entsorgung dokumentiert.", comments: [{ id: 1, userId: 2, text: "Abholung über zertifizierten Entsorger erledigt.", at: ago(41000), mentions: [] }], archivedAt: ago(2 * 24 * 60) },
    { id: nid(), title: "Defekte Dockingstation BE.21 ersetzt", status: "geschlossen", priority: 2, category: "hardware", room: "BE.21 Support", description: "Dockingstation am Support-Platz lieferte kein Bild mehr. Gerät getauscht und Funktion geprüft.", assignees: [], contacts: [], contactCustom: "", due: d(-20, 9, 0), createdBy: null, createdAt: ago(30000), closeReason: "Hardware getauscht, Funktionstest bestanden.", comments: [{ id: 1, text: "Ersatzgerät war auf Lager, Tausch in 10 Min erledigt.", at: ago(29000) }], archivedAt: ago(12 * 24 * 60), personalPurged: true },
  ];

  let retentionDays = 7;
  function setRetentionDays(n) { retentionDays = Math.max(1, Math.min(365, Math.round(Number(n) || 7))); return retentionDays; }
  function getRetentionDays() { return retentionDays; }
  function archiveDaysLeft(archivedAt) {
    if (!archivedAt) return retentionDays;
    const elapsed = (Date.now() - new Date(archivedAt).getTime()) / 86400000;
    return Math.ceil(retentionDays - elapsed);
  }
  function isExpired(archivedAt) { return archiveDaysLeft(archivedAt) <= 0; }

  const LOG = [
    { at: ago(12), actor: "Max Brunner", type: "comment_added", taskTitle: "Drucker BE.45 reagiert nicht mehr", taskId: 241, details: "Kommentar hinzugefügt" },
    { at: ago(38), actor: "Jonas Weiß", type: "task_created", taskTitle: "Drucker BE.45 reagiert nicht mehr", taskId: 241, details: "Priorität 5" },
    { at: ago(90), actor: "Aylin Demir", type: "status_changed", taskTitle: "Switch im Serverraum tauscht Ports", taskId: 244, details: "Offen → In Bearbeitung" },
    { at: ago(900), actor: "Lena Vogt", type: "task_closed", taskTitle: "Passwort-Reset Konto B. Ostrowski", taskId: 246, details: "Geschlossen" },
    { at: ago(1500), actor: "Aylin Demir", type: "task_reopened", taskTitle: "Beamer Schulungsraum kalibrieren", taskId: 247, details: "Wieder geöffnet" },
    { at: ago(40000), actor: "Lena Vogt", type: "task_archived", taskTitle: "Alt-Hardware EG.04 entsorgen", taskId: 248, details: "Archiviert" },
  ];

  // Calendar personal events (keyed loosely by current month days)
  const EVENTS = [
    { id: 1, kind: "personal", title: "Team-Standup", start: d(0, 9, 0), end: d(0, 9, 30), ownerId: 1, ownerShort: "LVO", notes: "Kurzes Daily im Besprechungsraum." },
    { id: 2, kind: "personal", title: "Wartungsfenster Server", start: d(1, 18, 0), end: d(1, 20, 0), ownerId: 2, ownerShort: "MBR", notes: "Updates Serverraum BE.50." },
    { id: 3, kind: "personal", title: "Trainee-Einführung", start: d(2, 10, 0), end: d(2, 11, 30), ownerId: 3, ownerShort: "ADE", notes: "" },
    { id: 4, kind: "personal", title: "Hardware-Inventur", start: d(6, 14, 0), end: null, ownerId: 1, ownerShort: "LVO", notes: "" },
  ];

  const SETTINGS = {
    siteName: "Ticket-System",
    highlightSeconds: 120,
    refreshSeconds: 1,
    tone: "classic",
    calendarDisabled: false,
    retentionDays: 7,
  };

  const statusLabel = (s) => ({ offen: "Offen", in_arbeit: "In Bearbeitung", geschlossen: "Geschlossen" }[s] || s);
  const STATUSES = ["offen", "in_arbeit", "geschlossen"];

  function userById(id) { return USERS.find((u) => u.id === id); }
  function roleOf(u) { return ROLES[u.role] || ROLES.user; }
  function colorOf(id) { const u = userById(id); return u ? roleOf(u).color : "#64748b"; }
  function catLabel(k) { const c = CATEGORIES.find((c) => c.key === k); return c ? c.label : "Sonstiges"; }

  window.TM = {
    ROLES, USERS, CURRENT_USER_ID, CATEGORIES, FLOORS, TASKS, ARCHIVED, LOG, EVENTS, SETTINGS,
    STATUSES, statusLabel, userById, roleOf, colorOf, catLabel, today,
    getRetentionDays, setRetentionDays, archiveDaysLeft, isExpired,
  };
})();
