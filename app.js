// =====================================================================
//  Sistem KPI SKPG (Kajian Pengesanan Graduan)
//  KPI: GE, GM, kadar respons, kerja sepadan bidang, gaji > RM2,000,
//       dapat kerja dalam 6 bulan
//  SEMUA DATA DI SINI ADALAH DATA DUMMY (dijana secara rawak).
//  Data disimpan dalam pelayar (localStorage).
// =====================================================================

const STORAGE_KEY = "skpg-kpi-system-v1";
const AUTH_KEY    = "skpg-auth-session";
const THEME_KEY   = "skpg-theme";

// ---------------------------------------------------------------- rujukan
const PROGRAMS = [
  { code: "DAT", name: "Diploma Akauntansi", jabatan: "Perdagangan" },
  { code: "DPM", name: "Diploma Pengajian Perniagaan", jabatan: "Perdagangan" },
  { code: "DSK", name: "Diploma Sains Kesetiausahaan", jabatan: "Perdagangan" },
  { code: "DKA", name: "Diploma Kejuruteraan Awam", jabatan: "Kej. Awam" },
  { code: "DEE", name: "Diploma Kejuruteraan Elektrik dan Elektronik", jabatan: "Kej. Elektrik" },
  { code: "DTK", name: "Diploma Kejuruteraan Elektronik (Komunikasi)", jabatan: "Kej. Elektrik" },
  { code: "DKM", name: "Diploma Kejuruteraan Mekanikal", jabatan: "Kej. Mekanikal" },
  { code: "DDT", name: "Diploma Teknologi Maklumat (Teknologi Digital)", jabatan: "Teknologi Maklumat" },
];
const STATUS = ["Bekerja", "Melanjutkan Pengajian", "Meningkatkan Kemahiran", "Menunggu Penempatan", "Belum Bekerja"];
const STATUS_COLOR = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
const SEKTOR = ["Swasta", "Kerajaan", "GLC", "Bekerja Sendiri"];
const GAJI = ["≤ RM1,500", "RM1,501 – RM2,000", "RM2,001 – RM3,000", "> RM3,000"];
const LANJUT = ["Ijazah Sarjana Muda", "Diploma Lanjutan", "Sijil Profesional"];
const YEARS = [2022, 2023, 2024, 2025, 2026];

const KPI_DEF = [
  { key: "ge", name: "Kadar Bekerja (GE)", formula: "Bekerja ÷ (Bekerja + Belum Bekerja)", icon: "💼" },
  { key: "gm", name: "Kebolehpasaran (GM)", formula: "(Bekerja + Lanjut + Kemahiran + Menunggu) ÷ Responden", icon: "📈" },
  { key: "resp", name: "Kadar Respons SKPG", formula: "Responden ÷ Jumlah Graduan", icon: "📋" },
  { key: "sepadan", name: "Kerja Sepadan Bidang", formula: "Bekerja dalam bidang ÷ Bekerja", icon: "🎯" },
  { key: "gaji", name: "Gaji > RM2,000", formula: "Gaji > RM2,000 ÷ Bekerja", icon: "💰" },
  { key: "tempoh", name: "Dapat Kerja ≤ 6 Bulan", formula: "Dapat kerja ≤ 6 bln ÷ Bekerja", icon: "⏱️" },
];
const DEFAULT_TARGETS = { ge: 85, gm: 90, resp: 85, sepadan: 70, gaji: 40, tempoh: 75 };

// ---------------------------------------------------------------- helpers
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (a, b) => (b ? (a / b) * 100 : null);
const fmtP = (v) => (v == null ? "—" : v.toFixed(1) + "%");
const fmtN = (v) => Number(v || 0).toLocaleString("en-US");
const progName = (code) => (PROGRAMS.find((p) => p.code === code) || { name: code }).name;

function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800);
}

// ---------------------------------------------------------------- AUTH
// Credentials are intentionally stored client-side for demo purposes.
// Replace with a real back-end check for production use.
const USERS = [
  { username: "admin",    password: "skpg2026", role: "Pentadbir" },
  { username: "pegawai",  password: "kpi1234",  role: "Pegawai KPI" },
  { username: "demo",     password: "demo123",  role: "Demo" },
];

function authGet() {
  try { return JSON.parse(sessionStorage.getItem(AUTH_KEY)) || null; } catch { return null; }
}
function authSet(user) { sessionStorage.setItem(AUTH_KEY, JSON.stringify(user)); }
function authClear() { sessionStorage.removeItem(AUTH_KEY); }

function showLogin() {
  const isLight = document.body.classList.contains("light");
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-brand">
          <div class="login-brand-icon">📊</div>
          <h1>Sistem KPI SKPG</h1>
          <p>Kajian Pengesanan Graduan</p>
        </div>
        <div class="login-error" id="loginErr">Nama pengguna atau kata laluan tidak betul.</div>
        <form class="login-form" id="loginForm">
          <div class="login-field">
            <label>Nama Pengguna</label>
            <input type="text" id="loginUser" placeholder="Masukkan nama pengguna" autocomplete="username" required>
          </div>
          <div class="login-field">
            <label>Kata Laluan</label>
            <input type="password" id="loginPass" placeholder="Masukkan kata laluan" autocomplete="current-password" required>
          </div>
          <button type="submit" class="login-btn">Log Masuk →</button>
        </form>
        <div class="login-demo">
          <strong>⚠ Akaun Demo (Data Dummy)</strong>
          admin / skpg2026 &nbsp;·&nbsp; pegawai / kpi1234 &nbsp;·&nbsp; demo / demo123
        </div>
        <div class="login-footer">Sistem KPI SKPG &nbsp;·&nbsp; Data Dummy Sahaja</div>
      </div>
    </div>`;

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const u = document.getElementById("loginUser").value.trim().toLowerCase();
    const p = document.getElementById("loginPass").value;
    const found = USERS.find((x) => x.username === u && x.password === p);
    if (found) {
      authSet({ username: found.username, role: found.role, ts: Date.now() });
      render();
    } else {
      const err = document.getElementById("loginErr");
      err.classList.add("show");
      setTimeout(() => err.classList.remove("show"), 3000);
    }
  });
}

// ---------------------------------------------------------------- THEME
function themeInit() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light") document.body.classList.add("light");
}
function themeToggle() {
  document.body.classList.toggle("light");
  localStorage.setItem(THEME_KEY, document.body.classList.contains("light") ? "light" : "dark");
  // Re-render just the sidebar footer toggle without full re-render
  const tglTrack = $(".tgl-track");
  if (tglTrack) {
    // The body class already toggles visual; just update label text
    const lbl = $(".tgl-label");
    if (lbl) lbl.textContent = document.body.classList.contains("light") ? "Mod Terang" : "Mod Gelap";
  }
}

// Seeded random so the dummy data is the same every time it is generated
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- DUMMY DATA
const NAMA_L = ["Ahmad", "Muhammad", "Aiman", "Hafiz", "Faris", "Danial", "Syafiq", "Hakim", "Arif", "Irfan", "Amirul", "Haziq", "Izzat", "Zulkifli", "Ridzuan"];
const NAMA_P = ["Nur", "Siti", "Aina", "Farah", "Aisyah", "Nurul", "Amira", "Hana", "Syaza", "Alya", "Iman", "Balqis", "Qistina", "Damia", "Sofea"];
const NAMA_2 = ["Aqil", "Hadi", "Iqbal", "Naim", "Rafiq", "Zahin", "Adlina", "Batrisya", "Izzati", "Khaleeda", "Maisarah", "Natasha", "Wani", "Yasmin", "Zara"];
const BAPA = ["Abdullah", "Ismail", "Hassan", "Osman", "Yusof", "Rahman", "Salleh", "Bakar", "Kamal", "Jamil", "Rosli", "Halim", "Aziz", "Latif", "Hamid"];

function generateDummy(seed = 2026) {
  const r = rng(seed);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const weighted = (items, weights) => {
    const total = weights.reduce((a, b) => a + b, 0);
    let x = r() * total;
    for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; }
    return items[items.length - 1];
  };
  const strength = { DAT: 0.03, DPM: -0.04, DSK: -0.06, DKA: 0.04, DEE: 0.05, DTK: -0.01, DKM: 0.06, DDT: 0.02 };
  const size = { DAT: 70, DPM: 85, DSK: 45, DKA: 60, DEE: 75, DTK: 50, DKM: 80, DDT: 65 };

  const recs = [];
  YEARS.forEach((year, yi) => {
    const improve = yi * 0.012;
    PROGRAMS.forEach((p) => {
      const n = Math.round(size[p.code] * (0.85 + r() * 0.3));
      for (let i = 1; i <= n; i++) {
        const jantina = r() < 0.5 ? "L" : "P";
        const nama = `${pick(jantina === "L" ? NAMA_L : NAMA_P)} ${pick(NAMA_2)} ${jantina === "L" ? "bin" : "binti"} ${pick(BAPA)}`;
        const s = strength[p.code] + improve;
        const responded = r() < 0.75 + yi * 0.025 + r() * 0.08;
        const rec = {
          id: `G${year}${p.code}${String(i).padStart(3, "0")}`,
          noMatrik: `${String(year).slice(2)}D${p.code}${String(1000 + i)}`,
          nama, jantina, program: p.code, tahun: year,
          cgpa: Math.round((2.2 + r() * 1.8) * 100) / 100,
          responded, status: "", sektor: "", gaji: "", sepadan: "", tempoh: "", lanjut: "",
        };
        if (responded) {
          rec.status = weighted(STATUS, [0.55 + s, 0.16, 0.04, 0.05, 0.2 - s]);
          if (rec.status === "Bekerja") {
            rec.sektor = weighted(SEKTOR, [0.62, 0.14, 0.12, 0.12]);
            rec.gaji = weighted(GAJI, [0.3 - s, 0.36, 0.26 + s, 0.08 + s / 2]);
            rec.sepadan = r() < 0.62 + s ? "Ya" : "Tidak";
            rec.tempoh = r() < 0.68 + s ? "≤ 6 bulan" : "> 6 bulan";
          }
          if (rec.status === "Melanjutkan Pengajian") rec.lanjut = weighted(LANJUT, [0.8, 0.12, 0.08]);
        }
        recs.push(rec);
      }
    });
  });
  return recs;
}

// ---------------------------------------------------------------- store
let db = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (s && Array.isArray(s.records)) return s;
  } catch (e) { /* ignore */ }
  return { records: generateDummy(), targets: { ...DEFAULT_TARGETS }, institusi: "Politeknik Contoh (Data Dummy)" };
}
function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }

// ---------------------------------------------------------------- KPI engine
function calc(records) {
  const k = { graduan: records.length, responden: 0, status: {}, sektor: {}, gaji: {}, lanjut: {} };
  STATUS.forEach((s) => (k.status[s] = 0));
  SEKTOR.forEach((s) => (k.sektor[s] = 0));
  GAJI.forEach((s) => (k.gaji[s] = 0));
  LANJUT.forEach((s) => (k.lanjut[s] = 0));
  let sepadan = 0, gaji2k = 0, tempoh6 = 0;
  records.forEach((r) => {
    if (!r.responded) return;
    k.responden++;
    if (k.status[r.status] !== undefined) k.status[r.status]++;
    if (r.status === "Bekerja") {
      if (k.sektor[r.sektor] !== undefined) k.sektor[r.sektor]++;
      if (k.gaji[r.gaji] !== undefined) k.gaji[r.gaji]++;
      if (r.sepadan === "Ya") sepadan++;
      if (r.gaji === GAJI[2] || r.gaji === GAJI[3]) gaji2k++;
      if (r.tempoh === "≤ 6 bulan") tempoh6++;
    }
    if (r.status === "Melanjutkan Pengajian" && k.lanjut[r.lanjut] !== undefined) k.lanjut[r.lanjut]++;
  });
  const S = k.status;
  k.bekerja = S["Bekerja"];
  k.tenagaBuruh = S["Bekerja"] + S["Belum Bekerja"];
  k.boleh = S["Bekerja"] + S["Melanjutkan Pengajian"] + S["Meningkatkan Kemahiran"] + S["Menunggu Penempatan"];
  k.ge = pct(S["Bekerja"], k.tenagaBuruh);
  k.gm = pct(k.boleh, k.responden);
  k.resp = pct(k.responden, k.graduan);
  k.sepadan = pct(sepadan, k.bekerja);
  k.gaji2k = pct(gaji2k, k.bekerja);
  k.gajiKpi = k.gaji2k;
  k.tempoh = pct(tempoh6, k.bekerja);
  return k;
}
const kpiVal = (k, key) => (key === "gaji" ? k.gajiKpi : k[key]);
const filterRecs = (year, prog) => db.records.filter((r) => r.tahun === +year && (!prog || r.program === prog));

function statusPill(val, target) {
  if (val == null) return `<span class="pill">Tiada data</span>`;
  if (val >= target) return `<span class="pill ok">✓ Capai</span>`;
  if (val >= target - 5) return `<span class="pill mid">≈ Hampir</span>`;
  return `<span class="pill no">✗ Tidak capai</span>`;
}

// ---------------------------------------------------------------- state
const ui = { view: "dashboard", year: 2026, prog: "", page: 1, q: "", fStatus: "", editing: null };
const NAV = [
  ["dashboard", "Papan Pemuka", "📊"],
  ["analisis", "Analisis AI", "🤖"],
  ["program", "Analisis Program", "🏫"],
  ["data", "Data Graduan", "🗂️"],
  ["sasaran", "Sasaran KPI", "🎯"],
  ["laporan", "Laporan", "📄"],
];
const app = $("#app");

function render() {
  // Auth guard — show login if no valid session
  if (!authGet()) { showLogin(); return; }

  const sess = authGet();
  const isLight = document.body.classList.contains("light");
  const title = Object.fromEntries(NAV.map(([v, l]) => [v, l]))[ui.view];
  app.innerHTML = `
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-logo">
          <div class="brand-icon">📊</div>
          <div>
            <strong>Sistem KPI SKPG</strong>
            <small>Kajian Pengesanan Graduan</small>
          </div>
        </div>
        <span class="badge dummy">⚠ DATA DUMMY</span>
      </div>
      <nav>
        <div class="nav-section">Menu Utama</div>
        ${NAV.slice(0, 2).map(([v, l, ic]) => `<button class="nav-btn ${ui.view === v ? "active" : ""} ${v === "analisis" ? "ai-nav" : ""}" data-act="nav" data-view="${v}"><span class="icon">${ic}</span>${l}${v === "analisis" ? ' <span class="badge ai" style="margin-left:auto;padding:1px 6px">AI</span>' : ""}</button>`).join("")}
        <div class="nav-section" style="margin-top:4px">Data & Pengurusan</div>
        ${NAV.slice(2).map(([v, l, ic]) => `<button class="nav-btn ${ui.view === v ? "active" : ""}" data-act="nav" data-view="${v}"><span class="icon">${ic}</span>${l}</button>`).join("")}
      </nav>
      <div class="side-foot">
        <div class="inst">${esc(db.institusi)}</div>
        <div style="margin-bottom:10px">${fmtN(db.records.length)} rekod graduan</div>
        <div style="font-size:.75rem;color:var(--muted);margin-bottom:6px">
          👤 <strong>${esc(sess.username)}</strong> · ${esc(sess.role)}
        </div>
        <button class="theme-toggle" id="themeToggle">
          <span style="flex:1;text-align:left" class="tgl-label">${isLight ? "Mod Terang" : "Mod Gelap"}</span>
          <span>${isLight ? "☀️" : "🌙"}</span>
          <span class="tgl-track"><span class="tgl-thumb"></span></span>
        </button>
        <button class="logout-btn" data-act="logout">🚪 Log Keluar</button>
      </div>
    </aside>
    <main class="main">
      <div class="page-head">
        <div>
          <h1>${title}</h1>
          <p>${esc(db.institusi)} · Kohort ${ui.year}${ui.prog ? " · " + ui.prog : ""}</p>
        </div>
        ${["dashboard", "program", "laporan"].includes(ui.view) ? filtersHTML(ui.view !== "program") : ""}
      </div>
      ${VIEWS[ui.view]()}
    </main>
  </div>`;

  // Theme toggle — no full re-render needed, just flip class + update labels
  document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("light");
    localStorage.setItem(THEME_KEY, document.body.classList.contains("light") ? "light" : "dark");
    const btn = document.getElementById("themeToggle");
    const lbl = btn.querySelector(".tgl-label");
    const ico = btn.querySelector("span:nth-child(2)");
    const isNowLight = document.body.classList.contains("light");
    if (lbl) lbl.textContent = isNowLight ? "Mod Terang" : "Mod Gelap";
    if (ico) ico.textContent = isNowLight ? "☀️" : "🌙";
  });
}

function filtersHTML(withProg) {
  return `<div class="filters">
    <select data-change="year">${YEARS.map((y) => `<option ${y === ui.year ? "selected" : ""}>${y}</option>`).join("")}</select>
    ${withProg ? `<select data-change="prog"><option value="">Semua program</option>${PROGRAMS.map((p) => `<option value="${p.code}" ${p.code === ui.prog ? "selected" : ""}>${p.code} – ${esc(p.name)}</option>`).join("")}</select>` : ""}
  </div>`;
}

// ---------------------------------------------------------------- charts
function gaugeRing(value, target, color, size = 90) {
  const r = 36, cx = 45, cy = 45;
  const circ = 2 * Math.PI * r;
  const pctVal = Math.min(100, Math.max(0, value ?? 0));
  const dash = (pctVal / 100) * circ;
  const tDash = (Math.min(100, target) / 100) * circ;
  const rot = -90;
  return `<svg width="${size}" height="${size}" viewBox="0 0 90 90">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="8"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="8"
      stroke-dasharray="${dash} ${circ}" stroke-dashoffset="0"
      transform="rotate(${rot} ${cx} ${cy})" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1"
      stroke-dasharray="2 ${circ - 2}" stroke-dashoffset="${-(tDash - 1)}"
      transform="rotate(${rot} ${cx} ${cy})"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#fff" font-size="13" font-weight="800" font-family="Segoe UI,sans-serif">${value != null ? value.toFixed(0) + "%" : "—"}</text>
  </svg>`;
}

function hbars(items, target) {
  return `<div class="hbars">${items.map((it) => {
    const v = it.value;
    const cls = v == null ? "" : v < target ? "no" : v < target + 5 ? "mid" : "";
    return `<div class="hbar" title="${esc(it.title || it.label)}">
      <span class="lbl">${esc(it.label)}</span>
      <div class="track">
        <div class="fill ${cls}" style="width:${Math.max(0, Math.min(100, v || 0))}%"></div>
        <div class="target" style="left:${target}%"></div>
      </div>
      <span class="val">${fmtP(v)}</span>
    </div>`;
  }).join("")}</div>
  <div class="legend">
    <span><i style="background:linear-gradient(90deg,var(--c1),#6fa7fa)"></i>Capai</span>
    <span><i style="background:linear-gradient(90deg,var(--warn),#fcd669)"></i>Hampir</span>
    <span><i style="background:linear-gradient(90deg,var(--bad),#fb9191)"></i>Bawah sasaran</span>
    <span><i style="background:rgba(255,255,255,.5);width:2px;border-radius:1px"></i>Sasaran ${target}%</span>
  </div>`;
}

function lineChart(series, labels, minY = 50) {
  const W = 600, H = 230, L = 40, R = 16, T = 14, B = 28;
  const x = (i) => L + (i * (W - L - R)) / (labels.length - 1);
  const y = (v) => T + ((100 - v) * (H - T - B)) / (100 - minY);
  const grid = [minY, minY + (100 - minY) / 2, 100].map((g) =>
    `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="rgba(255,255,255,.07)"/>
     <text x="${L - 6}" y="${y(g) + 4}" text-anchor="end" fill="var(--muted)">${g}%</text>`).join("");
  const xl = labels.map((l, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" fill="var(--muted)">${l}</text>`).join("");
  const lines = series.map((s) => {
    const pts = s.values.map((v, i) => `${x(i)},${y(Math.max(minY, v ?? minY))}`).join(" ");
    // Area fill gradient
    const areaId = `area-${s.name.replace(/\s/g,"")}`;
    const firstX = x(0), lastX = x(labels.length - 1);
    const areaPath = `M${firstX},${H - B} ` + s.values.map((v, i) => `L${x(i)},${y(Math.max(minY, v ?? minY))}`).join(" ") + ` L${lastX},${H - B} Z`;
    const dots = s.values.map((v, i) => `<circle cx="${x(i)}" cy="${y(Math.max(minY, v ?? minY))}" r="4" fill="${s.color}" stroke="var(--panel)" stroke-width="2"><title>${s.name} ${labels[i]}: ${fmtP(v)}</title></circle>`).join("");
    const tgt = s.target != null ? `<line x1="${L}" x2="${W - R}" y1="${y(s.target)}" y2="${y(s.target)}" stroke="${s.color}" stroke-dasharray="5 4" opacity=".45" stroke-width="1.5"/>` : "";
    return `<defs><linearGradient id="${areaId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.color}" stop-opacity=".18"/><stop offset="100%" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>
      ${tgt}<path d="${areaPath}" fill="url(#${areaId})"/>
      <polyline fill="none" stroke="${s.color}" stroke-width="2.5" points="${pts}" stroke-linejoin="round"/>${dots}`;
  }).join("");
  return `<div class="line-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend KPI">${grid}${xl}${lines}</svg></div>
    <div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("")}</div>`;
}

function distList(obj, total, color = "var(--c1)") {
  const max = Math.max(1, ...Object.values(obj));
  return `<div class="dist">${Object.entries(obj).map(([k, v]) => `
    <div class="dist-row">
      <div>
        <div>${esc(k)}</div>
        <div class="bar-mini" style="width:${(v / max) * 100}%;background:${color}"></div>
      </div>
      <span class="num" style="text-align:right;color:var(--text2)">${fmtN(v)}</span>
      <span class="hint" style="text-align:right">${fmtP(pct(v, total))}</span>
    </div>`).join("")}</div>`;
}

// ================================================================ VIEWS
function vDashboard() {
  const k = calc(filterRecs(ui.year, ui.prog));
  const prev = calc(filterRecs(ui.year - 1, ui.prog));
  const T = db.targets;

  // Gauge row for top KPIs
  const gaugeColors = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c6)", "var(--c5)"];
  const gauges = KPI_DEF.map((d, i) => {
    const v = kpiVal(k, d.key);
    return `<div class="gauge-wrap">
      ${gaugeRing(v, T[d.key], gaugeColors[i])}
      <div class="gauge-label">${d.name.replace(/\s*\(.*\)/, "")}</div>
      <div>${statusPill(v, T[d.key])}</div>
    </div>`;
  }).join("");

  // KPI tiles row
  const tiles = KPI_DEF.map((d) => {
    const v = kpiVal(k, d.key), pv = kpiVal(prev, d.key);
    const delta = v != null && pv != null && prev.graduan ? v - pv : null;
    const metClass = v != null ? (v >= T[d.key] ? "accent-green" : v >= T[d.key] - 5 ? "accent-yellow" : "") : "";
    return `<div class="tile ${metClass}" title="${esc(d.formula)}">
      <div class="tile-icon">${d.icon}</div>
      <div class="k">${d.name}</div>
      <div class="v">${fmtP(v)}</div>
      <div class="meta">
        <span>Sasaran ${T[d.key]}%${delta != null ? ` · <span class="delta ${delta >= 0 ? "up" : "down"}">${delta >= 0 ? "▲" : "▼"}${Math.abs(delta).toFixed(1)}</span>` : ""}</span>
        ${statusPill(v, T[d.key])}
      </div>
    </div>`;
  }).join("");

  const perProg = PROGRAMS.map((p) => ({ p, k: calc(filterRecs(ui.year, p.code)) }));
  const trend = YEARS.map((y) => calc(filterRecs(y, ui.prog)));
  const stackTotal = k.responden || 1;
  const achieved = KPI_DEF.filter((d) => (kpiVal(k, d.key) ?? -1) >= T[d.key]).length;
  const scoreVal = Math.round((achieved / KPI_DEF.length) * 100);

  return `
    <div class="notice">⚠️ Semua angka adalah <b>data dummy</b> untuk demonstrasi — bukan data SKPG sebenar.</div>

    <div class="stat-tiles">
      <div class="stat-tile"><div class="k">Jumlah Graduan</div><div class="v">${fmtN(k.graduan)}</div></div>
      <div class="stat-tile"><div class="k">Responden</div><div class="v">${fmtN(k.responden)}</div></div>
      <div class="stat-tile"><div class="k">Bekerja</div><div class="v" style="color:var(--good)">${fmtN(k.bekerja)}</div></div>
      <div class="stat-tile"><div class="k">Belum Bekerja</div><div class="v" style="color:var(--bad)">${fmtN(k.status["Belum Bekerja"])}</div></div>
      <div class="stat-tile"><div class="k">KPI Dicapai</div><div class="v" style="color:var(--c3)">${achieved} / ${KPI_DEF.length}</div></div>
      <div class="stat-tile"><div class="k">Skor Keseluruhan</div><div class="v" style="color:${scoreVal >= 80 ? "var(--good)" : scoreVal >= 50 ? "var(--warn)" : "var(--bad)"}">${scoreVal}%</div></div>
    </div>

    <div class="section-title">Pencapaian KPI — Paparan Gauej</div>
    <section class="panel">
      <div class="gauge-grid">${gauges}</div>
    </section>

    <div class="section-title">Butiran KPI</div>
    <section class="tiles">${tiles}</section>

    <div class="section-title">Analisis Mengikut Program</div>
    <div class="grid2">
      <section class="panel">
        <h2>Kebolehpasaran (GM) mengikut program</h2>
        <p class="sub">Kohort ${ui.year} · sasaran ${T.gm}%</p>
        ${hbars(perProg.map(({ p, k }) => ({ label: p.code, title: p.name, value: k.gm })), T.gm)}
      </section>
      <section class="panel">
        <h2>Kadar Bekerja (GE) mengikut program</h2>
        <p class="sub">Kohort ${ui.year} · sasaran ${T.ge}%</p>
        ${hbars(perProg.map(({ p, k }) => ({ label: p.code, title: p.name, value: k.ge })), T.ge)}
      </section>
    </div>

    <div class="section-title">Trend Masa</div>
    <section class="panel">
      <h2>Trend GE dan GM ${YEARS[0]}–${YEARS[YEARS.length - 1]}</h2>
      <p class="sub">${ui.prog ? ui.prog + " – " + esc(progName(ui.prog)) : "Semua program"} · garis putus = sasaran</p>
      ${lineChart([
        { name: "GM %", color: "var(--c1)", values: trend.map((t) => t.gm), target: T.gm },
        { name: "GE %", color: "var(--c2)", values: trend.map((t) => t.ge), target: T.ge },
        { name: "Respons %", color: "var(--c3)", values: trend.map((t) => t.resp), target: T.resp },
      ], YEARS, 55)}
    </section>

    <div class="section-title">Profil Graduan Bekerja</div>
    <div class="grid3">
      <section class="panel">
        <h2>Status pekerjaan</h2>
        <p class="sub">${fmtN(k.responden)} responden</p>
        <div class="stack">${STATUS.map((s, i) => `<div title="${s}: ${k.status[s]}" style="flex:${k.status[s]};background:${STATUS_COLOR[i]}"></div>`).join("")}</div>
        <div class="dist">${STATUS.map((s, i) => `<div class="dist-row">
          <span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${STATUS_COLOR[i]};margin-right:6px;vertical-align:middle"></i>${s}</span>
          <span style="text-align:right;color:var(--text2)">${fmtN(k.status[s])}</span>
          <span class="hint" style="text-align:right">${fmtP(pct(k.status[s], k.responden))}</span>
        </div>`).join("")}</div>
      </section>
      <section class="panel">
        <h2>Julat gaji</h2>
        <p class="sub">Graduan bekerja (${fmtN(k.bekerja)})</p>
        ${distList(k.gaji, k.bekerja, "var(--c2)")}
      </section>
      <section class="panel">
        <h2>Sektor pekerjaan</h2>
        <p class="sub">Graduan bekerja (${fmtN(k.bekerja)})</p>
        ${distList(k.sektor, k.bekerja, "var(--c3)")}
      </section>
    </div>`;
}

// ================================================================ AI ANALYSIS
function aiAnalysis() {
  const k = calc(filterRecs(ui.year, ui.prog));
  const prev = calc(filterRecs(ui.year - 1, ui.prog));
  const prev2 = calc(filterRecs(ui.year - 2, ui.prog));
  const T = db.targets;
  const perProg = PROGRAMS.map((p) => ({ p, k: calc(filterRecs(ui.year, p.code)) })).filter(x => x.k.responden > 0);

  // ---- Score calculation ----
  let score = 0;
  KPI_DEF.forEach((d) => {
    const v = kpiVal(k, d.key);
    if (v == null) return;
    if (v >= T[d.key]) score += 100 / KPI_DEF.length;
    else if (v >= T[d.key] - 5) score += 50 / KPI_DEF.length;
  });
  score = Math.round(score);
  const scoreLabel = score >= 80 ? "Cemerlang" : score >= 60 ? "Baik" : score >= 40 ? "Sederhana" : "Memerlukan Perhatian";
  const scoreColor = score >= 80 ? "var(--good)" : score >= 60 ? "var(--c1)" : score >= 40 ? "var(--warn)" : "var(--bad)";

  // ---- Insight engine ----
  const insights = [];

  // GE trend
  const geTrend = k.ge != null && prev.graduan ? k.ge - prev.ge : null;
  const gmTrend = k.gm != null && prev.graduan ? k.gm - prev.gm : null;
  if (geTrend != null) {
    if (geTrend >= 2) insights.push({ type: "positive", icon: "📈", title: "Kadar Bekerja (GE) Meningkat", body: `GE meningkat ${geTrend.toFixed(1)} mata peratusan berbanding ${ui.year - 1} (${fmtP(prev.ge)} → ${fmtP(k.ge)}). Trend positif ini mencerminkan keberkesanan program kerjaya dan jaringan industri.`, tags: ["GE", "Trend Positif"] });
    else if (geTrend <= -2) insights.push({ type: "critical", icon: "📉", title: "Penurunan Kadar Bekerja (GE)", body: `GE menurun ${Math.abs(geTrend).toFixed(1)} mata berbanding ${ui.year - 1}. Semakan segera program penempatan kerja dan kerjasama dengan industri diperlukan.`, tags: ["GE", "Tindakan Segera"] });
  }

  // Response rate
  if ((k.resp ?? 0) < T.resp) {
    const gap = T.resp - (k.resp ?? 0);
    insights.push({ type: gap > 10 ? "critical" : "warning", icon: "📋", title: "Kadar Respons SKPG Rendah", body: `Hanya ${fmtP(k.resp)} graduan menjawab soal selidik, ${gap.toFixed(1)} mata di bawah sasaran ${T.resp}%. Data yang tidak lengkap boleh mengurangkan kebolehpercayaan analisis KPI.`, tags: ["Respons", gap > 10 ? "Kritikal" : "Perhatian"] });
  }

  // Field match
  if ((k.sepadan ?? 0) < T.sepadan) {
    insights.push({ type: "warning", icon: "🎯", title: "Kerja Sepadan Bidang Di Bawah Sasaran", body: `Hanya ${fmtP(k.sepadan)} graduan bekerja dalam bidang pengajian mereka (sasaran: ${T.sepadan}%). Kurikulum perlu disemak agar lebih relevan dengan keperluan pasaran semasa.`, tags: ["Sepadan", "Kurikulum"] });
  } else if (k.sepadan != null) {
    insights.push({ type: "positive", icon: "✅", title: "Kerja Sepadan Bidang Mencapai Sasaran", body: `${fmtP(k.sepadan)} graduan bekerja dalam bidang yang sepadan — program akademik berjaya menyediakan pelajar untuk kerjaya yang relevan.`, tags: ["Sepadan", "Baik"] });
  }

  // Salary
  if ((k.gajiKpi ?? 0) < T.gaji) {
    insights.push({ type: "warning", icon: "💰", title: "Tahap Gaji Graduan Perlu Ditingkatkan", body: `${fmtP(k.gajiKpi)} graduan bekerja bergaji melebihi RM2,000 (sasaran: ${T.gaji}%). Pensijilan profesional dan program soft-skills boleh membantu meningkatkan nilai pasaran graduan.`, tags: ["Gaji", "Daya Saing"] });
  }

  // Employment speed
  if ((k.tempoh ?? 0) >= T.tempoh) {
    insights.push({ type: "positive", icon: "⚡", title: "Graduan Mendapat Kerja dengan Cepat", body: `${fmtP(k.tempoh)} graduan berjaya mendapat pekerjaan dalam 6 bulan — menunjukkan graduan berdaya saing dan mempunyai kesediaan kerjaya yang tinggi.`, tags: ["Tempoh", "Positif"] });
  }

  // Program outliers
  const sortedGM = [...perProg].sort((a, b) => b.k.gm - a.k.gm);
  if (sortedGM.length >= 2) {
    const best = sortedGM[0], worst = sortedGM[sortedGM.length - 1];
    if (best.k.gm - worst.k.gm > 10) {
      insights.push({ type: "info", icon: "🔍", title: `Jurang Prestasi Antara Program`, body: `Jurang GM sebanyak ${(best.k.gm - worst.k.gm).toFixed(1)} mata antara program terbaik <b>${best.p.code}</b> (${fmtP(best.k.gm)}) dan terendah <b>${worst.p.code}</b> (${fmtP(worst.k.gm)}). Amalan terbaik program ${best.p.code} harus dikongsi.`, tags: ["Program", "Jurang"] });
    }
  }

  // Multi-year trend
  if (prev2.graduan && prev.graduan) {
    const trendArr = [prev2.gm, prev.gm, k.gm].filter(x => x != null);
    if (trendArr.length === 3 && trendArr[2] > trendArr[1] && trendArr[1] > trendArr[0]) {
      insights.push({ type: "positive", icon: "🚀", title: "Trend GM Positif 3 Tahun Berturut-turut", body: `GM menunjukkan peningkatan konsisten: ${fmtP(prev2.gm)} (${ui.year - 2}) → ${fmtP(prev.gm)} (${ui.year - 1}) → ${fmtP(k.gm)} (${ui.year}). Polisi dan intervensi sedia ada berkesan.`, tags: ["Trend 3 Tahun", "GM"] });
    }
  }

  // Sector concentration
  const sektorEntries = Object.entries(k.sektor).sort((a, b) => b[1] - a[1]);
  if (sektorEntries.length && k.bekerja) {
    const topSek = sektorEntries[0];
    const topPct = pct(topSek[1], k.bekerja);
    if (topPct > 60) {
      insights.push({ type: "info", icon: "🏢", title: `Kepekatan Sektor Tinggi: ${topSek[0]}`, body: `${fmtP(topPct)} graduan bekerja dalam sektor <b>${topSek[0]}</b>. Kepelbagaian penempatan perlu digalakkan untuk mengurangkan risiko kebergantungan pada satu sektor.`, tags: ["Sektor", "Kepelbagaian"] });
    }
  }

  if (insights.length === 0) {
    insights.push({ type: "positive", icon: "🎉", title: "Semua KPI Mencapai Sasaran", body: "Tahniah! Semua KPI bagi kohort ini mencapai sasaran yang ditetapkan. Teruskan amalan terbaik dan pantau KPI secara berkala.", tags: ["Semua KPI", "Cemerlang"] });
  }

  // ---- Recommendations ----
  const recs = [];
  if ((k.resp ?? 0) < T.resp) {
    recs.push({ title: "Tingkatkan Kadar Respons SKPG", body: "Laksanakan kempen hebahan awal, peringatan automatik melalui e-mel/WhatsApp, dan sesi galakan semasa konvokesyen. Sasarkan kadar respons ≥ 85%.", impact: "high", label: "Impak Tinggi" });
  }
  if ((k.sepadan ?? 0) < T.sepadan) {
    recs.push({ title: "Perkukuh Relevansi Kurikulum", body: "Jalankan semakan kurikulum bersama industri setiap 2 tahun. Perbanyak latihan industri dan projek akhir tahun bersama rakan industri.", impact: "med", label: "Impak Sederhana" });
  }
  if ((k.gajiKpi ?? 0) < T.gaji) {
    recs.push({ title: "Program Peningkatan Daya Saing Graduan", body: "Integrasikan pensijilan industri (Google, Microsoft, HRDF) dalam program diploma. Latihan soft-skills dan persediaan temuduga wajib sebelum tamat pengajian.", impact: "med", label: "Impak Sederhana" });
  }
  const belowGM = perProg.filter(x => x.k.gm < T.gm);
  if (belowGM.length > 0) {
    recs.push({ title: `Tindakan Khas untuk Program Lemah (${belowGM.map(x => x.p.code).join(", ")})`, body: "Laksanakan program mentor-mentee dengan graduan berjaya, program keusahawanan, dan klinik kerjaya khusus untuk program yang di bawah sasaran.", impact: "high", label: "Impak Tinggi" });
  }
  recs.push({ title: "Pemantauan KPI Suku Tahun", body: "Laksanakan semakan KPI setiap suku tahun menggunakan sistem ini. Laporan automatik dihantar kepada ketua jabatan dan pengurusan atasan.", impact: "low", label: "Impak Rendah" });

  // ---- KPI comparison table mini ----
  const kpiComp = KPI_DEF.map((d) => {
    const v = kpiVal(k, d.key), pv = kpiVal(prev, d.key);
    const delta = v != null && pv != null && prev.graduan ? v - pv : null;
    return { d, v, pv, delta };
  });

  return { score, scoreLabel, scoreColor, insights, recs, kpiComp };
}

function vAnalisis() {
  const { score, scoreLabel, scoreColor, insights, recs, kpiComp } = aiAnalysis();
  const T = db.targets;

  return `
    <div class="ai-banner">
      <div class="ai-banner-title">
        <span>🤖</span> Analisis Pintar KPI
        <span class="ai-badge">AI ENGINE</span>
      </div>
      <p>Sistem menganalisis ${KPI_DEF.length} KPI, trend ${YEARS.length} tahun, dan prestasi ${PROGRAMS.length} program untuk menjana pandangan automatik dan cadangan tindakan.</p>
      ${filtersHTML(true)}
    </div>

    <div class="ai-score-card">
      <div class="ai-score-row">
        <div>
          <div class="ai-score-num" style="color:${scoreColor}">${score}<span>/100</span></div>
          <div class="ai-score-label">Skor Prestasi Keseluruhan</div>
        </div>
        <div class="ai-score-desc">
          <strong style="color:${scoreColor};font-size:1.1rem">${scoreLabel}</strong><br>
          Berdasarkan ${KPI_DEF.length} KPI kohort ${ui.year}${ui.prog ? " – " + ui.prog : ""}. Skor dikira mengikut nisbah KPI dicapai berbanding sasaran.
          <div class="ai-score-bar" style="margin-top:12px"><div class="ai-score-fill" style="width:${score}%;background:linear-gradient(90deg,${scoreColor},var(--accent))"></div></div>
        </div>
      </div>
    </div>

    <div class="section-title">Perbandingan KPI Tahun Semasa vs Lepas</div>
    <section class="panel">
      <table>
        <thead><tr>
          <th>KPI</th>
          <th class="num">Sasaran</th>
          <th class="num">${ui.year - 1}</th>
          <th class="num">${ui.year}</th>
          <th class="num">Perubahan</th>
          <th>Status</th>
        </tr></thead>
        <tbody>${kpiComp.map(({ d, v, pv, delta }) => `<tr>
          <td><span style="margin-right:6px">${d.icon}</span>${d.name}</td>
          <td class="num">${T[d.key]}%</td>
          <td class="num" style="color:var(--muted)">${fmtP(pv)}</td>
          <td class="num" style="font-weight:700;color:#fff">${fmtP(v)}</td>
          <td class="num">${delta != null ? `<span class="${delta >= 0 ? "trend-up" : "trend-down"}">${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(1)}</span>` : "—"}</td>
          <td>${statusPill(v, T[d.key])}</td>
        </tr>`).join("")}</tbody>
      </table>
    </section>

    <div class="section-title">Pandangan AI — ${insights.length} Penemuan</div>
    <div class="ai-insight-grid">
      ${insights.map(ins => `
        <div class="ai-insight ${ins.type}">
          <div class="ai-insight-head">
            <span class="ai-insight-icon">${ins.icon}</span>
            <div class="ai-insight-title">${ins.title}</div>
          </div>
          <div class="ai-insight-body">${ins.body}</div>
          <div class="ai-insight-meta">${ins.tags.map(t => `<span class="ai-tag">${t}</span>`).join("")}</div>
        </div>`).join("")}
    </div>

    <div class="section-title">Cadangan Tindakan Strategik</div>
    <div class="ai-recommendations">
      ${recs.map((rec, i) => `
        <div class="ai-rec">
          <div class="ai-rec-num">${i + 1}</div>
          <div>
            <div class="ai-rec-title">${rec.title}</div>
            <div class="ai-rec-body">${rec.body}</div>
            <div class="ai-rec-impact">
              <span>Jangkaan impak:</span>
              <span class="impact-${rec.impact}">${rec.label}</span>
            </div>
          </div>
        </div>`).join("")}
    </div>`;
}

function vProgram() {
  const T = db.targets;
  const rows = PROGRAMS.map((p) => ({ p, k: calc(filterRecs(ui.year, p.code)) }));
  const all = calc(filterRecs(ui.year, ""));
  const tr = (label, sub, k, cls = "") => `<tr class="${cls}">
      <td><strong>${label}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</td>
      <td class="num">${fmtN(k.graduan)}</td><td class="num">${fmtN(k.responden)}</td><td class="num">${fmtP(k.resp)}</td>
      ${STATUS.map((s) => `<td class="num">${fmtN(k.status[s])}</td>`).join("")}
      <td class="num">${fmtP(k.ge)}</td><td>${statusPill(k.ge, T.ge)}</td>
      <td class="num">${fmtP(k.gm)}</td><td>${statusPill(k.gm, T.gm)}</td></tr>`;

  const kpiRows = PROGRAMS.map((p) => {
    const k = calc(filterRecs(ui.year, p.code));
    return `<tr><td><strong>${p.code}</strong><small>${esc(p.jabatan)}</small></td>
      ${KPI_DEF.map((d) => { const v = kpiVal(k, d.key); return `<td class="num" style="color:${v != null && v < T[d.key] ? "var(--bad)" : "var(--text2)"}">${fmtP(v)}</td>`; }).join("")}</tr>`;
  }).join("");

  return `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Status pekerjaan × program (kohort ${ui.year})</h2>
          <p class="sub" style="margin:0">Crosstab lengkap dengan GE dan GM dikira untuk setiap program.</p>
        </div>
        <button class="btn ghost small" data-act="exportProgram">↓ Eksport CSV</button>
      </div>
      <table>
        <thead><tr><th>Program</th><th class="num">Graduan</th><th class="num">Responden</th><th class="num">Respons</th>
          ${STATUS.map((s) => `<th class="num">${s}</th>`).join("")}
          <th class="num">GE</th><th></th><th class="num">GM</th><th></th></tr></thead>
        <tbody>${rows.map(({ p, k }) => tr(p.code, p.name, k)).join("")}${tr("Jumlah", "", all, "total")}</tbody>
      </table>
    </section>
    <section class="panel">
      <h2>Semua KPI mengikut program</h2>
      <p class="sub">Merah = di bawah sasaran · nilai adalah peratusan (%)</p>
      <table>
        <thead><tr><th>Program</th>${KPI_DEF.map((d) => `<th class="num" title="${esc(d.formula)}">${d.icon} ${d.name.replace(/\s*\(.*\)/, "")}<br><span style="font-weight:400;text-transform:none;color:var(--muted)">sasaran ${T[d.key]}%</span></th>`).join("")}</tr></thead>
        <tbody>${kpiRows}</tbody>
      </table>
    </section>
    <section class="panel">
      <h2>Senarai program</h2>
      <table><tbody>${PROGRAMS.map((p) => `<tr><td style="width:70px"><strong style="color:var(--c1)">${p.code}</strong></td><td>${esc(p.name)}</td><td class="hint">${esc(p.jabatan)}</td></tr>`).join("")}</tbody></table>
    </section>`;
}

const PAGE_SIZE = 25;
function dataFiltered() {
  const q = ui.q.toLowerCase();
  return db.records.filter((r) =>
    r.tahun === ui.year && (!ui.prog || r.program === ui.prog) &&
    (!ui.fStatus || (ui.fStatus === "_tiada" ? !r.responded : r.status === ui.fStatus)) &&
    (!q || (r.nama + " " + r.noMatrik).toLowerCase().includes(q)));
}

function editorHTML() {
  if (!ui.editing) return "";
  const r = ui.editing === "new"
    ? { nama: "", noMatrik: "", jantina: "L", program: ui.prog || "DAT", tahun: ui.year, cgpa: 3.0, responded: true, status: "Bekerja", sektor: "Swasta", gaji: GAJI[1], sepadan: "Ya", tempoh: "≤ 6 bulan", lanjut: "" }
    : db.records.find((x) => x.id === ui.editing);
  if (!r) return "";
  const sel = (name, opts, val, blank) => `<select name="${name}">${blank ? `<option value="">${blank}</option>` : ""}${opts.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  return `
    <section class="panel">
      <h2>${ui.editing === "new" ? "➕ Tambah rekod graduan" : "✏️ Kemas kini rekod"}</h2>
      <p class="sub">Medan sektor, gaji, sepadan dan tempoh hanya dikira jika status = Bekerja.</p>
      <form data-form="record">
        <div class="form-grid">
          <label class="field">Nama<input type="text" name="nama" value="${esc(r.nama)}" required></label>
          <label class="field">No. matrik<input type="text" name="noMatrik" value="${esc(r.noMatrik)}" required></label>
          <label class="field">Jantina${sel("jantina", ["L", "P"], r.jantina)}</label>
          <label class="field">Program<select name="program">${PROGRAMS.map((p) => `<option value="${p.code}" ${p.code === r.program ? "selected" : ""}>${p.code}</option>`).join("")}</select></label>
          <label class="field">Tahun graduasi${sel("tahun", YEARS.map(String), String(r.tahun))}</label>
          <label class="field">CGPA<input type="number" name="cgpa" min="0" max="4" step="0.01" value="${r.cgpa}"></label>
          <label class="field">Jawab SKPG?${sel("responded", ["Ya", "Tidak"], r.responded ? "Ya" : "Tidak")}</label>
          <label class="field">Status${sel("status", STATUS, r.status, "—")}</label>
          <label class="field">Sektor${sel("sektor", SEKTOR, r.sektor, "—")}</label>
          <label class="field">Julat gaji${sel("gaji", GAJI, r.gaji, "—")}</label>
          <label class="field">Sepadan bidang?${sel("sepadan", ["Ya", "Tidak"], r.sepadan, "—")}</label>
          <label class="field">Tempoh dapat kerja${sel("tempoh", ["≤ 6 bulan", "> 6 bulan"], r.tempoh, "—")}</label>
          <label class="field">Melanjutkan ke${sel("lanjut", LANJUT, r.lanjut, "—")}</label>
        </div>
        <div class="row"><button class="btn" type="submit">💾 Simpan</button><button class="btn ghost" type="button" data-act="cancelEdit">Batal</button></div>
      </form>
    </section>`;
}

function vData() {
  const list = dataFiltered();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  ui.page = Math.min(ui.page, pages);
  const slice = list.slice((ui.page - 1) * PAGE_SIZE, ui.page * PAGE_SIZE);
  return `
    ${editorHTML()}
    <section class="panel">
      <div class="panel-head">
        <div class="row">
          <select data-change="year">${YEARS.map((y) => `<option ${y === ui.year ? "selected" : ""}>${y}</option>`).join("")}</select>
          <select data-change="prog"><option value="">Semua program</option>${PROGRAMS.map((p) => `<option value="${p.code}" ${p.code === ui.prog ? "selected" : ""}>${p.code}</option>`).join("")}</select>
          <select data-change="fStatus"><option value="">Semua status</option>${STATUS.map((s) => `<option ${s === ui.fStatus ? "selected" : ""}>${s}</option>`).join("")}<option value="_tiada" ${ui.fStatus === "_tiada" ? "selected" : ""}>Tidak menjawab</option></select>
          <input type="text" placeholder="🔍 Cari nama / no. matrik" value="${esc(ui.q)}" data-input="q" style="min-width:200px">
        </div>
        <div class="row">
          <button class="btn small" data-act="newRecord">+ Tambah graduan</button>
          <button class="btn ghost small" data-act="exportData">↓ Eksport CSV</button>
        </div>
      </div>
      <div id="dataTable">${dataTableHTML(slice, list.length, pages)}</div>
    </section>`;
}

function dataTableHTML(slice, total, pages) {
  if (!total) return `<p class="empty">Tiada rekod sepadan carian.</p>`;
  return `<table>
    <thead><tr><th>No. matrik</th><th>Nama</th><th>Program</th><th class="num">CGPA</th><th>Status</th><th>Sektor</th><th>Gaji</th><th>Sepadan</th><th></th></tr></thead>
    <tbody>${slice.map((r) => `<tr>
      <td style="color:var(--muted);font-size:.8rem">${esc(r.noMatrik)}</td>
      <td>${esc(r.nama)}<small>${r.jantina === "L" ? "Lelaki" : "Perempuan"}</small></td>
      <td><strong style="color:var(--c1)">${esc(r.program)}</strong></td>
      <td class="num">${Number(r.cgpa).toFixed(2)}</td>
      <td>${r.responded ? esc(r.status || "—") : `<span class="pill">Tidak menjawab</span>`}</td>
      <td>${esc(r.sektor || "—")}</td><td>${esc(r.gaji || "—")}</td><td>${esc(r.sepadan || "—")}</td>
      <td style="white-space:nowrap">
        <button class="link-btn" data-act="editRecord" data-id="${esc(r.id)}">Edit</button>
        <button class="link-btn danger" data-act="deleteRecord" data-id="${esc(r.id)}">Padam</button>
      </td>
    </tr>`).join("")}</tbody></table>
    <div class="pager">
      <span>${fmtN(total)} rekod · halaman ${ui.page} / ${pages}</span>
      <div class="row">
        <button class="btn ghost small" data-act="page" data-d="-1" ${ui.page <= 1 ? "disabled" : ""}>‹ Sebelum</button>
        <button class="btn ghost small" data-act="page" data-d="1" ${ui.page >= pages ? "disabled" : ""}>Seterusnya ›</button>
      </div>
    </div>`;
}

function vSasaran() {
  const T = db.targets;
  return `
    <section class="panel">
      <h2>Sasaran KPI</h2>
      <p class="sub">Tetapkan sasaran (%) untuk setiap KPI. Status Capai / Hampir / Tidak capai dikira berdasarkan nilai ini.</p>
      <form data-form="targets">
        <table>
          <thead><tr><th>KPI</th><th>Formula</th><th class="num">Sasaran (%)</th></tr></thead>
          <tbody>${KPI_DEF.map((d) => `<tr>
            <td><span style="margin-right:6px">${d.icon}</span><strong>${d.name}</strong></td>
            <td class="hint">${esc(d.formula)}</td>
            <td class="num"><input type="number" name="${d.key}" min="0" max="100" step="0.5" value="${T[d.key]}" style="width:90px"></td>
          </tr>`).join("")}</tbody>
        </table>
        <div class="row" style="margin-top:16px">
          <button class="btn" type="submit">💾 Simpan sasaran</button>
          <button class="btn ghost" type="button" data-act="resetTargets">↺ Set semula ke asal</button>
        </div>
      </form>
    </section>
    <section class="panel">
      <h2>Tetapan sistem</h2>
      <form data-form="settings" class="row">
        <label class="field" style="flex:1">Nama institusi (paparan)<input type="text" name="institusi" value="${esc(db.institusi)}" required></label>
        <button class="btn" type="submit" style="align-self:flex-end">Simpan</button>
      </form>
    </section>
    <section class="panel">
      <h2>Data dummy</h2>
      <p class="sub">Jana semula set data dummy baharu (${YEARS[0]}–${YEARS[YEARS.length - 1]}, 8 program). Semua perubahan pada Data Graduan akan hilang.</p>
      <div class="row">
        <label class="field">Nombor benih<input type="number" id="seed" value="2026" style="width:120px"></label>
        <button class="btn danger" data-act="regenerate" style="align-self:flex-end">🔄 Jana semula data dummy</button>
      </div>
    </section>`;
}

function vLaporan() {
  const T = db.targets;
  const k = calc(filterRecs(ui.year, ui.prog));
  const prev = calc(filterRecs(ui.year - 1, ui.prog));
  const perProg = PROGRAMS.map((p) => ({ p, k: calc(filterRecs(ui.year, p.code)) })).filter((x) => x.k.responden);
  const sorted = [...perProg].sort((a, b) => b.k.gm - a.k.gm);
  const below = perProg.filter((x) => x.k.gm < T.gm);
  const achieved = KPI_DEF.filter((d) => (kpiVal(k, d.key) ?? -1) >= T[d.key]);
  const diff = (key) => { const a = kpiVal(k, key), b = kpiVal(prev, key); return a != null && b != null && prev.graduan ? a - b : null; };
  const dTxt = (key) => { const d = diff(key); return d == null ? "" : ` (${d >= 0 ? "naik" : "turun"} ${Math.abs(d).toFixed(1)} mata berbanding ${ui.year - 1})`; };
  const today = new Date().toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" });

  return `
    <div class="row no-print" style="margin-bottom:16px">
      <button class="btn" data-act="print">🖨️ Cetak / Simpan PDF</button>
    </div>
    <section class="panel report">
      <div class="report-head">
        <span class="badge dummy">DATA DUMMY – BUKAN DATA SEBENAR</span>
        <h1 style="margin-top:10px">Laporan KPI SKPG ${ui.year}</h1>
        <div class="hint">${esc(db.institusi)} · ${ui.prog ? ui.prog + " – " + esc(progName(ui.prog)) : "Semua program"} · dijana ${today}</div>
      </div>

      <h2>1. Ringkasan Eksekutif</h2>
      <p>Daripada <b>${fmtN(k.graduan)}</b> graduan kohort ${ui.year}, seramai <b>${fmtN(k.responden)}</b> menjawab SKPG (kadar respons ${fmtP(k.resp)}).
      Kebolehpasaran graduan (GM) ialah <b>${fmtP(k.gm)}</b>${dTxt("gm")} berbanding sasaran ${T.gm}%, manakala kadar bekerja (GE) ialah <b>${fmtP(k.ge)}</b>${dTxt("ge")} berbanding sasaran ${T.ge}%.
      Sebanyak <b>${achieved.length} daripada ${KPI_DEF.length}</b> KPI mencapai sasaran.</p>

      <h2>2. Pencapaian KPI</h2>
      <table>
        <thead><tr><th>KPI</th><th class="num">Sasaran</th><th class="num">${ui.year - 1}</th><th class="num">${ui.year}</th><th>Status</th></tr></thead>
        <tbody>${KPI_DEF.map((d) => `<tr>
          <td>${d.icon} ${d.name}</td>
          <td class="num">${T[d.key]}%</td>
          <td class="num" style="color:var(--muted)">${fmtP(kpiVal(prev, d.key))}</td>
          <td class="num"><b>${fmtP(kpiVal(k, d.key))}</b></td>
          <td>${statusPill(kpiVal(k, d.key), T[d.key])}</td>
        </tr>`).join("")}</tbody>
      </table>

      ${ui.prog ? "" : `
      <h2>3. Pencapaian mengikut program</h2>
      <table>
        <thead><tr><th>Program</th><th class="num">Responden</th><th class="num">GE</th><th class="num">GM</th><th>Status GM</th></tr></thead>
        <tbody>${sorted.map(({ p, k }) => `<tr><td><b>${p.code}</b> – ${esc(p.name)}</td><td class="num">${fmtN(k.responden)}</td><td class="num">${fmtP(k.ge)}</td><td class="num">${fmtP(k.gm)}</td><td>${statusPill(k.gm, T.gm)}</td></tr>`).join("")}</tbody>
      </table>
      <ul>
        ${sorted.length ? `<li>GM tertinggi: <b>${sorted[0].p.code}</b> (${fmtP(sorted[0].k.gm)}); terendah: <b>${sorted[sorted.length - 1].p.code}</b> (${fmtP(sorted[sorted.length - 1].k.gm)}).</li>` : ""}
        <li>${below.length ? `Program di bawah sasaran GM: <b>${below.map((x) => x.p.code).join(", ")}</b>.` : "Semua program mencapai sasaran GM."}</li>
      </ul>`}

      <h2>${ui.prog ? "3" : "4"}. Profil graduan bekerja</h2>
      <ul>
        <li>${fmtP(k.sepadan)} bekerja dalam bidang yang sepadan dengan pengajian (sasaran ${T.sepadan}%).</li>
        <li>${fmtP(k.gajiKpi)} menerima gaji melebihi RM2,000 (sasaran ${T.gaji}%).</li>
        <li>${fmtP(k.tempoh)} mendapat pekerjaan dalam tempoh 6 bulan (sasaran ${T.tempoh}%).</li>
        <li>Sektor utama: ${Object.entries(k.sektor).sort((a, b) => b[1] - a[1]).map(([s, v]) => `${s} ${fmtP(pct(v, k.bekerja))}`).join(", ")}.</li>
      </ul>

      <h2>${ui.prog ? "4" : "5"}. Cadangan tindakan</h2>
      <ul>
        ${below.length && !ui.prog ? `<li>Program ${below.map((x) => x.p.code).join(", ")}: perkukuh jaringan industri, program penempatan kerja dan kerjasama dengan majikan.</li>` : ""}
        ${(k.resp ?? 0) < T.resp ? `<li>Tingkatkan kadar respons melalui hebahan awal dan susulan kepada graduan sebelum konvokesyen.</li>` : ""}
        ${(k.sepadan ?? 0) < T.sepadan ? `<li>Selaraskan kurikulum dan latihan industri dengan keperluan majikan bagi meningkatkan kerja sepadan bidang.</li>` : ""}
        ${(k.gajiKpi ?? 0) < T.gaji ? `<li>Galakkan pensijilan profesional dan kemahiran tambahan untuk meningkatkan tawaran gaji graduan.</li>` : ""}
        <li>Pantau KPI setiap suku tahun menggunakan sistem ini.</li>
      </ul>
      <p class="hint">Nota: laporan ini dijana daripada data dummy untuk tujuan demonstrasi sistem sahaja.</p>
    </section>`;
}

const VIEWS = { dashboard: vDashboard, analisis: vAnalisis, program: vProgram, data: vData, sasaran: vSasaran, laporan: vLaporan };

// ================================================================ ACTIONS
function downloadCsv(name, rows) {
  const csv = "\uFEFF" + rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name; a.click();
}

const actions = {
  nav: (d) => { ui.view = d.view; ui.editing = null; render(); window.scrollTo(0, 0); },
  page: (d) => { ui.page += +d.d; render(); },
  newRecord: () => { ui.editing = "new"; render(); window.scrollTo(0, 0); },
  editRecord: (d) => { ui.editing = d.id; render(); window.scrollTo(0, 0); },
  cancelEdit: () => { ui.editing = null; render(); },
  deleteRecord: (d) => {
    const r = db.records.find((x) => x.id === d.id);
    if (!r || !confirm(`Padam rekod ${r.nama} (${r.noMatrik})?`)) return;
    db.records = db.records.filter((x) => x.id !== d.id); save(); render(); toast("Rekod dipadam");
  },
  exportData: () => {
    const cols = ["noMatrik", "nama", "jantina", "program", "tahun", "cgpa", "responded", "status", "sektor", "gaji", "sepadan", "tempoh", "lanjut"];
    downloadCsv(`SKPG_dummy_${ui.year}.csv`, [cols, ...dataFiltered().map((r) => cols.map((c) => (c === "responded" ? (r[c] ? "Ya" : "Tidak") : r[c])))]);
  },
  exportProgram: () => {
    const head = ["Program", "Graduan", "Responden", "Kadar respons %", ...STATUS, "GE %", "GM %"];
    const line = (label, k) => [label, k.graduan, k.responden, k.resp?.toFixed(1), ...STATUS.map((s) => k.status[s]), k.ge?.toFixed(1), k.gm?.toFixed(1)];
    downloadCsv(`SKPG_program_${ui.year}.csv`, [head, ...PROGRAMS.map((p) => line(p.code, calc(filterRecs(ui.year, p.code)))), line("Jumlah", calc(filterRecs(ui.year, "")))]);
  },
  resetTargets: () => { db.targets = { ...DEFAULT_TARGETS }; save(); render(); toast("Sasaran diset semula"); },
  regenerate: () => {
    if (!confirm("Jana semula semua data dummy? Perubahan pada rekod akan hilang.")) return;
    db.records = generateDummy(+$("#seed").value || 2026); save(); render(); toast("Data dummy dijana semula");
  },
  print: () => window.print(),
  logout: () => {
    if (!confirm("Log keluar daripada sistem?")) return;
    authClear(); showLogin(); toast("Anda telah log keluar.");
  },
};

const forms = {
  record: (f) => {
    const g = (n) => f.elements[n].value;
    const rec = {
      nama: g("nama").trim(), noMatrik: g("noMatrik").trim().toUpperCase(), jantina: g("jantina"), program: g("program"),
      tahun: +g("tahun"), cgpa: Math.min(4, Math.max(0, +g("cgpa") || 0)), responded: g("responded") === "Ya",
      status: g("status"), sektor: g("sektor"), gaji: g("gaji"), sepadan: g("sepadan"), tempoh: g("tempoh"), lanjut: g("lanjut"),
    };
    if (!rec.responded) Object.assign(rec, { status: "", sektor: "", gaji: "", sepadan: "", tempoh: "", lanjut: "" });
    if (rec.status !== "Bekerja") Object.assign(rec, { sektor: "", gaji: "", sepadan: "", tempoh: "" });
    if (rec.status !== "Melanjutkan Pengajian") rec.lanjut = "";
    if (rec.responded && !rec.status) { alert("Sila pilih status untuk graduan yang menjawab SKPG."); return; }
    if (ui.editing === "new") db.records.push({ id: "G" + Date.now(), ...rec });
    else Object.assign(db.records.find((x) => x.id === ui.editing), rec);
    ui.editing = null; save(); render(); toast("Rekod disimpan – KPI dikemas kini");
  },
  targets: (f) => {
    KPI_DEF.forEach((d) => { const v = parseFloat(f.elements[d.key].value); if (!isNaN(v)) db.targets[d.key] = Math.min(100, Math.max(0, v)); });
    save(); render(); toast("Sasaran disimpan");
  },
  settings: (f) => { db.institusi = f.elements.institusi.value.trim() || db.institusi; save(); render(); toast("Tetapan disimpan"); },
};

const changes = {
  year: (el) => { ui.year = +el.value; ui.page = 1; render(); },
  prog: (el) => { ui.prog = el.value; ui.page = 1; render(); },
  fStatus: (el) => { ui.fStatus = el.value; ui.page = 1; render(); },
};
const inputs = {
  q: (el) => {
    ui.q = el.value; ui.page = 1;
    const list = dataFiltered();
    $("#dataTable").innerHTML = dataTableHTML(list.slice(0, PAGE_SIZE), list.length, Math.max(1, Math.ceil(list.length / PAGE_SIZE)));
  },
};

app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el.dataset, el); }
});
app.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]");
  if (f && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f); }
});
app.addEventListener("change", (e) => {
  const el = e.target.closest("[data-change]");
  if (el && changes[el.dataset.change]) changes[el.dataset.change](el);
});
app.addEventListener("input", (e) => {
  const el = e.target.closest("[data-input]");
  if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el);
});

// Initialise theme before first render so there's no flash
themeInit();
render();
