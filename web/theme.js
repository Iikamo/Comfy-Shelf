// Set the theme before the page paints (kept out of index.html so the CSP can forbid inline scripts).
(function () {
  var t = localStorage.getItem("lg.theme") || "dark";
  if (t === "system") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = t;
})();
