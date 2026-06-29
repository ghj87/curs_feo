/* ============================================================
   ITReport — клиентское одностраничное приложение (SPA)
   Чистый JavaScript без внешних библиотек. Взаимодействие с
   сервером — через REST API (fetch, формат JSON), авторизация —
   по JWT-токену, хранящемуся в localStorage.
   ============================================================ */
"use strict";

/* ---------- Иконки (встроенные SVG, набор lucide) ---------- */
const I = {
  dashboard: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  briefcase: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  list: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  file: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  building: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="22" x2="9" y2="18"/><line x1="15" y1="22" x2="15" y2="18"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/></svg>',
  wallet: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',
  calendar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  trend: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  edit: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
  trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  eye: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  pdf: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>',
  act: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  invoice: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="12" y1="11" x2="12" y2="17"/><path d="M9.5 12.5h3.2a1.3 1.3 0 0 1 0 2.6H9.8"/></svg>',
  summary: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  registry: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
  chart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>',
  inbox: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  upload: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  coins: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="M16.71 13.88l.7.71-2.82 2.82"/></svg>',
  wallet2: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4z"/></svg>',
  clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  check2: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
};

// Статусы оплаты счёта → бейдж.
const PAY_BADGE = {
  paid:    { label: "Оплачен",   cls: "badge-green" },
  partial: { label: "Частично",  cls: "badge-amber" },
  issued:  { label: "Не оплачен", cls: "badge-gray" },
};

const KIND = {
  act:      { title: "Акт выполненных работ",     icon: I.act,      badge: "badge-green",  short: "Акт" },
  invoice:  { title: "Счёт на оплату",            icon: I.invoice,  badge: "badge-amber",  short: "Счёт" },
  summary:  { title: "Сводный отчёт по услугам",  icon: I.summary,  badge: "badge-blue",   short: "Сводный" },
  registry: { title: "Реестр оказанных услуг",    icon: I.registry, badge: "badge-purple", short: "Реестр" },
};

/* ---------- Состояние приложения ---------- */
const State = {
  token: localStorage.getItem("itr_token") || null,
  user: JSON.parse(localStorage.getItem("itr_user") || "null"),
  cache: {},
};

/* ---------- Утилиты ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (v) => (Number(v) || 0).toLocaleString("ru-RU",
  { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₽";
const num = (v) => (Number(v) || 0).toLocaleString("ru-RU");
function fmtDate(s) {
  if (!s) return "—";
  const d = new Date(s.length <= 10 ? s + "T00:00:00" : s);
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function initials(name) {
  const p = String(name || "").split(" ");
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase();
}
function todayISO() { return new Date().toISOString().slice(0, 10); }
function monthsAgoISO(n) {
  const d = new Date(); d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 10);
}
function monthLabel(ym) {
  const [y, m] = ym.split("-");
  const names = ["янв","фев","мар","апр","май","июн","июл","авг","сен","окт","ноя","дек"];
  return names[parseInt(m, 10) - 1] + " " + y.slice(2);
}

/* ---------- Уведомления ---------- */
function toast(msg, type = "info") {
  const ic = type === "success" ? I.check : type === "error" ? I.alert : I.alert;
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.innerHTML = `<span class="t-ic">${ic}</span><span>${esc(msg)}</span>`;
  $("#toast-container").appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateX(40px)";
    el.style.transition = "all .3s"; setTimeout(() => el.remove(), 300); }, 3200);
}

/* ---------- API-клиент ---------- */
async function api(path, opts = {}) {
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (State.token) headers["Authorization"] = "Bearer " + State.token;
  const res = await fetch("/api" + path, { ...opts, headers });
  if (res.status === 401 && State.token) { doLogout(); throw new Error("Сессия истекла"); }
  if (!res.ok) {
    let detail = "Ошибка запроса";
    try { detail = (await res.json()).detail || detail; } catch (e) {}
    const err = new Error(detail); err.status = res.status; throw err;
  }
  if (res.headers.get("content-type")?.includes("application/json")) return res.json();
  return res;
}

/* ---------- Загрузка файлов (PDF/Excel) ---------- */
async function downloadFile(path, fallbackName) {
  try {
    const res = await fetch("/api" + path, {
      headers: { "Authorization": "Bearer " + State.token } });
    if (!res.ok) throw new Error("Не удалось сформировать файл");
    const blob = await res.blob();
    let name = fallbackName;
    const cd = res.headers.get("content-disposition");
    if (cd) { const m = cd.match(/filename\*=UTF-8''(.+)/); if (m) name = decodeURIComponent(m[1]); }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    a.remove(); URL.revokeObjectURL(url);
    toast("Файл сформирован: " + name, "success");
  } catch (e) { toast(e.message, "error"); }
}

/* ============================================================
   СТРАНИЦА ВХОДА
   ============================================================ */
function renderLogin() {
  document.body.className = "";
  $("#app").innerHTML = `
  <div class="login-wrap">
    <div class="login-brand">
      <div class="login-brand-top">
        <div class="login-logo">
          <span class="logo-badge">${I.chart}</span>
          <div>ITReport<small>Автоматизация отчётности</small></div>
        </div>
      </div>
      <div class="login-hero">
        <h1>Автоматизированная система составления отчётных форм ИТ-услуг</h1>
        <p>Учёт оказанных услуг и автоматическое формирование актов, счетов
           и отчётов с выгрузкой в PDF и Excel.</p>
      </div>
      <div class="login-features">
        <div class="login-feature"><span class="lf-ic">${I.act}</span> Акты, счета, сводные отчёты и реестры</div>
        <div class="login-feature"><span class="lf-ic">${I.download}</span> Экспорт в PDF и Excel в один клик</div>
        <div class="login-feature"><span class="lf-ic">${I.shield}</span> Разграничение прав доступа по ролям</div>
      </div>
    </div>
    <div class="login-form-side">
      <div class="login-card">
        <h2>Вход в систему</h2>
        <p class="sub">Введите учётные данные для доступа к рабочему месту</p>
        <form id="loginForm">
          <div class="field">
            <label>Электронная почта</label>
            <div class="input-group"><span class="ic">${I.mail}</span>
              <input class="input" type="email" id="email" value="admin@itreport.ru" required></div>
          </div>
          <div class="field">
            <label>Пароль</label>
            <div class="input-group"><span class="ic">${I.lock}</span>
              <input class="input" type="password" id="password" value="admin123" required></div>
          </div>
          <button class="btn btn-primary btn-block btn-lg" type="submit" id="loginBtn">Войти</button>
        </form>
        <div class="demo-hint">
          <b>Демонстрационные учётные записи:</b>
          <div class="row"><span>Администратор</span><span>admin@itreport.ru / admin123</span></div>
          <div class="row"><span>Менеджер</span><span>manager@itreport.ru / manager123</span></div>
        </div>
      </div>
    </div>
  </div>`;

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#loginBtn"); btn.disabled = true; btn.textContent = "Вход…";
    try {
      const data = await api("/auth/login", { method: "POST",
        body: JSON.stringify({ email: $("#email").value, password: $("#password").value }) });
      State.token = data.access_token; State.user = data.user;
      localStorage.setItem("itr_token", State.token);
      localStorage.setItem("itr_user", JSON.stringify(State.user));
      toast("Добро пожаловать, " + data.user.full_name.split(" ")[0] + "!", "success");
      location.hash = "#/dashboard"; renderApp();
    } catch (err) {
      toast(err.message, "error"); btn.disabled = false; btn.textContent = "Войти";
    }
  });
}

function doLogout() {
  State.token = null; State.user = null;
  localStorage.removeItem("itr_token"); localStorage.removeItem("itr_user");
  location.hash = "#/login"; renderLogin();
}

/* ============================================================
   КАРКАС ПРИЛОЖЕНИЯ (sidebar + topbar)
   ============================================================ */
const NAV = [
  { id: "dashboard", label: "Дашборд", icon: I.dashboard },
  { id: "clients", label: "Клиенты", icon: I.building },
  { id: "services", label: "Услуги", icon: I.briefcase },
  { id: "records", label: "Учёт", icon: I.list },
  { id: "reports", label: "Отчёты", icon: I.file },
  { id: "debts", label: "Долги", icon: I.wallet2 },
  { id: "users", label: "Пользователи", icon: I.users, admin: true },
];
const PAGE_TITLES = {
  dashboard: ["Дашборд", "Сводная аналитика по оказанным услугам"],
  clients: ["Клиенты", "Справочник контрагентов"],
  services: ["Каталог услуг", "Перечень ИТ-услуг и расценок"],
  records: ["Учёт оказанных услуг", "Журнал выполненных работ"],
  reports: ["Отчётные формы", "Формирование и выгрузка документов"],
  debts: ["Оплаты и долги", "Учёт оплаты счетов и дебиторская задолженность"],
  users: ["Пользователи", "Учётные записи сотрудников"],
};

function renderApp() {
  if (!State.token || !State.user) { renderLogin(); return; }
  document.body.className = "app";
  const u = State.user;
  const navItems = NAV.filter(n => !n.admin || u.role === "admin").map(n => `
    <a class="nav-item" data-nav="${n.id}" onclick="location.hash='#/${n.id}'">
      ${n.icon}<span>${n.label}</span></a>`).join("");

  $("#app").innerHTML = `
  <header class="appbar">
    <div class="appbar-inner">
      <div class="brand">
        <span class="brand-badge">${I.chart}</span>
        <div class="brand-text">ITReport<small>Отчётные формы ИТ-услуг</small></div>
      </div>
      <nav class="topnav">${navItems}</nav>
      <div class="appbar-user">
        <span class="role-pill ${u.role}">${u.role === "admin" ? I.shield : I.users}
          ${u.role === "admin" ? "Администратор" : "Менеджер"}</span>
        <div class="user-chip">
          <div class="avatar">${initials(u.full_name)}</div>
          <div class="su-info">
            <div class="su-name">${esc(u.full_name.split(" ").slice(0,2).join(" "))}</div>
            <div class="su-role">${esc(u.position || (u.role === "admin" ? "Администратор" : "Менеджер"))}</div>
          </div>
        </div>
        <button class="icon-btn" title="Выйти" onclick="doLogout()">${I.logout}</button>
      </div>
    </div>
  </header>
  <main class="content">
    <div class="content-inner">
      <div class="page-header">
        <div><h1 id="pageTitle"></h1><div class="crumbs" id="pageCrumb"></div></div>
        <div id="pageActions" class="page-actions"></div>
      </div>
      <div id="view"></div>
    </div>
  </main>`;

  window.doLogout = doLogout;
  route();
}

function setActiveNav(page) {
  document.querySelectorAll(".nav-item").forEach(el =>
    el.classList.toggle("active", el.dataset.nav === page));
  const [t, c] = PAGE_TITLES[page] || ["", ""];
  if ($("#pageTitle")) { $("#pageTitle").textContent = t; $("#pageCrumb").textContent = c; }
  if ($("#pageActions")) $("#pageActions").innerHTML = "";  // очищается перед отрисовкой страницы
}

/* ---------- Роутер ---------- */
function route() {
  const hash = location.hash || "#/dashboard";
  if (!State.token) { renderLogin(); return; }
  if (!$("#view")) { renderApp(); return; }
  const parts = hash.replace("#/", "").split("/");
  const page = parts[0] || "dashboard";
  $("#sidebar")?.classList.remove("open");
  setActiveNav(page);
  const map = {
    dashboard: pageDashboard, clients: pageClients, services: pageServices,
    records: pageRecords, reports: pageReports, debts: pageDebts,
    users: pageUsers,
  };
  (map[page] || pageDashboard)();
}

function loading() { $("#view").innerHTML = `<div class="page"><div class="spinner"></div></div>`; }
function setPageActions(html) { const el = $("#pageActions"); if (el) el.innerHTML = html || ""; }
function emptyState(icon, title, text, btn) {
  return `<div class="empty"><div class="empty-ic">${icon}</div>
    <h4>${title}</h4><p>${text}</p>${btn || ""}</div>`;
}

/* ============================================================
   ДАШБОРД
   ============================================================ */
let _dashFilter = { client_id: "", from: "", to: "" };
function applyDashFilter() {
  _dashFilter = { client_id: $("#dashClient").value, from: $("#dashFrom").value,
                  to: $("#dashTo").value };
  pageDashboard();
}
function resetDashFilter() { _dashFilter = { client_id: "", from: "", to: "" }; pageDashboard(); }

async function pageDashboard() {
  loading();
  let d, clients;
  try {
    const qs = new URLSearchParams();
    if (_dashFilter.client_id) qs.set("client_id", _dashFilter.client_id);
    if (_dashFilter.from) qs.set("period_start", _dashFilter.from);
    if (_dashFilter.to) qs.set("period_end", _dashFilter.to);
    [d, clients] = await Promise.all([api("/dashboard?" + qs.toString()), api("/clients")]);
  } catch (e) { return; }
  _clients = clients;

  const maxRev = Math.max(...d.revenue_by_month.map(r => r.amount), 1);
  const bars = d.revenue_by_month.length ? d.revenue_by_month.map(r => `
    <div class="chart-col">
      <div class="chart-bar" style="height:${Math.max(6, r.amount / maxRev * 100)}%">
        <span class="bv">${Math.round(r.amount / 1000)}к</span></div>
      <span class="chart-x">${monthLabel(r.month)}</span>
    </div>`).join("") : `<div class="empty" style="margin:auto">Нет данных за период</div>`;

  const barList = (arr) => {
    const mx = Math.max(...arr.map(s => s.amount), 1);
    return arr.length ? arr.map(s => `
      <div class="topbar-row">
        <div class="tb-head"><span class="tb-name">${esc(s.name)}</span>
          <span class="tb-val">${money(s.amount)}</span></div>
        <div class="tb-track"><div class="tb-fill" style="width:${s.amount / mx * 100}%"></div></div>
      </div>`).join("") : '<div class="cell-sub">Нет данных</div>';
  };

  const recent = d.recent_records.length ? d.recent_records.map(r => `
    <tr><td><div class="cell-strong">${esc(r.service_name)}</div>
      <div class="cell-sub">${esc(r.client_name)}</div></td>
      <td class="cell-sub">${fmtDate(r.date)}</td>
      <td class="num money">${money(r.amount)}</td></tr>`).join("")
    : `<tr><td colspan="3" class="cell-sub" style="text-align:center;padding:24px">Нет записей за период</td></tr>`;

  const clientOpts = `<option value="">Все клиенты</option>` + _clients.map(c =>
    `<option value="${c.id}" ${String(_dashFilter.client_id) === String(c.id) ? "selected" : ""}>${esc(c.name)}</option>`).join("");

  $("#view").innerHTML = `<div class="page">
    <div class="card" style="margin-bottom:18px"><div class="card-pad" style="padding:13px 18px;display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap">
      <div class="field" style="margin:0;min-width:230px"><label>Клиент</label>
        <select class="select" id="dashClient">${clientOpts}</select></div>
      <div class="field" style="margin:0"><label>Период с</label>
        <input class="input" id="dashFrom" type="date" value="${_dashFilter.from}"></div>
      <div class="field" style="margin:0"><label>по</label>
        <input class="input" id="dashTo" type="date" value="${_dashFilter.to}"></div>
      <button class="btn btn-primary" onclick="applyDashFilter()">${I.search} Применить</button>
      ${d.filtered ? `<button class="btn btn-light" onclick="resetDashFilter()">Сбросить</button>
        <span class="badge badge-amber" style="margin-bottom:9px">Фильтр активен</span>` : ""}
    </div></div>
    <div class="stats-grid">
      ${statCard(I.wallet, "ic-green", money(d.total_amount), "Стоимость услуг", d.filtered ? "за выбранный период" : "за всё время")}
      ${statCard(I.wallet2, "ic-amber", money(d.total_debt), "Дебиторская задолженность", "ожидает оплаты", "location.hash='#/debts'")}
      ${statCard(I.briefcase, "ic-blue", num(d.records_count), "Записей об услугах", "в журнале учёта")}
      ${statCard(I.file, "ic-indigo", num(d.reports_count), "Отчётных форм", "сформировано")}
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div><h3>Динамика стоимости услуг</h3>
          <div class="sub">Сумма оказанных услуг по месяцам</div></div>
          <span class="badge badge-green">${I.trend} ${money(d.month_amount)} за месяц</span></div>
        <div class="card-pad"><div class="chart-bars">${bars}</div></div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3>Топ услуг</h3>
          <div class="sub">По суммарной стоимости</div></div></div>
        <div class="card-pad"><div class="topbars">${barList(d.top_services)}</div></div>
      </div>
    </div>
    <div class="grid-2-eq" style="margin-top:18px">
      <div class="card">
        <div class="card-head"><div><h3>Топ клиентов</h3>
          <div class="sub">По объёму оказанных услуг</div></div></div>
        <div class="card-pad"><div class="topbars">${barList(d.top_clients)}</div></div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3>Последние записи об услугах</h3>
          <div class="sub">Недавно добавленные работы</div></div>
          <button class="btn btn-light" onclick="location.hash='#/records'">Все записи</button></div>
        <div class="table-wrap"><table class="tbl"><thead><tr>
          <th>Услуга / клиент</th><th>Дата</th><th class="num">Стоимость</th>
        </tr></thead><tbody>${recent}</tbody></table></div>
      </div>
    </div>
  </div>`;
}
function statCard(icon, cls, val, label, trend, onclick) {
  const cursor = onclick ? "cursor:pointer" : "";
  const click = onclick ? `onclick="${onclick}"` : "";
  return `<div class="stat" style="${cursor}" ${click}><div class="stat-ic ${cls}">${icon}</div>
    <div class="stat-val">${val}</div><div class="stat-label">${label}</div>
    <div class="stat-trend" style="color:var(--text-muted);font-weight:500">${trend}</div></div>`;
}

/* ============================================================
   КЛИЕНТЫ
   ============================================================ */
let _clients = [];
async function pageClients() {
  loading();
  try { _clients = await api("/clients"); } catch (e) { return; }
  renderClients();
}
function clientsResults(list) {
  const isAdmin = State.user.role === "admin";
  if (!list.length) return emptyState(I.building, "Клиентов не найдено",
    "Добавьте первого клиента в справочник",
    `<button class="btn btn-primary" style="margin-top:14px" onclick="clientModal()">${I.plus} Новый клиент</button>`);
  const rows = list.map(c => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:11px">
        <div class="avatar avatar-sq">${initials(c.name.replace(/[«»ООО АО ИП]/g, ""))}</div>
        <div><div class="cell-strong">${esc(c.name)}</div>
        <div class="cell-sub">ИНН ${esc(c.inn || "—")}</div></div></div></td>
      <td>${esc(c.contact_person || "—")}</td>
      <td class="cell-sub">${esc(c.phone || "—")}<br>${esc(c.email || "")}</td>
      <td class="cell-sub">${esc(c.address || "—")}</td>
      <td class="actions">
        <button class="icon-btn" title="Редактировать" onclick="clientModal(${c.id})">${I.edit}</button>
        ${isAdmin ? `<button class="icon-btn danger" title="Удалить" onclick="delClient(${c.id})">${I.trash}</button>` : ""}
      </td>
    </tr>`).join("");
  return `<table class="tbl"><thead><tr>
    <th>Организация</th><th>Контактное лицо</th><th>Контакты</th><th>Адрес</th><th></th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}
function renderClients() {
  setPageActions(`<button class="btn btn-light" onclick="importModal('clients')">${I.upload} Импорт</button>
    <button class="btn btn-primary" onclick="clientModal()">${I.plus} Новый клиент</button>`);
  // Поле поиска отрисовывается один раз; при вводе обновляется только
  // содержимое таблицы (#clientResults), поэтому фокус не теряется.
  $("#view").innerHTML = `<div class="page">
    <div class="toolbar">
      <div class="search">${searchIcon()}<input placeholder="Поиск по названию, ИНН, контакту…"
        oninput="filterClients(this.value)" autofocus></div>
      <span class="badge badge-gray" id="clientCount">Всего: ${_clients.length}</span>
    </div>
    <div class="card"><div class="table-wrap" id="clientResults">${clientsResults(_clients)}</div></div>
  </div>`;
}
function filterClients(q) {
  const list = _clients.filter(c =>
    !q || (c.name + c.inn + c.contact_person).toLowerCase().includes(q.toLowerCase()));
  $("#clientResults").innerHTML = clientsResults(list);
  $("#clientCount").textContent = "Всего: " + list.length;
}
function clientModal(id) {
  const c = id ? _clients.find(x => x.id === id) : {};
  openModal({
    title: id ? "Редактирование клиента" : "Новый клиент",
    sub: "Контрагент, которому оказываются ИТ-услуги",
    body: `
      <div class="field"><label>Наименование организации *</label>
        <input class="input" id="f_name" value="${esc(c.name || "")}" placeholder="ООО «Компания»"></div>
      <div class="form-row">
        <div class="field"><label>ИНН</label>
          <input class="input" id="f_inn" value="${esc(c.inn || "")}" placeholder="7700000000"></div>
        <div class="field"><label>Контактное лицо</label>
          <input class="input" id="f_contact" value="${esc(c.contact_person || "")}" placeholder="Иванов И.И."></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Телефон</label>
          <input class="input" id="f_phone" value="${esc(c.phone || "")}" placeholder="+7 (___) ___-__-__"></div>
        <div class="field"><label>Email</label>
          <input class="input" id="f_email" value="${esc(c.email || "")}" placeholder="mail@company.ru"></div>
      </div>
      <div class="field"><label>Адрес</label>
        <input class="input" id="f_address" value="${esc(c.address || "")}" placeholder="г. Москва, ул. …"></div>`,
    okText: id ? "Сохранить" : "Добавить",
    onOk: async () => {
      const payload = { name: $("#f_name").value.trim(), inn: $("#f_inn").value.trim(),
        contact_person: $("#f_contact").value.trim(), phone: $("#f_phone").value.trim(),
        email: $("#f_email").value.trim(), address: $("#f_address").value.trim() };
      if (!payload.name) { toast("Укажите наименование организации", "error"); return false; }
      try {
        await api(id ? `/clients/${id}` : "/clients",
          { method: id ? "PUT" : "POST", body: JSON.stringify(payload) });
        toast(id ? "Клиент обновлён" : "Клиент добавлен", "success");
        await pageClients(); return true;
      } catch (e) { toast(e.message, "error"); return false; }
    },
  });
}
async function delClient(id) {
  confirmModal("Удалить клиента?", "Запись будет удалена вместе со связанными данными.", async () => {
    try { await api(`/clients/${id}`, { method: "DELETE" });
      toast("Клиент удалён", "success"); await pageClients();
    } catch (e) { toast(e.message, "error"); }
  });
}

/* ============================================================
   КАТАЛОГ УСЛУГ
   ============================================================ */
let _services = [];
const CAT_BADGE = { "Поддержка": "badge-blue", "Разработка": "badge-purple",
  "Инфраструктура": "badge-cyan", "Консалтинг": "badge-amber" };
async function pageServices() {
  loading();
  try { _services = await api("/services"); } catch (e) { return; }
  renderServices();
}
function servicesResults(list) {
  const isAdmin = State.user.role === "admin";
  if (!list.length) return emptyState(I.briefcase, "Услуг не найдено",
    "Добавьте услуги в каталог",
    `<button class="btn btn-primary" style="margin-top:14px" onclick="serviceModal()">${I.plus} Новая услуга</button>`);
  const rows = list.map(s => `
    <tr>
      <td><div class="cell-strong">${esc(s.name)}</div>
        ${s.description ? `<div class="cell-sub">${esc(s.description)}</div>` : ""}</td>
      <td><span class="badge ${CAT_BADGE[s.category] || "badge-gray"}">${esc(s.category || "—")}</span></td>
      <td class="cell-sub">${esc(s.unit)}</td>
      <td class="num money">${money(s.price)}</td>
      <td>${s.is_active ? '<span class="badge badge-green"><span class="badge-dot"></span>Активна</span>'
        : '<span class="badge badge-gray">Скрыта</span>'}</td>
      <td class="actions">
        <button class="icon-btn" title="Редактировать" onclick="serviceModal(${s.id})">${I.edit}</button>
        ${isAdmin ? `<button class="icon-btn danger" title="Удалить" onclick="delService(${s.id})">${I.trash}</button>` : ""}
      </td>
    </tr>`).join("");
  return `<table class="tbl"><thead><tr>
    <th>Наименование услуги</th><th>Категория</th><th>Ед.</th>
    <th class="num">Цена</th><th>Статус</th><th></th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}
function renderServices() {
  setPageActions(`<button class="btn btn-light" onclick="importModal('services')">${I.upload} Импорт</button>
    <button class="btn btn-primary" onclick="serviceModal()">${I.plus} Новая услуга</button>`);
  $("#view").innerHTML = `<div class="page">
    <div class="toolbar">
      <div class="search">${searchIcon()}<input placeholder="Поиск по названию или категории…"
        oninput="filterServices(this.value)" autofocus></div>
      <span class="badge badge-gray" id="serviceCount">Всего: ${_services.length}</span>
    </div>
    <div class="card"><div class="table-wrap" id="serviceResults">${servicesResults(_services)}</div></div>
  </div>`;
}
function filterServices(q) {
  const list = _services.filter(s =>
    !q || (s.name + s.category).toLowerCase().includes(q.toLowerCase()));
  $("#serviceResults").innerHTML = servicesResults(list);
  $("#serviceCount").textContent = "Всего: " + list.length;
}
function serviceModal(id) {
  const s = id ? _services.find(x => x.id === id) : { unit: "час", is_active: true };
  const cats = ["Поддержка", "Разработка", "Инфраструктура", "Консалтинг"];
  const units = ["час", "проект", "месяц", "шт", "услуга"];
  openModal({
    title: id ? "Редактирование услуги" : "Новая услуга",
    sub: "Позиция каталога ИТ-услуг",
    body: `
      <div class="field"><label>Наименование услуги *</label>
        <input class="input" id="f_name" value="${esc(s.name || "")}" placeholder="Например, настройка сервера"></div>
      <div class="form-row">
        <div class="field"><label>Категория</label>
          <select class="select" id="f_cat">${cats.map(c =>
            `<option ${s.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
        <div class="field"><label>Единица измерения</label>
          <select class="select" id="f_unit">${units.map(u =>
            `<option ${s.unit === u ? "selected" : ""}>${u}</option>`).join("")}</select></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Цена за единицу, ₽ *</label>
          <input class="input" id="f_price" type="number" min="0" step="0.01" value="${s.price || 0}"></div>
        <div class="field"><label>Статус</label>
          <select class="select" id="f_active">
            <option value="1" ${s.is_active ? "selected" : ""}>Активна</option>
            <option value="0" ${!s.is_active ? "selected" : ""}>Скрыта</option></select></div>
      </div>
      <div class="field"><label>Описание</label>
        <textarea class="input" id="f_desc" placeholder="Краткое описание услуги">${esc(s.description || "")}</textarea></div>`,
    okText: id ? "Сохранить" : "Добавить",
    onOk: async () => {
      const payload = { name: $("#f_name").value.trim(), category: $("#f_cat").value,
        unit: $("#f_unit").value, price: parseFloat($("#f_price").value) || 0,
        description: $("#f_desc").value.trim(), is_active: $("#f_active").value === "1" };
      if (!payload.name) { toast("Укажите наименование услуги", "error"); return false; }
      try {
        await api(id ? `/services/${id}` : "/services",
          { method: id ? "PUT" : "POST", body: JSON.stringify(payload) });
        toast(id ? "Услуга обновлена" : "Услуга добавлена", "success");
        await pageServices(); return true;
      } catch (e) { toast(e.message, "error"); return false; }
    },
  });
}
async function delService(id) {
  confirmModal("Удалить услугу?", "Услуга будет удалена из каталога.", async () => {
    try { await api(`/services/${id}`, { method: "DELETE" });
      toast("Услуга удалена", "success"); await pageServices();
    } catch (e) { toast(e.message, "error"); }
  });
}

/* ============================================================
   УЧЁТ ОКАЗАННЫХ УСЛУГ
   ============================================================ */
let _records = [];
async function pageRecords() {
  loading();
  try {
    [_records, _clients, _services] = await Promise.all([
      api("/records"), api("/clients"), api("/services")]);
  } catch (e) { return; }
  renderRecords();
}
function recordsResults(list) {
  if (!list.length) return emptyState(I.list, "Записей не найдено",
    "Добавьте первую запись об оказанной услуге",
    `<button class="btn btn-primary" style="margin-top:14px" onclick="recordModal()">${I.plus} Добавить запись</button>`);
  const rows = list.map(r => `
    <tr>
      <td class="cell-sub">${fmtDate(r.date)}</td>
      <td><div class="cell-strong">${esc(r.service_name)}</div>
        ${r.comment ? `<div class="cell-sub">${esc(r.comment)}</div>` : ""}</td>
      <td>${esc(r.client_name)}</td>
      <td class="cell-sub">${esc(r.executor_name)}</td>
      <td class="num">${num(r.quantity)} ${esc(r.unit)}</td>
      <td class="num cell-sub">${money(r.price)}</td>
      <td class="num money">${money(r.amount)}</td>
      <td class="actions">
        <button class="icon-btn" title="Редактировать" onclick="recordModal(${r.id})">${I.edit}</button>
        <button class="icon-btn danger" title="Удалить" onclick="delRecord(${r.id})">${I.trash}</button>
      </td>
    </tr>`).join("");
  return `<table class="tbl"><thead><tr>
    <th>Дата</th><th>Услуга</th><th>Клиент</th><th>Исполнитель</th>
    <th class="num">Объём</th><th class="num">Цена</th><th class="num">Сумма</th><th></th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}
function recordsBadge(list) {
  const total = list.reduce((s, r) => s + (r.amount || 0), 0);
  return `Записей: ${list.length} · на сумму ${money(total)}`;
}
function renderRecords() {
  setPageActions(`<button class="btn btn-primary" onclick="recordModal()">${I.plus} Добавить запись</button>`);
  $("#view").innerHTML = `<div class="page">
    <div class="toolbar">
      <div class="search">${searchIcon()}<input placeholder="Поиск по услуге, клиенту, исполнителю…"
        oninput="filterRecords(this.value)" autofocus></div>
      <span class="badge badge-gray" id="recordCount">${recordsBadge(_records)}</span>
    </div>
    <div class="card"><div class="table-wrap" id="recordResults">${recordsResults(_records)}</div></div>
  </div>`;
}
function filterRecords(q) {
  const list = _records.filter(r =>
    !q || (r.service_name + r.client_name + r.executor_name).toLowerCase().includes(q.toLowerCase()));
  $("#recordResults").innerHTML = recordsResults(list);
  $("#recordCount").textContent = recordsBadge(list);
}
function recordModal(id) {
  if (!_clients.length || !_services.length) {
    toast("Сначала добавьте клиентов и услуги", "error"); return;
  }
  const r = id ? _records.find(x => x.id === id) : { date: todayISO(), quantity: 1 };
  const clientOpts = _clients.map(c =>
    `<option value="${c.id}" ${r.client_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  const serviceOpts = _services.map(s =>
    `<option value="${s.id}" data-price="${s.price}" ${r.service_id === s.id ? "selected" : ""}>${esc(s.name)} — ${money(s.price)}</option>`).join("");
  openModal({
    title: id ? "Редактирование записи" : "Новая запись об услуге",
    sub: "Факт оказания услуги клиенту",
    body: `
      <div class="form-row">
        <div class="field"><label>Дата *</label>
          <input class="input" id="f_date" type="date" value="${r.date || todayISO()}"></div>
        <div class="field"><label>Клиент *</label>
          <select class="select" id="f_client">${clientOpts}</select></div>
      </div>
      <div class="field"><label>Услуга *</label>
        <select class="select" id="f_service" onchange="onServicePick()">${serviceOpts}</select></div>
      <div class="form-row">
        <div class="field"><label>Объём (кол-во) *</label>
          <input class="input" id="f_qty" type="number" min="0" step="0.5" value="${r.quantity || 1}" oninput="calcAmount()"></div>
        <div class="field"><label>Цена за единицу, ₽</label>
          <input class="input" id="f_price" type="number" min="0" step="0.01" value="${r.price || (_services.find(s=>s.id===r.service_id)?.price) || _services[0].price}" oninput="calcAmount()"></div>
      </div>
      <div class="field"><label>Статус</label>
        <select class="select" id="f_status">
          <option value="completed" ${r.status !== "in_progress" ? "selected" : ""}>Выполнено</option>
          <option value="in_progress" ${r.status === "in_progress" ? "selected" : ""}>В работе</option></select></div>
      <div class="field"><label>Комментарий</label>
        <input class="input" id="f_comment" value="${esc(r.comment || "")}" placeholder="Примечание к работе"></div>
      <div style="background:var(--primary-50);border-radius:10px;padding:13px 16px;display:flex;justify-content:space-between;align-items:center">
        <span style="color:var(--primary-700);font-weight:600">Итоговая стоимость</span>
        <span id="amountPreview" style="font-size:20px;font-weight:800;color:var(--primary-700)">${money((r.quantity||1)*(r.price||_services[0].price))}</span></div>`,
    okText: id ? "Сохранить" : "Добавить",
    onOk: async () => {
      const payload = { date: $("#f_date").value, client_id: +$("#f_client").value,
        service_id: +$("#f_service").value, quantity: parseFloat($("#f_qty").value) || 0,
        price: parseFloat($("#f_price").value) || 0, status: $("#f_status").value,
        comment: $("#f_comment").value.trim() };
      try {
        await api(id ? `/records/${id}` : "/records",
          { method: id ? "PUT" : "POST", body: JSON.stringify(payload) });
        toast(id ? "Запись обновлена" : "Запись добавлена", "success");
        await pageRecords(); return true;
      } catch (e) { toast(e.message, "error"); return false; }
    },
  });
}
function onServicePick() {
  const opt = $("#f_service").selectedOptions[0];
  if (opt) { $("#f_price").value = opt.dataset.price; calcAmount(); }
}
function calcAmount() {
  const q = parseFloat($("#f_qty")?.value) || 0, p = parseFloat($("#f_price")?.value) || 0;
  if ($("#amountPreview")) $("#amountPreview").textContent = money(q * p);
}
async function delRecord(id) {
  confirmModal("Удалить запись?", "Запись об оказанной услуге будет удалена.", async () => {
    try { await api(`/records/${id}`, { method: "DELETE" });
      toast("Запись удалена", "success"); await pageRecords();
    } catch (e) { toast(e.message, "error"); }
  });
}

/* ============================================================
   ОТЧЁТНЫЕ ФОРМЫ
   ============================================================ */
let _reports = [];
async function pageReports() {
  loading();
  try {
    [_reports, _clients] = await Promise.all([api("/reports"), api("/clients")]);
  } catch (e) { return; }
  renderReports();
}
function renderReports() {
  const isAdmin = State.user.role === "admin";
  const clientOpts = `<option value="">Все клиенты</option>` + _clients.map(c =>
    `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  const typeCards = Object.entries(KIND).map(([k, v], i) => `
    <div class="rt-card ${i === 0 ? "sel" : ""}" data-kind="${k}" onclick="pickKind('${k}')">
      <div class="rt-ic">${v.icon}</div>
      <div><div class="rt-name">${v.short}</div><div class="rt-desc">${v.title}</div></div>
    </div>`).join("");

  const rows = _reports.map(r => `
    <tr>
      <td><span class="kind-tag">${KIND[r.kind]?.icon || ""}
        <span class="cell-strong">${esc(r.number)}</span></span></td>
      <td><span class="badge ${KIND[r.kind]?.badge || "badge-gray"}">${KIND[r.kind]?.short || r.kind}</span></td>
      <td>${esc(r.client_name || "Все клиенты")}</td>
      <td class="num money">${money(r.total)}</td>
      <td>${payStatusCell(r)}</td>
      <td class="actions">
        ${r.payable ? `<button class="icon-btn" title="Оплата" onclick="payModal(${r.id})">${I.wallet2}</button>` : ""}
        <button class="icon-btn" title="Просмотр" onclick="viewReport(${r.id})">${I.eye}</button>
        <button class="icon-btn" title="Скачать PDF" onclick="downloadFile('/reports/${r.id}/pdf','report.pdf')">${I.pdf}</button>
        <button class="icon-btn" title="Скачать Excel" onclick="downloadFile('/reports/${r.id}/excel','report.xlsx')">${I.download}</button>
        ${isAdmin ? `<button class="icon-btn danger" title="Удалить" onclick="delReport(${r.id})">${I.trash}</button>` : ""}
      </td>
    </tr>`).join("");

  $("#view").innerHTML = `<div class="page">
    <div class="card" style="margin-bottom:20px">
      <div class="card-head"><div><h3>Формирование отчётной формы</h3>
        <div class="sub">Шаг 1 — задайте параметры, шаг 2 — отметьте нужные услуги</div></div></div>
      <div class="card-pad">
        <label style="display:block;font-size:13px;font-weight:600;color:var(--text-soft);margin-bottom:10px">Тип отчётной формы</label>
        <div class="report-type-grid" id="typeGrid">${typeCards}</div>
        <div class="form-row" style="margin-top:18px">
          <div class="field"><label>Клиент</label>
            <select class="select" id="r_client" onchange="resetPick()">${clientOpts}</select></div>
          <div class="field"><label>&nbsp;</label>
            <button class="btn btn-primary btn-block" id="previewBtn" onclick="previewRecords()">${I.search} Подобрать услуги</button></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Начало периода</label>
            <input class="input" id="r_from" type="date" value="${monthsAgoISO(6)}" onchange="resetPick()"></div>
          <div class="field"><label>Конец периода</label>
            <input class="input" id="r_to" type="date" value="${todayISO()}" onchange="resetPick()"></div>
        </div>
        <div id="pickArea"></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><h3>Сформированные отчёты</h3>
        <div class="sub">Всего документов: ${_reports.length}</div></div></div>
      <div class="table-wrap">${_reports.length ? `<table class="tbl"><thead><tr>
        <th>Номер</th><th>Тип</th><th>Клиент</th>
        <th class="num">Сумма</th><th>Оплата</th><th></th>
      </tr></thead><tbody>${rows}</tbody></table>` :
      emptyState(I.inbox, "Отчёты ещё не сформированы", "Выберите тип формы и период выше, затем нажмите «Сформировать отчёт»")}</div>
    </div>
  </div>`;
}
let _selectedKind = "act";
function pickKind(k) {
  _selectedKind = k;
  document.querySelectorAll(".rt-card").forEach(el =>
    el.classList.toggle("sel", el.dataset.kind === k));
}
let _pickRecords = [];
let _pickParams = null;
function resetPick() {
  // При смене параметров сбрасываем ранее подобранный список.
  _pickRecords = []; _pickParams = null;
  if ($("#pickArea")) $("#pickArea").innerHTML = "";
}
async function previewRecords() {
  const btn = $("#previewBtn"); btn.disabled = true; btn.innerHTML = "Подбор…";
  try {
    _pickParams = { kind: _selectedKind, client_id: $("#r_client").value || null,
      period_start: $("#r_from").value, period_end: $("#r_to").value };
    _pickRecords = await api("/reports/preview", { method: "POST",
      body: JSON.stringify(_pickParams) });
    renderPickList();
  } catch (e) { toast(e.message, "error"); }
  finally { btn.disabled = false; btn.innerHTML = `${I.search} Подобрать услуги`; }
}
function renderPickList() {
  if (!_pickRecords.length) {
    $("#pickArea").innerHTML = `<div style="margin-top:18px">${emptyState(I.inbox,
      "За выбранный период нет завершённых услуг",
      "Измените период или клиента и попробуйте снова")}</div>`;
    return;
  }
  const rows = _pickRecords.map(r => `
    <tr>
      <td style="width:42px;text-align:center">
        <input type="checkbox" class="pick-cb" data-id="${r.id}" data-amount="${r.amount}"
          checked onchange="updatePickSummary()" style="width:17px;height:17px;cursor:pointer"></td>
      <td class="cell-sub">${fmtDate(r.date)}</td>
      <td><div class="cell-strong">${esc(r.service_name)}</div>
        <div class="cell-sub">${esc(r.client_name)}</div></td>
      <td class="num">${num(r.quantity)} ${esc(r.unit)}</td>
      <td class="num money">${money(r.amount)}</td>
    </tr>`).join("");
  $("#pickArea").innerHTML = `
    <div style="margin-top:20px;border-top:1px solid var(--border);padding-top:18px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <label style="font-size:13px;font-weight:600;color:var(--text-soft)">
          Шаг 2 — отметьте услуги для включения в документ</label>
        <label style="font-size:13px;display:flex;align-items:center;gap:7px;cursor:pointer">
          <input type="checkbox" id="pickAll" checked onchange="togglePickAll(this.checked)"
            style="width:16px;height:16px;cursor:pointer"> Выбрать все</label>
      </div>
      <div class="card" style="box-shadow:none;max-height:340px;overflow-y:auto">
        <table class="tbl"><thead><tr><th></th><th>Дата</th><th>Услуга / клиент</th>
          <th class="num">Объём</th><th class="num">Сумма</th></tr></thead>
          <tbody>${rows}</tbody></table>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;
        background:var(--primary-50);border-radius:12px;padding:14px 18px">
        <div><span id="pickCount" style="font-weight:700;color:var(--primary-700)"></span>
          <span style="color:var(--primary-700)"> на сумму </span>
          <span id="pickTotal" style="font-weight:800;color:var(--primary-700)"></span></div>
        <button class="btn btn-primary" id="genBtn" onclick="generateReport()">${I.file} Сформировать отчёт</button>
      </div>
    </div>`;
  updatePickSummary();
}
function togglePickAll(checked) {
  document.querySelectorAll(".pick-cb").forEach(cb => cb.checked = checked);
  updatePickSummary();
}
function updatePickSummary() {
  const checked = [...document.querySelectorAll(".pick-cb:checked")];
  const total = checked.reduce((s, cb) => s + parseFloat(cb.dataset.amount || 0), 0);
  const word = checked.length === 1 ? "позиция" :
    (checked.length >= 2 && checked.length <= 4 ? "позиции" : "позиций");
  if ($("#pickCount")) $("#pickCount").textContent = `Выбрано: ${checked.length} ${word}`;
  if ($("#pickTotal")) $("#pickTotal").textContent = money(total);
  const all = document.querySelectorAll(".pick-cb").length;
  if ($("#pickAll")) $("#pickAll").checked = checked.length === all && all > 0;
  if ($("#genBtn")) $("#genBtn").disabled = checked.length === 0;
}
async function generateReport() {
  const ids = [...document.querySelectorAll(".pick-cb:checked")].map(cb => +cb.dataset.id);
  if (!ids.length) { toast("Отметьте хотя бы одну услугу", "error"); return; }
  const btn = $("#genBtn"); btn.disabled = true; btn.innerHTML = "Формирование…";
  try {
    const payload = { ...(_pickParams || {}), kind: _selectedKind, record_ids: ids };
    const rep = await api("/reports", { method: "POST", body: JSON.stringify(payload) });
    toast(`${KIND[rep.kind].title} № ${rep.number} сформирован`, "success");
    await pageReports();
    setTimeout(() => viewReport(rep.id), 200);
  } catch (e) {
    toast(e.message, "error");
    btn.disabled = false; btn.innerHTML = `${I.file} Сформировать отчёт`;
  }
}
async function viewReport(id) {
  let r;
  try { r = await api(`/reports/${id}`); } catch (e) { toast(e.message, "error"); return; }
  const rows = r.items.map((it, i) => `<tr>
    <td style="text-align:center">${i + 1}</td><td>${esc(it.service_name)}</td>
    <td style="text-align:center">${esc(it.unit)}</td>
    <td style="text-align:center">${num(it.quantity)}</td>
    <td style="text-align:right">${money(it.price)}</td>
    <td style="text-align:right">${money(it.amount)}</td></tr>`).join("");
  const client = r.client;
  openModal({
    wide: true, title: `${r.title} № ${r.number}`,
    sub: `Сформирован ${fmtDate(r.created_at)}${r.author ? " · " + esc(r.author.full_name) : ""}`,
    body: `<div class="doc">
      <div class="doc-org">ООО «АйТи Сервис»<br>Автоматизированная система отчётных форм ИТ-услуг</div>
      <div class="doc-title">${esc(r.title)} № ${esc(r.number)}</div>
      <div class="doc-period">за период с ${fmtDate(r.period_start)} по ${fmtDate(r.period_end)}</div>
      ${client ? `<div class="doc-meta"><b>Заказчик:</b> ${esc(client.name)}${client.inn ? ", ИНН " + esc(client.inn) : ""}</div>
        ${client.address ? `<div class="doc-meta"><b>Адрес:</b> ${esc(client.address)}</div>` : ""}` : ""}
      <div class="doc-meta"><b>Исполнитель:</b> ООО «АйТи Сервис», ИНН 7700000000</div>
      <table><thead><tr><th>№</th><th>Наименование услуги</th><th>Ед.</th>
        <th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead>
        <tbody>${rows}<tr class="doc-total"><td colspan="5" style="text-align:right">ИТОГО:</td>
        <td style="text-align:right">${money(r.total)}</td></tr></tbody></table>
      <div class="doc-meta">Всего оказано услуг на сумму <b>${money(r.total)}</b></div>
      <div class="doc-sign"><div>Исполнитель ________ / ________<br><span class="cell-sub">(подпись)　(Ф.И.О.)</span></div>
        <div>Заказчик ________ / ________<br><span class="cell-sub">(подпись)　(Ф.И.О.)</span></div></div>
    </div>`,
    footExtra: `<button class="btn btn-light" onclick="downloadFile('/reports/${id}/excel','report.xlsx')">${I.download} Excel</button>
      <button class="btn btn-primary" onclick="downloadFile('/reports/${id}/pdf','report.pdf')">${I.pdf} Скачать PDF</button>`,
    hideOk: true, okText: "Закрыть",
  });
}
async function delReport(id) {
  confirmModal("Удалить отчёт?", "Сформированная отчётная форма будет удалена.", async () => {
    try { await api(`/reports/${id}`, { method: "DELETE" });
      toast("Отчёт удалён", "success"); await pageReports();
    } catch (e) { toast(e.message, "error"); }
  });
}

/* ============================================================
   ОПЛАТЫ И ДОЛГИ (дебиторская задолженность)
   ============================================================ */
function payStatusCell(r) {
  if (!r.payable) return '<span class="cell-sub">—</span>';
  const s = PAY_BADGE[r.payment_status] || PAY_BADGE.issued;
  const dot = r.payment_status === "paid" ? '<span class="badge-dot"></span>' : "";
  return `<span class="badge ${s.cls}">${dot}${s.label}</span>`;
}

async function payModal(reportId) {
  let r;
  try { r = await api(`/reports/${reportId}`); } catch (e) { toast(e.message, "error"); return; }
  const history = r.payments.length ? r.payments.map(p => `
    <tr><td class="cell-sub">${fmtDate(p.date)}</td>
      <td>${esc(p.comment || "—")}</td>
      <td class="num money">${money(p.amount)}</td></tr>`).join("")
    : `<tr><td colspan="3" class="cell-sub" style="text-align:center;padding:14px">Оплат пока нет</td></tr>`;
  const paid = r.payment_status === "paid";
  openModal({
    wide: true,
    title: `Оплата счёта № ${r.number}`,
    sub: `${esc(r.client?.name || "")} · на сумму ${money(r.total)}`,
    body: `
      <div style="display:flex;gap:12px;margin-bottom:18px">
        <div style="flex:1;background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:13px 16px">
          <div class="cell-sub">Сумма счёта</div>
          <div style="font-size:19px;font-weight:700">${money(r.total)}</div></div>
        <div style="flex:1;background:var(--success-bg);border-radius:10px;padding:13px 16px">
          <div style="color:var(--success);font-size:12px">Оплачено</div>
          <div style="font-size:19px;font-weight:700;color:var(--success)">${money(r.paid)}</div></div>
        <div style="flex:1;background:${paid ? "var(--success-bg)" : "var(--warning-bg)"};border-radius:10px;padding:13px 16px">
          <div style="color:${paid ? "var(--success)" : "var(--warning)"};font-size:12px">Остаток</div>
          <div style="font-size:19px;font-weight:700;color:${paid ? "var(--success)" : "var(--warning)"}">${money(r.balance)}</div></div>
      </div>
      ${paid ? `<div class="badge badge-green" style="margin-bottom:14px"><span class="badge-dot"></span>Счёт полностью оплачен</div>` : `
      <div class="form-row" style="align-items:flex-end">
        <div class="field"><label>Дата оплаты</label>
          <input class="input" id="pay_date" type="date" value="${todayISO()}"></div>
        <div class="field"><label>Сумма, ₽</label>
          <input class="input" id="pay_amount" type="number" min="0" step="0.01" value="${r.balance}"></div>
      </div>
      <div class="field"><label>Комментарий</label>
        <input class="input" id="pay_comment" placeholder="Например: оплата по платёжному поручению № …"></div>
      <button class="btn btn-primary" onclick="submitPayment(${reportId})">${I.wallet2} Зарегистрировать оплату</button>`}
      <div style="margin-top:20px">
        <label style="font-size:13px;font-weight:600;color:var(--text-soft)">История оплат</label>
        <div class="card" style="box-shadow:none;margin-top:8px"><table class="tbl"><thead><tr>
          <th>Дата</th><th>Комментарий</th><th class="num">Сумма</th></tr></thead>
          <tbody>${history}</tbody></table></div>
      </div>`,
    hideOk: true, okText: "Закрыть",
  });
}
async function submitPayment(reportId) {
  const amount = parseFloat($("#pay_amount").value) || 0;
  if (amount <= 0) { toast("Укажите сумму оплаты", "error"); return; }
  try {
    await api(`/reports/${reportId}/payments`, { method: "POST",
      body: JSON.stringify({ date: $("#pay_date").value, amount,
        comment: $("#pay_comment").value.trim() }) });
    toast("Оплата зарегистрирована", "success");
    closeModal();
    if ((location.hash || "").includes("debts")) pageDebts(); else pageReports();
  } catch (e) { toast(e.message, "error"); }
}

/* ---------- Импорт справочников из CSV / Excel ---------- */
function importModal(kind) {
  const isC = kind === "clients";
  openModal({
    title: isC ? "Импорт клиентов" : "Импорт услуг",
    sub: "Загрузка из файла CSV или Excel (.xlsx)",
    body: `
      <p style="color:var(--text-soft);font-size:13.5px;margin-bottom:6px">
        Файл должен содержать строку заголовков. Поддерживаются CSV и Excel.</p>
      <p style="color:var(--text-muted);font-size:12.5px;margin-bottom:14px">
        Столбцы: ${isC ? "Наименование, ИНН, Контактное лицо, Телефон, Email, Адрес"
                       : "Наименование, Категория, Единица, Цена, Описание"}.</p>
      <button class="btn btn-light" style="margin-bottom:16px"
        onclick="downloadFile('/import/${kind}/template','Шаблон_импорта.csv')">${I.download} Скачать шаблон</button>
      <div class="field"><label>Файл для импорта</label>
        <input class="input" type="file" id="imp_file" accept=".csv,.xlsx,.xlsm" style="padding:9px 12px"></div>`,
    okText: "Импортировать",
    onOk: async () => {
      const f = $("#imp_file").files[0];
      if (!f) { toast("Выберите файл", "error"); return false; }
      const fd = new FormData(); fd.append("file", f);
      try {
        const res = await fetch("/api/import/" + kind, { method: "POST",
          headers: { Authorization: "Bearer " + State.token }, body: fd });
        if (!res.ok) { const e = await res.json().catch(() => ({}));
          throw new Error(e.detail || "Ошибка импорта"); }
        const r = await res.json();
        toast(`Импортировано: ${r.added}${r.skipped ? `, пропущено: ${r.skipped}` : ""}`, "success");
        if (isC) await pageClients(); else await pageServices();
        return true;
      } catch (e) { toast(e.message, "error"); return false; }
    },
  });
}

async function pageDebts() {
  loading();
  let d;
  try { d = await api("/debts"); } catch (e) { return; }
  const maxD = Math.max(...d.debtors.map(x => x.amount), 1);
  const debtors = d.debtors.length ? d.debtors.map(x => `
    <div class="topbar-row">
      <div class="tb-head"><span class="tb-name">${esc(x.name)}</span>
        <span class="tb-val">${money(x.amount)}</span></div>
      <div class="tb-track"><div class="tb-fill" style="width:${x.amount / maxD * 100}%;background:var(--warning)"></div></div>
    </div>`).join("") : '<div class="cell-sub">Задолженности нет</div>';

  const rows = d.invoices.length ? d.invoices.map(r => `
    <tr>
      <td><span class="kind-tag">${I.invoice}<span class="cell-strong">${esc(r.number)}</span></span></td>
      <td>${esc(r.client_name || "—")}</td>
      <td class="cell-sub">${fmtDate(r.period_start)} — ${fmtDate(r.period_end)}</td>
      <td class="num money">${money(r.total)}</td>
      <td class="num cell-sub">${money(r.paid)}</td>
      <td class="num money" style="color:var(--warning)">${money(r.balance)}</td>
      <td>${payStatusCell(r)}</td>
      <td class="actions">
        <button class="icon-btn" title="Оплата" onclick="payModal(${r.id})">${I.wallet2}</button>
        <button class="icon-btn" title="Просмотр" onclick="viewReport(${r.id})">${I.eye}</button>
      </td>
    </tr>`).join("")
    : `<tr><td colspan="8">${emptyState(I.check2, "Долгов нет", "Все выставленные счета оплачены")}</td></tr>`;

  $("#view").innerHTML = `<div class="page">
    <div class="stats-grid">
      ${statCard(I.wallet2, "ic-amber", money(d.total_debt), "Дебиторская задолженность", "ожидает оплаты")}
      ${statCard(I.coins, "ic-green", money(d.total_paid), "Поступило оплат", "всего по счетам")}
      ${statCard(I.wallet, "ic-blue", money(d.total_billed), "Выставлено счетов", "на сумму")}
      ${statCard(I.clock, "ic-indigo", num(d.debtors_count), "Должников", "клиентов с долгом")}
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div><h3>Неоплаченные счета</h3>
          <div class="sub">Счета с остатком к оплате</div></div></div>
        <div class="table-wrap">${d.invoices.length ? `<table class="tbl"><thead><tr>
          <th>Номер</th><th>Клиент</th><th>Период</th><th class="num">Сумма</th>
          <th class="num">Оплачено</th><th class="num">Остаток</th><th>Статус</th><th></th>
        </tr></thead><tbody>${rows}</tbody></table>` : rows}</div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3>Должники</h3>
          <div class="sub">По сумме задолженности</div></div></div>
        <div class="card-pad"><div class="topbars">${debtors}</div></div>
      </div>
    </div>
  </div>`;
}

/* ============================================================
   ПОЛЬЗОВАТЕЛИ (только администратор)
   ============================================================ */
async function pageUsers() {
  loading();
  let users;
  try { users = await api("/users"); } catch (e) {
    $("#view").innerHTML = `<div class="page">${emptyState(I.shield, "Доступ ограничен",
      "Раздел доступен только администратору")}</div>`; return; }
  const rows = users.map(u => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:11px">
        <div class="avatar">${initials(u.full_name)}</div>
        <div><div class="cell-strong">${esc(u.full_name)}</div>
        <div class="cell-sub">${esc(u.position || "")}</div></div></div></td>
      <td class="cell-sub">${esc(u.email)}</td>
      <td>${u.role === "admin" ? '<span class="badge badge-purple">'+I.shield+' Администратор</span>'
        : '<span class="badge badge-blue">Менеджер</span>'}</td>
      <td>${u.is_active ? '<span class="badge badge-green"><span class="badge-dot"></span>Активен</span>'
        : '<span class="badge badge-gray">Отключён</span>'}</td>
      <td class="cell-sub">${fmtDate(u.created_at)}</td>
    </tr>`).join("");
  $("#view").innerHTML = `<div class="page">
    <div class="card"><div class="card-head"><div><h3>Учётные записи сотрудников</h3>
      <div class="sub">Управление доступом и ролями · всего: ${users.length}</div></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr>
        <th>Сотрудник</th><th>Email</th><th>Роль</th><th>Статус</th><th>Создан</th>
      </tr></thead><tbody>${rows}</tbody></table></div></div>
  </div>`;
}

/* ============================================================
   МОДАЛЬНЫЕ ОКНА
   ============================================================ */
function searchIcon() { return `<span class="ic">${I.search}</span>`; }
function openModal({ title, sub, body, okText = "Сохранить", onOk, wide, hideOk, footExtra }) {
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-overlay" id="ov">
    <div class="modal ${wide ? "wide" : ""}">
      <div class="modal-head"><div><h3>${esc(title)}</h3>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
        <button class="icon-btn" onclick="closeModal()">${I.x}</button></div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot">${footExtra || ""}
        <button class="btn btn-light" onclick="closeModal()">${hideOk ? esc(okText) : "Отмена"}</button>
        ${hideOk ? "" : `<button class="btn btn-primary" id="modalOk">${esc(okText)}</button>`}</div>
    </div></div>`;
  $("#ov").addEventListener("mousedown", (e) => { if (e.target.id === "ov") closeModal(); });
  if (!hideOk && onOk) {
    $("#modalOk").addEventListener("click", async () => {
      const btn = $("#modalOk"); btn.disabled = true; btn.textContent = "Сохранение…";
      const ok = await onOk();
      if (ok) closeModal(); else { btn.disabled = false; btn.textContent = okText; }
    });
  }
}
function closeModal() { $("#modal-root").innerHTML = ""; }
function confirmModal(title, text, onConfirm) {
  openModal({ title, sub: "", body: `<p style="color:var(--text-soft)">${esc(text)}</p>`,
    okText: "Удалить", onOk: async () => { await onConfirm(); return true; } });
  const ok = $("#modalOk"); if (ok) { ok.className = "btn btn-danger"; }
}

/* ---------- Экспорт обработчиков в глобальную область ---------- */
Object.assign(window, {
  doLogout, renderClients, filterClients, clientModal, delClient,
  renderServices, filterServices, serviceModal, delService,
  renderRecords, filterRecords, recordModal, delRecord, onServicePick, calcAmount,
  pickKind, generateReport, viewReport, delReport, downloadFile, closeModal,
  previewRecords, resetPick, togglePickAll, updatePickSummary,
  applyDashFilter, resetDashFilter, payModal, submitPayment, pageDebts,
  importModal,
});

/* ---------- Инициализация ---------- */
window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", () => {
  if (State.token && State.user) renderApp(); else renderLogin();
});
if (document.readyState !== "loading") {
  if (State.token && State.user) renderApp(); else renderLogin();
}
