const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));
const store = {
  get(k, d) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
const state = {
  mode: "custom",
  customOptions: [],
  inputHistory: [],
  currentUser: "游客",
  users: [],
  libraryFilters: { cuisines: new Set(), methods: new Set() },
  history: [],
  spinning: false,
  angle: 0,
  optionsCache: []
};
const el = {
  btnModeCustom: qs("#btn-mode-custom"),
  btnModeLibrary: qs("#btn-mode-library"),
  panelCustom: qs("#panel-custom"),
  panelLibrary: qs("#panel-library"),
  inputCustom: qs("#input-custom"),
  btnAddCustom: qs("#btn-add-custom"),
  listCustom: qs("#list-custom"),
  filterCuisines: qs("#filter-cuisines"),
  filterMethods: qs("#filter-methods"),
  btnRandomMix: qs("#btn-random-mix"),
  listLibrary: qs("#list-library"),
  canvas: qs("#wheel-canvas"),
  speed: qs("#speed-range"),
  duration: qs("#duration-range"),
  btnSpin: qs("#btn-spin"),
  listHistory: qs("#list-history"),
  btnShare: qs("#btn-share"),
  overlay: qs("#result-overlay"),
  overlayText: qs("#overlay-result"),
  overlayClose: qs("#btn-close-overlay"),
  btnHelp: qs("#btn-help"),
  help: qs("#help-overlay"),
  helpClose: qs("#btn-close-help"),
  currentUserLabel: qs("#current-user"),
  btnLogin: qs("#btn-login"),
  loginOverlay: qs("#login-overlay"),
  loginUsername: qs("#login-username"),
  loginUserlist: qs("#login-userlist"),
  btnLoginConfirm: qs("#btn-login-confirm"),
  btnLogout: qs("#btn-logout"),
  btnCloseLogin: qs("#btn-close-login")
};
function getUserKey(suffix) {
  const u = state.currentUser || "游客";
  return `wheel_${u}_${suffix}`;
}
const library = (() => {
  const data = [
    { cuisine: "中餐", items: [
      { name: "宫保鸡丁", method: "炒" },
      { name: "红烧肉", method: "焖" },
      { name: "麻婆豆腐", method: "炒" },
      { name: "水煮鱼", method: "煮" },
      { name: "北京烤鸭", method: "烤" },
      { name: "清蒸鲈鱼", method: "蒸" },
      { name: "兰州拉面", method: "煮" }
    ]},
    { cuisine: "西餐", items: [
      { name: "牛排", method: "煎" },
      { name: "意大利面", method: "煮" },
      { name: "凯撒沙拉", method: "拌" },
      { name: "披萨", method: "烤" },
      { name: "烤鸡", method: "烤" },
      { name: "蘑菇浓汤", method: "煮" }
    ]},
    { cuisine: "日料", items: [
      { name: "寿司拼盘", method: "拌" },
      { name: "拉面", method: "煮" },
      { name: "炸天妇罗", method: "炸" },
      { name: "照烧鸡", method: "烤" },
      { name: "刺身", method: "拌" }
    ]},
    { cuisine: "快餐", items: [
      { name: "汉堡", method: "烤" },
      { name: "炸鸡", method: "炸" },
      { name: "薯条", method: "炸" },
      { name: "热狗", method: "煎" },
      { name: "墨西哥卷", method: "烤" }
    ]},
    { cuisine: "韩餐", items: [
      { name: "石锅拌饭", method: "拌" },
      { name: "部队锅", method: "煮" },
      { name: "烤五花肉", method: "烤" },
      { name: "泡菜汤", method: "煮" },
      { name: "海鲜煎饼", method: "煎" }
    ]},
    { cuisine: "东南亚", items: [
      { name: "泰式冬阴功", method: "煮" },
      { name: "越南河粉", method: "煮" },
      { name: "印尼炒饭", method: "炒" },
      { name: "海南鸡饭", method: "煮" },
      { name: "马来咖喱", method: "焖" }
    ]},
    { cuisine: "甜品", items: [
      { name: "提拉米苏", method: "拌" },
      { name: "舒芙蕾", method: "烤" },
      { name: "奶茶布丁", method: "煮" },
      { name: "冰淇淋", method: "冻" },
      { name: "芝士蛋糕", method: "烤" }
    ]},
    { cuisine: "饮品", items: [
      { name: "珍珠奶茶", method: "拌" },
      { name: "美式咖啡", method: "煮" },
      { name: "柠檬气泡水", method: "拌" },
      { name: "水果酸奶", method: "拌" },
      { name: "鲜榨果汁", method: "拌" }
    ]}
  ];
  const cuisines = data.map(d => d.cuisine);
  const methods = Array.from(new Set(data.flatMap(d => d.items.map(i => i.method))));
  const allItems = data.flatMap(d => d.items.map(i => ({ name: i.name, method: i.method, cuisine: d.cuisine })));
  const filter = (cuisinesSel, methodsSel) => {
    const c = cuisinesSel.size ? cuisinesSel : new Set(cuisines);
    const m = methodsSel.size ? methodsSel : new Set(methods);
    return allItems.filter(i => c.has(i.cuisine) && m.has(i.method)).map(i => i.name);
  };
  const randomMix = () => allItems.map(i => i.name);
  return { cuisines, methods, filter, randomMix };
})();
function init() {
  const u = store.get("wheel_current_user", "游客");
  state.currentUser = typeof u === "string" && u.trim() ? u : "游客";
  const users = store.get("wheel_users", []);
  state.users = Array.isArray(users) ? users : [];
  const co = store.get(getUserKey("custom_options"), []);
  const oldCo = store.get("wheel_custom_options", []);
  state.customOptions = Array.isArray(co) ? co : (Array.isArray(oldCo) ? oldCo : []);
  store.set(getUserKey("custom_options"), state.customOptions);
  const hi = store.get(getUserKey("history"), []);
  const oldHi = store.get("wheel_history", []);
  state.history = Array.isArray(hi) ? hi : (Array.isArray(oldHi) ? oldHi : []);
  store.set(getUserKey("history"), state.history);
  const ih = store.get(getUserKey("input_history"), []);
  const oldIh = store.get("wheel_input_history", []);
  state.inputHistory = Array.isArray(ih) ? ih : (Array.isArray(oldIh) ? oldIh : []);
  store.set(getUserKey("input_history"), state.inputHistory);
  bindEvents();
  renderMode();
  renderCustom();
  renderInputHistory();
  renderFilters();
  renderLibrary();
  renderHistory();
  updateCurrentUserUI();
  resizeCanvas();
  drawWheel(getCurrentOptions(), state.angle);
}
function bindEvents() {
  el.btnModeCustom.addEventListener("click", () => { state.mode = "custom"; renderMode(); drawWheel(getCurrentOptions(), state.angle); });
  el.btnModeLibrary.addEventListener("click", () => { state.mode = "library"; renderMode(); drawWheel(getCurrentOptions(), state.angle); });
  el.btnAddCustom.addEventListener("click", () => {
    const v = el.inputCustom.value.trim();
    if (!v) return;
    state.customOptions.push(v);
    store.set(getUserKey("custom_options"), state.customOptions);
    addToInputHistory(v);
    el.inputCustom.value = "";
    renderCustom();
    renderInputHistory();
    drawWheel(getCurrentOptions(), state.angle);
  });
  el.inputCustom.addEventListener("keydown", e => { if (e.key === "Enter") el.btnAddCustom.click(); });
  el.btnRandomMix.addEventListener("click", () => {
    state.libraryFilters.cuisines = new Set(library.cuisines);
    state.libraryFilters.methods = new Set(library.methods);
    renderFilters();
    renderLibrary();
    drawWheel(getCurrentOptions(), state.angle);
  });
  el.btnSpin.addEventListener("click", spin);
  el.overlayClose.addEventListener("click", () => { el.overlay.classList.add("hidden"); });
  el.btnShare.addEventListener("click", shareResult);
  el.btnHelp.addEventListener("click", () => el.help.classList.remove("hidden"));
  el.helpClose.addEventListener("click", () => el.help.classList.add("hidden"));
  window.addEventListener("resize", () => { resizeCanvas(); drawWheel(getCurrentOptions(), state.angle); });
  if (el.btnLogin) el.btnLogin.addEventListener("click", () => {
    el.loginOverlay.classList.remove("hidden");
    renderLoginUserlist();
    el.loginUsername.value = state.currentUser || "";
  });
  if (el.btnCloseLogin) el.btnCloseLogin.addEventListener("click", () => el.loginOverlay.classList.add("hidden"));
  if (el.btnLoginConfirm) el.btnLoginConfirm.addEventListener("click", () => {
    const name = (el.loginUsername.value || "").trim();
    if (!name) return;
    state.currentUser = name;
    store.set("wheel_current_user", state.currentUser);
    if (!state.users.includes(name)) {
      state.users.unshift(name);
      store.set("wheel_users", state.users.slice(0, 50));
    }
    loadUserData();
    renderLoginUserlist();
    updateCurrentUserUI();
    el.loginOverlay.classList.add("hidden");
  });
  if (el.btnLogout) el.btnLogout.addEventListener("click", () => {
    state.currentUser = "游客";
    store.set("wheel_current_user", state.currentUser);
    loadUserData();
    updateCurrentUserUI();
    el.loginOverlay.classList.add("hidden");
  });
}
function renderLoginUserlist() {
  if (!el.loginUserlist) return;
  el.loginUserlist.innerHTML = "";
  state.users.forEach(u => {
    const o = document.createElement("option");
    o.value = u;
    el.loginUserlist.appendChild(o);
  });
}
function updateCurrentUserUI() {
  if (el.currentUserLabel) el.currentUserLabel.textContent = state.currentUser || "游客";
}
function loadUserData() {
  const co = store.get(getUserKey("custom_options"), []);
  state.customOptions = Array.isArray(co) ? co : [];
  const hi = store.get(getUserKey("history"), []);
  state.history = Array.isArray(hi) ? hi : [];
  const ih = store.get(getUserKey("input_history"), []);
  state.inputHistory = Array.isArray(ih) ? ih : [];
  renderCustom();
  renderInputHistory();
  renderHistory();
  drawWheel(getCurrentOptions(), state.angle);
}
function addToInputHistory(name) {
  const s = name.trim();
  if (!s) return;
  const exists = state.inputHistory.some(x => x.toLowerCase() === s.toLowerCase());
  if (!exists) {
    state.inputHistory.unshift(s);
    if (state.inputHistory.length > 200) state.inputHistory.length = 200;
    store.set(getUserKey("input_history"), state.inputHistory);
  }
}
function renderInputHistory() {
  const dl = document.getElementById("input-history");
  if (dl) {
    dl.innerHTML = "";
    state.inputHistory.forEach(opt => {
      const o = document.createElement("option");
      o.value = opt;
      dl.appendChild(o);
    });
  }
  const wrap = document.getElementById("history-suggestions");
  if (wrap) {
    wrap.innerHTML = "";
    state.inputHistory.slice(0, 24).forEach(opt => {
      const b = document.createElement("button");
      b.className = "chip";
      b.textContent = opt;
      b.addEventListener("click", () => {
        state.customOptions.push(opt);
        store.set("wheel_custom_options", state.customOptions);
        renderCustom();
        drawWheel(getCurrentOptions(), state.angle);
      });
      wrap.appendChild(b);
    });
  }
}
function renderMode() {
  const isCustom = state.mode === "custom";
  el.btnModeCustom.classList.toggle("active", isCustom);
  el.btnModeLibrary.classList.toggle("active", !isCustom);
  el.panelCustom.classList.toggle("hidden", !isCustom);
  el.panelLibrary.classList.toggle("hidden", isCustom);
}
function resizeCanvas() {
  const rect = el.canvas.getBoundingClientRect();
  const size = Math.min(rect.width, rect.height);
  const dpr = window.devicePixelRatio || 1;
  el.canvas.width = Math.max(1, Math.floor(size * dpr));
  el.canvas.height = Math.max(1, Math.floor(size * dpr));
}
function renderCustom() {
  el.listCustom.innerHTML = "";
  state.customOptions.forEach((name, idx) => {
    const li = document.createElement("li");
    li.className = "option-item";
    const title = document.createElement("div");
    title.className = "option-name";
    title.textContent = name;
    const actions = document.createElement("div");
    actions.className = "option-actions";
    const btnEdit = document.createElement("button");
    btnEdit.textContent = "编辑";
    btnEdit.addEventListener("click", () => {
      const nv = prompt("编辑美食名称", name);
      if (nv && nv.trim()) {
        state.customOptions[idx] = nv.trim();
        store.set("wheel_custom_options", state.customOptions);
        renderCustom();
        drawWheel(getCurrentOptions(), state.angle);
      }
    });
    const btnDel = document.createElement("button");
    btnDel.textContent = "删除";
    btnDel.addEventListener("click", () => {
      state.customOptions.splice(idx, 1);
      store.set(getUserKey("custom_options"), state.customOptions);
      renderCustom();
      drawWheel(getCurrentOptions(), state.angle);
    });
    const btnUp = document.createElement("button");
    btnUp.textContent = "上移";
    btnUp.addEventListener("click", () => {
      if (idx === 0) return;
      const t = state.customOptions[idx - 1];
      state.customOptions[idx - 1] = state.customOptions[idx];
      state.customOptions[idx] = t;
      store.set(getUserKey("custom_options"), state.customOptions);
      renderCustom();
      drawWheel(getCurrentOptions(), state.angle);
    });
    const btnDown = document.createElement("button");
    btnDown.textContent = "下移";
    btnDown.addEventListener("click", () => {
      if (idx === state.customOptions.length - 1) return;
      const t = state.customOptions[idx + 1];
      state.customOptions[idx + 1] = state.customOptions[idx];
      state.customOptions[idx] = t;
      store.set(getUserKey("custom_options"), state.customOptions);
      renderCustom();
      drawWheel(getCurrentOptions(), state.angle);
    });
    actions.append(btnEdit, btnUp, btnDown, btnDel);
    li.append(title, actions);
    el.listCustom.append(li);
  });
}
function renderFilters() {
  el.filterCuisines.innerHTML = "";
  library.cuisines.forEach(c => {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = c;
    b.classList.toggle("active", state.libraryFilters.cuisines.has(c));
    b.addEventListener("click", () => {
      const s = state.libraryFilters.cuisines;
      if (s.has(c)) s.delete(c); else s.add(c);
      b.classList.toggle("active", s.has(c));
      renderLibrary();
      drawWheel(getCurrentOptions(), state.angle);
    });
    el.filterCuisines.append(b);
  });
  el.filterMethods.innerHTML = "";
  library.methods.forEach(m => {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = m;
    b.classList.toggle("active", state.libraryFilters.methods.has(m));
    b.addEventListener("click", () => {
      const s = state.libraryFilters.methods;
      if (s.has(m)) s.delete(m); else s.add(m);
      b.classList.toggle("active", s.has(m));
      renderLibrary();
      drawWheel(getCurrentOptions(), state.angle);
    });
    el.filterMethods.append(b);
  });
}
function renderLibrary() {
  el.listLibrary.innerHTML = "";
  const items = library.filter(state.libraryFilters.cuisines, state.libraryFilters.methods);
  items.forEach(name => {
    const li = document.createElement("li");
    li.className = "option-item";
    const title = document.createElement("div");
    title.className = "option-name";
    title.textContent = name;
    const actions = document.createElement("div");
    actions.className = "option-actions";
    const tag = document.createElement("button");
    tag.textContent = "已加入";
    tag.disabled = true;
    actions.append(tag);
    li.append(title, actions);
    el.listLibrary.append(li);
  });
}
function renderHistory() {
  el.listHistory.innerHTML = "";
  state.history.slice().reverse().forEach(h => {
    const li = document.createElement("li");
    li.className = "history-item";
    const title = document.createElement("div");
    title.textContent = `${h.name} · ${h.mode}`;
    const time = document.createElement("div");
    const d = new Date(h.ts);
    time.textContent = d.toLocaleString();
    const actions = document.createElement("div");
    actions.className = "option-actions";
    const btnRespin = document.createElement("button");
    btnRespin.textContent = "重抽此组";
    btnRespin.addEventListener("click", () => {
      if (Array.isArray(h.options) && h.options.length >= 2) {
        spinWithOptions(h.options);
      }
    });
    actions.append(btnRespin);
    li.append(title, time, actions);
    el.listHistory.append(li);
  });
}
function getCurrentOptions() {
  if (state.mode === "custom") return Array.isArray(state.customOptions) ? state.customOptions.slice() : [];
  const items = library.filter(state.libraryFilters.cuisines, state.libraryFilters.methods);
  if (items.length) return items;
  return [];
}
function drawWheel(options, angle) {
  options = Array.isArray(options) ? options : [];
  const n = options.length || 1;
  const ctx = el.canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const w = el.canvas.width / dpr, h = el.canvas.height / dpr;
  const r = Math.min(w, h) / 2 - 6;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  const seg = Math.PI * 2 / n;
  const colors = ["#f59e0b","#3b82f6","#10b981","#ef4444","#a78bfa","#22c55e","#eab308","#f97316","#06b6d4","#84cc16"];
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, i * seg, (i + 1) * seg);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.save();
    ctx.rotate(i * seg + seg / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#0f1216";
    ctx.font = "14px system-ui, sans-serif";
    const label = typeof options[i] === "string" ? options[i] : (options[i] ? String(options[i]) : "");
    ctx.fillText(label.length > 16 ? label.slice(0, 16) + "…" : label, r - 10, 6);
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(w / 2, 12);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 24);
  ctx.lineTo(-16, 24);
  ctx.closePath();
  ctx.fillStyle = "#e6eaf0";
  ctx.fill();
  ctx.restore();
}
function normalizeAngle(a) {
  const two = Math.PI * 2;
  a = a % two;
  if (a < 0) a += two;
  return a;
}
function spin() {
  if (state.spinning) return;
  const options = getCurrentOptions();
  if (options.length < 2) {
    alert("请至少准备2个选项再抽取");
    return;
  }
  state.spinning = true;
  const n = options.length;
  const seg = Math.PI * 2 / n;
  const base = state.angle;
  const targetIndex = Math.floor(Math.random() * n);
  const center = targetIndex * seg + seg / 2;
  const deltaCore = normalizeAngle(-Math.PI / 2 - center - base);
  const speedVal = parseInt(el.speed.value, 10);
  const rot = 2 + Math.floor((speedVal - 1) * (8 / 9));
  const totalDelta = rot * Math.PI * 2 + deltaCore;
  const durationSec = parseInt(el.duration.value, 10);
  const start = performance.now();
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function step(now) {
    const t = Math.min(1, (now - start) / (durationSec * 1000));
    const k = easeOutCubic(t);
    state.angle = base + totalDelta * k;
    drawWheel(options, state.angle);
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      state.spinning = false;
      const name = options[targetIndex];
      state.history.push({ ts: Date.now(), name, mode: state.mode === "custom" ? "自定义" : "美食库", options: options.slice() });
      store.set(getUserKey("history"), state.history);
      renderHistory();
      el.overlayText.textContent = name;
      el.overlay.classList.remove("hidden");
      state.optionsCache = options;
    }
  }
  requestAnimationFrame(step);
}
function spinWithOptions(options) {
  if (state.spinning) return;
  if (!Array.isArray(options) || options.length < 2) return;
  const n = options.length;
  const seg = Math.PI * 2 / n;
  const base = state.angle;
  const targetIndex = Math.floor(Math.random() * n);
  const center = targetIndex * seg + seg / 2;
  const deltaCore = normalizeAngle(-Math.PI / 2 - center - base);
  const speedVal = parseInt(el.speed.value, 10);
  const rot = 2 + Math.floor((speedVal - 1) * (8 / 9));
  const totalDelta = rot * Math.PI * 2 + deltaCore;
  const durationSec = parseInt(el.duration.value, 10);
  const start = performance.now();
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function step(now) {
    const t = Math.min(1, (now - start) / (durationSec * 1000));
    const k = easeOutCubic(t);
    state.angle = base + totalDelta * k;
    drawWheel(options, state.angle);
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      state.spinning = false;
      const name = options[targetIndex];
      state.history.push({ ts: Date.now(), name, mode: "快照重抽", options: options.slice() });
      store.set(getUserKey("history"), state.history);
      renderHistory();
      el.overlayText.textContent = name;
      el.overlay.classList.remove("hidden");
    }
  }
  requestAnimationFrame(step);
}
async function shareResult() {
  const text = el.overlayText.textContent || "";
  if (!text) {
    alert("请先抽取再分享");
    return;
  }
  const shareData = { title: "外卖美食大转盘", text: `今天吃：${text}`, url: location.href };
  if (navigator.share) {
    try { await navigator.share(shareData); } catch {}
  } else {
    try {
      await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}`);
      alert("已复制到剪贴板");
    } catch {
      alert("复制失败，请手动复制结果");
    }
  }
}
window.addEventListener("load", init);
