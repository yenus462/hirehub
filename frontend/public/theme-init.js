// Sets the theme before the page paints, so there is no white flash in dark mode.
// This is a separate file (not inline in index.html) so a Content-Security-Policy can block all inline scripts.
(function () {
  try {
    var saved = localStorage.getItem("hirehub_theme");
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {}
})();