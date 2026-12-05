/* Okuma araçları: 3 tema (Açık/Sepya/Karanlık), yazı boyutu, okuma çubuğu, yer imleri,
   scroll-spy ve kategorili atlas içi arama. Uyarlamada geliştirildi (Usta, 2026-r2). */
(function () {
  "use strict";
  var A = window.ATLAS, U = A.U, esc = U.esc, thById = U.thById;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- bildirim (toast) ---------- */
  function toast(msg) {
    var reg = $("toastRegion");
    if (!reg) return;
    var el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = msg;
    reg.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 2300);
  }
  A.toast = toast;

  /* ---------- 3 okuma teması: Açık → Sepya → Karanlık ---------- */
  var THEMES = ["light", "sepia", "dark"];
  var THEME_META = {
    light: { ico: "☀", lbl: "Açık", color: "#ffffff", name: "Açık tema" },
    sepia: { ico: "◐", lbl: "Sepya", color: "#f2ece0", name: "Sepya okuma teması" },
    dark:  { ico: "☾", lbl: "Karanlık", color: "#0b1117", name: "Karanlık tema" }
  };
  function curTheme() {
    var v = document.documentElement.getAttribute("data-theme");
    return THEMES.indexOf(v) > -1 ? v : "light";
  }
  function paintTheme() {
    var t = curTheme(), m = THEME_META[t];
    var ico = $("themeIco"), lbl = $("themeLbl"), btn = $("themeBtn"), mt = $("metaThemeColor");
    if (ico) ico.textContent = m.ico;
    if (lbl) lbl.textContent = m.lbl;
    if (btn) btn.title = "Tema: " + m.name + " (değiştirmek için tıklayın: Açık → Sepya → Karanlık)";
    if (mt) mt.setAttribute("content", m.color);
  }
  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = "light";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("ruhsal-atlas-tema", t); } catch (e) {}
    paintTheme();
  }
  if ($("themeBtn")) {
    $("themeBtn").addEventListener("click", function () {
      var next = THEMES[(THEMES.indexOf(curTheme()) + 1) % THEMES.length];
      setTheme(next);
      toast(THEME_META[next].name + " etkinleştirildi.");
    });
  }
  paintTheme();

  /* ---------- yer imleri (kaydedilenler) ---------- */
  var BM_KEY = "ruhsal-atlas-yerimleri";
  var bmStore = {};
  try { bmStore = JSON.parse(localStorage.getItem(BM_KEY) || "{}") || {}; } catch (e) { bmStore = {}; }
  function saveBm() { try { localStorage.setItem(BM_KEY, JSON.stringify(bmStore)); } catch (e) {} }
  A.bookmarks = {
    has: function (key) { return !!bmStore[key]; },
    list: function () { return Object.keys(bmStore).map(function (k) { return Object.assign({ key: k }, bmStore[k]); }); },
    toggle: function (key, type, title, sub) {
      if (bmStore[key]) {
        delete bmStore[key];
        saveBm();
        toast("Yer imlerinden çıkarıldı.");
        return false;
      }
      bmStore[key] = { type: type, title: title, sub: sub || "", at: Date.now() };
      saveBm();
      toast("Yer imlerine kaydedildi (Ara → ★ Kaydedilenler).");
      return true;
    }
  };

  /* ---------- okuma ilerleme çubuğu & yukarı çık düğmesi ---------- */
  var progEl = $("readProg") ? $("readProg").firstChild : null;
  var topBtn = $("topBtn");
  function onScrollUI() {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    if (progEl) progEl.style.width = pct.toFixed(1) + "%";
    if (topBtn) topBtn.hidden = window.scrollY < 480;
  }
  window.addEventListener("scroll", onScrollUI, { passive: true });
  window.addEventListener("resize", onScrollUI);
  window.addEventListener("hashchange", function () { setTimeout(onScrollUI, 60); });
  if (topBtn) {
    topBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }
  onScrollUI();

  /* ---------- sayfa içi bölüm takipçisi (scroll-spy) ---------- */
  var spyObs = null;
  A.bindScrollSpy = function (root) {
    if (spyObs) { spyObs.disconnect(); spyObs = null; }
    if (!root || !window.IntersectionObserver) return;
    var nav = root.querySelector(".td-nav");
    if (!nav) return;
    var btns = Array.prototype.slice.call(nav.querySelectorAll("[data-jump]"));
    var map = {};
    var secs = [];
    btns.forEach(function (b) {
      var s = document.getElementById(b.dataset.jump);
      if (s) { map[s.id] = b; secs.push(s); }
    });
    if (!secs.length) return;
    spyObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (ent) {
        if (ent.isIntersecting && map[ent.target.id]) {
          btns.forEach(function (b) { b.classList.remove("active"); });
          var act = map[ent.target.id];
          act.classList.add("active");
          if (nav.scrollWidth > nav.clientWidth + 4 && act.scrollIntoView) {
            try { act.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (e) {}
          }
        }
      });
    }, { rootMargin: "-140px 0px -65% 0px", threshold: 0 });
    secs.forEach(function (s) { spyObs.observe(s); });
  };

  /* ---------- yazı boyutu ---------- */
  var SIZES = ["s", "m", "l", "xl"], NAMES = { s: "Küçük", m: "Olağan", l: "Büyük", xl: "Çok büyük" };
  function curSize() { var v = document.documentElement.getAttribute("data-fs"); return SIZES.indexOf(v) > -1 ? v : "m"; }
  function setSize(v) {
    if (v === "m") document.documentElement.removeAttribute("data-fs"); else document.documentElement.setAttribute("data-fs", v);
    try { if (v === "m") localStorage.removeItem("ruhsal-atlas-yazi"); else localStorage.setItem("ruhsal-atlas-yazi", v); } catch (e) {}
    paintSize();
  }
  function paintSize() {
    var i = SIZES.indexOf(curSize());
    var dn = document.querySelector('[data-fs-step="-1"]'), up = document.querySelector('[data-fs-step="1"]');
    if (dn) dn.disabled = i === 0;
    if (up) up.disabled = i === SIZES.length - 1;
    var out = $("fsOut");
    if (out) out.textContent = "Yazı boyutu: " + NAMES[curSize()];
    setTimeout(function () { tabsState(); syncTabbarHeight(); }, 0);
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-fs-cycle]")) { setSize(SIZES[(SIZES.indexOf(curSize()) + 1) % SIZES.length]); return; }
    var b = e.target.closest("[data-fs-step]");
    if (!b) return;
    var i = SIZES.indexOf(curSize()) + (+b.dataset.fsStep);
    if (i >= 0 && i < SIZES.length) setSize(SIZES[i]);
  });
  paintSize();

  /* ---------- sekme şeridi ve dinamik yapışkan üst yükseklik ---------- */
  var tabbarEl = document.querySelector(".tabbar");
  function syncTabbarHeight() {
    if (!tabbarEl) return;
    var h = Math.ceil(tabbarEl.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty("--tabbar-h", h + "px");
  }
  A.syncTabbarHeight = syncTabbarHeight;
  if (tabbarEl && window.ResizeObserver) {
    try { new ResizeObserver(syncTabbarHeight).observe(tabbarEl); } catch (e) {}
  }
  window.addEventListener("resize", syncTabbarHeight, { passive: true });
  window.addEventListener("hashchange", function () { setTimeout(syncTabbarHeight, 20); });
  syncTabbarHeight();

  var tabs = document.querySelector(".tabs");
  function tabsState() {
    if (!tabs) return;
    var more = tabs.scrollWidth - tabs.clientWidth - tabs.scrollLeft > 4;
    tabs.classList.toggle("more", more);
    tabs.classList.toggle("less", tabs.scrollLeft > 4);
  }
  function tabIntoView() {
    if (!tabs) return;
    var cur = tabs.querySelector('.tab[aria-selected="true"]');
    if (cur) {
      if (cur.scrollIntoView) {
        try { cur.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); }
        catch (e) {
          var a = cur.offsetLeft - tabs.offsetLeft, b = a + cur.offsetWidth;
          if (a < tabs.scrollLeft + 24) tabs.scrollLeft = Math.max(0, a - 24);
          else if (b > tabs.scrollLeft + tabs.clientWidth - 24) tabs.scrollLeft = b - tabs.clientWidth + 24;
        }
      }
    }
    setTimeout(tabsState, 180);
    tabsState();
  }
  A.tabIntoView = tabIntoView;
  if (tabs) {
    tabs.addEventListener("scroll", tabsState, { passive: true });
    window.addEventListener("resize", tabsState);
    window.addEventListener("hashchange", function () { setTimeout(tabIntoView, 0); });
    setTimeout(tabIntoView, 0);
  }

  /* ---------- içeriğe geç ---------- */
  var skip = $("skipMain");
  if (skip) skip.addEventListener("click", function () { var m = document.querySelector("main"); m.setAttribute("tabindex", "-1"); m.focus(); m.scrollIntoView({ block: "start" }); });

  /* ---------- arama dizini & kategori süzgeci ---------- */
  function fold(s) {
    return String(s == null ? "" : s).toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, function (c) { return { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c]; });
  }
  var INDEX = null;
  var ORDER = { "Kuram": 0, "Evre": 1, "Kavram": 2, "Yaş dönemi": 3, "Vaka": 4, "Çalışma": 5, "Beyin": 6, "Kısaltma": 7, "Türkiye": 8 };
  var CATS = ["Tümü", "Kuram", "Evre", "Kavram", "Vaka", "Çalışma", "Beyin", "Kısaltma", "★ Kaydedilenler"];
  var activeCat = "Tümü";

  function add(type, title, sub, text, go) {
    INDEX.push({ type: type, title: title, sub: sub || "", text: text || "", ft: fold(title), fs: fold(sub), fb: fold(text), go: go });
  }
  function afterNav(fn) { setTimeout(fn, 160); }
  function build() {
    INDEX = [];
    A.theories.forEach(function (t) {
      add("Kuram", t.name, t.who + " · " + t.years, t.core, function () { A.nav.theory(t.id); });
      t.stages.forEach(function (s, i) {
        add("Evre", s.name, U.famById[t.fam] ? t.who.split(/ ve |;|,/)[0] + " · " + U.fmtRange(s.from, s.to) : "", s.task + " " + (s.ms || []).join(" "), function () { A.nav.theory(t.id, i); });
      });
    });
    Object.keys(A.profiles || {}).forEach(function (tid) {
      var t = thById[tid];
      if (!t) return;
      (A.profiles[tid].concepts || []).forEach(function (c) {
        add("Kavram", c[0], t.who.split(/ ve |;|,/)[0] + ": " + t.name, c[1], function () {
          A.nav.theory(tid);
          afterNav(function () { var el = $("ts-kavramlar"); if (el) el.scrollIntoView({ block: "start" }); });
        });
      });
    });
    A.ages.forEach(function (a) { add("Yaş dönemi", a.name, a.range, a.gist + " " + (a.flags || []).join(" "), function () { A.nav.age(a.id); }); });
    (A.cases || []).forEach(function (c) { add("Vaka", c.title, c.ageLabel + " · " + c.tags.join(", "), c.ask, function () { A.nav["case"](c.id); }); });
    A.experiments.forEach(function (e) { add("Çalışma", e.title, e.who + " · " + e.year, e.find + " " + e.method, function () { A.nav.exp(e.id); }); });
    A.brain.regions.forEach(function (r) { add("Beyin", r.name, r.short || "", r.func || "", function () { A.nav.brain(A.state.brainAge, r.id); }); });
    (A.abbr || []).forEach(function (g) {
      g.items.forEach(function (x) {
        add("Kısaltma", x[0], x[1], x[2] || "", function () {
          location.hash = "kaynakca";
          afterNav(function () { var el = $("kisaltmalar"); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } });
        });
      });
    });
    var seenTr = {};
    Object.keys(A.trNotes || {}).forEach(function (aid) {
      A.trNotes[aid].forEach(function (n) {
        if (seenTr[n[0]]) return;
        seenTr[n[0]] = 1;
        add("Türkiye", n[0], "Türkiye notu", n[1], function () {
          A.nav.age(aid);
          afterNav(function () { var el = document.querySelector(".trp"); if (el) el.scrollIntoView({ block: "start" }); });
        });
      });
    });
  }

  function highlightEsc(str, q) {
    var safe = esc(str);
    var toks = fold(q).split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!toks.length) return safe;
    var fstr = fold(str);
    var pos = fstr.indexOf(toks[0]);
    if (pos < 0) return safe;
    return esc(str.slice(0, pos)) + "<mark>" + esc(str.slice(pos, pos + toks[0].length)) + "</mark>" + esc(str.slice(pos + toks[0].length));
  }

  function bookmarkItems() {
    return A.bookmarks.list().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).map(function (b) {
      var parts = b.key.split(":");
      var kind = parts[0], id = parts.slice(1).join(":");
      return {
        type: b.type || "Yer imi",
        title: b.title,
        sub: b.sub,
        text: "Kaydedilmiş öğe — açmak için tıklayın.",
        go: function () {
          if (kind === "theory") A.nav.theory(id);
          else if (kind === "exp") A.nav.exp(id);
          else if (kind === "case") A.nav["case"](id);
        }
      };
    });
  }

  function search(q) {
    if (activeCat === "★ Kaydedilenler") {
      var bms = bookmarkItems();
      if (!q || q.length < 2) return bms;
      var fq0 = fold(q);
      return bms.filter(function (x) { return fold(x.title + " " + x.sub).indexOf(fq0) > -1; });
    }
    var toks = fold(q).split(/\s+/).filter(function (t) { return t.length > 1 || /\d/.test(t); });
    if (!toks.length) return [];
    var fq = fold(q).trim();
    var out = [];
    INDEX.forEach(function (it) {
      if (activeCat !== "Tümü" && it.type !== activeCat) return;
      var score = 0;
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i], p = it.ft.indexOf(t);
        if (p === 0) score += 100;
        else if (p > 0 && /[\s\-:(/'’“"]/.test(it.ft.charAt(p - 1))) score += 60;
        else if (p > 0) score += 35;
        else if (it.fs.indexOf(t) > -1) score += it.type === "Kuram" ? 80 : 15;
        else if (it.fb.indexOf(t) > -1) score += 5;
        else return;
      }
      if (it.ft === fq) score += 200;
      out.push({ it: it, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score || ORDER[a.it.type] - ORDER[b.it.type] || a.it.title.length - b.it.title.length; });
    return out.slice(0, 40).map(function (x) { return x.it; });
  }
  function snippet(it, q) {
    if (!it.fb) return it.text || "";
    var toks = fold(q).split(/\s+/).filter(Boolean), p = -1;
    for (var i = 0; i < toks.length && p < 0; i++) p = it.fb.indexOf(toks[i]);
    if (p < 0 || it.ft.indexOf(toks[0]) > -1) return it.text.length > 150 ? it.text.slice(0, 150).replace(/\s+\S*$/, "") + "…" : it.text;
    var a = Math.max(0, p - 60), b = Math.min(it.text.length, p + 100), s = it.text.slice(a, b);
    if (a > 0) s = "…" + s.replace(/^\S*\s/, "");
    if (b < it.text.length) s = s.replace(/\s+\S*$/, "") + "…";
    return s;
  }

  /* ---------- arama penceresi ---------- */
  var box = $("search"), input = $("searchInput"), list = $("searchResults"), catsEl = $("searchCats"), results = [], sel = 0, lastFocus = null;
  function renderCats() {
    if (!catsEl) return;
    var bmCount = A.bookmarks.list().length;
    catsEl.innerHTML = CATS.map(function (c) {
      var lbl = c === "★ Kaydedilenler" && bmCount ? c + " (" + bmCount + ")" : c;
      return '<button type="button" class="sb-cat" data-sb-cat="' + esc(c) + '" aria-pressed="' + (activeCat === c) + '">' + esc(lbl) + '</button>';
    }).join("");
  }
  function paint() {
    var q = input.value.trim();
    results = activeCat === "★ Kaydedilenler" ? search(q) : (q.length > 1 ? search(q) : []);
    sel = 0;
    if (activeCat === "★ Kaydedilenler" && !results.length) {
      list.innerHTML = '<p class="sb-empty">Henüz kaydedilmiş öğe yok. Kuram, vaka veya çalışma kartlarındaki <b>☆ Kaydet</b> düğmesiyle kendi listenizi oluşturabilirsiniz.</p>';
      return;
    }
    if (activeCat !== "★ Kaydedilenler" && q.length < 2) {
      list.innerHTML = '<p class="sb-empty">En az iki harf yazın. Örnek: <b>bağlanma</b>, <b>moratoryum</b>, <b>18 ay</b>, <b>RKÇ</b>, <b>Kağıtçıbaşı</b>.</p>';
      return;
    }
    if (!results.length) {
      list.innerHTML = '<p class="sb-empty">“' + esc(q) + '” için sonuç bulunamadı. Kategoriyi “Tümü” yapın veya daha kısa bir sözcük deneyin.</p>';
      return;
    }
    list.innerHTML = results.map(function (it, i) {
      var ord = ORDER[it.type] != null ? ORDER[it.type] : 0;
      return '<button type="button" class="sb-item" role="option" data-i="' + i + '" aria-selected="' + (i === 0) + '"><span class="sb-type sb-' + ord + '">' + esc(it.type) + "</span>" +
        '<span class="sb-main"><b>' + highlightEsc(it.title, q) + "</b>" + (it.sub ? '<span class="sb-sub">' + esc(it.sub) + "</span>" : "") + '<span class="sb-snip">' + highlightEsc(snippet(it, q), q) + "</span></span></button>";
    }).join("");
  }
  function mark() {
    Array.prototype.forEach.call(list.querySelectorAll(".sb-item"), function (el, i) {
      el.setAttribute("aria-selected", String(i === sel));
      if (i === sel) el.scrollIntoView({ block: "nearest" });
    });
  }
  function open() {
    if (!INDEX) build();
    lastFocus = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add("search-open");
    input.value = ""; renderCats(); paint(); input.focus();
  }
  function close(restore) {
    box.hidden = true;
    document.documentElement.classList.remove("search-open");
    if (restore && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function choose(i) {
    var it = results[i];
    if (!it) return;
    close(false);
    it.go();
  }
  if (box) {
    $("searchOpen").addEventListener("click", open);
    input.addEventListener("input", paint);
    if (catsEl) {
      catsEl.addEventListener("click", function (e) {
        var b = e.target.closest("[data-sb-cat]");
        if (!b) return;
        activeCat = b.dataset.sbCat;
        renderCats(); paint(); input.focus();
      });
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".sb-item");
      if (b) choose(+b.dataset.i);
      else if (e.target === box || e.target.closest("#searchClose")) close(true);
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (results.length) { sel = (sel + 1) % results.length; mark(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (results.length) { sel = (sel - 1 + results.length) % results.length; mark(); } }
      else if (e.key === "Enter" && e.target === input) { e.preventDefault(); choose(sel); }
      else if (e.key === "Tab") {
        var f = box.querySelectorAll("input, button");
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    document.addEventListener("keydown", function (e) {
      if (!box.hidden) return;
      var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      var deck = $("deck");
      if (deck && !deck.hidden) return;
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K"))) { e.preventDefault(); open(); }
    });
  }
  A.search = { open: open, query: function (q) { if (!INDEX) build(); return search(q); } };
})();
