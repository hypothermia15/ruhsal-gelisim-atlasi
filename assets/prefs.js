/* Okuma ayarları (yazı boyutu ve tema): sayfa çizilmeden önce uygulanır. Uyarlamada eklendi (Usta, 2026). */
(function () {
  try {
    var fs = localStorage.getItem("ruhsal-atlas-yazi");
    if (fs === "s" || fs === "l" || fs === "xl") document.documentElement.setAttribute("data-fs", fs);
    var th = localStorage.getItem("ruhsal-atlas-tema");
    if (th === "dark" || th === "sepia" || th === "light") {
      document.documentElement.setAttribute("data-theme", th);
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
  } catch (e) { /* depolama yoksa varsayılan ayarlar */ }
})();
