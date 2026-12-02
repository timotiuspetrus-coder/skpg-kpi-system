// =====================================================================
//  Sistem KPI SKPG (Kajian Pengesanan Graduan)
//  KPI: GE, GM, kadar respons, kerja sepadan bidang, gaji > RM2,000,
//       dapat kerja dalam 6 bulan
//  SEMUA DATA DI SINI ADALAH DATA DUMMY (dijana secara rawak).
//  Data disimpan dalam pelayar (localStorage).
// =====================================================================

const STORAGE_KEY = "skpg-kpi-system-v1";
const AUTH_KEY    = "skpg-auth-session";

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
  return backfillLokasi(recs);
}

// ---------------------------------------------------------------- LOKASI PEKERJAAN (dummy)
// Where employed graduates work. Sarawak is split by division; other states shown as one point.
// w = relative weight used to generate dummy locations.
const LOKASI = [
  { n: "Kuching", r: "Sarawak", lat: 1.553, lng: 110.359, w: 15 },
  { n: "Miri", r: "Sarawak", lat: 4.399, lng: 113.991, w: 10 },
  { n: "Bintulu", r: "Sarawak", lat: 3.171, lng: 113.042, w: 9 },
  { n: "Sibu", r: "Sarawak", lat: 2.288, lng: 111.831, w: 9 },
  { n: "Mukah", r: "Sarawak", lat: 2.898, lng: 112.091, w: 8 },
  { n: "Samarahan", r: "Sarawak", lat: 1.400, lng: 110.560, w: 3 },
  { n: "Sarikei", r: "Sarawak", lat: 2.126, lng: 111.517, w: 3 },
  { n: "Kapit", r: "Sarawak", lat: 2.017, lng: 112.933, w: 2 },
  { n: "Sri Aman", r: "Sarawak", lat: 1.237, lng: 111.462, w: 2 },
  { n: "Betong", r: "Sarawak", lat: 1.416, lng: 111.530, w: 1.5 },
  { n: "Serian", r: "Sarawak", lat: 1.100, lng: 110.420, w: 1.5 },
  { n: "Limbang", r: "Sarawak", lat: 4.750, lng: 115.008, w: 1.5 },
  { n: "Sabah", r: "Sabah & Labuan", lat: 5.978, lng: 116.075, w: 3 },
  { n: "Labuan", r: "Sabah & Labuan", lat: 5.280, lng: 115.240, w: 1 },
  { n: "Selangor", r: "Semenanjung", lat: 3.073, lng: 101.518, w: 8 },
  { n: "Kuala Lumpur", r: "Semenanjung", lat: 3.139, lng: 101.687, w: 7 },
  { n: "Johor", r: "Semenanjung", lat: 1.492, lng: 103.741, w: 4 },
  { n: "Pulau Pinang", r: "Semenanjung", lat: 5.414, lng: 100.329, w: 2 },
  { n: "Perak", r: "Semenanjung", lat: 4.598, lng: 101.090, w: 1.5 },
  { n: "Putrajaya", r: "Semenanjung", lat: 2.926, lng: 101.696, w: 1 },
  { n: "Negeri Sembilan", r: "Semenanjung", lat: 2.726, lng: 101.938, w: 1 },
  { n: "Melaka", r: "Semenanjung", lat: 2.189, lng: 102.250, w: 1 },
  { n: "Pahang", r: "Semenanjung", lat: 3.808, lng: 103.326, w: 1 },
  { n: "Kedah", r: "Semenanjung", lat: 6.121, lng: 100.369, w: 0.8 },
  { n: "Terengganu", r: "Semenanjung", lat: 5.329, lng: 103.137, w: 0.5 },
  { n: "Kelantan", r: "Semenanjung", lat: 6.125, lng: 102.238, w: 0.5 },
  { n: "Perlis", r: "Semenanjung", lat: 6.440, lng: 100.198, w: 0.2 },
  { n: "Singapura", r: "Luar Negara", lat: 1.352, lng: 103.820, w: 2 },
  { n: "Brunei", r: "Luar Negara", lat: 4.903, lng: 114.940, w: 2 },
];
const REGIONS = ["Sarawak", "Semenanjung", "Sabah & Labuan", "Luar Negara"];
const REGION_COLOR = { "Sarawak": "#4f46e5", "Semenanjung": "#0d9488", "Sabah & Labuan": "#f59e0b", "Luar Negara": "#e11d48" };
const LOKASI_W = LOKASI.reduce((a, l) => a + l.w, 0);
const lokasiInfo = (name) => LOKASI.find((l) => l.n === name);

// Location is derived from the record id with its own seed, so adding it does not change any other dummy value.
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function dummyLokasi(id) {
  let x = rng(hashStr(id))() * LOKASI_W;
  for (const l of LOKASI) { x -= l.w; if (x <= 0) return l.n; }
  return LOKASI[0].n;
}
function backfillLokasi(records) {
  records.forEach((rec) => {
    if (rec.status === "Bekerja" && !rec.lokasi) rec.lokasi = dummyLokasi(rec.id);
    if (rec.status !== "Bekerja") rec.lokasi = "";
  });
  return records;
}

// ---------------------------------------------------------------- store
let db = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (s && Array.isArray(s.records)) { backfillLokasi(s.records); return s; }
  } catch (e) { /* ignore */ }
  return { records: generateDummy(), targets: { ...DEFAULT_TARGETS }, institusi: "Politeknik Contoh (Data Dummy)" };
}
function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }

// ---------------------------------------------------------------- KPI engine
function calc(records) {
  const k = { graduan: records.length, responden: 0, status: {}, sektor: {}, gaji: {}, lanjut: {}, lokasi: {} };
  LOKASI.forEach((l) => (k.lokasi[l.n] = 0));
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
      if (k.lokasi[r.lokasi] !== undefined) k.lokasi[r.lokasi]++;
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
  if (ui.view === "dashboard") initLokasiMap();
  else if (lokasiMap) { lokasiMap.remove(); lokasiMap = null; }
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
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--line)" stroke-width="8"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="8"
      stroke-dasharray="${dash} ${circ}" stroke-dashoffset="0"
      transform="rotate(${rot} ${cx} ${cy})" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="10"
      stroke-dasharray="1.5 ${circ - 1.5}" stroke-dashoffset="${-(tDash - 0.75)}"
      transform="rotate(${rot} ${cx} ${cy})"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="800" font-family="Segoe UI,sans-serif">${value != null ? value.toFixed(0) + "%" : "—"}</text>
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
    <span><i style="background:var(--c1)"></i>Capai</span>
    <span><i style="background:var(--warn)"></i>Hampir</span>
    <span><i style="background:var(--bad)"></i>Bawah sasaran</span>
    <span><i style="background:var(--ink);width:2px;border-radius:1px"></i>Sasaran ${target}%</span>
  </div>`;
}

function lineChart(series, labels, minY = 50) {
  const W = 600, H = 270, L = 40, R = 16, T = 14, B = 28;
  const x = (i) => L + (i * (W - L - R)) / (labels.length - 1);
  const y = (v) => T + ((100 - v) * (H - T - B)) / (100 - minY);
  const grid = [minY, minY + (100 - minY) / 2, 100].map((g) =>
    `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/>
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
    return `<defs><linearGradient id="${areaId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.color}" stop-opacity=".07"/><stop offset="100%" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>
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
// ---- dashboard helpers
const KPI_SHORT = { ge: "GE", gm: "GM", resp: "Respons", sepadan: "Sepadan", gaji: "Gaji > 2K", tempoh: "≤ 6 bln" };
const stCls = (v, t) => (v == null ? "na" : v >= t ? "ok" : v >= t - 5 ? "mid" : "no");
const KC_COLOR = { ok: "var(--good)", mid: "var(--warn)", no: "var(--bad)", na: "var(--muted)" };

function sparkline(values, target, color) {
  const W = 120, H = 40, p = 4;
  const nums = values.filter((v) => v != null).concat(target);
  const min = Math.min(...nums) - 2, max = Math.max(...nums) + 2;
  const x = (i) => p + (i * (W - 2 * p)) / (values.length - 1);
  const y = (v) => H - p - ((v - min) * (H - 2 * p)) / (max - min || 1);
  const pts = values.map((v, i) => (v == null ? null : [x(i), y(v)])).filter(Boolean);
  const last = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <line x1="${p}" x2="${W - p}" y1="${y(target)}" y2="${y(target)}" style="stroke:var(--muted)" stroke-dasharray="3 3" stroke-width="1"/>
    <polyline fill="none" style="stroke:${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((q) => q.join(",")).join(" ")}"/>
    ${last ? `<circle cx="${last[0]}" cy="${last[1]}" r="3.4" style="fill:${color}"/>` : ""}
  </svg>`;
}

function heroRing(achieved, total) {
  const r = 44, c = 2 * Math.PI * r, f = total ? achieved / total : 0;
  return `<svg width="112" height="112" viewBox="0 0 112 112" style="flex:none" role="img" aria-label="${achieved} daripada ${total} KPI dicapai">
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="11"/>
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 56 56)"/>
    <text x="56" y="60" text-anchor="middle" fill="#fff" style="font-size:26px;font-weight:800">${achieved}/${total}</text>
    <text x="56" y="77" text-anchor="middle" fill="#fff" opacity=".85" style="font-size:10px">KPI dicapai</text>
  </svg>`;
}

function donutChart(parts, total) {
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  const segs = parts.map((pp) => {
    const len = total ? (c * pp.v) / total : 0;
    const s = `<circle cx="70" cy="70" r="${r}" fill="none" style="stroke:${pp.color}" stroke-width="18" stroke-dasharray="${Math.max(0, len - 1.5)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${esc(pp.label)}: ${fmtN(pp.v)}</title></circle>`;
    off += len;
    return s;
  }).join("");
  return `<svg class="donut-svg" viewBox="0 0 140 140" role="img" aria-label="Status pekerjaan">
    <circle cx="70" cy="70" r="${r}" fill="none" style="stroke:var(--panel-2)" stroke-width="18"/>${segs}
    <text x="70" y="69" text-anchor="middle" style="fill:var(--ink);font-size:20px;font-weight:800">${fmtN(total)}</text>
    <text x="70" y="86" text-anchor="middle" style="fill:var(--muted);font-size:10px">responden</text>
  </svg>`;
}

// ---- Lokasi pekerjaan: map + breakdown
let lokasiMap = null;
let mapPoints = [];

function lokasiSection(k, scope) {
  const total = k.bekerja || 0;
  mapPoints = LOKASI.map((l) => ({ ...l, v: k.lokasi[l.n] || 0, p: pct(k.lokasi[l.n] || 0, total) })).filter((d) => d.v > 0);
  const byRegion = REGIONS.map((rg) => ({ rg, v: mapPoints.filter((d) => d.r === rg).reduce((a, d) => a + d.v, 0) }));
  const top = [...mapPoints].sort((a, b) => b.v - a.v).slice(0, 8);
  const maxTop = Math.max(1, ...top.map((d) => d.v));
  const sarawak = byRegion[0];
  return `
    <div class="section-title">Lokasi pekerjaan graduan</div>
    <div class="grid-2-1">
      <section class="panel">
        <h2>Peta lokasi pekerjaan</h2>
        <p class="sub">Kohort ${ui.year} · ${esc(scope)} · saiz bulatan = bilangan graduan bekerja · halakan tetikus pada bulatan untuk butiran</p>
        <div id="lokasiMap" class="map-box" role="img" aria-label="Peta lokasi pekerjaan graduan"></div>
        <div class="legend">${REGIONS.map((rg) => `<span><i style="background:${REGION_COLOR[rg]};border-radius:50%"></i>${rg}</span>`).join("")}</div>
      </section>
      <section class="panel">
        <h2>Taburan lokasi</h2>
        <p class="sub">${fmtN(total)} graduan bekerja</p>
        <div class="kekal">
          <div class="big" style="color:${REGION_COLOR.Sarawak}">${fmtP(pct(sarawak.v, total))}</div>
          <div><b>kekal bekerja di Sarawak</b><span>${fmtN(sarawak.v)} daripada ${fmtN(total)} graduan</span></div>
        </div>
        <div class="region-bar">${byRegion.map((x) => `<div style="flex:${x.v};background:${REGION_COLOR[x.rg]}" title="${x.rg}: ${fmtN(x.v)}"></div>`).join("")}</div>
        <div class="region-list">${byRegion.map((x) => `<div><span><i style="background:${REGION_COLOR[x.rg]}"></i>${x.rg}</span><b>${fmtN(x.v)}</b><span class="p">${fmtP(pct(x.v, total))}</span></div>`).join("")}</div>
        <div class="top-title">Lokasi teratas</div>
        <div class="dist">${top.map((d) => `<div class="dist-row">
          <div><div>${esc(d.n)}${d.r === "Sarawak" ? "" : ` <span class="hint">· ${esc(d.r)}</span>`}</div><div class="bar-mini" style="width:${(d.v / maxTop) * 100}%;background:${REGION_COLOR[d.r]}"></div></div>
          <span class="num" style="text-align:right;color:var(--text2)">${fmtN(d.v)}</span>
          <span class="hint" style="text-align:right">${fmtP(d.p)}</span></div>`).join("") || `<p class="empty">Tiada graduan bekerja.</p>`}</div>
      </section>
    </div>`;
}

function initLokasiMap() {
  if (lokasiMap) { lokasiMap.remove(); lokasiMap = null; }
  const el = document.getElementById("lokasiMap");
  if (!el) return;
  if (typeof L === "undefined") {
    el.innerHTML = `<div class="map-off">🗺️ Peta memerlukan sambungan internet.<br><span>Taburan lokasi di sebelah masih tepat.</span></div>`;
    return;
  }
  lokasiMap = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25, attributionControl: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 12, minZoom: 4,
  }).addTo(lokasiMap);
  lokasiMap.fitBounds([[0.6, 99.8], [7.2, 119.4]], { padding: [10, 10] });
  const max = Math.max(1, ...mapPoints.map((d) => d.v));
  // biggest first so small bubbles stay clickable on top
  [...mapPoints].sort((a, b) => b.v - a.v).forEach((d) => {
    L.circleMarker([d.lat, d.lng], {
      radius: 4 + 13 * Math.sqrt(d.v / max), color: "#ffffff", weight: 1.5,
      fillColor: REGION_COLOR[d.r], fillOpacity: 0.72,
    }).bindTooltip(`<b>${esc(d.n)}</b> <span style="color:#6b7591">· ${esc(d.r)}</span><br>${fmtN(d.v)} graduan · ${fmtP(d.p)}`, { direction: "top", offset: [0, -4] })
      .addTo(lokasiMap);
  });
}

function vDashboard() {
  const T = db.targets;
  const k = calc(filterRecs(ui.year, ui.prog));
  const prev = calc(filterRecs(ui.year - 1, ui.prog));
  const hasPrev = prev.graduan > 0;
  const trend = YEARS.map((y) => calc(filterRecs(y, ui.prog)));
  const perProg = PROGRAMS.map((p) => ({ p, k: calc(filterRecs(ui.year, p.code)) }));
  const achieved = KPI_DEF.filter((d) => stCls(kpiVal(k, d.key), T[d.key]) === "ok");
  const missed = KPI_DEF.filter((d) => stCls(kpiVal(k, d.key), T[d.key]) === "no");
  const scope = ui.prog ? `${ui.prog} – ${progName(ui.prog)}` : "Semua program";
  const headline = achieved.length === KPI_DEF.length ? "Semua KPI mencapai sasaran 🎉"
    : missed.length === 0 ? "Hampir mencapai semua sasaran"
    : missed.length === 1 ? "Kebanyakan KPI hampir mencapai sasaran"
    : missed.length <= 3 ? "Beberapa KPI perlu perhatian"
    : "KPI memerlukan tindakan segera";
  const dPts = (a, b) => (a == null || b == null || !hasPrev) ? "" :
    `<span class="delta ${a - b >= 0 ? "up" : "down"}">${a - b >= 0 ? "▲" : "▼"} ${Math.abs(a - b).toFixed(1)} mata</span> vs ${ui.year - 1}`;
  const dNum = (a, b) => !hasPrev ? "" :
    `<span class="delta ${a - b >= 0 ? "up" : "down"}">${a - b >= 0 ? "▲" : "▼"} ${fmtN(Math.abs(a - b))}</span> vs ${ui.year - 1}`;

  // ---- KPI cards
  const cards = KPI_DEF.map((d) => {
    const v = kpiVal(k, d.key), pv = kpiVal(prev, d.key), t = T[d.key], cls = stCls(v, t);
    const gap = v == null ? null : v - t;
    return `<div class="kpi-card ${cls}" title="${esc(d.formula)}">
      <div class="kpi-top"><div class="kpi-name"><span class="ic">${d.icon}</span>${d.name}</div>${statusPill(v, t)}</div>
      <div class="kpi-mid">
        <div><div class="kpi-val">${fmtP(v)}</div><div class="hint">${dPts(v, pv) || "&nbsp;"}</div></div>
        ${sparkline(trend.map((tk) => kpiVal(tk, d.key)), t, KC_COLOR[cls])}
      </div>
      <div class="kbar"><div class="f" style="width:${Math.min(100, Math.max(0, v || 0))}%"></div><div class="t" style="left:calc(${t}% - 1px)" title="Sasaran ${t}%"></div></div>
      <div class="kpi-foot"><span>Sasaran ${t}%</span><span>${gap == null ? "" : gap >= 0 ? `+${gap.toFixed(1)} atas sasaran` : `${Math.abs(gap).toFixed(1)} bawah sasaran`}</span></div>
    </div>`;
  }).join("");

  // ---- Program heatmap (sorted by KPIs achieved, then GM)
  const ranked = perProg.map((x) => ({ ...x, n: KPI_DEF.filter((d) => stCls(kpiVal(x.k, d.key), T[d.key]) === "ok").length }))
    .sort((a, b) => b.n - a.n || (b.k.gm ?? 0) - (a.k.gm ?? 0));
  const heat = `<div class="heat-wrap"><table class="heat">
    <thead><tr><th>Program</th>${KPI_DEF.map((d) => `<th title="${esc(d.name)} – ${esc(d.formula)}">${KPI_SHORT[d.key]}<span>${T[d.key]}%</span></th>`).join("")}<th>Capai</th></tr></thead>
    <tbody>${ranked.map(({ p, k: pk, n }) => `<tr class="${ui.prog === p.code ? "sel" : ""}">
      <td class="prog" data-act="pickProg" data-code="${p.code}" title="${esc(p.name)} – klik untuk tapis"><b>${p.code}</b><small>${esc(p.jabatan)}</small></td>
      ${KPI_DEF.map((d) => { const v = kpiVal(pk, d.key); return `<td class="cell ${stCls(v, T[d.key])}" title="${p.code} · ${esc(d.name)}: ${fmtP(v)}">${v == null ? "—" : v.toFixed(0)}</td>`; }).join("")}
      <td class="score">${n}/${KPI_DEF.length}</td></tr>`).join("")}</tbody></table></div>
    <div class="legend"><span><i style="background:var(--good-bg);border:1px solid var(--good)"></i>Capai</span><span><i style="background:var(--warn-bg);border:1px solid var(--warn)"></i>Hampir (≤ 5 mata)</span><span><i style="background:var(--bad-bg);border:1px solid var(--bad)"></i>Tidak capai</span><span>Klik program untuk tapis papan pemuka</span></div>`;

  // ---- Highlights
  const withData = perProg.filter((x) => x.k.gm != null);
  const byGm = [...withData].sort((a, b) => b.k.gm - a.k.gm);
  const deltas = hasPrev ? KPI_DEF.map((d) => ({ d, v: (kpiVal(k, d.key) ?? 0) - (kpiVal(prev, d.key) ?? 0) })).sort((a, b) => b.v - a.v) : [];
  const belowGm = withData.filter((x) => x.k.gm < T.gm);
  const hl = [];
  if (byGm.length) hl.push({ i: "🏆", t: `GM tertinggi: ${byGm[0].p.code} (${fmtP(byGm[0].k.gm)})`, s: byGm[0].p.name });
  if (byGm.length > 1) { const w = byGm[byGm.length - 1]; hl.push({ i: "🔻", t: `GM terendah: ${w.p.code} (${fmtP(w.k.gm)})`, s: w.k.gm < T.gm ? `${(T.gm - w.k.gm).toFixed(1)} mata di bawah sasaran ${T.gm}%` : "masih mencapai sasaran" }); }
  if (deltas.length && deltas[0].v > 0) hl.push({ i: "📈", t: `Peningkatan terbesar: ${deltas[0].d.name}`, s: `naik ${deltas[0].v.toFixed(1)} mata berbanding ${ui.year - 1}` });
  if (deltas.length && deltas[deltas.length - 1].v < 0) { const w = deltas[deltas.length - 1]; hl.push({ i: "📉", t: `Penurunan terbesar: ${w.d.name}`, s: `turun ${Math.abs(w.v).toFixed(1)} mata berbanding ${ui.year - 1}` }); }
  if (!ui.prog) hl.push({ i: "🎯", t: belowGm.length ? `${belowGm.length} program di bawah sasaran GM` : "Semua program capai sasaran GM", s: belowGm.length ? belowGm.map((x) => x.p.code).join(", ") : `sasaran ${T.gm}%` });

  const parts = STATUS.map((s, i) => ({ label: s, v: k.status[s], color: STATUS_COLOR[i] }));

  return `
    <div class="hero">
      <div class="hero-score">
        ${heroRing(achieved.length, KPI_DEF.length)}
        <div>
          <h2>Kohort ${ui.year} · ${esc(scope)}</h2>
          <div class="headline">${headline}</div>
          <p>Kebolehpasaran ${fmtP(k.gm)} · Kadar bekerja ${fmtP(k.ge)} · Respons ${fmtP(k.resp)}</p>
          <div class="chips">${missed.length ? missed.map((d) => `<span class="chip">⚠ ${esc(KPI_SHORT[d.key])} di bawah sasaran</span>`).join("") : `<span class="chip">✓ Tiada KPI jauh di bawah sasaran</span>`}</div>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hstat"><div class="k"><i style="background:var(--c6)"></i>Jumlah graduan</div><div class="v">${fmtN(k.graduan)}</div><div class="d">${dNum(k.graduan, prev.graduan) || "&nbsp;"}</div></div>
        <div class="hstat"><div class="k"><i style="background:var(--accent)"></i>Responden</div><div class="v">${fmtN(k.responden)}</div><div class="d">kadar respons ${fmtP(k.resp)}</div></div>
        <div class="hstat"><div class="k"><i style="background:var(--good)"></i>Bekerja</div><div class="v" style="color:var(--good)">${fmtN(k.bekerja)}</div><div class="d">${fmtP(pct(k.bekerja, k.responden))} daripada responden</div></div>
        <div class="hstat"><div class="k"><i style="background:var(--bad)"></i>Belum bekerja</div><div class="v" style="color:var(--bad)">${fmtN(k.status["Belum Bekerja"])}</div><div class="d">${fmtP(pct(k.status["Belum Bekerja"], k.responden))} daripada responden</div></div>
      </div>
    </div>

    <div class="section-title">Pencapaian KPI berbanding sasaran</div>
    <div class="kpi-grid">${cards}</div>

    <div class="section-title">Prestasi program</div>
    <div class="grid-2-1">
      <section class="panel">
        <div class="panel-head"><div><h2>Peta haba KPI mengikut program</h2><p class="sub" style="margin:2px 0 0">Kohort ${ui.year} · nilai dalam % · disusun ikut bilangan KPI dicapai</p></div>
          ${ui.prog ? `<button class="btn ghost small" data-act="pickProg" data-code="${ui.prog}">✕ Buang tapisan ${ui.prog}</button>` : ""}</div>
        ${heat}
      </section>
      <section class="panel">
        <h2>Sorotan</h2>
        <p class="sub">Penemuan utama kohort ${ui.year}</p>
        <ul class="insights">${hl.map((h) => `<li><div class="ii">${h.i}</div><div><b>${esc(h.t)}</b><span>${esc(h.s)}</span></div></li>`).join("")}</ul>
      </section>
    </div>

    <div class="section-title">Trend & status pekerjaan</div>
    <div class="grid-2-1">
      <section class="panel">
        <h2>Trend KPI utama ${YEARS[0]}–${YEARS[YEARS.length - 1]}</h2>
        <p class="sub">${esc(scope)} · garis putus = sasaran</p>
        ${lineChart([
          { name: "GM %", color: "var(--c1)", values: trend.map((t) => t.gm), target: T.gm },
          { name: "GE %", color: "var(--c2)", values: trend.map((t) => t.ge), target: T.ge },
          { name: "Respons %", color: "var(--c3)", values: trend.map((t) => t.resp), target: T.resp },
        ], YEARS, 55)}
      </section>
      <section class="panel donut-panel">
        <h2>Status pekerjaan</h2>
        <p class="sub">Kohort ${ui.year} · ${fmtN(k.responden)} responden</p>
        <div class="donut-row">
          ${donutChart(parts, k.responden)}
          <div class="donut-legend">${parts.map((pp) => `<div><span><i style="background:${pp.color}"></i>${pp.label}</span><span class="n">${fmtN(pp.v)}</span><span class="p">${fmtP(pct(pp.v, k.responden))}</span></div>`).join("")}</div>
        </div>
      </section>
    </div>

    <div class="section-title">Profil graduan bekerja</div>
    <div class="grid2">
      <section class="panel">
        <h2>Julat gaji</h2>
        <p class="sub">${fmtN(k.bekerja)} graduan bekerja · ${fmtP(k.gajiKpi)} bergaji melebihi RM2,000</p>
        ${distList(k.gaji, k.bekerja, "var(--c1)")}
      </section>
      <section class="panel">
        <h2>Sektor pekerjaan</h2>
        <p class="sub">${fmtN(k.bekerja)} graduan bekerja</p>
        ${distList(k.sektor, k.bekerja, "var(--c2)")}
      </section>
    </div>
    ${lokasiSection(k, scope)}
    <p class="hint" style="margin-top:14px">⚠ Semua angka adalah data dummy untuk demonstrasi – bukan data SKPG sebenar.</p>`;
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
          <td class="num" style="font-weight:700;color:var(--ink)">${fmtP(v)}</td>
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
    ? { nama: "", noMatrik: "", jantina: "L", program: ui.prog || "DAT", tahun: ui.year, cgpa: 3.0, responded: true, status: "Bekerja", sektor: "Swasta", gaji: GAJI[1], sepadan: "Ya", tempoh: "≤ 6 bulan", lanjut: "", lokasi: "Mukah" }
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
          <label class="field">Lokasi pekerjaan<select name="lokasi"><option value="">—</option>${REGIONS.map((rg) => `<optgroup label="${rg}">${LOKASI.filter((l) => l.r === rg).map((l) => `<option ${l.n === r.lokasi ? "selected" : ""}>${esc(l.n)}</option>`).join("")}</optgroup>`).join("")}</select></label>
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
  pickProg: (d) => { ui.prog = ui.prog === d.code ? "" : d.code; ui.page = 1; render(); },
  newRecord: () => { ui.editing = "new"; render(); window.scrollTo(0, 0); },
  editRecord: (d) => { ui.editing = d.id; render(); window.scrollTo(0, 0); },
  cancelEdit: () => { ui.editing = null; render(); },
  deleteRecord: (d) => {
    const r = db.records.find((x) => x.id === d.id);
    if (!r || !confirm(`Padam rekod ${r.nama} (${r.noMatrik})?`)) return;
    db.records = db.records.filter((x) => x.id !== d.id); save(); render(); toast("Rekod dipadam");
  },
  exportData: () => {
    const cols = ["noMatrik", "nama", "jantina", "program", "tahun", "cgpa", "responded", "status", "sektor", "gaji", "sepadan", "tempoh", "lokasi", "lanjut"];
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
      status: g("status"), sektor: g("sektor"), gaji: g("gaji"), sepadan: g("sepadan"), tempoh: g("tempoh"), lanjut: g("lanjut"), lokasi: g("lokasi"),
    };
    if (!rec.responded) Object.assign(rec, { status: "", sektor: "", gaji: "", sepadan: "", tempoh: "", lanjut: "", lokasi: "" });
    if (rec.status !== "Bekerja") Object.assign(rec, { sektor: "", gaji: "", sepadan: "", tempoh: "", lokasi: "" });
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

render();

// =====================================================================
//  AI CHATBOX ENGINE
//  Answers natural-language questions about KPI data in real-time.
// =====================================================================

(function initAIChat() {
  // ---- DOM refs ----
  const fab       = document.getElementById("ai-chat-fab");
  const panel     = document.getElementById("ai-chat-panel");
  const closeBtn  = document.getElementById("ai-chat-close");
  const body      = document.getElementById("ai-chat-body");
  const form      = document.getElementById("ai-chat-form");
  const input     = document.getElementById("ai-chat-input");
  const suggsEl   = document.getElementById("ai-chat-suggestions");
  const unread    = document.getElementById("ai-chat-unread");

  let isOpen = false;
  let welcomed = false;

  function openChat() {
    isOpen = true;
    panel.classList.add("open");
    fab.classList.add("hidden");
    unread.style.display = "none";
    if (!welcomed) { welcomed = true; showWelcome(); }
    setTimeout(() => input.focus(), 120);
  }
  function closeChat() {
    isOpen = false;
    panel.classList.remove("open");
    fab.classList.remove("hidden");
  }

  fab.addEventListener("click", openChat);
  closeBtn.addEventListener("click", closeChat);

  // ---- Message rendering ----
  function appendMsg(role, html, typing = false) {
    const wrap = document.createElement("div");
    wrap.className = "ai-msg ai-msg-" + role + (typing ? " ai-msg-typing" : "");
    if (role === "bot") {
      wrap.innerHTML = `<div class="ai-msg-avatar">🤖</div><div class="ai-msg-bubble">${html}</div>`;
    } else {
      wrap.innerHTML = `<div class="ai-msg-bubble">${html}</div>`;
    }
    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
    return wrap;
  }

  function showTyping() {
    return appendMsg("bot", `<span class="ai-typing-dots"><span></span><span></span><span></span></span>`, true);
  }

  function removeTyping(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }

  // ---- Suggested questions ----
  const SUGGESTIONS = [
    "Berikan ringkasan KPI tahun ini",
    "Majoriti graduan bekerja di negeri mana?",
    "Program mana paling lemah?",
    "Berapa ramai kekal di Sarawak?",
    "Trend GE 3 tahun lepas",
    "Bagaimana kadar respons SKPG?",
    "Perbandingan semua program",
    "Cadangan untuk tingkatkan KPI",
    "Pecahkan data mengikut sektor",
    "Siapa graduan bergaji > RM2,000?",
  ];

  function renderSuggestions(list) {
    suggsEl.innerHTML = list.map(s =>
      `<button class="ai-sugg-btn" type="button">${s}</button>`
    ).join("");
  }

  suggsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".ai-sugg-btn");
    if (btn) { input.value = btn.textContent; handleSend(); }
  });

  // ---- Welcome message ----
  function showWelcome() {
    const k = calc(filterRecs(ui.year, ui.prog));
    const T = db.targets;
    const achieved = KPI_DEF.filter(d => (kpiVal(k, d.key) ?? 0) >= T[d.key]).length;
    appendMsg("bot",
      `Hai! Saya <strong>Pembantu AI KPI SKPG</strong>. 👋<br><br>
       Saya boleh menjawab soalan tentang data graduan, KPI, program, trend, dan memberikan analisis mendalam.<br><br>
       <strong>Status semasa:</strong> Tahun <strong>${ui.year}</strong> — <strong>${achieved}/${KPI_DEF.length}</strong> KPI mencapai sasaran.
       <br><br>Cuba tanya saya sesuatu! ⬇️`
    );
    renderSuggestions(SUGGESTIONS.slice(0, 6));
  }

  // ---- Main send handler ----
  form.addEventListener("submit", (e) => { e.preventDefault(); handleSend(); });

  function handleSend() {
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    suggsEl.innerHTML = "";
    appendMsg("user", escChat(q));
    const typingEl = showTyping();
    setTimeout(() => {
      removeTyping(typingEl);
      const reply = answerQuestion(q);
      appendMsg("bot", reply.html);
      if (reply.suggs && reply.suggs.length) renderSuggestions(reply.suggs);
    }, 480 + Math.random() * 320);
  }

  function escChat(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  // =====================================================================
  //  SMART QUERY ENGINE – reads year / program / gender / status / sector /
  //  salary / location / KPI from the question and answers it directly.
  // =====================================================================
  const PROG_ALIAS = {
    DAT: ["akauntansi", "perakaunan"], DPM: ["pengajian perniagaan", "perniagaan"], DSK: ["kesetiausahaan", "setiausaha"],
    DKA: ["kejuruteraan awam", "sivil"], DEE: ["elektrik"], DTK: ["komunikasi"], DKM: ["mekanikal"], DDT: ["teknologi maklumat", "teknologi digital"],
  };
  const DIM_LABEL = { program: "Program", negeri: "Negeri", lokasi: "Lokasi", sektor: "Sektor", gaji: "Julat gaji", jantina: "Jantina", tahun: "Tahun", status: "Status" };
  const SMART_SUGGS = ["Program mana GE tertinggi?", "Berapa ramai graduan perempuan bekerja di sektor kerajaan?", "Bandingkan DKM dan DPM", "GM 2025 vs 2026"];
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const pctTxt = (a, b) => fmtP(pct(a, b));

  function parseQuery(q) {
    const ql = q.toLowerCase();
    const P = { ql };
    P.years = [...new Set((q.match(/\b20\d\d\b/g) || []).map(Number))].filter((y) => YEARS.includes(y));
    P.badYear = (q.match(/\b20\d\d\b/g) || []).map(Number).find((y) => !YEARS.includes(y)) || null;
    if (!P.years.length && /tahun lepas|tahun lalu|last year/.test(ql)) P.years = [ui.year - 1];
    const progPos = (p) => {
      const m = ql.search(new RegExp(`\\b${p.code.toLowerCase()}\\b`));
      const al = (PROG_ALIAS[p.code] || []).map((a) => ql.indexOf(a)).filter((i) => i >= 0);
      return Math.min(...[m, ...al].filter((i) => i >= 0), Infinity);
    };
    P.progs = PROGRAMS.filter((p) => progPos(p) < Infinity).sort((a, b) => progPos(a) - progPos(b)); // keep the user's order
    P.gender = /perempuan|wanita|female/.test(ql) ? "P" : /lelaki|\bmale\b/.test(ql) ? "L" : null;
    P.status = /belum bekerja|tidak bekerja|tak bekerja|menganggur|unemploy/.test(ql) ? "Belum Bekerja"
      : /lanjut|sambung belajar|sambung pengajian|further stud/.test(ql) ? "Melanjutkan Pengajian"
      : /tingkat(kan)? kemahiran|kemahiran/.test(ql) ? "Meningkatkan Kemahiran"
      : /menunggu/.test(ql) ? "Menunggu Penempatan"
      : /tidak menjawab|tak menjawab|tidak respon|tak jawab/.test(ql) ? "_tiada"
      : /bekerja|\bkerja\b|employed/.test(ql) ? "Bekerja" : null;
    P.sektor = /swasta|private/.test(ql) ? "Swasta" : /kerajaan|sektor awam|government/.test(ql) ? "Kerajaan" : /\bglc\b/.test(ql) ? "GLC" : /bekerja sendiri|usahawan|self.?employ/.test(ql) ? "Bekerja Sendiri" : null;
    const over = "(>|lebih|melebihi|atas|above)\\s*(dari(pada)?\\s*)?(rm\\s*)?";
    P.gaji = new RegExp(over + "3[,.]?000").test(ql) ? [GAJI[3]]
      : new RegExp(over + "2[,.]?000").test(ql) || /gaji tinggi/.test(ql) ? [GAJI[2], GAJI[3]]
      : /(<|bawah|kurang|below)\s*(dari(pada)?\s*)?(rm\s*)?1[,.]?500|gaji rendah/.test(ql) ? [GAJI[0]] : null;
    P.sepadan = /tidak sepadan|tak sepadan|luar bidang/.test(ql) ? "Tidak" : /sepadan|dalam bidang|ikut bidang/.test(ql) && !/kadar sepadan|kpi sepadan/.test(ql) ? "Ya" : null;
    P.tempoh = /(dalam|≤|<=?)\s*6 bulan|cepat dapat kerja/.test(ql) ? "≤ 6 bulan" : /(lebih|melebihi|>)\s*(dari(pada)?\s*)?6 bulan|lambat dapat kerja/.test(ql) ? "> 6 bulan" : null;
    P.place = [...LOKASI].sort((a, b) => b.n.length - a.n.length).find((l) => new RegExp(`\\b${l.n.toLowerCase()}\\b`).test(ql)) || null;
    P.region = P.place ? null : /semenanjung/.test(ql) ? "Semenanjung" : /luar negara|overseas/.test(ql) ? "Luar Negara" : /\bsabah\b|labuan/.test(ql) ? "Sabah & Labuan" : /\bsarawak\b/.test(ql) ? "Sarawak" : null;
    P.kpi = /\bge\b|kadar bekerja|employment rate/.test(ql) ? "ge"
      : /\bgm\b|kebolehpasaran|marketab/.test(ql) ? "gm"
      : /kadar respons|respons|response rate/.test(ql) ? "resp"
      : /kadar sepadan|kpi sepadan/.test(ql) ? "sepadan"
      : /kpi gaji/.test(ql) ? "gaji" : /kpi tempoh/.test(ql) ? "tempoh" : null;
    P.cgpa = /cgpa|pngk/.test(ql);
    P.count = /berapa|bilangan|jumlah|ramai|how many|number of/.test(ql);
    P.pct = /peratus|percent|%|nisbah/.test(ql);
    P.rank = /paling|tertinggi|terendah|teratas|majoriti|kebanyakan|terbanyak|terbesar|terkecil|ranking|kedudukan|\btop\b|highest|lowest|\bmost\b|terbaik|terlemah/.test(ql);
    P.asc = /terendah|paling rendah|paling sikit|paling sedikit|paling kurang|terkecil|terlemah|paling lemah|lowest|least/.test(ql);
    P.dim = /program|kursus|jabatan/.test(ql) && !P.progs.length ? "program"
      : /bahagian|daerah|bandar/.test(ql) ? "lokasi"
      : /negeri|lokasi|tempat kerja|di ?mana|where/.test(ql) && !P.place ? "negeri"
      : /sektor|industri/.test(ql) && !P.sektor ? "sektor"
      : /gaji/.test(ql) && !P.gaji && !P.kpi ? "gaji"
      : /jantina|gender/.test(ql) ? "jantina"
      : /tahun mana|kohort mana|tahun apa|which year/.test(ql) ? "tahun"
      : /status/.test(ql) ? "status" : null;
    P.extra = !!(P.gender || (P.status && P.status !== "Bekerja") || P.sektor || P.gaji || P.sepadan || P.tempoh);
    return P;
  }

  // records for a year (null = all years) / program, with the gender filter applied
  function baseRecs(P, year, prog) {
    return db.records.filter((r) => (year == null || r.tahun === year) && (!prog || r.program === prog) && (!P.gender || r.jantina === P.gender));
  }
  const needsEmployed = (P) => !!(P.sektor || P.gaji || P.sepadan || P.tempoh || P.place || P.region);
  const hasOutcome = (P) => !!(P.status || needsEmployed(P));
  function outcomePred(P, skipDim = null, forceEmp = false) {
    const status = skipDim === "status" ? null : (P.status || (forceEmp || needsEmployed(P) ? "Bekerja" : null));
    const skipLoc = skipDim === "lokasi" || skipDim === "negeri";
    return (r) => {
      if (status === "_tiada") return !r.responded;
      if (status && r.status !== status) return false;
      if (P.sektor && skipDim !== "sektor" && r.sektor !== P.sektor) return false;
      if (P.gaji && skipDim !== "gaji" && !P.gaji.includes(r.gaji)) return false;
      if (P.sepadan && r.sepadan !== P.sepadan) return false;
      if (P.tempoh && r.tempoh !== P.tempoh) return false;
      if (P.place && !skipLoc && r.lokasi !== P.place.n) return false;
      if (P.region && !skipLoc && (lokasiInfo(r.lokasi) || {}).r !== P.region) return false;
      return true;
    };
  }
  function describe(P, year, prog, skipDim = null) {
    const bits = [P.gender === "P" ? "graduan perempuan" : P.gender === "L" ? "graduan lelaki" : "graduan"];
    if (prog) bits.push(prog);
    if (year != null) bits.push(String(year));
    const st = skipDim === "status" ? null : (P.status || (needsEmployed(P) || ["negeri", "lokasi", "sektor", "gaji"].includes(skipDim) ? "Bekerja" : null));
    if (st === "_tiada") bits.push("tidak menjawab SKPG"); else if (st) bits.push(st.toLowerCase());
    if (P.sektor && skipDim !== "sektor") bits.push("sektor " + P.sektor);
    if (P.gaji && skipDim !== "gaji") bits.push("gaji " + (P.gaji.length === 2 ? "> RM2,000" : P.gaji[0]));
    if (P.sepadan) bits.push(P.sepadan === "Ya" ? "kerja sepadan bidang" : "kerja tidak sepadan bidang");
    if (P.tempoh) bits.push("dapat kerja " + P.tempoh);
    if (P.place && skipDim !== "lokasi" && skipDim !== "negeri") bits.push("di " + P.place.n);
    if (P.region && skipDim !== "lokasi" && skipDim !== "negeri") bits.push("di " + P.region);
    return bits.join(" · ");
  }
  const interp = (txt) => `<div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line);font-size:11.5px;color:var(--muted)">🔎 Difahami sebagai: ${txt}</div>`;
  const deltaTxt = (a, b, unit = " mata") => (a == null || b == null) ? "" :
    `<span style="color:${a - b >= 0 ? "var(--good)" : "var(--bad)"};font-weight:700">${a - b >= 0 ? "▲ naik" : "▼ turun"} ${Math.abs(a - b).toFixed(1)}${unit}</span>`;
  const stTxt = (v, t) => v == null ? "tiada data" : v >= t ? "✓ <b>mencapai sasaran</b>" : v >= t - 5 ? "≈ <b>hampir mencapai sasaran</b>" : "✗ <b>tidak mencapai sasaran</b>";

  // ---- count / percentage ----
  function countAnswer(P, year, prog) {
    const base = baseRecs(P, year, prog);
    const desc = describe(P, year, prog);
    if (!base.length) return { html: `Tiada rekod untuk ${desc}.${interp(desc)}`, suggs: SMART_SUGGS };
    if (!hasOutcome(P)) {
      const k = calc(base);
      const all = db.records.filter((r) => r.tahun === year && (!prog || r.program === prog)).length;
      const lead = P.pct && P.gender
        ? `<b>${pctTxt(base.length, all)}</b> graduan ${prog ? prog + " " : ""}${year} ialah ${P.gender === "P" ? "perempuan" : "lelaki"} — ${fmtN(base.length)} daripada ${fmtN(all)} orang.`
        : `Terdapat <b>${fmtN(base.length)} ${desc.replace(/ · /g, " ")}</b>.`;
      return {
        html: `${lead}<br><br>• Menjawab SKPG: <b>${fmtN(k.responden)}</b> (${fmtP(k.resp)})<br>• Bekerja: <b>${fmtN(k.bekerja)}</b><br>• Belum bekerja: <b>${fmtN(k.status["Belum Bekerja"])}</b><br>• Melanjutkan pengajian: <b>${fmtN(k.status["Melanjutkan Pengajian"])}</b>${interp(desc)}`,
        suggs: ["Berapa peratus graduan perempuan?", "Program mana paling ramai graduan bekerja?", "Ringkasan KPI tahun ini"],
      };
    }
    const pred = outcomePred(P);
    const matched = base.filter(pred);
    const n = matched.length;
    const resp = base.filter((r) => r.responded).length;
    const emp = base.filter((r) => r.status === "Bekerja").length;
    const useEmp = needsEmployed(P) && P.status !== "_tiada";
    const denom = P.status === "_tiada" ? base.length : useEmp ? emp : resp;
    const denomLbl = P.status === "_tiada" ? "graduan" : useEmp ? "graduan bekerja" : "responden SKPG";
    const prevBase = YEARS.includes(year - 1) ? baseRecs(P, year - 1, prog) : [];
    const prevN = prevBase.filter(pred).length;
    const prevDen = P.status === "_tiada" ? prevBase.length : useEmp ? prevBase.filter((r) => r.status === "Bekerja").length : prevBase.filter((r) => r.responded).length;
    const lead = P.pct
      ? `<b>${pctTxt(n, denom)}</b> daripada ${denomLbl} — iaitu <b>${fmtN(n)}</b> daripada ${fmtN(denom)} orang.`
      : `<b>${fmtN(n)} orang</b> — ${pctTxt(n, denom)} daripada ${fmtN(denom)} ${denomLbl}.`;
    let byProg = "";
    if (!prog && n) {
      const m = {}; matched.forEach((r) => (m[r.program] = (m[r.program] || 0) + 1));
      const top = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
      byProg = `<br><br><b>Mengikut program</b><table class="ai-ctable"><thead><tr><th>Program</th><th style="text-align:right">Bilangan</th></tr></thead><tbody>${top.map(([c, v]) => `<tr><td>${c}</td><td style="text-align:right;font-weight:700">${fmtN(v)}</td></tr>`).join("")}</tbody></table>`;
    }
    return {
      html: `${lead}${prevDen ? `<br>Berbanding ${year - 1}: ${fmtN(prevN)} (${pctTxt(prevN, prevDen)}) ${deltaTxt(pct(n, denom), pct(prevN, prevDen))}` : ""}${byProg}${interp(desc)}`,
      suggs: ["Program mana paling ramai graduan bekerja?", "Sektor mana paling ramai?", "Majoriti graduan bekerja di negeri mana?"],
    };
  }

  // ---- KPI value ----
  function kpiAnswer(P, year, prog) {
    const def = KPI_DEF.find((d) => d.key === P.kpi);
    const t = db.targets[P.kpi];
    const k = calc(baseRecs(P, year, prog));
    const v = kpiVal(k, P.kpi);
    const kp = YEARS.includes(year - 1) ? calc(baseRecs(P, year - 1, prog)) : null;
    const pv = kp && kp.graduan ? kpiVal(kp, P.kpi) : null;
    const desc = describe({ ...P, status: null, sektor: null, gaji: null, sepadan: null, tempoh: null, place: null, region: null }, year, prog);
    const parts = { ge: `${fmtN(k.bekerja)} bekerja ÷ ${fmtN(k.tenagaBuruh)} (bekerja + belum bekerja)`, gm: `${fmtN(k.boleh)} berstatus positif ÷ ${fmtN(k.responden)} responden`, resp: `${fmtN(k.responden)} responden ÷ ${fmtN(k.graduan)} graduan` };
    let others = "";
    if (!prog) {
      const rows = PROGRAMS.map((p) => ({ p: p.code, v: kpiVal(calc(baseRecs(P, year, p.code)), P.kpi) })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
      if (rows.length) others = `<br>Tertinggi: <b>${rows[0].p}</b> (${fmtP(rows[0].v)}) · Terendah: <b>${rows[rows.length - 1].p}</b> (${fmtP(rows[rows.length - 1].v)})`;
    }
    return {
      html: `${def.icon} <b>${def.name}</b> bagi ${desc.replace(/ · /g, " ")} ialah <b>${fmtP(v)}</b> — ${stTxt(v, t)} (sasaran ${t}%).
             ${pv != null ? `<br>Berbanding ${year - 1} (${fmtP(pv)}): ${deltaTxt(v, pv)}` : ""}
             ${parts[P.kpi] ? `<br><span style="color:var(--muted);font-size:12px">Kiraan: ${parts[P.kpi]}</span>` : ""}${others}${interp(desc + " · KPI " + def.name)}`,
      suggs: [`Program mana ${P.kpi.toUpperCase() === "RESP" ? "respons" : P.kpi.toUpperCase()} tertinggi?`, `Trend ${P.kpi === "resp" ? "respons" : P.kpi.toUpperCase()} sepanjang tahun`, `${P.kpi === "resp" ? "Respons" : P.kpi.toUpperCase()} ${year - 1} vs ${year}`],
    };
  }

  // ---- ranking ("mana paling ...") ----
  function rankAnswer(P, year, prog) {
    const dim = P.dim || "program";
    const label = (g) => (dim === "program" ? `${g} – ${progName(g)}` : String(g));
    let rows, valFmt, metric;
    if ((P.kpi || P.cgpa) && (dim === "program" || dim === "tahun")) {
      const keys = dim === "program" ? PROGRAMS.map((p) => p.code) : YEARS;
      const pred = outcomePred(P);
      rows = keys.map((g) => {
        const recs = dim === "program" ? baseRecs(P, year, g) : baseRecs(P, g, prog);
        const v = P.kpi ? kpiVal(calc(recs), P.kpi) : avg(recs.filter(hasOutcome(P) ? pred : () => true).map((r) => +r.cgpa));
        return { g, v };
      }).filter((x) => x.v != null);
      metric = P.kpi ? KPI_DEF.find((d) => d.key === P.kpi).name : "Purata CGPA";
      valFmt = (x) => (P.kpi ? fmtP(x.v) : x.v.toFixed(2));
    } else {
      const forceEmp = ["negeri", "lokasi", "sektor", "gaji"].includes(dim);
      const pred = outcomePred(P, dim, forceEmp);
      const pool = dim === "tahun" ? baseRecs(P, null, prog) : baseRecs(P, year, dim === "program" ? "" : prog);
      const recs = pool.filter(pred);
      const m = {};
      recs.forEach((r) => {
        const key = dim === "program" ? r.program : dim === "lokasi" ? r.lokasi : dim === "negeri" ? ((l) => (l ? (l.r === "Sarawak" ? "Sarawak" : l.n) : ""))(lokasiInfo(r.lokasi))
          : dim === "sektor" ? r.sektor : dim === "gaji" ? r.gaji : dim === "jantina" ? (r.jantina === "L" ? "Lelaki" : "Perempuan")
          : dim === "tahun" ? r.tahun : (r.responded ? r.status : "Tidak menjawab");
        if (key !== "" && key != null) m[key] = (m[key] || 0) + 1;
      });
      // rate inside each group (e.g. % of that program's respondents)
      const groupDen = (g) => {
        const gp = pool.filter((r) => (dim === "program" ? r.program === g : dim === "tahun" ? r.tahun === +g : dim === "jantina" ? (r.jantina === "L" ? "Lelaki" : "Perempuan") === g : false));
        return P.status === "_tiada" ? gp.length : needsEmployed(P) ? gp.filter((r) => r.status === "Bekerja").length : gp.filter((r) => r.responded).length;
      };
      const denWord = P.status === "_tiada" ? "graduan" : needsEmployed(P) ? "graduan bekerja" : "responden";
      const withRate = ["program", "tahun", "jantina"].includes(dim) && hasOutcome(P);
      rows = Object.entries(m).map(([g, v]) => ({ g, v, share: pct(v, recs.length), rate: withRate ? pct(v, groupDen(g)) : null }));
      if (P.pct && withRate) rows.forEach((x) => { x.n = x.v; x.v = x.rate; });
      metric = P.pct && withRate ? "% dalam kumpulan" : "Bilangan graduan";
      const grpWord = (g) => `${denWord} ${dim === "jantina" ? String(g).toLowerCase() : g}`;
      valFmt = (x) => (P.pct && withRate ? `${fmtP(x.v)} <span style="color:var(--muted)">(${fmtN(x.n)} orang)</span>`
        : x.rate != null ? `${fmtN(x.v)} orang <span style="color:var(--muted)">(${fmtP(x.rate)} daripada ${grpWord(x.g)})</span>`
        : `${fmtN(x.v)} orang <span style="color:var(--muted)">(${fmtP(x.share)})</span>`);
    }
    const desc = describe(P, dim === "tahun" ? null : year, dim === "program" ? "" : prog, dim);
    if (!rows.length) return { html: `Tiada data untuk ${desc}.${interp(desc)}`, suggs: SMART_SUGGS };
    rows.sort((a, b) => (P.asc ? a.v - b.v : b.v - a.v));
    const word = metric === "Bilangan graduan" ? (P.asc ? "paling sedikit" : "paling ramai") : (P.asc ? "paling rendah" : "paling tinggi");
    const next = rows.slice(1, 3).map((x) => `${dim === "program" ? x.g : label(x.g)} (${valFmt(x).replace(/<[^>]+>/g, "")})`).join(" dan ");
    return {
      html: `<b>${label(rows[0].g)}</b> ${word} — ${valFmt(rows[0])}.${next ? `<br>Diikuti ${next}.` : ""}<br><br>
             <table class="ai-ctable"><thead><tr><th>#</th><th>${DIM_LABEL[dim]}</th><th style="text-align:right">${metric}</th></tr></thead>
             <tbody>${rows.slice(0, 8).map((x, i) => `<tr><td>${i + 1}</td><td>${dim === "program" ? `<b>${x.g}</b>` : label(x.g)}</td><td style="text-align:right">${valFmt(x)}</td></tr>`).join("")}</tbody></table>${interp(`${desc} · disusun ikut ${metric.toLowerCase()} (${P.asc ? "terendah dahulu" : "tertinggi dahulu"}) · mengikut ${DIM_LABEL[dim].toLowerCase()}`)}`,
      suggs: dim === "program" ? [`Bandingkan ${rows[0].g} dan ${rows[rows.length - 1].g}`, `${P.kpi ? P.kpi.toUpperCase() : "GM"} ${rows[0].g}`, "Sektor mana paling ramai?"] : ["Program mana paling ramai graduan bekerja?", "Majoriti graduan bekerja di negeri mana?", "Berapa ramai kekal di Sarawak?"],
    };
  }

  // ---- comparison (two years or two programs) ----
  function compareAnswer(P, year, prog) {
    let A, B, ctx;
    if (P.progs.length >= 2) {
      const [p1, p2] = P.progs;
      A = { label: p1.code, recs: baseRecs(P, year, p1.code) }; B = { label: p2.code, recs: baseRecs(P, year, p2.code) };
      ctx = `${p1.code} vs ${p2.code} · ${year}`;
    } else {
      const ys = P.years.length >= 2 ? [...P.years].sort((a, b) => a - b).slice(0, 2) : [year - 1, year];
      if (!YEARS.includes(ys[0])) return { html: `Tiada data untuk ${ys[0]}. Data tersedia ${YEARS[0]}–${YEARS[YEARS.length - 1]}.`, suggs: SMART_SUGGS };
      A = { label: String(ys[0]), recs: baseRecs(P, ys[0], prog) }; B = { label: String(ys[1]), recs: baseRecs(P, ys[1], prog) };
      ctx = `${ys[0]} vs ${ys[1]}${prog ? " · " + prog : ""}`;
    }
    const kA = calc(A.recs), kB = calc(B.recs);
    const sar = (k) => pct(LOKASI.filter((l) => l.r === "Sarawak").reduce((a, l) => a + (k.lokasi[l.n] || 0), 0), k.bekerja);
    const rows = [
      ["Graduan", kA.graduan, kB.graduan, "n"], ["Responden", kA.responden, kB.responden, "n"], ["Bekerja", kA.bekerja, kB.bekerja, "n"],
      ...KPI_DEF.map((d) => [d.name, kpiVal(kA, d.key), kpiVal(kB, d.key), "p", d.key]),
      ["% kekal di Sarawak", sar(kA), sar(kB), "p"], ["Purata CGPA", avg(A.recs.map((r) => +r.cgpa)), avg(B.recs.map((r) => +r.cgpa)), "c"],
    ];
    const f = (v, t) => (v == null ? "—" : t === "n" ? fmtN(v) : t === "p" ? fmtP(v) : v.toFixed(2));
    const focus = P.kpi || "gm";
    const fd = KPI_DEF.find((d) => d.key === focus);
    const fa = kpiVal(kA, focus), fb = kpiVal(kB, focus);
    const bIsBetter = (fb ?? 0) >= (fa ?? 0);
    const [W, L, kW, kL, fw, fl] = bIsBetter ? [B, A, kB, kA, fb, fa] : [A, B, kA, kB, fa, fb];
    const lead = P.progs.length >= 2
      ? `${fd.icon} <b>${fd.name}</b>: <b>${W.label}</b> lebih tinggi — ${fmtP(fw)} berbanding ${L.label} ${fmtP(fl)} (beza ${Math.abs(fw - fl).toFixed(1)} mata).`
      : `${fd.icon} <b>${fd.name}</b> ${fb >= fa ? "naik" : "turun"} daripada ${fmtP(fa)} (${A.label}) kepada <b>${fmtP(fb)}</b> (${B.label}) — ${deltaTxt(fb, fa)}.`;
    const winsOf = (k1, k2) => KPI_DEF.filter((d) => (kpiVal(k1, d.key) ?? 0) > (kpiVal(k2, d.key) ?? 0)).length;
    const summary = P.progs.length >= 2
      ? `${W.label} lebih baik dalam <b>${winsOf(kW, kL)}/${KPI_DEF.length}</b> KPI.`
      : `${B.label} lebih baik daripada ${A.label} dalam <b>${winsOf(kB, kA)}/${KPI_DEF.length}</b> KPI.`;
    return {
      html: `${lead}<br>${summary}<br><br>
             <table class="ai-ctable"><thead><tr><th>Ukuran</th><th style="text-align:right">${A.label}</th><th style="text-align:right">${B.label}</th><th style="text-align:right">Beza</th></tr></thead>
             <tbody>${rows.map(([n, a, b, t, key]) => { const d = a != null && b != null ? b - a : null; return `<tr${key === focus ? ' style="font-weight:700"' : ""}><td>${n}</td><td style="text-align:right">${f(a, t)}</td><td style="text-align:right">${f(b, t)}</td><td style="text-align:right;color:${d == null || d === 0 ? "var(--muted)" : d > 0 ? "var(--good)" : "var(--bad)"}">${d == null ? "—" : (d > 0 ? "+" : "") + (t === "n" ? fmtN(d) : t === "c" ? d.toFixed(2) : d.toFixed(1))}</td></tr>`; }).join("")}</tbody></table>${interp(ctx + (P.gender ? ` · ${P.gender === "P" ? "perempuan" : "lelaki"} sahaja` : ""))}`,
      suggs: ["Program mana GE tertinggi?", "Ringkasan KPI tahun ini", "Cadangan tindakan strategik"],
    };
  }

  // ---- CGPA ----
  function cgpaAnswer(P, year, prog) {
    const base = baseRecs(P, year, prog);
    const recs = hasOutcome(P) ? base.filter(outcomePred(P)) : base;
    const desc = describe(P, year, prog);
    if (!recs.length) return { html: `Tiada rekod untuk ${desc}.${interp(desc)}`, suggs: SMART_SUGGS };
    const a = avg(recs.map((r) => +r.cgpa));
    const hi = recs.filter((r) => +r.cgpa >= 3.5).length;
    const emp = base.filter((r) => r.status === "Bekerja"), notEmp = base.filter((r) => r.status === "Belum Bekerja");
    return {
      html: `Purata CGPA ${desc.replace(/ · /g, " ")} ialah <b>${a.toFixed(2)}</b> (${fmtN(recs.length)} orang).<br>
             • CGPA ≥ 3.50: <b>${fmtN(hi)}</b> (${pctTxt(hi, recs.length)})<br>
             ${!hasOutcome(P) && emp.length && notEmp.length ? `• Purata graduan bekerja: <b>${avg(emp.map((r) => +r.cgpa)).toFixed(2)}</b> · belum bekerja: <b>${avg(notEmp.map((r) => +r.cgpa)).toFixed(2)}</b>` : ""}${interp(desc + " · purata CGPA")}`,
      suggs: ["Program mana CGPA tertinggi?", "Ringkasan KPI tahun ini"],
    };
  }

  // ---- salary distribution (respects program / year / gender / sector) ----
  function gajiAnswer(P, year, prog) {
    const emp = baseRecs(P, year, prog).filter(outcomePred(P, "gaji", true));
    const desc = describe(P, year, prog, "gaji");
    if (!emp.length) return { html: `Tiada graduan bekerja untuk ${desc}.${interp(desc)}`, suggs: SMART_SUGGS };
    const hi = emp.filter((r) => r.gaji === GAJI[2] || r.gaji === GAJI[3]).length;
    const v = pct(hi, emp.length), t = db.targets.gaji;
    const top = GAJI.map((g) => ({ g, n: emp.filter((r) => r.gaji === g).length })).sort((a, b) => b.n - a.n)[0];
    return {
      html: `💰 <b>${fmtP(v)}</b> daripada ${fmtN(emp.length)} ${desc.replace(/ · /g, " ")} bergaji <b>melebihi RM2,000</b> — ${stTxt(v, t)} (sasaran ${t}%).<br>Julat paling biasa: <b>${top.g}</b> (${fmtN(top.n)} orang).<br><br>
             <table class="ai-ctable"><thead><tr><th>Julat gaji</th><th style="text-align:right">Bilangan</th><th style="text-align:right">%</th></tr></thead>
             <tbody>${GAJI.map((g) => { const n = emp.filter((r) => r.gaji === g).length; return `<tr><td>${g}</td><td style="text-align:right;font-weight:700">${fmtN(n)}</td><td style="text-align:right">${pctTxt(n, emp.length)}</td></tr>`; }).join("")}</tbody></table>${interp(desc + " · taburan gaji")}`,
      suggs: ["Program mana gaji > RM2,000 paling tinggi?", "Berapa ramai gaji lebih RM3000?", "Sektor mana paling ramai?"],
    };
  }

  function smartAnswer(q) {
    const P = parseQuery(q);
    if (P.badYear && !P.years.length) return { html: `Data hanya tersedia untuk tahun <b>${YEARS[0]}–${YEARS[YEARS.length - 1]}</b>. Tiada data untuk ${P.badYear}.`, suggs: SMART_SUGGS };
    if (/kekal|hijrah|merantau|keluar sarawak|trend|cadangan|ringkasan/.test(P.ql)) return null;
    const year = P.years[0] ?? ui.year;
    const prog = P.progs.length === 1 ? P.progs[0].code : P.progs.length ? "" : ui.prog;
    if (P.years.length >= 2 || P.progs.length >= 2 || /\bvs\b|berbanding (tahun|dengan)|bandingkan|banding dengan/.test(P.ql)) {
      if (P.years.length >= 2 || P.progs.length >= 2 || P.kpi || P.progs.length === 1 || /tahun lepas|tahun lalu/.test(P.ql)) return compareAnswer(P, year, prog);
    }
    if (P.rank) {
      if (P.dim === "negeri" && !P.extra && !P.kpi && !P.cgpa) return null;                         // location intent handles this
      if (P.dim === "program" && !P.kpi && !P.cgpa && !P.count && !P.pct && !P.extra && !P.place && !P.region && P.status !== "Bekerja") return null; // weakest/best program intent
      if (!P.dim && !P.kpi && !P.cgpa) return null;
      return rankAnswer(P, year, prog);
    }
    if (P.cgpa) return cgpaAnswer(P, year, prog);
    if (P.dim === "gaji" && !P.count && !P.pct) return gajiAnswer(P, year, prog);
    if ((P.count || P.pct) && (hasOutcome(P) || P.gender)) return countAnswer(P, year, prog);
    if (P.extra && (P.place || P.region)) return countAnswer(P, year, prog);
    if (P.kpi) return kpiAnswer(P, year, prog);
    if (P.count && (P.years.length || P.progs.length)) return countAnswer(P, year, prog);
    return null;
  }

  // ---- LOKASI ANSWERS (where graduates work) ----
  const LOC_SUGGS = ["Majoriti graduan bekerja di negeri mana?", "Berapa ramai kekal di Sarawak?", "Graduan yang bekerja di Kuching", "Graduan di Semenanjung"];
  const LOC_RE = /lokasi|negeri|daerah|bahagian|tempat kerja|di ?mana|majoriti|kebanyakan|berasal|\basal\b|sarawak|semenanjung|sabah|labuan|luar negara|luar sarawak|singapura|singapore|brunei|kekal|hijrah|merantau|keluar|peta|\bmap\b|where/i;

  function answerLokasi(q, ql) {
    const place = [...LOKASI].sort((a, b) => b.n.length - a.n.length).find((l) => new RegExp(`\\b${l.n.toLowerCase()}\\b`).test(ql));
    if (!place && !LOC_RE.test(q)) return null;

    const yM = q.match(/\b(20\d\d)\b/);
    const year = yM && YEARS.includes(+yM[1]) ? +yM[1] : ui.year;
    const progM = PROGRAMS.find((p) => new RegExp(`\\b${p.code}\\b`, "i").test(q));
    const prog = progM ? progM.code : ui.prog;
    const scopeTxt = `${year}${prog ? " · " + prog : ""}`;
    const kk = calc(filterRecs(year, prog));
    const total = kk.bekerja || 0;
    if (!total) return { html: `Tiada graduan bekerja untuk ${scopeTxt}.`, suggs: LOC_SUGGS };

    const P = (v, t = total) => fmtP(pct(v, t));
    const regionOf = (rg) => LOKASI.filter((l) => l.r === rg).reduce((a, l) => a + (kk.lokasi[l.n] || 0), 0);
    const ranked = LOKASI.map((l) => ({ ...l, v: kk.lokasi[l.n] || 0 })).filter((l) => l.v > 0).sort((a, b) => b.v - a.v);
    const dot = (rg) => `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${REGION_COLOR[rg]};margin-right:6px"></span>`;
    const askedOrigin = /asal|berasal|dari negeri|pelajar dari|dari mana/i.test(q);
    const note = `<br><span style="font-size:11.5px;color:var(--muted)">ℹ️ Data lokasi ialah <b>tempat graduan bekerja</b> (data dummy)${askedOrigin ? ", bukan negeri asal pelajar – sistem belum merekod negeri asal" : ""}.</span>`;

    // 1) Specific place
    if (place) {
      const v = kk.lokasi[place.n] || 0;
      const rank = ranked.findIndex((l) => l.n === place.n) + 1;
      const trendRows = YEARS.map((y) => { const ky = calc(filterRecs(y, prog)); const c = ky.lokasi[place.n] || 0; return `<tr><td>${y}</td><td style="text-align:right;font-weight:700">${fmtN(c)}</td><td style="text-align:right">${fmtP(pct(c, ky.bekerja))}</td></tr>`; }).join("");
      const byProg = PROGRAMS.map((p) => ({ p, c: filterRecs(year, p.code).filter((r) => r.status === "Bekerja" && r.lokasi === place.n).length }))
        .filter((x) => x.c > 0).sort((a, b) => b.c - a.c).slice(0, 5);
      return {
        html: `${dot(place.r)}<strong>Graduan bekerja di ${place.n}</strong> (${place.r}) · ${scopeTxt}<br>
               <strong>${fmtN(v)}</strong> graduan — ${P(v)} daripada ${fmtN(total)} graduan bekerja${rank ? ` · kedudukan <strong>#${rank}</strong> daripada ${ranked.length} lokasi` : ""}.<br><br>
               <strong>Trend ${YEARS[0]}–${YEARS[YEARS.length - 1]}</strong>
               <table class="ai-ctable"><thead><tr><th>Tahun</th><th style="text-align:right">Graduan</th><th style="text-align:right">% bekerja</th></tr></thead><tbody>${trendRows}</tbody></table>
               ${!prog && byProg.length ? `<br><strong>Program paling ramai di ${place.n} (${year})</strong><br>${byProg.map((x) => `• <strong>${x.p.code}</strong> – ${fmtN(x.c)} graduan`).join("<br>")}` : ""}${note}`,
        suggs: ["Majoriti graduan bekerja di negeri mana?", "Berapa ramai kekal di Sarawak?", place.n === "Kuching" ? "Graduan yang bekerja di Miri" : "Graduan yang bekerja di Kuching"],
      };
    }

    // 2) Stay in Sarawak vs leave
    if (/kekal|hijrah|merantau|keluar|luar sarawak|stay/i.test(q)) {
      const rows = YEARS.map((y) => {
        const ky = calc(filterRecs(y, prog));
        const s = LOKASI.filter((l) => l.r === "Sarawak").reduce((a, l) => a + (ky.lokasi[l.n] || 0), 0);
        return { y, s, out: ky.bekerja - s, t: ky.bekerja };
      });
      const cur = rows.find((r) => r.y === year), prev = rows.find((r) => r.y === year - 1);
      const d = prev && prev.t ? pct(cur.s, cur.t) - pct(prev.s, prev.t) : null;
      return {
        html: `<strong>Graduan kekal bekerja di Sarawak</strong> · ${scopeTxt}<br>
               <strong>${fmtN(cur.s)}</strong> daripada ${fmtN(cur.t)} graduan bekerja (<strong>${P(cur.s, cur.t)}</strong>) kekal di Sarawak;
               <strong>${fmtN(cur.out)}</strong> (${P(cur.out, cur.t)}) bekerja di luar Sarawak${d != null ? ` — ${d >= 0 ? "naik" : "turun"} ${Math.abs(d).toFixed(1)} mata berbanding ${year - 1}` : ""}.<br><br>
               <table class="ai-ctable"><thead><tr><th>Tahun</th><th style="text-align:right">Kekal di Sarawak</th><th style="text-align:right">Luar Sarawak</th></tr></thead>
               <tbody>${rows.filter((r) => r.t).map((r) => `<tr${r.y === year ? ' style="font-weight:700"' : ""}><td>${r.y}</td><td style="text-align:right">${fmtN(r.s)} (${P(r.s, r.t)})</td><td style="text-align:right">${fmtN(r.out)} (${P(r.out, r.t)})</td></tr>`).join("")}</tbody></table>
               <br>Destinasi utama di luar Sarawak: ${ranked.filter((l) => l.r !== "Sarawak").slice(0, 3).map((l) => `<strong>${l.n}</strong> (${fmtN(l.v)})`).join(", ") || "—"}.${note}`,
        suggs: ["Graduan di Semenanjung", "Majoriti graduan bekerja di negeri mana?", "Graduan bekerja di luar negara"],
      };
    }

    // 3) A region (Semenanjung / Sabah & Labuan / Luar Negara / Sarawak)
    const region = /semenanjung|peninsular/i.test(q) ? "Semenanjung"
      : /luar negara|overseas|singapura|singapore|brunei/i.test(q) ? "Luar Negara"
      : /sabah|labuan/i.test(q) ? "Sabah & Labuan"
      : /sarawak|bahagian|daerah/i.test(q) ? "Sarawak" : null;
    if (region) {
      const rv = regionOf(region);
      const list = ranked.filter((l) => l.r === region);
      return {
        html: `${dot(region)}<strong>Graduan bekerja di ${region}</strong> · ${scopeTxt}<br>
               <strong>${fmtN(rv)}</strong> graduan — ${P(rv)} daripada ${fmtN(total)} graduan bekerja.<br><br>
               <table class="ai-ctable"><thead><tr><th>${region === "Sarawak" ? "Bahagian" : "Lokasi"}</th><th style="text-align:right">Graduan</th><th style="text-align:right">% dalam ${region === "Luar Negara" ? "kumpulan" : region}</th></tr></thead>
               <tbody>${list.map((l) => `<tr><td>${l.n}</td><td style="text-align:right;font-weight:700">${fmtN(l.v)}</td><td style="text-align:right">${P(l.v, rv)}</td></tr>`).join("") || `<tr><td colspan="3">Tiada graduan</td></tr>`}</tbody></table>${note}`,
        suggs: ["Berapa ramai kekal di Sarawak?", "Majoriti graduan bekerja di negeri mana?", list[0] ? `Graduan yang bekerja di ${list[0].n}` : "Graduan yang bekerja di Kuching"],
      };
    }

    // 4) Majority / general overview
    const regs = REGIONS.map((rg) => ({ rg, v: regionOf(rg) })).sort((a, b) => b.v - a.v);
    const top = ranked[0];
    const states = {}; // Sarawak divisions grouped as one state for "negeri" questions
    ranked.forEach((l) => { const key = l.r === "Sarawak" ? "Sarawak" : l.n; states[key] = (states[key] || 0) + l.v; });
    const topStates = Object.entries(states).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return {
      html: `<strong>Lokasi pekerjaan graduan</strong> · ${scopeTxt}<br>
             Majoriti graduan bekerja di <strong>${regs[0].rg}</strong> — ${fmtN(regs[0].v)} daripada ${fmtN(total)} (<strong>${P(regs[0].v)}</strong>).<br>
             Lokasi paling ramai: <strong>${top.n}</strong>${top.r === "Sarawak" ? ", Sarawak" : ""} (${fmtN(top.v)} graduan, ${P(top.v)}).<br><br>
             <strong>Mengikut negeri</strong>
             <table class="ai-ctable"><thead><tr><th>Negeri / negara</th><th style="text-align:right">Graduan</th><th style="text-align:right">%</th></tr></thead>
             <tbody>${topStates.map(([n, v]) => `<tr><td>${n}</td><td style="text-align:right;font-weight:700">${fmtN(v)}</td><td style="text-align:right">${P(v)}</td></tr>`).join("")}</tbody></table>
             <br><strong>Mengikut rantau</strong><br>${regs.map((x) => `${dot(x.rg)}${x.rg}: <strong>${fmtN(x.v)}</strong> (${P(x.v)})`).join("<br>")}${note}`,
      suggs: ["Berapa ramai kekal di Sarawak?", `Graduan yang bekerja di ${top.n}`, "Graduan di Semenanjung", prog ? "Majoriti graduan bekerja di negeri mana?" : "Majoriti graduan DKM bekerja di mana?"],
    };
  }

  // ---- ANSWER ENGINE ----
  function answerQuestion(q) {
    const ql = q.toLowerCase();

    // ---- Helper: build full multi-year snapshot ----
    function snap(year, prog) {
      return calc(filterRecs(year, prog || ui.prog));
    }

    const k  = snap(ui.year);
    const T  = db.targets;

    // ---- KPI value helper ----
    function fmt(v)  { return fmtP(v); }

    // ---- Score helper ----
    function scoreOf(ks) {
      let s = 0;
      KPI_DEF.forEach(d => {
        const v = kpiVal(ks, d.key);
        if (v == null) return;
        if (v >= T[d.key]) s += 100 / KPI_DEF.length;
        else if (v >= T[d.key] - 5) s += 50 / KPI_DEF.length;
      });
      return Math.round(s);
    }

    // ---- Pill HTML ----
    function pill(v, t) {
      if (v == null) return `<span class="ai-cpill na">Tiada data</span>`;
      if (v >= t)    return `<span class="ai-cpill ok">✓ Capai</span>`;
      if (v >= t-5)  return `<span class="ai-cpill mid">≈ Hampir</span>`;
      return `<span class="ai-cpill no">✗ Tidak capai</span>`;
    }

    // ---- KPI Table HTML ----
    function kpiTableHTML(ks, year, prog) {
      return `<table class="ai-ctable">
        <thead><tr><th>KPI</th><th>Nilai</th><th>Sasaran</th><th>Status</th></tr></thead>
        <tbody>${KPI_DEF.map(d => {
          const v = kpiVal(ks, d.key);
          return `<tr>
            <td>${d.icon} ${d.name}</td>
            <td style="font-weight:700">${fmt(v)}</td>
            <td style="color:var(--muted)">${T[d.key]}%</td>
            <td>${pill(v, T[d.key])}</td>
          </tr>`;
        }).join("")}</tbody>
      </table>`;
    }

    // ---- INTENT: greeting / thanks ----
    if (/^\s*(hi|hai|hello|helo|hey|salam|assalamualaikum|selamat (pagi|petang|tengah hari|malam))\b[\s!.?]*$/i.test(q)) {
      return { html: `Hai! 👋 Saya boleh jawab soalan tentang data SKPG, contohnya bilangan graduan, KPI, ranking program, perbandingan tahun dan lokasi kerja. Cuba tanya dengan spesifik — tahun, program, jantina, sektor atau gaji.`, suggs: SMART_SUGGS };
    }
    if (/^\s*(terima kasih|thanks?|thank you|tq|ok|okay|baik)\b[\s!.]*$/i.test(q)) {
      return { html: `Sama-sama! 😊 Ada soalan lain tentang KPI SKPG?`, suggs: SMART_SUGGS };
    }

    // ---- SMART ENGINE: specific questions get a direct answer ----
    try {
      const smart = smartAnswer(q);
      if (smart) return smart;
    } catch (err) {
      console.error("smartAnswer error", err);
    }

    // ---- INTENT: lokasi pekerjaan / negeri ----
    const locAns = answerLokasi(q, ql);
    if (locAns) return locAns;

    // ---- INTENT: summary / ringkasan ----
    if (/ringkasan|summary|keseluruhan|overview|semua kpi|status kpi|kpi sekarang|prestasi/i.test(q)) {
      const sc = scoreOf(k);
      const lbl = sc >= 80 ? "Cemerlang 🏆" : sc >= 60 ? "Baik 👍" : sc >= 40 ? "Sederhana ⚠️" : "Memerlukan Perhatian 🔴";
      const achieved = KPI_DEF.filter(d => (kpiVal(k,d.key)??0) >= T[d.key]).length;
      return {
        html: `<strong>Ringkasan KPI ${ui.year}${ui.prog ? " – "+ui.prog : ""}</strong><br>
               Skor keseluruhan: <strong>${sc}/100 — ${lbl}</strong><br>
               KPI dicapai: <strong>${achieved}/${KPI_DEF.length}</strong><br><br>
               ${kpiTableHTML(k, ui.year, ui.prog)}<br>
               Graduan: <strong>${fmtN(k.graduan)}</strong> &nbsp;|&nbsp; Responden: <strong>${fmtN(k.responden)}</strong>`,
        suggs: ["Trend GE 3 tahun lepas", "Program mana paling lemah?", "Cadangan tindakan strategik"]
      };
    }

    // ---- INTENT: trend / tahun-tahun ----
    if (/trend|tahun lepas|tahun lalu|perubahan|meningkat|menurun|3 tahun|multi.?year|year.?over.?year/i.test(q)) {
      const rows = YEARS.map(y => {
        const ky = snap(y);
        return { y, ky };
      }).filter(r => r.ky.graduan > 0);

      const kpiKey = /ge\b|bekerja/i.test(q) ? "ge"
                   : /gm\b|kebolehpasaran/i.test(q) ? "gm"
                   : /resp|respon/i.test(q) ? "resp"
                   : /sepadan/i.test(q) ? "sepadan"
                   : /gaji/i.test(q) ? "gaji"
                   : /tempoh/i.test(q) ? "tempoh"
                   : null;

      if (kpiKey) {
        const def = KPI_DEF.find(d => d.key === kpiKey);
        const trendRows = rows.map(({y, ky}) => {
          const v = kpiVal(ky, kpiKey);
          return `<tr><td>${y}</td><td style="font-weight:700">${fmt(v)}</td><td>${pill(v, T[kpiKey])}</td></tr>`;
        }).join("");
        return {
          html: `<strong>Trend ${def.name} (${rows[0].y}–${rows[rows.length-1].y})</strong><br>
                 <table class="ai-ctable"><thead><tr><th>Tahun</th><th>Nilai</th><th>Status</th></tr></thead>
                 <tbody>${trendRows}</tbody></table>`,
          suggs: ["Trend GE 3 tahun lepas", "Trend GM sepanjang tahun", "Perbandingan semua program"]
        };
      }

      // Show all KPIs trend
      const header = `<tr><th>KPI</th>${rows.map(r => `<th>${r.y}</th>`).join("")}</tr>`;
      const tRows = KPI_DEF.map(d => {
        const cells = rows.map(({ky}) => {
          const v = kpiVal(ky, d.key);
          return `<td style="text-align:center;font-weight:700">${fmt(v)}</td>`;
        }).join("");
        return `<tr><td>${d.icon} ${d.name}</td>${cells}</tr>`;
      }).join("");
      return {
        html: `<strong>Trend KPI (${rows[0].y}–${rows[rows.length-1].y})</strong>
               <table class="ai-ctable"><thead>${header}</thead><tbody>${tRows}</tbody></table>`,
        suggs: ["Program mana paling lemah?", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: program comparison ----
    if (/program|jabatan|perbandingan program|comparison|compare/i.test(q) && !/lemah|teruk|rendah|terendah|worst|baik|terbaik|best|tertinggi|cemerlang|top/i.test(q)) {
      const perProg = PROGRAMS.map(p => ({
        p,
        k: calc(filterRecs(ui.year, p.code))
      })).filter(x => x.k.responden > 0)
        .sort((a, b) => (b.k.gm ?? 0) - (a.k.gm ?? 0));

      if (perProg.length === 0) {
        return { html: "Tiada data program untuk tahun ini.", suggs: [] };
      }

      const rows = perProg.map(({p, k: pk}) => {
        const sc = scoreOf(pk);
        return `<tr>
          <td><strong>${p.code}</strong><br><small>${p.name}</small></td>
          <td style="text-align:center;font-weight:700">${fmt(pk.ge)}</td>
          <td style="text-align:center;font-weight:700">${fmt(pk.gm)}</td>
          <td style="text-align:center;font-weight:700">${fmt(pk.resp)}</td>
          <td style="text-align:center;font-weight:700;color:var(--accent)">${sc}/100</td>
        </tr>`;
      }).join("");

      return {
        html: `<strong>Perbandingan Semua Program (${ui.year})</strong>
               <table class="ai-ctable">
                 <thead><tr><th>Program</th><th>GE</th><th>GM</th><th>Respons</th><th>Skor</th></tr></thead>
                 <tbody>${rows}</tbody>
               </table>
               <small style="margin-top:8px;display:block">Disusun mengikut GM tertinggi ke terendah.</small>`,
        suggs: ["Program mana paling lemah?", "Program mana paling baik?", "Cadangan tindakan strategik"]
      };
    }

    // ---- INTENT: weakest / worst program ----
    if (/lemah|teruk|rendah|terendah|worst|below.?target|bawah sasaran/i.test(q)) {
      const perProg = PROGRAMS.map(p => ({
        p, k: calc(filterRecs(ui.year, p.code))
      })).filter(x => x.k.responden > 0).sort((a, b) => (a.k.gm ?? 0) - (b.k.gm ?? 0));

      if (!perProg.length) return { html: "Tiada data program.", suggs: [] };
      const worst = perProg[0];
      const failedKpi = KPI_DEF.filter(d => {
        const v = kpiVal(worst.k, d.key);
        return v != null && v < T[d.key];
      });
      return {
        html: `<strong>Program Paling Lemah: ${worst.p.code} – ${worst.p.name}</strong><br>
               GM: <strong>${fmt(worst.k.gm)}</strong> (sasaran: ${T.gm}%)<br>
               GE: <strong>${fmt(worst.k.ge)}</strong> (sasaran: ${T.ge}%)<br><br>
               KPI tidak capai sasaran:<br>${failedKpi.length
                 ? failedKpi.map(d => `• ${d.icon} ${d.name}: <strong>${fmt(kpiVal(worst.k, d.key))}</strong> (sasaran ${T[d.key]}%)`).join("<br>")
                 : "✓ Semua KPI dicapai"
               }<br><br>
               💡 <em>Cadangan: Perlu intervensi segera — klinik kerjaya, program mentor-mentee, dan pemantauan suku tahun.</em>`,
        suggs: ["Program mana paling baik?", "Perbandingan semua program", "Cadangan tindakan strategik"]
      };
    }

    // ---- INTENT: best program ----
    if (/baik|terbaik|best|tertinggi|cemerlang|top/i.test(q)) {
      const perProg = PROGRAMS.map(p => ({
        p, k: calc(filterRecs(ui.year, p.code))
      })).filter(x => x.k.responden > 0).sort((a, b) => (b.k.gm ?? 0) - (a.k.gm ?? 0));

      if (!perProg.length) return { html: "Tiada data program.", suggs: [] };
      const best = perProg[0];
      return {
        html: `<strong>Program Terbaik: ${best.p.code} – ${best.p.name}</strong><br>
               Jabatan: ${best.p.jabatan}<br>
               GM: <strong>${fmt(best.k.gm)}</strong> | GE: <strong>${fmt(best.k.ge)}</strong><br>
               Gaji &gt; RM2k: <strong>${fmt(best.k.gajiKpi)}</strong> | Sepadan: <strong>${fmt(best.k.sepadan)}</strong><br><br>
               🏆 <em>Amalan terbaik program ini harus dikongsi dengan program lain.</em>`,
        suggs: ["Program mana paling lemah?", "Perbandingan semua program"]
      };
    }

    // ---- INTENT: response rate ----
    if (/respons|response rate|kadar respons|skpg response|jawab soal/i.test(q)) {
      const gap = T.resp - (k.resp ?? 0);
      const status = (k.resp ?? 0) >= T.resp ? "✅ Mencapai sasaran" : gap > 10 ? "🔴 Jauh di bawah sasaran" : "⚠️ Hampir sasaran";
      return {
        html: `<strong>Kadar Respons SKPG (${ui.year})</strong><br>
               Nilai semasa: <strong>${fmt(k.resp)}</strong><br>
               Sasaran: <strong>${T.resp}%</strong><br>
               Status: ${status}<br>
               Graduan: ${fmtN(k.graduan)} | Responden: ${fmtN(k.responden)}<br><br>
               ${(k.resp ?? 0) < T.resp
                 ? `💡 <em>Cadangan: Laksanakan kempen hebahan awal, peringatan automatik e-mel/WhatsApp, dan sesi galakan semasa konvokesyen.</em>`
                 : `✅ <em>Kadar respons baik — teruskan strategi semasa.</em>`}`,
        suggs: ["Ringkasan KPI tahun ini", "Cadangan tindakan strategik"]
      };
    }

    // ---- INTENT: salary / gaji ----
    if (/gaji|salary|rm2|rm 2|pendapatan|income/i.test(q)) {
      const distr = Object.entries(k.gaji).map(([g, n]) => {
        const pct2 = k.bekerja ? ((n / k.bekerja) * 100).toFixed(1) : "—";
        return `<tr><td>${g}</td><td style="text-align:right;font-weight:700">${fmtN(n)}</td><td style="text-align:right">${pct2}%</td></tr>`;
      }).join("");
      const gap = T.gaji - (k.gajiKpi ?? 0);
      return {
        html: `<strong>Analisis Gaji Graduan (${ui.year})</strong><br>
               Gaji &gt; RM2,000: <strong>${fmt(k.gajiKpi)}</strong> (sasaran: ${T.gaji}%)<br>
               ${(k.gajiKpi ?? 0) >= T.gaji ? "✅ Mencapai sasaran" : `⚠️ ${gap.toFixed(1)} mata di bawah sasaran`}<br><br>
               Taburan Gaji:<br>
               <table class="ai-ctable">
                 <thead><tr><th>Julat Gaji</th><th style="text-align:right">Bilangan</th><th style="text-align:right">%</th></tr></thead>
                 <tbody>${distr}</tbody>
               </table>`,
        suggs: ["Pecahkan data mengikut sektor", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: sector breakdown ----
    if (/sektor|sector|industri|swasta|kerajaan|glc|bekerja sendiri/i.test(q)) {
      const rows = Object.entries(k.sektor).map(([s, n]) => {
        const p2 = k.bekerja ? ((n / k.bekerja) * 100).toFixed(1) : "—";
        return `<tr><td>${s}</td><td style="text-align:right;font-weight:700">${fmtN(n)}</td><td style="text-align:right">${p2}%</td></tr>`;
      }).join("");
      return {
        html: `<strong>Pecahan Sektor Pekerjaan (${ui.year})</strong><br>
               Jumlah bekerja: <strong>${fmtN(k.bekerja)}</strong><br><br>
               <table class="ai-ctable">
                 <thead><tr><th>Sektor</th><th style="text-align:right">Bilangan</th><th style="text-align:right">%</th></tr></thead>
                 <tbody>${rows}</tbody>
               </table>`,
        suggs: ["Siapa graduan bergaji > RM2,000?", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: employment match / sepadan ----
    if (/sepadan|bidang|field.?match|relevant|relevan|kerjaya/i.test(q)) {
      const gap = T.sepadan - (k.sepadan ?? 0);
      return {
        html: `<strong>Kerja Sepadan Bidang (${ui.year})</strong><br>
               Nilai semasa: <strong>${fmt(k.sepadan)}</strong><br>
               Sasaran: <strong>${T.sepadan}%</strong><br>
               Status: ${pill(k.sepadan, T.sepadan)}<br>
               ${(k.sepadan ?? 0) < T.sepadan
                 ? `⚠️ ${gap.toFixed(1)} mata di bawah sasaran.<br><br>💡 <em>Semak kurikulum bersama industri setiap 2 tahun dan perbanyak latihan industri.</em>`
                 : `✅ Graduan bekerja dalam bidang pengajian mereka — program akademik relevan!`}`,
        suggs: ["Pecahkan data mengikut sektor", "Program mana paling lemah?"]
      };
    }

    // ---- INTENT: employment speed / tempoh ----
    if (/tempoh|6 bulan|cepat|laju|speed|masa dapat kerja/i.test(q)) {
      return {
        html: `<strong>Masa Mendapat Pekerjaan (≤ 6 Bulan) — ${ui.year}</strong><br>
               Nilai semasa: <strong>${fmt(k.tempoh)}</strong><br>
               Sasaran: <strong>${T.tempoh}%</strong><br>
               Status: ${pill(k.tempoh, T.tempoh)}<br><br>
               ${(k.tempoh ?? 0) >= T.tempoh
                 ? "⚡ Graduan berdaya saing — majoriti mendapat pekerjaan dalam 6 bulan."
                 : "💡 <em>Pertingkatkan persediaan kerjaya: resume workshop, mock interview, dan fairs industri.</em>"}`,
        suggs: ["Trend GE 3 tahun lepas", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: GE / employment rate ----
    if (/\bge\b|kadar bekerja|employment rate|kadar pekerjaan|bekerja/i.test(q)) {
      const prevK = snap(ui.year - 1);
      const delta = k.ge != null && prevK.graduan ? k.ge - (prevK.ge ?? 0) : null;
      return {
        html: `<strong>Kadar Bekerja GE (${ui.year})</strong><br>
               Nilai semasa: <strong>${fmt(k.ge)}</strong><br>
               Tahun lepas: <strong>${fmt(prevK.ge)}</strong><br>
               Perubahan: ${delta != null ? `<strong style="color:${delta>=0?"var(--good)":"var(--bad)"}">${delta>=0?"▲":"▼"} ${Math.abs(delta).toFixed(1)} mata</strong>` : "—"}<br>
               Sasaran: <strong>${T.ge}%</strong><br>
               Status: ${pill(k.ge, T.ge)}`,
        suggs: ["Trend GE 3 tahun lepas", "Perbandingan semua program", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: GM / marketability ----
    if (/\bgm\b|kebolehpasaran|marketab|graduability/i.test(q)) {
      const prevK = snap(ui.year - 1);
      const delta = k.gm != null && prevK.graduan ? k.gm - (prevK.gm ?? 0) : null;
      return {
        html: `<strong>Kebolehpasaran GM (${ui.year})</strong><br>
               Nilai semasa: <strong>${fmt(k.gm)}</strong><br>
               Tahun lepas: <strong>${fmt(prevK.gm)}</strong><br>
               Perubahan: ${delta != null ? `<strong style="color:${delta>=0?"var(--good)":"var(--bad)"}">${delta>=0?"▲":"▼"} ${Math.abs(delta).toFixed(1)} mata</strong>` : "—"}<br>
               Sasaran: <strong>${T.gm}%</strong><br>
               Status: ${pill(k.gm, T.gm)}`,
        suggs: ["Trend GM sepanjang tahun", "Program mana paling lemah?"]
      };
    }

    // ---- INTENT: recommendations / cadangan ----
    if (/cadangan|recommendation|tindakan|strategi|improve|tingkat|naik/i.test(q)) {
      const { recs } = aiAnalysis();
      return {
        html: `<strong>Cadangan Tindakan Strategik (${ui.year})</strong><br><br>` +
          recs.map((r, i) => {
            const impColor = r.impact === "high" ? "var(--bad)" : r.impact === "med" ? "var(--warn)" : "var(--good)";
            return `<div style="margin-bottom:10px;padding:10px 12px;background:var(--panel-2);border-radius:10px;border:1px solid var(--line)">
              <strong>${i+1}. ${r.title}</strong><br>
              <span style="font-size:12.5px;color:var(--text2)">${r.body}</span><br>
              <span style="font-size:11.5px;color:${impColor};font-weight:700;margin-top:4px;display:inline-block">⚡ ${r.label}</span>
            </div>`;
          }).join(""),
        suggs: ["Program mana paling lemah?", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: specific program lookup by code ----
    const progMatch = PROGRAMS.find(p => ql.includes(p.code.toLowerCase()) || ql.includes(p.name.toLowerCase()));
    if (progMatch) {
      const pk = calc(filterRecs(ui.year, progMatch.code));
      if (pk.graduan === 0) {
        return { html: `Tiada data untuk program <strong>${progMatch.code}</strong> pada tahun ${ui.year}.`, suggs: [] };
      }
      const sc = scoreOf(pk);
      return {
        html: `<strong>${progMatch.code} — ${progMatch.name}</strong><br>
               Jabatan: ${progMatch.jabatan}<br>
               Skor: <strong>${sc}/100</strong><br>
               Graduan: ${fmtN(pk.graduan)} | Responden: ${fmtN(pk.responden)}<br><br>
               ${kpiTableHTML(pk, ui.year, progMatch.code)}`,
        suggs: ["Perbandingan semua program", "Program mana paling lemah?"]
      };
    }

    // ---- INTENT: how many graduates / statistics ----
    if (/berapa|jumlah|bilangan|graduan|how many|total/i.test(q)) {
      return {
        html: `<strong>Statistik Graduan (${ui.year})</strong><br>
               Jumlah Graduan: <strong>${fmtN(k.graduan)}</strong><br>
               Responden SKPG: <strong>${fmtN(k.responden)}</strong> (${fmt(k.resp)})<br>
               Bekerja: <strong>${fmtN(k.bekerja)}</strong><br>
               Belum Bekerja: <strong>${fmtN(k.status["Belum Bekerja"])}</strong><br>
               Melanjutkan Pengajian: <strong>${fmtN(k.status["Melanjutkan Pengajian"])}</strong><br>
               Menunggu Penempatan: <strong>${fmtN(k.status["Menunggu Penempatan"])}</strong>`,
        suggs: ["Pecahkan data mengikut sektor", "Ringkasan KPI tahun ini"]
      };
    }

    // ---- INTENT: targets / sasaran ----
    if (/sasaran|target|kpi def|KPI formula|matlamat/i.test(q)) {
      const rows = KPI_DEF.map(d =>
        `<tr><td>${d.icon} ${d.name}</td><td style="text-align:right;font-weight:700">${T[d.key]}%</td><td style="color:var(--muted);font-size:12px">${d.formula}</td></tr>`
      ).join("");
      return {
        html: `<strong>Sasaran KPI Semasa</strong><br>
               <table class="ai-ctable">
                 <thead><tr><th>KPI</th><th style="text-align:right">Sasaran</th><th>Formula</th></tr></thead>
                 <tbody>${rows}</tbody>
               </table>`,
        suggs: ["Ringkasan KPI tahun ini", "Cadangan tindakan strategik"]
      };
    }

    // ---- INTENT: help / boleh tanya apa ----
    if (/tolong|help|apa boleh|soalan apa|tanya apa/i.test(q)) {
      return {
        html: `Saya boleh menjawab soalan seperti:<br><br>
               📊 <strong>KPI & Status</strong><br>
               • "Ringkasan KPI tahun ini"<br>• "Bagaimana kadar GE?"<br>• "Status GM 2026"<br><br>
               📈 <strong>Trend & Perbandingan</strong><br>
               • "Trend GE 3 tahun lepas"<br>• "Perbandingan semua program"<br><br>
               📍 <strong>Lokasi Pekerjaan</strong><br>
               • "Majoriti graduan bekerja di negeri mana?"<br>• "Berapa ramai kekal di Sarawak?"<br>• "Graduan yang bekerja di Miri"<br><br>
               🔍 <strong>Pecahan Data</strong><br>
               • "Pecahkan data mengikut sektor"<br>• "Siapa graduan bergaji > RM2,000?"<br><br>
               💡 <strong>Cadangan & Analisis</strong><br>
               • "Cadangan untuk tingkatkan KPI"<br>• "Program mana paling lemah?"`,
        suggs: SUGGESTIONS.slice(0, 6)
      };
    }

    // ---- FALLBACK ----
    return {
      html: `Saya tidak pasti maksud soalan anda. Cuba tanya dengan lebih spesifik, contohnya:<br>
             • "Ringkasan KPI tahun ini"<br>
             • "Program mana paling lemah?"<br>
             • "Trend GE 3 tahun lepas"<br>
             • "Majoriti graduan bekerja di negeri mana?"<br>
             • "Pecahkan data mengikut sektor"<br><br>
             Atau klik salah satu soalan di bawah:`,
      suggs: SUGGESTIONS.slice(0, 5)
    };
  }

  // Show unread badge when first loaded (delayed to draw attention)
  setTimeout(() => {
    if (!isOpen) {
      unread.style.display = "flex";
    }
  }, 2200);

})();
