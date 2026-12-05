/* Ruhsal Gelişim Atlası: ana görünümler (yaş, kuram, çizelge, deneyler) ve yönlendirme.
   Beyin, karşılaştırma ve kaynakça görünümleri ayrı dosyalarda ATLAS.views altına kaydolur.
   2026-r2: Tam yaş kesiti, etkileşimli CDC 2022 tarama kontrolü, hızlı karşılaştırma tepsisi,
   kuram/çizelge anlık süzme, çalışma sıralama ve atıf kopyalama eklendi (Usta, 2026). */
(function () {
  "use strict";
  var A = window.ATLAS, U = A.U, $ = U.$, esc = U.esc;
  var thById = U.thById, expById = U.expById, famById = U.famById, NB = U.NB;

  var state = A.state = {
    view: "kapak", age: "a2", theory: "erikson", fams: {},
    expStatus: 0, expKind: "", expQ: "", expSort: "year-asc",
    brainAge: 1, brainRegion: "dlpfc",
    compare: ["freud", "erikson"], compareNeuro: true,
    exactAge: null, cdcMode: false,
    lensQ: "", lensNeuroOnly: false,
    tiQ: "", tiFilter: "all",
    chartQ: ""
  };
  A.families.forEach(function (f) { state.fams[f.id] = true; });
  try {
    var saved = JSON.parse(localStorage.getItem("ruhsal-atlas") || "{}");
    if (saved.age && A.ages.some(function (a) { return a.id === saved.age; })) state.age = saved.age;
    if (saved.theory && thById[saved.theory]) state.theory = saved.theory;
    if (saved.fams) Object.keys(state.fams).forEach(function (k) { if (k in saved.fams) state.fams[k] = !!saved.fams[k]; });
    if (Array.isArray(saved.compare) && saved.compare.every(function (id) { return thById[id]; }) && saved.compare.length) state.compare = saved.compare.slice(0, 3);
    if (typeof saved.brainAge === "number") state.brainAge = saved.brainAge;
    if (saved.brainRegion) state.brainRegion = saved.brainRegion;
  } catch (e) { /* depolama yoksa varsayılanlar */ }
  var save = A.save = function () {
    try { localStorage.setItem("ruhsal-atlas", JSON.stringify({ age: state.age, theory: state.theory, fams: state.fams, compare: state.compare, brainAge: state.brainAge, brainRegion: state.brainRegion })); } catch (e) { /* yok say */ }
  };

  /* Etkileşimli CDC 2022 kontrol durumu */
  var CDC_KEY = "ruhsal-atlas-cdc";
  var cdcChecks = {};
  try { cdcChecks = JSON.parse(localStorage.getItem(CDC_KEY) || "{}") || {}; } catch (e) { cdcChecks = {}; }
  function saveCdc() { try { localStorage.setItem(CDC_KEY, JSON.stringify(cdcChecks)); } catch (e) {} }

  /* Hızlı karşılaştırma kuyruğu (en fazla 3 kuram) */
  var cmpQueue = [];
  function renderCmpTray() {
    var tray = $("cmpTray");
    if (!tray) return;
    if (!cmpQueue.length) {
      tray.hidden = true;
      document.body.classList.remove("has-cmp-tray");
      return;
    }
    tray.hidden = false;
    document.body.classList.add("has-cmp-tray");
    tray.innerHTML = '<div class="cmp-tray-chips">' + cmpQueue.map(function (id) {
      var t = thById[id];
      return '<span class="cmp-tray-chip">' + esc(t ? t.who.split(/ ve |;|,/)[0] : id) +
        ' <button type="button" data-tray-rm="' + id + '" aria-label="Çıkar">×</button></span>';
    }).join("") + '</div>' +
      '<button type="button" class="btn btn-xs" id="trayGo"' + (cmpQueue.length < 2 ? " disabled" : "") + '>Karşılaştır (' + cmpQueue.length + '/3) →</button>' +
      '<button type="button" class="btn ghost btn-xs" id="trayClear">Temizle</button>';
  }
  function toggleCmpQueue(tid) {
    if (!thById[tid]) return;
    var idx = cmpQueue.indexOf(tid);
    if (idx > -1) {
      cmpQueue.splice(idx, 1);
    } else {
      if (cmpQueue.length >= 3) {
        if (A.toast) A.toast("En fazla 3 kuram aynı anda karşılaştırılabilir.");
        return;
      }
      cmpQueue.push(tid);
    }
    renderCmpTray();
    if (state.view === "yas") renderAgeLensesOnly();
  }
  if ($("cmpTray")) {
    $("cmpTray").addEventListener("click", function (e) {
      var rm = e.target.closest("[data-tray-rm]");
      if (rm) { toggleCmpQueue(rm.dataset.trayRm); return; }
      if (e.target.closest("#trayClear")) { cmpQueue = []; renderCmpTray(); if (state.view === "yas") renderAgeLensesOnly(); return; }
      if (e.target.closest("#trayGo") && cmpQueue.length >= 2) {
        var ids = cmpQueue.slice();
        cmpQueue = [];
        renderCmpTray();
        nav.compare(ids);
      }
    });
  }

  function fold(s) {
    return String(s == null ? "" : s).toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, function (c) {
      return { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c];
    });
  }
  function copyText(txt, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        if (A.toast) A.toast(msg || "Panoya kopyalandı.");
      }, function () {
        if (A.toast) A.toast("Kopyalama desteklenmiyor.");
      });
    } else if (A.toast) {
      A.toast("Kopyalama desteklenmiyor.");
    }
  }
  A.copyText = copyText;

  var visibleTheories = A.visibleTheories = function () { return A.theories.filter(function (t) { return state.fams[t.fam]; }); };

  var ICONS = {
    motor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="M11 21l2-6-3-3 2-5 4 3h3M8 12l2-5M13 15l3 6"/></svg>',
    dil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    sosyal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 20c0-3 2.5-5.5 5-5.5s5 2.5 5 5.5M14 20c0-2.4 1.2-4.5 3-4.5s3.5 2 3.5 4.5"/></svg>',
    bilis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>'
  };
  var DOMAINS = [["sosyal", "Sosyal-duygusal"], ["dil", "Dil ve iletişim"], ["bilis", "Bilişsel"], ["motor", "Motor ve fiziksel"]];

  /* ---------- üst bilgi ve aile filtresi ---------- */
  function renderStats() {
    var rare = A.theories.filter(function (t) { return t.rare; }).length;
    var rct = A.experiments.filter(function (e) { return e.kind === "mudahale"; }).length;
    var cdcN = (A.cdc || []).reduce(function (n, c) { return n + c.sosyal.length + c.dil.length + c.bilis.length + c.motor.length; }, 0);
    $("stats").innerHTML = "<span><b>" + A.theories.length + "</b> kuram (" + rare + " tanesi az bilinen)</span><span><b>" + NB + "</b> yaş dönemi</span><span><b>" + cdcN + "</b> CDC basamağı</span><span><b>" + A.experiments.length + "</b> çalışma (" + rct + " müdahale)</span><span><b>" + A.brain.regions.length + "</b> beyin bölgesi</span>" + (A.cases ? "<span><b>" + A.cases.length + "</b> vaka</span>" : "");
  }
  function renderFamilies() {
    var all = A.families.every(function (f) { return state.fams[f.id]; });
    var html = '<button type="button" class="fam-chip" id="fam-all" aria-pressed="' + all + '" style="--c:var(--ink)"><span class="dot"></span>Tümü</button>';
    A.families.forEach(function (f) {
      html += '<button type="button" class="fam-chip" data-fam="' + f.id + '" aria-pressed="' + !!state.fams[f.id] + '" style="--c:' + f.color + '">' + U.famIcon(f.id) + esc(f.short) + "</button>";
    });
    $("familyFilter").innerHTML = html;
  }
  A.renderFamilies = renderFamilies;
  $("familyFilter").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.id === "fam-all") A.families.forEach(function (f) { state.fams[f.id] = true; });
    else state.fams[b.dataset.fam] = !state.fams[b.dataset.fam];
    save(); renderFamilies(); renderCurrent();
  });

  /* ---------- ortak: deney mini kartları ---------- */
  var expMini = A.expMini = function (ids, ctxTheory) {
    var list = ids.map(function (id) { return expById[id]; }).filter(Boolean);
    if (!list.length) return '<p class="empty">Bu kuramı doğrudan sınayan deneysel çalışma yok denecek kadar azdır.</p>';
    return '<div class="exp-mini">' + list.map(function (e) {
      var rel = "";
      if (ctxTheory) {
        if (e.sup.indexOf(ctxTheory) > -1) rel = '<span class="rel-s">destekler</span>';
        else if (e.ch.indexOf(ctxTheory) > -1) rel = '<span class="rel-c">sorgular</span>';
        else rel = "<span>ilgili</span>";
      }
      return '<button type="button" data-exp="' + e.id + '"><span class="t">' + esc(e.title) + '</span><span class="m"><span>' + e.year + "</span>" + U.statusPill(e.st) + U.kindPill(e) + rel + "</span></button>";
    }).join("") + "</div>";
  };

  /* ---------- YAŞ GÖRÜNÜMÜ ---------- */
  function theoriesInBand(band) {
    var out = [];
    visibleTheories().forEach(function (t) {
      var st = t.stages.filter(function (s) { return U.overlap(s, band) > 1e-6; });
      if (st.length) out.push({ t: t, stages: st });
    });
    return out;
  }
  function updateStripArrows() {
    var strip = $("ageStrip"), prev = $("ageStripPrev"), next = $("ageStripNext");
    if (!strip || !prev || !next) return;
    prev.disabled = strip.scrollLeft <= 4;
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
  }
  function renderAgeStrip() {
    var counts = A.ages.map(function (b) { return theoriesInBand(b).length; });
    var max = Math.max.apply(null, counts.concat([1]));
    $("ageStrip").innerHTML = A.ages.map(function (b, i) {
      return '<button type="button" class="agebtn" role="option" data-age="' + b.id + '" aria-selected="' + (b.id === state.age) + '" title="Bu dönemi ele alan kuram sayısı: ' + counts[i] + '">' +
        '<span class="a">' + esc(b.range) + '</span><span class="n">' + esc(b.name) + '</span><span class="bar"><i style="width:' + Math.round(counts[i] / max * 100) + '%"></i></span></button>';
    }).join("");
    var sel = $("ageStrip").querySelector('[aria-selected="true"]');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest", inline: "center" });
    setTimeout(updateStripArrows, 40);
  }
  if ($("ageStripPrev")) {
    $("ageStripPrev").addEventListener("click", function () { $("ageStrip").scrollBy({ left: -320, behavior: "smooth" }); });
    $("ageStripNext").addEventListener("click", function () { $("ageStrip").scrollBy({ left: 320, behavior: "smooth" }); });
    $("ageStrip").addEventListener("scroll", updateStripArrows, { passive: true });
    window.addEventListener("resize", updateStripArrows);
  }

  /* Tam Yaş Kesiti Çubuğu */
  function renderExactAgeBar() {
    var bar = $("exactAgeBar");
    if (!bar) return;
    var valNum = state.exactAge != null ? (state.exactAge < 2 ? Math.round(state.exactAge * 12) : Math.round(state.exactAge * 10) / 10) : "";
    var valUnit = state.exactAge != null && state.exactAge < 2 ? "ay" : "yas";
    var presets = [[0.75, "9 ay"], [1.5, "18 ay"], [3, "3 yaş"], [7, "7 yaş"], [15, "15 yaş"]];
    var snapHtml = "";
    if (state.exactAge != null) {
      var age = state.exactAge, band = U.bandOf(age);
      var picked = [];
      var usedFam = {};
      visibleTheories().forEach(function (t) {
        if (picked.length >= 4 || usedFam[t.fam]) return;
        var st = t.stages.filter(function (s) { return s.from <= age && age < s.to; })[0];
        if (st) { usedFam[t.fam] = 1; picked.push({ t: t, s: st }); }
      });
      var topBrain = A.brain.regions.map(function (r) {
        return { r: r, m: Math.round(U.maturity(r, age) * 100), rate: U.maturityRate(r, age) };
      }).sort(function (a, b) { return b.rate - a.rate; }).slice(0, 3);

      snapHtml = '<div class="ea-snap">' +
        '<div class="ea-snap-head"><div><b>' + esc(U.fmtAge(age)) + ' kesiti</b> · <span style="color:var(--muted)">' + esc(band.name) + ' (' + esc(band.range) + ')</span></div>' +
        '<div class="cdc-ctl-row"><button type="button" class="btn ghost btn-xs" id="eaBrain">Beyin haritasında aç →</button>' +
        '<button type="button" class="btn ghost btn-xs" id="eaCopy">Özeti Kopyala</button>' +
        '<button type="button" class="btn ghost btn-xs" id="eaClear">Kapat</button></div></div>' +
        '<div class="ea-snap-grid">' +
        picked.map(function (x) {
          return '<div class="ea-mini" style="--c:' + U.famColor(x.t.fam) + '"><b>' + esc(x.t.who.split(/ ve |;|,/)[0]) + ': ' + esc(x.s.name) + '</b><span>' + esc(x.s.task) + '</span></div>';
        }).join("") +
        '<div class="ea-mini" style="--c:var(--f-neu)"><b>Bu yaşta en aktif beyin bölgeleri</b><span>' +
        topBrain.map(function (x) { return esc(x.r.short || x.r.name) + " (%" + x.m + ")"; }).join(" · ") +
        '</span></div></div></div>';
    }
    bar.innerHTML =
      '<div class="ea-row">' +
      '<span class="ea-label">Tam Yaş Kesiti</span>' +
      '<div class="ea-input-group"><input type="number" id="eaNum" min="0" max="90" step="0.5" placeholder="Yaş" value="' + esc(valNum) + '" aria-label="Tam yaş değeri">' +
      '<select id="eaUnit" aria-label="Birim"><option value="ay"' + (valUnit === "ay" ? " selected" : "") + '>ay</option><option value="yas"' + (valUnit === "yas" ? " selected" : "") + '>yaş</option></select></div>' +
      '<button type="button" class="btn btn-xs" id="eaGo">Kesit Göster</button>' +
      '<div class="ea-presets">' + presets.map(function (p) {
        return '<button type="button" class="ea-chip" data-ea-age="' + p[0] + '">' + esc(p[1]) + '</button>';
      }).join("") + '</div></div>' + snapHtml;
  }
  function jumpExactAge(years) {
    if (isNaN(years) || years < 0) years = 0;
    if (years > 90) years = 90;
    state.exactAge = years;
    var band = U.bandOf(years);
    state.age = band.id;
    save();
    renderAgeStrip();
    renderExactAgeBar();
    renderAgeDetail();
  }
  if ($("exactAgeBar")) {
    $("exactAgeBar").addEventListener("click", function (e) {
      var p = e.target.closest("[data-ea-age]");
      if (p) { jumpExactAge(+p.dataset.eaAge); return; }
      if (e.target.closest("#eaGo")) {
        var n = parseFloat($("eaNum").value);
        if (isNaN(n)) { if (A.toast) A.toast("Lütfen geçerli bir yaş değeri girin."); return; }
        var u = $("eaUnit").value;
        jumpExactAge(u === "ay" ? n / 12 : n);
        return;
      }
      if (e.target.closest("#eaClear")) { state.exactAge = null; renderExactAgeBar(); return; }
      if (e.target.closest("#eaBrain") && state.exactAge != null) { nav.brain(state.exactAge); return; }
      if (e.target.closest("#eaCopy") && state.exactAge != null) {
        var age = state.exactAge, band = U.bandOf(age);
        var lines = ["Ruhsal Gelişim Atlası — Tam Yaş Kesiti: " + U.fmtAge(age) + " (" + band.name + ")", "----------------------------------------", band.gist, ""];
        visibleTheories().slice(0, 6).forEach(function (t) {
          var st = t.stages.filter(function (s) { return s.from <= age && age < s.to; })[0];
          if (st) lines.push("• " + t.who + " (" + t.name + "): " + st.name + " — " + st.task);
        });
        copyText(lines.join("\n"), U.fmtAge(age) + " gelişim kesiti panoya kopyalandı.");
      }
    });
    $("exactAgeBar").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.id === "eaNum") {
        var n = parseFloat($("eaNum").value);
        if (!isNaN(n)) jumpExactAge($("eaUnit").value === "ay" ? n / 12 : n);
      }
    });
  }

  function msList(items, cls) {
    return '<ul class="clean">' + items.map(function (m) {
      return '<li class="' + (cls || "") + '"><span class="when">' + esc(m[0]) + "</span><span>" + esc(m[1]) + (m[2] ? ' <cite>' + esc(m[2]) + "</cite>" : "") + "</span></li>";
    }).join("") + "</ul>";
  }

  function cdcItemKey(bandId, ageLabel, domKey, idx) {
    return bandId + "|" + ageLabel + "|" + domKey + "|" + idx;
  }

  function milestonesHtml(b) {
    var html = "";
    if (b.cdc && b.cdc.length) {
      var total = 0, okN = 0, flagN = 0;
      b.cdc.forEach(function (c) {
        DOMAINS.forEach(function (d) {
          (c[d[0]] || []).forEach(function (_, idx) {
            total++;
            var st = cdcChecks[cdcItemKey(b.id, c.age, d[0], idx)] || "";
            if (st === "ok") okN++;
            else if (st === "flag") flagN++;
          });
        });
      });

      html += '<div class="cdc-head"><span class="cdc-badge">CDC 2022</span><span>Çocukların en az %75\'inin bu yaşta ulaşması beklenir (Zubler ve ark., 2022)</span></div>';
      if (state.cdcMode) {
        html += '<div class="cdc-summary-bar' + (flagN ? " has-flag" : "") + '">' +
          '<span><b>' + okN + ' / ' + total + '</b> basamağa ulaşıldı' + (flagN ? ' · <b style="color:var(--bad)">' + flagN + ' izlem / değerlendirme gerekli</b>' : '') + ' <span style="color:var(--muted)">(1 tık ✓, 2. tık ! izlem)</span></span>' +
          '<div class="cdc-ctl-row"><button type="button" class="btn ghost btn-xs" id="cdcCopyReport">Özeti Kopyala</button>' +
          '<button type="button" class="btn ghost btn-xs" id="cdcResetBand">Sıfırla</button></div></div>';
      }
      html += b.cdc.map(function (c) {
        return '<div class="cdc-age"><h4 class="cdc-age-h">' + esc(c.age) + '</h4><div class="milestones">' + DOMAINS.filter(function (d) { return c[d[0]] && c[d[0]].length; }).map(function (d) {
          return '<div class="ms"><h5>' + ICONS[d[0]] + esc(d[1]) + '</h5><ul class="clean">' + c[d[0]].map(function (m, idx) {
            if (!state.cdcMode) return "<li><span>" + esc(m) + "</span></li>";
            var key = cdcItemKey(b.id, c.age, d[0], idx);
            var st = cdcChecks[key] || "";
            var glyph = st === "ok" ? "✓" : st === "flag" ? "!" : "";
            return '<li><button type="button" class="cdc-check-btn" data-cdc-key="' + esc(key) + '" data-st="' + st + '" aria-pressed="' + (st !== "") + '"><span class="cdc-box" aria-hidden="true">' + glyph + '</span><span>' + esc(m) + '</span></button></li>';
          }).join("") + "</ul></div>";
        }).join("") + "</div></div>";
      }).join("");
      if (b.msx) {
        var extra = DOMAINS.filter(function (d) { return b.msx[d[0]] && b.msx[d[0]].length; });
        if (extra.length) {
          html += '<div class="cdc-age extra"><h4 class="cdc-age-h">Araştırma literatüründen ek basamaklar</h4><div class="milestones">' + extra.map(function (d) {
            return '<div class="ms"><h5>' + ICONS[d[0]] + esc(d[1]) + "</h5>" + msList(b.msx[d[0]]) + "</div>";
          }).join("") + "</div></div>";
        }
      }
    } else if (b.ms) {
      html += '<p class="src-note">Bu dönem için CDC kontrol listesi yoktur; basamaklar gelişim literatüründen derlenmiştir.</p><div class="milestones">' + DOMAINS.filter(function (d) { return b.ms[d[0]] && b.ms[d[0]].length; }).map(function (d) {
        return '<div class="ms"><h5>' + ICONS[d[0]] + esc(d[1]) + "</h5>" + msList(b.ms[d[0]]) + "</div>";
      }).join("") + "</div>";
    }
    return html;
  }

  function buildAgeLensesHtml(b) {
    var q = fold(state.lensQ);
    var bands = theoriesInBand(b).filter(function (x) {
      if (state.lensNeuroOnly) {
        var hasN = x.stages.some(function (s) { return s.neuro && s.neuro !== "-"; });
        if (!hasN) return false;
      }
      if (q) {
        var hay = fold(x.t.who + " " + x.t.name + " " + x.stages.map(function (s) { return s.name + " " + s.task + " " + (s.neuro || ""); }).join(" "));
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (!bands.length) {
      return '<p class="empty">Bu süzgece uyan kuram bulunamadı. Aramayı temizleyin ya da üstten aile ekleyin.</p>';
    }
    return '<div class="lens-grid">' + bands.map(function (x) {
      var primary = x.stages.slice().sort(function (p, q2) { return U.overlap(q2, b) - U.overlap(p, b); })[0];
      var others = x.stages.filter(function (s) { return s !== primary; });
      var idx = x.t.stages.indexOf(primary);
      var inCmp = cmpQueue.indexOf(x.t.id) > -1;
      return '<div class="lens-card-wrap">' +
        '<button type="button" class="lens" data-theory="' + x.t.id + '" data-stage="' + idx + '" style="--c:' + U.famColor(x.t.fam) + '">' +
        '<span class="who">' + U.famIcon(x.t.fam) + esc(x.t.who) + (x.t.rare ? ' <span class="rare-dot" title="Az bilinen kuram">◆</span>' : "") + '<span class="yrs">' + esc(U.fmtRange(primary.from, primary.to)) + "</span></span>" +
        "<h4>" + esc(primary.name) + "</h4>" +
        '<span class="task">' + esc(primary.task) + "</span>" +
        (others.length ? '<span class="who">Bu dönemde ayrıca: ' + others.map(function (s) { return esc(s.name); }).join(", ") + "</span>" : "") +
        (primary.neuro && primary.neuro !== "-" ? '<span class="neuro-link"><b>Beyin:</b> ' + esc(primary.neuro) + "</span>" : "") +
        "</button>" +
        '<button type="button" class="lens-cmp-btn' + (inCmp ? " in" : "") + '" data-cmp-toggle="' + x.t.id + '" title="Karşılaştırma listesine ekle/çıkar">' + (inCmp ? "✓ Kıyaslamada" : "+ Kıyasla") + '</button>' +
        '</div>';
    }).join("") + "</div>";
  }

  function renderAgeLensesOnly() {
    var wrap = $("ageLensSlot");
    if (!wrap) return;
    var b = A.ages.find(function (a) { return a.id === state.age; });
    if (b) wrap.innerHTML = buildAgeLensesHtml(b);
  }

  function renderAgeDetail() {
    var i = A.ages.findIndex(function (a) { return a.id === state.age; });
    if (i < 0) { i = 0; state.age = A.ages[0].id; }
    var b = A.ages[i];
    if (A.seen) A.seen("age", b.id);
    var flags = b.flags && b.flags.length ? '<div class="flags"><div class="panel-title">Değerlendirme gerektiren durumlar</div><ul class="ticks">' + b.flags.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
      (b.cdc && b.cdc.length && A.cdcMeta ? '<p class="act-early"><b>CDC "Erken davranın":</b> ' + esc(A.cdcMeta.actEarly) + "</p>" : "") + "</div>" : "";
    var bands = theoriesInBand(b);
    var dx = b.dx && b.dx.length ? '<section class="panel dxp"><div class="panel-title">Psikopatoloji penceresi <span class="tag">DSM-5-TR' + (b.to <= 6 ? " · DC:0-5" : "") + "</span></div><dl class=\"dxl\">" +
      b.dx.map(function (d) { return "<dt>" + esc(d[0]) + "</dt><dd>" + esc(d[1] || "") + "</dd>"; }).join("") + "</dl></section>" : "";
    var tools = b.tools && b.tools.length ? '<section class="panel toolp"><div class="panel-title">Tarama ve değerlendirme</div><ul class="ticks">' + b.tools.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section>" : "";
    var tr = b.tr && b.tr.length ? '<section class="panel trp"><div class="panel-title">Türkiye notları: bu dönemde yerel veri ve araçlar ' + U.ekPill({ ek: true }) + '</div><dl class="trl">' + b.tr.map(function (n) {
      var go = n[3] || {};
      var links = (go.theory && thById[go.theory] ? '<button type="button" class="linkish" data-gotheory="' + go.theory + '">Kuramı aç →</button>' : "") +
        (go.exp && expById[go.exp] ? '<button type="button" class="linkish" data-exp="' + go.exp + '">Çalışmayı aç →</button>' : "");
      return "<div><dt>" + esc(n[0]) + "</dt><dd>" + esc(n[1]) + (links ? '<span class="tr-go">' + links + "</span>" : "") + U.refLinks(n[2]) + "</dd></div>";
    }).join("") + "</dl></section>" : "";
    var brainMini = A.views.beyin && A.views.beyin.mini ? '<button type="button" class="mini-brain" id="openBrain" aria-label="Bu yaşı beyin haritasında aç">' + A.views.beyin.mini(U.bandAge(b)) + '<span>Beyin haritasında aç →</span></button>' : "";
    var cdcToggleBtn = b.cdc && b.cdc.length
      ? '<button type="button" class="btn ' + (state.cdcMode ? "" : "ghost") + ' btn-xs" id="cdcToggleMode" aria-pressed="' + state.cdcMode + '">' + (state.cdcMode ? "✓ Kontrol Modu Açık" : "✓ Basamakları İşaretle") + "</button>"
      : "";

    var ep = U.epochFor ? U.epochFor(b.id) : null;
    $("ageDetail").innerHTML =
      '<div class="age-head' + (ep ? " has-plate" : "") + '">' +
      '<div class="age-head-copy"><div class="range">' + esc(b.range.toLocaleUpperCase("tr")) + "</div><h2>" + esc(b.name) + "</h2>" +
      '<p class="gist">' + esc(b.gist) + "</p>" +
      '<div class="pager"><button type="button" id="agePrev"' + (i === 0 ? " disabled" : "") + '>← Önceki</button><button type="button" id="ageNext"' + (i === NB - 1 ? " disabled" : "") + '>Sonraki →</button><button type="button" class="btn" id="ageSun">▶ Bu dönemi sun</button></div></div>' +
      (ep ? '<figure class="age-epoch-plate"><img src="' + esc(ep.img) + '" alt="' + esc(ep.alt) + '" width="960" height="540"><figcaption>' + esc(ep.title) + ' · ' + esc(ep.range) + '</figcaption></figure>' : "") +
      '</div>' +
      '<div class="age-grid"><section class="panel' + (state.cdcMode ? " cdc-interactive" : "") + '"><div class="cdc-panel-head"><div class="panel-title">Gelişim basamakları</div>' + cdcToggleBtn + '</div>' + milestonesHtml(b) + flags + "</section>" +
      '<aside class="age-side"><section class="panel neuro"><div class="panel-title">Beyinde neler oluyor</div>' + brainMini + '<ul class="clean">' + b.neuro.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
      (b.clinic ? '<div class="clin">' + b.clinic + "</div>" : "") + "</section>" + dx + tools + "</aside></div>" + tr +
      '<div class="section-h"><h3>Kuramlar bu dönemi nasıl okur?</h3><span>' + bands.length + " kuram · ◆ az bilinen · + Kıyasla ile 2–3 kuram seçin</span></div>" +
      '<div class="lens-toolbar"><input type="search" id="lensSearch" placeholder="Bu dönemdeki kuramlarda süz… (ör. Piaget, bağlanma, kimlik)" value="' + esc(state.lensQ) + '">' +
      '<label class="chk"><input type="checkbox" id="lensNeuroOnly"' + (state.lensNeuroOnly ? " checked" : "") + '> Sadece beyin bağlantılı</label></div>' +
      '<div id="ageLensSlot">' + buildAgeLensesHtml(b) + '</div>' +
      ageCases(b) +
      '<div class="section-h"><h3>Bu döneme ait deneyler</h3><span>' + b.exps.length + " çalışma</span></div>" + expMini(b.exps);
  }
  function ageCases(b) {
    var bc = (A.cases || []).filter(function (c) { return c.band === b.id; });
    if (!bc.length) return "";
    return '<div class="section-h"><h3>Bu dönemden vaka</h3><span>Vaka modu</span></div><div class="age-cases">' + bc.map(function (c) {
      return '<button type="button" class="age-case" data-case="' + c.id + '"><span class="ac-k">' + esc(c.ageLabel) + "</span><b>" + esc(c.title) + "</b><span>" + esc(c.ask) + '</span><span class="linkish">Vakayı adım adım aç →</span></button>';
    }).join("") + "</div>";
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function setAge(id) {
    state.age = id; state.exactAge = null; save();
    var run = function () { renderAgeStrip(); renderExactAgeBar(); renderAgeDetail(); };
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(run);
    else { run(); var d = $("ageDetail"); d.classList.remove("swap"); void d.offsetWidth; d.classList.add("swap"); }
  }
  $("ageStrip").addEventListener("click", function (e) { var b = e.target.closest("[data-age]"); if (b) setAge(b.dataset.age); });
  $("ageStrip").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var i = A.ages.findIndex(function (a) { return a.id === state.age; }) + (e.key === "ArrowRight" ? 1 : -1);
    if (i < 0 || i >= NB) return;
    e.preventDefault(); setAge(A.ages[i].id);
    var btn = $("ageStrip").querySelector('[data-age="' + state.age + '"]'); if (btn) btn.focus();
  });
  $("ageDetail").addEventListener("input", function (e) {
    if (e.target.id === "lensSearch") { state.lensQ = e.target.value; renderAgeLensesOnly(); }
  });
  $("ageDetail").addEventListener("change", function (e) {
    if (e.target.id === "lensNeuroOnly") { state.lensNeuroOnly = e.target.checked; renderAgeLensesOnly(); }
  });
  $("ageDetail").addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-cmp-toggle]"))) { e.stopPropagation(); toggleCmpQueue(t.dataset.cmpToggle); return; }
    if ((t = e.target.closest("#cdcToggleMode"))) { state.cdcMode = !state.cdcMode; renderAgeDetail(); return; }
    if ((t = e.target.closest("[data-cdc-key]"))) {
      var k = t.dataset.cdcKey;
      var cur = cdcChecks[k] || "";
      var next = cur === "" ? "ok" : cur === "ok" ? "flag" : "";
      if (next) cdcChecks[k] = next; else delete cdcChecks[k];
      saveCdc(); renderAgeDetail(); return;
    }
    if ((t = e.target.closest("#cdcResetBand"))) {
      var b0 = A.ages.find(function (a) { return a.id === state.age; });
      if (b0) Object.keys(cdcChecks).forEach(function (k) { if (k.indexOf(b0.id + "|") === 0) delete cdcChecks[k]; });
      saveCdc(); renderAgeDetail();
      if (A.toast) A.toast("Bu dönemin CDC işaretleri sıfırlandı.");
      return;
    }
    if ((t = e.target.closest("#cdcCopyReport"))) {
      var b1 = A.ages.find(function (a) { return a.id === state.age; });
      if (b1 && b1.cdc) {
        var okL = [], flL = [], unL = [];
        b1.cdc.forEach(function (c) {
          DOMAINS.forEach(function (d) {
            (c[d[0]] || []).forEach(function (m, idx) {
              var st = cdcChecks[cdcItemKey(b1.id, c.age, d[0], idx)] || "";
              var line = "[" + c.age + " · " + d[1] + "] " + m;
              if (st === "ok") okL.push(line);
              else if (st === "flag") flL.push(line);
              else unL.push(line);
            });
          });
        });
        var rep = "CDC 2022 Gelişim Basamakları Kontrol Özeti — " + b1.name + " (" + b1.range + ")\n" +
          "Ulaşılan: " + okL.length + " | İzlem/Gecikme: " + flL.length + " | İşaretlenmemiş: " + unL.length + "\n\n" +
          (flL.length ? "İZLEM / DEĞERLENDİRME GEREKTİRENLER:\n" + flL.map(function (x) { return "! " + x; }).join("\n") + "\n\n" : "") +
          (okL.length ? "ULAŞILAN BASAMAKLAR:\n" + okL.map(function (x) { return "✓ " + x; }).join("\n") : "");
        copyText(rep, "CDC 2022 kontrol özeti panoya kopyalandı.");
      }
      return;
    }
    if ((t = e.target.closest("#ageSun"))) { A.deck.open({ type: "age", id: state.age }); }
    else if ((t = e.target.closest("#agePrev, #ageNext"))) {
      var i = A.ages.findIndex(function (a) { return a.id === state.age; }) + (t.id === "ageNext" ? 1 : -1);
      if (i >= 0 && i < NB) setAge(A.ages[i].id);
    } else if ((t = e.target.closest("#openBrain"))) {
      var b = A.ages.find(function (a) { return a.id === state.age; });
      nav.brain(U.bandAge(b));
    } else if ((t = e.target.closest("[data-case]"))) nav["case"](t.dataset.case);
    else if ((t = e.target.closest(".lens"))) nav.theory(t.dataset.theory, +t.dataset.stage);
    else if ((t = e.target.closest("[data-gotheory]"))) nav.theory(t.dataset.gotheory);
    else if ((t = e.target.closest("[data-exp]"))) nav.exp(t.dataset.exp);
  });

  /* ---------- KURAM GÖRÜNÜMÜ ---------- */
  function buildTheoryListHtml() {
    var q = fold(state.tiQ);
    var vis = visibleTheories().filter(function (t) {
      if (state.tiFilter === "profile" && !(A.profiles && A.profiles[t.id])) return false;
      if (state.tiFilter === "rare" && !t.rare) return false;
      if (q) {
        var hay = fold(t.name + " " + t.who + " " + t.core + " " + t.years);
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var html = "";
    A.families.forEach(function (f) {
      var ts = vis.filter(function (t) { return t.fam === f.id; });
      if (!ts.length) return;
      html += '<div class="ti-group" style="--c:' + f.color + '"><h5>' + U.famIcon(f.id) + esc(f.name) + "</h5>" + ts.map(function (t) {
        var hasProf = A.profiles && A.profiles[t.id];
        return '<button type="button" class="ti-btn" data-theory="' + t.id + '" aria-current="' + (t.id === state.theory) + '" style="--c:' + f.color + '"><span class="nm">' + esc(t.name) + (hasProf ? ' <span style="color:var(--accent);font-size:0.8em" title="Ayrıntılı profil">●</span>' : "") + '</span><span class="sb">' + esc(t.who) + (t.rare ? " · az bilinen" : "") + "</span></button>";
      }).join("") + "</div>";
    });
    return html || '<p class="empty">Süzgece uyan kuram yok.</p>';
  }
  function renderTheoryIndex() {
    var vis = visibleTheories();
    if (vis.length && !state.fams[thById[state.theory].fam]) state.theory = vis[0].id;
    var wrap = $("theoryIndex");
    if (!wrap.querySelector("#tiList")) {
      wrap.innerHTML =
        '<div class="ti-search-wrap">' +
        '<input type="search" id="tiSearch" placeholder="42 kuramda süz… (ör. Freud, bağlanma)" value="' + esc(state.tiQ) + '">' +
        '<div class="ti-filter-pills" id="tiFilterPills">' +
        '<button type="button" class="ti-pill' + (state.tiFilter === "all" ? " on" : "") + '" data-tf="all">Tümü</button>' +
        '<button type="button" class="ti-pill' + (state.tiFilter === "profile" ? " on" : "") + '" data-tf="profile">Ayrıntılı</button>' +
        '<button type="button" class="ti-pill' + (state.tiFilter === "rare" ? " on" : "") + '" data-tf="rare">Az bilinen ◆</button>' +
        '</div></div><div id="tiList"></div>';
    } else {
      wrap.querySelectorAll("[data-tf]").forEach(function (b) { b.classList.toggle("on", b.dataset.tf === state.tiFilter); });
    }
    $("tiList").innerHTML = buildTheoryListHtml();
  }
  function miniAxis(t) {
    var items = t.stages.map(function (s, i) { return { from: s.from, to: s.to, i: i, s: s }; });
    var rows = U.pack(items);
    var h = 100 / rows;
    var segs = items.map(function (it) {
      var l = U.xPos(it.from) * 100, w = Math.max((U.xPos(it.to) - U.xPos(it.from)) * 100, 0.8);
      return '<button type="button" class="seg" data-stage="' + it.i + '" aria-label="' + esc(it.s.name + ", " + U.fmtRange(it.from, it.to)) + '" data-tip="' + esc(it.s.name) + '" data-tip2="' + esc(U.fmtRange(it.from, it.to)) + '" style="left:' + l + "%;width:" + w + "%;top:calc(" + (it._row * h) + "% + 3px);height:calc(" + h + '% - 6px);bottom:auto"></button>';
    }).join("");
    var ticks = [0, 1, 3, 6, 12, 18, 40, 65].map(function (y) {
      return '<span style="left:' + U.xPos(y) * 100 + '%">' + (y === 0 ? "Doğum" : y) + "</span>";
    }).join("");
    return '<div class="mini-axis" style="height:' + (16 + rows * 18) + 'px">' + segs + '<div class="ticks">' + ticks + "</div></div>";
  }
  function relatedExps(t) {
    var P = A.profiles && A.profiles[t.id];
    var related = t.exps.slice();
    if (P && P.exps) P.exps.forEach(function (id) { if (related.indexOf(id) < 0) related.push(id); });
    A.experiments.forEach(function (e) {
      if ((e.sup.indexOf(t.id) > -1 || e.ch.indexOf(t.id) > -1) && related.indexOf(e.id) < 0) related.push(e.id);
    });
    return related.filter(function (id) { return expById[id]; }).sort(function (a, b) { return expById[a].year - expById[b].year; });
  }
  A.relatedExps = relatedExps;
  function renderTheoryDetail() {
    var t = thById[state.theory];
    if (A.seen) A.seen("theory", t.id);
    var f = famById[t.fam];
    var P = A.profiles && A.profiles[t.id];
    var labels = t.labels || ["Olumlu çözüm", "Risk"];
    var pf = P && P.stageFields;
    var stages = t.stages.map(function (s, i) {
      var split = (s.good && s.good !== "-") || (s.risk && s.risk !== "-") ?
        '<div class="split"><div class="good"><b>' + esc(labels[0]) + "</b>" + esc(s.good || "-") + '</div><div class="risk"><b>' + esc(labels[1]) + "</b>" + esc(s.risk || "-") + "</div></div>" : "";
      var extra = pf && pf.rows[i] ? '<dl class="pf">' + pf.labels.map(function (l, k) { return "<dt>" + esc(l) + "</dt><dd>" + esc(pf.rows[i][k]) + "</dd>"; }).join("") + "</dl>" : "";
      return '<article class="stage" id="st-' + t.id + "-" + i + '">' +
        '<div class="when">' + esc(U.fmtRange(s.from, s.to)) + '<small><button type="button" class="linkish" data-goage="' + U.bandOf(Math.max(s.from, -0.5)).id + '">Bu yaşa git →</button></small></div>' +
        "<div><h4>" + esc(s.name) + "</h4>" + (s.sub ? '<p class="sub">' + esc(s.sub) + "</p>" : "") +
        '<div class="body"><div class="row"><span class="k">Görev</span><p>' + esc(s.task) + "</p></div>" +
        (s.ms && s.ms.length ? '<div class="row"><span class="k">Basamaklar</span><ul class="ticks">' + s.ms.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul></div>" : "") +
        extra + split +
        (s.neuro && s.neuro !== "-" ? '<div class="row neuro-row"><span class="k">Nörobiyoloji</span><p>' + esc(s.neuro) + "</p></div>" : "") +
        "</div></div></article>";
    }).join("");
    var related = relatedExps(t);
    var presets = (A.comparisons || []).filter(function (c) { return c.ids.indexOf(t.id) > -1; });
    var select = '<div class="theory-select"><label class="sr" for="theorySelect">Kuram seç</label><select id="theorySelect">' +
      visibleTheories().map(function (x) { return '<option value="' + x.id + '"' + (x.id === t.id ? " selected" : "") + ">" + esc(x.who + ": " + x.name) + "</option>"; }).join("") + "</select></div>";
    function sec(id, title, inner, aside) { return '<section class="td-sec" id="ts-' + id + '"><div class="section-h"><h3>' + esc(title) + "</h3>" + (aside ? "<span>" + aside + "</span>" : "") + "</div>" + inner + "</section>"; }
    var navItems = [];
    function addNav(id, title) { navItems.push([id, title]); }
    var html = "";
    if (P) {
      addNav("kuramci", "Kuramcı ve dönemi");
      html += sec("kuramci", "Kuramcı ve dönemi", '<div class="bio-grid"><div><p class="life">' + esc(P.life) + "</p>" + P.bio.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" +
        '<ol class="tl">' + P.timeline.map(function (y) { return '<li><span class="tl-y">' + y[0] + "</span><span>" + esc(y[1]) + "</span></li>"; }).join("") + "</ol></div>");
      addNav("kavramlar", "Temel kavramlar");
      html += sec("kavramlar", "Temel kavramlar", '<dl class="concepts">' + P.concepts.map(function (c) { return "<div><dt>" + esc(c[0]) + "</dt><dd>" + esc(c[1]) + "</dd></div>"; }).join("") + "</dl>", P.concepts.length + " kavram");
    }
    addNav("evreler", "Evreler");
    var summary = pf ? '<details class="stage-sum"><summary>Evre özet tablosu</summary><div class="cmp-scroll"><table class="cmp sum"><thead><tr><th>Evre</th><th>Yaş</th>' + pf.labels.map(function (l) { return "<th>" + esc(l) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      t.stages.map(function (s, i) { return "<tr><th scope=\"row\">" + esc(s.name) + "</th><td>" + esc(U.fmtRange(s.from, s.to)) + "</td>" + (pf.rows[i] || []).map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></details>" : "";
    html += sec("evreler", "Evreler", '<div class="panel-title">Yaş ekseninde basamaklar</div><div style="--c:' + f.color + '">' + miniAxis(t) + "</div>" + summary + '<div class="stages" style="--c:' + f.color + '">' + stages + "</div>", t.stages.length + " evre");
    if (P && P.evolution) {
      addNav("gelisim", "Kuramın gelişimi");
      html += sec("gelisim", "Kuramın gelişimi", '<ol class="tl evo">' + P.evolution.map(function (y) { return '<li><span class="tl-y">' + y[0] + "</span><span>" + esc(y[1]) + "</span></li>"; }).join("") + "</ol>");
    }
    if (P && P.classic) {
      addNav("klasik", "Klasik vaka ve deney");
      html += sec("klasik", P.classic.title, '<div class="classic"><div class="classic-text">' + P.classic.text.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" +
        '<aside class="panel crit"><div class="panel-title">Eleştiri ve yeniden değerlendirme</div>' + P.classic.critique.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</aside></div>" +
        (P.classic.exps && P.classic.exps.length ? expMini(P.classic.exps, t.id) : ""), "Klasik vaka ve deney");
    }
    addNav("biyoloji", "Biyoloji ve eleştiri");
    html += sec("biyoloji", "Biyolojik bakış ve eleştiriler", '<div class="td-cols"><section class="panel bio"><div class="panel-title">Biyolojik bakış açısı</div>' + t.bio.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section>" +
      '<section class="panel crit"><div class="panel-title">Eleştiriler ve sınırlılıklar</div>' + t.crit.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section></div>");
    if (t.clinic) { addNav("klinik", "Klinik uygulama"); html += sec("klinik", "Klinik uygulama", '<section class="panel clinic-p"><p>' + esc(t.clinic) + "</p></section>"); }
    if (P && P.vignette) {
      var v = P.vignette;
      addNav("vinyet", "Klinik vinyet");
      html += sec("vinyet", "Klinik vinyet: " + v.title, '<div class="vignette"><section class="v-case"><div class="panel-title">Vaka</div><p>' + esc(v.case) + "</p></section>" +
        '<section class="v-classic" style="--c:' + f.color + '"><div class="panel-title">Kuramın formülasyonu</div><p>' + esc(v.classic) + "</p></section>" +
        '<section class="v-modern"><div class="panel-title">Güncel kanıta dayalı yaklaşım</div><p>' + esc(v.modern) + "</p></section></div>", "Eğitim amaçlı kurgusal vaka");
    }
    if (P && P.misconceptions) {
      addNav("yanlis", "Yanlış anlamalar");
      html += sec("yanlis", "Sık yapılan yanlış anlamalar", '<ul class="miscon">' + P.misconceptions.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul>");
    }
    if (P && P.measures) {
      addNav("olcum", "Ölçüm araçları");
      html += sec("olcum", "Kurama dayalı ölçüm ve değerlendirme araçları", '<dl class="measures">' + P.measures.map(function (m) { return "<div><dt>" + esc(m[0]) + "</dt><dd>" + esc(m[1]) + "</dd></div>"; }).join("") + "</dl>");
    }
    var tcases = A.views.vaka ? A.views.vaka.casesForTheory(t.id) : [];
    if (tcases.length) {
      addNav("vakalar", "Vakalarda");
      html += sec("vakalar", "Bu kuram vakalarda", '<div class="cf-lenses">' + tcases.map(function (c) {
        var l = c.lenses.filter(function (x) { return x[0] === t.id; })[0];
        return '<button type="button" class="cf-lens as-btn" data-case="' + c.id + '" style="--c:' + f.color + '"><div class="who">' + esc(c.ageLabel) + "</div><h4>" + esc(c.title) + "</h4><p>" + esc(l[1]) + '</p><span class="linkish">Vakayı aç →</span></button>';
      }).join("") + "</div>", tcases.length + " vaka · Vaka modu");
    }
    addNav("kanit", "Kanıtlar");
    html += sec("kanit", "Kanıtlar ve deneyler", expMini(related, t.id), related.length + " çalışma");
    if (t.primary && t.primary.length) { addNav("kaynak", "Temel kaynaklar"); html += sec("kaynak", "Temel kaynaklar", '<ul class="refs primary">' + t.primary.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>"); }

    var por = portraits(t);
    var savedBm = A.bookmarks && A.bookmarks.has("theory:" + t.id);
    $("theoryDetail").innerHTML = select +
      '<header class="td-head' + (por ? " has-por" : "") + '" style="--c:' + f.color + '"><div class="td-main"><div class="tags"><span class="tag fam-tag" style="--c:' + f.color + '">' + U.famIcon(f.id) + esc(f.name) + "</span>" +
      (t.rare ? '<span class="tag rare">Ders kitaplarında az yer alır</span>' : "") + '<span class="tag">' + esc(t.years) + "</span>" + (P ? '<span class="tag rare">Ayrıntılı profil</span>' : "") + (P && P.ek ? U.ekPill(P) : "") + "</div>" +
      "<h2>" + esc(t.name) + '</h2><p class="by">' + esc(t.who) + '</p><p class="core">' + esc(t.core) + "</p>" +
      '<div class="td-actions"><button type="button" class="btn" id="thSun">▶ Bu kuramı sun</button><button type="button" class="btn ghost" id="cmpAdd">Karşılaştırmaya ekle</button>' +
      '<button type="button" class="btn ghost bm-btn' + (savedBm ? " saved" : "") + '" data-bm-theory="' + t.id + '">' + (savedBm ? "★ Kaydedildi" : "☆ Kaydet") + '</button>' +
      presets.map(function (c) { return '<button type="button" class="btn ghost" data-preset="' + c.ids.join(",") + '">' + esc(c.ids.map(function (id) { return thById[id] ? thById[id].who.split(/ ve |;|,/)[0] : id; }).join(" ↔ ")) + "</button>"; }).join("") + "</div></div>" + por + "</header>" +
      '<nav class="td-nav" aria-label="Bu sayfada"><span>Bu sayfada</span>' + navItems.map(function (n) { return '<button type="button" data-jump="ts-' + n[0] + '">' + esc(n[1]) + "</button>"; }).join("") + "</nav>" +
      '<div class="td-facts"><div class="panel"><div class="panel-title">Gelişimin motoru</div><p>' + esc(t.engine) + '</p></div>' +
      '<div class="panel"><div class="panel-title">Yöntem</div><p>' + esc(t.method) + '</p></div>' +
      '<div class="panel"><div class="panel-title">Kanıt düzeyi ' + U.meter(t.ev) + "</div><p><b>" + esc(A.evidenceScale[t.ev]) + ".</b> " + esc(t.evNote) + "</p></div></div>" +
      (U.renderPlateFigure ? U.renderPlateFigure(U.plateForFamily(t.fam), true) : "") + html;
    if (A.bindScrollSpy) A.bindScrollSpy($("theoryDetail"));
  }

  /* Kuramcı portreleri */
  function licLink(p) { return p.licenseUrl ? '<a href="' + esc(p.licenseUrl) + '" target="_blank" rel="noopener">' + esc(p.license) + "</a>" : esc(p.license); }
  A.portraitLicense = licLink;
  function initials(name) {
    var w = name.replace(/\(.*?\)/g, "").split(/\s+/).filter(function (x) { return x && !/^[A-ZÇĞİÖŞÜ]\.$/.test(x); });
    if (!w.length) return "?";
    return (w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : "")).toLocaleUpperCase("tr");
  }
  function portraits(t) {
    var P = A.portraits;
    if (!P || !P.theories[t.id]) return "";
    var ppl = P.theories[t.id].map(function (k) { return P.people[k] && Object.assign({ key: k }, P.people[k]); }).filter(Boolean).slice(0, 4);
    if (!ppl.length) return "";
    var monoOnly = ppl.every(function (p) { return !p.img; });
    return '<div class="por-row n' + ppl.length + (monoOnly ? " mono-only" : "") + '">' + ppl.map(function (p) {
      var life = p.life ? " (" + esc(p.life) + ")" : "";
      if (p.img) {
        return '<figure class="por"><a class="por-frame" href="' + esc(p.page) + '" target="_blank" rel="noopener" aria-label="' + esc(p.name) + ' portresinin Wikimedia Commons sayfası"><img src="' + esc(p.img) + '" alt="' + esc(p.name + (p.year ? ", " + p.year : "")) + '" loading="lazy" width="' + (p.w || 240) + '" height="' + (p.h || 300) + '"></a>' +
          '<figcaption><b>' + esc(p.name) + "</b>" + life + "<span>" + esc([p.year, p.cc ? "Fotoğraf: " + p.author : p.author].filter(Boolean).join(" · ")) + "</span>" +
          '<span class="por-lic">' + licLink(p) + ' · <a href="' + esc(p.page) + '" target="_blank" rel="noopener">Wikimedia Commons</a>' +
          (p.cc ? ' · <abbr title="' + esc((p.note ? p.note + ". " : "") + "Kırpıldı, gri tonlamaya çevrildi ve küçültüldü.") + '">uyarlandı</abbr>' : "") + "</span></figcaption></figure>";
      }
      return '<figure class="por none"><div class="por-frame mono" aria-hidden="true"><span>' + esc(initials(p.name)) + "</span></div>" +
        '<figcaption><b>' + esc(p.name) + "</b>" + life + '<span class="por-lic">Uygun açık lisanslı portre yok</span></figcaption></figure>';
    }).join("") + "</div>";
  }
  A.portraitsHtml = portraits;
  var pendingStage = null;
  function focusStage(i) {
    if (i == null || isNaN(i)) { window.scrollTo(0, 0); return; }
    var el = $("st-" + state.theory + "-" + i);
    if (!el) return;
    el.classList.add("hl");
    el.scrollIntoView({ block: "start" });
    setTimeout(function () { el.classList.remove("hl"); }, 2400);
  }
  $("theoryIndex").addEventListener("input", function (e) {
    if (e.target.id === "tiSearch") { state.tiQ = e.target.value; $("tiList").innerHTML = buildTheoryListHtml(); }
  });
  $("theoryIndex").addEventListener("click", function (e) {
    var tf = e.target.closest("[data-tf]");
    if (tf) { state.tiFilter = tf.dataset.tf; renderTheoryIndex(); return; }
    var b = e.target.closest("[data-theory]");
    if (b) { state.theory = b.dataset.theory; save(); renderTheoryIndex(); renderTheoryDetail(); window.scrollTo(0, 0); }
  });
  $("theoryDetail").addEventListener("change", function (e) {
    if (e.target.id === "theorySelect") { state.theory = e.target.value; save(); renderTheoryIndex(); renderTheoryDetail(); }
  });
  $("theoryDetail").addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-bm-theory]"))) {
      if (A.bookmarks) {
        var tid = t.dataset.bmTheory, th = thById[tid];
        var on = A.bookmarks.toggle("theory:" + tid, "Kuram", th ? th.name : tid, th ? th.who : "");
        t.classList.toggle("saved", on);
        t.textContent = on ? "★ Kaydedildi" : "☆ Kaydet";
      }
      return;
    }
    if ((t = e.target.closest("[data-jump]"))) { var el = $(t.dataset.jump); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if ((t = e.target.closest("[data-goage]"))) { state.age = t.dataset.goage; save(); location.hash = "yas"; }
    else if ((t = e.target.closest("#thSun"))) A.deck.open({ type: "theory", id: state.theory });
    else if ((t = e.target.closest("#cmpAdd"))) {
      var c = state.compare.filter(function (id) { return id !== state.theory; });
      c.unshift(state.theory); state.compare = c.slice(0, 3); save(); location.hash = "karsilastir";
    }
    else if ((t = e.target.closest("[data-preset]"))) nav.compare(t.dataset.preset.split(","));
    else if ((t = e.target.closest("[data-case]"))) nav["case"](t.dataset.case);
    else if ((t = e.target.closest(".seg"))) focusStage(+t.dataset.stage);
    else if ((t = e.target.closest("[data-exp]"))) nav.exp(t.dataset.exp);
  });

  /* ---------- KARŞILAŞTIRMALI ÇİZELGE ---------- */
  function bars(items, extra) {
    var rows = U.pack(items);
    var h = 100 / rows;
    return {
      rows: rows, html: items.map(function (it) {
        var l = U.xPos(it.from) * 100, w = Math.max((U.xPos(it.to) - U.xPos(it.from)) * 100, 0.6);
        return '<button type="button" class="ch-bar" ' + extra(it) + ' style="left:calc(' + l + "% + 1px);width:calc(" + w + "% - 2px);top:calc(" + (it._row * h) + "% + 4px);height:calc(" + h + '% - 8px);bottom:auto"><span>' + esc(it.label) + "</span></button>";
      }).join("")
    };
  }
  function lane(cls, labelHtml, items, extra, color) {
    var b = bars(items, extra);
    return labelHtml + '<div class="ch-lane ' + cls + '" style="--c:' + color + ";min-height:" + (10 + b.rows * 34) + 'px">' + b.html + "</div>";
  }
  function renderChart() {
    var q = fold(state.chartQ);
    var cols = A.ages.map(function (a) {
      return '<button type="button" class="ch-col" data-age="' + a.id + '"><b>' + esc(a.range) + "</b><span>" + esc(a.name) + "</span></button>";
    }).join("");
    var html = '<div class="ch-corner">Kuram / yaş</div><div class="ch-cols" style="grid-template-columns:repeat(' + NB + ',1fr)">' + cols + "</div>";
    html += '<div class="ch-group" style="--c:var(--f-neu)">Nörobiyolojik gelişim</div>';
    A.neuroTracks.forEach(function (tr) {
      var items = tr.bars.map(function (b) { return { from: b.from, to: b.to, label: b.label }; });
      html += lane("neuro-lane", '<div class="ch-label"><span class="nm">' + esc(tr.name) + '</span><span class="sb">' + esc(tr.sub) + "</span></div>", items, function (it) {
        return 'data-goage="' + U.bandOf(Math.max(it.from, -0.5)).id + '" data-tip="' + esc(it.label) + '" data-tip2="' + esc(U.fmtRange(it.from, it.to)) + '"';
      }, "var(--f-neu)");
    });
    var shownCount = 0;
    A.families.forEach(function (f) {
      var ts = visibleTheories().filter(function (t) {
        if (t.fam !== f.id) return false;
        if (!q) return true;
        var hay = fold(t.who + " " + t.name + " " + t.stages.map(function (s) { return s.name + " " + s.task; }).join(" "));
        return hay.indexOf(q) > -1;
      });
      if (!ts.length) return;
      shownCount += ts.length;
      html += '<div class="ch-group" style="--c:' + f.color + '">' + U.famIcon(f.id) + esc(f.name) + "</div>";
      ts.forEach(function (t) {
        var items = t.stages.map(function (s, i) { return { from: s.from, to: s.to, label: s.name, i: i, s: s }; });
        html += lane("", '<button type="button" class="ch-label" data-theory="' + t.id + '"><span class="nm">' + esc(t.who) + (t.rare ? ' <span class="rare-dot">◆</span>' : "") + '</span><span class="sb">' + esc(t.name) + "</span></button>", items, function (it) {
          return 'data-theory="' + t.id + '" data-stage="' + it.i + '" data-tip="' + esc(it.s.name) + '" data-tip2="' + esc(U.fmtRange(it.from, it.to) + " · " + t.who) + '" data-tip3="' + esc(it.s.task) + '"';
        }, f.color);
      });
    });
    var cc = $("chartCount");
    if (cc) cc.textContent = shownCount + " / " + visibleTheories().length + " kuram gösteriliyor";
    var chart = $("chart");
    var band = A.ages.find(function (a) { return a.id === state.age; }) || A.ages[0];
    var nowX = U.xPos(U.bandAge(band)) * 100;
    html += '<div class="ch-over" aria-hidden="true"><div class="ch-now" style="left:' + nowX + '%"><span>' + esc(band.range) + '</span></div><div class="ch-hover" hidden><span></span></div></div>';
    chart.innerHTML = html;
    chart.style.setProperty("--gridlines", "repeating-linear-gradient(to right, transparent 0, transparent calc(100% / " + NB + " - 1px), var(--line) calc(100% / " + NB + " - 1px), var(--line) calc(100% / " + NB + "))");
  }
  if ($("chartSearch")) {
    $("chartSearch").addEventListener("input", function (e) { state.chartQ = e.target.value; renderChart(); });
  }
  $("chart").addEventListener("mousemove", function (e) {
    var over = $("chart").querySelector(".ch-over"); if (!over) return;
    var r = over.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    var hv = over.querySelector(".ch-hover");
    if (x < 0 || x > 1) { hv.hidden = true; return; }
    hv.hidden = false; hv.style.left = (x * 100) + "%";
    var age = U.ageAt(x);
    hv.firstChild.textContent = U.fmtAge(age < 0 ? -0.3 : age);
  });
  $("chart").addEventListener("mouseleave", function () { var hv = $("chart").querySelector(".ch-hover"); if (hv) hv.hidden = true; });
  $("chart").addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    hideTip();
    if (t.dataset.theory) nav.theory(t.dataset.theory, t.dataset.stage != null ? +t.dataset.stage : null);
    else if (t.dataset.age || t.dataset.goage) { state.age = t.dataset.age || t.dataset.goage; save(); location.hash = "yas"; }
  });

  /* ---------- ipucu balonu ---------- */
  var tip = $("tip");
  var isTouchOnly = window.matchMedia && window.matchMedia("(hover: none)").matches;
  function showTip(el, x, y) {
    if (isTouchOnly) return;
    tip.innerHTML = "<b>" + esc(el.dataset.tip) + "</b><i>" + esc(el.dataset.tip2 || "") + "</i>" + (el.dataset.tip3 ? "<div>" + esc(el.dataset.tip3) + "</div>" : "");
    tip.hidden = false;
    var r = tip.getBoundingClientRect();
    var left = Math.min(x + 14, window.innerWidth - r.width - 12);
    var top = y + 16 + r.height > window.innerHeight ? y - r.height - 12 : y + 16;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { tip.hidden = true; }
  A.hideTip = hideTip;
  document.addEventListener("mouseover", function (e) {
    var el = e.target.closest && e.target.closest("[data-tip]");
    if (el) showTip(el, e.clientX, e.clientY); else hideTip();
  });
  document.addEventListener("mousemove", function (e) {
    if (tip.hidden) return;
    var el = e.target.closest && e.target.closest("[data-tip]");
    if (el) showTip(el, e.clientX, e.clientY);
  });
  document.addEventListener("focusin", function (e) {
    var el = e.target.closest && e.target.closest("[data-tip]");
    if (el) { var r = el.getBoundingClientRect(); showTip(el, r.left, r.bottom - 8); } else hideTip();
  });
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- DENEYLER ---------- */
  function renderExpControls() {
    var opts = [[0, "Tümü"], [1, A.status[1].label], [2, A.status[2].label], [3, A.status[3].label]];
    $("expStatus").innerHTML = opts.map(function (o) {
      return '<button type="button" data-st="' + o[0] + '" aria-pressed="' + (state.expStatus === o[0] && !state.expKind) + '">' + esc(o[1]) + "</button>";
    }).join("") + '<button type="button" data-kind="mudahale" aria-pressed="' + (state.expKind === "mudahale") + '">Müdahale çalışmaları</button>' +
      '<button type="button" data-kind="ek" aria-pressed="' + (state.expKind === "ek") + '">Ek 2026</button>';
    $("statusLegend").innerHTML = [1, 2, 3].map(function (s) { return "<span>" + U.statusPill(s) + esc(A.status[s].desc) + "</span>"; }).join("") +
      '<span><span class="status sk">Müdahale</span>Kurama dayalı tedavi ya da önleme çalışması</span>' +
      '<span>' + U.ekPill({ ek: true }) + "Uyarlamada eklenen 2016-2026 çalışmaları (Usta, 2026)</span>";
    if ($("expSort")) $("expSort").value = state.expSort;
  }
  function chip(id, neg) {
    var t = thById[id];
    if (!t) return "";
    return '<button type="button" class="th-chip' + (neg ? " neg" : "") + '" data-theory="' + id + '" style="--c:' + U.famColor(t.fam) + '">' + esc(t.who.split(/ ve |;|,/)[0]) + "</button>";
  }
  A.theoryChip = chip;
  function renderExps() {
    var q = fold(state.expQ);
    var allFams = A.families.every(function (f) { return state.fams[f.id]; });
    var list = A.experiments.slice().filter(function (e) {
      if (state.expKind === "ek" ? !e.ek : (state.expKind && e.kind !== state.expKind)) return false;
      if (!state.expKind && state.expStatus && e.st !== state.expStatus) return false;
      if (!allFams) {
        var linked = e.sup.concat(e.ch).some(function (id) { return thById[id] && state.fams[thById[id].fam]; });
        if (!linked) return false;
      }
      if (q) {
        var hay = fold(e.title + " " + e.who + " " + e.method + " " + e.find + " " + e.note + " " + e.age);
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (state.expSort === "year-desc") list.sort(function (a, b) { return b.year - a.year; });
    else if (state.expSort === "status") list.sort(function (a, b) { return a.st - b.st || b.year - a.year; });
    else list.sort(function (a, b) { return a.year - b.year; });

    $("expCount").textContent = list.length + " çalışma gösteriliyor";
    $("expList").innerHTML = list.length ? list.map(function (e) {
      var refs = A.expRefs ? U.refLinks(A.expRefs[e.id]) : "";
      var savedBm = A.bookmarks && A.bookmarks.has("exp:" + e.id);
      return '<article class="exp" id="exp-' + e.id + '"><div class="top"><span class="yr">' + e.year + "</span>" + U.statusPill(e.st) + U.kindPill(e) + '<span class="tag">' + esc(e.age) + "</span></div>" +
        "<h4>" + esc(e.title) + '</h4><p class="who">' + esc(e.who) + "</p>" +
        "<dl><dt>Yöntem</dt><dd>" + esc(e.method) + "</dd><dt>Bulgu</dt><dd>" + esc(e.find) + "</dd></dl>" +
        (e.sup.length ? '<div class="rel"><span class="lbl">Destekler</span>' + e.sup.map(function (id) { return chip(id); }).join("") + "</div>" : "") +
        (e.ch.length ? '<div class="rel"><span class="lbl">Sorgular</span>' + e.ch.map(function (id) { return chip(id, true); }).join("") + "</div>" : "") +
        (e.note ? '<p class="note">' + esc(e.note) + "</p>" : "") +
        '<div class="exp-foot-act"><button type="button" class="btn ghost btn-xs" data-copy-exp="' + e.id + '">Atıfı Kopyala</button>' +
        '<button type="button" class="btn ghost btn-xs bm-btn' + (savedBm ? " saved" : "") + '" data-bm-exp="' + e.id + '">' + (savedBm ? "★ Kaydedildi" : "☆ Kaydet") + '</button></div>' +
        (refs ? '<details class="exp-refs"><summary>Kaynaklar</summary>' + refs + "</details>" : "") + "</article>";
    }).join("") : '<p class="empty">Bu ölçütlere uyan çalışma yok. Aramayı ya da filtreyi değiştirin.</p>';
  }
  $("expStatus").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.kind) { state.expKind = state.expKind === b.dataset.kind ? "" : b.dataset.kind; state.expStatus = 0; }
    else { state.expStatus = +b.dataset.st; state.expKind = ""; }
    renderExpControls(); renderExps();
  });
  $("expSearch").addEventListener("input", function (e) { state.expQ = e.target.value.trim(); renderExps(); });
  if ($("expSort")) {
    $("expSort").addEventListener("change", function (e) { state.expSort = e.target.value; renderExps(); });
  }
  $("expList").addEventListener("click", function (e) {
    var cp = e.target.closest("[data-copy-exp]");
    if (cp) {
      var ex = expById[cp.dataset.copyExp];
      if (ex) {
        var rKeys = (A.expRefs && A.expRefs[ex.id]) || [];
        var rText = rKeys.map(function (k) { return A.refs && A.refs[k] ? A.refs[k].apa + (A.refs[k].doi ? " https://doi.org/" + A.refs[k].doi : "") : ""; }).filter(Boolean).join("\n");
        var txt = ex.title + " (" + ex.year + ") — " + ex.who + "\nBulgu: " + ex.find + (rText ? "\nKaynak:\n" + rText : "");
        copyText(txt, "Çalışma özeti ve atıfı panoya kopyalandı.");
      }
      return;
    }
    var bm = e.target.closest("[data-bm-exp]");
    if (bm && A.bookmarks) {
      var ex2 = expById[bm.dataset.bmExp];
      if (ex2) {
        var on = A.bookmarks.toggle("exp:" + ex2.id, "Çalışma", ex2.title, ex2.who + " · " + ex2.year);
        bm.classList.toggle("saved", on);
        bm.textContent = on ? "★ Kaydedildi" : "☆ Kaydet";
      }
      return;
    }
    var b = e.target.closest("[data-theory]");
    if (b) nav.theory(b.dataset.theory, null);
  });
  var pendingExp = null;
  function flashExp(id) {
    var el = $("exp-" + id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 2400);
  }

  /* ---------- gezinme ---------- */
  var nav = A.nav = {
    theory: function (id, stageIdx) {
      state.theory = id; save();
      if (location.hash !== "#kuram") { pendingStage = stageIdx; location.hash = "kuram"; }
      else { renderTheoryIndex(); renderTheoryDetail(); focusStage(stageIdx); }
    },
    exp: function (id) {
      state.expStatus = 0; state.expKind = ""; state.expQ = ""; $("expSearch").value = "";
      var e = expById[id];
      if (e) {
        var linked = e.sup.concat(e.ch).some(function (tid) { return thById[tid] && state.fams[thById[tid].fam]; });
        if (!linked) { A.families.forEach(function (f) { state.fams[f.id] = true; }); renderFamilies(); }
      }
      if (location.hash !== "#deneyler") { pendingExp = id; location.hash = "deneyler"; }
      else { renderExpControls(); renderExps(); flashExp(id); }
    },
    age: function (id) { state.age = id; save(); location.hash = "yas"; },
    brain: function (age, region) {
      state.brainAge = age; if (region) state.brainRegion = region; save();
      if (location.hash !== "#beyin") location.hash = "beyin"; else renderCurrent();
    },
    "case": function (id) { if (A.views.vaka) A.views.vaka.go(id); },
    compare: function (ids) {
      state.compare = ids.filter(function (id) { return thById[id]; }).slice(0, 3); save();
      if (location.hash !== "#karsilastir") location.hash = "karsilastir"; else renderCurrent();
    }
  };

  /* ---------- yönlendirme ---------- */
  var VIEWS = ["kapak", "yas", "kuram", "karsilastir", "vaka", "beyin", "cizelge", "deneyler", "calis", "ders", "kaynakca"];
  function renderCurrent() {
    var v = state.view;
    if (v === "yas") { renderAgeStrip(); renderExactAgeBar(); renderAgeDetail(); }
    else if (v === "kuram") { renderTheoryIndex(); renderTheoryDetail(); }
    else if (v === "cizelge") renderChart();
    else if (v === "deneyler") { renderExpControls(); renderExps(); }
    else if (A.views[v]) A.views[v].render();
  }
  A.renderCurrent = renderCurrent;
  function route() {
    var h = location.hash.replace("#", "");
    state.view = VIEWS.indexOf(h) > -1 ? h : "kapak";
    document.body.setAttribute("data-view", state.view);
    VIEWS.forEach(function (v) { var el = $("view-" + v); if (el) el.hidden = v !== state.view; });
    document.querySelectorAll(".tab").forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.view === state.view)); });
    if (A.tabIntoView) A.tabIntoView();
    if (A.syncTabbarHeight) A.syncTabbarHeight();
    hideTip();
    renderCurrent();
    if (state.view === "kuram" && pendingStage !== null) { var s = pendingStage; pendingStage = null; focusStage(s); }
    else if (state.view === "deneyler" && pendingExp) { var id = pendingExp; pendingExp = null; flashExp(id); }
    else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  renderStats();
  renderFamilies();
  route();
})();

/* 12 Aralık 2026 lansmanına dek GitHub Pages üzerinde ← Rehberler bağlantısını GitHub giriş vitrinine yönlendir */
(function(){if(typeof location==="undefined"||!location.hostname.endsWith("github.io"))return;if(Date.now()>=Date.parse("2026-12-12T00:00:00+03:00"))return;var fn=function(){document.querySelectorAll('a[href*="miracbarisusta.com/rehberler"]').forEach(function(a){a.href="https://github.com/hypothermia15#rehberler";});};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn);else fn();})();
