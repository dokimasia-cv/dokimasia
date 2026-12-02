// Sets the theme before first paint. Loaded as a blocking external script so
// the page needs no inline script (CSP: script-src 'self' covers it).
(function () {
  var KEY = "offerready:theme";
  var root = document.documentElement;
  var query = window.matchMedia("(prefers-color-scheme: dark)");

  var memory = null;

  function read() {
    try {
      var v = memory || localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : "system";
    } catch (e) {
      return "system";
    }
  }

  function apply() {
    var pref = read();
    var dark = pref === "dark" || (pref === "system" && query.matches);
    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.setAttribute("data-theme-pref", pref);
    // Keep the browser chrome in step with an explicit choice.
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      var m = metas[i];
      if (!m.hasAttribute("data-media")) m.setAttribute("data-media", m.getAttribute("media") || "");
      if (pref === "system") m.setAttribute("media", m.getAttribute("data-media"));
      else m.setAttribute("media", m.getAttribute("data-media").indexOf(pref) > -1 ? "all" : "not all");
    }
    window.dispatchEvent(new Event("offerready:theme"));
  }

  window.offerreadyTheme = {
    get: read,
    set: function (pref) {
      try {
        if (pref === "system") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, pref);
        memory = null;
      } catch (e) {
        // Storage blocked: keep the choice for this page view.
        memory = pref;
      }
      apply();
    },
  };

  apply();
  if (query.addEventListener) query.addEventListener("change", apply);
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) apply();
  });
  document.addEventListener("DOMContentLoaded", apply);
})();
