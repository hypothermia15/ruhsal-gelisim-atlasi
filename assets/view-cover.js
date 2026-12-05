/* Kapak: başlık sayfası, kuram ailelerinin yaşam boyu akış grafiği (streamgraph), içindekiler, özet.
   2026-r2: Akış grafiğinde okunaklı etiket yerleşimi, aile odaklama ve tıklanabilir aile göstergesi (Usta, 2026). */
(function () {
  "use strict";
  var A = window.ATLAS, U = A.U, esc = U.esc;
  var view = document.getElementById("view-kapak");
  var W = 1000, H = 300, TOP = 46, N = 260;
  var model = null;

  function compute() {
    var fams = A.families.map(function (f) { return f.id; });
    var rows = [];
    for (var i = 0; i <= N; i++) {
      var x = i / N, age = U.ageAt(x), row = {};
      fams.forEach(function (fid) {
        row[fid] = A.theories.filter(function (t) {
          return t.fam === fid && t.stages.some(function (s) { return s.from <= age && age < s.to; });
        }).length;
      });
      rows.push({ x: x, age: age, c: row });
    }
    var sm = rows.map(function (r, i) {
      var o = { x: r.x, age: r.age, c: {} };
      fams.forEach(function (fid) {
        var sum = 0, n = 0;
        for (var k = -3; k <= 3; k++) { var q = rows[i + k]; if (q) { sum += q.c[fid]; n++; } }
        o.c[fid] = sum / n;
      });
      return o;
    });
    var max = Math.max.apply(null, sm.map(function (r) { return fams.reduce(function (a, f) { return a + r.c[f]; }, 0); }));
    var k = (H - TOP - 40) / max, mid = TOP + (H - TOP - 30) / 2;
    var layers = fams.map(function () { return { top: [], bot: [] }; });
    sm.forEach(function (r) {
      var total = fams.reduce(function (a, f) { return a + r.c[f]; }, 0);
      var y = mid - total * k / 2;
      fams.forEach(function (f, j) {
        var h = r.c[f] * k;
        layers[j].top.push([r.x * W, y]); layers[j].bot.push([r.x * W, y + h]);
        y += h;
      });
    });
    var cortical = A.brain.regions.filter(function (r) { return !r.deep && r.id !== "brainstem" && r.id !== "cerebellum"; });
    var mat = sm.map(function (r) {
      var m = cortical.reduce(function (a, reg) { return a + U.maturity(reg, r.age); }, 0) / cortical.length;
      return [r.x * W, TOP - 8 - m * (TOP - 16)];
    });
    model = { fams: fams, rows: rows, sm: sm, layers: layers, k: k, mat: mat };
  }
  function pts(arr) { return arr.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }

  function streamSvg() {
    if (!model) compute();
    var defs = "", body = "", labels = "";
    model.fams.forEach(function (fid, j) {
      var f = U.famById[fid], L = model.layers[j];
      var d = "M " + pts(L.top).replace(/ /g, " L ") + " L " + pts(L.bot.slice().reverse()).replace(/ /g, " L ") + " Z";
      body += '<path d="' + d + '" class="stream" data-fam="' + fid + '" style="fill:' + f.color + '"/>';
      /* Kenardan yeterince uzak ve dikey olarak en geniş orta noktayı seç */
      var best = 0, bi = 0;
      L.top.forEach(function (p, i) {
        var h = L.bot[i][1] - p[1];
        if (h > best && i > 24 && i < N - 36) { best = h; bi = i; }
      });
      if (best > 18) {
        var lx = L.top[bi][0], ly = (L.top[bi][1] + L.bot[bi][1]) / 2 + 4;
        labels += '<text x="' + lx.toFixed(0) + '" y="' + ly.toFixed(0) + '" text-anchor="middle" class="stream-l" style="fill:' + f.color + '">' + esc(f.short) + "</text>";
      }
    });
    var ticks = [[-0.75, "Gebelik"], [0, "Doğum"], [1, "1"], [3, "3"], [6, "6"], [12, "12"], [18, "18"], [25, "25"], [40, "40"], [65, "65 yaş"]].map(function (t) {
      var x = Math.max(4, U.xPos(t[0]) * W);
      return '<line x1="' + x + '" x2="' + x + '" y1="' + TOP + '" y2="' + (H - 22) + '" class="tick-l"/><text x="' + x + '" y="' + (H - 6) + '" class="tick-t">' + t[1] + "</text>";
    }).join("");
    var mat = '<polyline points="' + pts(model.mat) + '" class="mat-line"/><text x="8" y="12" class="mat-t">Ortalama kortikal olgunlaşma (şematik)</text>';
    return '<svg viewBox="0 0 ' + W + " " + H + '" class="stream-svg" role="img" aria-label="Kuram ailelerinin yaşam boyu dağılımı"><defs>' + defs + "</defs>" + ticks + mat + body + labels + "</svg>";
  }

  function contents() {
    var items = [
      ["yas", "Yaş dönemleri", "Etkileşimli CDC 2022 basamakları, tam yaş kesiti, beyin ve psikopatoloji penceresi"],
      ["kuram", "Kuramlar", A.theories.length + " kuramın evreleri, kanıtı, eleştirisi ve klinik karşılığı"],
      ["karsilastir", "Karşılaştırma", "Kuramları aynı yaş satırlarında yan yana okuma"],
      ["vaka", "Vaka modu", (A.cases || []).length + " eğitim vakası: kuramların okuması, ayırıcı tanı, kanıta dayalı yaklaşım"],
      ["beyin", "Beyin haritası", "Gray's Anatomy çizimleri üzerinde bölge olgunlaşması ve çoklu eğri kıyası"],
      ["cizelge", "Çizelge", "Bütün kuramlar ve nörobiyolojik izler tek eksende, anlık süzme ile"],
      ["deneyler", "Deneyler", A.experiments.length + " çalışma, müdahale denemeleri, kanıt durumu ve kopyalanabilir atıflar"],
      ["calis", "Çalış", "Kendini sınama testleri, kavram kartları ve sınıf değerlendirme tablosu"],
      ["ders", "Ders ve sunum", "Hazır ders akışları, sunum modu, tartışma soruları"],
      ["kaynakca", "Kaynakça", "DOI ve PubMed ile doğrulanmış kaynaklar ve kısaltmalar"]
    ];
    return '<ol class="toc">' + items.map(function (it, i) {
      return '<li><a href="#' + it[0] + '"><span class="toc-n">' + U.roman(i + 1) + '</span><span class="toc-t">' + esc(it[1]) + '</span><span class="toc-d">' + esc(it[2]) + "</span></a></li>";
    }).join("") + "</ol>";
  }

  function portraitGallery() {
    var P = A.portraits;
    if (!P || !P.people || !P.theories) return { count: 0, html: "" };
    var seen = {}, list = [];
    A.theories.forEach(function (t) {
      var fam = U.famById[t.fam];
      (P.theories[t.id] || []).forEach(function (pk) {
        var p = P.people[pk];
        if (!p || !p.img || seen[pk]) return;
        seen[pk] = true;
        list.push({ key: pk, p: p, tid: t.id, tname: t.name, color: fam ? fam.color : "var(--accent)" });
      });
    });
    if (!list.length) return { count: 0, html: "" };
    var html = '<section class="cover-por-sec" aria-label="Açık lisanslı kuramcı portreleri">' +
      '<div class="section-h"><h3>Kuramcı Portreleri <span class="por-count-badge">' + list.length + ' açık lisanslı portre</span></h3>' +
      '<span>Kuram ayrıntısını açmak için portreye tıklayın · Wikimedia Commons</span></div>' +
      '<div class="cover-por-grid">' + list.map(function (it) {
        return '<button type="button" class="cover-por-card" data-cover-theory="' + esc(it.tid) + '" style="--c:' + it.color + '" title="' + esc(it.p.name + " — " + it.tname) + '">' +
          '<span class="cover-por-thumb"><img src="' + esc(it.p.img) + '" alt="' + esc(it.p.name) + '" loading="lazy" width="' + (it.p.w || 320) + '" height="' + (it.p.h || 400) + '"></span>' +
          '<span class="cover-por-meta"><b>' + esc(it.p.name) + '</b>' + (it.p.life ? '<small>' + esc(it.p.life) + '</small>' : '') + '</span></button>';
      }).join("") + '</div></section>';
    return { count: list.length, html: html };
  }

  function render() {
    var rare = A.theories.filter(function (t) { return t.rare; }).length;
    var cdcN = (A.cdc || []).reduce(function (n, c) { return n + c.sosyal.length + c.dil.length + c.bilis.length + c.motor.length; }, 0);
    var rct = A.experiments.filter(function (e) { return e.kind === "mudahale"; }).length;
    var por = portraitGallery();
    var heroStops = [
      ["a2", "Bebeklik"],
      ["a5", "Oyun"],
      ["a6", "Okul"],
      ["a9", "Ergenlik"],
      ["a12", "Yetişkinlik"]
    ];
    var ghHub = (location.hostname.endsWith("github.io") && Date.now() < Date.parse("2026-12-12T00:00:00+03:00")) ? "https://github.com/hypothermia15#rehberler" : "https://miracbarisusta.com/rehberler/";
    U.$("coverWrap").innerHTML =
      '<div class="cover-plate">' +
      '<div class="cover-top"><a class="mast-back" href="' + ghHub + '">← Rehberler</a><span>Psikiyatri ve çocuk psikiyatrisi için gelişim kaynağı</span><span>2026</span></div>' +
      '<div class="cover-hero">' +
        '<div class="cover-hero-copy">' +
          '<h1 class="cover-title"><span class="brand" role="img" aria-label="Ruhsal Gelişim Atlası"><span class="brand-mark"><img class="logo-light" src="assets/img/brand/amblem.svg" alt="" width="64" height="64" decoding="async"></span><span class="brand-words"><span class="brand-kicker">Ruhsal Gelişim</span><span class="brand-name">Atlası</span></span></span></h1>' +
          '<p class="cover-sub">Doğum öncesinden yaşlılığa: ' + A.theories.length + " kuram, " + U.NB + " yaş dönemi, " + por.count + " kuramcı portresi, beynin olgunlaşması ve klinik kanıt</p>" +
          '<p class="cover-byline">Özgün eser: <b>Dr. Mehmet Tekden</b> · Uyarlayan: <b>Doç. Dr. Miraç Barış Usta</b></p>' +
          '<div class="cover-pills" aria-label="Atlas özeti">' +
            '<span><b>' + A.theories.length + '</b> kuram</span>' +
            '<span><b>' + cdcN + '</b> CDC basamağı</span>' +
            '<span><b>' + por.count + '</b> portre</span>' +
            '<span><b>' + (A.cases || []).length + '</b> vaka</span>' +
          '</div>' +
          '<div class="cover-actions"><a class="btn" href="#yas">Yaşa göre keşfet</a><a class="btn ghost" href="#kuram">Kuramları incele</a><a class="btn ghost" href="#beyin">Beyin haritası</a><a class="btn ghost" href="#vaka">Vaka modu</a><a class="btn ghost" href="#ders">Ders ve sunum</a></div>' +
        '</div>' +
        '<figure class="cover-hero-media">' +
          '<div class="cover-hero-canvas">' +
            '<img src="assets/img/cover-hero.jpg?v=2026-r4" alt="Doğum öncesinden yaşlılığa ruhsal ve nörogelişimsel yaşam boyu gelişim panoraması" width="1600" height="900" decoding="async" fetchpriority="high">' +
            '<div class="cover-hero-stops" role="group" aria-label="Yaşam evresine doğrudan git">' +
              heroStops.map(function (st) {
                return '<button type="button" class="hero-stop" data-cover-band="' + st[0] + '">' + esc(st[1]) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          '<figcaption>Yaşam boyu gelişim yayı — gebelikten yaşlılığa bağlanma, oyun, yetkinlik, kimlik ve bilgelik sürekliliği.</figcaption>' +
        '</figure>' +
      '</div>' +
      '<div class="cover-stream-sec">' +
        '<div class="cover-stream-head"><span>Kuram ailelerinin yaşam boyu akışı</span><small>Bir şeridin üzerine gelin ya da bir yaşı açmak için grafiğe dokunun</small></div>' +
        '<figure class="cover-fig"><div class="stream-wrap" id="streamWrap">' + streamSvg() + '<div class="sweep" aria-hidden="true"></div><div class="guide" id="streamGuide" hidden><span></span></div></div>' +
        "<figcaption>Her şerit bir kuram ailesidir; kalınlığı, o yaşta kaç kuramın bir evre tanımladığını gösterir. Üstteki ince çizgi ortalama kortikal olgunlaşmadır.</figcaption></figure>" +
      '</div>' +
      "</div>" +
      '<section class="epoch-sec" aria-label="Yaşam boyu gelişim dönemleri">' +
      '<div class="section-h"><h3>Yaşam Boyu Beş Gelişim Evresi</h3><span>Dönem ayrıntısını ve CDC/beyin haritasını açmak için karta tıklayın</span></div>' +
      '<div class="epoch-gallery">' + U.EPOCHS.map(function (ep) {
        return '<button type="button" class="epoch-card" data-cover-band="' + ep.defaultBand + '">' +
          '<div class="epoch-media"><img src="' + esc(ep.img) + '" alt="' + esc(ep.alt) + '" loading="lazy" width="960" height="540"><span class="epoch-range">' + esc(ep.range) + '</span></div>' +
          '<div class="epoch-body"><h4>' + esc(ep.title) + '</h4><p>' + esc(ep.subtitle) + '</p></div></button>';
      }).join("") + '</div></section>' +
      '<section class="plates-sec" aria-label="Akademik bilimsel levhalar">' +
      '<div class="section-h"><h3>Akademik Bilimsel Levhalar <span class="por-count-badge">' + U.PLATES.length + ' özgün levha</span></h3>' +
      '<span>Gelişimsel nörobiyoloji, bağlanma, biliş ve epigenetik süreçler · İlgili bölüme gitmek için tıklayın</span></div>' +
      '<div class="plates-grid">' + U.PLATES.map(function (pl) {
        return '<button type="button" class="plate-card" data-cover-plate="' + esc(pl.id) + '">' +
          '<div class="plate-card-media"><img src="' + esc(pl.img) + '" alt="' + esc(pl.alt) + '" loading="lazy" width="1280" height="720">' +
          '<span class="acad-plate-num">' + esc(pl.num) + '</span></div>' +
          '<div class="plate-card-body"><span class="acad-plate-kicker">' + esc(pl.kicker) + '</span>' +
          '<h4>' + esc(pl.title) + '</h4><p>' + esc(pl.caption) + '</p>' +
          '<div class="plate-card-foot"><small>' + esc(pl.ref) + '</small><span class="linkish">' + esc(pl.actionLabel) + '</span></div></div></button>';
      }).join("") + '</div></section>' +
      por.html +
      '<div class="cover-cols"><section><h2>İçindekiler</h2>' + contents() + "</section>" +
      '<section><h2>Bu atlasta</h2><dl class="cover-stats"><dt>' + A.theories.length + "</dt><dd>kuram; " + rare + " tanesi ders kitaplarında az yer alır</dd><dt>" + por.count + "</dt><dd>açık lisanslı kuramcı portresi (Wikimedia Commons)</dd><dt>" + cdcN + "</dt><dd>CDC 2022 gelişim basamağı (0-5 yaş, etkileşimli kontrol)</dd><dt>" + A.experiments.length + "</dt><dd>deney ve çalışma; " + rct + " müdahale denemesi</dd><dt>" + Object.keys(A.refs || {}).length + "</dt><dd>DOI ve PubMed ile doğrulanmış kaynak</dd><dt>" + A.brain.regions.length + "</dt><dd>beyin bölgesi, iki gravür çizimi ve karşılaştırmalı eğri üzerinde</dd></dl>" +
      '<h3>Kuram aileleri <small style="font-weight:400;font-size:0.7em;color:var(--muted)">(açmak için tıklayın)</small></h3><ul class="fam-legend">' + A.families.map(function (f) {
        return '<li style="--c:' + f.color + '" data-cover-fam="' + f.id + '" role="button" tabindex="0">' + U.famIcon(f.id) + "<span>" + esc(f.name) + "</span></li>";
      }).join("") + "</ul></section></div>" +
      '<p class="src-note cover-credit">' + esc(A.brain.credit) + " Kuramcı portreleri: Wikimedia Commons'tan kamu malı, CC0, CC BY ve CC BY-SA lisanslı fotoğraflar (" + por.count + " portre); atıfları kuram sayfalarında ve kaynakçada. Gelişim basamakları: " + esc(A.cdcMeta ? A.cdcMeta.citation : "") + "</p>";
  }

  function highlightFam(fid) {
    var wrap = U.$("streamWrap");
    if (!wrap) return;
    wrap.classList.toggle("has-hover", !!fid);
    Array.prototype.forEach.call(wrap.querySelectorAll(".stream"), function (el) {
      el.classList.toggle("hi", el.dataset.fam === fid);
    });
  }

  function onMove(e) {
    var wrap = U.$("streamWrap"); if (!wrap || !model) return;
    var r = wrap.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    var row = model.rows[Math.round(x * N)], band = U.bandOf(row.age);
    var g = U.$("streamGuide"); g.hidden = false; g.style.left = (x * 100) + "%";
    var hoveredPath = e.target && e.target.closest ? e.target.closest(".stream") : null;
    highlightFam(hoveredPath ? hoveredPath.dataset.fam : null);
    var total = model.fams.reduce(function (a, f) { return a + row.c[f]; }, 0);
    g.firstChild.innerHTML = "<b>" + esc(U.fmtAge(row.age < 0 ? -0.3 : row.age)) + "</b> · " + esc(band.name) + "<br>" + total + " kuram: " +
      model.fams.filter(function (f) { return row.c[f]; }).map(function (f) { return esc(U.famById[f].short) + " " + row.c[f]; }).join(", ");
    g.classList.toggle("flip", x > 0.7);
  }
  view.addEventListener("pointermove", function (e) { if (e.target.closest && e.target.closest("#streamWrap")) onMove(e); });
  view.addEventListener("pointerleave", function () {
    var g = U.$("streamGuide"); if (g) g.hidden = true;
    highlightFam(null);
  }, true);
  view.addEventListener("click", function (e) {
    var plBtn = e.target.closest && e.target.closest("[data-cover-plate]");
    if (plBtn) {
      var pl = U.plateById(plBtn.dataset.coverPlate);
      if (pl && pl.go) {
        if (pl.go.view === "kuram" && pl.go.id) A.nav.theory(pl.go.id);
        else location.hash = pl.go.view;
      }
      return;
    }
    var thBtn = e.target.closest && e.target.closest("[data-cover-theory]");
    if (thBtn) {
      A.nav.theory(thBtn.dataset.coverTheory);
      return;
    }
    var epBtn = e.target.closest && e.target.closest("[data-cover-band]");
    if (epBtn) {
      A.nav.age(epBtn.dataset.coverBand);
      return;
    }
    var famLi = e.target.closest && e.target.closest("[data-cover-fam]");
    if (famLi) {
      var fid = famLi.dataset.coverFam;
      A.families.forEach(function (f) { A.state.fams[f.id] = (f.id === fid); });
      var firstT = A.theories.filter(function (t) { return t.fam === fid; })[0];
      if (A.renderFamilies) A.renderFamilies();
      if (firstT) A.nav.theory(firstT.id);
      return;
    }
    var wrap = e.target.closest && e.target.closest("#streamWrap");
    if (!wrap) return;
    var r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    A.nav.age(U.bandOf(U.ageAt(x)).id);
  });

  A.views.kapak = { render: render };
})();
