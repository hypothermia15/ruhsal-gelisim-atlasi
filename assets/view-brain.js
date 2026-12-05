/* Beyin gelişimi haritası: Gray's Anatomy (1918) çizimleri üzerinde renklenen bölgeler, yaş kaydırıcısı,
   bölge ayrıntısı ve çoklu bölge olgunlaşma eğrisi karşılaştırıcısı (2026-r2). */
(function () {
  "use strict";
  var A = window.ATLAS, U = A.U, esc = U.esc, B = A.brain;
  var rById = {};
  B.regions.forEach(function (r) { rById[r.id] = r; });
  var OUTSIDE = { cerebellum: true, brainstem: true };
  var uid = 0;

  var CMP_COLORS = ["var(--f-neu)", "var(--f-gps)", "var(--f-bag)", "var(--f-psa)"];
  var CMP_PRESETS = [
    { id: "dual", label: "Ergenlik makası (dlPFC · Amigdala · Striatum)", ids: ["dlpfc", "amygdala", "striatum"], note: "Casey ve Steinberg'in çift-sistem modeli: ödül/duygu devreleri (amigdala ve ventral striatum) ergenlikte hızla yükselirken yürütücü denetim (dlPFC) 20'li yaşların ortasına dek olgunlaşmayı sürdürür." },
    { id: "b2f", label: "Arkadan öne olgunlaşma (Görsel · Motor · dlPFC)", ids: ["occipital", "motor", "dlpfc"], note: "Gogtay ve ark. (2004): birincil duyusal ve motor korteks erken olgunlaşırken üst düzey assosiasyon ve prefrontal alanlar en geç olgunlaşır." },
    { id: "soc", label: "Sosyal biliş & zihinselleştirme (TPJ · mPFC · Amigdala)", ids: ["tpj", "mpfc", "amygdala"], note: "Zihin kuramı (TPJ) ve öz-referanslı sosyal değerlendirme (mPFC) ağı çocukluktan genç yetişkinliğe kademeli incelir." },
    { id: "lang", label: "Dil & bellek devresi (İşitsel · Broca · Hipokampus)", ids: ["auditory", "broca", "hippocampus"], note: "Birincil işitsel korteks bebeklikte hızla öne geçerken konuşma üretimi (Broca) ve bağlamsal bellek (hipokampus) erken çocuklukta sıçrar." }
  ];
  var cmpIds = ["dlpfc", "amygdala", "striatum"];

  function fillFor(m) { return "color-mix(in oklab, var(--ramp-hi) " + Math.round(4 + 86 * m) + "%, var(--ramp-lo))"; }
  function centroid(sh) {
    if (sh.ellipse) return [sh.ellipse[0], sh.ellipse[1]];
    if (sh.poly) {
      var pts = sh.poly.split(" ").map(function (p) { return p.split(",").map(Number); });
      var x = 0, y = 0; pts.forEach(function (p) { x += p[0]; y += p[1]; });
      return [x / pts.length, y / pts.length];
    }
    var nums = sh.path.match(/-?\d+(\.\d+)?/g).map(Number), sx = 0, sy = 0, n = 0;
    for (var i = 0; i + 1 < nums.length; i += 2) { sx += nums[i]; sy += nums[i + 1]; n++; }
    return [sx / n, sy / n];
  }
  function shape(r, sh, age, opts) {
    var m = U.maturity(r, age);
    var cls = "br" + (r.deep ? " deep" : "") + (opts.sel === r.id ? " sel" : "");
    var attrs = ' class="' + cls + '" style="fill:' + fillFor(m) + '"';
    if (opts.interactive) attrs += ' data-region="' + r.id + '" tabindex="0" role="button" aria-label="' + esc(r.name) + '" data-tip="' + esc(r.name) + '" data-tip2="Olgunlaşma endeksi: ' + Math.round(m * 100) + ' / 100"';
    if (sh.poly) return '<polygon points="' + sh.poly + '"' + attrs + "/>";
    if (sh.ellipse) return '<ellipse cx="' + sh.ellipse[0] + '" cy="' + sh.ellipse[1] + '" rx="' + sh.ellipse[2] + '" ry="' + sh.ellipse[3] + '"' + attrs + "/>";
    return '<path d="' + sh.path + '"' + attrs + "/>";
  }
  function svg(v, age, opts) {
    var id = "bp" + (++uid), P = B.plates[v];
    var outside = "", cortex = "", deep = "", label = "";
    B.regions.forEach(function (r) {
      r.shapes.forEach(function (sh) {
        if (sh.v !== v) return;
        if (OUTSIDE[r.id]) outside += shape(r, sh, age, opts);
        else if (r.deep) deep += shape(r, sh, age, opts);
        else cortex += shape(r, sh, age, opts);
        if (opts.labels && opts.sel === r.id && !label) {
          var c = centroid(sh);
          label = '<text x="' + c[0].toFixed(0) + '" y="' + (c[1] + (r.deep ? -14 : 5)).toFixed(0) + '" class="bl">' + esc(r.short) + "</text>";
        }
      });
    });
    var extra = P.extra.map(function (d) { return '<path d="' + d + '" class="b-ink"/>'; }).join("");
    return '<svg viewBox="0 0 ' + P.w + " " + P.vh + '" class="brain-svg plate-' + v + '" role="img" aria-label="' + (v === "lat" ? "Sol hemisferin yan yüzü" : "Sol hemisferin orta hat yüzü") + '">' +
      '<defs><clipPath id="c' + id + '"><polygon points="' + P.sil + '"/></clipPath>' +
      '<mask id="m' + id + '"><rect width="' + P.w + '" height="' + P.vh + '" fill="#fff"/><polygon points="' + P.sil + '" fill="#000"/></mask></defs>' +
      '<polygon points="' + P.sil + '" class="b-base"/>' +
      (outside ? '<g mask="url(#m' + id + ')">' + outside + '<g class="b-inkg">' + extra + "</g></g>" : "") +
      '<g clip-path="url(#c' + id + ')">' + cortex + "</g>" +
      '<image href="' + P.src + '" width="' + P.w + '" height="' + P.h + '" class="plate" preserveAspectRatio="none"/>' +
      deep + label + "</svg>";
  }
  function mini(age) {
    return '<span class="mini-brains">' + svg("lat", age, {}) + svg("med", age, {}) + "</span>";
  }
  function phase(r, age) {
    var m = U.maturity(r, age);
    if (U.maturitySlope(r, age) < -1e-4) return "Yaşa bağlı incelme";
    if (m < 0.3) return "Hızlı büyüme, sinaptogenez";
    if (m < 0.9) return "Budama ve miyelinizasyonla olgunlaşma";
    return "Olgun; plastisite sürer";
  }
  function spark(r, age) {
    var W = 320, H = 86, pts = [];
    for (var i = 0; i <= 120; i++) {
      var x = i / 120, a = U.ageAt(x);
      pts.push((x * W).toFixed(1) + "," + (H - 6 - U.maturity(r, a) * (H - 14)).toFixed(1));
    }
    var cx = U.xPos(age) * W, cy = H - 6 - U.maturity(r, age) * (H - 14);
    var ticks = [0, 1, 6, 18, 65].map(function (y) {
      var x = U.xPos(y) * W;
      return '<line x1="' + x + '" x2="' + x + '" y1="4" y2="' + (H - 6) + '" class="sp-grid"/><text x="' + x + '" y="' + (H + 8) + '" class="sp-t">' + (y === 0 ? "Doğum" : y) + "</text>";
    }).join("");
    return '<svg viewBox="0 0 ' + W + " " + (H + 12) + '" class="spark" role="img" aria-label="Olgunlaşma eğrisi">' + ticks +
      '<polygon points="0,' + (H - 6) + " " + pts.join(" ") + " " + W + "," + (H - 6) + '" class="sp-area"/>' +
      '<polyline points="' + pts.join(" ") + '" class="sp-line"/>' +
      '<line x1="' + cx + '" x2="' + cx + '" y1="4" y2="' + (H - 6) + '" class="sp-now"/><circle cx="' + cx + '" cy="' + cy + '" r="4.5" class="sp-dot"/></svg>';
  }

  /* Çoklu bölge olgunlaşma eğrisi SVG */
  function multiCurveSvg(ids, age) {
    var W = 760, H = 190, L = 34, R = 14, T = 14, BT = 26;
    var plotW = W - L - R, plotH = H - T - BT;
    var hGrid = [0, 0.25, 0.5, 0.75, 1].map(function (v) {
      var y = T + (1 - v) * plotH;
      return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="bc-grid"/>' +
        '<text x="' + (L - 6) + '" y="' + (y + 3.5).toFixed(1) + '" class="bc-y">' + Math.round(v * 100) + '</text>';
    }).join("");
    var xTicks = [[0, "Doğum"], [1, "1 y"], [3, "3 y"], [6, "6 y"], [12, "12 y"], [15, "15 y"], [18, "18 y"], [25, "25 y"], [40, "40 y"], [65, "65+"]].map(function (tk) {
      var x = L + U.xPos(tk[0]) * plotW;
      return '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + T + '" y2="' + (T + plotH) + '" class="bc-grid" opacity="0.5"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 6) + '" class="bc-axis">' + tk[1] + '</text>';
    }).join("");
    var curves = ids.map(function (rid, idx) {
      var reg = rById[rid];
      if (!reg) return "";
      var col = CMP_COLORS[idx % CMP_COLORS.length];
      var pts = [];
      for (var i = 0; i <= 140; i++) {
        var frac = i / 140, a = U.ageAt(frac);
        var px = L + frac * plotW, py = T + (1 - U.maturity(reg, a)) * plotH;
        pts.push(px.toFixed(1) + "," + py.toFixed(1));
      }
      var curX = L + U.xPos(age) * plotW;
      var curVal = U.maturity(reg, age);
      var curY = T + (1 - curVal) * plotH;
      return '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="' + curX.toFixed(1) + '" cy="' + curY.toFixed(1) + '" r="5" fill="' + col + '" stroke="var(--surface)" stroke-width="2"><title>' + esc(reg.name) + ": %" + Math.round(curVal * 100) + '</title></circle>';
    }).join("");
    var nowX = L + U.xPos(age) * plotW;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="brain-cmp-svg" role="img" aria-label="Çoklu beyin bölgesi olgunlaşma eğrisi">' +
      hGrid + xTicks +
      '<line x1="' + nowX.toFixed(1) + '" x2="' + nowX.toFixed(1) + '" y1="' + T + '" y2="' + (T + plotH) + '" class="bc-now"/>' +
      curves + '</svg>';
  }

  function renderBrainCompare(age) {
    var box = U.$("brainCmpPanel");
    if (!box) return;
    var activePreset = CMP_PRESETS.filter(function (p) {
      return p.ids.length === cmpIds.length && p.ids.every(function (id, i) { return cmpIds[i] === id; });
    })[0];
    var selId = A.state.brainRegion;
    var selInCmp = cmpIds.indexOf(selId) > -1;
    var selReg = rById[selId];
    box.innerHTML =
      '<div class="brain-cmp-head">' +
      '<div><div class="panel-title">Bölge Olgunlaşma Eğrilerini Karşılaştır (Gebelik → 65+ yaş)</div>' +
      '<p class="src-note" style="margin:0">' + esc(activePreset ? activePreset.note : "Yukarıdaki beyin çizimlerinden herhangi bir bölgeyi seçip bu grafiğe ekleyerek eş zamanlı olgunlaşma farklarını izleyin.") + '</p></div>' +
      '<button type="button" class="btn ' + (selInCmp ? "ghost" : "") + ' btn-xs" id="brainCmpToggleSel">' +
      (selInCmp ? "✓ " + esc(selReg ? selReg.short : "") + " grafikte" : "+ " + esc(selReg ? selReg.short : "Seçili bölge") + " ekle") + '</button></div>' +
      '<div class="brain-cmp-presets">' + CMP_PRESETS.map(function (p) {
        return '<button type="button" class="btn ghost btn-xs' + (activePreset === p ? " on" : "") + '" data-bpreset="' + p.id + '">' + esc(p.label) + '</button>';
      }).join("") + '</div>' +
      multiCurveSvg(cmpIds, age) +
      '<div class="brain-cmp-legend">' + cmpIds.map(function (rid, idx) {
        var reg = rById[rid];
        if (!reg) return "";
        var col = CMP_COLORS[idx % CMP_COLORS.length];
        var pct = Math.round(U.maturity(reg, age) * 100);
        return '<span class="bc-leg"><i style="background:' + col + '"></i><button type="button" class="linkish" data-region="' + rid + '" style="text-decoration:none;color:var(--ink)"><b>' + esc(reg.short || reg.name) + '</b>: %' + pct + '</button>' +
          (cmpIds.length > 1 ? '<button type="button" data-bc-rm="' + rid + '" aria-label="Grafikten çıkar">×</button>' : '') + '</span>';
      }).join("") + '</div>';
  }

  function sliderVal() { return Math.round(U.xPos(A.state.brainAge) * 1000); }
  function render() {
    var st = A.state;
    if (!rById[st.brainRegion]) st.brainRegion = "dlpfc";
    U.$("brainWrap").innerHTML =
      '<div class="brain-controls"><button type="button" class="btn" id="brainPlay" aria-pressed="false">▶ Yaşam boyu oynat</button>' +
      '<div class="brain-slider"><label for="brainAge" class="sr">Yaş</label><input type="range" id="brainAge" min="0" max="1000" step="1" value="' + sliderVal() + '">' +
      '<div class="brain-ticks">' + A.ages.map(function (a) { return '<button type="button" data-bage="' + a.id + '" style="left:' + (U.xPos(a.from) * 100) + '%">' + esc(a.range.split(" ")[0].replace("Gebelik", "G")) + "</button>"; }).join("") + "</div></div>" +
      '<output id="brainAgeOut" for="brainAge"></output></div>' +
      '<div class="brain-grid"><div class="brain-figs" id="brainFigs"></div><aside class="panel region-panel" id="regionPanel"></aside></div>' +
      '<section class="panel brain-cmp-panel" id="brainCmpPanel"></section>' +
      '<div class="brain-bottom"><section class="panel" id="brainNow"></section><section class="panel neuro" id="brainBand"></section></div>' +
      (U.renderPlateFigure ? U.renderPlateFigure(U.plateById("neuro"), true) : "") +
      '<p class="src-note">' + esc(B.note) + " " + esc(B.credit) + "</p>";
    update();
  }
  function update() {
    var st = A.state, age = st.brainAge, r = rById[st.brainRegion];
    var band = U.bandOf(age);
    U.$("brainAgeOut").textContent = U.fmtAge(age < 0 ? -0.3 : age) + " · " + band.name;
    U.$("brainFigs").innerHTML =
      "<figure>" + svg("lat", age, { interactive: true, labels: true, sel: st.brainRegion }) + "<figcaption><b>" + esc(B.plates.lat.fig) + ".</b> " + esc(B.plates.lat.caption) + "</figcaption></figure>" +
      "<figure>" + svg("med", age, { interactive: true, labels: true, sel: st.brainRegion }) + "<figcaption><b>" + esc(B.plates.med.fig) + ".</b> " + esc(B.plates.med.caption) + "</figcaption></figure>" +
      '<div class="ramp"><span>0</span><i></i><span>100</span><em>Şematik olgunlaşma endeksi</em></div>';
    var m = U.maturity(r, age);
    var near = 0.6 / U.NB;
    U.$("regionPanel").innerHTML =
      '<div class="panel-title">Seçili bölge</div><h3>' + esc(r.name) + "</h3>" +
      '<div class="mat"><span class="mat-bar"><i style="width:' + Math.round(m * 100) + '%"></i></span><b>' + Math.round(m * 100) + "</b><span>" + esc(phase(r, age)) + "</span></div>" +
      spark(r, age) +
      '<p class="rp-func">' + esc(r.func) + "</p>" +
      '<div class="panel-title">Gelişim zaman çizelgesi</div><ul class="clean rp-events">' + r.events.map(function (ev) {
        var on = Math.abs(U.xPos(ev[0]) - U.xPos(age)) < near;
        return '<li class="' + (on ? "on" : "") + '"><span class="when">' + esc(U.fmtAge(ev[0])) + "</span><span>" + esc(ev[1]) + "</span></li>";
      }).join("") + "</ul>" +
      '<div class="panel-title">İlgili kuramlar</div><div class="rel">' + r.theories.map(function (id) { return A.theoryChip(id); }).join("") + "</div>" +
      '<div class="panel-title">Klinik bağlantı</div><p class="rp-clin">' + esc(r.clinic) + "</p>" +
      '<div class="panel-title">İlgili çalışmalar</div>' + A.expMini(r.exps);
    renderBrainCompare(age);
    var rates = B.regions.map(function (x) {
      var sl = U.maturitySlope(x, age);
      return { r: x, rate: Math.abs(sl), dir: sl };
    }).filter(function (o) { return o.rate > 0.001; }).sort(function (a, b) { return b.rate - a.rate; }).slice(0, 5);
    var maxR = rates.length ? rates[0].rate : 1;
    U.$("brainNow").innerHTML = '<div class="panel-title">Bu yaşta en hızlı değişen bölgeler</div>' +
      (rates.length ? '<ul class="clean rates">' + rates.map(function (o) {
        return '<li><button type="button" class="linkish" data-region="' + o.r.id + '">' + esc(o.r.name) + '</button><span class="rate-bar"><i style="width:' + Math.round(o.rate / maxR * 100) + '%"></i></span><span class="dir">' + (o.dir >= 0 ? "olgunlaşıyor" : "inceliyor") + "</span></li>";
      }).join("") + "</ul>" : '<p class="empty">Bu yaşta şematik modelde belirgin hızlı değişim yok; bölgeler görece durağan.</p>');
    U.$("brainBand").innerHTML = '<div class="panel-title">' + esc(band.range) + " · " + esc(band.name) + '</div><ul class="clean">' + band.neuro.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + '</ul><button type="button" class="linkish" data-goage="' + band.id + '">Bu yaşın tüm ayrıntısı →</button>';
    var s = U.$("brainAge"); if (s && document.activeElement !== s) s.value = sliderVal();
  }

  var playing = null;
  function stop() {
    if (playing) cancelAnimationFrame(playing);
    playing = null;
    var b = U.$("brainPlay"); if (b) { b.textContent = "▶ Yaşam boyu oynat"; b.setAttribute("aria-pressed", "false"); }
    A.save();
  }
  function play() {
    var b = U.$("brainPlay");
    b.textContent = "❚❚ Durdur"; b.setAttribute("aria-pressed", "true");
    var x0 = U.xPos(A.state.brainAge); if (x0 > 0.98) x0 = 0;
    var t0 = null, DUR = 16000 * (1 - x0);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var x = x0 + (1 - x0) * Math.min(1, (ts - t0) / Math.max(DUR, 1));
      A.state.brainAge = U.ageAt(x);
      update();
      if (x < 1 && U.$("brainPlay")) playing = requestAnimationFrame(step); else stop();
    }
    playing = requestAnimationFrame(step);
  }

  var view = document.getElementById("view-beyin");
  view.addEventListener("input", function (e) {
    if (e.target.id !== "brainAge") return;
    stop();
    A.state.brainAge = U.ageAt(+e.target.value / 1000);
    update();
  });
  view.addEventListener("change", function (e) { if (e.target.id === "brainAge") A.save(); });
  function pick(id) { A.state.brainRegion = id; A.save(); update(); }
  view.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("#brainPlay"))) { if (playing) stop(); else play(); }
    else if ((t = e.target.closest("[data-bpreset]"))) {
      var p = CMP_PRESETS.filter(function (x) { return x.id === t.dataset.bpreset; })[0];
      if (p) { cmpIds = p.ids.slice(); renderBrainCompare(A.state.brainAge); }
    }
    else if ((t = e.target.closest("#brainCmpToggleSel"))) {
      var rid = A.state.brainRegion;
      var ix = cmpIds.indexOf(rid);
      if (ix > -1) { if (cmpIds.length > 1) cmpIds.splice(ix, 1); }
      else {
        if (cmpIds.length >= 4) cmpIds.shift();
        cmpIds.push(rid);
      }
      renderBrainCompare(A.state.brainAge);
    }
    else if ((t = e.target.closest("[data-bc-rm]"))) {
      var rx = cmpIds.indexOf(t.dataset.bcRm);
      if (rx > -1 && cmpIds.length > 1) { cmpIds.splice(rx, 1); renderBrainCompare(A.state.brainAge); }
    }
    else if ((t = e.target.closest("[data-bage]"))) { stop(); var b = A.ages.find(function (a) { return a.id === t.dataset.bage; }); A.state.brainAge = U.bandAge(b); A.save(); update(); }
    else if ((t = e.target.closest("[data-region]"))) pick(t.dataset.region);
    else if ((t = e.target.closest("[data-goage]"))) { stop(); A.nav.age(t.dataset.goage); }
    else if ((t = e.target.closest(".th-chip"))) { stop(); A.nav.theory(t.dataset.theory, null); }
    else if ((t = e.target.closest("[data-exp]"))) { stop(); A.nav.exp(t.dataset.exp); }
  });
  view.addEventListener("keydown", function (e) {
    var t = e.target.closest && e.target.closest("[data-region]");
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(t.dataset.region); }
  });
  window.addEventListener("hashchange", function () { if (location.hash !== "#beyin") stop(); });

  A.views.beyin = { render: render, mini: mini };
})();
