require("dotenv").config();
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });

if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) {
  console.error("Set SESSION_SECRET and ADMIN_PASSWORD in your .env file.");
  process.exit(1);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(session({
  name: "newyear.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new SQLiteStore({ db: "sessions.sqlite", dir: dataDir, table: "sessions" }),
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 8
  }
}));
app.use(express.static(path.join(__dirname, "public")));

const users = new Map(); // Demo account store; replace with a persistent user database for production.
const adminPasswordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12);

function requireUser(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please log in first." });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.status(401).json({ error: "Admin login required." });
  next();
}

app.post("/api/register", async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!/^[a-z0-9_]{3,24}$/.test(username) || password.length < 8)
    return res.status(400).json({ error: "Use a 3–24 character username and a password of at least 8 characters." });
  if (users.has(username)) return res.status(409).json({ error: "Username already exists." });
  const fullName = String(req.body.fullName || "").trim().replace(/\\s+/g, " ");
  if (fullName.length < 2 || fullName.length > 80)
    return res.status(400).json({ error: "Enter your full name (2–80 characters)." });
  users.set(username, { passwordHash: await bcrypt.hash(password, 12), fullName });
  req.session.user = { username, fullName };
  res.json({ ok: true, username, fullName });
});

app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = users.get(username);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Incorrect username or password." });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not create session." });
    req.session.user = {
    username,
    fullName: user.fullName
};

res.json({
    ok: true,
    username,
    fullName: user.fullName
});;
  });
});
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("newyear.sid");
    res.json({ ok: true });
  });
});

app.get("/api/me", (req, res) => {
  res.json({ loggedIn: !!req.session.user, username: req.session.user?.username || null, fullName: req.session.user?.fullName || null });
});

app.post("/api/admin/login", async (req, res) => {
  if (!(await bcrypt.compare(String(req.body.password || ""), adminPasswordHash)))
    return res.status(401).json({ error: "Incorrect admin password." });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not create admin session." });
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});

app.get("/api/admin/sessions", requireAdmin, (req, res) => {
  const store = req.sessionStore;
  store.all((err, sessions) => {
    if (err) return res.status(500).json({ error: "Could not read sessions." });
    const rows = Object.entries(sessions || {}).map(([sid, s]) => ({
      // Session IDs are sensitive bearer credentials. Only show a short fingerprint, never the full cookie/session secret.
      sessionFingerprint: sid.slice(0, 8) + "…" + sid.slice(-4),
      username: s.user?.username || (s.isAdmin ? "Admin" : "Guest"),
fullName: s.user?.fullName || "",
      createdOrLastSeen: s.cookie?.expires || null,
      admin: !!s.isAdmin
    }));
    res.json({ sessions: rows, note: "Fingerprints are for support correlation only; full session tokens are intentionally hidden." });
  });
});

app.listen(PORT, () => console.log(`New Year site running at http://localhost:${PORT}`));
