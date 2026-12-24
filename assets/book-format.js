/* eBook / printed copy choice on the study guide pages. Printed copies are sold through Lulu Direct.
   A book shows its print option only once its Lulu link is set in config.js (print). */
(function () {
  var P = (window.PSI && window.PSI.print) || {};
  function on(key) { return !!(P[key] && P[key].url); }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function init() {
    each("[data-print-price]", function (el) { var k = el.getAttribute("data-print-price"); if (P[k] && P[k].price) el.textContent = P[k].price; });
    each("[data-print-link]", function (el) { var k = el.getAttribute("data-print-link"); if (on(k)) el.setAttribute("href", P[k].url); });
    each("[data-print-only]", function (el) { el.hidden = !on(el.getAttribute("data-print-only")); });
    each("[data-fmt-box]", function (box) {
      var k = box.getAttribute("data-fmt-box"), enabled = on(k);
      var group = box.querySelector(".fmt"), label = box.querySelector("[data-fmt-label]");
      if (group) group.hidden = !enabled;
      if (label) label.textContent = enabled ? label.getAttribute("data-fmt-label") : "Price";
      each.call(null, "[data-fmt-box='" + k + "'] [data-fmt-solo]", function (el) { el.hidden = enabled; });
      function show(f) {
        Array.prototype.forEach.call(box.querySelectorAll(".fmt button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-fmt") === f)); });
        Array.prototype.forEach.call(box.querySelectorAll(".fmt-pane"), function (p) { p.hidden = p.getAttribute("data-pane") !== f; });
      }
      show("ebook");
      if (group) group.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-fmt]"); if (b && enabled) show(b.getAttribute("data-fmt"));
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
