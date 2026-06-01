/* login.jsx — sign-in screen (window.Login) */
const { useState } = React;
const Icon = window.Icon;

function Login({ onLogin, theme, toggleTheme }) {
  const [user, setUser] = useState("lena.vogt");
  const [pw, setPw] = useState("demo1234");
  const submit = (e) => { e.preventDefault(); onLogin(); };
  return (
    <div className="login-wrap">
      <button className="icon-btn" style={{ position: "fixed", top: 20, right: 20 }} onClick={toggleTheme} title="Theme"><Icon n={theme === "dark" ? "sun" : "moon"} /></button>
      <div className="login-card card card-pad" style={{ padding: 30 }}>
        <div className="row" style={{ gap: 13, marginBottom: 22 }}>
          <div className="login-logo">TS</div>
          <div><h1 style={{ margin: 0, fontSize: 21, letterSpacing: "-0.4px" }}>Ticket-System</h1><div className="muted" style={{ fontSize: 13 }}>Willkommen zurück</div></div>
        </div>
        <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
          <div className="field"><label>Benutzername</label><input className="input" value={user} onChange={(e) => setUser(e.target.value)} autoFocus /></div>
          <div className="field"><label>Passwort</label><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <button className="btn" type="submit" style={{ width: "100%", height: 42, marginTop: 4 }}>Anmelden <Icon n="arrowR" /></button>
        </form>
        <p className="muted" style={{ fontSize: 12, textAlign: "center", marginTop: 18, marginBottom: 0 }}>Demo — beliebige Eingabe meldet dich an</p>
      </div>
    </div>
  );
}

window.Login = Login;
